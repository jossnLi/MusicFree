import { useCallback, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Rect, Svg } from 'react-native-svg';

import { useProgress } from '@/core/player';
import { useColors } from '@/design';
import { colord } from '@/utils/color';

/** 环绕描边厚度（dp）：与旧直线进度同档，细到只当轮廓 */
const RING_STROKE = 2;
/** 未播放段的底环：同一支主色压到两三成，整圈不断色，才不会读成「走到一半断了」 */
const TRACK_ALPHA_LIGHT = 0.34;
const TRACK_ALPHA_DARK = 0.3;

/**
 * 玻璃条的环绕进度：沿胶囊内沿画一整圈描边，已播放段是实主色，未播放段是主色淡环
 *
 * 玻璃条里贴一条直线进度（早先那版）会显得多余——它只在中间切一刀，和胶囊的形不搭。
 * 改成沿轮廓走：进度从左上端点出发，顺着上沿向右长，绕到右端；形状即进度，不额外占高度
 *
 * 底环不用中性灰：灰环和主色相接会有一个明显的色阶断口，看着像进度条中间断了一截。
 * 同色系压淡之后，任何进度值下都是一条连续的绿环
 *
 * 独立订阅 useProgress：500ms tick 只重渲染这条 SVG，不带动整条 bar
 */
export function MusicBarRing() {
    const colors = useColors();
    const progress = useProgress();
    const [size, setSize] = useState({ width: 0, height: 0 });
    const fraction =
        progress.duration > 0
            ? Math.min(1, Math.max(0, progress.position / progress.duration))
            : 0;
    const onLayout = useCallback((e: LayoutChangeEvent) => {
        const { width, height } = e.nativeEvent.layout;
        setSize(prev =>
            prev.width === width && prev.height === height
                ? prev
                : { width, height },
        );
    }, []);

    const stroke = RING_STROKE;
    const w = Math.max(size.width - stroke, 0);
    const h = Math.max(size.height - stroke, 0);
    // 胶囊：圆角恒为半高，描边贴着内沿走一圈
    const rx = h / 2;
    // 圆角矩形的周长：两段直边 + 两段半圆弧
    const perimeter = 2 * (w - 2 * rx) + 2 * (h - 2 * rx) + 2 * Math.PI * rx;
    const inset = stroke / 2;
    const track = colord(colors.primary)
        .alpha(
            colord(colors.background).isDark()
                ? TRACK_ALPHA_DARK
                : TRACK_ALPHA_LIGHT,
        )
        .toRgbString();
    return (
        <View
            pointerEvents="none"
            // 只用于量尺寸：量到之前先不画，避免 0 宽首帧闪一下
            onLayout={onLayout}
            style={StyleSheet.absoluteFill}
        >
            {size.width > 0 && size.height > 0 ? (
                <Svg width={size.width} height={size.height}>
                    <Rect
                        x={inset}
                        y={inset}
                        width={w}
                        height={h}
                        rx={rx}
                        ry={rx}
                        fill="none"
                        stroke={track}
                        strokeWidth={stroke}
                    />
                    <Rect
                        x={inset}
                        y={inset}
                        width={w}
                        height={h}
                        rx={rx}
                        ry={rx}
                        fill="none"
                        stroke={colors.primary}
                        strokeWidth={stroke}
                        strokeLinecap="round"
                        strokeDasharray={`${perimeter} ${perimeter}`}
                        strokeDashoffset={perimeter * (1 - fraction)}
                    />
                </Svg>
            ) : null}
        </View>
    );
}
