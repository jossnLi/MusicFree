/**
 * 主题卡：一张「这套主题长什么样」的微缩色块图 + 名称行
 *
 * 卡片本体就是预览——底色取该主题自己解析出的 background，选中时套一圈 2dp 主色环，
 * 名称行右侧跟状态（使用中 / 日间 / 夜间）。有壁纸的主题直接铺壁纸、不再压色块：
 * 壁纸本身就是这套主题的辨识物，压几条上去只是把它糊住。
 *
 * 预览里的三根条（强调色一条 + 两根次级灰）是这套配色的一次性采样：
 * 屏幕上看不到真内容，但能读出「亮底还是暗底、强调色是哪个」。
 */
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { usePressAnimation } from '@/components/hooks/usePressAnimation';
import { Image } from '@/components/ui/Image';
import { Text } from '@/components/ui/Text';
import { resolveBackgroundImageUri } from '@/core/theme';
import {
    borderWidth,
    pressScale,
    radius,
    resolveThemeColors,
    space,
    useColors,
} from '@/design';
import { useT } from '@/i18n';
import { colord } from '@/utils/color';

import type { ThemePack } from '@/core/theme';

/** 这张卡与当前选择的关系：决定主色环与名称行右侧的状态字 */
type ThemePackStatus = 'none' | 'inUse' | 'day' | 'night';

interface ThemePackCardProps {
    pack: ThemePack;
    /** 显示名：内置主题由调用方给已翻译文案 */
    name: string;
    status: ThemePackStatus;
    /** 卡片外框边长（正方形） */
    width: number;
    onPress(): void;
    onLongPress(): void;
    accessibilityLabel: string;
}

/** 环宽 2：比发丝线明显、又不到「选中框」那种厚重感 */
const RING = 2;
/** 预览内距与条的几何（无对应 token，属这一张卡的视觉字面量） */
const PREVIEW_INSET = 14;

function ThemePackCard({
    pack,
    name,
    status,
    width,
    onPress,
    onLongPress,
    accessibilityLabel,
}: ThemePackCardProps) {
    const t = useT();
    const colors = useColors();
    const { animatedStyle, onPressIn, onPressOut } = usePressAnimation(
        pressScale.subtle,
    );
    // 缩览要的是「这套主题长什么样」，与当前生效主题无关，故就地解析而非读全局；
    // 带上控件不透明度，缩览里的色块才与实机一致
    const preview = resolveThemeColors(
        pack.scheme,
        pack.colors,
        pack.background?.surfaceOpacity ?? null,
    );
    const backgroundUri = pack.background
        ? resolveBackgroundImageUri(pack.background.fileName)
        : undefined;
    const selected = status === 'inUse';
    const lineStrong = colord(preview.textSecondary).alpha(0.34).toRgbString();
    const lineSoft = colord(preview.textSecondary).alpha(0.22).toRgbString();

    return (
        <Pressable
            onPress={onPress}
            onLongPress={onLongPress}
            onPressIn={onPressIn}
            onPressOut={onPressOut}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            accessibilityState={{ selected }}
            style={{ width }}
        >
            <Animated.View style={animatedStyle}>
                <View
                    style={[
                        styles.frame,
                        { width, height: width },
                        selected
                            ? { borderColor: colors.primary }
                            : styles.frameIdle,
                    ]}
                >
                    <View
                        style={[
                            styles.preview,
                            {
                                backgroundColor: preview.background,
                                borderColor: colors.border,
                            },
                        ]}
                        importantForAccessibility="no"
                    >
                        {backgroundUri ? (
                            <>
                                <Image
                                    source={backgroundUri}
                                    style={StyleSheet.absoluteFill}
                                    transition={0}
                                    pointerEvents="none"
                                />
                                <View
                                    pointerEvents="none"
                                    style={[
                                        StyleSheet.absoluteFill,
                                        {
                                            backgroundColor: preview.background,
                                            opacity:
                                                1 - pack.background!.visibility,
                                        },
                                    ]}
                                />
                            </>
                        ) : (
                            <>
                                <View
                                    style={[
                                        styles.accent,
                                        { backgroundColor: preview.primary },
                                    ]}
                                />
                                <View
                                    style={[
                                        styles.line,
                                        styles.lineMiddle,
                                        { backgroundColor: lineStrong },
                                    ]}
                                />
                                <View
                                    style={[
                                        styles.line,
                                        styles.lineBottom,
                                        { backgroundColor: lineSoft },
                                    ]}
                                />
                            </>
                        )}
                    </View>
                </View>
                <View style={styles.caption}>
                    <Text size="md" numberOfLines={1} style={styles.name}>
                        {name}
                    </Text>
                    {status === 'none' ? null : (
                        <Text
                            size="md"
                            color={selected ? 'primary' : 'textSecondary'}
                            numberOfLines={1}
                        >
                            {statusLabel(status, t)}
                        </Text>
                    )}
                </View>
            </Animated.View>
        </Pressable>
    );
}

function statusLabel(
    status: ThemePackStatus,
    t: ReturnType<typeof useT>,
): string {
    if (status === 'inUse') {
        return t('appearance.theme.statusInUse');
    }
    return status === 'day'
        ? t('appearance.theme.statusDay')
        : t('appearance.theme.statusNight');
}

const styles = StyleSheet.create({
    // 环宽恒定、只是颜色不同：两种状态的内框尺寸一致，选中时不跳
    frame: {
        borderWidth: RING,
        borderRadius: radius['2xl'] + RING,
    },
    // 未选中时环仍在（只是透明）：两种状态内框尺寸一致，选中时不跳
    frameIdle: {
        borderColor: 'transparent',
    },
    preview: {
        flex: 1,
        borderRadius: radius['2xl'],
        borderWidth: borderWidth.hairline,
        overflow: 'hidden',
    },
    accent: {
        position: 'absolute',
        left: PREVIEW_INSET,
        top: PREVIEW_INSET,
        width: '46%',
        height: 10,
        borderRadius: radius.full,
    },
    line: {
        position: 'absolute',
        left: PREVIEW_INSET,
        height: 6,
        borderRadius: radius.full,
    },
    lineMiddle: {
        top: '58%',
        width: '66%',
    },
    lineBottom: {
        bottom: PREVIEW_INSET,
        width: '72%',
    },
    caption: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        marginTop: space.sm,
        paddingHorizontal: space.xs,
    },
    name: {
        flexShrink: 1,
    },
});

const ThemePackCardBase = memo(ThemePackCard);

export { ThemePackCardBase as ThemePackCard };
export type { ThemePackStatus };
