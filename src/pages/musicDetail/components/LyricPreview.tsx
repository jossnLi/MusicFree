/**
 * 封面页的两行歌词预览（设计稿 73）：当前行绿色、下一行次级灰
 * 只读，点整块去歌词页——真歌词页仍是 LyricView，这里不复制任何滚动 / seek 逻辑
 */
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { useCurrentLyricLine, useLyric } from '@/core/lyric';
import { fontSize, lineHeightMultiplier, space } from '@/design';
import { useT } from '@/i18n';

/** 两行定高：有词没词都一样高，封面尺寸才不会随歌词状态跳 */
export const LYRIC_PREVIEW_HEIGHT =
    fontSize.lg * lineHeightMultiplier.normal +
    space.xs +
    fontSize.md * lineHeightMultiplier.normal;

export const LyricPreview = memo(function LyricPreviewBase({
    onPress,
}: {
    onPress: () => void;
}) {
    const t = useT();
    const { status, lines, timed } = useLyric();
    const active = useCurrentLyricLine();

    // 定时歌词取当前行 + 紧随其后的一行；纯文本歌词没有「当前行」，取头两行
    const current = timed ? active.line : lines[0] ?? null;
    const next = current ? lines[lines.indexOf(current) + 1] ?? null : null;

    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={t('musicDetail.lyric')}
            style={styles.wrap}
        >
            {current ? (
                <View>
                    <Text
                        size="lg"
                        weight="medium"
                        color="primary"
                        lineHeight="normal"
                        numberOfLines={1}
                    >
                        {current.text}
                    </Text>
                    {next ? (
                        <Text
                            size="md"
                            color="textSecondary"
                            lineHeight="normal"
                            numberOfLines={1}
                            style={styles.next}
                        >
                            {next.text}
                        </Text>
                    ) : null}
                </View>
            ) : status === 'unavailable' ? (
                <Text
                    size="md"
                    color="textSecondary"
                    lineHeight="normal"
                    numberOfLines={1}
                >
                    {t('musicDetail.noLyric')}
                </Text>
            ) : null}
        </Pressable>
    );
});

const styles = StyleSheet.create({
    wrap: {
        height: LYRIC_PREVIEW_HEIGHT,
        justifyContent: 'flex-start',
    },
    next: {
        marginTop: space.xs,
    },
});
