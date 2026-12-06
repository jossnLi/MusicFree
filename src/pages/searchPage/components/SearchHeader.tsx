/**
 * 搜索页页头：返回键 + 圆角搜索框（单行）
 *
 * 不套 AppBar：输入框在这里不是页头的一个槽，而是一枚独立的圆角面，
 * 需要自己定形状（全圆角 + 灰底）与高度；其余几何与 AppBar 一致
 * （吸顶部安全区、返回键 44 命中区、内容线落在 16）。
 * 不设提交按钮——回车即搜，结果随类型 Tab 切，页头只负责输入。
 */
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';
import { layout, radius, space, useColors } from '@/design';
import { useT } from '@/i18n';

interface SearchHeaderProps {
    value: string;
    onChangeText: (text: string) => void;
    /** 提交搜索（键盘回车 / 历史项都走这一条） */
    onSubmit: () => void;
    onBackPress: () => void;
    /** 点输入框（结果态里回到编辑态） */
    onFocus: () => void;
    /** 点清除（回到编辑态） */
    onClear: () => void;
}

export function SearchHeader({
    value,
    onChangeText,
    onSubmit,
    onBackPress,
    onFocus,
    onClear,
}: SearchHeaderProps) {
    const t = useT();
    const colors = useColors();
    const insets = useSafeAreaInsets();

    const handleSubmit = useCallback(() => {
        if (value.trim().length > 0) {
            onSubmit();
        }
    }, [value, onSubmit]);

    return (
        <View style={[styles.root, { paddingTop: insets.top }]}>
            <View style={styles.row}>
                <IconButton
                    icon="chevron-left"
                    accessibilityLabel={t('common.back')}
                    onPress={onBackPress}
                />
                <Input
                    value={value}
                    onChangeText={onChangeText}
                    onFocus={onFocus}
                    onClear={onClear}
                    size="md"
                    leadingIcon="search"
                    clearable
                    autoFocus
                    returnKeyType="search"
                    onSubmitEditing={handleSubmit}
                    placeholder={t('search.prompt')}
                    accessibilityLabel={t('search.a11y.searchField')}
                    style={[
                        styles.field,
                        {
                            backgroundColor: colors.surfaceVariant,
                            borderColor: colors.surfaceVariant,
                        },
                    ]}
                />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flexShrink: 0,
    },
    /** 单行页头：返回键 + 输入框；右端留 12，输入框右缘与内容线对齐 */
    row: {
        height: layout.appBarHeight,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        paddingLeft: space.xs,
        paddingRight: space.md,
    },
    /** 输入框：全圆角、灰底、无描边（聚焦仍由 Input 自己染边） */
    field: {
        flex: 1,
        borderRadius: radius.full,
    },
});
