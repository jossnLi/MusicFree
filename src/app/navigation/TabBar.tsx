/**
 * 底部 tab 栏（iOS 26 液态玻璃）：一枚浮起的玻璃胶囊，五项等分，选中只提品牌色。
 *
 * 与播放条同一套材质：背景模糊 + 极薄的半透明白 + 顶部镜面高光 + 1px 发丝边 + 外投影。
 * 胶囊左右各让出一档、底部让出安全区，因此不再是一条贴边的实心横条，
 * 页面背景会从胶囊四周透出来，两枚胶囊之间也留一道缝。
 *
 * 它是**压在页面之上的浮层**（MainTabs 里 tabBarStyle 取 absolute），不占场景高度：
 * 页面自己的背景 / 壁纸因此能一路铺到屏幕底，列表滚到末尾会从胶囊下方穿过、被模糊吃掉——
 * 这条栏属于页面，而不是页面外面另起一条底栏
 */
import { CommonActions } from '@react-navigation/native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
    TAB_CAPSULE_BOTTOM_MIN,
    TAB_CAPSULE_HEIGHT,
    tabBarHeightFor,
} from '@/components/layout/tabBarLayout';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import {
    iconStroke,
    layout,
    radius,
    space,
    useColors,
    useHasBackgroundLayer,
} from '@/design';
import { useT } from '@/i18n';
import { colord } from '@/utils/color';

import type { IconName } from '@/components/ui/icons.generated';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';

/** 图标 22：比页面内的 20 重一点，才托得住底部这档小尺寸字 */
const TAB_ICON_SIZE = 22;
/** 胶囊左右让出的宽度 */
const CAPSULE_INSET = 12;

/** 路由名 → 图标。没登记的（未来新增 tab）不画图标，只留文字 */
const TAB_ICONS: Record<string, IconName> = {
    Home: 'disc-3',
    LocalMusic: 'folder',
    DownloadManager: 'download',
    TopList: 'trophy',
    RecommendPlaylists: 'compass',
};

