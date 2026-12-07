import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { appBarHeightFor } from '@/components/layout/appBarLayout';
import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { Image } from '@/components/ui/Image';
import { Text } from '@/components/ui/Text';
import {
    layout,
    radius,
    space,
    useColors,
    useHasBackgroundLayer,
    usePageFade,
} from '@/design';
import { useCompactHeight } from '@/hooks/useCompactHeight';
import { useContentGutter } from '@/hooks/useContentColumn';
import { useT } from '@/i18n';
import { colord } from '@/utils/color';
import { firstNonBlank } from '@/utils/text';

import type {
    CollectionHeader as CollectionHeaderData,
    CollectionStarCapability,
} from '../types';

/** 全出血封面高（伸到状态栏下）；导出供编排层设 AppBar 转实底的阈值 */
export const COVER_HEIGHT = 260;
/** 封面底部渐隐高：由封面淡入页面基底，让头图与正文平滑衔接（基底是模糊壁纸时需要更长过渡） */
const COVER_FADE_HEIGHT = 72;
/** 无封面兜底图标圆底的幕布浓度：固定值，不随用户调的控件不透明度变 */
const FALLBACK_SHELL_ALPHA = 0.45;
/** 信息行里的封面缩略图边长与圆角 */
const HERO_COVER = 72;
/** 沉浸态缩略图边长（整页封面下放大一档，标题与它同高成组） */
const HERO_COVER_LARGE = 88;
/** 头图上承白字的暗幕：上端留一点原图，主体压到足以让白字 4.5:1 */
const SCRIM_TOP_ALPHA = 0.18;
const SCRIM_BOTTOM_ALPHA = 0.6;

interface CollectionHeaderProps {
    header: CollectionHeaderData;
    /** 收藏能力；缺省 → 不渲染收藏按钮，标题独占整行 */
    star?: CollectionStarCapability;
    /** 描述超两行时点整行 → 开描述面板 */
    onPressDescription(): void;
    /** 整页封面态：页面背景就是这张封面（无封面带、信息直接压在封面上，改白字） */
    immersive?: boolean;
}

/** 标题行右端的收藏切换：落在页面底色上，直接吃主题色的图标钮 */
export function StarButton({
    star,
    onCover,
}: {
    star: CollectionStarCapability;
    /** 沉浸页里改封面档配色（未收藏白字、已收藏亮绿） */
    onCover?: boolean;
}) {
    const t = useT();
    return (
        <IconButton
            icon={star.isStarred ? 'heart-filled' : 'heart'}
            tone={
                star.isStarred
                    ? onCover
                        ? 'coverAccent'
                        : 'primary'
                    : onCover
                    ? 'coverText'
                    : 'text'
            }
            busy={star.isPending}
            disabled={star.isPending}
            checked={star.isStarred}
            onPress={star.onToggle}
            accessibilityLabel={t('musicCollectionDetail.a11y.star')}
        />
    );
}

/**
 * 集合详情头部：默认是全出血封面带 + 下方一条信息行；`immersive` 时整页封面，头部只剩信息块
 *
 * 默认版式：封面只负责「这是哪张图」，标题、元信息、简介全部落到页面底色上——
 * 白字压在封面下沿的渐隐里，遇到浅色封面就整行糊掉（封面越亮越看不见），
 * 这也是把信息行搬下来的原因：对比度不再取决于封面长什么样。
 *
 * 沉浸版式（页面把这张封面铺满整屏并压成暗底）没有封面带可放：信息块直接坐在封面上，
 * 顶部让开状态栏 + 顶栏，文字与图标全部换封面白字档。
 */
