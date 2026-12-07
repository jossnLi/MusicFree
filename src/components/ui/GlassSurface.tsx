/**
 * 液态玻璃表面（iOS 26 风格的一次近似）
 *
 * 真的液态玻璃只有两条路：iOS 26 的系统材质（`expo-glass-effect` 的 UIGlassEffect），
 * 或者带 AGSL 折射着色器的原生模块（如 `react-native-liquid-glassmorphism`，Android 13+ 才有效果）。
 * 两者都要加原生依赖，本项目不引，这里用已有的 `expo-blur` 叠层近似：
 *
 *   模糊底 → 极薄本体色 → 顶部镜面高光 → 底缘内阴影 → 发丝边 → 外侧投影
 *
 * 玻璃「挺不挺」来自边缘高光与厚度，不来自糊得多厉害。模糊只负责把背后的内容揉成一片，
 * 材质感是那 1px 亮边、一束从顶部斜下的高光、和底缘压暗一档的内阴影撑起来的。
 */
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { elevation, radius, useColors } from '@/design';
import { colord } from '@/utils/color';

import type { ReactNode } from 'react';

/**
 * 材质自身的白与黑：镜面高光、内阴影、边光线是物理量，不随主题语义色走
 * 明暗各一套，跟着背景明暗切换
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

interface GlassSurfaceProps {
    children?: ReactNode;
    /** 尺寸与外边距；材质、圆角、投影由本组件负责 */
    style?: StyleProp<ViewStyle>;
    /** 圆角：'pill' = 全圆角，或直接给像素值 */
    cornerRadius?: number | 'pill';
    /** 模糊强度 0–100；不给时按明暗取 45 / 55 */
    blurIntensity?: number;
    /** 是否投外阴影：浮在内容之上要，嵌在栏里、贴在边上就不要 */
    elevated?: boolean;
}

/** 一块玻璃：把 children 放在玻璃上面，背景由图层自己模糊 */
export function GlassSurface({
    children,
    style,
    cornerRadius = 'pill',
    blurIntensity,
    elevated = true,
}: GlassSurfaceProps) {
    const colors = useColors();
    const dark = colord(colors.background).isDark();
    const corner = cornerRadius === 'pill' ? radius.full : cornerRadius;
    return (
        <View
            style={[
                elevated
                    ? [elevation.lg, { shadowColor: colors.shadow }]
                    : null,
                { borderRadius: corner },
                style,
            ]}
        >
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
                    intensity={blurIntensity ?? (dark ? 55 : 45)}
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
