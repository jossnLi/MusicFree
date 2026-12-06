import { useNavigation } from '@react-navigation/native';
import { FlashList } from '@shopify/flash-list';
import { useCallback, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppBar } from '@/components/layout/AppBar';
import { Screen } from '@/components/layout/Screen';
import { tabBarHeightFor } from '@/components/layout/tabBarLayout';
import { showToast } from '@/components/overlay';
import { ContentUnavailable } from '@/components/ui/ContentUnavailable';
import {
    LOCAL_PLAYLIST_TITLE_MAX_LENGTH,
    playlist,
    useLocalPlaylists,
    useStarredPlaylists,
} from '@/core/playlist';
import { layout, space } from '@/design';
import { useT } from '@/i18n';
import { stash } from '@/infra/stash';
import { isFiniteNumber } from '@/utils/guards';
import { mediaKey } from '@/utils/media';
import { firstNonBlank } from '@/utils/text';
import { MusicBar } from '@/widgets/MusicBar';
import { showTextPromptPanel } from '@/widgets/overlays/TextPromptPanel';

import { AmbientGlow } from './components/AmbientGlow';
import { PlaylistCard } from './components/PlaylistCard';
import { PlaylistTabs, type PlaylistTab } from './components/PlaylistTabs';
import { ResumeRow } from './components/ResumeRow';

import type { LocalPlaylist, StarredPlaylist } from '@/core/playlist';

/** 网格列数：手机上恒 2 列，封面刚好能一眼认出来 */
const COLUMNS = 2;
/** 列间距（dp） */
const COLUMN_GAP = space.md;

/**
 * 一行网格：本地歌单与收藏歌单用不同的取数（后者是插件媒体、字段更松），故按 tab 分成两类行
 * 一行里至多 2 张卡，末行只有一张时右侧留空（定宽而非撑满，半行是网格的诚实状态）
 */
type GridRow =
    | { kind: 'local'; key: string; cards: LocalPlaylist[] }
    | { kind: 'starred'; key: string; cards: StarredPlaylist[] };

/** 把一维列表按列数切成行 */
function chunkRows<T>(items: readonly T[]): T[][] {
    const rows: T[][] = [];
    for (let i = 0; i < items.length; i += COLUMNS) {
        rows.push(items.slice(i, i + COLUMNS));
    }
    return rows;
}

/**
 * 首页：环境光 + 大标题 + 继续收听 + 入口轨道 + 歌单封面网格 + 浮起的迷你播放条
 *
 * 首屏的叙事从「工具」改成「内容」：标题退成一句话，紧接着是最近在听的那张封面，
 * 之后才是一排入口与封面网格——封面永远是主角，入口只负责指向。
 * 单个 FlashList 承载网格，header 只订阅当前 tab 与歌单数据，高度稳定；
 * 宽屏下 header 与网格都限宽 listContentMaxWidth 居中，与其余媒体列表同一条内容列。
 * 左上角齿轮进设置：原抽屉里的入口（插件、外观、备份、关于…）已全部并进设置页。
 */
