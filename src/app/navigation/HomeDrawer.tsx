import {
    createDrawerNavigator,
    type DrawerContentComponentProps,
} from '@react-navigation/drawer';
import { useWindowDimensions } from 'react-native';

import { radius, useColors } from '@/design';
import { useT } from '@/i18n';
import { colord } from '@/utils/color';

import { DrawerContent } from './DrawerContent';
import { MainTabs } from './MainTabs';

/** 抽屉参数表：单屏 = 整个 tab 壳（底部 tab 栏在它内部） */
type HomeDrawerParamList = {
    MainTabs: undefined;
};

/** 抽屉宽度封顶（dp）：再宽就不像「侧边」而像半个页面 */
const DRAWER_MAX_WIDTH = 300;
/** 窄屏按屏宽比例收，留出右侧可见的背景让「盖在首页之上」这件事看得出来 */
const DRAWER_WIDTH_RATIO = 0.84;

const Drawer = createDrawerNavigator<HomeDrawerParamList>();

/**
 * 抽屉面板按元素渲染：drawerContent 是渲染函数，直接传组件会被当普通函数调用，
 * 其 hooks 记在抽屉导航器名下而非自己的组件实例上
 */
function renderDrawerContent(props: DrawerContentComponentProps) {
    return <DrawerContent {...props} />;
}

/**
 * Home 路由 = 左侧抽屉（front 覆盖 + scrim）包住**整个 tab 壳**
 *
 * 抽屉必须在 tab 导航器**外面**：反过来（抽屉住在 Home 这个 tab 里）时，
 * 面板与遮罩都被裁在场景盒子里，而 tab 栏是 tab 导航器的兄弟节点、画在场景之后，
 * 于是抽屉只能压到 tab 栏上沿为止，底部那枚玻璃胶囊照旧露在外面。
 * 包到外面之后面板与遮罩铺满整窗，收起时首页照常。
 */
export function HomeDrawer() {
    const t = useT();
    const colors = useColors();
    const { width } = useWindowDimensions();
    return (
        <Drawer.Navigator
            screenOptions={{
                headerShown: false,
                drawerType: 'front',
                overlayAccessibilityLabel: t('home.a11y.closeDrawer'),
                drawerStyle: {
                    width: Math.min(
                        DRAWER_MAX_WIDTH,
                        width * DRAWER_WIDTH_RATIO,
                    ),
                    // 外壳透明：面板自己的磨砂玻璃（DrawerContent 里的 BlurView + 半透明面色）
                    // 才是可见的那一层。铺实色会把首页挡死，拉开抽屉就成了旁边贴着一块瓷片；
                    // 右侧圆角仍在这里定，供库做裁剪
                    backgroundColor: 'transparent',
                    borderTopRightRadius: radius['2xl'],
                    borderBottomRightRadius: radius['2xl'],
                    // 不画发丝右边框：边缘交给模糊与光影过渡，硬线会把面板和首页切成两半
                },
                // 库默认固定 rgba(0,0,0,.5)；玻璃面板本身已经压暗，遮罩再重就成了两块黑
                overlayColor: colord(colors.mask)
                    .alpha(colord(colors.background).isDark() ? 0.55 : 0.3)
                    .toRgbString(),
            }}
            drawerContent={renderDrawerContent}
        >
            <Drawer.Screen name="MainTabs" component={MainTabs} />
        </Drawer.Navigator>
    );
}
