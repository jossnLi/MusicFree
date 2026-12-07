import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { useAtomValue } from 'jotai';
import { useCallback, useMemo, useState } from 'react';
import { StatusBar, StyleSheet, useWindowDimensions, View } from 'react-native';
import {
    useAnimatedScrollHandler,
    useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppBar } from '@/components/layout/AppBar';
import { ContentColumn } from '@/components/layout/ContentColumn';
import { ImmersiveAppBar } from '@/components/layout/ImmersiveAppBar';
import { useMiniPlayerDockSpace } from '@/components/layout/miniPlayerDock';
import { Image } from '@/components/ui/Image';
import { MediaList } from '@/components/ui/MediaList';
import { Text } from '@/components/ui/Text';
import { player, useHasCurrentMusic } from '@/core/player';
import { chromeIsDarkAtom, coverBackdrop, space, useColors } from '@/design';
import { useBackAction } from '@/hooks/useBackAction';
import { useContentGutter } from '@/hooks/useContentColumn';
import { useLayoutClass } from '@/hooks/useLayoutClass';
import { useT } from '@/i18n';
import { stash } from '@/infra/stash';
import { colord } from '@/utils/color';
import { mediaKey } from '@/utils/media';
import { firstNonBlank } from '@/utils/text';
import { useCurrentMusicKey } from '@/widgets/hooks/useCurrentMusicKey';
import { MusicRow } from '@/widgets/MusicRow';
import { showActionSheetPanel } from '@/widgets/overlays/ActionSheetPanel';
import { showAddToPlaylistPanel } from '@/widgets/overlays/AddToPlaylistPanel';
import { showMediaDescriptionPanel } from '@/widgets/overlays/MediaDescriptionPanel';
import { showMusicItemOptionsPanel } from '@/widgets/overlays/MusicItemOptionsPanel';
import { PlayAllBar } from '@/widgets/PlayAllBar';

import { CollectionHeader, COVER_HEIGHT } from './components/CollectionHeader';
import { CollectionSidePane } from './components/CollectionSidePane';
import {
    collectionDetailLayoutFor,
    collectionPaneVisibleHeightFor,
    collectionSidePaneFor,
    type PanesMeasurement,
} from './lib/layout';

import type { CollectionMenuAction, MusicCollectionDetailProps } from './types';
import type { ImmersiveAppBarAction } from '@/components/layout/ImmersiveAppBar';
import type { MusicItem } from '@/types';
import type { ActionSheetItem } from '@/widgets/overlays/ActionSheetPanel';

/**
 * 整页封面背景的模糊半径（dp）：封面只当氛围底，任何封面都不该跟正文抢注意力
 *
 * 与专辑 / 歌手沉浸页同一个思路（模糊封面 + 竖直暗幕），但这页铺满整屏、行也压在上面，
 * 所以暗幕比头部那几页更重：中下段接近实底，白字标题与灰字副标题才稳。
 */
const BACKDROP_BLUR = 48;
/** 竖直暗幕的位置分档（四档 alpha 见页内 scrimAt 调用） */
const BACKDROP_SCRIM_LOCATIONS = [0, 0.22, 0.55, 1] as const;
/** 整页都是封面：顶栏恒停在封面态、不转实底（实底会把封面盖掉） */
const APP_BAR_COVER_HEIGHT = 1_000_000;

/** source 菜单项 → ActionSheet 行 */ function toSheetItems(
    actions: readonly CollectionMenuAction[],
): ActionSheetItem[] {
    return actions.map(a => ({
        icon: a.icon,
        label: a.label,
        danger: a.danger,
        disabled: a.disabled,
        onPress: a.onPress,
    }));
}

/**
 * 歌单 / 集合详情页（业务 widget）：消费注入的 source，自持跨源动作（import core）
 */
