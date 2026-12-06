import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { useColors } from '@/design';
import { colord } from '@/utils/color';

/** 环境光高度（dp）：从屏幕最顶端（状态栏后方）起，扫过顶栏与标题区，到封面网格前化没 */
const GLOW_HEIGHT = 420;
/** 三档透明度：顶部最浓、过标题区后迅速衰减，最后归零 */
const GLOW_ALPHAS_LIGHT = [0.16, 0.06, 0] as const;
/** 深色下同样的强调色显得更重（暗底上饱和色会跳），整体再压两档 */
const GLOW_ALPHAS_DARK = [0.1, 0.04, 0] as const;
const GLOW_LOCATIONS = [0, 0.38, 1] as const;

/**
 * 首页顶部的环境光：把主题强调色以极低透明度铺成一条竖向渐变
 *
 * 音乐 App 的「氛围」几乎都从这一步来——整页纯灰会显得像工具，顶上一抹暖色
 * 立刻把页面拉回「内容」这一侧。颜色跟随主题（用户改主色就跟着走），
 * 不透明度压到 20% 以内：它只负责染色，不能和封面抢注意力。
 *
 * 由 Screen 的**第一个子节点**渲染（在 AppBar 之前），顶栏因此要透明：
 * 渐变从状态栏后方一路铺下来，没有一条被顶栏底色截断的横线。
 */
export function AmbientGlow() {
    const colors = useColors();
    const alphas = colord(colors.background).isDark()
        ? GLOW_ALPHAS_DARK
        : GLOW_ALPHAS_LIGHT;
    const gradient = alphas.map(alpha =>
        colord(colors.primary).alpha(alpha).toRgbString(),
    ) as unknown as readonly [string, string, string];
    return (
        <View pointerEvents="none" style={styles.root}>
            <LinearGradient
                colors={gradient}
                locations={GLOW_LOCATIONS}
                style={styles.fill}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: GLOW_HEIGHT,
    },
    fill: {
        flex: 1,
    },
});
