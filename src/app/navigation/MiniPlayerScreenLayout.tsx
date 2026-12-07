/**
 * 栈页的底部常驻播放条：挂在导航器的 screenLayout 上，一次给所有栈页补上
 *
 * 播放条是**压在页面之上的浮层**：外壳完全透明、不占布局，页面（连壁纸）一路铺到屏幕底，
 * 玻璃条自己浮在上面。此前它是一条独立底栏，那一截铺的是页面底色而不是壁纸，
 * 屏幕下半截因此像另起一块底、跟上面割裂。现在正文按 `miniPlayerDockSpaceFor` 自己让出一档
 * （见 `Screen`），末行仍然不会被玻璃压住
 *
 * tab 壳（Home）与播放页自己就是播放面，不再叠一条
 */
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MiniPlayerDockSpaceProvider } from '@/components/layout/miniPlayerDock';
import { miniPlayerDockSpaceFor } from '@/components/layout/miniPlayerLayout';
import { useHasCurrentMusic } from '@/core/player';
import { MusicBar } from '@/widgets/MusicBar';

import type { ReactNode } from 'react';

/**
 * 不挂播放条的屏
 *
 * - `Home`：tab 壳，内部每页各自挂过一条
 * - `MusicDetail`：播放页本身就是播放面
 * - `MusicSelection`：多选页底部是批量操作条（下一首播放 / 加到歌单 / 下载），再叠一条播放条会打架
 * - `ScanSettings` / `PluginManager` / `ThemeEditor`：编辑型页面，底部是保存或密集的调节控件，
 *   播放条压上来既挡内容也抢操作
 */
const SCREENS_WITHOUT_BAR = new Set([
    'Home',
    'MusicDetail',
    'MusicSelection',
    'ScanSettings',
    'PluginManager',
    'ThemeEditor',
]);

export function withMiniPlayer({
    route,
    children,
}: {
    route: { name: string };
    children: ReactNode;
}) {
    if (SCREENS_WITHOUT_BAR.has(route.name)) {
        return <>{children}</>;
    }
    return <MiniPlayerDock>{children}</MiniPlayerDock>;
}

function MiniPlayerDock({ children }: { children: ReactNode }) {
    const insets = useSafeAreaInsets();
    // 无当前曲时 MusicBar 自己不渲染，页面也就不必让出底部那一档
    const hasCurrent = useHasCurrentMusic();
    const dockSpace = hasCurrent ? miniPlayerDockSpaceFor(insets.bottom) : 0;
    return (
        <MiniPlayerDockSpaceProvider value={dockSpace}>
            <View style={styles.root}>
                <View style={styles.content}>{children}</View>
                <View style={styles.bar} pointerEvents="box-none">
                    <MusicBar capsule />
                </View>
            </View>
        </MiniPlayerDockSpaceProvider>
    );
}

const styles = StyleSheet.create({
    root: { flex: 1 },
    content: { flex: 1 },
    /** 浮层：贴屏幕底；宽度与高度由播放条自己撑，空白处放行触摸 */
    bar: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
    },
});
