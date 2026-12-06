import { useNavigation } from '@react-navigation/native';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from 'react-native-reanimated';

import { usePressAnimation } from '@/components/hooks/usePressAnimation';
import { IconButton, iconButtonEdgeInset } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { duration, easing, layout, radius, space, useColors } from '@/design';
import { useT } from '@/i18n';
import { colord } from '@/utils/color';
import { showActionSheetPanel } from '@/widgets/overlays/ActionSheetPanel';
import { promptImportMediaFromPlugins } from '@/widgets/overlays/importMedia';

export type PlaylistTab = 'local' | 'starred';

/** 轨道视觉高度（dp）：上下各补 2dp 命中区后达到 44 触达下限 */
const TRACK_HEIGHT = 40;
/** 轨道内衬（dp）：滑块四周留白，滑块才像「嵌在槽里」 */
const TRACK_PAD = 3;
/** 轨道封顶宽（dp）：宽屏上收成一枚控件，而不是拉成一条横贯整页的长条 */
const TRACK_MAX_WIDTH = 360;

/** 分段项顺序即视觉顺序；索引同时用于滑块位移动画的目标位 */
const SEGMENTS = ['local', 'starred'] as const;

/**
 * 歌单区工具条：两枚切换胶囊（我的 / 收藏）+ 溢出菜单
 *
 * 一枚浅凹槽铺满内容列（到右侧 ⋮ 为止），槽里一块不透明滑块随选中态平移——
 * 槽负责划定范围，滑块负责指示位置，两者一深一浅才像「同一枚控件」，而不是
 * 页面底色上浮着一段孤零零的灰胶囊。标签后跟该栏条目数，让切换前就知道点过去有多少。
 * 胶囊用 translateX 表达「换了一格」，宽度按实测轨道宽算——旋转 / 分屏后自动跟上，只有切 tab 才滑动。
 * 新建歌单已上提到顶栏（与 ChatGPT 的「新建会话」同位），这里不再放 +，避免两个入口抢同一件事。
 */
export function PlaylistTabs({
    tab,
    onTab,
    counts,
}: {
    tab: PlaylistTab;
    onTab: (tab: PlaylistTab) => void;
    /** 各栏条目数：有值且 > 0 时跟在标签后面，0 与缺省都不占位 */
    counts?: Partial<Record<PlaylistTab, number>>;
}) {
    const t = useT();
    const colors = useColors();
    const navigation = useNavigation();
    const dark = colord(colors.background).isDark();
    const [trackWidth, setTrackWidth] = useState(0);
    const activeIndex = SEGMENTS.indexOf(tab);
    // 轨道实测前按 0 宽算：滑块先不出现，量到后一帧落位，避免用错误宽度闪一下
    const thumbWidth = Math.max(
        (trackWidth - TRACK_PAD * 2) / SEGMENTS.length,
        0,
    );
    // 动画「第几格」而非像素目标：宽度变化时滑块立即跟随布局，只有切 tab 才滑动
    const animatedIndex = useSharedValue(Math.max(activeIndex, 0));
    useEffect(() => {
        animatedIndex.value = withTiming(Math.max(activeIndex, 0), {
            duration: duration.base,
            easing: easing.standard,
        });
    }, [activeIndex, animatedIndex]);
    const thumbStyle = useAnimatedStyle(
        () => ({
            transform: [{ translateX: animatedIndex.value * thumbWidth }],
        }),
        [thumbWidth],
    );

    // 溢出菜单：批量管理（进歌单管理页，带当前 tab）+ 导入
    const openOverflowMenu = useCallback(() => {
        showActionSheetPanel({
            items: [
                {
                    icon: 'list-checks',
                    label: t('home.playlists.batchManage'),
                    onPress: () =>
                        navigation.navigate('PlaylistEditor', { tab }),
                },
                {
                    icon: 'import',
                    label: t('importMedia.music'),
                    separatorBefore: true,
                    onPress: () => promptImportMediaFromPlugins('music'),
                },
                {
                    icon: 'import',
                    label: t('importMedia.playlist'),
                    onPress: () => promptImportMediaFromPlugins('playlist'),
                },
            ],
        });
    }, [t, tab, navigation]);

    return (
        <View style={styles.head}>
            <View
                accessibilityRole="tablist"
                onLayout={event => {
                    const width = event.nativeEvent.layout.width;
                    // 同值返回原值：保住 setState 的 bail-out，拖分割线时不额外重渲
                    setTrackWidth(prev => (prev === width ? prev : width));
                }}
                style={[
                    styles.track,
                    dark ? styles.trackDark : styles.trackLight,
                ]}
            >
                {thumbWidth > 0 ? (
                    <Animated.View
                        pointerEvents="none"
                        style={[
                            styles.thumb,
                            dark ? styles.thumbDark : styles.thumbLight,
                            { width: thumbWidth },
                            thumbStyle,
                        ]}
                    />
                ) : null}
                {SEGMENTS.map((key, index) => (
                    <Segment
                        key={key}
                        label={
                            key === 'local'
                                ? t('home.playlists.local')
                                : t('home.playlists.starred')
                        }
                        count={counts?.[key]}
                        selected={index === activeIndex}
                        onPress={() => {
                            // 点当前项不重复触发 onChange，避免调用方误重查 / 重置
                            if (index !== activeIndex) {
                                onTab(key);
                            }
                        }}
                    />
                ))}
            </View>
            <View style={styles.actions}>
                <IconButton
                    icon="ellipsis-vertical"
                    accessibilityLabel={t('common.more')}
                    onPress={openOverflowMenu}
                />
            </View>
        </View>
    );
}

