import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { usePressAnimation } from '@/components/hooks/usePressAnimation';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import {
    borderWidth,
    iconStroke,
    layout,
    pressScale,
    radius,
    space,
    useColors,
} from '@/design';
import { colord } from '@/utils/color';

import type { IconName } from '@/components/ui/icons.generated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** 一个入口：稳定 key + 已翻译文案 + 图标 + 导航动作 */
export interface RailEntry {
    key: string;
    label: string;
    icon: IconName;
    a11yLabel: string;
    onPress: () => void;
}

/** 圆形按钮直径（dp）：44 命中区之外再多 8，图标在圆里不显得挤 */
const CIRCLE = 52;

/**
 * 首页的四个入口：一排等宽的圆形按钮，图标在上、文字在下
 *
 * 相比卡片网格，圆形按钮把「入口」压成一行 76 高的轨道：首屏因此能整段让给封面网格，
 * 而 4 个圆形按钮并排本身就构成一条视觉节奏——这是主流音乐 App 放「发现 / 榜单 / 本地」的位置。
 * 圆本身是「面」（面色 + 发丝边），不是彩色图标井：着色留给封面，入口只负责指向。
 */
export function EntryRail({ items }: { items: readonly RailEntry[] }) {
    return (
        <View style={styles.rail}>
            {items.map(item => (
                <RailItem key={item.key} item={item} />
            ))}
        </View>
    );
}

function RailItem({ item }: { item: RailEntry }) {
    const colors = useColors();
    const dark = colord(colors.background).isDark();
    const { animatedStyle, onPressIn, onPressOut } = usePressAnimation(
        pressScale.compact,
    );
    return (
        <AnimatedPressable
            onPress={item.onPress}
            onPressIn={onPressIn}
            onPressOut={onPressOut}
            accessibilityRole="button"
            accessibilityLabel={item.a11yLabel}
            style={[styles.item, animatedStyle]}
        >
            <View
                style={[
                    styles.circle,
                    dark ? styles.circleDark : styles.circleLight,
                ]}
            >
                <Icon
                    name={item.icon}
                    // 20dp / 24 网格 / 2.4 描边：与 OpenMinis 设置页菜单图标同一档，
                    // 24dp 会把同样的 2.4 描边放大成更粗的笔画，四个圆看起来就"重"了
                    size="md"
                    color="text"
                    strokeWidth={iconStroke.monoline}
                />
            </View>
            <Text
                size="xs"
                color="textSecondary"
                numberOfLines={1}
                style={styles.label}
            >
                {item.label}
            </Text>
        </AnimatedPressable>
    );
}

const styles = StyleSheet.create({
    rail: {
        flexDirection: 'row',
        paddingHorizontal: layout.screenGutter,
    },
    item: {
        flex: 1,
        alignItems: 'center',
        gap: space.sm,
    },
    circle: {
        width: CIRCLE,
        height: CIRCLE,
        borderRadius: radius.full,
        borderWidth: borderWidth.hairline,
        alignItems: 'center',
        justifyContent: 'center',
    },
    /** 和继续收听卡同一套玻璃面：透出顶部环境光，而不是在暖色底上贴四个白点 */
    circleLight: {
        backgroundColor: 'rgba(255,255,255,0.58)',
        borderColor: 'rgba(255,255,255,0.72)',
    },
    circleDark: {
        backgroundColor: 'rgba(255,255,255,0.06)',
        borderColor: 'rgba(255,255,255,0.12)',
    },
    label: {
        textAlign: 'center',
    },
});
