import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { player } from '@/core/player';
import { elevation, layout, opacity, radius, space, useColors } from '@/design';
import { useT } from '@/i18n';

import type { MusicItem } from '@/types';

/** 主按钮与圆形工具钮同高，三者成一排（设计稿 74/75/76 的头部动作组） */
const PILL_HEIGHT = 44;
const CIRCLE = 44;

interface PlayAllBarProps {
    /** 曲目列表：派生曲数 + 全部播放（内部 player.playAll） */
    musicList: readonly MusicItem[];
    /** 有 → 渲染排序；缺省不渲染 */
    onSort?(): void;
    /** 有 → 渲染批量管理 */
    onMultiSelect?(): void;
    /** 排序置灰（degraded 只读时） */
    sortDisabled?: boolean;
}

/**
 * 全部播放动作组：白色「▶ 播放全部」胶囊 + 排序 / 批量管理两个圆形描边钮
 * 设计稿里这组按钮压在头图渐变上，故用 surface 实心 + 发丝边；落在白底页面同样立得住
 */
export function PlayAllBar({
    musicList,
    onSort,
    onMultiSelect,
    sortDisabled,
}: PlayAllBarProps) {
    const t = useT();
    const colors = useColors();
    const count = musicList.length;
    const a11yCount = t('media.songCount', { count });
    const circleShell = {
        backgroundColor: colors.surface,
        borderColor: colors.border,
    };
    return (
        <View style={styles.row}>
            <Pressable
                onPress={() => player.playAll(musicList).catch(() => {})}
                accessibilityRole="button"
                accessibilityLabel={`${t('playAllBar.playAll')} ${a11yCount}`}
                style={({ pressed }) => [
                    styles.pill,
                    circleShell,
                    pressed ? styles.pressed : null,
                ]}
            >
                <Icon name="play" size="sm" color="text" />
                <Text size="lg" weight="bold" color="text" numberOfLines={1}>
                    {t('playAllBar.playAll')}
                </Text>
            </Pressable>
            {onSort ? (
                <Pressable
                    onPress={sortDisabled ? undefined : onSort}
                    disabled={sortDisabled}
                    accessibilityRole="button"
                    accessibilityLabel={t('playAllBar.a11y.sort')}
                    accessibilityState={{ disabled: sortDisabled ?? false }}
                    style={({ pressed }) => [
                        styles.circle,
                        circleShell,
                        sortDisabled ? styles.disabled : null,
                        pressed ? styles.pressed : null,
                    ]}
                >
                    <Icon
                        name="arrow-up-down"
                        size="md"
                        color={sortDisabled ? 'textDisabled' : 'text'}
                    />
                </Pressable>
            ) : null}
            {onMultiSelect ? (
                <Pressable
                    onPress={onMultiSelect}
                    accessibilityRole="button"
                    accessibilityLabel={t('playAllBar.a11y.batchManage')}
                    style={({ pressed }) => [
                        styles.circle,
                        circleShell,
                        pressed ? styles.pressed : null,
                    ]}
                >
                    <Icon name="list-checks" size="md" color="text" />
                </Pressable>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        paddingHorizontal: layout.screenGutter,
        paddingTop: space.sm,
        paddingBottom: space.lg,
    },
    pill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        height: PILL_HEIGHT,
        paddingHorizontal: space.xl,
        borderRadius: radius.full,
        borderWidth: StyleSheet.hairlineWidth,
        ...elevation.sm,
    },
    circle: {
        width: CIRCLE,
        height: CIRCLE,
        borderRadius: radius.full,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: StyleSheet.hairlineWidth,
    },
    pressed: {
        opacity: opacity.pressed,
    },
    disabled: {
        opacity: opacity.disabled,
    },
});
