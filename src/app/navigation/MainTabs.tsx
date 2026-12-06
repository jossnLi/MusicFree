/**
 * 主 tab：音乐库（首页）+ 本地音乐 / 下载管理 / 榜单 / 推荐歌单。
 *
 * 这四项原先只是首页中段的一排圆图标；改成底部常驻 tab 后，它们从「入口」变成「平级页面」，
 * 首页不再需要那排图标，四个页面也不再需要返回箭头——底部 tab 就是回去的路。
 * 底部条用自己的 TabBar（磨砂），不用默认那套实心 49dp 条，材质与浮起的播放条一致。
 *
 * tab 栏是**绝对浮层**（position: absolute），不占场景高度：五个页面各自的背景 / 壁纸
 * 因此铺到屏幕底，列表滚到末尾从胶囊下方穿过。页面底部的常驻 chrome（播放条、列表留白）
 * 由各自按 tabBarLayout.tabBarHeightFor 让位，导航器不再替它们扣高度
 */
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { tabBarHeightFor } from '@/components/layout/tabBarLayout';
import DownloadManagerScreen from '@/pages/downloadManager';
import HomeScreen from '@/pages/home';
import LocalMusicScreen from '@/pages/localMusic';
import RecommendPlaylistsScreen from '@/pages/recommendPlaylists';
import TopListScreen from '@/pages/topList';

import { TabBar } from './TabBar';

import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';

const Tab = createBottomTabNavigator();

/** tabBar 用渲染函数接自己的实现：默认条在深色下是实心块，与玻璃播放条打架 */
const renderTabBar = (props: BottomTabBarProps) => <TabBar {...props} />;

export function MainTabs() {
    const insets = useSafeAreaInsets();
    return (
        <Tab.Navigator
            tabBar={renderTabBar}
            screenOptions={{
                headerShown: false,
                // 与根栈一致：被压在下面的 tab 不再跟着播放进度重渲，切回来一次补齐
                freezeOnBlur: true,
                sceneStyle: { backgroundColor: 'transparent' },
                // 高度交给玻璃胶囊自己算（胶囊 + 安全区），默认那条 49dp 会把它压扁。
                // absolute：栏压在页面之上而不是页面之外，页面背景因此能铺到屏幕底
                tabBarStyle: {
                    position: 'absolute',
                    height: tabBarHeightFor(insets.bottom),
                    backgroundColor: 'transparent',
                    borderTopWidth: 0,
                    elevation: 0,
                },
            }}
        >
            <Tab.Screen name="Home" component={HomeScreen} />
            <Tab.Screen name="LocalMusic" component={LocalMusicScreen} />
            <Tab.Screen
                name="DownloadManager"
                component={DownloadManagerScreen}
            />
            <Tab.Screen name="TopList" component={TopListScreen} />
            <Tab.Screen
                name="RecommendPlaylists"
                component={RecommendPlaylistsScreen}
            />
        </Tab.Navigator>
    );
}
