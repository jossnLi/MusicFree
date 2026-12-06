/**
 * 下载总览卡：一枚百分比 + 已下 / 总量 + 任务数 + 一键暂停 / 继续
 *
 * 百分比按**总量已知的那部分**算：有任务没给 Content-Length 时它代表「已知部分」，
 * 此时不给百分比而给任务数——编一个百分数会让进度看着停滞。
 */
import { Pressable, StyleSheet, View } from 'react-native';

import { ProgressBar } from '@/components/ui/ProgressBar';
import { Text } from '@/components/ui/Text';
import {
    download,
    useDownloadAggregate,
    type ActiveDownloadRecord,
    type DownloadSummary,
} from '@/core/download';
import { layout, radius, space, useColors } from '@/design';
import { useT } from '@/i18n';
import { colord } from '@/utils/color';
import { formatFileSize } from '@/utils/number';

export function DownloadSummaryCard({
    records,
    summary,
}: {
    /** 在传 + 已暂停的任务：百分比与字节都只按它们算 */
    records: readonly ActiveDownloadRecord[];
    summary: DownloadSummary;
}) {
    const t = useT();
    const colors = useColors();
    const aggregate = useDownloadAggregate(records);
    // 卡面是半透明的：它压在页面顶部的环境光上，实心面会变成一张贴纸
    const dark = colord(colors.background).isDark();
    const cardSurface = {
        backgroundColor: dark
            ? 'rgba(255,255,255,0.06)'
            : 'rgba(255,255,255,0.66)',
        borderColor: dark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.85)',
    };
    const percent =
        aggregate.determinate && aggregate.ratio !== undefined
            ? `${Math.round(aggregate.ratio * 100)}%`
            : `${records.length}`;
    const detail =
        aggregate.totalBytes > 0
            ? `${t('downloadManager.summary.bytes', {
                  done: formatFileSize(aggregate.downloadedBytes),
                  total: formatFileSize(aggregate.totalBytes),
              })} · ${t('downloadManager.summary.tasks', {
                  count: records.length,
              })}`
            : t('downloadManager.summary.tasks', { count: records.length });

    // 有在下的先给暂停；全停了才给继续——两个动作不并列，屏幕上永远只有一个
    const action =
        summary.downloading > 0
            ? { label: t('downloadManager.pauseAll'), run: download.pauseAll }
            : summary.paused > 0
            ? { label: t('downloadManager.resumeAll'), run: download.resumeAll }
            : undefined;

    return (
        <View style={[styles.card, cardSurface]}>
            <View style={styles.top}>
                <View style={styles.numbers}>
                    <Text size="2xl" weight="bold" numberOfLines={1}>
                        {percent}
                    </Text>
                    <Text
                        size="sm"
                        color="textSecondary"
                        numberOfLines={1}
                        style={styles.detail}
                    >
                        {detail}
                    </Text>
                </View>
                {action ? (
                    <Pressable
                        onPress={() => action.run()}
                        accessibilityRole="button"
                        accessibilityLabel={action.label}
                        style={({ pressed }) => [
                            styles.action,
                            {
                                backgroundColor: colors.surfaceVariant,
                                opacity: pressed ? 0.72 : 1,
                            },
                        ]}
                    >
                        <Text size="sm" weight="medium" color="primary">
                            {action.label}
                        </Text>
                    </Pressable>
                ) : null}
            </View>
            <ProgressBar
                value={aggregate.ratio}
                height={6}
                accessibilityLabel={t('downloadManager.a11y.progress', {
                    title: t('downloadManager.title'),
                    status: detail,
                })}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        marginHorizontal: layout.screenGutter,
        marginTop: space.md,
        marginBottom: space.md,
        paddingHorizontal: space.lg,
        paddingVertical: space.md,
        borderRadius: radius['2xl'],
        borderWidth: StyleSheet.hairlineWidth * 2,
        gap: space.md,
    },
    top: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: space.md,
    },
    numbers: {
        flexShrink: 1,
    },
    detail: {
        marginTop: 2,
    },
    action: {
        height: 32,
        paddingHorizontal: space.lg,
        borderRadius: radius.full,
        alignItems: 'center',
        justifyContent: 'center',
    },
});
