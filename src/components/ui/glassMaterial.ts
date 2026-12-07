/**
 * 玻璃材质的「角色 → 原生旋钮」换算（纯函数，可单测）
 *
 * 原生后端（Android AGSL / iOS 26 UIGlassEffect）不是只吃一个模糊强度：
 * 厚度、边缘反射、可读性底衬、圆角各自独立。库里已经按场景调好了几套 preset，
 * 我们的活只是判断**这块玻璃在版面里是什么角色**，别拿一台好镜头当玻璃片用
 *
 * - `floating`：浮在内容上的胶囊（迷你播放条、tab 栏）。要厚镜 + 活边光，
 *   它得读成一个压在上面的实体，而不是一层糊
 * - `attached`：贴边通栏（整页播放条那种通到底的横条）。浅镜、零圆角，
 *   深镜压在全宽栏上只会把背后滚动的内容抹开
 */
import { radius } from '@/design';

import type { GlassTier } from 'react-native-liquid-glassmorphism';

export type GlassMaterialRole = 'floating' | 'attached';

/** 圆角 → 角色：'pill' 与 ≥ xl(16) 的圆角都算浮起胶囊；0 / 小圆角是贴边通栏 */
export function glassRoleFor(cornerRadius: number | 'pill'): GlassMaterialRole {
    if (cornerRadius === 'pill') {
        return 'floating';
    }
    return cornerRadius >= radius.xl ? 'floating' : 'attached';
}

const PRESET_FOR_ROLE = {
    floating: 'floatingTabBar',
    attached: 'navigationBar',
} as const;

/** 角色 → 库里的材质 preset */
export function glassPresetFor(
    role: GlassMaterialRole,
): (typeof PRESET_FOR_ROLE)[GlassMaterialRole] {
    return PRESET_FOR_ROLE[role];
}

/**
 * 原生这一档是不是「只剩一层色」
 *
 * `tint`（Android 11 及以下：无模糊、无透镜）与 `none`（无原生实现）都不值得用——
 * 我们的 expo-blur 叠层反而更接近玻璃：它是真模糊 + 镜面高光 + 内阴影，
 * 而 tint 档只有一块带亮边的半透明色板
 */
export function glassTierIsFlat(tier: GlassTier): boolean {
    return tier === 'tint' || tier === 'none';
}
