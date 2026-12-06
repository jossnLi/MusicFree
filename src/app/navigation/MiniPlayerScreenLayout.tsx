/**
 * 栈页的底部常驻播放条：挂在导航器的 screenLayout 上，一次给所有栈页补上
 *
 * 与 tab 页那条是同一个 MusicBar 胶囊（白底、全圆角、发丝边、高程），只是底下没有 tab 栏，
 * 于是留在布局里、自己承接底部安全区：页面内容整体缩短一档，末行不会被条压住。
 * tab 壳（Home）与播放页自己就是播放面，不再叠一条
 */
import { StyleSheet, View } from 'react-native';

import { MiniPlayerDockProvider } from '@/components/layout/miniPlayerDock';
import { useHasCurrentMusic } from '@/core/player';
import { useColors } from '@/design';
import { MusicBar } from '@/widgets/MusicBar';

import type { ReactNode } from 'react';

/** 不挂播放条的屏：tab 壳内每页已各自挂过；播放页本身就是播放面 */
const SCREENS_WITHOUT_BAR = new Set(['Home', 'MusicDetail']);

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
    const colors = useColors();
    // 无当前曲时 MusicBar 自己不渲染，页面也就不必让出底部安全区
    const hasCurrent = useHasCurrentMusic();
    return (
        <View style={[styles.root, { backgroundColor: colors.background }]}>
            <MiniPlayerDockProvider value={hasCurrent}>
                <View style={styles.content}>{children}</View>
            </MiniPlayerDockProvider>
            <MusicBar capsule />
        </View>
    );
}

const styles = StyleSheet.create({
    root: { flex: 1 },
    content: { flex: 1 },
});