export function TabBar({ state, descriptors, navigation }: BottomTabBarProps) {
    const t = useT();
    const colors = useColors();
    const insets = useSafeAreaInsets();
    const dark = colord(colors.background).isDark();
    // 只有页面底下真有壁纸时玻璃才有东西可「透」；没有壁纸时模糊只会把页面底色再压暗一档，
    // 还会留下刚滚过去的封面残影——那种场合直接落成白色实心胶囊
    const glass = useHasBackgroundLayer();
    // 标签文案跟着页面标题走：切到哪页，底部写的就是那页的名字，不再另立一套短词
    const labelFor = (name: string): string | undefined => {
        switch (name) {
            case 'Home':
                return t('home.library');
            case 'LocalMusic':
                return t('localMusic.title');
            case 'DownloadManager':
                return t('downloadManager.title');
            case 'TopList':
                return t('topList.title');
            case 'RecommendPlaylists':
                return t('recommendPlaylists.title');
            default:
                return name;
        }
    };

    return (
        <View
            // 整条栏是压在页面上的浮层：胶囊以外的透明区域必须放行触摸，
            // 否则屏幕最下面这一横条里的页面内容点不到
            pointerEvents="box-none"
            style={[
                styles.band,
                {
                    height: tabBarHeightFor(insets.bottom),
                    paddingBottom: Math.max(
                        insets.bottom,
                        TAB_CAPSULE_BOTTOM_MIN,
                    ),
                },
            ]}
        >
            <View
                style={[
                    styles.capsule,
                    dark ? styles.capsuleDark : styles.capsuleLight,
                    glass
                        ? null
                        : {
                              backgroundColor: colors.surface,
                              borderColor: colors.border,
                          },
                ]}
            >
                {glass ? (
                    <>
                        <BlurView
                            intensity={dark ? 60 : 80}
                            tint={dark ? 'dark' : 'light'}
                            experimentalBlurMethod="dimezisBlurView"
                            pointerEvents="none"
                            style={StyleSheet.absoluteFill}
                        />
                        {/* 玻璃底：很薄的一层白，形状主要靠边缘高光与投影立住 */}
                        <LinearGradient
                            pointerEvents="none"
                            colors={
                                dark
                                    ? [
                                          'rgba(70,70,76,0.62)',
                                          'rgba(28,28,32,0.50)',
                                          'rgba(46,46,52,0.58)',
                                      ]
                                    : [
                                          'rgba(255,255,255,0.62)',
                                          'rgba(255,255,255,0.46)',
                                          'rgba(255,255,255,0.56)',
                                      ]
                            }
                            start={{ x: 0.1, y: 0 }}
                            end={{ x: 0.9, y: 1 }}
                            style={StyleSheet.absoluteFill}
                        />
                        {/* 顶部镜面弧：一条很亮的发丝高光，玻璃才「挺」起来 */}
                        <LinearGradient
                            pointerEvents="none"
                            colors={
                                dark
                                    ? [
                                          'rgba(255,255,255,0.22)',
                                          'rgba(255,255,255,0)',
                                      ]
                                    : [
                                          'rgba(255,255,255,0.66)',
                                          'rgba(255,255,255,0)',
                                      ]
                            }
                            style={styles.sheen}
                        />
                    </>
                ) : null}{' '}
                <View style={styles.row}>
                    {state.routes.map((route, index) => {
                        const focused = state.index === index;
                        const label = labelFor(route.name) ?? route.name;
                        const testID =
                            descriptors[route.key]?.options.tabBarButtonTestID;
                        const onPress = () => {
                            const event = navigation.emit({
                                type: 'tabPress',
                                target: route.key,
                                canPreventDefault: true,
                            });
                            // 已在本页不重复 navigate：避免列表被滚回顶部
                            if (!focused && !event.defaultPrevented) {
                                navigation.dispatch({
                                    ...CommonActions.navigate(route.name),
                                    target: state.key,
                                });
                            }
                        };
                        return (
                            <Pressable
                                key={route.key}
                                accessibilityRole="tab"
                                accessibilityState={{ selected: focused }}
                                accessibilityLabel={label}
                                testID={testID}
                                onPress={onPress}
                                style={styles.cell}
                            >
                                <Item
                                    name={route.name}
                                    focused={focused}
                                    label={label}
                                />
                            </Pressable>
                        );
                    })}
                </View>
            </View>
        </View>
    );
}

/** 单项：图标在上、文字在下；选中换品牌色与中等字重，几何完全不动 */
function Item({
    name,
    focused,
    label,
}: {
    name: string;
    focused: boolean;
    label: string;
}) {
    const icon = TAB_ICONS[name];
    const color = focused ? 'primary' : 'textSecondary';
    return (
        <>
            {icon ? (
                <Icon
                    name={icon}
                    size={TAB_ICON_SIZE}
                    color={color}
                    strokeWidth={iconStroke.monoline}
                />
            ) : null}
            <Text
                size="xs"
                weight={focused ? 'medium' : 'regular'}
                color={color}
                numberOfLines={1}
            >
                {label}
            </Text>
        </>
    );
}

const styles = StyleSheet.create({
    /** 外壳：只负责吃掉高度与安全区，本身完全透明，让页面背景透到胶囊四周 */
    band: {
        paddingHorizontal: CAPSULE_INSET,
        justifyContent: 'flex-end',
    },
    capsule: {
        height: TAB_CAPSULE_HEIGHT,
        borderRadius: radius.full,
        borderWidth: StyleSheet.hairlineWidth * 2,
        overflow: 'hidden',
    },
    capsuleLight: {
        borderColor: 'rgba(255,255,255,0.86)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.16,
        shadowRadius: 22,
        elevation: 10,
    },
    capsuleDark: {
        borderColor: 'rgba(255,255,255,0.18)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.5,
        shadowRadius: 22,
        elevation: 10,
    },
    sheen: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 26,
    },
    row: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'stretch',
        paddingHorizontal: space.xs,
    },
    cell: {
        flex: 1,
        height: TAB_CAPSULE_HEIGHT,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
        minWidth: layout.hitTarget,
    },
});
