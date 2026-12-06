/**
 * 系统区：一个「跟随系统外观」开关；打开后展开日间 / 夜间两行，各自绑定一套主题
 *
 * 行贴在页面底色上、不套卡片——外观页的视觉重心是下面那面主题墙，设置项只是把它
 * 解释清楚，多做一层卡面反而抢层级。行内右端恒为开关 / 当前值，左侧文案说清后果。
 */
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { ListItem } from '@/components/ui/ListItem';
import { Switch } from '@/components/ui/Switch';
import { Text } from '@/components/ui/Text';
import { layout, space, useColors } from '@/design';
import { useT } from '@/i18n';

import { themePackName } from '../lib/themePackName';

import type { ThemePack, ThemeSelection } from '@/core/theme';

interface SystemModeSectionProps {
    packs: readonly ThemePack[];
    selection: ThemeSelection;
    onToggleFollowSystem(follow: boolean): void;
    onPickSlot(slot: 'day' | 'night'): void;
}

function SystemModeSection({
    packs,
    selection,
    onToggleFollowSystem,
    onPickSlot,
}: SystemModeSectionProps) {
    const t = useT();
    const colors = useColors();
    const follow = selection.kind === 'system';
    return (
        <View>
            <ListItem
                title={<Text>{t('appearance.mode.followSystem')}</Text>}
                trailing={
                    <Switch
                        dense
                        checked={follow}
                        onChange={onToggleFollowSystem}
                        accessibilityLabel={t('appearance.mode.followSystem')}
                    />
                }
                accessibilityLabel={t('appearance.mode.followSystem')}
                accessibilityHint={t('appearance.mode.followSystemHint')}
            />
            {selection.kind === 'system' ? (
                <>
                    <Divider color={colors.border} />
                    <SlotRow
                        label={t('appearance.mode.dayTheme')}
                        packs={packs}
                        packId={selection.dayPackId}
                        onPress={() => onPickSlot('day')}
                    />
                    <Divider color={colors.border} />
                    <SlotRow
                        label={t('appearance.mode.nightTheme')}
                        packs={packs}
                        packId={selection.nightPackId}
                        onPress={() => onPickSlot('night')}
                    />
                </>
            ) : null}
        </View>
    );
}

/** 单个时段槽位：显示当前绑定的主题名，整行点开主题选择菜单 */
function SlotRow({
    label,
    packs,
    packId,
    onPress,
}: {
    label: string;
    packs: readonly ThemePack[];
    packId: string;
    onPress: () => void;
}) {
    const t = useT();
    const pack = packs.find(item => item.id === packId);
    const name = pack ? themePackName(pack, t) : '';
    return (
        <ListItem
            title={
                <Text size="md" color="textSecondary">
                    {label}
                </Text>
            }
            trailing={
                <View style={styles.trailing}>
                    <Text size="md" numberOfLines={1}>
                        {name}
                    </Text>
                    <Icon name="chevron-right" size="md" color="textDisabled" />
                </View>
            }
            trailingInline
            onPress={onPress}
            accessibilityLabel={`${label} ${name}`}
            accessibilityHint={t('appearance.a11y.pickSlotTheme')}
        />
    );
}

/** 行间分隔：从内容线起、不贯通到屏幕左缘，与列表的缩进对齐 */
function Divider({ color }: { color: string }) {
    return (
        <View
            style={[styles.divider, { backgroundColor: color }]}
            importantForAccessibility="no"
        />
    );
}

const styles = StyleSheet.create({
    trailing: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        flexShrink: 1,
    },
    divider: {
        height: StyleSheet.hairlineWidth,
        marginLeft: layout.screenGutter,
        marginRight: layout.screenGutter,
    },
});

export { SystemModeSection };
