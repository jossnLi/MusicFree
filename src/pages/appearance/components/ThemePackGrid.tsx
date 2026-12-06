/**
 * 主题网格：内置主题 + 用户主题 + 新建入口，两列等宽方卡，点选即生效、长按开菜单
 *
 * 手机固定两列（方卡在 342 的内容宽里各占 163，读得清色块也点得准）；
 * 平板把网格坐在限宽的阅读列里，按量到的列宽决定加几列，不按窗口宽（否则 1280 的窗口
 * 会往 680 的列里塞六列）。新建卡排在末尾，与主题卡同一套方格，不另起一种形状。
 */
import { useAtomValue } from 'jotai';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import {
    borderWidth,
    layout,
    opacity,
    radius,
    resolveSelectedPackId,
    space,
    systemColorSchemeAtom,
    useColors,
} from '@/design';
import {
    gridColumnsForAvailable,
    useGridColumns,
} from '@/hooks/useGridColumns';
import { useLayoutClass } from '@/hooks/useLayoutClass';
import { useT } from '@/i18n';

import { themePackName } from '../lib/themePackName';

import { ThemePackCard, type ThemePackStatus } from './ThemePackCard';

import type { ThemePack, ThemeSelection } from '@/core/theme';

interface ThemePackGridProps {
    /** 内置在前、用户主题在后的完整清单 */
    packs: readonly ThemePack[];
    selection: ThemeSelection;
    onSelect(packId: string): void;
    onOpenMenu(packId: string): void;
    onCreate(): void;
}

/** 主题卡的理想格宽：手机上算出来正好两列 */
const THEME_CARD_IDEAL_WIDTH = 180;
const COLUMN_GAP = space.lg;
const ROW_GAP = space.xl;

function ThemePackGrid({
    packs,
    selection,
    onSelect,
    onOpenMenu,
    onCreate,
}: ThemePackGridProps) {
    const windowColumns = useGridColumns(THEME_CARD_IDEAL_WIDTH, 2);
    const layoutClass = useLayoutClass();
    const colors = useColors();
    const t = useT();
    // 正在生效的是哪套：跟随系统时随系统明暗切换，主色环只套在这一张上——
    // 两个槽都描环会让「现在是哪套」看不出重点
    const systemScheme = useAtomValue(systemColorSchemeAtom);
    const activePackId = resolveSelectedPackId(selection, systemScheme);
    const [gridWidth, setGridWidth] = useState(0);
    // 量到的宽度就是可放卡片的宽度（页面把 gutter 交给网格自己给），故不再扣内距；
    // 向下取整免得亚像素余量把最后一列挤到下一行
    const columns =
        layoutClass !== 'phone' && gridWidth > 0
            ? gridColumnsForAvailable(gridWidth, THEME_CARD_IDEAL_WIDTH, 2)
            : windowColumns;
    const cardWidth =
        gridWidth > 0
            ? Math.floor((gridWidth - COLUMN_GAP * (columns - 1)) / columns)
            : undefined;

    return (
        <View style={styles.wrap}>
            <View
                style={styles.grid}
                onLayout={event => setGridWidth(event.nativeEvent.layout.width)}
            >
                {cardWidth === undefined
                    ? null
                    : packs.map(pack => {
                          const status = statusOf(
                              selection,
                              pack.id,
                              activePackId,
                          );
                          const name = themePackName(pack, t);
                          return (
                              <ThemePackCard
                                  key={pack.id}
                                  pack={pack}
                                  name={name}
                                  status={status}
                                  width={cardWidth}
                                  onPress={() => onSelect(pack.id)}
                                  onLongPress={() => onOpenMenu(pack.id)}
                                  accessibilityLabel={t(
                                      'appearance.a11y.themePack',
                                      {
                                          name,
                                          binding: bindingLabel(
                                              selection,
                                              pack.id,
                                              t,
                                          ),
                                      },
                                  )}
                              />
                          );
                      })}
            </View>
            {/* 新建走一条虚线窄行：不与主题卡争同一格视觉重量，主题墙也保持纯卡片 */}
            <Pressable
                onPress={onCreate}
                accessibilityRole="button"
                accessibilityLabel={t('appearance.theme.create')}
                style={({ pressed }) => [
                    styles.create,
                    { borderColor: colors.border },
                    pressed ? styles.createPressed : null,
                ]}
            >
                <Icon name="plus" size="md" color="primary" />
                <Text size="md" weight="medium" color="primary">
                    {t('appearance.theme.create')}
                </Text>
            </Pressable>
        </View>
    );
}

/** 卡片与当前选择的关系：正在生效的那套独享主色环，另一槽只报时段 */
function statusOf(
    selection: ThemeSelection,
    packId: string,
    activePackId: string,
): ThemePackStatus {
    if (packId === activePackId) {
        return 'inUse';
    }
    if (selection.kind === 'system') {
        if (selection.dayPackId === packId) {
            return 'day';
        }
        if (selection.nightPackId === packId) {
            return 'night';
        }
    }
    return 'none';
}

/** 状态字是给人看的，读屏读的是整卡名称：这里的绑定关系要拼进 accessibilityLabel */
function bindingLabel(
    selection: ThemeSelection,
    packId: string,
    t: ReturnType<typeof useT>,
): string {
    if (selection.kind === 'fixed') {
        return selection.packId === packId
            ? t('appearance.a11y.bindingCurrent')
            : '';
    }
    const day = selection.dayPackId === packId;
    const night = selection.nightPackId === packId;
    if (day && night) {
        return t('appearance.a11y.bindingBoth');
    }
    if (day) {
        return t('appearance.a11y.bindingDay');
    }
    return night ? t('appearance.a11y.bindingNight') : '';
}

const styles = StyleSheet.create({
    wrap: {
        paddingHorizontal: layout.screenGutter,
        gap: space.md,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        columnGap: COLUMN_GAP,
        rowGap: ROW_GAP,
    },
    // 虚线窄行：高度取命中地板，读作「再加一个」而不是「这里还空着一格」
    create: {
        height: layout.hitTarget,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: space.xs,
        borderWidth: borderWidth.hairline,
        borderStyle: 'dashed',
        borderRadius: radius.xl,
    },
    createPressed: {
        opacity: opacity.pressed,
    },
});

export { ThemePackGrid };
