/**
 * 控件区顶部那条动作行：收藏 · 下载 · 评论 · 音质 · 音效 · 更多
 *
 * 图标下配单行短文案，六格等分满幅铺开；下缘一条发丝线把它与下面的进度、传输行分开，
 * 于是控件区自下而上是「动作 → 进度 → 传输」三层，与设计定稿的排法一致。
 *
 * 判据全部来自 useNowPlayingSongTools（与短窗口的顶栏溢出菜单同一份）：
 * 不可用项置灰而非隐藏，让插件能力差异可见；音质格直接用当前值当文案（「标准 / 高音质」），
 * 与短窗口菜单里的「标签 + 行尾值」同口径，只是这里没有第二列可放。
 */
import { useNavigation } from '@react-navigation/native';
import { memo, useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { player } from '@/core/player';
import { space, useColors } from '@/design';
import { useT } from '@/i18n';
import { stash } from '@/infra/stash';
import { showEqualizerPanel } from '@/widgets/overlays/EqualizerPanel';
import { showMusicItemOptionsPanel } from '@/widgets/overlays/MusicItemOptionsPanel';
import {
    formatPlaybackRate,
    showPlaybackRatePicker,
} from '@/widgets/overlays/playbackRatePicker';
import { showQualityPicker } from '@/widgets/overlays/qualityPicker';

import { useNowPlayingSongTools } from '../hooks/useNowPlayingSongTools';

import { ToolButton } from './ToolButton';

export const CoverTools = memo(function CoverToolsBase() {
    const t = useT();
    const colors = useColors();
    const navigation = useNavigation();
    const {
        currentMusic,
        isFavorited,
        toggleFavorite,
        quality,
        rate,
        eqAvailable,
        isLocal,
        downloaded,
        canDownload,
        requestDownload,
        supportsComment,
    } = useNowPlayingSongTools();

    /**
     * 作用对象按下那一刻现取，不用闭包里的快照：动作行常驻、菜单却可能开着时自动切歌，
     * 快照会让「下载 / 评论」落到上一首上（与顶栏溢出菜单同一条理由）
     */
    const download = useCallback(() => {
        const live = player.getCurrentMusic();
        if (live) {
            requestDownload(live);
        }
    }, [requestDownload]);

    const comment = useCallback(() => {
        const live = player.getCurrentMusic();
        if (live) {
            // MusicItem 含插件私有字段、不可靠序列化 → 存 stash 只传 ticket
            navigation.navigate('MusicComments', { ticket: stash(live) });
        }
    }, [navigation]);

    const more = useCallback(() => {
        const live = player.getCurrentMusic();
        if (live) {
            showMusicItemOptionsPanel({
                item: live,
                source: { kind: 'generic' },
                showPlaybackRate: eqAvailable,
            });
        }
    }, [eqAvailable]);

    const noMusic = currentMusic == null;

    return (
        <View
            style={[styles.row, { borderBottomColor: colors.border }]}
            accessibilityRole="toolbar"
        >
            <ToolButton
                icon={isFavorited ? 'heart-filled' : 'heart'}
                label={t('musicDetail.tools.favorite')}
                accent={isFavorited}
                selected={isFavorited}
                disabled={noMusic}
                accessibilityLabel={t('musicDetail.tools.favorite')}
                onPress={toggleFavorite}
            />
            <ToolButton
                icon={downloaded ? 'circle-check' : 'cloud-download'}
                label={
                    downloaded
                        ? t('musicDetail.tools.downloaded')
                        : t('common.download')
                }
                accent={downloaded}
                accentColor="success"
                disabled={!canDownload}
                accessibilityLabel={
                    downloaded
                        ? t('musicDetail.tools.downloaded')
                        : t('common.download')
                }
                onPress={download}
            />
            {/* 置灰而不隐藏：插件是否支持评论是「能力差异」，藏掉就看不出来了 */}
            <ToolButton
                icon="message-circle"
                label={t('musicDetail.tools.comment')}
                disabled={!supportsComment}
                accessibilityLabel={t('musicDetail.tools.comment')}
                onPress={comment}
            />
            {/* 本地来源没有插件音源可选，音质无从谈起 */}
            <ToolButton
                icon="audio-lines"
                label={t(`media.quality.${quality}`)}
                accent={quality !== 'standard'}
                disabled={isLocal}
                accessibilityLabel={t('musicDetail.a11y.quality', {
                    value: t(`media.quality.${quality}`),
                })}
                onPress={() => showQualityPicker(quality)}
            />
            {/* 均衡器可用时这格是音效入口；不可用就让位给倍速（与短窗口菜单同一取舍） */}
            {eqAvailable ? (
                <ToolButton
                    icon="sliders-vertical"
                    label={t('equalizerPanel.title')}
                    disabled={noMusic}
                    accessibilityLabel={t('equalizerPanel.title')}
                    onPress={() => showEqualizerPanel()}
                />
            ) : (
                <ToolButton
                    icon="gauge"
                    label={t('media.playbackRate')}
                    accent={rate !== 1}
                    disabled={noMusic}
                    accessibilityLabel={t('musicDetail.a11y.playbackRate', {
                        value: formatPlaybackRate(rate),
                    })}
                    onPress={() => showPlaybackRatePicker(rate)}
                />
            )}
            <ToolButton
                icon="ellipsis-vertical"
                label={t('common.more')}
                disabled={noMusic}
                accessibilityLabel={t('common.more')}
                onPress={more}
            />
        </View>
    );
});

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'stretch',
        // 上缘一档 md（与上面的歌词预览分开），下缘一档 sm（到分隔线）
        paddingTop: space.md,
        paddingBottom: space.sm,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
});
