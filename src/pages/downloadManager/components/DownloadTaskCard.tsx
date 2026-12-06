/**
 * 下载任务卡：封面 + 标题 / 状态 + 粗进度条 + 圆形主动作
 *
 * 与列表行不同，任务卡是「一件事」而不是「一首歌」：整卡不可点，动作只有尾部的
 * 暂停 / 继续 / 重试与取消。排队态用同一张卡的透明版本，靠字色与边框拉开层次。
 */
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { MediaCover } from '@/components/ui/MediaCover';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Text } from '@/components/ui/Text';
import {
    download,
    useDownloadPendingPhase,
    useDownloadProgress,
} from '@/core/download';
import { layout, radius, space, useColors } from '@/design';
import { useT } from '@/i18n';
import { colord } from '@/utils/color';
import { formatFileSize } from '@/utils/number';
import { firstNonBlank } from '@/utils/text';

import type { ActiveDownloadRecord } from '@/core/download';

const COVER_SIZE = 52;

/** 卡片形态：活动 / 排队（排队是透明卡，动作只有取消） */
export type DownloadTaskVariant = 'active' | 'queued';

export function DownloadTaskCard({
    record,
    variant = 'active',
    queuePosition,
}: {
    record: ActiveDownloadRecord;
    variant?: DownloadTaskVariant;
    /** 排队态的名次（1 起）；不给就只说「排队中」 */
    queuePosition?: number;
}) {
    const t = useT();
    const colors = useColors();
    const progress = useDownloadProgress(record.mediaKey);
    const pendingPhase = useDownloadPendingPhase(record.mediaKey, record.state);
    const { item } = record;
    const title = firstNonBlank(item.title) ?? t('media.unknownTitle');
    const artist = firstNonBlank(item.artist) ?? t('media.unknownArtist');

    const downloading = record.state === 'downloading';
    const ratio =
        downloading && progress && progress.totalBytes > 0
            ? progress.downloadedBytes / progress.totalBytes
            : undefined;

    /** 第二行：在传报「速度未知 · 已下 / 总量」，其余报自己的状态 */
    const subtitle = (() => {
        if (downloading) {
            if (!progress || progress.totalBytes <= 0) {
                return formatFileSize(progress?.downloadedBytes ?? 0);
            }
            return `${formatFileSize(
                progress.downloadedBytes,
            )} / ${formatFileSize(progress.totalBytes)}`;
        }
        if (record.state === 'paused') {
            return t('downloadManager.status.paused');
        }
        if (record.state === 'failed') {
            return t(`downloadManager.failure.${record.failure ?? 'unknown'}`);
        }
        switch (pendingPhase ?? 'queued') {
            case 'resolvingSource':
                return t('downloadManager.status.resolvingSource');
            case 'waitingWifi':
                return t('downloadManager.status.waitingWifi');
            case 'waitingInterval':
                return t('downloadManager.status.waitingInterval');
            case 'queued':
                return t('downloadManager.status.queued');
        }
        return t('downloadManager.status.queued');
    })();

    const queued = variant === 'queued';
    // 卡片底色与描边逐主题取值：写成变量传进样式数组，别在 JSX 里摆字面量
    const dark = colord(colors.background).isDark();
    // 与总览卡同一张玻璃面：透出顶部的环境光，而不是压一块实心白
    const cardSurface = {
        backgroundColor: dark
            ? 'rgba(255,255,255,0.06)'
            : 'rgba(255,255,255,0.66)',
        borderColor: dark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.85)',
    };
    const cardOutline = {
        borderColor: dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)',
    };

    return (
        <View
            style={[
                styles.card,
                queued ? styles.cardQueued : styles.cardActive,
                queued ? cardOutline : cardSurface,
            ]}
        >
            <MediaCover
                source={
                    typeof item.artwork === 'string' ? item.artwork : undefined
                }
                fallbackIcon="disc-3"
                size={COVER_SIZE}
            />
            <View style={styles.body}>
                <Text
                    size="md"
                    weight="medium"
                    color={queued ? 'textSecondary' : 'text'}
                    numberOfLines={1}
                >
                    {title}
                </Text>
                <Text size="sm" color="textSecondary" numberOfLines={1}>
                    {queued ? `${subtitle} · ${artist}` : subtitle}
                </Text>
                {downloading ? (
                    <View style={styles.track}>
                        <ProgressBar
                            value={ratio}
                            height={6}
                            accessibilityLabel={t(
                                'downloadManager.a11y.progress',
                                { title, status: subtitle },
                            )}
                        />
                    </View>
                ) : null}
            </View>
            {queued ? (
                <>
                    <Text size="sm" color="textDisabled" numberOfLines={1}>
                        {queuePosition !== undefined
                            ? t('downloadManager.queuePosition', {
                                  position: queuePosition,
                              })
                            : t('downloadManager.status.queued')}
                    </Text>
                    <Pressable
                        onPress={() =>
                            download.cancel({
                                platform: item.platform,
                                id: item.id,
                            })
                        }
                        accessibilityRole="button"
                        accessibilityLabel={t('downloadManager.a11y.cancel', {
                            title,
                        })}
                        hitSlop={space.sm}
                    >
                        <Icon
                            name="x"
                            size={16}
                            color="textDisabled"
                            strokeWidth={2.4}
                        />
                    </Pressable>
                </>
            ) : (
                <PrimaryAction record={record} title={title} />
            )}
        </View>
    );
}

/** 圆形主动作：随状态在暂停 / 继续 / 重试之间切换；排队与等待 Wi-Fi 没有主动作 */
function PrimaryAction({
    record,
    title,
}: {
    record: ActiveDownloadRecord;
    title: string;
}) {
    const t = useT();
    const colors = useColors();
    const ref = { platform: record.item.platform, id: record.item.id };
    const action = (() => {
        switch (record.state) {
            case 'downloading':
                return {
                    icon: 'pause' as const,
                    label: t('downloadManager.a11y.pause', { title }),
                    run: () => download.pause(ref),
                };
            case 'paused':
                return {
                    icon: 'play' as const,
                    label: t('downloadManager.a11y.resume', { title }),
                    run: () => download.resume(ref),
                };
            case 'failed':
                return {
                    icon: 'refresh-cw' as const,
                    label: t('downloadManager.a11y.retry', { title }),
                    run: () => download.retry(ref),
                };
            case 'pending':
                return null;
        }
    })();
    if (!action) {
        return null;
    }
    return (
        <Pressable
            onPress={action.run}
            accessibilityRole="button"
            accessibilityLabel={action.label}
            style={({ pressed }) => [
                styles.action,
                {
                    backgroundColor: colors.surfaceVariant,
                    opacity: pressed ? 0.7 : 1,
                },
            ]}
        >
            <Icon name={action.icon} size={16} color="text" strokeWidth={2.4} />
        </Pressable>
    );
}

const styles = StyleSheet.create({
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        marginHorizontal: layout.screenGutter,
        marginBottom: space.sm + 2,
        padding: space.md,
        borderRadius: radius['2xl'],
        borderWidth: StyleSheet.hairlineWidth * 2,
    },
    /** 排队态：不铺面，只留一条更淡的轮廓 */
    cardQueued: {
        opacity: 0.72,
    },
    cardActive: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 6,
    },
    body: {
        flex: 1,
        minWidth: 0,
        gap: 2,
    },
    track: {
        marginTop: space.xs,
    },
    action: {
        width: 36,
        height: 36,
        borderRadius: radius.full,
        alignItems: 'center',
        justifyContent: 'center',
    },
});
