import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { usePressAnimation } from '@/components/hooks/usePressAnimation';
import { MediaCover } from '@/components/ui/MediaCover';
import { Text } from '@/components/ui/Text';
import { pressScale, radius, space } from '@/design';

import type { IconName } from '@/components/ui/icons.generated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface PlaylistCardProps {
    title: string;
    subtitle: string;
    artwork?: string;
    fallbackIcon: IconName;
    /** 卡宽 = 封面边长（dp）：网格按容器实测宽算好后传进来 */
    width: number;
    onPress: () => void;
}

/**
 * 歌单卡：正方形封面在上、两行文字在下，双列网格里的一个
 *
 * 音乐 App 的资料库几乎都长这样——封面就是封面，不加卡片底、不加描边、不加阴影，
 * 让专辑图自己撑住视觉；文字压在封面之下，标题一行、计数一行。
 * 按压用统一缩放反馈，卡片本身是一个整体命中区。
 */
export function PlaylistCard({
    title,
    subtitle,
    artwork,
    fallbackIcon,
    width,
    onPress,
}: PlaylistCardProps) {
    const { animatedStyle, onPressIn, onPressOut } = usePressAnimation(
        pressScale.subtle,
    );
    return (
        <AnimatedPressable
            onPress={onPress}
            onPressIn={onPressIn}
            onPressOut={onPressOut}
            accessibilityRole="button"
            accessibilityLabel={`${title}，${subtitle}`}
            style={[styles.card, { width }, animatedStyle]}
        >
            <MediaCover
                source={artwork}
                fallbackIcon={fallbackIcon}
                size={width}
                // 与首页其余封面同档圆角（20）：16 在大网格里会显小气
                radius={radius['2xl']}
            />
            <View style={styles.text}>
                <Text size="md" weight="medium" numberOfLines={1}>
                    {title}
                </Text>
                <Text size="sm" color="textSecondary" numberOfLines={1}>
                    {subtitle}
                </Text>
            </View>
        </AnimatedPressable>
    );
}

const styles = StyleSheet.create({
    card: {
        gap: space.sm,
    },
    text: {
        gap: 2,
    },
});
