import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { usePressAnimation } from '@/components/hooks/usePressAnimation';
import { usePressFade } from '@/components/hooks/usePressFade';
import { Icon } from '@/components/ui/Icon';
import { MediaCover } from '@/components/ui/MediaCover';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Text } from '@/components/ui/Text';
import {
    PlaybackState,
    player,
    useCurrentMusic,
    usePlaybackState,
    useProgress,
    useQueue,
} from '@/core/player';
import {
    elevation,
    iconSize,
    iconStroke,
    layout,
    pressScale,
    radius,
    space,
    useColors,
} from '@/design';
import { useT } from '@/i18n';
import { colord } from '@/utils/color';
import { firstNonBlank } from '@/utils/text';
import { useSleepTimerSummary } from '@/widgets/hooks/useSleepTimerSummary';
import { showSleepTimerPanel } from '@/widgets/overlays/SleepTimerPanel';

import type { DevStackParamList } from './routes';
import type { IconName } from '@/components/ui/icons.generated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** 抽屉能跳到的路由：正式目的地 + 无参 dev 屏，故可统一 navigate(route) */
export type DrawerRoute =
    | 'PluginManager'
    | 'MusicDetail'
    | 'PluginSubscriptions'
    | 'ScanSettings'
    | 'BackupRestore'
    | 'Appearance'
    | 'Settings'
    | 'About'
    | Extract<keyof DevStackParamList, `Dev${string}`>;

/** dev 屏标签不进 i18n：仅 __DEV__ 可见，翻译它没有受众 */
const DEV_ROUTES: readonly { route: DrawerRoute; label: string }[] = [
    { route: 'DevAudioProbe', label: 'Audio 冒烟' },
    { route: 'DevPlayerProbe', label: 'Player 冒烟' },
    { route: 'DevPlaylistProbe', label: 'Playlist 冒烟' },
    { route: 'DevComponentGallery', label: '组件展示' },
    { route: 'DevTagProbe', label: 'Tag 冒烟' },
    { route: 'DevLocalMusicProbe', label: '本地音乐扫描' },
    { route: 'DevReorderableListProbe', label: '拖拽重排' },
    { route: 'DevSkiaListSpike', label: 'Skia 列表 spike' },
    { route: 'DevSkiaRowCompare', label: 'Skia 行对比' },
    { route: 'DevSkiaMediaListProbe', label: 'Skia 媒体列表' },
    { route: 'DevDownloadProbe', label: '下载 冒烟' },
];

/** 内容线（dp）：品牌、分组标签、卡内首列图标共用这条竖线，卡片面在它外侧 8 */
const GUTTER = space.sm + space.md;
/** 正在播放卡封面边长 */
const HERO_COVER = 56;
/** 播放键直径：视觉 40，命中区由外层 hitSlop 补到 44 */
const PLAY_SIZE = 40;

/**
 * 卡片共用的玻璃面：半透明面色 + 浅高程，与首页 ContinueCard 同一材质
 *
 * 没有描边。面板本身已经是一层磨砂玻璃，卡面再套一圈发丝线，就会读成「玻璃上又贴了几块
 * 瓷片」——盒套盒的边框是抽屉显脏的主要来源。位置靠面色的明度差和一丝阴影交代
 */
function useGlassSurface() {
    const colors = useColors();
    const dark = colord(colors.background).isDark();
    return {
        // 深色：#272727 压 6 成（与首页卡面同一档），比磨砂面板亮一级；
        // 浅色：白压 9 成，卡面比面板白——和首页「白卡落在浅灰底上」同一层关系
        backgroundColor: colord(
            dark ? colors.surfaceVariant : colors.overlaySurface,
        )
            .alpha(dark ? 0.62 : 0.9)
            .toRgbString(),
        shadowColor: colors.shadow,
    };
}

/** 玻璃卡：一组入口共用一块半透明的面 */
export function GlassCard({ children }: { children: React.ReactNode }) {
    const glass = useGlassSurface();
    return <View style={[styles.card, glass]}>{children}</View>;
}