export function CollectionHeader({
    header,
    star,
    onPressDescription,
    immersive = false,
}: CollectionHeaderProps) {
    const colors = useColors();
    const hasThemedBackground = useHasBackgroundLayer();
    // 渐变终点＝页面自己画出的那一层（无背景=不透明底色，有背景=底色幕布），壁纸从末端无缝接上
    const fade = usePageFade();
    const insets = useSafeAreaInsets();
    const appBarHeight = appBarHeightFor(useCompactHeight());
    const { artwork, fallbackIcon, title, description, creator, details } =
        header;
    // 空串 / 纯空白视作无封面（不把空源交给 Image 加载出空白）
    const artworkUri = firstNonBlank(artwork);
    // 记失败的具体 URL（非布尔）：源变新值即重试，不因旧 URL 失败永久遮盖新封面 / 头像
    const [failedArtwork, setFailedArtwork] = useState<string>();
    // 描述超两行才给「展开」列（点开面板）；短文本纯展示、无 chevron
    const [descOverflow, setDescOverflow] = useState(false);
    // 平板：正文块内容线 16 → 32，与下方媒体行同一条线（手机 undefined、styles.info 原样）
    const gutter = useContentGutter();

    // 仅当前 URL 失败才回退（源换新即重试）
    const coverFailed =
        artworkUri !== undefined && failedArtwork === artworkUri;
    const hasCover = artworkUri !== undefined && !coverFailed;
    // 有壁纸且无封面时 band 本身就是壁纸，无物可渐隐；再叠幕布只会在下沿切出一条更暗的边
    const showFade = hasCover || !hasThemedBackground;

    // 信息行下的小字（设计稿「128 首 · 我创建的歌单」）：创建者与详情合并成一条，缺项自动省略
    const metaLine = [
        firstNonBlank(creator?.name),
        ...details.filter(d => firstNonBlank(d) !== undefined),
    ]
        .filter(Boolean)
        .join(' · ');

    return (
        <View>
            {/* 沉浸态：整页都是封面，头部不再自带封面带，只把信息压在页面的封面背景上 */}
            {immersive ? null : (
                <View
                    style={[
                        styles.cover,
                        hasThemedBackground
                            ? null
                            : { backgroundColor: colors.surfaceVariant },
                    ]}
                >
                    {hasCover ? (
                        // key=URL：源变化时卸载旧原生实例、取消在途请求，杜绝旧 onError 误标新源失败
                        <Image
                            key={artworkUri}
                            source={artworkUri}
                            style={StyleSheet.absoluteFill}
                            onError={() => setFailedArtwork(artworkUri)}
                        />
                    ) : (
                        // 有壁纸时兜底图标直接压在壁纸上，给它一层圆底才保得住可辨。
                        // 用固定浓度的底色幕布而非 surfaceVariant：后者会被控件不透明度拉到接近全透
                        <View
                            style={[
                                styles.fallbackShell,
                                hasThemedBackground
                                    ? {
                                          backgroundColor: colord(
                                              colors.background,
                                          )
                                              .alpha(FALLBACK_SHELL_ALPHA)
                                              .toRgbString(),
                                      }
                                    : null,
                            ]}
                        >
                            <Icon
                                name={fallbackIcon}
                                size={72}
                                color="textSecondary"
                            />
                        </View>
                    )}
                    {/* 顶栏可读性：压一层自上而下加浓的暗幕，只为白图标 / 白标题服务 */}
                    <LinearGradient
                        pointerEvents="none"
                        colors={[
                            colord(colors.coverScrim)
                                .alpha(SCRIM_TOP_ALPHA)
                                .toRgbString(),
                            colord(colors.coverScrim)
                                .alpha(SCRIM_BOTTOM_ALPHA)
                                .toRgbString(),
                        ]}
                        style={StyleSheet.absoluteFill}
                    />
                    {showFade ? (
                        <LinearGradient
                            colors={fade.colors}
                            locations={fade.locations}
                            style={styles.fade}
                            pointerEvents="none"
                        />
                    ) : null}
                </View>
            )}
            {/* 信息行：缩略图 + 标题 + 元信息，全部落在页面底色上，对比度与封面无关 */}
            <View
                style={[
                    styles.info,
                    immersive
                        ? [
                              styles.infoImmersive,
                              {
                                  paddingTop:
                                      insets.top + appBarHeight + space.lg,
                              },
                          ]
                        : null,
                    gutter,
                ]}
            >
                <View style={styles.heroRow}>
                    {hasCover ? (
                        <Image
                            key={`thumb-${artworkUri}`}
                            source={artworkUri}
                            style={[
                                styles.heroCover,
                                immersive ? styles.heroCoverLarge : null,
                            ]}
                            onError={() => setFailedArtwork(artworkUri)}
                        />
                    ) : (
                        <View
                            style={[
                                styles.heroCover,
                                immersive ? styles.heroCoverLarge : null,
                                styles.heroCoverFallback,
                                {
                                    backgroundColor: immersive
                                        ? colors.coverVeil
                                        : colors.surfaceVariant,
                                },
                            ]}
                        >
                            <Icon
                                name={fallbackIcon}
                                size="2xl"
                                color={
                                    immersive
                                        ? 'coverTextSecondary'
                                        : 'textSecondary'
                                }
                            />
                        </View>
                    )}
                    <View style={styles.heroText}>
                        <Text
                            size="2xl"
                            weight="bold"
                            color={immersive ? 'coverText' : undefined}
                            numberOfLines={2}
                            style={styles.title}
                        >
                            {title}
                        </Text>
                        {metaLine ? (
                            <Text
                                size="sm"
                                color={
                                    immersive
                                        ? 'coverTextSecondary'
                                        : 'textSecondary'
                                }
                                numberOfLines={1}
                            >
                                {metaLine}
                            </Text>
                        ) : null}
                    </View>
                    {star ? (
                        <StarButton star={star} onCover={immersive} />
                    ) : null}
                </View>
                {description ? (
                    <View>
                        <View
                            style={styles.descMeasure}
                            pointerEvents="none"
                            accessibilityElementsHidden
                            importantForAccessibility="no-hide-descendants"
                        >
                            <Text
                                size="sm"
                                onTextLayout={e =>
                                    setDescOverflow(
                                        e.nativeEvent.lines.length > 2,
                                    )
                                }
                            >
                                {description}
                            </Text>
                        </View>
                        {descOverflow ? (
                            <Pressable
                                style={styles.descRow}
                                onPress={onPressDescription}
                                accessibilityRole="button"
                            >
                                <Text
                                    size="sm"
                                    color={
                                        immersive
                                            ? 'coverTextSecondary'
                                            : 'textSecondary'
                                    }
                                    numberOfLines={2}
                                    style={styles.desc}
                                >
                                    {description}
                                </Text>
                                <Icon
                                    name="chevron-right"
                                    size={18}
                                    color={
                                        immersive
                                            ? 'coverTextSecondary'
                                            : 'textSecondary'
                                    }
                                />
                            </Pressable>
                        ) : (
                            <Text
                                size="sm"
                                color={
                                    immersive
                                        ? 'coverTextSecondary'
                                        : 'textSecondary'
                                }
                                numberOfLines={2}
                                style={styles.descPlain}
                            >
                                {description}
                            </Text>
                        )}
                    </View>
                ) : null}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    cover: {
        width: '100%',
        height: COVER_HEIGHT,
        alignItems: 'center',
        justifyContent: 'center',
    },
    fade: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: COVER_FADE_HEIGHT,
    },
    /** 无封面兜底图标的圆底：只在壁纸上需要 */
    fallbackShell: {
        padding: space.lg,
        borderRadius: radius.full,
    },
    /** 信息行：紧接封面下方，与列表同一内容线 */
    info: {
        paddingHorizontal: layout.screenGutter,
        paddingTop: space.md,
    },
    /** 沉浸态：整页封面背景下，信息块顶部要让开状态栏 + 顶栏，底部留出与动作组的间隔 */
    infoImmersive: {
        paddingBottom: space.lg,
    },
    heroRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
    },
    heroCover: {
        width: HERO_COVER,
        height: HERO_COVER,
        borderRadius: radius.lg,
    },
    /** 沉浸态：缩略图放大一档，作为整页封面之外的「这张封面」锚点 */
    heroCoverLarge: {
        width: HERO_COVER_LARGE,
        height: HERO_COVER_LARGE,
        borderRadius: radius.xl,
    },
    heroCoverFallback: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    heroText: {
        flex: 1,
        minWidth: 0,
        gap: space.xs,
    },
    title: {
        flexShrink: 1,
        letterSpacing: -0.3,
    },
    descRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        marginTop: space.sm,
        minHeight: layout.hitTarget,
    },
    desc: {
        flex: 1,
    },
    descPlain: {
        marginTop: space.sm,
    },
    descMeasure: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        opacity: 0,
    },
});
