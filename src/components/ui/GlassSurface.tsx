/**
 * iOS 26 液态玻璃控件壳：背景模糊 + 极薄半透明白 + 顶部镜面高光 + 发丝边 + 投影
 *
 * 与底部 tab 胶囊、迷你播放条同一套材质；这里只做壳，内容与交互由调用方给——
 * 要按压反馈就自己用 Pressable 包住它，壳里不塞触摸逻辑
 */
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, useColors } from '@/design';
import { colord } from '@/utils/color';

import type { ReactNode } from 'react';

interface GlassSurfaceProps {
    children?: ReactNode;
    /** 圆角：控件取短边一半即全圆角 */
    borderRadius?: number;
    style?: StyleProp<ViewStyle>;
    /** 内部内容排布（默认行内居中） */
    contentStyle?: StyleProp<ViewStyle>;
    /**
     * 与页面齐平的玻璃：不投影、不要镜面高光、发丝边改吃主题 border
     *
     * 悬浮玻璃（默认）靠白边 + 高光 + 投影浮在内容之上；这一档去掉了这三样，
     * 只剩一层很薄的雾化底，控件像是画在页面上，而不是贴上去的一片瓷
     */
    flush?: boolean;
}

/** 玻璃顶部的镜面高光高度（dp） */
const SHEEN_HEIGHT = 22;

export function GlassSurface({
    children,
    borderRadius = radius.full,
    style,
    contentStyle,
    flush = false,
}: GlassSurfaceProps) {
    const colors = useColors();
    const dark = colord(colors.background).isDark();
    return (
        <View
            style={[
                flush ? styles.shellFlush : styles.shell,
                { borderRadius },
                flush ? null : dark ? styles.shellDark : styles.shellLight,
                style,
            ]}
        >
            <BlurView
                intensity={flush ? (dark ? 30 : 40) : dark ? 60 : 80}
                tint={dark ? 'dark' : 'light'}
                experimentalBlurMethod="dimezisBlurView"
                pointerEvents="none"
                style={StyleSheet.absoluteFill}
            />
            {/* 玻璃底：很薄的一层，形状主要靠边缘高光立住 */}
            <LinearGradient
                pointerEvents="none"
                colors={
                    flush
                        ? dark
                            ? [
                                  'rgba(255,255,255,0.07)',
                                  'rgba(255,255,255,0.04)',
                                  'rgba(255,255,255,0.06)',
                              ]
                            : [
                                  'rgba(120,120,128,0.10)',
                                  'rgba(120,120,128,0.085)',
                                  'rgba(120,120,128,0.095)',
                              ]
                        : dark
                        ? [
                              'rgba(70,70,76,0.62)',
                              'rgba(28,28,32,0.50)',
                              'rgba(46,46,52,0.58)',
                          ]
                        : [
                              'rgba(255,255,255,0.62)',
                              'rgba(255,255,255,0.46)',
                              'rgba(255,255,255,0.56)',
                          ]
                }
                start={{ x: 0.1, y: 0 }}
                end={{ x: 0.9, y: 1 }}
                style={StyleSheet.absoluteFill}
            />
            {/* 顶部镜面弧：悬浮档是一条很亮的发丝高光；齐平档只用一层极淡的受光，不描边 */}
            <LinearGradient
                pointerEvents="none"
                colors={
                    dark
                        ? ['rgba(255,255,255,0.10)', 'rgba(255,255,255,0)']
                        : flush
                        ? ['rgba(255,255,255,0.42)', 'rgba(255,255,255,0)']
                        : ['rgba(255,255,255,0.66)', 'rgba(255,255,255,0)']
                }
                style={styles.sheen}
            />
            <View style={[styles.content, contentStyle]}>{children}</View>
        </View>
    );
}

const styles = StyleSheet.create({
    shell: {
        borderWidth: StyleSheet.hairlineWidth * 2,
        overflow: 'hidden',
    },
    /** 齐平档：没有描边，只用一层极薄的灰色底把形状托住，控件完全贴着页面 */
    shellFlush: {
        borderWidth: 0,
        overflow: 'hidden',
    },
    shellLight: {
        borderColor: 'rgba(255,255,255,0.86)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.12,
        shadowRadius: 8,
        elevation: 4,
    },
    shellDark: {
        borderColor: 'rgba(255,255,255,0.18)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.4,
        shadowRadius: 8,
        elevation: 4,
    },
    sheen: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: SHEEN_HEIGHT,
    },
    content: {
        // 壳一旦给了固定高度（胶囊 44 等），内容层必须自己长满再居中：
        // 少了 flexGrow 这一层就贴在壳顶，文字会浮在控件上半部
        flexGrow: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
});
