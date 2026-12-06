/**
 * 控件行下面那一排动作（设计稿 73）：收藏 · 加入歌单 · 分享
 * 只给图标不配文案：这一排贴页底、与控件行只隔一档，加字会立刻把封面挤小；
 * 读屏仍报全称。音质 / 倍速 / 下载 / 评论 / 歌词工具都在顶栏的 ⋮ 里
 */
import { memo, useCallback } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { layout, useColors } from '@/design';
import { useT } from '@/i18n';
import { showAddToPlaylistPanel } from '@/widgets/overlays/AddToPlaylistPanel';
import { showSharePosterPanel } from '@/widgets/overlays/SharePosterPanel';

import { useNowPlayingSongTools } from '../hooks/useNowPlayingSongTools';

import type { IconName } from '@/components/ui/icons.generated';

function ToolIcon({
    icon,
    label,
    active = false,
    onPress,
}: {
    icon: IconName;
    label: string;
    active?: boolean;
    onPress: () => void;
}) {
    const colors = useColors();
    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected: active }}
            style={styles.hit}
        >
            <Icon
                name={icon}
                size="lg"
                color={active ? colors.primary : colors.textSecondary}
            />
        </Pressable>
    );
}

export const CoverTools = memo(function CoverToolsBase() {
    const t = useT();
    const { currentMusic, isFavorited, toggleFavorite } =
        useNowPlayingSongTools();

    const addToPlaylist = useCallback(() => {
        const live = currentMusic;
        if (live) {
            showAddToPlaylistPanel({ items: [live], markAdded: true });
        }
    }, [currentMusic]);

    const share = useCallback(() => {
        const live = currentMusic;
        if (live) {
            showSharePosterPanel({
                title: live.title,
                artist: live.artist,
                artwork: live.artwork,
            });
        }
    }, [currentMusic]);

    const disabled = currentMusic == null;
    return (
        <View style={styles.row}>
            <ToolIcon
                icon={isFavorited ? 'heart-filled' : 'heart'}
                label={t('musicDetail.tools.favorite')}
                active={isFavorited}
                onPress={toggleFavorite}
            />
            {disabled ? (
                <View style={styles.hit} />
            ) : (
                <ToolIcon
                    icon="list-music"
                    label={t('musicItemOptionsPanel.actions.addToPlaylist')}
                    onPress={addToPlaylist}
                />
            )}
            {disabled ? (
                <View style={styles.hit} />
            ) : (
                <ToolIcon
                    icon="share-2"
                    label={t('common.share')}
                    onPress={share}
                />
            )}
        </View>
    );
});

const styles = StyleSheet.create({
    row: {
        height: layout.hitTarget,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-around',
    },
    hit: {
        width: layout.hitTarget,
        height: layout.hitTarget,
        alignItems: 'center',
        justifyContent: 'center',
    },
});
