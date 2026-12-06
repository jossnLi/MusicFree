/**
 * 分组小标题：17 粗标题 + 右侧「全部 ›」或一组小图标动作
 *
 * 与页面大标题拉开层级：大标题是 3xl 的页名，这里只是页内的一段分界，
 * 因此不做下划线、不铺底色，只靠字重与留白立住。
 */
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { layout, space } from '@/design';

interface SectionHeaderProps {
    title: string;
    /** 右侧文字动作（如「全部」）；给了 action 才渲染箭头 */
    actionLabel?: string;
    onAction?: () => void;
    /** 右侧自定义内容（图标动作等）；与 actionLabel 二选一 */
    trailing?: React.ReactNode;
}

export function SectionHeader({
    title,
    actionLabel,
    onAction,
    trailing,
}: SectionHeaderProps) {
    return (
        <View style={styles.root}>
            <Text
                size="lg"
                weight="bold"
                numberOfLines={1}
                style={styles.title}
            >
                {title}
            </Text>
            {actionLabel && onAction ? (
                <Pressable
                    onPress={onAction}
                    accessibilityRole="button"
                    accessibilityLabel={actionLabel}
                    hitSlop={space.sm}
                    style={styles.action}
                >
                    <Text size="sm" color="textDisabled" numberOfLines={1}>
                        {actionLabel}
                    </Text>
                    <Icon
                        name="chevron-right"
                        size={14}
                        color="textDisabled"
                        strokeWidth={2.4}
                    />
                </Pressable>
            ) : (
                trailing ?? null
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: space.md,
        paddingHorizontal: layout.screenGutter,
        paddingTop: space.lg,
        paddingBottom: space.sm,
        minHeight: layout.hitTarget,
    },
    title: {
        flexShrink: 1,
        letterSpacing: -0.2,
    },
    action: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
        minHeight: layout.hitTarget,
        paddingLeft: space.sm,
    },
});
