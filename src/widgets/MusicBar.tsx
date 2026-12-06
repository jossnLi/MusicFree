import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect } from 'react';
import {
    StyleSheet,
    View,
    type LayoutChangeEvent,
    type ViewStyle,
} from 'react-native';
import {
    GestureDetector,
    useExclusiveGestures,
    usePanGesture,
    useTapGesture,
} from 'react-native-gesture-handler';
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { tabBarHeightFor } from '@/components/layout/tabBarLayout';
import { IconButton, iconButtonEdgeInset } from '@/components/ui/IconButton';
import { MediaCover } from '@/components/ui/MediaCover';
import { Text } from '@/components/ui/Text';
import {
    PlaybackState,
    player,
    useCanSkipInQueue,
    useCurrentMusic,
    useHasCurrentMusic,
    usePlaybackState,
    useProgress,
} from '@/core/player';
import { elevation, layout, radius, space, useColors } from '@/design';
import { useCompactHeight } from '@/hooks/useCompactHeight';
import { useLayoutClass, type LayoutClass } from '@/hooks/useLayoutClass';
import { useT } from '@/i18n';
import { colord } from '@/utils/color';
import { firstNonBlank } from '@/utils/text';

import { showPlayQueuePanel } from './overlays/PlayQueuePanel';

// 组件专属几何字面量（无对应 token）
const COVER = 40;
const PROGRESS_HEIGHT = 2;
/** 播放条上方内容渐隐的高度 */
const FLOAT_SCRIM_HEIGHT = 56;

/** 行的共有排布；两档行高各自 spread 出一份静态样式 */
const ROW_BASE = {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: space.md,
    /** 右侧是贴边图标按钮，外推后图标本体与左侧封面同在 md 内容线上 */
    paddingRight: iconButtonEdgeInset(space.md),
    gap: space.sm,
} as const;
// 横滑判定阈值
const ACTIVATE_X = 12;
const FAIL_Y = 8;
const TRIGGER_VELOCITY = 650;
const TRIGGER_MAX_DIST = 80;

/** 进度线独立订阅 useProgress：500ms tick 只重渲染这一条，不带动整条 bar */
function MusicBarProgress() {
    const colors = useColors();
    const progress = useProgress();
    const fraction =
        progress.duration > 0
            ? Math.min(1, Math.max(0, progress.position / progress.duration))
            : 0;
    return (
        <View
            style={[styles.track, { backgroundColor: colors.surfaceVariant }]}
        >
            <View
                style={[
                    styles.trackFill,
                    {
                        backgroundColor: colors.primary,
                        width: `${fraction * 100}%`,
                    },
                ]}
            />
        </View>
    );
}

/**
 * 迷你播放条：贴底展示当前曲 + 传输控制，主区横滑切歌、点按进播放详情
 * drop-in widget，页面按需引入；无当前曲时不渲染
 *
 * floating：浮起形态——不贴边、不铺满，改成一张离底一档的圆角卡（首页在用）。
 * 内容与交互完全一致，只换外壳：卡自带发丝边与高程，页面因此能露出自己的背景。
 *
 * 压在 tab 栏上时（aboveTabBar）一律浮起、不占布局：内容铺到屏幕底、从条下方穿过，
 * 列表按 useTabPageBottomInset 自己垫底，页面高度不会因此缩一档。
 */
