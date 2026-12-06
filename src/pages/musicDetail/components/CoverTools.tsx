/**
 * 控件行下面那一排动作（设计稿 73）：收藏 · 加入歌单 · 分享
 *
 * 圆形毛玻璃片而不是裸图标：这一排压在封面自己身上，裸图标遇到同色封面会糊掉；
 * 一层半透白底 + 发丝边 + 轻投影，任何封面上都立得住，也给出可按的实感。
 * 读屏仍报全称，视觉上不配文案——配了会把封面挤小一档
 */
import { memo, useCallback } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { useColors } from '@/design';
import { useT } from '@/i18n';
import { showAddToPlaylistPanel } from '@/widgets/overlays/AddToPlaylistPanel';
import { showSharePosterPanel } from '@/widgets/overlays/SharePosterPanel';

import { useNowPlayingSongTools } from '../hooks/useNowPlayingSongTools';

import type { IconName } from '@/components/ui/icons.generated';

/** 圆形按钮直径（dp）；命中区就是它本身，已过 44 地板 */
const PILL_SIZE = 52;

function ActionPill({
    icon,
    label,
    active = false,
    disabled = false,
    onPress,
}: {
    icon: IconName;
    label: string;
    active?: boolean;
    disabled?: boolean;
    onPress: () => void;
}) {
    const colors = useColors();
    return (
        <Pressable
            onPress={disabled ? undefined : onPress}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ disabled, selected: active }}
            style={({ pressed }) => [
                styles.pill,
                {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    shadowColor: colors.shadow,
                },
                pressed && styles.pressed,
            ]}
        >
            <Icon
                name={icon}
                size="lg"
                color={active ? colors.primary : colors.text}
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
            <ActionPill
                icon={isFavorited ? 'heart-filled' : 'heart'}
                label={t('musicDetail.tools.favorite')}
                active={isFavorited}
                onPress={toggleFavorite}
            />
            <ActionPill
                icon="list-music"
                label={t('musicItemOptionsPanel.actions.addToPlaylist')}
                disabled={disabled}
                onPress={addToPlaylist}
            />
            <ActionPill
                icon="share-2"
                label={t('common.share')}
                disabled={disabled}
                onPress={share}
            />
        </View>
    );
});

const styles = StyleSheet.create({
    row: {
        height: PILL_SIZE,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-around',
    },
    pill: {
        width: PILL_SIZE,
        height: PILL_SIZE,
        borderRadius: PILL_SIZE / 2,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 2,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 10,
    },
    pressed: {
        opacity: 0.72,
    },
});
