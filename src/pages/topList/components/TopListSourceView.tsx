import { useNavigation } from '@react-navigation/native';
import { FlashList } from '@shopify/flash-list';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ContentUnavailable } from '@/components/ui/ContentUnavailable';
import { Icon } from '@/components/ui/Icon';
import { Loading } from '@/components/ui/Loading';
import { MediaCover } from '@/components/ui/MediaCover';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Text } from '@/components/ui/Text';
import { layout, radius, space, useColors } from '@/design';
import { useGutterExtra } from '@/hooks/useContentColumn';
import { useFullWidthGridColumns } from '@/hooks/useFullWidthGridColumns';
import { useT } from '@/i18n';
import { stash } from '@/infra/stash';
import { firstNonBlank } from '@/utils/text';
import { useTabPageBottomInset } from '@/widgets/MusicBar';

import { useTopLists } from '../hooks/useTopLists';

import type { Plugin } from '@/core/plugin';
import type { PlaylistItemBase } from '@/types';

/** 榜单格宽下限：手机上按 111dp 排，一屏正好三列（与设计稿一致） */
const RANK_CELL_IDEAL = 111;

/** 榜首大图高度：够放下两行字与一枚播放键，又不至于把首屏挤满 */
const HERO_HEIGHT = 190;

type Row =
    | { key: string; type: 'meta'; count: number }
    | { key: string; type: 'hero'; item: PlaylistItemBase; kicker: string }
    | { key: string; type: 'section'; title: string }
    | {
          key: string;
          type: 'grid';
          cells: { item: PlaylistItemBase; rank: number }[];
      };

/** 榜首大图：铺满整块的封面（不是方形），缺图时落到底色 + 图标 */
function HeroArt({ item }: { item: PlaylistItemBase }) {
    const colors = useColors();
    const source = firstNonBlank(item.artwork, item.coverImg);
    if (!source) {
        return (
            <View
                style={[
                    StyleSheet.absoluteFill,
                    styles.heroFallback,
                    { backgroundColor: colors.surfaceVariant },
                ]}
            >
                <Icon name="list-music" size={40} color="textDisabled" />
            </View>
        );
    }
    return (
        <Image
            source={source}
            contentFit="cover"
            transition={200}
            style={StyleSheet.absoluteFill}
        />
    );
}
/** 名次角标：01…N，压在封面左上角 */
function RankBadge({ rank }: { rank: number }) {
    const colors = useColors();
    return (
        <View style={[styles.badge, { backgroundColor: colors.text }]}>
            <Text size="xs" weight="bold" color="background">
                {String(rank).padStart(2, '0')}
            </Text>
        </View>
    );
}

/** 榜单格：方封面 + 名次角标 + 一行标题 */
function RankCell({
    item,
    rank,
    onPress,
}: {
    item: PlaylistItemBase;
    rank: number;
    onPress: (item: PlaylistItemBase) => void;
}) {
    const t = useT();
    const title = firstNonBlank(item.title) ?? t('media.unknownTitle');
    return (
        <Pressable
            onPress={() => onPress(item)}
            accessibilityRole="button"
            accessibilityLabel={title}
            style={styles.cellInner}
        >
            <View style={styles.coverBox}>
                <MediaCover
                    source={firstNonBlank(item.artwork, item.coverImg)}
                    fallbackIcon="list-music"
                />
                <RankBadge rank={rank} />
            </View>
            <Text size="sm" numberOfLines={1}>
                {title}
            </Text>
        </Pressable>
    );
}

/**
 * 单个插件源的榜单内容：榜首大图 + 分组名次网格
 *
 * 大图取该源第一个分组的第一张榜——它是这一屏里「最该点进去的那一个」，
 * 用与详情页同一张封面撑满，右下角一枚播放键直达。
 * 网格三列、名次全源连续编号（01…N），换源重新从 01 开始。
 */
