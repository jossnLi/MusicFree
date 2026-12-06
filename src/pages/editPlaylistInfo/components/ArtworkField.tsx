import { Pressable, StyleSheet, View } from 'react-native';

import { MediaCover } from '@/components/ui/MediaCover';
import { Text } from '@/components/ui/Text';
import { layout, opacity, radius, space } from '@/design';
import { useT, type PlainKey } from '@/i18n';

import type { ArtworkState } from '../hooks/useEditPlaylistDraft';
import type { IconName } from '@/components/ui/icons.generated';

const ARTWORK_SIZE = 120;

// 呈现态 → 状态说明文案；只在与设计稿的静态「更换 / 恢复」两链接不同的过渡态才展示
const STATUS_TEXT = {
    custom: 'editPlaylistInfo.customArtwork',
    auto: 'editPlaylistInfo.autoArtwork',
    pendingImage: 'editPlaylistInfo.pendingArtwork',
    pendingAuto: 'editPlaylistInfo.pendingAutoArtwork',
} as const satisfies Record<ArtworkState, PlainKey>;

interface ArtworkFieldProps {
    /** 预览 uri；undefined = 回退占位图标 */
    previewUri: string | undefined;
    /** 无图 / 加载失败的兜底图标（favorite = heart、普通歌单 = list-music） */
    fallbackIcon: IconName;
    state: ArtworkState;
    canRestoreAuto: boolean;
    disabled: boolean;
    onChangeArtwork: () => void;
    onRestoreAuto: () => void;
}

/**
 * 封面编辑区（设计稿 91）：居中 120 方图 + 下方两个文字动作「更换封面 / 恢复自动封面」
 * 待保存这类过渡态才补一行状态说明，常态两个链接已经把可选动作说全
 */
export function ArtworkField({
    previewUri,
    fallbackIcon,
    state,
    canRestoreAuto,
    disabled,
    onChangeArtwork,
    onRestoreAuto,
}: ArtworkFieldProps) {
    const t = useT();
    const pending = state === 'pendingImage' || state === 'pendingAuto';
    return (
        <View style={styles.field}>
            <View
                accessible
                accessibilityRole="image"
                accessibilityLabel={
                    previewUri
                        ? t('editPlaylistInfo.a11y.artwork')
                        : t('editPlaylistInfo.a11y.artworkEmpty')
                }
            >
                <MediaCover
                    source={previewUri}
                    fallbackIcon={fallbackIcon}
                    size={ARTWORK_SIZE}
                    radius={radius['2xl']}
                />
            </View>
            <View style={styles.actions}>
                <Pressable
                    onPress={disabled ? undefined : onChangeArtwork}
                    disabled={disabled}
                    accessibilityRole="button"
                    accessibilityLabel={t(
                        'editPlaylistInfo.a11y.changeArtwork',
                    )}
                    accessibilityState={{ disabled }}
                    hitSlop={space.sm}
                    style={({ pressed }) => [
                        styles.link,
                        disabled ? styles.disabled : null,
                        pressed ? styles.pressed : null,
                    ]}
                >
                    <Text size="md" weight="medium" color="primary">
                        {t('editPlaylistInfo.changeArtwork')}
                    </Text>
                </Pressable>
                {canRestoreAuto ? (
                    <Pressable
                        onPress={disabled ? undefined : onRestoreAuto}
                        disabled={disabled}
                        accessibilityRole="button"
                        accessibilityLabel={t(
                            'editPlaylistInfo.a11y.restoreAutoArtwork',
                        )}
                        accessibilityState={{ disabled }}
                        hitSlop={space.sm}
                        style={({ pressed }) => [
                            styles.link,
                            disabled ? styles.disabled : null,
                            pressed ? styles.pressed : null,
                        ]}
                    >
                        <Text size="md" color="textSecondary">
                            {t('editPlaylistInfo.restoreAutoArtwork')}
                        </Text>
                    </Pressable>
                ) : null}
            </View>
            {pending ? (
                <Text size="sm" color="textSecondary" style={styles.status}>
                    {t(STATUS_TEXT[state])}
                </Text>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    field: {
        alignItems: 'center',
        paddingHorizontal: space.lg,
    },
    actions: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        gap: space.xl,
        marginTop: space.md,
        minHeight: layout.hitTarget,
    },
    link: {
        minHeight: layout.hitTarget,
        justifyContent: 'center',
    },
    status: {
        textAlign: 'center',
    },
    pressed: {
        opacity: opacity.pressed,
    },
    disabled: {
        opacity: opacity.disabled,
    },
});
