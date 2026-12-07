import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { ListItem } from '@/components/ui/ListItem';
import { MediaCover } from '@/components/ui/MediaCover';
import { Text } from '@/components/ui/Text';
import { useHasLocalFile } from '@/core/mediaMeta';
import { player, useIsCurrentMusic } from '@/core/player';
import { radius, space } from '@/design';
import { useT } from '@/i18n';
import { isLocalPlatform } from '@/utils/media';
import { firstNonBlank } from '@/utils/text';
import { formatDuration } from '@/utils/time';

import type { MusicItem } from '@/types';

/** 行内封面边长（dp）：与设计稿一致，行高 = 封面 + 上下内距（64 + 2×12 = 88） */
const COVER = 64;

interface MusicRowProps {
    item: MusicItem;
    /** 从 1 开始的行号，有固定顺序的上下文传入（历史 / 歌单）；搜索不传即无前导槽 */
    position?: number;
    /** 点按行为；缺省播放该曲，搜索页注入 clickMusicInSearch 感知的处理器 */
    onPress?: (item: MusicItem) => void;
    /** 长按「更多」处理器；提供则长按打开条目级 ActionSheet（行内不再挂 ⋮） */
    onMore?: (item: MusicItem) => void;
    /** 沉浸页（整页封面背景）：行文字改封面白字档，否则暗底上看不见 */
    onCover?: boolean;
}

/**
 * player-aware 的单曲行：封面 + 曲名 + 「歌手 · 专辑」+ 尾部时长 / 正在播报的律动标
 *
 * 与设计稿一致的三条口径：行内不再有平台 Tag 与 ⋮（平台进读屏名，操作走长按），
 * 尾部空间只留给「这首歌多长」或「正在放这首」，当前曲标题与律动标同为主色。
 */
export function MusicRow({
    item,
    position,
    onPress,
    onMore,
    onCover = false,
}: MusicRowProps) {
    const t = useT();
    const isCurrent = useIsCurrentMusic(item);
    /**
     * 「已下载」标志：**非本地来源** + 设备上有文件
     *
     * 判据是条目级而非页面级——本地音乐里扫描来的歌无须标注（它们本来就是设备上的文件），
     * 而下载来的歌身份是插件，这个标志说的正是「它已经落到本机了」，在哪一页都成立
     *
     * 只表达「有 / 无」两态：排队中、下载中这些中间态转瞬即逝，扫读列表时并不关心
     *
     * 依据是播放锚点而非下载记录，故与面板里的 `isDownloaded`（记录为 done）不是同一回事：
     * 插件来源的文件若被手动拷进扫描目录并扫到，同样算「已在本机」
     */
    const hasLocalFile = useHasLocalFile({
        platform: item.platform,
        id: item.id,
    });
    const showDownloadedMark = !isLocalPlatform(item.platform) && hasLocalFile;

    // 插件 DTO 不可信：展示字段非字符串 / 全空白一律当缺失，避免整列表崩溃
    const title = firstNonBlank(item.title) ?? t('media.unknownTitle');
    // 副标题「歌手 · 专辑」；歌手缺失回退未知歌手（副标题恒有一行），专辑缺失不留多余连接符
    const artist = firstNonBlank(item.artist) ?? t('media.unknownArtist');
    const album = firstNonBlank(item.album);
    const subtitle = [artist, album].filter(Boolean).join(' · ');
    const artwork = firstNonBlank(item.artwork);
    const duration =
        typeof item.duration === 'number' && item.duration > 0
            ? formatDuration(item.duration)
            : '';
    // 行读屏名含未截断的平台（视觉上不再有 Tag，这条信息不能丢）
    // 已下载标志是纯图标，其含义必须进读屏名，否则这条信息对读屏用户不存在
    const a11yLabel = [
        title,
        subtitle,
        item.platform,
        showDownloadedMark ? t('musicRow.a11y.downloaded') : '',
    ]
        .filter(Boolean)
        .join('，');

    // 沉浸页（整页封面）上把行文字整体换到封面白字档；当前曲两档都留强调色
    const titleColor = isCurrent
        ? onCover
            ? 'coverAccent'
            : 'primary'
        : onCover
        ? 'coverText'
        : 'text';
    const secondaryColor = onCover ? 'coverTextSecondary' : 'textSecondary';

    return (
        <ListItem
            selected={isCurrent}
            leading={
                <View style={styles.leading}>
                    {position != null ? (
                        <View style={styles.positionSlot}>
                            {/* 隐形占位：in-flow 撑出一行高，给绝对定位的序号提供垂直基准 */}
                            <Text size="md" style={styles.positionGhost}>
                                0
                            </Text>
                            <Text
                                size="md"
                                color={secondaryColor}
                                numberOfLines={1}
                                style={styles.positionValue}
                            >
                                {position}
                            </Text>
                        </View>
                    ) : null}
                    <MediaCover
                        source={artwork}
                        fallbackIcon="disc-3"
                        size={COVER}
                        radius={radius.xl}
                    />
                </View>
            }
            title={
                <Text
                    size="lg"
                    weight={isCurrent ? 'medium' : 'regular'}
                    color={titleColor}
                    numberOfLines={1}
                    style={styles.title}
                >
                    {title}
                </Text>
            }
            subtitle={
                <Text size="sm" color={secondaryColor} numberOfLines={1}>
                    {subtitle}
                </Text>
            }
            trailing={
                isCurrent ? (
                    <Icon
                        name="audio-lines"
                        size="md"
                        color={onCover ? 'coverAccent' : 'primary'}
                    />
                ) : duration ? (
                    <Text size="sm" color={secondaryColor} numberOfLines={1}>
                        {duration}
                    </Text>
                ) : undefined
            }
            accessibilityLabel={a11yLabel}
            onLongPress={onMore != null ? () => onMore(item) : undefined}
            onPress={() => {
                if (onPress) {
                    onPress(item);
                } else {
                    // 播放失败由 player 的 onError 通道统一处理（按 autoStopWhenError 停 / 跳），行层 fire-and-forget
                    player.play(item).catch(() => {});
                }
            }}
        />
    );
}

const styles = StyleSheet.create({
    leading: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
    },
    title: {
        flexShrink: 1,
    },
    // 固定 24 列占位（标题起点不随序号位数移动）
    positionSlot: {
        width: space.xl,
    },
    // 隐形占位：仅 in-flow 撑出一行高、不显示（给绝对定位的序号提供垂直基准）
    positionGhost: {
        opacity: 0,
    },
    // 序号绝对居中于 24 列：超 3 位向两侧对称溢出到 [0,56]，不撑宽/不换行/不截断，对齐 Skia 版
    positionValue: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: -space.lg,
        right: -space.lg,
        textAlign: 'center',
    },
});
