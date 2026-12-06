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
import { StyleSheet, View } from 'react-native';

import DownloadManagerScreen from '@/pages/downloadManager';
import HomeScreen from '@/pages/home';
import LocalMusicScreen from '@/pages/localMusic';
import RecommendPlaylistsScreen from '@/pages/recommendPlaylists';
import TopListScreen from '@/pages/topList';

import { TabBar } from './TabBar';

import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';

const Tab = createBottomTabNavigator();

/**
 * tabBar 用渲染函数接自己的实现：默认条在深色下是实心块，与玻璃播放条打架
 *
 * 外壳自己绝对定位：`options.tabBarStyle` 只有默认那套 BottomTabBar 会消费，
 * 交给渲染函数的自定义条拿不到——不在这里钉住，它就在 flex 列里占掉场景的高度，
 * 页面底部（迷你播放条）再按 tabBarHeightFor 让位就让了两次
 */
const renderTabBar = (props: BottomTabBarProps) => (
    <View style={styles.tabBarLayer} pointerEvents="box-none">
        <TabBar {...props} />
    </View>
);

export function MainTabs() {
    return (
        <Tab.Navigator
            tabBar={renderTabBar}
            screenOptions={{
                headerShown: false,
                // 与根栈一致：被压在下面的 tab 不再跟着播放进度重渲，切回来一次补齐
                freezeOnBlur: true,
                sceneStyle: { backgroundColor: 'transparent' },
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

const styles = StyleSheet.create({
    /** 栏的外壳：贴在窗口底边、不参与布局，页面因此能铺到屏幕底 */
    tabBarLayer: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
    },
});
