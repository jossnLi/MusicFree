import { useCallback } from 'react';

import { AppBar } from '@/components/layout/AppBar';
import { Screen } from '@/components/layout/Screen';
import { space } from '@/design';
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
            {/* 底部一档：胶囊与下方 tab 栏之间留一线，避免两层玻璃黏成一块 */}
            <MusicBar capsule bottomInset={space.sm} />
        </Screen>
    );
}
