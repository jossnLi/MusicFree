/**
 * 搜索类型 Tab：歌曲 / 专辑 / 歌手 / 歌单（下划线指示）
 *
 * 结果页的一级筛选，读法是"我在看哪一类"，所以用下划线而不是分段滑块：
 * 一行文字 + 一条绿线最轻，也把注意力留给下面的封面网格。
 * 四格等宽、指示条按实测格宽居中滑动；标签 17 号，未选中灰、选中深色加粗。
 */
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from 'react-native-reanimated';

import { Text } from '@/components/ui/Text';
import {
    borderWidth,
    duration,
    easing,
    layout,
    radius,
    useColors,
} from '@/design';

export interface SearchTypeTabItem<K extends string = string> {
    key: K;
    label: string;
}

/** 下划线宽度：比标签略宽，压住文字下沿（组件专属几何） */
const INDICATOR_WIDTH = 56;
/** 下划线厚度 */
const INDICATOR_HEIGHT = 3;

export function SearchTypeTabs<K extends string>({
    items,
    value,
    onChange,
}: {
    items: readonly SearchTypeTabItem<K>[];
    value: K;
    onChange: (key: K) => void;
}) {
    const colors = useColors();
    const [width, setWidth] = useState(0);
    const activeIndex = Math.max(
        items.findIndex(item => item.key === value),
        0,
    );
    // 量到的是整条（含两侧 16 内距），四格分的是**扣掉内距之后**的宽度：
    // 用整条宽除格数会把每格算宽 8dp，指示条右移半格——歌单那格的绿线就滑到文字右边
    const cell =
        items.length > 0 ? (width - layout.screenGutter * 2) / items.length : 0;
    const shift = useSharedValue(activeIndex);
    useEffect(() => {
        shift.value = withTiming(activeIndex, {
            duration: duration.base,
            easing: easing.standard,
        });
    }, [activeIndex, shift]);
    const indicatorStyle = useAnimatedStyle(
        () => ({
            transform: [
                {
                    translateX:
                        shift.value * cell + (cell - INDICATOR_WIDTH) / 2,
                },
            ],
        }),
        [cell],
    );

    return (
        <View
            accessibilityRole="tablist"
            onLayout={event => {
                const next = event.nativeEvent.layout.width;
                setWidth(prev => (prev === next ? prev : next));
            }}
            style={[
                styles.bar,
                {
                    backgroundColor: colors.surface,
                    borderBottomColor: colors.border,
                },
            ]}
        >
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
                            size="lg"
                            weight={selected ? 'bold' : 'regular'}
                            color={selected ? 'text' : 'textSecondary'}
                            numberOfLines={1}
                        >
                            {item.label}
                        </Text>
                    </Pressable>
                );
            })}
            <Animated.View
                pointerEvents="none"
                style={[
                    styles.indicator,
                    { backgroundColor: colors.primary },
                    indicatorStyle,
                ]}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    bar: {
        flexShrink: 0,
        flexDirection: 'row',
        height: 48,
        paddingHorizontal: layout.screenGutter,
        borderBottomWidth: borderWidth.hairline,
    },
    cell: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    indicator: {
        position: 'absolute',
        bottom: 0,
        left: layout.screenGutter,
        width: INDICATOR_WIDTH,
        height: INDICATOR_HEIGHT,
        borderRadius: radius.full,
    },
});