/** 单个分段：等宽铺满轨道，按压只淡化文字（不压滑块，避免与滑块动画打架） */
function Segment({
    label,
    count,
    selected,
    onPress,
}: {
    label: string;
    count?: number;
    selected: boolean;
    onPress: () => void;
}) {
    const { animatedStyle, onPressIn, onPressOut } = usePressAnimation(1);
    const hitPad = (layout.hitTarget - TRACK_HEIGHT) / 2;
    return (
        <Pressable
            onPress={onPress}
            onPressIn={onPressIn}
            onPressOut={onPressOut}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={
                count === undefined ? label : `${label} ${count}`
            }
            hitSlop={{ top: hitPad, bottom: hitPad }}
            style={styles.segment}
        >
            <Animated.View style={[styles.segmentInner, animatedStyle]}>
                <Text
                    size="md"
                    weight={selected ? 'medium' : 'regular'}
                    color={selected ? 'text' : 'textSecondary'}
                    numberOfLines={1}
                >
                    {label}
                </Text>
                {count ? (
                    <Text
                        size="xs"
                        color={selected ? 'textSecondary' : 'textDisabled'}
                        style={styles.count}
                        numberOfLines={1}
                    >
                        {count}
                    </Text>
                ) : null}
            </Animated.View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    head: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: space.md,
        paddingLeft: layout.screenGutter,
        paddingRight: iconButtonEdgeInset(layout.screenGutter),
    },
    track: {
        flex: 1,
        maxWidth: TRACK_MAX_WIDTH,
        height: TRACK_HEIGHT,
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: radius.full,
        padding: TRACK_PAD,
    },
    /** 浅凹槽：比页面底色暗一档，滑块才「嵌」得进去（深色下反过来提亮一档） */
    trackLight: {
        backgroundColor: 'rgba(17,17,19,0.065)',
    },
    trackDark: {
        backgroundColor: 'rgba(255,255,255,0.07)',
    },
    /** 选中胶囊：不透明面 + 一层浅投影，压在凹槽之上与标签分离 */
    thumb: {
        position: 'absolute',
        top: TRACK_PAD,
        left: TRACK_PAD,
        height: TRACK_HEIGHT - TRACK_PAD * 2,
        borderRadius: radius.full,
    },
    thumbLight: {
        backgroundColor: '#ffffff',
        shadowColor: '#000000',
        shadowOpacity: 0.1,
        shadowRadius: 5,
        shadowOffset: { width: 0, height: 2 },
        elevation: 2,
    },
    thumbDark: {
        backgroundColor: '#3f3f45',
    },
    segment: {
        flex: 1,
        height: TRACK_HEIGHT,
        alignItems: 'center',
        justifyContent: 'center',
    },
    segmentInner: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.xs,
    },
    /** 数字比标签小一档：靠 1dp 下沉跟标签基线看齐 */
    count: {
        marginTop: 1,
    },
    actions: {
        flexDirection: 'row',
        alignItems: 'center',
    },
});
