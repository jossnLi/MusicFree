import { useNavigation } from '@react-navigation/native';
import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from 'react';
import {
    Pressable,
    ScrollView,
    StyleSheet,
    useWindowDimensions,
    View,
    type LayoutChangeEvent,
    type ScrollViewInstance,
} from 'react-native';
import {
    TabView,
    type NavigationState,
    type SceneRendererProps,
} from 'react-native-tab-view';

import { ContentUnavailable } from '@/components/ui/ContentUnavailable';
import { Text } from '@/components/ui/Text';
import { usePluginsWithMethods } from '@/core/plugin';
import { layout, radius, space, useColors } from '@/design';
import { useGutterExtra } from '@/hooks/useContentColumn';
import { useT } from '@/i18n';

import type { Plugin, PluginMethodName } from '@/core/plugin';

/** pager 路由：一条 = 一个具备所需方法的启用源；title 用 platform 展示名 */
type SourceRoute = { key: string; title: string };

/** tab 相对 ScrollView content 的位置与宽度（= 标签宽，用于下划线紧贴 + 居中滚入） */
interface TabRect {
    x: number;
    width: number;
}

/**
 * 源下划线 tab（自绘 renderTabBar）：tab 命中容器 minWidth 44dp、标签居中；下划线贴 tab 宽（长名=标签宽、短名=44）
 * 下划线用 tab-view 的 position（原生驱动，只动画 transform：translateX 定位 + scaleX 表宽）插值到实测 tab rect、跟手；选中项自动居中滚入
 * 长源名 maxWidth 截断省略；仅 >1 源时渲染（单源无需切换，PluginSourcePager 不挂它）
 */
