import { StyleSheet, View } from 'react-native';

import { MediaCover } from '@/components/ui/MediaCover';
import { Text } from '@/components/ui/Text';
import { layout, radius, space } from '@/design';
import { useT } from '@/i18n';
import { firstNonBlank } from '@/utils/text';

import type { MusicItem } from '@/types';

/** 头部封面边长：比列表缩略图大一档，让头部像有意为之的区域而非挤出来的一条 */
const COVER_SIZE = 56;

/** 评论页顶部的归属信息条：说明「在看哪首歌的评论」，不可点、不入焦点序列 */
export function CommentsHeader({ item }: { item: MusicItem }) {
    const t = useT();
    // 插件 DTO 不可信：展示字段非字符串 / 全空白一律当缺失
    const title = firstNonBlank(item.title) ?? t('media.unknownTitle');
    const artist = firstNonBlank(item.artist) ?? t('media.unknownArtist');
    return (
        <View
            style={styles.header}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
        >
            <MediaCover
                source={item.artwork}
                fallbackIcon="disc-3"
                size={COVER_SIZE}
                radius={radius.lg}
            />
            <View style={styles.text}>
                <Text size="lg" numberOfLines={1}>
                    {title}
                </Text>
                <Text size="sm" color="textSecondary" numberOfLines={1}>
                    {artist}
                </Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        paddingHorizontal: layout.screenGutter,
        paddingVertical: space.md,
    },
    text: {
        flex: 1,
        gap: space.xs,
    },
});
