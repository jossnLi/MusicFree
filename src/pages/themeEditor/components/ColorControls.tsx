import { useAtomValue } from 'jotai';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Switch } from '@/components/ui/Switch';
import { Text } from '@/components/ui/Text';
import { theme, THEME_OPAQUE_COLOR_ROLES } from '@/core/theme';
import {
    borderWidth,
    layout,
    opacity,
    radius,
    resolveThemeColors,
    space,
    substrateTextContrastAtom,
    useColors,
} from '@/design';
import { useT } from '@/i18n';
import { colord } from '@/utils/color';
import { showColorPickerPanel } from '@/widgets/overlays/ColorPickerPanel';
import { showConfirmDialog } from '@/widgets/overlays/ConfirmDialog';

import { COLOR_ROLE_GROUPS } from '../lib/colorRoleGroups';

import type { ColorRoleGroup } from '../lib/colorRoleGroups';
import type { ThemeColorRole, ThemePack } from '@/core/theme';

interface ColorControlsProps {
    pack: ThemePack;
}

/** 正文与基底对比度低于此值就在体检行提示；只提示，不拦截提交 */
const LOW_CONTRAST = 4.5;
/** 色块高度（dp）：两列并排时一眼扫得完，也不必滚太久 */
const CHIP = 44;

/**
 * 配色控制区：主要角色以两列色板常驻，状态色与派生角色收进「高级」
 *
 * 改色即时写入并全局生效——编辑器自身就是样张。色块点开取色器，
 * 被手动改过的角色在标签旁多一个「自动」，点它退回派生值。
 */
function ColorControls({ pack }: ColorControlsProps) {
    const t = useT();
    const colors = useColors();
    const [advanced, setAdvanced] = useState(false);
    // 展示的是这套主题解析后的实际取值（含派生结果），不是原始覆盖表
    const resolved = resolveThemeColors(pack.scheme, pack.colors, null);

    const setColor = (role: ThemeColorRole, color: string | null) => {
        theme.setPackColor(pack.id, role, color);
    };

    const openPicker = (role: ThemeColorRole) => {
        // 除页面底色外都开 alpha 条；词表直接取自 core，免得两处漂移
        showColorPickerPanel({
            title: t(`themeEditor.color.role.${role}`),
            value: colord(resolved[role]).toHex(),
            showOpacity: !THEME_OPAQUE_COLOR_ROLES.has(role),
            onChange: hex => setColor(role, hex),
        });
    };

    const reset = () => {
        showConfirmDialog({
            title: t('themeEditor.color.resetTitle'),
            message: t('themeEditor.color.resetConfirm'),
        }).then(confirmed => {
            if (confirmed) {
                theme.resetPackColors(pack.id);
            }
        });
    };

    const [main, ...extras] = COLOR_ROLE_GROUPS;
    const renderGroup = (group: ColorRoleGroup, title: string) => (
        <View key={group.key} style={styles.group}>
            <Text size="sm" weight="medium" color="textSecondary">
                {title}
            </Text>
            <View style={styles.grid}>
                {group.roles.map(role => (
                    <ColorTile
                        key={role}
                        label={t(`themeEditor.color.role.${role}`)}
                        color={resolved[role]}
                        overridden={pack.colors[role] !== undefined}
                        onPress={() => openPicker(role)}
                        onClear={() => setColor(role, null)}
                    />
                ))}
            </View>
        </View>
    );

    return (
        <View style={styles.root}>
            <ContrastHint />
            {main ? renderGroup(main, t('themeEditor.color.main')) : null}

            <Pressable
                onPress={() => setAdvanced(current => !current)}
                accessibilityRole="button"
                accessibilityState={{ expanded: advanced }}
                accessibilityLabel={t('themeEditor.color.advanced')}
                style={({ pressed }) => [
                    styles.advanced,
                    pressed && { opacity: opacity.pressed },
                ]}
            >
                <Text size="sm" weight="medium" color="primary">
                    {t('themeEditor.color.advanced')}
                </Text>
                <Icon
                    name={advanced ? 'chevron-up' : 'chevron-down'}
                    size="sm"
                    color="primary"
                />
            </Pressable>

            {advanced
                ? extras.map(group =>
                      renderGroup(group, t(`themeEditor.color.${group.key}`)),
                  )
                : null}

            <View
                style={[
                    styles.switchCard,
                    { backgroundColor: colors.surfaceVariant },
                ]}
            >
                <View style={styles.switchText}>
                    <Text>{t('themeEditor.autoContrast')}</Text>
                    <Text size="sm" color="textSecondary">
                        {t('themeEditor.autoContrastHint')}
                    </Text>
                </View>
                <Switch
                    checked={pack.autoContrast}
                    onChange={enabled =>
                        theme.setPackAutoContrast(pack.id, enabled)
                    }
                    accessibilityLabel={t('themeEditor.autoContrast')}
                />
            </View>

            <Button variant="outline" tone="neutral" onPress={reset}>
                {t('themeEditor.color.reset')}
            </Button>
        </View>
    );
}

