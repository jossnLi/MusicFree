/**
 * 推荐页顶部的「精选」大卡：封面铺满 + 底部渐深 + 分类眉标 / 标题 / 说明 + 播放入口
 *
 * 之前是一张白卡里摆 92 的方封面：卡片面积大半是空的，夹在两排胶囊下面像一块白板。
 * 现在让封面自己当卡面——整张图铺满、底部压暗，文字直接落在图上，视觉上从「列表项」
 * 变成「一张正在推荐的歌单」。眉标仍是当前分类名（深夜 / 通勤 / 跑步），与上面的胶囊对得上。
 *
 * 交互分两层：点卡面进歌单详情；点右下角主色钮直接播这个歌单的首屏曲目，
 * 不用先跳进去再点「全部播放」。
 */
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { showToast } from '@/components/overlay';
import { Icon } from '@/components/ui/Icon';
import { Image } from '@/components/ui/Image';
import { Text } from '@/components/ui/Text';
import { player } from '@/core/player';
import { usePlugin } from '@/core/plugin';
import { layout, radius, space, useColors } from '@/design';
import { useT } from '@/i18n';
import { firstNonBlank } from '@/utils/text';

import type { PlaylistItemBase } from '@/types';

/** 卡高（dp）：约 2:1，手机上一屏能同时看到卡片与第一排封面 */
const HERO_HEIGHT = 172;
/** 播放入口直径（dp） */
const PLAY_SIZE = 44;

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
    const plugin = usePlugin(item.platform);
    const [busy, setBusy] = useState(false);

    const title = firstNonBlank(item.title) ?? t('media.unknownTitle');
    const subtitle = firstNonBlank(item.description);
    const artwork = firstNonBlank(item.artwork, item.coverImg);

    // 直接播放：只取首屏曲目（插件分页时与详情页「全部播放」同口径），失败走 toast
    const playAll = useCallback(async () => {
        const getPlaylistInfo = plugin?.methods.getPlaylistInfo;
        if (!getPlaylistInfo || busy) {
            return;
        }
        setBusy(true);
        try {
            const page = await getPlaylistInfo(item, 1);
            const songs = page?.musicList ?? [];
            if (songs.length === 0) {
                showToast(t('feedback.operationFailed'), { type: 'error' });
                return;
            }
            await player.playAll(songs);
        } catch {
            showToast(t('feedback.operationFailed'), { type: 'error' });
        } finally {
            setBusy(false);
        }
    }, [plugin, item, busy, t]);

    return (
        <Pressable
            onPress={() => onPress(item)}
            accessibilityRole="button"
            accessibilityLabel={title}
            style={({ pressed }) => [
                styles.hero,
                pressed ? styles.heroPressed : null,
            ]}
        >
            {artwork ? (
                <Image source={artwork} style={StyleSheet.absoluteFill} />
            ) : (
                <View
                    style={[
                        StyleSheet.absoluteFill,
                        styles.fallback,
                        { backgroundColor: colors.surfaceVariant },
                    ]}
                >
                    <Icon
                        name="list-music"
                        size={40}
                        color="textDisabled"
                        strokeWidth={2}
                    />
                </View>
            )}
            <LinearGradient
                colors={['rgba(0,0,0,0)', colors.coverScrim]}
                locations={[0.3, 1]}
                style={StyleSheet.absoluteFill}
            />
            <View style={styles.body}>
                {kicker ? (
                    <Text
                        size="xs"
                        weight="medium"
                        color="coverTextSecondary"
                        numberOfLines={1}
                    >
                        {kicker}
                    </Text>
                ) : null}
                <Text
                    size="2xl"
                    weight="bold"
                    color="coverText"
                    numberOfLines={2}
                >
                    {title}
                </Text>
                {subtitle ? (
                    <Text
                        size="sm"
                        color="coverTextSecondary"
                        numberOfLines={1}
                    >
                        {subtitle}
                    </Text>
                ) : null}
            </View>
            <Pressable
                onPress={playAll}
                disabled={busy}
                accessibilityRole="button"
                accessibilityLabel={t('playAllBar.playAll')}
                style={[styles.play, { backgroundColor: colors.primary }]}
            >
                {busy ? (
                    <ActivityIndicator size="small" color={colors.onPrimary} />
                ) : (
                    <Icon
                        name="play"
                        size={20}
                        color="onPrimary"
                        strokeWidth={2.4}
                    />
                )}
            </Pressable>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    hero: {
        height: HERO_HEIGHT,
        marginHorizontal: layout.screenGutter,
        marginTop: space.sm,
        marginBottom: space.sm,
        borderRadius: radius['2xl'],
        overflow: 'hidden',
        justifyContent: 'flex-end',
    },
    heroPressed: {
        opacity: 0.92,
    },
    fallback: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    body: {
        padding: space.lg,
        paddingRight: space.lg + PLAY_SIZE + space.md,
        gap: 2,
    },
    play: {
        position: 'absolute',
        right: space.lg,
        bottom: space.lg,
        width: PLAY_SIZE,
        height: PLAY_SIZE,
        borderRadius: radius.full,
        alignItems: 'center',
        justifyContent: 'center',
    },
});