export function MusicCollectionDetail({ source }: MusicCollectionDetailProps) {
    const currentKey = useCurrentMusicKey();
    const t = useT();
    const {
        header,
        musicList,
        listState,
        retryInitialLoad,
        errorMessage,
        pagination,
        star,
        sort,
        overflowActions,
        itemOptionsSource,
        editDisabledReason,
    } = source;

    const hasMusic = listState === 'ready' && musicList.length > 0;
    const canEdit = !editDisabledReason;

    const back = useBackAction();
    const navigation = useNavigation();
    const insets = useSafeAreaInsets();
    const layoutClass = useLayoutClass();
    const { width: windowWidth, height: windowHeight } = useWindowDimensions();
    // 左右安全区由 Screen 恒缩，分栏判据与栏宽都按扣掉后的内容宽算
    const contentWidth = windowWidth - insets.left - insets.right;
    const detailLayout = collectionDetailLayoutFor(
        layoutClass,
        contentWidth,
        windowHeight,
    );
    // 迷你播放条在场时分栏区止于它上方；缺席时分栏区铺到窗口底，左栏另补底部安全区
    const hasMusicBar = useHasCurrentMusic();
    const paneBottomInset = hasMusicBar ? 0 : insets.bottom;
    // 播放条占掉的那一档：页面壳把它让掉了，整页封面要自己往下多铺这一档，
    // 否则条下面露出的是页面底色、与上面的封面断成两块
    const dockSpace = useMiniPlayerDockSpace();
    // 分栏区实测（只在手机分栏量，连同当时迷你播放条在不在）：左栏构图与封面按它定
    const [panesMeasurement, setPanesMeasurement] =
        useState<PanesMeasurement>();
    const sidePane = collectionSidePaneFor(
        layoutClass,
        contentWidth,
        collectionPaneVisibleHeightFor(
            panesMeasurement,
            windowHeight,
            insets.top,
            insets.bottom,
            hasMusicBar,
        ),
    );
    // 平板竖屏：头部 banner 内容线 16 → 32（手机 undefined、styles.banner 原样）
    const gutter = useContentGutter();
    const colors = useColors();
    const [failedBackdrop, setFailedBackdrop] = useState<string>();
    const backdropArtwork = firstNonBlank(header.artwork);
    // 整页封面：有封面且背景层没加载失败时，页面背景就是这张封面（失败则退回普通底色版式）。
    // 列表真为空（含加载失败）时也退回普通版式——空态文案吃的是页面主题色，压在封面上会看不见
    const immersive =
        backdropArtwork !== undefined &&
        failedBackdrop !== backdropArtwork &&
        (listState === 'loading' || musicList.length > 0);
    // 暗幕四档：同一基色（coverScrim）按纵向分档加浓，保证任何亮度封面上白字都站得住
    const scrimAt = (alpha: number) =>
        colord(colors.coverScrim).alpha(alpha).toRgbString();
    // 横屏用普通 AppBar，StatusBar 得自己渲染（页面 Screen 关了 statusBar，原本由 ImmersiveAppBar 承担）
    const chromeIsDark = useAtomValue(chromeIsDarkAtom);
    // 列表底部让出安全区：无播放条时最后一行不被系统手势区遮挡；有播放条时安全区由那条自己垫
    const listContentStyle = useMemo(
        () => ({ paddingBottom: hasMusicBar ? 0 : insets.bottom }),
        [hasMusicBar, insets.bottom],
    );
    const scrollY = useSharedValue(0);
    const onScroll = useAnimatedScrollHandler(event => {
        scrollY.value = event.contentOffset.y;
    });

    const playFrom = useCallback(
        (item: MusicItem) => {
            player.replaceQueueAndPlay(item, [...musicList]).catch(() => {});
        },
        [musicList],
    );
    const addAll = useCallback(() => {
        if (musicList.length > 0) {
            // 新建歌单时预填当前集合标题：整表加入时可直接沿用其名
            showAddToPlaylistPanel({
                items: musicList,
                suggestedPlaylistName: header.title,
            });
        }
    }, [musicList, header.title]);
    const openSearch = useCallback(() => {
        if (musicList.length === 0) {
            return;
        }
        // 列表快照含插件私有字段、不可靠序列化 → 存 stash 只传 ticket；播放/来源上下文由搜索页据此重建
        const ticket = stash({
            musicList: [...musicList],
            itemOptionsSource,
            title: header.title,
        });
        navigation.navigate('SearchInList', { ticket });
    }, [musicList, itemOptionsSource, header.title, navigation]);
    // 多选批量页：本地歌单可拖拽 / 移除，其余源只读（曲目快照经 stash 交付，插件私有字段不进导航参数）
    const openMultiSelect = useCallback(() => {
        if (musicList.length === 0) {
            return;
        }
        navigation.navigate(
            'MusicSelection',
            itemOptionsSource.kind === 'localPlaylist'
                ? {
                      kind: 'localPlaylist',
                      playlistId: itemOptionsSource.playlistId,
                  }
                : { kind: 'generic', ticket: stash([...musicList]) },
        );
    }, [musicList, itemOptionsSource, navigation]);

    const openDescription = useCallback(() => {
        if (header.description) {
            showMediaDescriptionPanel({
                title: header.title,
                description: header.description,
            });
        }
    }, [header]);
    const openItemMenu = useCallback(
        (item: MusicItem) => {
            showMusicItemOptionsPanel({ item, source: itemOptionsSource });
        },
        [itemOptionsSource],
    );
    const pickSort = useCallback(() => {
        if (!sort) {
            return;
        }
        showActionSheetPanel({
            title: t('media.sort'),
            items: sort.options.map(o => ({
                label: o.label,
                selected: o.key === sort.activeKey,
                onPress: () => sort.onSelect(o.key),
            })),
        });
    }, [sort, t]);

    // ⋮ 的契约是「本页能做的事的完整清单」：widget 自持的跨源项在前，source 的源特定项在后
    // 「批量管理」与操作条上的图标是同一入口，此处的重复是清单完整性所必需
    // 两个动作数组每次渲染现构：t 是稳定的模块函数，放进 useMemo 会在切换语言后留住旧译文
    const menuActions: CollectionMenuAction[] = [
        ...(hasMusic
            ? [
                  {
                      icon: 'list-checks' as const,
                      label: t('musicCollectionDetail.batchManage'),
                      onPress: openMultiSelect,
                  },
                  {
                      icon: 'folder-plus' as const,
                      label: t('musicCollectionDetail.addToPlaylist'),
                      onPress: addAll,
                  },
              ]
            : []),
        ...overflowActions,
    ];
    const openOverflowMenu = () => {
        if (menuActions.length > 0) {
            showActionSheetPanel({ items: toSheetItems(menuActions) });
        }
    };
    // 搜索常驻顶栏（唯一不随滚动消失的表面）；空列表无可搜内容 → 不渲染
    const appBarActions: ImmersiveAppBarAction[] = hasMusic
        ? [
              {
                  icon: 'search',
                  label: t('common.search'),
                  onPress: openSearch,
              },
          ]
        : [];

    const renderItem = useCallback(
        ({ item, index }: { item: MusicItem; index: number }) => (
            <MusicRow
                item={item}
                position={index + 1}
                onPress={playFrom}
                onMore={openItemMenu}
                onCover={immersive}
            />
        ),
        [playFrom, openItemMenu, immersive],
    );

    const listHeader = (
        <View>
            <CollectionHeader
                header={header}
                star={star}
                onPressDescription={openDescription}
                immersive={immersive}
            />
            {editDisabledReason ? (
                <Text
                    size="sm"
                    color="warning"
                    style={gutter ? [styles.banner, gutter] : styles.banner}
                >
                    {editDisabledReason}
                </Text>
            ) : null}
            {hasMusic ? (
                // header 不经行容器，平板要自己对齐到与行同一内容列
                <ContentColumn kind="list">
                    <PlayAllBar
                        musicList={musicList}
                        onSort={sort ? pickSort : undefined}
                        onMultiSelect={openMultiSelect}
                        sortDisabled={!canEdit}
                        onCover={immersive}
                    />
                </ContentColumn>
            ) : null}
        </View>
    );

    const empty =
        listState === 'error'
            ? {
                  icon: 'triangle-alert' as const,
                  title: errorMessage ?? t('feedback.loadFailed'),
                  action: retryInitialLoad
                      ? { label: t('common.retry'), onPress: retryInitialLoad }
                      : undefined,
              }
            : {
                  icon: 'list-music' as const,
                  title: t('musicCollectionDetail.emptyTitle'),
              };

    // 分栏（平板横屏 / 够宽的横向手机窗口）：头部固定为左栏（不随滚动收起），右栏列表满高滚动；
    // 顶栏改普通 AppBar（无折叠联动）
    if (detailLayout === 'panes') {
        return (
            <View style={styles.container}>
                <StatusBar
                    barStyle={chromeIsDark ? 'light-content' : 'dark-content'}
                />
                <AppBar
                    leading={back}
                    actions={appBarActions}
                    overflow={
                        menuActions.length > 0
                            ? { onPress: openOverflowMenu }
                            : undefined
                    }
                />
                <View
                    style={styles.panes}
                    onLayout={
                        layoutClass === 'phone'
                            ? e => {
                                  const { height } = e.nativeEvent.layout;
                                  // 高度与播放条在场与否都没变时沿用原对象，不让整页重渲
                                  setPanesMeasurement(prev =>
                                      prev?.height === height &&
                                      prev.hasMusicBar === hasMusicBar
                                          ? prev
                                          : { height, hasMusicBar },
                                  );
                              }
                            : undefined
                    }
                >
                    <CollectionSidePane
                        width={sidePane.width}
                        coverSize={sidePane.coverSize}
                        variant={sidePane.variant}
                        bottomInset={paneBottomInset}
                        header={header}
                        star={star}
                        banner={editDisabledReason}
                        musicList={hasMusic ? musicList : []}
                        onSort={sort ? pickSort : undefined}
                        onMultiSelect={openMultiSelect}
                        sortDisabled={!canEdit}
                    />
                    <View style={styles.listPane}>
                        <MediaList
                            locateCurrent
                            locateKey={currentKey}
                            data={musicList}
                            renderItem={renderItem}
                            keyExtractor={mediaKey}
                            maintainVisibleContentPosition={false}
                            // 手机分栏：行已在栏里，限宽按栏兜底（listMaxWidth），不按整窗套 640；平板走内容列
                            inPane={layoutClass === 'phone'}
                            isLoading={listState === 'loading'}
                            hasNextPage={pagination?.hasMore ?? false}
                            isFetchingNextPage={
                                pagination?.isLoadingMore ?? false
                            }
                            isFetchNextPageError={
                                pagination?.hasLoadMoreError ?? false
                            }
                            onEndReached={pagination?.loadMore}
                            onRetryNextPage={pagination?.loadMore}
                            empty={empty}
                            contentContainerStyle={listContentStyle}
                        />
                    </View>
                </View>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {immersive && backdropArtwork ? (
                // 整页封面背景：底层近黑幕布 + 模糊封面 + 竖直暗幕，列表与头部都压在它上面。
                // bottom 负出播放条那一档：让位是在页面壳上做的，底图得自己跟着往下铺
                <View
                    style={[
                        StyleSheet.absoluteFill,
                        dockSpace > 0 ? { bottom: -dockSpace } : null,
                    ]}
                    pointerEvents="none"
                >
                    <View
                        style={[
                            StyleSheet.absoluteFill,
                            { backgroundColor: colors.coverVeil },
                        ]}
                    />
                    <Image
                        key={backdropArtwork}
                        source={backdropArtwork}
                        blurRadius={BACKDROP_BLUR}
                        transition={0}
                        pointerEvents="none"
                        style={[StyleSheet.absoluteFill, styles.backdropArt]}
                        onError={() => setFailedBackdrop(backdropArtwork)}
                    />
                    <LinearGradient
                        colors={[
                            scrimAt(0.45),
                            scrimAt(0.5),
                            scrimAt(0.68),
                            scrimAt(0.82),
                        ]}
                        locations={BACKDROP_SCRIM_LOCATIONS}
                        style={StyleSheet.absoluteFill}
                    />
                </View>
            ) : null}
            <MediaList
                locateCurrent
                locateKey={currentKey}
                data={musicList}
                renderItem={renderItem}
                keyExtractor={mediaKey}
                ListHeaderComponent={listHeader}
                onScroll={onScroll}
                maintainVisibleContentPosition={false}
                isLoading={listState === 'loading'}
                hasNextPage={pagination?.hasMore ?? false}
                isFetchingNextPage={pagination?.isLoadingMore ?? false}
                isFetchNextPageError={pagination?.hasLoadMoreError ?? false}
                onEndReached={pagination?.loadMore}
                onRetryNextPage={pagination?.loadMore}
                empty={empty}
                contentContainerStyle={listContentStyle}
            />
            <ImmersiveAppBar
                scrollY={scrollY}
                coverHeight={immersive ? APP_BAR_COVER_HEIGHT : COVER_HEIGHT}
                title={header.title}
                onBack={back.onPress}
                actions={appBarActions}
                onOverflow={
                    menuActions.length > 0 ? openOverflowMenu : undefined
                }
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    /** 氛围封面：半透叠在近黑幕布上，压住任何封面的原色，只留一层色雾 */
    backdropArt: {
        opacity: coverBackdrop.artOpacity,
    },
    banner: {
        paddingHorizontal: space.lg,
        paddingTop: space.sm,
    },
    panes: {
        flex: 1,
        flexDirection: 'row',
    },
    listPane: {
        flex: 1,
        minWidth: 0,
    },
});
