import { LinearGradient } from 'expo-linear-gradient';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Image } from '@/components/ui/Image';
import { useColors } from '@/design';
import { colord } from '@/utils/color';

// 封面直接全屏铺底（设计稿 73 的「背景就是封面」）：不再模糊成色雾，
// 由上面那层竖直渐隐把下半页收回页面底色，深字始终有底
const ART_OPACITY = 1;

interface BackdropProps {
    /** 当前曲封面 uri，直接作整页背景 */
    artwork?: string;
}

/**
 * 播放页背景（设计稿 73）：封面满幅铺底，上端保留封面本色、往下渐隐到页面底色
 */
export const Backdrop = memo(function BackdropBase({ artwork }: BackdropProps) {
    const colors = useColors();
    const veil = colors.background;
    return (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
            {artwork ? (
                <Image source={artwork} style={styles.art} contentFit="cover" />
            ) : null}
            <LinearGradient
                colors={[
                    colord(veil).alpha(0.34).toRgbString(),
                    colord(veil).alpha(0.6).toRgbString(),
                    colord(veil).alpha(0.86).toRgbString(),
                    colord(veil).alpha(0.97).toRgbString(),
                ]}
                locations={[0, 0.32, 0.62, 1]}
                style={StyleSheet.absoluteFill}
            />
        </View>
    );
});

const styles = StyleSheet.create({
    art: {
        ...StyleSheet.absoluteFill,
        opacity: ART_OPACITY,
    },
});
