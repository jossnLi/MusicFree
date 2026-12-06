/**
 * 搜索类型分段控件：单曲 / 专辑 / 歌手 / 歌单
 *
 * 与首页「我的 / 收藏」、本地音乐分类同一套控件语言——凹槽里一块不透明滑块，
 * 而不是下划线：下划线属于顶栏 tab，这里是页内的一级筛选，滑块更能表达"换一格看"。
 * 四段等宽，滑块用 translateX 滑动；切类型时结果区整体重建，动画只负责指示位置。
 */
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from 'react-native-reanimated';

import { Text } from '@/components/ui/Text';
import { duration, easing, layout, radius, space, useColors } from '@/design';

export interface TypeSegmentItem<K extends string = string> {
    key: K;
    label: string;
}

/** 轨道视觉高度（dp）：上下各补 2dp 命中区后达到 44 触达下限 */
const TRACK_HEIGHT = 40;
/** 轨道内衬（dp）：滑块四周留白，滑块才像"嵌在槽里" */
const TRACK_PAD = 3;

export function TypeSegment<K extends string>({
    items,
    value,
    onChange,
}: {
    items: readonly TypeSegmentItem<K>[];
    value: K;
    onChange: (key: K) => void;
}) {
    const colors = useColors();
    const [trackWidth, setTrackWidth] = useState(0);
    const activeIndex = Math.max(
        items.findIndex(item => item.key === value),
        0,
    );
    /** 每格宽度：轨道去掉两侧内衬后等分 */
    const cellWidth =
        items.length > 0
            ? Math.max((trackWidth - TRACK_PAD * 2) / items.length, 0)
            : 0;
    // 动画"第几格"而非像素目标：宽度变化时滑块立即跟随布局，只有切类型才滑动
    const animatedIndex = useSharedValue(activeIndex);
    useEffect(() => {
        animatedIndex.value = withTiming(activeIndex, {
            duration: duration.base,
            easing: easing.standard,
        });
    }, [activeIndex, animatedIndex]);
    const thumbStyle = useAnimatedStyle(
        () => ({
            transform: [{ translateX: animatedIndex.value * cellWidth }],
        }),
        [cellWidth],
    );

    return (
        <View style={styles.wrap}>
            <View
                accessibilityRole="tablist"
                onLayout={event => {
                    const width = event.nativeEvent.layout.width;
                    setTrackWidth(prev => (prev === width ? prev : width));
                }}
                style={[
                    styles.track,
                    { backgroundColor: colors.surfaceVariant },
                ]}
            >
                {cellWidth > 0 ? (
                    <Animated.View
                        pointerEvents="none"
                        style={[
                            styles.thumb,
                            {
                                width: cellWidth,
                                backgroundColor: colors.surface,
                            },
                            thumbStyle,
                        ]}
                    />
                ) : null}
                {items.map(item => {
                    const selected = item.key === value;
                    return (
                        <Pressable
                            key={item.key}
                            onPress={() => {
                                if (!selected) {
                                    onChange(item.key);
                                }
                            }}
                            accessibilityRole="tab"
                            accessibilityState={{ selected }}
                            accessibilityLabel={item.label}
                            style={styles.cell}
                        >
                            <Text
                                size="md"
                                weight={selected ? 'medium' : 'regular'}
                                color={selected ? 'text' : 'textSecondary'}
                                numberOfLines={1}
                            >
                                {item.label}
                            </Text>
                        </Pressable>
                    );
                })}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    wrap: {
        flexShrink: 0,
        paddingHorizontal: layout.screenGutter,
        paddingTop: space.md,
    },
    track: {
        height: TRACK_HEIGHT,
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: radius.full,
        padding: TRACK_PAD,
    },
    thumb: {
        position: 'absolute',
        top: TRACK_PAD,
        left: TRACK_PAD,
        height: TRACK_HEIGHT - TRACK_PAD * 2,
        borderRadius: radius.full,
        shadowColor: '#000000',
        shadowOpacity: 0.1,
        shadowRadius: 5,
        shadowOffset: { width: 0, height: 2 },
        elevation: 2,
    },
    cell: {
        flex: 1,
        height: TRACK_HEIGHT,
        alignItems: 'center',
        justifyContent: 'center',
    },
});
