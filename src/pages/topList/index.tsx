import { useCallback, useState } from 'react';

import { AppBar } from '@/components/layout/AppBar';
import { Screen } from '@/components/layout/Screen';
import { useT } from '@/i18n';
import { MusicBar } from '@/widgets/MusicBar';
import { PluginSourcePager } from '@/widgets/PluginSourcePager';

import { TopListSourceView } from './components/TopListSourceView';
import { TOPLIST_METHODS } from './lib/methods';

import type { Plugin } from '@/core/plugin';

/**
 * 榜单页：源胶囊横滑切源 + 每源「榜首大图 + 分组封面网格」
 *
 * 「共 N 个榜」是页头副题而非列表首行：它描述的是当前源的体量，属于这一页的摘要，
 * 由可见源回填（PluginSourcePager 的 active），换源跟着变；列表因此从大图开始。
 */
export default function TopListScreen() {
    const t = useT();
    const [count, setCount] = useState<number | null>(null);
    const renderSource = useCallback(
        (plugin: Plugin, active: boolean) => (
            <TopListSourceView
                plugin={plugin}
                active={active}
                onCountChange={active ? setCount : undefined}
            />
        ),
        [],
    );
    return (
        <Screen edges={[]}>
            <AppBar
                title={t('topList.title')}
                large
                transparent
                subtitle={
                    count != null ? t('topList.summary', { count }) : undefined
                }
            />
            <PluginSourcePager
                methods={TOPLIST_METHODS}
                renderSource={renderSource}
            />
            {/* 胶囊浮在 tab 栏上方：tab 栏是压在页面上的浮层，播放条自己让出它的整条高度 */}
            <MusicBar capsule aboveTabBar />
        </Screen>
    );
}