function SourceTabBar({
    navigationState,
    jumpTo,
    variant,
}: SceneRendererProps & {
    navigationState: NavigationState<SourceRoute>;
    variant: 'pill' | 'text';
}) {
    const colors = useColors();
    const { width: windowWidth } = useWindowDimensions();
    // 平板：首尾胶囊与页面内容线（32）对齐；手机 undefined、沿用 16
    const gutterExtra = useGutterExtra();
    const scrollRef = useRef<ScrollViewInstance>(null);
    const viewportWidth = useRef(0);
    const [rects, setRects] = useState<Record<string, TabRect>>({});
    const { routes, index } = navigationState;

    const measure = useCallback((key: string, e: LayoutChangeEvent) => {
        const { x, width } = e.nativeEvent.layout;
        setRects(prev => {
            const cur = prev[key];
            if (cur && cur.x === x && cur.width === width) {
                return prev;
            }
            return { ...prev, [key]: { x, width } };
        });
    }, []);

    // 选中项居中滚入视野（viewport / 布局异步到达时重试）
    const scrollActiveIntoView = useCallback(() => {
        const activeKey = routes[index]?.key;
        const r = activeKey ? rects[activeKey] : undefined;
        const vw = viewportWidth.current;
        if (r && vw > 0) {
            scrollRef.current?.scrollTo({
                x: Math.max(0, r.x + r.width / 2 - vw / 2),
                animated: true,
            });
        }
    }, [rects, routes, index]);
    useEffect(() => {
        scrollActiveIntoView();
    }, [scrollActiveIntoView]);

    // 文字档：源名横排，选中加粗 + 主色下划线，不占胶囊的视觉重量
    // 用于源只是「内容出处」、页面里另有一排筛选胶囊的页（推荐歌单）
    if (variant === 'text') {
        return (
            <ScrollView
                ref={scrollRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.bar}
                contentContainerStyle={[
                    styles.textBarContent,
                    gutterExtra ?? null,
                ]}
                onLayout={e => {
                    viewportWidth.current = e.nativeEvent.layout.width;
                    scrollActiveIntoView();
                }}
                accessibilityRole="tablist"
            >
                {routes.map((route, i) => {
                    const selected = i === index;
                    return (
                        <Pressable
                            key={route.key}
                            onPress={() => jumpTo(route.key)}
                            onLayout={e => measure(route.key, e)}
                            accessibilityRole="tab"
                            accessibilityState={{ selected }}
                            style={styles.textTab}
                        >
                            <Text
                                size="md"
                                weight={selected ? 'medium' : 'regular'}
                                color={selected ? 'text' : 'textSecondary'}
                                numberOfLines={1}
                                style={{ maxWidth: windowWidth * 0.6 }}
                            >
                                {route.title}
                            </Text>
                            {selected ? (
                                <View
                                    style={[
                                        styles.underline,
                                        { backgroundColor: colors.primary },
                                    ]}
                                />
                            ) : null}
                        </Pressable>
                    );
                })}
            </ScrollView>
        );
    }

    /*
     * 源切换改用胶囊：与页面里的分类 / 筛选同一套控件语言，
     * 不再用下划线——下划线是「顶栏 tab」的说法，而这一排是页内的一级筛选。
     * 「全部分类」那类入口不在这里，源本来就是有限几个，全部铺开即可。
     */
    return (
        <ScrollView
            ref={scrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.bar}
            contentContainerStyle={
                gutterExtra
                    ? [styles.barContent, gutterExtra]
                    : styles.barContent
            }
            onLayout={e => {
                viewportWidth.current = e.nativeEvent.layout.width;
                scrollActiveIntoView();
            }}
            accessibilityRole="tablist"
        >
            {routes.map((route, i) => {
                const selected = i === index;
                return (
                    <Pressable
                        key={route.key}
                        onPress={() => jumpTo(route.key)}
                        onLayout={e => measure(route.key, e)}
                        accessibilityRole="tab"
                        accessibilityState={{ selected }}
                        style={[
                            styles.pill,
                            selected ? styles.pillSelected : styles.pillIdle,
                            selected
                                ? { backgroundColor: colors.text }
                                : {
                                      backgroundColor: colors.surface,
                                      borderColor: colors.border,
                                  },
                        ]}
                    >
                        <Text
                            size="md"
                            weight={selected ? 'medium' : 'regular'}
                            numberOfLines={1}
                            color={selected ? 'background' : 'text'}
                            style={{ maxWidth: windowWidth * 0.6 }}
                        >
                            {route.title}
                        </Text>
                    </Pressable>
                );
            })}
        </ScrollView>
    );
}
interface PluginSourcePagerProps {
    /** 源资格：具备这些方法（全部）的启用插件才作为源（如榜单 [getTopLists, getTopListDetail]） */
    methods: readonly PluginMethodName[];
    /** 方法集之外的源资格（可选；须为稳定引用） */
    filter?: (plugin: Plugin) => boolean;
    /**
     * 渲染单个源的内容（该源自持数据 / 状态；每源一个 scene 实例，切回恢复）
     * `active` 表示该源是否是当前可见页：外层的「页级摘要」只应由可见源回填
     */
    renderSource: (plugin: Plugin, active: boolean) => ReactNode;
    /**
     * 源栏形态：`pill`（缺省，胶囊）或 `text`（源名文字 + 下划线）
     * 页面本身已有一排筛选胶囊时用 `text`，避免两排同形胶囊抢层级
     */
    variant?: 'pill' | 'text';
}

/**
 * 插件源横滑切换骨架（widget）：按方法集筛启用源 → 顶部下划线源 TabBar（可滚动 + 跟手）+ 内容 pager 横滑切源
 * 无可用源 → ContentUnavailable 引导管理插件；当前源失效自动回落首个可用
 * 榜单 / 推荐页共用；源内容（分组网格 / tag + 网格）由调用方经 renderSource 注入
 */