export function MusicBar({
    floating = false,
    capsule = false,
    aboveTabBar = false,
    bottomInset,
}: {
    floating?: boolean;
    /**
     * 胶囊形态：与 floating 同一套材质、同样压在内容之上，只是不垫那层内容渐隐（列表页用）。
     * 底下没有 tab 栏（栈页，如搜索页）时改为留在布局里，自己承接底部安全区
     */
    capsule?: boolean;
    /**
     * 底下压着常驻 tab 栏：让出 tab 胶囊 + 安全区的整条高度再多一档，并因此一定浮起。
     * 让位只决定玻璃条自己停在哪——tab 栏不占布局，内容照旧铺到屏幕底、从条下方穿过
     */
    aboveTabBar?: boolean;
    /**
     * 底部留白的接管值（dp）：默认自己扛 inset。
     * 只在特殊版面才传——常规 tab 页用 aboveTabBar，不再各自写死
     */
    bottomInset?: number;
} = {}) {
    const t = useT();
    const colors = useColors();
    const insets = useSafeAreaInsets();
    // 底部垫高：aboveTabBar 时连 tab 栏一起让出来，否则按安全区自己扛
    const padBottom =
        bottomInset ??
        (aboveTabBar ? tabBarHeightFor(insets.bottom) + space.sm : undefined);
    const navigation = useNavigation();
    const current = useCurrentMusic();
    // 平板：条本身仍通栏铺 surface，内容收进与列表同一媒体行列（手机 undefined，styles.row 原样）
    const rowLayout = musicBarRowLayoutFor(useLayoutClass());
    // 矮窗（手机横屏）换矮档行高：封面 40 与图标按钮 44 都仍放得下，命中区不变
    const rowBase = useCompactHeight() ? styles.rowCompact : styles.row;
    const state = usePlaybackState();
    // 队列多于一首才有可切；shuffle / 单曲下的精确「下一首」由引擎兜，UI 只判有无
    const canSkip = useCanSkipInQueue();

    const translateX = useSharedValue(0);
    const mainWidth = useSharedValue(0);
    // 供手势 worklet 读取的可切标记（React 态不能直接进 worklet）
    const canSkipShared = useSharedValue(canSkip);
    useEffect(() => {
        canSkipShared.value = canSkip;
    }, [canSkip, canSkipShared]);

    const openDetail = useCallback(
        () => navigation.navigate('MusicDetail'),
        [navigation],
    );
    const skipNext = useCallback(() => {
        player.skipToNext().catch(() => {});
    }, []);
    const skipPrev = useCallback(() => {
        player.skipToPrevious().catch(() => {});
    }, []);
    const openQueue = useCallback(() => {
        showPlayQueuePanel();
    }, []);

    // 手势回调是 worklet，经 scheduleOnRN 回 JS 切歌 / 进详情
    const pan = usePanGesture({
        activeOffsetX: [-ACTIVATE_X, ACTIVATE_X],
        failOffsetY: [-FAIL_Y, FAIL_Y],
        onUpdate: e => {
            'worklet';
            // 不可切时强阻尼，示意「到头了」而非跟手滑走
            translateX.value = canSkipShared.value
                ? e.translationX
                : e.translationX * 0.15;
        },
        onDeactivate: e => {
            'worklet';
            // 仅识别成功（非取消 / 被父手势抢占）才切歌
            if (e.canceled || !canSkipShared.value) {
                return;
            }
            const w = mainWidth.value || 1;
            const farEnough =
                Math.abs(e.translationX) >=
                Math.min(0.25 * w, TRIGGER_MAX_DIST);
            const fastEnough = Math.abs(e.velocityX) >= TRIGGER_VELOCITY;
            // 方向须明显水平，避免竖滑误判
            const horizontal =
                Math.abs(e.velocityX) >= 1.5 * Math.abs(e.velocityY);
            if ((farEnough || fastEnough) && horizontal) {
                if (e.translationX < 0) {
                    scheduleOnRN(skipNext);
                } else {
                    scheduleOnRN(skipPrev);
                }
            }
        },
        onFinalize: () => {
            'worklet';
            // 结束 / 取消都回弹：clamp 过冲，settle 回 0 不来回晃
            translateX.value = withSpring(0, {
                damping: 30,
                stiffness: 220,
                overshootClamping: true,
            });
        },
    });
    const tap = useTapGesture({
        maxDistance: 8,
        onActivate: () => {
            'worklet';
            scheduleOnRN(openDetail);
        },
    });
    const gesture = useExclusiveGestures(pan, tap);

    const mainAnimated = useAnimatedStyle(() => ({
        transform: [{ translateX: translateX.value }],
    }));

    if (!current) {
        return null;
    }

    // 播放意图（含缓冲 / 加载）→ 主按钮走暂停；仅暂停 / 停止 / 空闲 / 错误才走播放
    const inPlayback =
        state === PlaybackState.Playing ||
        state === PlaybackState.Buffering ||
        state === PlaybackState.Loading;
    const isBuffering =
        state === PlaybackState.Buffering || state === PlaybackState.Loading;
    // 插件 DTO 不可信：展示字段非字符串 / 全空白一律当缺失
    const title = firstNonBlank(current.title) ?? t('media.unknownTitle');
    const subtitle = [
        firstNonBlank(current.artist),
        firstNonBlank(current.album),
    ]
        .filter(Boolean)
        .join(' · ');
    const playIcon = state === PlaybackState.Playing ? 'pause' : 'play';
    const mainLabel = isBuffering
        ? t('musicBar.a11y.buffering', { title })
        : state === PlaybackState.Playing
        ? t('musicBar.a11y.playing', { title })
        : state === PlaybackState.Paused
        ? t('musicBar.a11y.paused', { title })
        : t('musicBar.a11y.current', { title });

    const content = (
        <>
            {/* 玻璃形态不画直线进度：胶囊的进度改由 MusicBarRing 沿轮廓走一圈 */}
            {floating || capsule ? null : <MusicBarProgress />}
            {/* 浮起卡本身就是那条内容列，不再按平板列宽收一遍 */}
            <View
                style={
                    floating || !rowLayout
                        ? [rowBase, floating ? styles.rowFloat : null]
                        : [rowBase, rowLayout]
                }
            >
                <GestureDetector gesture={gesture}>
                    <Animated.View
                        style={[styles.main, mainAnimated]}
                        onLayout={(e: LayoutChangeEvent) => {
                            mainWidth.value = e.nativeEvent.layout.width;
                        }}
                        accessible
                        accessibilityRole="button"
                        accessibilityLabel={mainLabel}
                        accessibilityActions={[
                            {
                                name: 'activate',
                                label: t('musicBar.a11y.openPlayer'),
                            },
                            ...(canSkip
                                ? [
                                      {
                                          name: 'previous',
                                          label: t('musicBar.a11y.previous'),
                                      },
                                      {
                                          name: 'next',
                                          label: t('musicBar.a11y.next'),
                                      },
                                  ]
                                : []),
                        ]}
                        onAccessibilityAction={e => {
                            const action = e.nativeEvent.actionName;
                            if (action === 'next') {
                                skipNext();
                            } else if (action === 'previous') {
                                skipPrev();
                            } else {
                                openDetail();
                            }
                        }}
                    >
                        <MediaCover
                            source={current.artwork}
                            fallbackIcon="disc-3"
                            radius={12}
                            size={COVER}
                        />
                        <View style={styles.textCol}>
                            <Text size="md" numberOfLines={1}>
                                {title}
                            </Text>
                            {subtitle ? (
                                <Text
                                    size="xs"
                                    color="textSecondary"
                                    numberOfLines={1}
                                >
                                    {subtitle}
                                </Text>
                            ) : null}
                        </View>
                    </Animated.View>
                </GestureDetector>
                <IconButton
                    icon={playIcon}
                    busy={isBuffering}
                    accessibilityLabel={
                        inPlayback ? t('musicBar.a11y.pause') : t('common.play')
                    }
                    onPress={() => {
                        if (inPlayback) {
                            player.pause().catch(() => {});
                        } else {
                            player.play().catch(() => {});
                        }
                    }}
                />
                <IconButton
                    icon="list-music"
                    accessibilityLabel={t('musicBar.a11y.queue')}
                    onPress={openQueue}
                />
            </View>
        </>
    );

    if (floating || capsule) {
        // 白色胶囊卡（设计稿：实心 surface + 全圆角 + 高程），不再走模糊玻璃与环绕进度：
        // 页面上只留一条干净的白条，内容与控件才是视觉重点
        const card = (
            <View
                style={[
                    styles.solidCard,
                    {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                    },
                ]}
            >
                {content}
            </View>
        );

        // 压着 tab 栏的场合一律浮起：tab 栏本身就是压在页面上的浮层，播放条再留在布局里
        // 就白占掉页面底部一档、把内容全顶上去了。列表按 useTabPageBottomInset 自己垫底
        if (floating || aboveTabBar) {
            return (
                <View style={styles.floatOuter} pointerEvents="box-none">
                    {/* 播放条上方的内容渐隐：内容化进底色，玻璃才有一层安静的背景 */}
                    {floating ? (
                        <LinearGradient
                            pointerEvents="none"
                            colors={[
                                colord(colors.background)
                                    .alpha(0)
                                    .toRgbString(),
                                colord(colors.background)
                                    .alpha(0.96)
                                    .toRgbString(),
                            ]}
                            style={styles.floatScrim}
                        />
                    ) : null}
                    {card}
                    <View
                        style={{
                            height:
                                padBottom ?? Math.max(insets.bottom, space.md),
                        }}
                    />
                </View>
            );
        }

        // 底下没有 tab 栏的栈页（搜索页）：留在布局里，自己承接底部安全区，内容不被玻璃压住
        return (
            <View
                style={[
                    styles.capsuleBand,
                    {
                        paddingBottom:
                            padBottom ?? Math.max(insets.bottom, space.md),
                    },
                ]}
            >
                {card}
            </View>
        );
    }

    return (
        <View
            style={{
                backgroundColor: colors.surface,
                paddingBottom: padBottom ?? insets.bottom,
            }}
        >
            {content}
        </View>
    );
}

