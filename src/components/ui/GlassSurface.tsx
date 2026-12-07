/**
 * 液态玻璃表面
 *
 * 首选**原生**：`react-native-liquid-glassmorphism`
 * - Android 13+（API 33）：AGSL 折射着色器——逐帧抓背后的实际画面，模糊 → 增饱和 → 边缘透镜 →
 *   色散 → 菲涅尔亮边；是真的玻璃，不是叠一层模糊
 * - Android 12（API 31–32）：`RenderEffect` 真模糊 + tint（没有边缘透镜）
 * - iOS 26+：系统的 `UIGlassEffect`
 *
 * 没到模糊那一档（Android 11 及以下、web、或原生模块不可用时）退回 `expo-blur` 叠层近似：
 * 模糊底 → 极薄本体色 → 顶部镜面高光 → 底缘内阴影 → 发丝边 → 外侧投影。
 * 玻璃「挺不挺」来自边缘高光与厚度，不来自糊得多厉害
 *
 * 两种后端对外是同一套 props，调用方（迷你播放条、tab 胶囊）不感知走的是哪条
 */
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import {
    LiquidGlassView,
    useGlassSupport,
} from 'react-native-liquid-glassmorphism';

import { elevation, radius, useColors } from '@/design';
import { colord } from '@/utils/color';

import type { ReactNode } from 'react';

/**
 * 材质自身的白与黑：镜面高光、内阴影、边光线是物理量，不随主题语义色走
 * 明暗各一套，跟着背景明暗切换。只在 expo-blur 后端用得上——原生后端由系统的玻璃自己画
 */
const BODY_LIGHT = [
    'rgba(255,255,255,0.58)',
    'rgba(255,255,255,0.40)',
    'rgba(255,255,255,0.50)',
] as const;
const BODY_DARK = [
    'rgba(72,72,80,0.58)',
    'rgba(26,26,30,0.44)',
    'rgba(46,46,54,0.52)',
] as const;
const RIM_LIGHT = 'rgba(255,255,255,0.72)';
const RIM_DARK = 'rgba(255,255,255,0.20)';
const SHEEN_LIGHT = ['rgba(255,255,255,0.70)', 'rgba(255,255,255,0)'] as const;
const SHEEN_DARK = ['rgba(255,255,255,0.20)', 'rgba(255,255,255,0)'] as const;
const SHADE_LIGHT = ['rgba(0,0,0,0)', 'rgba(0,0,0,0.05)'] as const;
const SHADE_DARK = ['rgba(0,0,0,0)', 'rgba(0,0,0,0.24)'] as const;
/** 顶部高光带与底部阴影带各占的高度 */
const SHEEN_HEIGHT = '58%';
const SHADE_HEIGHT = '42%';
/** 玻璃上的那一层薄色：暗色偏石墨、亮色偏白，强度刚好压住背后的杂乱 */
const TINT_DARK = 'rgba(16,16,20,0.22)';
const TINT_LIGHT = 'rgba(255,255,255,0.18)';

interface GlassSurfaceProps {
    children?: ReactNode;
    /** 尺寸与外边距；材质、圆角、投影由本组件负责 */
    style?: StyleProp<ViewStyle>;
    /** 圆角：'pill' = 全圆角，或直接给像素值 */
    cornerRadius?: number | 'pill';
    /** 玻璃强度 0–100；不给时按明暗取 45 / 55 */
    blurIntensity?: number;
    /** 是否投外阴影：浮在内容之上要，嵌在栏里、贴在边上就不要 */
    elevated?: boolean;
}

/** 一块玻璃：把 children 放在玻璃上面，背景由玻璃自己吃 */
export function GlassSurface({
    children,
    style,
    cornerRadius = 'pill',
    blurIntensity,
    elevated = true,
}: GlassSurfaceProps) {
    const colors = useColors();
    const support = useGlassSupport();
    const dark = colord(colors.background).isDark();
    const corner = cornerRadius === 'pill' ? radius.full : cornerRadius;
    const intensity = blurIntensity ?? (dark ? 55 : 45);
    const shell = [
        elevated ? [elevation.lg, { shadowColor: colors.shadow }] : null,
        { borderRadius: corner },
        style,
    ];

    // 原生后端：能真模糊就用它（Android 12+ / iOS 15+），折射要 Android 13+
    if (support.supported && support.supportsBlur) {
        return (
            <View style={shell}>
                <LiquidGlassView
                    variant="regular"
                    intensity={intensity}
                    tintColor={dark ? TINT_DARK : TINT_LIGHT}
                    borderRadius={corner}
                    pointerEvents="none"
                    style={[StyleSheet.absoluteFill, { borderRadius: corner }]}
                />
                {children}
            </View>
        );
    }

    return (
        <View style={shell}>
            {/* 材质层：绝对铺满、裁到圆角，触摸一律放行交给上面的内容 */}
            <View
                pointerEvents="none"
                style={[
                    StyleSheet.absoluteFill,
                    styles.clip,
                    {
                        borderRadius: corner,
                        borderColor: dark ? RIM_DARK : RIM_LIGHT,
                    },
                ]}
            >
                <BlurView
                    intensity={intensity}
                    tint={dark ? 'dark' : 'light'}
                    experimentalBlurMethod="dimezisBlurView"
                    style={StyleSheet.absoluteFill}
                />
                {/* 本体：微厚的白 / 石墨，斜向一层，玻璃才有实体感 */}
                <LinearGradient
                    colors={dark ? BODY_DARK : BODY_LIGHT}
                    start={{ x: 0.1, y: 0 }}
                    end={{ x: 0.9, y: 1 }}
                    style={StyleSheet.absoluteFill}
                />
                {/* 顶部镜面弧：光从上方打过来，顶缘最亮、往下迅速化没 */}
                <LinearGradient
                    colors={dark ? SHEEN_DARK : SHEEN_LIGHT}
                    style={styles.sheen}
                />
                {/* 底缘内阴影：玻璃有厚度，贴边那一档比中部暗 */}
                <LinearGradient
                    colors={dark ? SHADE_DARK : SHADE_LIGHT}
                    style={styles.shade}
                />
            </View>
            {children}
        </View>
    );
}

const styles = StyleSheet.create({
    clip: {
        overflow: 'hidden',
        borderWidth: StyleSheet.hairlineWidth,
    },
    sheen: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: SHEEN_HEIGHT,
    },
    shade: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: SHADE_HEIGHT,
    },
});
