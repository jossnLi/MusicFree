import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { SeekBar } from '@/components/ui/SeekBar';
import { Text } from '@/components/ui/Text';
import { player, useProgress } from '@/core/player';
import { space, useColors } from '@/design';
import { useT } from '@/i18n';
import { colord } from '@/utils/color';
import { formatDuration } from '@/utils/time';

/**
 * seek 后等真实 position 追上乐观值的兜底时长（与歌词页同口径）
 * 不可 seek 的源、或目标被引擎夹位时 position 永远追不上，超时即放弃乐观值、回到真实进度
 */
const SEEK_SETTLE_MS = 1200;

/** 进度：SeekBar + 时间标签，独立订阅 useProgress（500ms tick 只重渲染本条） */
export const Progress = memo(function ProgressBase() {
    const colors = useColors();
    const t = useT();
    const { position, duration, buffered } = useProgress();
    // seek 后乐观值：松手到真实 position 追上前，条不回跳
    const [optimistic, setOptimistic] = useState<number | null>(null);
    // 拖动实时预览（喂时间标签）
    const [preview, setPreview] = useState<number | null>(null);

    const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        if (optimistic != null && Math.abs(position - optimistic) < 1) {
            setOptimistic(null);
        }
    }, [position, optimistic]);
    useEffect(
        () => () => {
            if (settleTimer.current) {
                clearTimeout(settleTimer.current);
            }
        },
        [],
    );

    const value = optimistic ?? position;
    /**
     * 白色圆钮 + 发丝描边：绿色填充从钮下面穿过，钮必须比轨道亮出一档才认得出是「可拖的手柄」；
     * 描边与淡投影垫在近白底上，浅色主题里也不至于糊进轨道
     */
    const renderThumb = useCallback(
        ({ size }: { dragging: boolean; size: number }) => (
            <View
                style={[
                    styles.thumb,
                    {
                        width: size,
                        height: size,
                        borderRadius: size / 2,
                        backgroundColor: colors.knob,
                        borderColor: colors.border,
                        shadowColor: colors.shadow,
                    },
                ]}
            />
        ),
        [colors],
    );

    return (
        <View>
            <SeekBar
                value={value}
                max={duration}
                buffered={buffered}
                trackColor={colors.border}
                fillColor={colors.primary}
                bufferedColor={colord(colors.text).alpha(0.28).toRgbString()}
                thumbSize={14}
                activeThumbSize={18}
                renderThumb={renderThumb}
                accessibilityLabel={t('musicDetail.a11y.progress')}
                onSeekChange={setPreview}
                onSeekEnd={v => {
                    setOptimistic(v);
                    setPreview(null);
                    if (settleTimer.current) {
                        clearTimeout(settleTimer.current);
                    }
                    settleTimer.current = setTimeout(() => {
                        settleTimer.current = null;
                        setOptimistic(null);
                    }, SEEK_SETTLE_MS);
                    // seek 失败则回滚乐观值，条回到真实位置、不卡在目标
                    player.seekTo(v).catch(() => setOptimistic(null));
                }}
                onSeekCancel={() => setPreview(null)}
            />
            {/* 时间行不传 lineHeight（沿用原生字体度量）：本条五个形态共用，
                改它就改了竖屏与平板的渲染。矮窗口的高度预算按 normal(1.4) 记账，
                见 lib/layout 的 PROGRESS_HEIGHT——那是保守上界，只多算不少算 */}
            <View style={styles.times} pointerEvents="none">
                <Text size="xs" color="textSecondary" style={styles.time}>
                    {formatDuration(preview ?? value)}
                </Text>
                <Text size="xs" color="textSecondary" style={styles.time}>
                    {formatDuration(duration)}
                </Text>
            </View>
        </View>
    );
});

const styles = StyleSheet.create({
    times: {
        // 负 marginTop 把时间拉进 SeekBar 命中区下缘、贴近细轨（times 非交互、pointerEvents none 不挡拖动）
        marginTop: -space.sm,
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    // 等宽数字，秒数跳动不抖
    time: {
        fontVariant: ['tabular-nums'],
    },
    thumb: {
        borderWidth: StyleSheet.hairlineWidth,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.18,
        shadowRadius: 3,
        elevation: 2,
    },
});
