/**
 * 搜索页页头：大标题 + 悬浮搜索框 + 主色提交钮
 *
 * 不套 AppBar：搜索页需要「标题一行、输入一行」两行结构，而 AppBar 只有一条内容行。
 * 结构与 AppBar 对齐（吸顶部安全区、返回键 44 命中区、标题落在内容线上），
 * 只是把输入从"页头中心"下移成一张独立的面——输入是这一页的主角，值得独占一行。
 */
import { useCallback } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';
import { Text } from '@/components/ui/Text';
import { elevation, layout, radius, space, useColors } from '@/design';
import { useT } from '@/i18n';

interface SearchHeaderProps {
    value: string;
    onChangeText: (text: string) => void;
    /** 提交搜索（按钮 / 键盘回车 / 历史项都走这一条） */
    onSubmit: () => void;
    onBackPress: () => void;
    /** 点输入框（结果态里回到编辑态） */
    onFocus: () => void;
    /** 点清除（回到编辑态） */
    onClear: () => void;
}

/** 输入行高度：与按钮同高，两者并排才像一条控件 */
const FIELD_HEIGHT = 48;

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
    const canSubmit = value.trim().length > 0;

    const handleSubmit = useCallback(() => {
        if (canSubmit) {
            onSubmit();
        }
    }, [canSubmit, onSubmit]);

    return (
        <View style={[styles.root, { paddingTop: insets.top }]}>
            <View style={styles.titleRow}>
                <IconButton
                    icon="chevron-left"
                    accessibilityLabel={t('common.back')}
                    onPress={onBackPress}
                />
                <Text size="3xl" weight="bold" style={styles.title}>
                    {t('common.search')}
                </Text>
            </View>
            <View style={styles.fieldRow}>
                <Input
                    value={value}
                    onChangeText={onChangeText}
                    onFocus={onFocus}
                    onClear={onClear}
                    size="lg"
                    leadingIcon="search"
                    clearable
                    autoFocus
                    returnKeyType="search"
                    onSubmitEditing={handleSubmit}
                    placeholder={t('search.prompt')}
                    accessibilityLabel={t('search.a11y.searchField')}
                    style={[styles.field, { backgroundColor: colors.surface }]}
                />
                <Pressable
                    onPress={handleSubmit}
                    disabled={!canSubmit}
                    accessibilityRole="button"
                    accessibilityLabel={t('common.search')}
                    accessibilityState={{ disabled: !canSubmit }}
                    style={[
                        styles.submit,
                        {
                            backgroundColor: canSubmit
                                ? colors.primary
                                : colors.surfaceVariant,
                        },
                    ]}
                >
                    <Text
                        size="md"
                        weight="medium"
                        color={canSubmit ? 'onPrimary' : 'textDisabled'}
                    >
                        {t('common.search')}
                    </Text>
                </Pressable>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flexShrink: 0,
    },
    titleRow: {
        height: layout.appBarHeight,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: space.xs,
    },
    title: {
        marginLeft: space.lg,
    },
    fieldRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        paddingHorizontal: layout.screenGutter,
        paddingBottom: space.md,
    },
    /** 输入框抬成一枚白面：圆角升到 xl、底色换 surface，边框仍由 Input 自己管聚焦态 */
    field: {
        flex: 1,
        minHeight: FIELD_HEIGHT,
        borderRadius: radius.xl,
        ...elevation.sm,
    },
    submit: {
        height: FIELD_HEIGHT,
        paddingHorizontal: space.xl,
        borderRadius: radius.xl,
        alignItems: 'center',
        justifyContent: 'center',
    },
});
