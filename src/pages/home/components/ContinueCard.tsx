import { useNavigation } from '@react-navigation/native';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { usePressAnimation } from '@/components/hooks/usePressAnimation';
import { Icon } from '@/components/ui/Icon';
import { MediaCover } from '@/components/ui/MediaCover';
import { Text } from '@/components/ui/Text';
import { useHistory } from '@/core/history';
import {
    borderWidth,
    elevation,
    iconStroke,
    pressScale,
    radius,
    space,
    useColors,
} from '@/design';
import { useT } from '@/i18n';
import { colord } from '@/utils/color';
import { firstNonBlank } from '@/utils/text';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** 卡高（dp）：88 封面上下各留 14 —— 一张「正在接手」的横卡 */
const CARD_HEIGHT = 116;
/** 封面边长（dp）：首页最大的一个封面，是这个页面的主视觉 */
const COVER = 88;
/** 副题最多列几首最近的歌 */
const RECENT_TITLES = 3;

/**
 * 「继续收听」：首页的主视觉卡
 *
 * 音乐 App 的首屏通常只有一张大卡——最近在听的那张专辑。这里把 88 的封面直接摆在最左，
 * 右侧两行文字，整体是一块抬起的面（发丝边 + 浅高程），在一堆封面网格之上先给出「从哪接上」。
 * 没有封面或历史为空时退回图标井，高度不变，作为 FlashList header 不会抖。
 *
 * 卡面是半透明的：它压在首页顶部那层环境光上，实心白会让这块变成贴在页面上的贴纸，
 * 透一点底色才和整页是一个材质（与浮起的播放条同一套语言）。
 */
export function ContinueCard() {
    const t = useT();
    const colors = useColors();
    const dark = colord(colors.background).isDark();
    const navigation = useNavigation();
    const history = useHistory();
    // 历史恢复只校验 platform / id，标题可能缺失或空白：逐条回退「未知歌曲」，与媒体行同一规则
    const recent = history
        .slice(0, RECENT_TITLES)
        .map(item => firstNonBlank(item.title) ?? t('media.unknownTitle'))
        .join(' · ');
    const subtitle = recent || t('history.empty');
    const cover = history
        .slice(0, RECENT_TITLES)
        .map(item => firstNonBlank(item.artwork))
        .find((uri): uri is string => uri != null);
    const { animatedStyle, onPressIn, onPressOut } = usePressAnimation(
        pressScale.subtle,
    );
    return (
        <AnimatedPressable
            onPress={() => navigation.navigate('History')}
            onPressIn={onPressIn}
            onPressOut={onPressOut}
            accessibilityRole="button"
            accessibilityLabel={t('home.a11y.openHistory')}
            // 最近曲目是这张卡的当前内容而非动作结果：走 value（同 DrawerRow）
            accessibilityValue={{ text: subtitle }}
            style={[
                styles.card,
                dark ? styles.cardDark : styles.cardLight,
                animatedStyle,
            ]}
        >
            {cover ? (
                <MediaCover
                    source={cover}
                    fallbackIcon="disc-3"
                    size={COVER}
                    radius={radius.lg}
                />
            ) : (
                <View
                    style={[
                        styles.iconWell,
                        { backgroundColor: colors.surfaceVariant },
                    ]}
                >
                    <Icon
                        name="history"
                        size="xl"
                        color="textSecondary"
                        strokeWidth={iconStroke.monoline}
                    />
                </View>
            )}
            <View style={styles.text}>
                <Text size="lg" weight="bold" numberOfLines={1}>
                    {t('history.title')}
                </Text>
                <Text size="sm" color="textSecondary" numberOfLines={2}>
                    {subtitle}
                </Text>
            </View>
            <Icon
                name="chevron-right"
                size="sm"
                color="textSecondary"
                strokeWidth={2.25}
            />
        </AnimatedPressable>
    );
}

const styles = StyleSheet.create({
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.lg,
        height: CARD_HEIGHT,
        padding: space.md + 2,
        borderRadius: radius['2xl'],
        borderWidth: borderWidth.hairline,
        ...elevation.sm,
    },
    /** 透出环境光的玻璃卡面：白得不够就成贴纸，太透又压不住封面 */
    cardLight: {
        backgroundColor: 'rgba(255,255,255,0.56)',
        borderColor: 'rgba(255,255,255,0.72)',
    },
    cardDark: {
        backgroundColor: 'rgba(34,34,37,0.58)',
        borderColor: 'rgba(255,255,255,0.14)',
    },
    iconWell: {
        width: COVER,
        height: COVER,
        borderRadius: radius.lg,
        alignItems: 'center',
        justifyContent: 'center',
    },
    text: {
        flex: 1,
        minWidth: 0,
        gap: space.xs,
    },
});
