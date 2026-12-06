import { LinearGradient } from 'expo-linear-gradient';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Image } from '@/components/ui/Image';
import { useColors } from '@/design';
import { colord } from '@/utils/color';

// 封面高斯模糊半径：直接烘进图片（静态、随屏转场、双端一致）
const BACKDROP_BLUR = 40;
/** 模糊封面压在页面底色上的浓度：够看出这张封面的色相，又不至于把白底搅脏 */
const ART_OPACITY = 0.22;

interface BackdropProps {
    /** 当前曲封面 uri，作背景氛围色 */
    artwork?: string;
}

/**
 * 播放页背景（设计稿 73 的浅色版）：封面重模糊成一层很淡的色雾，
 * 上端透出底色、往下收到页面底色，正文因此始终是深字白底
 */
export const Backdrop = memo(function BackdropBase({ artwork }: BackdropProps) {
    const colors = useColors();
    const veil = colors.background;
    return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
            {artwork ? (
                <Image
                    source={artwork}
                    style={styles.art}
                    contentFit="cover"
                    blurRadius={BACKDROP_BLUR}
                />
            ) : null}
            <LinearGradient
                colors={[
                    colord(veil).alpha(0.55).toRgbString(),
                    colord(veil).alpha(0.86).toRgbString(),
                    veil,
                ]}
                locations={[0, 0.45, 1]}
                style={StyleSheet.absoluteFill}
            />
        </View>
    );
});

const styles = StyleSheet.create({
    // 放大越出屏沿 + 半透，模糊边缘不露白
    art: {
        ...StyleSheet.absoluteFill,
        opacity: ART_OPACITY,
        transform: [{ scale: 1.15 }],
    },
});
