/**
 * 搜索落地页：搜索历史 + 常听歌手 + 最近播放
 *
 * 三块都读真实数据（搜索历史 / 播放历史），不编「热门搜索」这类无出处的内容：
 * 输入框是空的，这时页面的作用是"帮我少打几个字"，而不是再堆一排要点的东西。
 * 顺序按"最近意图"排：刚搜过的词 → 常听的歌手（点一下就能以人名为词再搜）→ 最近听过什么。
 */
import { useCallback, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Icon } from '@/components/ui/Icon';
import { MediaCover } from '@/components/ui/MediaCover';
import { Text } from '@/components/ui/Text';
import { useHistory } from '@/core/history';
import { layout, radius, space, useColors } from '@/design';
import { useT } from '@/i18n';
import { firstNonBlank } from '@/utils/text';
import { showConfirmDialog } from '@/widgets/overlays/ConfirmDialog';

import {
    clearSearchHistory,
    removeSearchHistory,
    useSearchHistory,
} from '../lib/history';

/** 常听歌手最多取几个：一排胶囊刚好扫完，不做第二行 */
const ARTIST_LIMIT = 8;
/** 最近播放最多摆几张：横向货架是"提示"不是"列表" */
const RECENT_LIMIT = 10;
/** 最近播放的封面边长（dp） */
const RECENT_COVER = 96;

export function SearchLanding({
    onPick,
}: {
    /** 点历史 / 歌手 / 最近播放：以该词直接提交搜索 */
    onPick: (query: string) => void;
}) {
    const t = useT();
    const colors = useColors();
    const searched = useSearchHistory();
    const played = useHistory();

    // 常听歌手：按播放历史顺序取首个非空歌手名，去重；不做频次统计（历史本就有序）
    const artists = useMemo(() => {
        const out: string[] = [];
        for (const item of played) {
            const artist = firstNonBlank(item.artist);
            if (artist && !out.includes(artist)) {
                out.push(artist);
            }
            if (out.length >= ARTIST_LIMIT) {
                break;
            }
        }
        return out;
    }, [played]);

    const recent = useMemo(() => played.slice(0, RECENT_LIMIT), [played]);

    const clear = useCallback(async () => {
        const ok = await showConfirmDialog({
            title: t('search.clearHistoryConfirm.title'),
            message: t('search.clearHistoryConfirm.message'),
            danger: true,
        });
        if (ok) {
            clearSearchHistory();
        }
    }, [t]);

    const empty = searched.length === 0 && artists.length === 0;

    return (
        <ScrollView
            style={styles.fill}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
        >
            {searched.length > 0 ? (
                <View>
                    <View style={styles.header}>
                        <Text size="lg" weight="bold">
                            {t('search.history')}
                        </Text>
                        <Button
                            variant="ghost"
                            tone="neutral"
                            size="sm"
                            onPress={clear}
                        >
                            {t('common.clear')}
                        </Button>
                    </View>
                    <View style={styles.chips}>
                        {searched.map(query => (
                            <Chip
                                key={query}
                                label={query}
                                onPress={() => onPick(query)}
                                onLongPress={() => removeSearchHistory(query)}
                                accessibilityLabel={t(
                                    'search.a11y.searchHistory',
                                    {
                                        query,
                                    },
                                )}
                            />
                        ))}
                    </View>
                </View>
            ) : null}

            {artists.length > 0 ? (
                <View>
                    <View style={styles.header}>
                        <Text size="lg" weight="bold">
                            {t('search.frequentArtists')}
                        </Text>
                    </View>
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.chipRow}
                    >
                        {artists.map(artist => (
                            <Chip
                                key={artist}
                                label={artist}
                                onPress={() => onPick(artist)}
                                accessibilityLabel={t(
                                    'search.a11y.searchArtist',
                                    {
                                        artist,
                                    },
                                )}
                            />
                        ))}
                    </ScrollView>
                </View>
            ) : null}

            {recent.length > 0 ? (
                <View>
                    <View style={styles.header}>
                        <Text size="lg" weight="bold">
                            {t('search.recentPlayed')}
                        </Text>
                    </View>
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.shelf}
                    >
                        {recent.map(item => {
                            const title =
                                firstNonBlank(item.title) ??
                                t('media.unknownTitle');
                            return (
                                <Pressable
                                    key={`${item.platform}:${item.id}`}
                                    onPress={() => onPick(title)}
                                    accessibilityRole="button"
                                    accessibilityLabel={title}
                                    style={styles.recentItem}
                                >
                                    <MediaCover
                                        source={
                                            firstNonBlank(item.artwork) ??
                                            undefined
                                        }
                                        fallbackIcon="disc-3"
                                        size={RECENT_COVER}
                                        radius={radius.xl}
                                    />
                                    <Text size="sm" numberOfLines={1}>
                                        {title}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </ScrollView>
                </View>
            ) : null}

            {empty ? (
                <View style={styles.empty}>
                    <View
                        style={[
                            styles.emptyWell,
                            { backgroundColor: colors.surfaceVariant },
                        ]}
                    >
                        <Icon
                            name="search"
                            size={28}
                            color="textDisabled"
                            strokeWidth={2.2}
                        />
                    </View>
                    <Text size="md" weight="medium">
                        {t('search.emptyHint')}
                    </Text>
                    <Text
                        size="sm"
                        color="textSecondary"
                        style={styles.emptyDesc}
                    >
                        {t('search.emptyHintDesc')}
                    </Text>
                </View>
            ) : null}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    fill: {
        flex: 1,
    },
    content: {
        paddingTop: 0,
        paddingBottom: space['2xl'],
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: layout.screenGutter,
        paddingTop: space.lg,
        /** 右端 ghost 按钮自带水平内距已等于内容线，抵掉容器这侧内距免叠加 */
        marginRight: -space.lg,
    },
    chips: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        columnGap: space.sm,
        rowGap: space.md,
        paddingHorizontal: layout.screenGutter,
        paddingTop: space.sm,
    },
    chipRow: {
        gap: space.sm,
        paddingHorizontal: layout.screenGutter,
        paddingTop: space.sm,
    },
    shelf: {
        gap: space.md,
        paddingHorizontal: layout.screenGutter,
        paddingTop: space.sm,
    },
    recentItem: {
        width: RECENT_COVER,
        gap: 6,
    },
    empty: {
        alignItems: 'center',
        paddingTop: space['3xl'],
        paddingHorizontal: space['2xl'],
        gap: space.sm,
    },
    emptyWell: {
        width: 64,
        height: 64,
        borderRadius: radius.full,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: space.xs,
    },
    emptyDesc: {
        textAlign: 'center',
    },
});
