/**
 * 推荐页顶部的「精选」大卡：一枚封面 + 分类眉标 + 标题 + 说明 + 播放键
 *
 * 精选就是这个分类下的第一张歌单——不另造「本周精选」这种无出处的话术，
 * 眉标直接写分类名（深夜 / 通勤 / 跑步），用户能立刻对上上面选中的那枚胶囊。
 */
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { MediaCover } from '@/components/ui/MediaCover';
import { Text } from '@/components/ui/Text';
import { elevation, layout, radius, space, useColors } from '@/design';
import { useT } from '@/i18n';
import { firstNonBlank } from '@/utils/text';

import type { PlaylistItemBase } from '@/types';

const COVER_SIZE = 92;

export function FeaturedPlaylistCard({
    item,
    kicker,
    onPress,
}: {
    item: PlaylistItemBase;
    /** 眉标：当前分类名 */
    kicker: string;
    onPress: (item: PlaylistItemBase) => void;
}) {
    const t = useT();
    const colors = useColors();
    const title = firstNonBlank(item.title) ?? t('media.unknownTitle');
    const subtitle = firstNonBlank(item.description);
    return (
        <Pressable
            onPress={() => onPress(item)}
            accessibilityRole="button"
            accessibilityLabel={title}
            style={[styles.card, { backgroundColor: colors.surface }]}
        >
            <MediaCover
                source={firstNonBlank(item.artwork, item.coverImg)}
                fallbackIcon="list-music"
                size={COVER_SIZE}
                radius={radius['2xl']}
            />
            <View style={styles.body}>
                {kicker ? (
                    <Text
                        size="sm"
                        weight="bold"
                        color="primary"
                        numberOfLines={1}
                    >
                        {kicker}
                    </Text>
                ) : null}
                <Text size="xl" weight="bold" numberOfLines={2}>
                    {title}
                </Text>
                {subtitle ? (
                    <Text size="sm" color="textSecondary" numberOfLines={1}>
                        {subtitle}
                    </Text>
                ) : null}
            </View>
            <View style={[styles.play, { backgroundColor: colors.primary }]}>
                <Icon
                    name="play"
                    size={18}
                    color="onPrimary"
                    strokeWidth={2.4}
                />
            </View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.lg,
        marginHorizontal: layout.screenGutter,
        marginTop: space.sm,
        marginBottom: space.sm,
        padding: space.lg - space.xs,
        borderRadius: radius['2xl'],
        ...elevation.sm,
    },
    body: {
        flex: 1,
        minWidth: 0,
        gap: 2,
    },
    play: {
        width: 44,
        height: 44,
        borderRadius: radius.full,
        alignItems: 'center',
        justifyContent: 'center',
    },
});
