/**
 * 搜索结果·歌单卡（双列网格用）
 *
 * 搜索结果的歌单不是"一行一条"能读的东西：封面是主要信息，标题和曲目数只是注脚。
 * 因此这里不复用 MediaRow，而是一张竖卡：整宽方形封面 + 单行标题 + 曲目数。
 * 列宽由列表等分，卡自己不管宽度；左右内距让出网格沟槽（列表侧只补一半）。
 */
import { Pressable, StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';

import { usePressAnimation } from '@/components/hooks/usePressAnimation';
import { MediaCover } from '@/components/ui/MediaCover';
import { Text } from '@/components/ui/Text';
import { radius, space } from '@/design';
import { useT } from '@/i18n';
import { firstNonBlank } from '@/utils/text';

import type { PlaylistItemBase } from '@/types';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function PlaylistResultCard({
    item,
    onPress,
}: {
    item: PlaylistItemBase;
    onPress: () => void;
}) {
    const t = useT();
    const { animatedStyle, onPressIn, onPressOut } = usePressAnimation(0.97);
    const title = firstNonBlank(item.title) ?? t('media.unknownTitle');
    const subtitle =
        item.worksNum != null
            ? t('media.songCount', { count: item.worksNum })
            : undefined;
    return (
        <AnimatedPressable
            onPress={onPress}
            onPressIn={onPressIn}
            onPressOut={onPressOut}
            accessibilityRole="button"
            accessibilityLabel={title}
            style={[styles.card, animatedStyle]}
        >
            <MediaCover
                source={item.artwork}
                fallbackIcon="list-music"
                radius={radius['2xl']}
            />
            <Text
                size="lg"
                weight="medium"
                numberOfLines={1}
                style={styles.title}
            >
                {title}
            </Text>
            {subtitle ? (
                <Text size="sm" color="textSecondary" numberOfLines={1}>
                    {subtitle}
                </Text>
            ) : null}
        </AnimatedPressable>
    );
}

const styles = StyleSheet.create({
    card: {
        width: '100%',
        gap: space.sm,
    },
    /** 标题貼着封面下方，与曲目数只隔 2dp：两者是一组注脚，不再拉开档 */
    title: {
        marginBottom: -space.sm + 2,
    },
});
