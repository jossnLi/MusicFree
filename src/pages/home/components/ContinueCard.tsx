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
    iconStroke,
    pressScale,
    radius,
    space,
    useColors,
} from '@/design';
import { useT } from '@/i18n';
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
 * 右侧两行文字，整张卡是一块**实色面**（surface + 发丝边），与页面上的其余白卡同一材质。
 * 没有封面或历史为空时退回图标井，高度不变，作为 FlashList header 不会抖。
 *
 * 卡面不叠半透明：压在环境光上的玻璃白会随底下的渐变深浅变化，正文那块看着就像另贴了一张白纸；
 * 实色面从头到尾一个颜色，封面、文字、箭头是同一张卡上的三件事，不再各自成块。
 */
export function ContinueCard() {
    const t = useT();
    const colors = useColors();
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
                { backgroundColor: colors.surface, borderColor: colors.border },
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
