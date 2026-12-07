import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { usePressAnimation } from '@/components/hooks/usePressAnimation';
import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { player } from '@/core/player';
import {
    borderWidth,
    layout,
    pressScale,
    radius,
    space,
    useColors,
} from '@/design';
import { useT } from '@/i18n';

import type { MusicItem } from '@/types';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface PlayAllBarProps {
    /** 曲目列表：派生曲数 + 全部播放（内部 player.playAll） */
    musicList: readonly MusicItem[];
    /** 有 → 渲染排序；缺省不渲染 */
    onSort?(): void;
    /** 有 → 渲染批量管理 */
    onMultiSelect?(): void;
    /** 排序置灰（degraded 只读时） */
    sortDisabled?: boolean;
    /** 沉浸页（整页封面背景）：次操作图标与分割线换封面档灰 */
    onCover?: boolean;
}

/**
 * 全部播放动作组：左端实心主色胶囊（▶ 全部播放 · N 首），右端排序 / 批量两枚纯图标钮
 *
 * 主操作与次操作靠**填充**拉开层级，不再靠材质：胶囊是唯一有色块的一枚，
 * 两个次要动作只留图标本体（44 命中壳透明，按压才缩放变淡），页面上就少了两片灰瓷，
 * 一行读起来是「一个大按钮 + 两个安静的工具」而不是三个同权的浮起控件。
 * 底部一条发丝分割线把头部与曲目列表切开，头部不再直接怼在首行封面上。
 */
export function PlayAllBar({
    musicList,
    onSort,
    onMultiSelect,
    sortDisabled,
    onCover = false,
}: PlayAllBarProps) {
    const t = useT();
    const colors = useColors();
    const tone = onCover ? 'coverTextSecondary' : 'textSecondary';
    const count = musicList.length;
    const songCount = t('media.songCount', { count });
    const { animatedStyle, onPressIn, onPressOut } = usePressAnimation(
        pressScale.subtle,
    );
    return (
        <View>
            <View style={styles.row}>
                <AnimatedPressable
                    onPress={() => player.playAll(musicList).catch(() => {})}
                    onPressIn={onPressIn}
                    onPressOut={onPressOut}
                    accessibilityRole="button"
                    accessibilityLabel={`${t(
                        'playAllBar.playAll',
                    )} ${songCount}`}
                    style={[
                        styles.play,
                        { backgroundColor: colors.primary },
                        animatedStyle,
                    ]}
                >
                    <Icon name="play" size="sm" color="onPrimary" />
                    <Text size="md" weight="bold" color="onPrimary">
                        {t('playAllBar.playAll')}
                    </Text>
                    {/* 曲数：同一枚胶囊里的次要信息，压一档透明度，不另起一块色 */}
                    <Text
                        size="xs"
                        weight="medium"
                        color="onPrimary"
                        style={styles.count}
                    >
                        {songCount}
                    </Text>
                </AnimatedPressable>
                <View style={styles.tools}>
                    {onSort ? (
                        <IconButton
                            icon="arrow-up-down"
                            tone={tone}
                            disabled={sortDisabled}
                            onPress={onSort}
                            accessibilityLabel={t('playAllBar.a11y.sort')}
                        />
                    ) : null}
                    {onMultiSelect ? (
                        <IconButton
                            icon="list-checks"
                            tone={tone}
                            onPress={onMultiSelect}
                            accessibilityLabel={t(
                                'playAllBar.a11y.batchManage',
                            )}
                        />
                    ) : null}
                </View>
            </View>
            <View
                style={[
                    styles.divider,
                    {
                        backgroundColor: onCover
                            ? colors.coverBorder
                            : colors.border,
                    },
                ]}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: space.md,
        paddingHorizontal: layout.screenGutter,
        paddingTop: space.sm,
        paddingBottom: space.md,
    },
    play: {
        height: layout.controlHeight.lg,
        borderRadius: radius.full,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        paddingStart: space.xl,
        paddingEnd: space.lg,
    },
    count: {
        opacity: 0.72,
    },
    /** 两枚工具钮自己成一簇：壳仍是 44 命中，视觉上只有图标 */
    tools: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.xs,
    },
    divider: {
        height: borderWidth.hairline,
        marginTop: space.xs,
    },
});