/** 正文对比度体检：只报数与「偏低」，不阻止任何配置 */
function ContrastHint() {
    const t = useT();
    const colors = useColors();
    const contrast = useAtomValue(substrateTextContrastAtom);
    const low = contrast < LOW_CONTRAST;
    return (
        <View
            style={[
                styles.contrast,
                { backgroundColor: colors.surfaceVariant },
            ]}
        >
            <View
                style={[
                    styles.dot,
                    { backgroundColor: low ? colors.warning : colors.success },
                ]}
            />
            <Text size="sm" color="textSecondary" style={styles.contrastTitle}>
                {t('themeEditor.contrast.title')}
            </Text>
            <Text size="sm" weight="medium" color={low ? 'warning' : 'success'}>
                {t('themeEditor.contrast.value', {
                    ratio: contrast.toFixed(1),
                })}
                {low ? ` · ${t('themeEditor.contrast.low')}` : ''}
            </Text>
        </View>
    );
}

/**
 * 单个色板：整块颜色可点开取色器，标签与「自动」在色块下方
 * 「自动」是与色块并列的独立可点区域——不套在色块里，读屏与触摸都不打架
 */
function ColorTile({
    label,
    color,
    overridden,
    onPress,
    onClear,
}: {
    label: string;
    color: string;
    overridden: boolean;
    onPress: () => void;
    onClear: () => void;
}) {
    const t = useT();
    const colors = useColors();
    return (
        <View style={styles.tile}>
            <Pressable
                onPress={onPress}
                accessibilityRole="button"
                accessibilityLabel={t('themeEditor.a11y.editColorRole', {
                    role: label,
                    color: colord(color).toHex().toUpperCase(),
                })}
                style={({ pressed }) => [
                    styles.chip,
                    {
                        backgroundColor: color,
                        borderColor: colors.border,
                    },
                    pressed && { opacity: opacity.pressed },
                ]}
            />
            <View style={styles.tileLabelRow}>
                <Text size="sm" numberOfLines={1} style={styles.tileLabel}>
                    {label}
                </Text>
                {overridden ? (
                    <Pressable
                        onPress={onClear}
                        accessibilityRole="button"
                        accessibilityLabel={`${label} ${t(
                            'themeEditor.color.auto',
                        )}`}
                        hitSlop={space.sm}
                    >
                        <Text size="sm" color="primary">
                            {t('themeEditor.color.auto')}
                        </Text>
                    </Pressable>
                ) : null}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flexGrow: 1,
        paddingHorizontal: layout.screenGutter,
        paddingVertical: space.md,
        gap: space.lg,
        // 色板一屏放不下时这条不生效；放大字体或平板上控件变矮时把余量摊到各段之间
        justifyContent: 'space-between',
    },
    contrast: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        paddingHorizontal: space.md,
        minHeight: layout.controlHeight.sm,
        borderRadius: radius.md,
    },
    dot: { width: 8, height: 8, borderRadius: radius.full },
    contrastTitle: { flex: 1 },
    group: { gap: space.sm },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        rowGap: space.md,
    },
    /** 两列：48% + 48% 留 4% 中缝 */
    tile: { width: '48%', gap: space.xs },
    chip: {
        height: CHIP,
        borderRadius: radius.md,
        borderWidth: borderWidth.hairline,
    },
    tileLabelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.xs,
        minHeight: 20,
    },
    tileLabel: { flexShrink: 1 },
    advanced: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: space.xs,
        minHeight: layout.hitTarget,
    },
    switchCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        paddingHorizontal: space.md,
        paddingVertical: space.sm,
        borderRadius: radius.md,
    },
    switchText: { flex: 1, gap: 2 },
});

export { ColorControls };