export default function HomeScreen() {
    const t = useT();
    const navigation = useNavigation();
    const [tab, setTab] = useState<PlaylistTab>('local');
    const local = useLocalPlaylists();
    const starred = useStarredPlaylists();
    const { width } = useWindowDimensions();
    const insets = useSafeAreaInsets();
    // 卡片宽度按限宽后的内容列算：宽屏上与列表行同列，手机上就是整宽减两侧内容线
    const contentWidth =
        Math.min(width, layout.listContentMaxWidth) - layout.screenGutter * 2;
    const cardWidth = Math.floor(
        (contentWidth - COLUMN_GAP * (COLUMNS - 1)) / COLUMNS,
    );

    const rows: GridRow[] =
        tab === 'local'
            ? chunkRows(local).map((cards, index) => ({
                  kind: 'local' as const,
                  key: `local-${index}`,
                  cards,
              }))
            : chunkRows(starred).map((cards, index) => ({
                  kind: 'starred' as const,
                  key: `starred-${index}`,
                  cards,
              }));

    const renderItem = useCallback(
        ({ item }: { item: GridRow }) => (
            <View
                style={[styles.row, { maxWidth: layout.listContentMaxWidth }]}
            >
                {item.kind === 'local'
                    ? item.cards.map(card => {
                          // favorite 的 title 存空、由 UI 按 kind 本地化
                          const isFavorite = card.kind === 'favorite';
                          return (
                              <PlaylistCard
                                  key={card.id}
                                  width={cardWidth}
                                  title={
                                      isFavorite
                                          ? t('media.favoritePlaylist')
                                          : card.title.trim() ||
                                            t('media.unknownTitle')
                                  }
                                  subtitle={t('media.songCount', {
                                      count: card.musicCount,
                                  })}
                                  artwork={firstNonBlank(card.artwork)}
                                  fallbackIcon={
                                      isFavorite ? 'heart' : 'list-music'
                                  }
                                  onPress={() =>
                                      navigation.navigate('PlaylistDetail', {
                                          id: card.id,
                                      })
                                  }
                              />
                          );
                      })
                    : item.cards.map(card => {
                          const count = isFiniteNumber(card.worksNum)
                              ? t('media.songCount', {
                                    count: card.worksNum,
                                })
                              : undefined;
                          return (
                              <PlaylistCard
                                  key={mediaKey(card)}
                                  width={cardWidth}
                                  title={
                                      firstNonBlank(card.title) ??
                                      t('media.unknownTitle')
                                  }
                                  subtitle={
                                      count ??
                                      firstNonBlank(card.platform) ??
                                      ''
                                  }
                                  artwork={firstNonBlank(
                                      card.artwork,
                                      card.coverImg,
                                  )}
                                  fallbackIcon="list-music"
                                  // 收藏（远程）歌单 → 插件详情页：DTO 存 stash、只传 ticket
                                  onPress={() => {
                                      const ticket = stash(card);
                                      navigation.navigate(
                                          'PluginPlaylistDetail',
                                          { ticket },
                                      );
                                  }}
                              />
                          );
                      })}
            </View>
        ),
        [cardWidth, navigation, t],
    );

    // 新建本地歌单：输入名 → createLocalPlaylist；成功切本地 tab 让新歌单（反应式出现）可见，失败留面板重试
    const createPlaylist = useCallback(() => {
        showTextPromptPanel<string>({
            title: t('home.playlists.createPlaylist'),
            placeholder: t('home.playlists.playlistName'),
            maxLength: LOCAL_PLAYLIST_TITLE_MAX_LENGTH,
            onSubmit: async name => {
                try {
                    const id = await playlist.createLocalPlaylist({
                        title: name.trim(),
                    });
                    setTab('local');
                    return { ok: true, result: id };
                } catch {
                    showToast(t('feedback.operationFailed'), { type: 'error' });
                    return { ok: false };
                }
            },
        });
    }, [t]);

    // 首页不压壁纸幕布（substrateVeil={false}）：这页的壁纸就是背景本身，幕布只会把它冲成一层白雾
    return (
        <Screen edges={[]} substrateVeil={false}>
            {/* 环境光：Screen 的第一个子节点，从状态栏后方一路铺下来，顶栏因此透明 */}
            <AmbientGlow />
            {/* 单行页头：大标题与导航动作同排，页面因此只剩一条顶栏、没有第二条横线 */}
            <AppBar
                title={t('home.library')}
                large
                leading={{
                    // 图标沿用菜单键（用户看着是菜单，行为是唯一的归宿：设置页）
                    icon: 'menu',
                    label: t('settings.title'),
                    onPress: () => navigation.navigate('Settings'),
                }}
                actions={[
                    {
                        icon: 'history',
                        label: t('home.a11y.openHistory'),
                        onPress: () => navigation.navigate('History'),
                    },
                    {
                        icon: 'search',
                        label: t('home.searchPrompt'),
                        onPress: () => navigation.navigate('SearchPage'),
                    },
                    {
                        icon: 'plus',
                        label: t('home.a11y.createPlaylist'),
                        onPress: createPlaylist,
                    },
                ]}
                style={styles.appBar}
            />
            <View style={styles.body}>
                <FlashList
                    data={rows}
                    keyExtractor={row => row.key}
                    // 两类行取数字段不同，分池回收避免切 tab 时复用到不匹配的行
                    getItemType={row => row.kind}
                    renderItem={renderItem}
                    showsVerticalScrollIndicator={false}
                    // 播放条与 tab 栏都是压在页面上的浮层，末行要让出两者叠加后的整条高度
                    contentContainerStyle={[
                        styles.content,
                        {
                            paddingBottom:
                                LIST_BOTTOM + tabBarHeightFor(insets.bottom),
                        },
                    ]}
                    ListHeaderComponent={
                        <View style={styles.header}>
                            <View style={styles.gutter}>
                                <ResumeRow />
                            </View>
                            <PlaylistTabs
                                tab={tab}
                                onTab={setTab}
                                counts={{
                                    local: local.length,
                                    starred: starred.length,
                                }}
                            />
                        </View>
                    }
                    ListEmptyComponent={
                        <ContentUnavailable
                            icon="list-music"
                            title={t('home.playlists.empty')}
                            style={styles.empty}
                        />
                    }
                />
            </View>
            {/* 浮在 tab 栏上方：tab 栏是压在页面上的浮层，播放条自己让出它的整条高度 */}
            <MusicBar floating aboveTabBar />
        </Screen>
    );
}

/** 网格末尾的呼吸留白（dp）：浮起播放条整条高度 + 一档余地，tab 栏的高度另加 */
const LIST_BOTTOM = space['3xl'] * 2 + space.xl;

const styles = StyleSheet.create({
    /** 顶栏透明：环境光从屏幕顶端铺下来，顶栏不能自己糊一层底把它截断 */
    appBar: {
        backgroundColor: 'transparent',
        borderBottomWidth: 0,
    },
    body: {
        flex: 1,
    },
    content: {
        paddingTop: space.sm,
        paddingBottom: LIST_BOTTOM,
    },
    header: {
        gap: space.lg,
        paddingBottom: space.md,
        paddingTop: space.xs,
    },
    gutter: {
        paddingHorizontal: layout.screenGutter,
    },
    row: {
        width: '100%',
        alignSelf: 'center',
        flexDirection: 'row',
        gap: COLUMN_GAP,
        paddingHorizontal: layout.screenGutter,
        marginBottom: space.xl,
    },
    empty: {
        paddingVertical: space['3xl'],
    },
});