export function TopListSourceView({ plugin }: { plugin: Plugin }) {
    const t = useT();
    const colors = useColors();
    const navigation = useNavigation();
    const { data, isLoading, isLoadingError, refetch } = useTopLists(plugin);
    const { columns, onLayout: onGridLayout } = useFullWidthGridColumns(
        RANK_CELL_IDEAL,
        3,
    );

    // 榜单总数：列表第一行的「共 N 个榜」，与列表同源，避免两处各算一遍
    const total = useMemo(
        () =>
            (data ?? []).reduce(
                (sum, group) => sum + (group.data ?? []).filter(Boolean).length,
                0,
            ),
        [data],
    );

    const rows = useMemo<Row[]>(() => {
        const groups = (data ?? [])
            .map(group => ({
                title: firstNonBlank(group.title) ?? '',
                items: (group.data ?? []).filter(Boolean),
            }))
            .filter(group => group.items.length > 0);
        if (groups.length === 0) {
            return [];
        }
        const out: Row[] = [];
        // 体量交代一行就够：页头不再压摘要，这里紧跟源名之后
        if (total > 0) {
            out.push({ key: 'meta', type: 'meta', count: total });
        }
        const first = groups[0];
        const hero = first?.items[0];
        if (hero) {
            out.push({
                key: 'hero',
                type: 'hero',
                item: hero,
                kicker: t('topList.heroKicker'),
            });
        }

        // 名次全源连续：设计稿里 01…06 不分段，用户扫一眼就知道整个源的体量
        let rank = 1;
        for (const group of groups) {
            out.push({
                key: `section-${group.title}`,
                type: 'section',
                title: group.title,
            });
            for (let i = 0; i < group.items.length; i += columns) {
                out.push({
                    key: `grid-${group.title}-${i}`,
                    type: 'grid',
                    cells: group.items
                        .slice(i, i + columns)
                        .map(item => ({ item, rank: rank++ })),
                });
            }
        }
        return out;
    }, [data, columns, t, total]);

    // 页底压着迷你播放条与 tab 栏——两者都不占布局，列表自己让出这一档
    const bottomInset = useTabPageBottomInset();
    const gutterExtra = useGutterExtra();
    const contentStyle = useMemo(
        () => ({
            paddingBottom: space.lg + bottomInset,
            ...gutterExtra,
        }),
        [bottomInset, gutterExtra],
    );

    const openTopList = useCallback(
        (item: PlaylistItemBase) => {
            const ticket = stash(item);
            navigation.navigate('TopListDetail', { ticket });
        },
        [navigation],
    );

    const renderItem = useCallback(
        ({ item }: { item: Row }) => {
            switch (item.type) {
                case 'meta': {
                    return (
                        <View
                            style={
                                gutterExtra
                                    ? [styles.meta, gutterExtra]
                                    : styles.meta
                            }
                        >
                            <Text size="sm" color="textSecondary">
                                {t('topList.summary', { count: item.count })}
                            </Text>
                        </View>
                    );
                }
                case 'hero': {
                    const title =
                        firstNonBlank(item.item.title) ??
                        t('media.unknownTitle');
                    return (
                        <Pressable
                            onPress={() => openTopList(item.item)}
                            accessibilityRole="button"
                            accessibilityLabel={title}
                            style={styles.hero}
                        >
                            <HeroArt item={item.item} />
                            <LinearGradient
                                pointerEvents="none"
                                colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.62)']}
                                locations={[0.35, 1]}
                                style={StyleSheet.absoluteFill}
                            />
                            <View style={styles.heroText}>
                                <Text
                                    size="xs"
                                    weight="bold"
                                    color="onPrimary"
                                    numberOfLines={1}
                                    style={styles.heroKicker}
                                >
                                    {item.kicker}
                                </Text>
                                <Text
                                    size="2xl"
                                    weight="bold"
                                    color="onPrimary"
                                    numberOfLines={2}
                                    style={styles.heroTitle}
                                >
                                    {title}
                                </Text>
                                {firstNonBlank(item.item.description) ? (
                                    <Text
                                        size="sm"
                                        color="onPrimary"
                                        numberOfLines={1}
                                        style={styles.heroDesc}
                                    >
                                        {item.item.description}
                                    </Text>
                                ) : null}
                            </View>
                            <View
                                style={[
                                    styles.heroPlay,
                                    { backgroundColor: colors.primary },
                                ]}
                            >
                                <Icon
                                    name="play"
                                    size={20}
                                    color="onPrimary"
                                    strokeWidth={2.4}
                                />
                            </View>{' '}
                        </Pressable>
                    );
                }
                case 'section':
                    return <SectionHeader title={item.title} />;
                case 'grid':
                    return (
                        <View style={styles.gridRow}>
                            {Array.from({ length: columns }, (_, i) => {
                                const cell = item.cells[i];
                                return (
                                    <View key={i} style={styles.cell}>
                                        {cell ? (
                                            <RankCell
                                                item={cell.item}
                                                rank={cell.rank}
                                                onPress={openTopList}
                                            />
                                        ) : null}
                                    </View>
                                );
                            })}
                        </View>
                    );
            }
        },
        [t, columns, openTopList, colors.primary, gutterExtra],
    );

    let content;
    if (isLoading) {
        content = <Loading variant="fullscreen" />;
    } else if (isLoadingError) {
        content = (
            <ContentUnavailable
                icon="triangle-alert"
                title={t('topList.loadError')}
                action={{
                    label: t('common.retry'),
                    onPress: () => {
                        refetch();
                    },
                }}
                style={styles.fill}
            />
        );
    } else if (rows.length === 0) {
        content = (
            <ContentUnavailable
                icon="list-music"
                title={t('topList.empty')}
                style={styles.fill}
            />
        );
    } else {
        content = (
            <FlashList
                data={rows}
                keyExtractor={row => row.key}
                renderItem={renderItem}
                getItemType={row => row.type}
                contentContainerStyle={contentStyle}
                showsVerticalScrollIndicator={false}
            />
        );
    }

    // 网格容器稳定挂载、跨加载 / 空态分支不卸载：列数按它的实测宽算
    return (
        <View style={styles.fill} onLayout={onGridLayout}>
            {content}
        </View>
    );
}

