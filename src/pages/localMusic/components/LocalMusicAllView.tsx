import { useCallback, useMemo } from 'react';
import { View } from 'react-native';

import { MediaList } from '@/components/ui/MediaList';
import { paneRowStyleFor } from '@/components/ui/mediaListLayout';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { localMusic, useLocalMusicList } from '@/core/localMusic';
import { player } from '@/core/player';
import { space } from '@/design';
import { useLayoutClass } from '@/hooks/useLayoutClass';
import { useT } from '@/i18n';
import { mediaKey } from '@/utils/media';
import { useCurrentMusicKey } from '@/widgets/hooks/useCurrentMusicKey';
import { useTabPageBottomInset } from '@/widgets/MusicBar';
import { MusicRow } from '@/widgets/MusicRow';
import { showMusicItemOptionsPanel } from '@/widgets/overlays/MusicItemOptionsPanel';

import { useLibraryInPane } from '../hooks/useLibraryInPane';

import { RecentlyAddedShelf } from './RecentlyAddedShelf';

import type { MusicItem } from '@/types';

/**
 * 「全部」曲目视图：最近添加货架 + 全部歌曲列表
 * 排序 / 多选 / 重扫 / 清空统一收在顶栏 ⋮ 里（与设计稿一致：小标题右侧不再挂图标）
 * 扫描进度不在此内嵌——重扫走全屏进度覆盖（LocalMusicLibrary 编排），本视图只管列表浏览
 */
export function LocalMusicAllView() {
    const currentKey = useCurrentMusicKey();
    // 分栏下本视图独占右区：行限宽交给 listMaxWidth 兜底，别再套手机档的 640
    const inPane = useLibraryInPane();
    const layoutClass = useLayoutClass();
    const paneRowStyle = paneRowStyleFor(layoutClass);
    const t = useT();
    // 页底压着迷你播放条与 tab 栏——两者都不占布局，列表自己让出这一档
    const bottomInset = useTabPageBottomInset();
    const musicList = useLocalMusicList();

    const listContentStyle = useMemo(
        () => ({ paddingBottom: space.lg + bottomInset }),
        [bottomInset],
    );

    const playFrom = useCallback(
        (item: MusicItem) => {
            player.replaceQueueAndPlay(item, musicList).catch(() => {});
        },
        [musicList],
    );

    const openItemMenu = useCallback((item: MusicItem) => {
        showMusicItemOptionsPanel({ item, source: { kind: 'localLibrary' } });
    }, []);

    const renderItem = useCallback(
        ({ item, index }: { item: MusicItem; index: number }) => (
            <MusicRow
                item={item}
                position={index + 1}
                onPress={playFrom}
                onMore={openItemMenu}
            />
        ),
        [playFrom, openItemMenu],
    );

    /*
     * header：最近添加货架 + 「全部歌曲」小标题
     *
     * 分栏时 header 不经行容器，得自己用 paneRowStyleFor 对齐到与行同一内容列
     * （否则右区够宽时小标题与歌曲行外缘每侧差 32dp）；单列由 MediaList 的行容器兜住。
     * 排序 / 多选已收进顶栏 ⋮，小标题右侧留白，与设计稿一致。
     */
    const header = (
        <View style={inPane ? paneRowStyle : undefined}>
            <SectionHeader
                title={t('localMusic.recentlyAdded')}
                actionLabel={t('common.all')}
                onAction={() =>
                    localMusic.setSort({ by: 'addedAt', desc: true })
                }
            />
            <RecentlyAddedShelf musicList={musicList} />
            <SectionHeader title={t('localMusic.allSongs')} />
        </View>
    );

    return (
        <MediaList
            locateCurrent
            locateKey={currentKey}
            locateBottomInset={bottomInset}
            inPane={inPane}
            data={musicList}
            renderItem={renderItem}
            keyExtractor={mediaKey}
            ListHeaderComponent={header}
            maintainVisibleContentPosition={false}
            contentContainerStyle={listContentStyle}
            empty={{
                icon: 'inbox',
                title: t('localMusic.empty.title'),
                description: t('localMusic.empty.description'),
            }}
        />
    );
}
