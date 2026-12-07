import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
    GestureDetector,
    useExclusiveGestures,
    usePanGesture,
    useTapGesture,
} from 'react-native-gesture-handler';
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { borderWidth, elevation, radius, space, useColors } from '@/design';
import { useT } from '@/i18n';

import type { SheetDetents } from '../lib/sheetDetents';
import type { ReactNode } from 'react';

interface EditorSheetProps {
    /** 三档可见高度，由页面按窗口算 */
    detents: SheetDetents;
    /** 屏底已被常驻播放条占掉的高度：面板整体抬到它上面，内容底部就不再重复留安全区 */
    bottomOffset: number;
    children: ReactNode;
}

/** 档位文案：读屏报当前档 */
const DETENT_LABEL = [
    'themeEditor.sheet.peek',
    'themeEditor.sheet.half',
    'themeEditor.sheet.full',
] as const;

/** 松手吸附：够快但不来回晃 */
const SNAP_SPRING = {
    damping: 30,
    stiffness: 260,
    overshootClamping: true,
} as const;
/** 抛掷投影系数：按松手速度往前多走一点再判最近档 */
const VELOCITY_PROJECTION = 0.12;

/**
 * 编辑器底部面板：把手可拖、可点，三档吸附
 *
 * 外壳按满档高度常驻，收起只推 translateY——拖拽期间不动高度，
 * 面板内的 ScrollView 不会被每帧重排。满档高度已经把顶栏让出来，顶到顶也不会盖住标题。
 * 拖拽只挂在把手上，面板里的列表与滑块滚动不受影响。
 */
function EditorSheet({ detents, bottomOffset, children }: EditorSheetProps) {
    const t = useT();
    const colors = useColors();
    const insets = useSafeAreaInsets();
    // 默认落在半屏
    const [detentIndex, setDetentIndex] = useState(1);
    const inset = useSharedValue(detents.full - detents.half);
    const startInset = useSharedValue(0);
    // 旋转后档位值会变：只在档位表换新时重新落到当前档，拖拽吸附改动 index 时不重置
    const appliedDetents = useRef(detents);
    useEffect(() => {
        if (appliedDetents.current === detents) {
            return;
        }
        appliedDetents.current = detents;
        inset.value = withSpring(
            detents.full - detents[detentKeyAt(detentIndex)],
            SNAP_SPRING,
        );
    }, [detents, detentIndex, inset]);

    const pan = usePanGesture(
        useMemo(
            () => ({
                activeOffsetY: [-4, 4],
                onBegin: () => {
                    'worklet';
                    startInset.value = inset.value;
                },
                onUpdate: event => {
                    'worklet';
                    const max = detents.full - detents.peek;
                    inset.value = Math.max(
                        0,
                        Math.min(max, startInset.value + event.translationY),
                    );
                },
                onDeactivate: event => {
                    'worklet';
                    const projected =
                        inset.value + event.velocityY * VELOCITY_PROJECTION;
                    // 三档按「露头 → 半屏 → 展开」的 inset 距离逐个比，取投影后最近的一档
                    const peekTarget = detents.full - detents.peek;
                    const halfTarget = detents.full - detents.half;
                    let target = peekTarget;
                    let best = 0;
                    if (
                        Math.abs(projected - halfTarget) <
                        Math.abs(projected - target)
                    ) {
                        target = halfTarget;
                        best = 1;
                    }
                    if (Math.abs(projected) < Math.abs(projected - target)) {
                        target = 0;
                        best = 2;
                    }
                    inset.value = withSpring(target, SNAP_SPRING);
                    scheduleOnRN(setDetentIndex, best);
                },
            }),
            [detents, inset, startInset],
        ),
    );
    // 点把手逐档循环：露头 → 半屏 → 展开 → 露头
    const cycle = useCallback(() => {
        const next = (detentIndex + 1) % 3;
        setDetentIndex(next);
        inset.value = withSpring(
            detents.full - detents[detentKeyAt(next)],
            SNAP_SPRING,
        );
    }, [detentIndex, detents, inset]);
    const tap = useTapGesture({
        maxDistance: 8,
        onActivate: () => {
            'worklet';
            scheduleOnRN(cycle);
        },
    });
    const gesture = useExclusiveGestures(pan, tap);

    const sheetStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: inset.value }],
    }));

    return (
        <Animated.View
            style={[
                styles.sheet,
                elevation.lg,
                {
                    height: detents.full,
                    bottom: bottomOffset,
                    backgroundColor: colors.surface,
                    borderTopColor: colors.border,
                    shadowColor: colors.shadow,
                },
                sheetStyle,
            ]}
        >
            <GestureDetector gesture={gesture}>
                <View
                    style={styles.handle}
                    accessibilityRole="button"
                    accessibilityLabel={t('themeEditor.sheet.height')}
                    accessibilityValue={{
                        text: t(DETENT_LABEL[detentIndex] ?? DETENT_LABEL[1]),
                    }}
                    accessibilityActions={[{ name: 'activate' }]}
                    onAccessibilityAction={event => {
                        if (event.nativeEvent.actionName === 'activate') {
                            cycle();
                        }
                    }}
                >
                    <View
                        style={[
                            styles.grabber,
                            { backgroundColor: colors.textDisabled },
                        ]}
                    />
                </View>
            </GestureDetector>
            <View
                style={[
                    styles.content,
                    {
                        paddingBottom:
                            bottomOffset > 0
                                ? space.sm
                                : insets.bottom + space.sm,
                    },
                ]}
            >
                {children}
            </View>
        </Animated.View>
    );
}

/** 三档按升降序排列，索引与 detents 字段对齐 */
function detentKeyAt(index: number): keyof SheetDetents {
    return index === 0 ? 'peek' : index === 2 ? 'full' : 'half';
}

const styles = StyleSheet.create({
    sheet: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        borderTopLeftRadius: radius.xl,
        borderTopRightRadius: radius.xl,
        borderTopWidth: borderWidth.hairline,
        overflow: 'hidden',
    },
    handle: {
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
    },
    grabber: {
        width: 36,
        height: 4,
        borderRadius: radius.full,
        opacity: 0.6,
    },
    content: {
        flex: 1,
    },
});

export { EditorSheet };