const styles = StyleSheet.create({
    fill: { flex: 1 },
    meta: {
        paddingHorizontal: layout.screenGutter,
        paddingTop: space.xs,
        paddingBottom: space.sm,
    },
    hero: {
        height: HERO_HEIGHT,
        marginHorizontal: layout.screenGutter,
        marginBottom: space.xs,
        borderRadius: radius['2xl'],
        overflow: 'hidden',
        justifyContent: 'flex-end',
    },
    heroFallback: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    heroText: {
        paddingHorizontal: space.lg,
        paddingBottom: space.lg,
        gap: 2,
        paddingRight: 72,
    },
    heroTitle: {
        letterSpacing: -0.3,
    },
    heroKicker: {
        opacity: 0.72,
        marginBottom: 2,
    },
    heroDesc: {
        opacity: 0.82,
    },
    heroPlay: {
        position: 'absolute',
        right: space.lg,
        bottom: space.lg,
        width: 44,
        height: 44,
        borderRadius: radius.full,
        alignItems: 'center',
        justifyContent: 'center',
    },
    gridRow: {
        flexDirection: 'row',
        gap: space.md,
        paddingHorizontal: layout.screenGutter,
        paddingBottom: space.lg,
    },
    cell: {
        flex: 1,
    },
    cellInner: {
        gap: 6,
    },
    coverBox: {
        aspectRatio: 1,
        borderRadius: radius['2xl'],
        overflow: 'hidden',
    },
    badge: {
        position: 'absolute',
        top: 6,
        left: 6,
        minWidth: 24,
        height: 18,
        paddingHorizontal: 6,
        borderRadius: radius.full,
        backgroundColor: 'rgba(0,0,0,0.42)',
        alignItems: 'center',
        justifyContent: 'center',
    },
});
