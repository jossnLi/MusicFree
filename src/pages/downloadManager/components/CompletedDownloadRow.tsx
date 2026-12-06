/**
 * 已完成的下载行：44 封面 + 一行标题 + 「体积 · 已入库」
 *
 * 与「全部歌曲」的行不同，这里的信息重点是「多大、进了库没有」，不是专辑与时长；
 * 高度压到 60，好让一屏里能同时看到总览、任务和几首已完成的。
 */
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { MediaCover } from '@/components/ui/MediaCover';
import { Text } from '@/components/ui/Text';
import { layout, radius, space } from '@/design';
import { useT } from '@/i18n';
import { formatFileSize } from '@/utils/number';
import { firstNonBlank } from '@/utils/text';

import type { MusicItem } from '@/types';

const COVER = 44;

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
        <Pressable
            onPress={() => onMore(item)}
            accessibilityRole="button"
            accessibilityLabel={`${title}，${meta}`}
            style={styles.row}
        >
            <MediaCover
                source={
                    typeof item.artwork === 'string' ? item.artwork : undefined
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
            <Icon
                name="ellipsis-vertical"
                size={16}
                color="textDisabled"
                strokeWidth={2.4}
            />
        </Pressable>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        height: 60,
        paddingHorizontal: layout.screenGutter,
    },
    text: {
        flex: 1,
        minWidth: 0,
        gap: 2,
    },
});
