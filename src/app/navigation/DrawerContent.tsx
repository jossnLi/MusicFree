import {
    DrawerContentScrollView,
    useDrawerProgress,
    type DrawerContentComponentProps,
} from '@react-navigation/drawer';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useAtomValue } from 'jotai';
import { useCallback } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, {
    Extrapolation,
    interpolate,
    useAnimatedStyle,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import appIcon from '@/assets/brand/app-icon.png';
import { SubstrateScope } from '@/components/layout/SubstrateScope';
import { IconButton } from '@/components/ui/IconButton';
import { Image } from '@/components/ui/Image';
import { Text } from '@/components/ui/Text';
import {
    borderWidth,
    radius,
    space,
    useColors,
    useHasBackgroundLayer,
} from '@/design';
import { localeAtom, LOCALE_NAMES, t } from '@/i18n';
import { appVersion } from '@/infra/device';
import systemGates from '@/infra/systemGates';
import { colord } from '@/utils/color';
import { showLanguagePicker } from '@/widgets/overlays/languagePicker';

import {
    DevSection,
    DrawerRow,
    GlassCard,
    GroupLabel,
    NowPlayingHero,
    QuickTile,
    SleepTimerDrawerRow,
} from './drawerMenu';

import type { DrawerRoute } from './drawerMenu';
import type { DevStackParamList } from './routes';
import type { NavigationProp } from '@react-navigation/native';

/** 品牌标记边长（dp）：与桌面图标同源，按 launcher 惯用的圆角收边 */
const LOGO_SIZE = 44;
/** 内容线（dp）：品牌与分组标签共用这一条竖线，卡片面在它外侧 8 */
const GUTTER = space.sm + space.md;
/** 顶部环境光高度（dp）：与首页 AmbientGlow 同一做法，只是更短、更淡 */
const GLOW_HEIGHT = 380;
const GLOW_LOCATIONS = [0, 0.42, 1] as const;
const GLOW_ALPHAS_LIGHT = [0.2, 0.06, 0] as const;
const GLOW_ALPHAS_DARK = [0.16, 0.05, 0] as const;
/** 四宫格两列之间的缝（dp） */
const TILE_GAP = space.sm;
/**
 * 面板玻璃：先模糊身后的首页，再压一层半透明的页面色。
 * 面色不压满——留 4 成让模糊后的封面 / 大字透上来，抽屉才像「盖在首页上的一层」而不是
 * 贴在旁边的一块实色板
 */
const BLUR_LIGHT = 55;
const BLUR_DARK = 40;
const WASH_LIGHT = 0.74;
const WASH_DARK = 0.74;
/** 拉开时内容跟着面板一起进场：位移 + 淡入，避免面板先成形、字再「跳」出来 */
const ENTER_OFFSET = 12;
const ENTER_OPACITY = 0.4;

/**
 * Home 抽屉：品牌头 + 正在播放 + 常用四宫格 + 清单 + 贴底
 *
 * 抽屉是首页上方的一层，材质与首页同源：顶部一抹主题色环境光、面是半透明玻璃卡、
 * 图标是 20dp 单线（不坐底井）。信息顺序按「先内容、再工具」排——先回答现在在放什么，
 * 再给高频入口，最后才是设置清单；九个同构行那种排法把常用和冷门拉平，扫读成本一样高
 */
export function DrawerContent(props: DrawerContentComponentProps) {
    const colors = useColors();
    const insets = useSafeAreaInsets();
    const hasBackground = useHasBackgroundLayer();
    // 订阅一次 locale：既驱动 t() 的重取，也给「语言」行取当前语言名
    const locale = useAtomValue(localeAtom);
    // 抽屉挂在根 stack 下（Home 路由），跳其它路由取父导航；先关抽屉再跳，避免停留在新屏之上
    const rootNav =
        props.navigation.getParent<NavigationProp<DevStackParamList>>();
    const { closeDrawer } = props.navigation;
    const go = useCallback(
        (route: DrawerRoute) => {
            closeDrawer();
            rootNav?.navigate(route);
        },
        [closeDrawer, rootNav],
    );
    const dark = colord(colors.background).isDark();
    const glowAlphas = dark ? GLOW_ALPHAS_DARK : GLOW_ALPHAS_LIGHT;
    const glow = glowAlphas.map(alpha =>
        colord(colors.primary).alpha(alpha).toRgbString(),
    ) as unknown as readonly [string, string, string];
    // 玻璃里的那层「颜色」：页面底色，但不压满，让模糊后的首页透上来
    const wash = colord(colors.background)
        .alpha(dark ? WASH_DARK : WASH_LIGHT)
        .toRgbString();
    const progress = useDrawerProgress();
    const enterStyle = useAnimatedStyle(() => ({
        opacity: interpolate(
            progress.value,
            [0, 1],
            [ENTER_OPACITY, 1],
            Extrapolation.CLAMP,
        ),
        transform: [
            {
                translateX: interpolate(
                    progress.value,
                    [0, 1],
                    [-ENTER_OFFSET, 0],
                    Extrapolation.CLAMP,
                ),
            },
        ],
    }));
    return (
        <View style={styles.root}>
            {/* 面板就是一块磨砂玻璃，不是一块实色板：先模糊身后的首页（新建 / 推荐歌单的封面颜色
                会隐约透上来），再压 6 成页面色保住文字对比度。早先这里是「壁纸 + 不透明基底」——
                边缘一条硬直线切过状态栏和播放条，看着像贴了块瓷片 */}
            <BlurView
                intensity={dark ? BLUR_DARK : BLUR_LIGHT}
                tint={dark ? 'dark' : 'light'}
                experimentalBlurMethod="dimezisBlurView"
                pointerEvents="none"
                style={StyleSheet.absoluteFill}
            />
            <View
                pointerEvents="none"
                style={[StyleSheet.absoluteFill, { backgroundColor: wash }]}
            />
            {/* 顶部环境光：首页那一抹主题色要在抽屉里继续，否则拉开抽屉像换了另一个 App */}
            <View pointerEvents="none" style={styles.glow}>
                <LinearGradient
                    colors={glow}
                    locations={GLOW_LOCATIONS}
                    style={styles.fill}
                />
            </View>
            {/* 抽屉不在 Screen 内，得自己声明「坐在壁纸上」，否则文字拿不到兜底阴影 */}
            <SubstrateScope onSubstrate={hasBackground}>
                <DrawerContentScrollView
                    // 横向抵消库注入的 12；纵向留给库算好的 12 + 安全区
                    contentContainerStyle={[
                        styles.content,
                        { paddingStart: insets.left },
                    ]}
                    showsVerticalScrollIndicator={false}
                >
                    <Animated.View style={[styles.body, enterStyle]}>
                        {/* 品牌头：直接摆应用图标（与桌面那颗同一个源），名字 + 版本；右侧一颗齿轮 */}
                        <View style={styles.brand}>
                            <Image
                                source={appIcon}
                                contentFit="cover"
                                transition={0}
                                style={styles.logo}
                            />
                            <View style={styles.brandText}>
                                <Text size="xl" weight="bold" numberOfLines={1}>
                                    MusicFree
                                </Text>
                                <Text size="xs" color="textSecondary">
                                    {t('home.drawer.tagline', {
                                        version: appVersion,
                                    })}
                                </Text>
                            </View>
                            <IconButton
                                icon="settings"
                                tone="text"
                                onPress={() => go('Settings')}
                                accessibilityLabel={t('home.drawer.settings')}
                            />
                        </View>

                        {/* 先回答「现在在放什么」：封面 + 曲名 + 播放键 + 进度 */}
                        <NowPlayingHero onOpen={() => go('MusicDetail')} />

                        {/* 常用四宫格：装什么源、长什么样，都在这一屏里 */}
                        <GroupLabel label={t('home.drawer.groupQuick')} />
                        <View style={styles.tiles}>
                            <View style={styles.tileRow}>
                                <QuickTile
                                    icon="puzzle"
                                    label={t('pluginManager.title')}
                                    onPress={() => go('PluginManager')}
                                />
                                <QuickTile
                                    icon="rss"
                                    label={t('pluginSubscriptions.title')}
                                    onPress={() => go('PluginSubscriptions')}
                                />
                            </View>
                            <View style={styles.tileRow}>
                                <QuickTile
                                    icon="sun-moon"
                                    label={t('home.drawer.theme')}
                                    onPress={() => go('Appearance')}
                                />
                                <QuickTile
                                    icon="folder-open"
                                    label={t('scanSettings.title')}
                                    onPress={() => go('ScanSettings')}
                                />
                            </View>
                        </View>

                        {/* 清单：偶尔才翻一次的设置项 */}
                        <GroupLabel label={t('home.drawer.groupMore')} />
                        <GlassCard>
                            <DrawerRow
                                icon="languages"
                                label={t('home.drawer.language')}
                                value={LOCALE_NAMES[locale]}
                                // 开面板不关抽屉：关抽屉会触发导航 onStateChange → closeBlockingOverlays
                                // 把刚开的面板一并清掉；面板盖在抽屉之上，dismiss 后抽屉仍在
                                onPress={() => showLanguagePicker()}
                            />
                            <SleepTimerDrawerRow />
                            <DrawerRow
                                icon="import"
                                label={t('home.drawer.backupRestore')}
                                onPress={() => go('BackupRestore')}
                            />
                        </GlassCard>

                        {/* 贴底：应用自身与终止动作，与上面的目的地分开成面 */}
                        <View style={styles.bottom}>
                            <GlassCard>
                                <DrawerRow
                                    icon="info"
                                    label={t('common.about')}
                                    value={appVersion}
                                    onPress={() => go('About')}
                                />
                                {__DEV__ ? <DevSection go={go} /> : null}
                                {/* iOS 的 exitApp 是 no-op，给个点了没反应的入口比不给更伤 */}
                                {Platform.OS === 'android' ? (
                                    <DrawerRow
                                        icon="log-out"
                                        label={t('home.drawer.exitApp')}
                                        onPress={() => systemGates.exitApp()}
                                        danger
                                        chevron={false}
                                    />
                                ) : null}
                            </GlassCard>
                        </View>
                    </Animated.View>
                </DrawerContentScrollView>
            </SubstrateScope>
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        overflow: 'hidden',
        // 与 HomeDrawer 的 drawerStyle 同一个圆角：三层面色都是矩形，靠这里裁出右侧圆角
        borderTopRightRadius: radius['2xl'],
        borderBottomRightRadius: radius['2xl'],
    },
    glow: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: GLOW_HEIGHT,
    },
    fill: {
        flex: 1,
    },
    content: {
        flexGrow: 1,
        // 横向抵消库注入的 12；纵向留给库算好的 12 + 安全区，别覆写 paddingTop / Bottom
        paddingEnd: 0,
    },
    /** 内容主体：撑满滚动区，贴底卡靠 marginTop:auto 落在最下面 */
    body: {
        flexGrow: 1,
    },
    brand: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        paddingLeft: GUTTER,
        // 齿轮自带 44 的壳，右边只让 4 就落在 8 的卡面线外侧
        paddingRight: space.xs,
        paddingBottom: space.sm,
    },
    logo: {
        width: LOGO_SIZE,
        height: LOGO_SIZE,
        borderRadius: radius.lg,
        // 图标本身是满幅黑底，深色面板里靠这圈极淡描边分出边界，浅色下看不出来
        borderWidth: borderWidth.hairline,
        borderColor: 'rgba(255,255,255,0.14)',
        overflow: 'hidden',
    },
    brandText: {
        flex: 1,
        minWidth: 0,
        gap: 2,
    },
    /** 四宫格：与卡片同样让出 8，两列之间一条 8 的缝 */
    tiles: {
        paddingHorizontal: space.sm,
        gap: TILE_GAP,
    },
    tileRow: {
        flexDirection: 'row',
        gap: TILE_GAP,
    },
    /** 贴底区：关于 / 开发工具 / 退出，被 marginTop:auto 推到抽屉底部 */
    bottom: {
        marginTop: 'auto',
        paddingTop: space.lg,
    },
});