/**
 * 浮起卡片自身的视觉高度（dp）：卡片不给上下内距，高度就是那条内容行——胶囊形态用常规行高，
 * 浮起形态用矮一档的 rowFloat。页面垫底按高的那头算，矮窗里多出来的一档只是空余
 */
const MUSIC_BAR_CARD_HEIGHT = layout.miniPlayerHeight;

/**
 * tab 页列表末尾要留的高度（dp）：迷你播放条卡片 + 底部 tab 胶囊
 *
 * 两者都是压在页面上的浮层、不占布局：页面内容铺到屏幕底，列表自己让出这一档，
 * 末行才翻得到胶囊上沿。没有当前曲（播放条不渲染）时只剩 tab 栏
 */
export function useTabPageBottomInset(): number {
    const insets = useSafeAreaInsets();
    const hasPlayer = useHasCurrentMusic();
    return (
        tabBarHeightFor(insets.bottom) +
        (hasPlayer ? space.sm + MUSIC_BAR_CARD_HEIGHT : 0)
    );
}

/**
 * 平板上播放条内容行的对齐（纯计算）：与媒体行列表同一列（840 + 2×32），
 * 左右各在手机内距（md / 贴边图标外推）之上再补「平板内容线 − 手机内容线」的差额。
 * 用 paddingLeft / paddingRight 而非 paddingHorizontal：RN 里前者优先级更高，
 * 否则 styles.row 的 paddingLeft 会把 paddingHorizontal 盖掉。手机恒 undefined
 */