export function PluginSourcePager({
    methods,
    filter,
    renderSource,
    variant = 'pill',
}: PluginSourcePagerProps) {
    const t = useT();
    const navigation = useNavigation();
    const { width } = useWindowDimensions();

    const withMethods = usePluginsWithMethods(methods);
    const sources = useMemo(
        () => (filter ? withMethods.filter(filter) : withMethods),
        [withMethods, filter],
    );
    // 记当前源 platform（稳定身份；下标随源增删失配）
    const [activePlatform, setActivePlatform] = useState<string>();

    const routes = useMemo<SourceRoute[]>(
        () => sources.map(p => ({ key: p.platform, title: p.platform })),
        [sources],
    );
    const sourceByPlatform = useMemo(
        () => new Map(sources.map(p => [p.platform, p])),
        [sources],
    );

    // 当前源不在可用列表（增删 / 启停 / 更新）→ 回落首个可用
    useEffect(() => {
        const fallback = routes[0]?.key;
        if (fallback && !routes.some(r => r.key === activePlatform)) {
            setActivePlatform(fallback);
        }
    }, [routes, activePlatform]);

    const index = Math.max(
        0,
        routes.findIndex(r => r.key === activePlatform),
    );

    const handleIndexChange = useCallback(
        (next: number) => {
            const key = routes[next]?.key;
            if (key !== undefined) {
                setActivePlatform(key);
            }
        },
        [routes],
    );

    const renderScene = useCallback(
        ({ route }: SceneRendererProps & { route: SourceRoute }) => {
            const plugin = sourceByPlatform.get(route.key);
            const active = route.key === routes[index]?.key;
            return plugin ? renderSource(plugin, active) : null;
        },
        [sourceByPlatform, renderSource, routes, index],
    );

    const renderTabBar = useCallback(
        (
            props: SceneRendererProps & {
                navigationState: NavigationState<SourceRoute>;
            },
        ) => {
            const { routes: r } = props.navigationState;
            // 单源无需切换 → 不渲染 tab bar，直接显示该源内容（文字档仍显示源名，交代内容出处）
            // key 绑源集合签名：增删 / 重排源时重挂，避免上一代 tab 测量残留错位
            return r.length > 1 || variant === 'text' ? (
                <SourceTabBar
                    key={r.map(x => x.key).join('|')}
                    {...props}
                    variant={variant}
                />
            ) : null;
        },
        [variant],
    );

    if (routes.length === 0) {
        return (
            <ContentUnavailable
                icon="list-music"
                title={t('pluginSourcePager.noSource')}
                description={t('pluginSourcePager.noSourceHint')}
                action={{
                    label: t('common.managePlugins'),
                    onPress: () => navigation.navigate('PluginManager'),
                }}
                style={styles.fill}
            />
        );
    }

    return (
        <TabView
            style={styles.fill}
            navigationState={{ index, routes }}
            renderScene={renderScene}
            renderTabBar={renderTabBar}
            onIndexChange={handleIndexChange}
            lazy
            initialLayout={{ width }}
        />
    );
}

const styles = StyleSheet.create({
    fill: { flex: 1 },
    /**
     * 收住 ScrollView 默认的 flexGrow:1 —— 否则这一排胶囊会把手伸到 pager 的高度里，
     * 与场景各分一半，上下各留一大块空白；这里只按胶囊自身高度占位
     */
    bar: {
        flexGrow: 0,
    },
    barContent: {
        alignItems: 'center',
        gap: space.sm,
        paddingHorizontal: space.lg,
        paddingTop: space.md,
        paddingBottom: space.sm,
    },
    /** 文字档：只按文字占位，源名之间留一档呼吸 */
    textBarContent: {
        alignItems: 'center',
        gap: space.xl,
        paddingHorizontal: space.lg,
        paddingTop: space.xs,
    },
    textTab: {
        height: layout.hitTarget,
        justifyContent: 'center',
    },
    /** 选中下划线：贴文字宽度，短一段主色 */
    underline: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 4,
        height: 2,
        borderRadius: 1,
    },
    pill: {
        height: 40,
        paddingHorizontal: space.lg,
        borderRadius: radius.full,
        borderWidth: StyleSheet.hairlineWidth * 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    pillSelected: {
        borderColor: 'transparent',
    },
    pillIdle: {
        borderWidth: StyleSheet.hairlineWidth * 2,
    },
});
