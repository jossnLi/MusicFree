/**
 * 由封面顶部的颜色判定顶栏该走深字还是浅字
 *
 * 判的是**盖上那层白幕之后**的实际底色，不是封面原色：页面顶部要压 0.34 的底色幕
 * （见 Backdrop），一张纯黑封面被幕压过之后并不黑，仍撑得住深字。
 */
import { useEffect, useState } from 'react';

import { useColors } from '@/design';
import { sampleCoverTopColor } from '@/infra/coverTopColor';
import { colord } from '@/utils/color';

/** 与 Backdrop 顶部那一档同值；改那里要同步改这里 */
const TOP_VEIL_ALPHA = 0.34;
/** 混合后亮度高于它 → 底子仍是亮的，用深字 */
const LIGHT_BACKGROUND_MIN_LUMINANCE = 0.55;

/** light = 背景偏亮（深字）；dark = 背景偏暗（浅字） */
export type CoverTone = 'light' | 'dark';

/**
 * 取当前封面顶部色带的明暗；切歌时重算，旧结果不会回写（同一件封面只算一次）
 * 读不到（本地文件、解码失败）时按 light 兜底——页面底色本来就是浅色
 */
export function useCoverTone(artwork?: string): CoverTone {
    const colors = useColors();
    const [tone, setTone] = useState<CoverTone>('light');

    useEffect(() => {
        if (!artwork) {
            setTone('light');
            return;
        }
        let cancelled = false;
        const veil = colord(colors.background).toRgb();
        sampleCoverTopColor(artwork).then(sample => {
            if (cancelled) {
                return;
            }
            if (!sample) {
                setTone('light');
                return;
            }
            const mixed = colord({
                r: sample.r * (1 - TOP_VEIL_ALPHA) + veil.r * TOP_VEIL_ALPHA,
                g: sample.g * (1 - TOP_VEIL_ALPHA) + veil.g * TOP_VEIL_ALPHA,
                b: sample.b * (1 - TOP_VEIL_ALPHA) + veil.b * TOP_VEIL_ALPHA,
            });
            setTone(
                mixed.luminance() >= LIGHT_BACKGROUND_MIN_LUMINANCE
                    ? 'light'
                    : 'dark',
            );
        });
        return () => {
            cancelled = true;
        };
    }, [artwork, colors.background]);

    return tone;
}