/** 分组标题：与设置页 Section 的 label 档同一套（13 中黑次级色），只靠留白分组 */
export function GroupLabel({ label }: { label: string }) {
    return (
        <Text
            size="sm"
            weight="medium"
            color="textSecondary"
            style={styles.group}
        >
            {label}
        </Text>
    );
}

interface DrawerRowProps {
    icon: IconName;
    label: string;
    /** 尾部次要值（如定时关闭的剩余时间、关于的版本号）；给值就不再画箭头 */
    value?: string;
    onPress: () => void;
    /** 终止性动作：图标与标签转 danger 色（底色仍是中性 ripple） */
    danger?: boolean;
    /** 右侧箭头；终止性动作（不做页面跳转）传 false */
    chevron?: boolean;
}

/**
 * 抽屉里的一行：单线图标 + 标签 + 可选尾值 / 箭头
 *
 * 图标不坐深色底井：那层方块会把一列图标读成九个彩色按钮。首页的图标是直接落在面上
 * 的一支笔画（20dp / 24 网格 / 2.4 描边，与 OpenMinis 设置页同一档），这里跟着走
 */
export function DrawerRow({
    icon,
    label,
    value,
    onPress,
    danger,
    chevron = true,
}: DrawerRowProps) {
    const colors = useColors();
    const { overlayStyle, onPressIn, onPressOut } = usePressFade();
    return (
        <Pressable
            onPress={onPress}
            onPressIn={onPressIn}
            onPressOut={onPressOut}
            accessibilityRole="button"
            accessibilityLabel={label}
            // 显式 label 会盖掉子树文本，尾部值得单独喂给读屏
            accessibilityValue={
                value !== undefined ? { text: value } : undefined
            }
            style={styles.row}
        >
            {/* 按压覆盖背景：铺满整行、淡入淡出、不拦截触摸 */}
            <Animated.View
                pointerEvents="none"
                style={[
                    StyleSheet.absoluteFill,
                    { backgroundColor: colors.ripple },
                    overlayStyle,
                ]}
            />
            <Icon
                name={icon}
                size="md"
                color={danger ? 'danger' : 'text'}
                strokeWidth={iconStroke.monoline}
            />
            <Text
                size="md"
                color={danger ? 'danger' : 'text'}
                style={styles.rowLabel}
                numberOfLines={1}
            >
                {label}
            </Text>
            {value !== undefined ? (
                <Text size="sm" color="textSecondary" numberOfLines={1}>
                    {value}
                </Text>
            ) : chevron ? (
                <Icon
                    name="chevron-right"
                    size="sm"
                    color="textDisabled"
                    strokeWidth={iconStroke.monoline}
                />
            ) : null}
        </Pressable>
    );
}

interface QuickTileProps {
    icon: IconName;
    label: string;
    onPress: () => void;
}

/**
 * 常用入口的方块：两列一格，图标在上、名字在下
 *
 * 九个同构的行会让「常用」和「偶尔翻一次」等价，扫读成本一样高。把最高频的四个抬成方块，
 * 上半屏是一张四宫格的节奏，下半屏才是清单——这也是主流音乐 App 侧边栏的普遍做法
 */
export function QuickTile({ icon, label, onPress }: QuickTileProps) {
    const glass = useGlassSurface();
    const { animatedStyle, onPressIn, onPressOut } = usePressAnimation(
        pressScale.subtle,
    );
    return (
        <AnimatedPressable
            onPress={onPress}
            onPressIn={onPressIn}
            onPressOut={onPressOut}
            accessibilityRole="button"
            accessibilityLabel={label}
            style={[styles.tile, glass, animatedStyle]}
        >
            <Icon
                name={icon}
                size="md"
                color="text"
                strokeWidth={iconStroke.monoline}
            />
            <Text size="sm" weight="medium" numberOfLines={1}>
                {label}
            </Text>
        </AnimatedPressable>
    );
}