export function musicBarRowLayoutFor(
    layoutClass: LayoutClass,
): ViewStyle | undefined {
    if (layoutClass === 'phone') {
        return undefined;
    }
    const extra = layout.gutter.tablet - layout.gutter.compact;
    return {
        width: '100%',
        maxWidth: layout.listMaxWidth + layout.gutter.tablet * 2,
        alignSelf: 'center',
        paddingLeft: space.md + extra,
        paddingRight: iconButtonEdgeInset(space.md) + extra,
    };
}

const styles = StyleSheet.create({
    /** 浮起形态的外壳：绝对压在内容之上，左右各留一档，卡片自己在中间 */
    floatOuter: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        paddingHorizontal: 12,
        paddingTop: space.sm,
    },
    /** 玻璃条上方的内容渐隐（比外壳左右各多出一档，出血到屏幕边） */
    floatScrim: {
        position: 'absolute',
        left: -12,
        right: -12,
        top: -FLOAT_SCRIM_HEIGHT,
        height: FLOAT_SCRIM_HEIGHT + space.sm,
    },
    /** 胶囊形态的外壳：留在布局里，左右让出一档，页面背景从两侧透出来 */
    capsuleBand: {
        paddingHorizontal: 12,
        paddingTop: space.sm,
        backgroundColor: 'transparent',
    },
    /** 白色胶囊条：全圆角实心卡 + 发丝边 + 高程（设计稿底部播放条） */
    solidCard: {
        borderRadius: radius.full,
        overflow: 'hidden',
        borderWidth: StyleSheet.hairlineWidth,
        ...elevation.lg,
    },
    /** 浮起形态的行：改用矮一档的行高，把高度让给进度胶囊与玻璃质感 */
    rowFloat: {
        height: layout.miniPlayerCompactHeight,
    },
    track: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: PROGRESS_HEIGHT,
        zIndex: 1,
    },
    trackFill: {
        height: '100%',
    },
    row: { ...ROW_BASE, height: layout.miniPlayerHeight },
    /** 矮窗档：只换高度，内容线与排布不变 */
    rowCompact: { ...ROW_BASE, height: layout.miniPlayerCompactHeight },
    main: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'stretch',
        gap: space.md,
        minWidth: 0,
    },
    textCol: {
        flex: 1,
        minWidth: 0,
        rowGap: space.xs,
    },
});
