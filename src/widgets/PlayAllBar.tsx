import { Pressable, StyleSheet, View } from 'react-native';

import { GlassSurface } from '@/components/ui/GlassSurface';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { player } from '@/core/player';
import { layout, opacity, space } from '@/design';
import { useT } from '@/i18n';

import type { MusicItem } from '@/types';

/** 胶囊与圆形工具钮同高，三者成一排（设计稿 74/75/76 的头部动作组） */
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
 * 全部播放动作组：左端一枚「▶ 播放全部」玻璃胶囊，右端排序 / 批量管理两枚玻璃圆钮
 *
 * 首尾分置两端，中间留白——这一行是「主操作 + 两个次操作」的关系，挤成一堆会读成三个同权按钮。
 * 材质走 iOS 26 液态玻璃的齐平档（GlassSurface flush）：只保留一层很薄的雾化底和一条发丝边，
 * 不投影、不画顶部釉光，控件贴着页面，不会翘成三片瓷
 */
export function PlayAllBar({
    musicList,
    onSort,
    onMultiSelect,
    sortDisabled,
}: PlayAllBarProps) {
    const t = useT();
    const count = musicList.length;
    const a11yCount = t('media.songCount', { count });
    return (
        <View style={styles.row}>
            <Pressable
                onPress={() => player.playAll(musicList).catch(() => {})}
                accessibilityRole="button"
                accessibilityLabel={`${t('playAllBar.playAll')} ${a11yCount}`}
                style={({ pressed }) => (pressed ? styles.pressed : null)}
            >
                <GlassSurface
                    flush
                    style={styles.pill}
                    contentStyle={styles.pillInner}
                >
                    <Icon name="play" size="sm" color="text" />
                    <Text
                        size="lg"
                        weight="bold"
                        color="text"
                        numberOfLines={1}
                    >
                        {t('playAllBar.playAll')}
                    </Text>
                </GlassSurface>
            </Pressable>
            <View style={styles.tools}>
                {onSort ? (
                    <Pressable
                        onPress={sortDisabled ? undefined : onSort}
                        disabled={sortDisabled}
                        accessibilityRole="button"
                        accessibilityLabel={t('playAllBar.a11y.sort')}
                        accessibilityState={{ disabled: sortDisabled ?? false }}
                        style={
                            sortDisabled
                                ? styles.disabled
                                : ({ pressed }) =>
                                      pressed ? styles.pressed : null
                        }
                    >
                        <GlassSurface flush style={styles.circle}>
                            <Icon
                                name="arrow-up-down"
                                size="md"
                                color={sortDisabled ? 'textDisabled' : 'text'}
                            />
                        </GlassSurface>
                    </Pressable>
                ) : null}
                {onMultiSelect ? (
                    <Pressable
                        onPress={onMultiSelect}
                        accessibilityRole="button"
                        accessibilityLabel={t('playAllBar.a11y.batchManage')}
                        style={({ pressed }) =>
                            pressed ? styles.pressed : null
                        }
                    >
                        <GlassSurface flush style={styles.circle}>
                            <Icon name="list-checks" size="md" color="text" />
                        </GlassSurface>
                    </Pressable>
                ) : null}
            </View>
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
        paddingBottom: space.lg,
    },
    pill: {
        height: PILL_HEIGHT,
    },
    pillInner: {
        gap: space.sm,
        paddingHorizontal: space.xl,
    },
    /** 右侧两枚工具钮：自己成一簇，与左端主操作分开 */
    tools: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
    },
    circle: {
        width: CIRCLE,
        height: CIRCLE,
    },
    pressed: {
        opacity: opacity.pressed,
    },
    disabled: {
        opacity: opacity.disabled,
    },
});
