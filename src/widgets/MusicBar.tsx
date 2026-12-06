import { useNavigation } from '@react-navigation/native';
import { BlurView } from 'expo-blur';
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
    usePlaybackState,
    useProgress,
} from '@/core/player';
import { elevation, layout, radius, space, useColors } from '@/design';
import { useCompactHeight } from '@/hooks/useCompactHeight';
import { useLayoutClass, type LayoutClass } from '@/hooks/useLayoutClass';
import { useT } from '@/i18n';
import { colord } from '@/utils/color';
import { firstNonBlank } from '@/utils/text';

import { MusicBarRing } from './MusicBarRing';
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
 */
export function MusicBar({
    floating = false,
    capsule = false,
    aboveTabBar = false,
    bottomInset,
}: {
    floating?: boolean;
    /**
     * 胶囊形态：留在布局里、左右各让一档的圆角玻璃条（tab 页用）。
     * 与 floating 同一套材质，只是不绝对浮起——列表因此不会被压在玻璃下面
     */
    capsule?: boolean;
    /**
     * 底下压着常驻 tab 栏：自己让出它的整条高度（胶囊 + 安全区）再多一档。
     * tab 栏现在是压在页面之上的浮层、不再占布局，不让位就会和它叠在一起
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
                            round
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
        const dark = colord(colors.background).isDark();
        // 玻璃卡：与底部 tab 胶囊同一套材质（薄渐变底 + 背景模糊 + 顶部镜面弧 + 发丝边）
        const card = (
            <View
                style={[
                    styles.glassCard,
                    dark ? styles.glassDark : styles.glassLight,
                ]}
            >
                <BlurView
                    intensity={dark ? 60 : 80}
                    tint={dark ? 'dark' : 'light'}
                    experimentalBlurMethod="dimezisBlurView"
                    pointerEvents="none"
                    style={StyleSheet.absoluteFill}
                />
                <LinearGradient
                    pointerEvents="none"
                    colors={
                        dark
                            ? [
                                  'rgba(70,70,76,0.62)',
                                  'rgba(28,28,32,0.50)',
                                  'rgba(46,46,52,0.58)',
                              ]
                            : [
                                  'rgba(255,255,255,0.64)',
                                  'rgba(255,255,255,0.48)',
                                  'rgba(255,255,255,0.58)',
                              ]
                    }
                    start={{ x: 0.1, y: 0 }}
                    end={{ x: 0.9, y: 1 }}
                    style={StyleSheet.absoluteFill}
                />
                <LinearGradient
                    pointerEvents="none"
                    colors={
                        dark
                            ? ['rgba(255,255,255,0.22)', 'rgba(255,255,255,0)']
                            : ['rgba(255,255,255,0.72)', 'rgba(255,255,255,0)']
                    }
                    style={styles.glassSheen}
                />
                {content}
                {/* 进度沿胶囊轮廓走一圈：压在最上层，厚度只有 2dp，不抢内容的边距 */}
                <MusicBarRing />
            </View>
        );

        if (floating) {
            // 浮起形态：绝对压在内容之上，内容从玻璃条下方穿过
            return (
                <View style={styles.floatOuter} pointerEvents="box-none">
                    {/* 播放条上方的内容渐隐：内容化进底色，玻璃才有一层安静的背景 */}
                    <LinearGradient
                        pointerEvents="none"
                        colors={[
                            colord(colors.background).alpha(0).toRgbString(),
                            colord(colors.background).alpha(0.96).toRgbString(),
                        ]}
                        style={styles.floatScrim}
                    />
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

        // 胶囊形态：留在布局里（tab 页用），内容到此为止，不再被玻璃压住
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
    /** 玻璃条：胶囊形（iOS 26 液态玻璃）——薄渐变底 + 模糊 + 镜面弧 + 发丝边 + 投影 */
    glassCard: {
        borderRadius: radius.full,
        overflow: 'hidden',
        paddingVertical: space.xs,
        ...elevation.lg,
    },
    glassLight: {
        shadowColor: '#000',
    },
    glassDark: {
        shadowColor: '#000',
    },
    /** 顶部镜面弧：一条很亮的发丝高光，玻璃才「挺」起来；让开 2 给环绕进度，免得两道线并排 */
    glassSheen: {
        position: 'absolute',
        top: 2,
        left: 0,
        right: 0,
        height: 22,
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