/**
 * 抽屉顶部的「正在播放」：把播放条搬进来一条精简版
 *
 * 潮流音乐 App 的侧边栏第一屏永远先回答「现在在放什么」——封面 + 曲名 + 一个能按的键，
 * 而不是先摆一列设置项。这里不复制整条播放条（上一首 / 下一首留给底部那条），
 * 只留播放 / 暂停与一根进度线，既是信息也是入口
 */
export function NowPlayingHero({ onOpen }: { onOpen: () => void }) {
    const tr = useT();
    const colors = useColors();
    const current = useCurrentMusic();
    const state = usePlaybackState();
    const progress = useProgress();
    const queue = useQueue();
    const glass = useGlassSurface();
    const { animatedStyle, onPressIn, onPressOut } = usePressAnimation(
        pressScale.subtle,
    );
    if (!current) {
        return null;
    }
    const title = firstNonBlank(current.title) ?? tr('media.unknownTitle');
    const artist = [firstNonBlank(current.artist), firstNonBlank(current.album)]
        .filter(Boolean)
        .join(' · ');
    const playing = state === PlaybackState.Playing;
    const index = player.getCurrentIndex();
    const next = index >= 0 ? queue[index + 1] : undefined;
    const nextTitle = next ? firstNonBlank(next.title) : undefined;
    const ratio =
        progress.duration > 0
            ? Math.min(Math.max(progress.position / progress.duration, 0), 1)
            : 0;
    return (
        <AnimatedPressable
            onPress={onOpen}
            onPressIn={onPressIn}
            onPressOut={onPressOut}
            accessibilityRole="button"
            accessibilityLabel={tr('musicBar.a11y.current', { title })}
            accessibilityValue={artist ? { text: artist } : undefined}
            style={[styles.hero, glass, animatedStyle]}
        >
            <View style={styles.heroTop}>
                <MediaCover
                    source={current.artwork}
                    fallbackIcon="disc-3"
                    size={HERO_COVER}
                    radius={radius.lg}
                />
                <View style={styles.heroText}>
                    <Text size="xs" weight="medium" color="primary">
                        {playing
                            ? tr('home.drawer.nowPlaying')
                            : tr('musicBar.a11y.openPlayer')}
                    </Text>
                    <Text size="lg" weight="bold" numberOfLines={1}>
                        {title}
                    </Text>
                    {artist ? (
                        <Text size="xs" color="textSecondary" numberOfLines={1}>
                            {artist}
                        </Text>
                    ) : null}
                </View>
                {/* 播放键是整块卡里唯一的实色元素：抽屉的强调色都收在这一颗上 */}
                <Pressable
                    onPress={() => {
                        // 播放命令自己会 setup 引擎；失败无 UI 可回，交给播放器状态兜底
                        player.togglePlayback().catch(() => undefined);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={
                        playing
                            ? tr('musicBar.a11y.pause')
                            : tr('musicBar.a11y.play')
                    }
                    hitSlop={space.sm}
                    style={({ pressed }) => [
                        styles.play,
                        {
                            backgroundColor: colors.primary,
                            opacity: pressed ? 0.86 : 1,
                        },
                    ]}
                >
                    <Icon
                        name={playing ? 'pause' : 'play'}
                        size="md"
                        color="onPrimary"
                    />
                </Pressable>
            </View>
            {nextTitle ? (
                <View style={styles.nextRow}>
                    <Text
                        size="xs"
                        color="textSecondary"
                        numberOfLines={1}
                        style={styles.nextText}
                    >
                        {tr('home.drawer.nextUp', { title: nextTitle })}
                    </Text>
                </View>
            ) : null}
            <ProgressBar
                value={ratio}
                height={2}
                accessibilityLabel={tr('musicBar.a11y.openPlayer')}
            />
        </AnimatedPressable>
    );
}

/**
 * 定时关闭入口：尾值在倒计时期间每秒变，单独成组件把重渲关在这一行内
 * 同语言选择：开面板不关抽屉
 */
export function SleepTimerDrawerRow() {
    const tr = useT();
    const summary = useSleepTimerSummary();
    return (
        <DrawerRow
            icon="moon"
            label={tr('sleepTimerPanel.title')}
            value={summary}
            onPress={() => showSleepTimerPanel()}
        />
    );
}

/** 开发工具：仅 __DEV__，折叠且默认收起——它不是正式功能，不该占用正文的扫读带宽 */
export function DevSection({ go }: { go: (route: DrawerRoute) => void }) {
    const colors = useColors();
    const [expanded, setExpanded] = useState(false);
    const { overlayStyle, onPressIn, onPressOut } = usePressFade();
    return (
        <View>
            <Pressable
                onPress={() => setExpanded(value => !value)}
                onPressIn={onPressIn}
                onPressOut={onPressOut}
                accessibilityRole="button"
                accessibilityLabel="开发工具"
                accessibilityState={{ expanded }}
                style={styles.row}
            >
                <Animated.View
                    pointerEvents="none"
                    style={[
                        StyleSheet.absoluteFill,
                        { backgroundColor: colors.ripple },
                        overlayStyle,
                    ]}
                />
                <Icon
                    name="code"
                    size="md"
                    color="textDisabled"
                    strokeWidth={iconStroke.monoline}
                />
                <Text size="sm" color="textDisabled" style={styles.rowLabel}>
                    开发工具
                </Text>
                <Icon
                    name={expanded ? 'chevron-down' : 'chevron-right'}
                    size="sm"
                    color="textDisabled"
                    strokeWidth={iconStroke.monoline}
                />
            </Pressable>
            {expanded
                ? DEV_ROUTES.map(item => (
                      <Pressable
                          key={item.route}
                          onPress={() => go(item.route)}
                          accessibilityRole="button"
                          accessibilityLabel={item.label}
                          style={({ pressed }) => [
                              styles.devSubRow,
                              pressed
                                  ? { backgroundColor: colors.ripple }
                                  : null,
                          ]}
                      >
                          <Text size="sm" color="textDisabled">
                              {item.label}
                          </Text>
                      </Pressable>
                  ))
                : null}
        </View>
    );
}

const styles = StyleSheet.create({
    /** 卡面：8 的外让 + 12 的行内距，让卡里的图标落在与品牌同一竖线上 */
    card: {
        marginHorizontal: space.sm,
        paddingVertical: space.xs,
        borderRadius: radius['2xl'],
        ...elevation.sm,
    },
    group: {
        paddingHorizontal: GUTTER,
        paddingTop: space.xl,
        paddingBottom: space.xs,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        paddingHorizontal: space.md,
        minHeight: layout.controlHeight.lg + space.xs,
        borderRadius: radius.lg,
        // 按压覆盖层用 absoluteFill，需要本行作为定位参照；圆角靠这里裁
        overflow: 'hidden',
    },
    rowLabel: {
        flex: 1,
    },
    devSubRow: {
        justifyContent: 'center',
        // 与折叠头的标签左对齐：行内距 + 图标宽 + 图标与标签的间距
        paddingLeft: space.md + iconSize.sm + space.md,
        paddingRight: space.md,
        minHeight: layout.hitTarget,
    },
    /** 四宫格：两列等宽，一格 84 高，图标与名字都居中；只有面色，没有描边 */
    tile: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: space.sm,
        height: 84,
        borderRadius: radius['2xl'],
    },
    /** 正在播放卡：整个抽屉最重的一块面，比其他面多一层阴影 */
    hero: {
        marginHorizontal: space.sm,
        marginTop: space.sm,
        padding: space.md + 2,
        gap: space.md + 2,
        borderRadius: radius['2xl'],
        ...elevation.sm,
    },
    heroTop: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
    },
    nextRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.xs + 2,
    },
    nextText: {
        flex: 1,
    },
    heroText: {
        flex: 1,
        minWidth: 0,
        gap: 1,
    },
    play: {
        width: PLAY_SIZE,
        height: PLAY_SIZE,
        borderRadius: radius.full,
        alignItems: 'center',
        justifyContent: 'center',
    },
});
