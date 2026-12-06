import { useCallback } from 'react';

import { AppBar } from '@/components/layout/AppBar';
import { Screen } from '@/components/layout/Screen';
import { useT } from '@/i18n';
import { MusicBar } from '@/widgets/MusicBar';
import { PluginSourcePager } from '@/widgets/PluginSourcePager';

import { RecommendSourceView } from './components/RecommendSourceView';
import { isRecommendSource, RECOMMEND_METHODS } from './lib/methods';

import type { Plugin } from '@/core/plugin';

/** 推荐歌单页：源 TabBar 横滑切源 + 每源「分类带 + 封面网格」 */
export default function RecommendPlaylistsScreen() {
    const t = useT();
    const renderSource = useCallback(
        (plugin: Plugin) => <RecommendSourceView plugin={plugin} />,
        [],
    );
    return (
        <Screen edges={[]}>
            <AppBar title={t('recommendPlaylists.title')} large transparent />
            <PluginSourcePager
                methods={RECOMMEND_METHODS}
                filter={isRecommendSource}
                renderSource={renderSource}
            />
            {/* 胶囊浮在 tab 栏上方：tab 栏是压在页面上的浮层，播放条自己让出它的整条高度 */}
            <MusicBar capsule aboveTabBar />
        </Screen>
    );
}
