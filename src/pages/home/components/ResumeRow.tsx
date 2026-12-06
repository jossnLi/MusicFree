import { useNavigation } from '@react-navigation/native';
import { useCallback } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { usePressAnimation } from '@/components/hooks/usePressAnimation';
import { Icon } from '@/components/ui/Icon';
import { MediaCover } from '@/components/ui/MediaCover';
import { Text } from '@/components/ui/Text';
import { useHistory } from '@/core/history';
import {
    PlaybackState,
    player,
    useCurrentMusic,
    usePlaybackState,
} from '@/core/player';
import { iconStroke, pressScale, radius, space, useColors } from '@/design';
import { useT } from '@/i18n';
import { mediaKey } from '@/utils/media';
import { firstNonBlank } from '@/utils/text';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** 封面边长（dp）：比列表行大一档，仍小于原来的 88 主视觉 */
const COVER = 56;
/** 行高（dp）：封面上下各留 4，整行不铺面，靠留白与环境光分层 */
const ROW_HEIGHT = 64;
/** 续播按钮直径（dp） */
const PLAY_SIZE = 40;

/**
 * 「继续收听」行：首页顶部唯一的续播入口
 *
 * 不再是一张 116 的白卡——那张卡同时承担「播放历史入口」和「最近在听」两件事，
 * 右侧大片留白，读起来像横幅。现在拆成两件事：这一行只负责「接着上次听」，
 * 播放历史入口上提到顶栏的时钟图标。
 *
 * 行本身不铺面：封面 + 歌名 + 一句「继续收听 · 歌手」，右侧一枚主色续播钮。
 * 点行进入播放页并从这首开始；点右侧按钮只切播放 / 暂停，不打断当前浏览。
 */
export function ResumeRow() {
    const t = useT();
    const colors = useColors();
    const navigation = useNavigation();
    const history = useHistory();
    const current = useCurrentMusic();
    const state = usePlaybackState();
    const { animatedStyle, onPressIn, onPressOut } = usePressAnimation(
        pressScale.subtle,
    );

    const track = history[0] ?? null;
    const isCurrent =
        current != null &&
        track != null &&
        mediaKey(current) === mediaKey(track);
    // 加载 / 缓冲也算播放意图：按钮先显示暂停，避免连点两下发两次播放
    const active =
        state === PlaybackState.Playing ||
        state === PlaybackState.Buffering ||
        state === PlaybackState.Loading;

    const openPlayer = useCallback(() => {
        if (!track) {
            return;
        }
        // 历史里的这首还不在队列里就先起播；失败交给播放器自己的错误通道
        if (!isCurrent) {
            player.play(track).catch(() => {});
        }
        navigation.navigate('MusicDetail');
    }, [isCurrent, navigation, track]);

    const toggle = useCallback(() => {
        if (!track) {
            return;
        }
        if (isCurrent) {
            player.togglePlayback().catch(() => {});
            return;
        }
        player.play(track).catch(() => {});
    }, [isCurrent, track]);

    if (!track) {
        return null;
    }

    const title = firstNonBlank(track.title) ?? t('media.unknownTitle');
    const artist = firstNonBlank(track.artist);
    const subtitle = artist
        ? `${t('home.continueListening')} · ${artist}`
        : t('home.continueListening');
    const playing = isCurrent && active;

    return (
        <View style={styles.row}>
            <AnimatedPressable
                onPress={openPlayer}
                onPressIn={onPressIn}
                onPressOut={onPressOut}
                accessibilityRole="button"
                accessibilityLabel={t('home.a11y.resumeTrack', { title })}
                accessibilityValue={{ text: subtitle }}
                style={[styles.main, animatedStyle]}
            >
                <MediaCover
                    source={firstNonBlank(track.artwork)}
                    fallbackIcon="disc-3"
                    size={COVER}
                    radius={radius.lg}
                />
                <View style={styles.text}>
                    <Text size="lg" weight="medium" numberOfLines={1}>
                        {title}
                    </Text>
                    <Text size="sm" color="textSecondary" numberOfLines={1}>
                        {subtitle}
                    </Text>
                </View>
            </AnimatedPressable>
            <Pressable
                onPress={toggle}
                hitSlop={space.xs}
                accessibilityRole="button"
                accessibilityLabel={
                    playing ? t('musicDetail.a11y.pause') : t('common.play')
                }
                style={({ pressed }) => [
                    styles.play,
                    { backgroundColor: colors.primary },
                    pressed ? styles.playPressed : null,
                ]}
            >
                <Icon
                    name={playing ? 'pause' : 'play'}
                    size={18}
                    color="onPrimary"
                    strokeWidth={iconStroke.monoline}
                />
            </Pressable>
        </View>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        height: ROW_HEIGHT,
    },
    main: {
        flex: 1,
        minWidth: 0,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
    },
    text: {
        flex: 1,
        minWidth: 0,
        gap: 2,
    },
    play: {
        width: PLAY_SIZE,
        height: PLAY_SIZE,
        borderRadius: radius.full,
        alignItems: 'center',
        justifyContent: 'center',
    },
    playPressed: {
        opacity: 0.85,
    },
});
