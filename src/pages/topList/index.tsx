import { Screen } from '@/components/layout/Screen';
import { MusicBar } from '@/widgets/MusicBar';
import { PluginSourcePager } from '@/widgets/PluginSourcePager';

import { TopListSourceView } from './components/TopListSourceView';
import { TOPLIST_METHODS } from './lib/methods';

import type { Plugin } from '@/core/plugin';

/** 每源内容：只接 plugin，源名与体量都由 SourceView 自己交代 */
function renderSource(plugin: Plugin) {
    return <TopListSourceView plugin={plugin} />;
}

/**
 * 榜单页：源文字 tab + 每源「榜首大图 + 分组名次网格」
 *
 * 和推荐歌单同一套页头：不设 30 号大标题，源名紧贴状态栏下方起排，体量（共 N 个榜）
 * 落到列表第一行，页头因此只有一排东西，不再「大标题 + 摘要 + 胶囊」三层挤在一起。
 * 源用文字 tab 而非胶囊：页面里还有分组标题，胶囊会把这一排读成第二个控件带。
 */
export default function TopListScreen() {
    return (
        <Screen edges={['top']}>
            <PluginSourcePager
                methods={TOPLIST_METHODS}
                renderSource={renderSource}
                variant="text"
            />
            {/* 胶囊浮在 tab 栏上方：tab 栏是压在页面上的浮层，播放条自己让出它的整条高度 */}
            <MusicBar capsule aboveTabBar />
        </Screen>
    );
}
