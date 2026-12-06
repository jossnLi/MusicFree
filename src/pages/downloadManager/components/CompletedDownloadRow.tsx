/**
 * 已完成的下载行：48 封面 + 一行标题 + 「体积 · 已入库」
 *
 * 与「全部歌曲」的行不同，这里的信息重点是「多大、进了库没有」，不是专辑与时长；
 * 行高压到 72 左右，好让一屏里能同时看到总览、任务和几首已完成的。
 * 点行为播放，点尾部 ⋯ 才是条目菜单（与设计稿一致：菜单入口在尾部，不在长按里）。
 */
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { MediaCover } from '@/components/ui/MediaCover';
import { Text } from '@/components/ui/Text';
import { player } from '@/core/player';
import { layout, radius, space } from '@/design';
import { useT } from '@/i18n';
import { formatFileSize } from '@/utils/number';
import { firstNonBlank } from '@/utils/text';

import type { MusicItem } from '@/types';

const COVER = 48;

export function CompletedDownloadRow({
    item,
    sizeBytes,
    onMore,
}: {
    item: MusicItem;
    sizeBytes?: number;
    onMore: (item: MusicItem) => void;
}) {
    const t = useT();
    const title = firstNonBlank(item.title) ?? t('media.unknownTitle');
    const meta = `${formatFileSize(sizeBytes ?? 0)} · ${t(
        'downloadManager.completedMeta',
    )}`;
    return (
        <View style={styles.row}>
            <Pressable
                onPress={() => {
                    // 行是「一首能听的歌」：点即播放，失败由 player 的 onError 通道统一处理
                    player.play(item).catch(() => {});
                }}
                accessibilityRole="button"
                accessibilityLabel={`${title}，${meta}`}
                style={styles.body}
            >
                <MediaCover
                    source={
                        typeof item.artwork === 'string'
                            ? item.artwork
                            : undefined
                    }
                    fallbackIcon="disc-3"
                    size={COVER}
                    radius={radius.lg}
                />
                <View style={styles.text}>
                    <Text size="md" weight="medium" numberOfLines={1}>
                        {title}
                    </Text>
                    <Text size="sm" color="textSecondary" numberOfLines={1}>
                        {meta}
                    </Text>
                </View>
            </Pressable>
            <Pressable
                onPress={() => onMore(item)}
                accessibilityRole="button"
                accessibilityLabel={t('musicRow.a11y.more', { title })}
                hitSlop={space.sm}
                style={styles.more}
            >
                <Icon
                    name="ellipsis-vertical"
                    size={20}
                    color="textSecondary"
                    strokeWidth={2.4}
                />
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: layout.screenGutter,
    },
    body: {
        flex: 1,
        minWidth: 0,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        paddingVertical: space.sm,
    },
    text: {
        flex: 1,
        minWidth: 0,
        gap: 2,
    },
    more: {
        paddingLeft: space.md,
        paddingVertical: space.md,
    },
});
