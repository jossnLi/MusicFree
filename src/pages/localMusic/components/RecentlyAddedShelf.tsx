/**
 * 「最近添加」横向货架：按入库时间倒序取前几首，做成一排方封面
 *
 * 与列表不同，这里不承担「管理」职责：点封面就从这一首开始播，
 * 长按缺失是刻意的——货架是给人扫一眼新到什么的，操作都留在列表行上。
 */
import { useCallback } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { MediaCover } from '@/components/ui/MediaCover';
import { Text } from '@/components/ui/Text';
import { useRecentlyAdded } from '@/core/localMusic';
import { player } from '@/core/player';
import { layout, radius, space } from '@/design';
import { useT } from '@/i18n';
import { firstNonBlank } from '@/utils/text';

import type { MusicItem } from '@/types';

/** 货架项宽（dp）：三张加两个 16 间距刚好占满 390 的内容列，第四张露出一截暗示可滑 */
const ITEM_WIDTH = 106;

export function RecentlyAddedShelf({
    musicList,
}: {
    /** 全量列表：点某一首时以它为队列起点，播放队列因此覆盖整库 */
    musicList: readonly MusicItem[];
}) {
    const t = useT();
    const recent = useRecentlyAdded(6);

    const playFrom = useCallback(
        (item: MusicItem) => {
            player.replaceQueueAndPlay(item, musicList).catch(() => {});
        },
        [musicList],
    );

    if (recent.length === 0) {
        return null;
    }

    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.track}
        >
            {recent.map(item => {
                const title =
                    firstNonBlank(item.title) ?? t('media.unknownTitle');
                return (
                    <Pressable
                        key={`${item.platform}:${item.id}`}
                        onPress={() => playFrom(item)}
                        accessibilityRole="button"
                        accessibilityLabel={title}
                        style={styles.item}
                    >
                        <MediaCover
                            source={
                                typeof item.artwork === 'string'
                                    ? item.artwork
                                    : undefined
                            }
                            fallbackIcon="disc-3"
                            size={ITEM_WIDTH}
                            radius={radius['2xl']}
                        />
                        <Text size="sm" numberOfLines={1}>
                            {title}
                        </Text>
                    </Pressable>
                );
            })}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    track: {
        gap: space.lg,
        paddingHorizontal: layout.screenGutter,
        paddingBottom: space.xs,
    },
    item: {
        width: ITEM_WIDTH,
        gap: 6,
    },
});
