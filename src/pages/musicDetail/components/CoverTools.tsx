/**
 * 控件行下面那一排动作（设计稿 73）：收藏 · 加入歌单 · 分享
 *
 * 只给图标不配文案：这一排贴页底、与控件行只隔一档，加字会把封面挤小一档。
 * 不用白色圆片——它压在页面已经收白的那一段（渐隐 0.97）上，白片等于看不见形状、
 * 只留下三个空心圆，反而比裸图标更散。这里用一条发丝分隔把「动作」与「传输」收成
 * 上下两层工具栏：线以上是播放控制，线以下是歌单级动作
 */
import { memo, useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { IconButton } from '@/components/ui/IconButton';
import { space, useColors } from '@/design';
import { useT } from '@/i18n';
import { showAddToPlaylistPanel } from '@/widgets/overlays/AddToPlaylistPanel';
import { showSharePosterPanel } from '@/widgets/overlays/SharePosterPanel';

import { useNowPlayingSongTools } from '../hooks/useNowPlayingSongTools';

export const CoverTools = memo(function CoverToolsBase() {
    const t = useT();
    const colors = useColors();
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
        <View
            style={[styles.row, { borderTopColor: colors.border }]}
            accessibilityRole="toolbar"
        >
            <IconButton
                icon={isFavorited ? 'heart-filled' : 'heart'}
                size="lg"
                tone={isFavorited ? 'primary' : 'textSecondary'}
                checked={isFavorited}
                accessibilityLabel={t('musicDetail.tools.favorite')}
                onPress={toggleFavorite}
            />
            <IconButton
                icon="list-music"
                size="lg"
                tone="textSecondary"
                disabled={disabled}
                accessibilityLabel={t(
                    'musicItemOptionsPanel.actions.addToPlaylist',
                )}
                onPress={addToPlaylist}
            />
            <IconButton
                icon="share-2"
                size="lg"
                tone="textSecondary"
                disabled={disabled}
                accessibilityLabel={t('common.share')}
                onPress={share}
            />
        </View>
    );
});

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: space['2xl'],
        paddingTop: space.md,
        borderTopWidth: StyleSheet.hairlineWidth,
    },
});
