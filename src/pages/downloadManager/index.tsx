import { FlashList } from '@shopify/flash-list';
import { useCallback, useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppBar } from '@/components/layout/AppBar';
import { Screen } from '@/components/layout/Screen';
import { ContentUnavailable } from '@/components/ui/ContentUnavailable';
import { SectionHeader } from '@/components/ui/SectionHeader';
import {
    useDownloadSummary,
    useDownloadTasks,
    useDownloadedList,
    type ActiveDownloadRecord,
    type DownloadedEntry,
} from '@/core/download';
import { useHasCurrentMusic } from '@/core/player';
import { layout, space } from '@/design';
import { useT } from '@/i18n';
import { MusicBar } from '@/widgets/MusicBar';
import { showMusicItemOptionsPanel } from '@/widgets/overlays/MusicItemOptionsPanel';

import { showDownloadOverflowMenu } from './actions';
import { CompletedDownloadRow } from './components/CompletedDownloadRow';
import { DownloadSummaryCard } from './components/DownloadSummaryCard';
import { DownloadTaskCard } from './components/DownloadTaskCard';

import type { MusicItem } from '@/types';

/** 一屏的行：总览 / 分组标题 / 任务卡 / 已完成行 */
type Row =
    | { key: string; type: 'summary' }
    | { key: string; type: 'section'; title: string }
    | {
          key: string;
          type: 'task';
          record: ActiveDownloadRecord;
          variant: 'active' | 'queued';
          position?: number;
      }
    | { key: string; type: 'done'; entry: DownloadedEntry };

/**
 * 下载管理页：总览 + 进行中任务卡 + 等待中 + 失败 + 已完成
 *
 * 四个筛选面不再互斥：一屏从上到下列出「正在发生什么 → 在等什么 → 出错的 → 已完成的」，
 * 用户不必来回切 tab 才知道队列全貌；四个面各自订阅，空的面整段不出现。
 */
export default function DownloadManagerScreen() {
    const t = useT();
    const insets = useSafeAreaInsets();
    const hasCurrent = useHasCurrentMusic();

    const summary = useDownloadSummary();
    const inProgress = useDownloadTasks('inProgress');
    const queued = useDownloadTasks('queued');
    const failed = useDownloadTasks('failed');
    const completed = useDownloadedList();

    // 总览只按「真在传 / 已暂停」的任务算字节：排队项还没开始，算进去只会稀释百分比
    const moving = useMemo(
        () =>
            inProgress.filter(
                record =>
                    record.state === 'downloading' || record.state === 'paused',
            ),
        [inProgress],
    );

    const rows = useMemo<Row[]>(() => {
        const out: Row[] = [{ key: 'summary', type: 'summary' }];
        if (moving.length > 0) {
            out.push({
                key: 'section-active',
                type: 'section',
                title: t('downloadManager.section.active'),
            });
            // 有队列时排队名次从 1 起，与「队列第 N」的说法对齐
            moving.forEach((record, index) =>
                out.push({
                    key: `task-${record.mediaKey}`,
                    type: 'task',
                    record,
                    variant: 'active',
                    position: index + 1,
                }),
            );
        }
        if (queued.length > 0) {
            out.push({
                key: 'section-queued',
                type: 'section',
                title: t('downloadManager.section.queued'),
            });
            queued.forEach((record, index) =>
                out.push({
                    key: `queued-${record.mediaKey}`,
                    type: 'task',
                    record,
                    variant: 'queued',
                    position: index + 1,
                }),
            );
        }
        if (failed.length > 0) {
            out.push({
                key: 'section-failed',
                type: 'section',
                title: t('downloadManager.section.failed'),
            });
            failed.forEach(record =>
                out.push({
                    key: `failed-${record.mediaKey}`,
                    type: 'task',
                    record,
                    variant: 'active',
                }),
            );
        }
        if (completed.length > 0) {
            out.push({
                key: 'section-done',
                type: 'section',
                title: t('downloadManager.section.completed'),
            });
            completed.forEach(entry =>
                out.push({
                    key: `done-${entry.mediaKey}`,
                    type: 'done',
                    entry,
                }),
            );
        }
        return out;
    }, [t, moving, queued, failed, completed]);

    const openMore = useCallback((item: MusicItem) => {
        showMusicItemOptionsPanel({
            item,
            source: { kind: 'downloaded' },
        });
    }, []);

    const renderItem = useCallback(
        ({ item }: { item: Row }) => {
            switch (item.type) {
                case 'summary':
                    return (
                        <DownloadSummaryCard
                            records={moving}
                            summary={summary}
                        />
                    );
                case 'section':
                    return <SectionHeader title={item.title} />;
                case 'task':
                    return (
                        <DownloadTaskCard
                            record={item.record}
                            variant={item.variant}
                            queuePosition={
                                item.variant === 'queued'
                                    ? item.position
                                    : undefined
                            }
                        />
                    );
                case 'done':
                    return (
                        <CompletedDownloadRow
                            item={item.entry.item as MusicItem}
                            sizeBytes={item.entry.file.sizeBytes}
                            onMore={openMore}
                        />
                    );
            }
        },
        [moving, summary, openMore],
    );

    const empty =
        moving.length + queued.length + failed.length + completed.length === 0;

    const hasActiveTask =
        summary.inProgress + summary.queued + summary.failed > 0;
    const overflow = useMemo(
        () =>
            hasActiveTask
                ? { onPress: () => showDownloadOverflowMenu(summary) }
                : undefined,
        [hasActiveTask, summary],
    );

    // 页头那行摘要：有在下的先说在下的，再补排队数
    const subtitle = useMemo(() => {
        const parts: string[] = [];
        if (summary.inProgress > 0) {
            parts.push(
                t('downloadManager.summary.headline', {
                    count: summary.inProgress,
                }),
            );
        }
        if (summary.queued > 0) {
            parts.push(
                t('downloadManager.summary.queued', {
                    count: summary.queued,
                }),
            );
        }
        return parts.length > 0 ? parts.join(' · ') : undefined;
    }, [t, summary.inProgress, summary.queued]);

    return (
        <Screen edges={[]}>
            <AppBar
                title={t('downloadManager.title')}
                large
                transparent
                subtitle={subtitle}
                overflow={overflow}
            />
            {empty ? (
                <ContentUnavailable
                    icon="download"
                    title={t('downloadManager.empty.completed')}
                    style={styles.fill}
                />
            ) : (
                <FlashList
                    data={rows}
                    keyExtractor={row => row.key}
                    getItemType={row => row.type}
                    renderItem={renderItem}
                    showsVerticalScrollIndicator={false}
                    // 播放条在布局里（胶囊），列表只需让出安全区
                    contentContainerStyle={[
                        styles.content,
                        {
                            paddingBottom:
                                space.lg +
                                (hasCurrent ? space.sm : insets.bottom),
                        },
                    ]}
                />
            )}
            {/* 底部一档：胶囊与下方 tab 栏之间留一线，避免两层玻璃黏成一块 */}
            <MusicBar capsule bottomInset={space.sm} />
        </Screen>
    );
}

const styles = StyleSheet.create({
    fill: { flex: 1 },
    content: {
        paddingTop: space.xs,
        maxWidth: layout.listContentMaxWidth,
        width: '100%',
        alignSelf: 'center',
    },
    doneRow: {
        paddingHorizontal: 0,
    },
});
