import { useCallback } from 'react';

import { Screen } from '@/components/layout/Screen';
import { MusicBar } from '@/widgets/MusicBar';
import { PluginSourcePager } from '@/widgets/PluginSourcePager';

import { RecommendSourceView } from './components/RecommendSourceView';
import { isRecommendSource, RECOMMEND_METHODS } from './lib/methods';

import type { Plugin } from '@/core/plugin';

/**
 * 推荐歌单页：源胶囊 + 每源「分类带 + 封面网格」
 *
 * 这一页不设页头：源名与分类已经说明「这是什么」，再压一行 30 号大标题只会把内容往下推。
 * 顶部安全区交给 Screen 的 top edge，源胶囊紧贴状态栏下方起排（自身还带 12 的顶留白）。
 */
export default function RecommendPlaylistsScreen() {
    const renderSource = useCallback(
        (plugin: Plugin) => <RecommendSourceView plugin={plugin} />,
        [],
    );
    return (
        <Screen edges={['top']}>
            <PluginSourcePager
                methods={RECOMMEND_METHODS}
                filter={isRecommendSource}
                renderSource={renderSource}
                variant="text"
            />
            {/* 胶囊浮在 tab 栏上方：tab 栏是压在页面上的浮层，播放条自己让出它的整条高度 */}
            <MusicBar capsule aboveTabBar />
        </Screen>
    );
}
