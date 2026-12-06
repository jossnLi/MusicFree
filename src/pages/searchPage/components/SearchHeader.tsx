/**
 * 搜索页页头：返回键 + 悬浮搜索框 + 主色提交钮，单行排布
 *
 * 不套 AppBar：这里要的是"输入框被抬成一枚独立白面"，而 AppBar 的输入框是嵌在页头里的。
 * 结构上与 AppBar 对齐（吸顶部安全区、返回键 44 命中区、水平留白落在 16 的内容线上），
 * 去掉了大标题——搜索页的标题就是输入框本身，多一行字只是把首屏内容往下推。
 */
import { useCallback } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';
import { Text } from '@/components/ui/Text';
import { elevation, radius, space, useColors } from '@/design';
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
            <View style={styles.fieldRow}>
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
    /** 单行页头：返回键 + 输入框 + 提交钮并排；水平内距收窄，让返回键图标落在 16 的内容线上 */
    fieldRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        paddingHorizontal: space.xs,
        paddingTop: space.sm,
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
