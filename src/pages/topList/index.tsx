import { useCallback } from 'react';

import { AppBar } from '@/components/layout/AppBar';
import { Screen } from '@/components/layout/Screen';
import { space } from '@/design';
import { useT } from '@/i18n';
import { MusicBar } from '@/widgets/MusicBar';
import { PluginSourcePager } from '@/widgets/PluginSourcePager';

import { TopListSourceView } from './components/TopListSourceView';
import { TOPLIST_METHODS } from './lib/methods';

import type { Plugin } from '@/core/plugin';

/** 榜单页：源 TabBar 横滑切源 + 每源「分组标题 + 封面网格」 */
export default function TopListScreen() {
    const t = useT();
    const renderSource = useCallback(
        (plugin: Plugin) => <TopListSourceView plugin={plugin} />,
        [],
    );
    return (
        <Screen edges={[]}>
            <AppBar title={t('topList.title')} large transparent />
            <PluginSourcePager
                methods={TOPLIST_METHODS}
                renderSource={renderSource}
            />
            {/* 底部一档：胶囊与下方 tab 栏之间留一线，避免两层玻璃黏成一块 */}
            <MusicBar capsule bottomInset={space.sm} />
        </Screen>
    );
}
