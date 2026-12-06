import { memo, useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { useT } from '@/i18n';
import { showAddToPlaylistPanel } from '@/widgets/overlays/AddToPlaylistPanel';
import { showSharePosterPanel } from '@/widgets/overlays/SharePosterPanel';

import { useNowPlayingSongTools } from '../hooks/useNowPlayingSongTools';

import { ToolButton } from './ToolButton';

/**
 * 大封面下的一行动作（设计稿 73）：收藏 · 加入歌单 · 分享
 * 音质 / 倍速 / 下载 / 评论 / 歌词工具都收进顶栏的 ⋮ 溢出菜单，这一行只留最常用的三个
 */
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

    return (
        <View style={styles.row}>
            <ToolButton
                icon={isFavorited ? 'heart-filled' : 'heart'}
                label={t('musicDetail.tools.favorite')}
                accent={isFavorited}
                selected={isFavorited}
                accessibilityLabel={t('musicDetail.tools.favorite')}
                onPress={toggleFavorite}
            />
            <ToolButton
                icon="list-music"
                label={t('musicItemOptionsPanel.actions.addToPlaylist')}
                disabled={currentMusic == null}
                accessibilityLabel={t(
                    'musicItemOptionsPanel.actions.addToPlaylist',
                )}
                onPress={addToPlaylist}
            />
            <ToolButton
                icon="share-2"
                label={t('common.share')}
                disabled={currentMusic == null}
                accessibilityLabel={t('common.share')}
                onPress={share}
            />
        </View>
    );
});

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        justifyContent: 'space-around',
    },
});
