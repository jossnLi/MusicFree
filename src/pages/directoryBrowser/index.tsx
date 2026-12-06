import {
    StackActions,
    useFocusEffect,
    useNavigation,
    useRoute,
    type RouteProp,
} from '@react-navigation/native';
import { FlashList } from '@shopify/flash-list';
import { useCallback, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, View } from 'react-native';

import { AppBar } from '@/components/layout/AppBar';
import { Screen } from '@/components/layout/Screen';
import { ContentUnavailable } from '@/components/ui/ContentUnavailable';
import { Icon } from '@/components/ui/Icon';
import { ListItem } from '@/components/ui/ListItem';
import { Loading } from '@/components/ui/Loading';
import { Text } from '@/components/ui/Text';
import { opacity, radius, space, useColors } from '@/design';
import { useT } from '@/i18n';

import { DirectoryBreadcrumb } from './components/DirectoryBreadcrumb';
import { useDirectoryListing } from './hooks/useDirectoryListing';
import { storageRootLabel } from './lib/storageRootLabel';

import type { DirEntry } from '@/infra/fileBrowser';

/**
 * 选中目录的用途：决定回传给谁、写进哪儿
 * 浏览器自己不认识这些业务含义，只负责按 purpose 把路径送回对应的页
 */
export type DirectoryPurpose = 'scanIncluded' | 'scanExcluded' | 'downloadDir';

/** 目录浏览器路由参数 */
export type DirectoryBrowserParams = {
    purpose: DirectoryPurpose;
};

function keyExtractor(item: DirEntry): string {
    return item.path;
}

/**
 * 应用内目录浏览器：从存储根逐层进入，选一个真实目录返回
 * path 栈驱动层级：空栈=常用位置（存储根）；返回键先退上级、到根再退出页面
 * 不请求或持久化 SAF 授权——全文件访问已提供真实路径
 */
export default function DirectoryBrowserScreen() {
    const t = useT();
    const colors = useColors();
    const navigation = useNavigation();
    const route =
        useRoute<
            RouteProp<
                { DirectoryBrowser: DirectoryBrowserParams },
                'DirectoryBrowser'
            >
        >();
    // purpose 决定选中目录回传给谁（扫描范围页 / 设置页）
    const { purpose } = route.params;

    // 目录栈：空 = 常用位置（存储根）视图；栈顶 = 当前目录（存 {name,path} 供面包屑逐段回跳）
    const [pathStack, setPathStack] = useState<readonly DirEntry[]>([]);
    const currentPath = pathStack[pathStack.length - 1]?.path;

    const { data: dirs, isLoading } = useDirectoryListing(currentPath);

    const enterFolder = useCallback((dir: DirEntry) => {
        setPathStack(prev => [...prev, dir]);
    }, []);

    // 面包屑跳转：index<0 回常用位置（根）；否则裁到该层
    const navigateToCrumb = useCallback((index: number) => {
        setPathStack(prev => (index < 0 ? [] : prev.slice(0, index + 1)));
    }, []);

    // 返回：栈内先退上级返回 true 拦截；到根（栈空）返回 false 交默认 goBack 出页
    const handleBack = useCallback((): boolean => {
        if (pathStack.length === 0) {
            return false;
        }
        setPathStack(prev => prev.slice(0, -1));
        return true;
    }, [pathStack.length]);

    // AppBar 返回箭头：退栈或出页
    const onLeadingBack = useCallback(() => {
        if (!handleBack()) {
            navigation.goBack();
        }
    }, [handleBack, navigation]);

    // Android 硬件返回键：聚焦时拦截，逻辑同返回箭头
    useFocusEffect(
        useCallback(() => {
            const sub = BackHandler.addEventListener(
                'hardwareBackPress',
                handleBack,
            );
            return () => sub.remove();
        }, [handleBack]),
    );

    // 选择当前目录：按 purpose 回传给对应的页
    const selectCurrent = useCallback(() => {
        if (currentPath === undefined) {
            return;
        }
        // popTo 回栈中已存在的那一页（RN Nav 7 的 navigate 不会 pop 到已存在、会压新页）；merge 合并回传参数
        navigation.dispatch(
            purpose === 'downloadDir'
                ? StackActions.popTo(
                      'Settings',
                      { pickedDownloadDir: currentPath },
                      { merge: true },
                  )
                : StackActions.popTo(
                      'ScanSettings',
                      {
                          pickedDir: currentPath,
                          pickedTarget:
                              purpose === 'scanIncluded'
                                  ? 'included'
                                  : 'excluded',
                      },
                      { merge: true },
                  ),
        );
    }, [currentPath, purpose, navigation]);

    const renderRow = useCallback(
        ({ item }: { item: DirEntry }) => {
            // 存储根（带卷身份）的名交 i18n / 系统卷名；子目录用其真实名
            const label = item.volume ? storageRootLabel(item, t) : item.name;
            return (
                <ListItem
                    leading={
                        <View
                            style={[
                                styles.folderTile,
                                { backgroundColor: colors.primarySoft },
                            ]}
                        >
                            <Icon
                                name="folder-open"
                                size="md"
                                color="primary"
                            />
                        </View>
                    }
                    title={
                        <Text size="lg" numberOfLines={1}>
                            {label}
                        </Text>
                    }
                    subtitle={
                        currentPath === undefined ? (
                            <Text
                                size="sm"
                                color="textSecondary"
                                numberOfLines={1}
                            >
                                {item.path}
                            </Text>
                        ) : undefined
                    }
                    trailing={
                        <Icon
                            name="chevron-right"
                            size="md"
                            color="textDisabled"
                        />
                    }
                    onPress={() => enterFolder(item)}
                    accessibilityLabel={t(
                        'scanSettings.picker.a11y.enterFolder',
                        { name: label },
                    )}
                />
            );
        },
        [currentPath, enterFolder, t, colors.primarySoft],
    );

    const leading = {
        icon: 'chevron-left' as const,
        label: t('common.back'),
        onPress: onLeadingBack,
    };

    return (
        <Screen edges={['bottom']}>
            <AppBar title={t('scanSettings.picker.title')} leading={leading} />
            <DirectoryBreadcrumb
                stack={pathStack}
                onNavigate={navigateToCrumb}
            />
            {isLoading ? (
                <Loading variant="fullscreen" />
            ) : (
                <FlashList
                    data={dirs}
                    keyExtractor={keyExtractor}
                    renderItem={renderRow}
                    ListEmptyComponent={
                        <ContentUnavailable
                            icon="inbox"
                            title={t('scanSettings.picker.empty')}
                            style={styles.fill}
                        />
                    }
                    contentContainerStyle={[
                        // 深色操作条是浮层：列表末尾自己让出它的高度，最后一行不被压住
                        currentPath !== undefined ? styles.listWithBar : null,
                        dirs != null && dirs.length === 0
                            ? styles.emptyContent
                            : null,
                    ]}
                />
            )}
            {currentPath !== undefined ? (
                // 设计稿 89：深色悬浮胶囊操作条，左侧「当前：目录名」、右侧主行动
                <View style={styles.applyBarWrap} pointerEvents="box-none">
                    <View
                        style={[
                            styles.applyBar,
                            { backgroundColor: colors.text },
                        ]}
                    >
                        <Text
                            size="md"
                            color="background"
                            numberOfLines={1}
                            style={styles.applyPath}
                        >
                            {t('scanSettings.picker.currentFolder', {
                                name:
                                    pathStack[pathStack.length - 1]?.name ?? '',
                            })}
                        </Text>
                        <Pressable
                            onPress={selectCurrent}
                            accessibilityRole="button"
                            accessibilityLabel={t(
                                'scanSettings.picker.selectThisFolder',
                            )}
                            hitSlop={space.sm}
                            style={({ pressed }) => [
                                styles.applyAction,
                                pressed ? styles.pressed : null,
                            ]}
                        >
                            <Text size="md" weight="bold" color="background">
                                {t('scanSettings.picker.selectThisFolder')}
                            </Text>
                        </Pressable>
                    </View>
                </View>
            ) : null}
        </Screen>
    );
}

const styles = StyleSheet.create({
    fill: { flex: 1 },
    emptyContent: { flexGrow: 1 },
    /** 浮层操作条的高度 + 上下呼吸：列表末尾留出来 */
    listWithBar: { paddingBottom: 96 },
    /** 文件夹行前导：40 见方的浅绿圆角块，把「这是一个目录」与列表里的其他行区分开 */
    folderTile: {
        width: 40,
        height: 40,
        borderRadius: radius.md,
        alignItems: 'center',
        justifyContent: 'center',
    },
    /** 深色操作条：悬浮在列表之上，左右各留一档（设计稿 89） */
    applyBarWrap: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: space.lg,
        paddingHorizontal: space.lg,
    },
    applyBar: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        height: 56,
        paddingHorizontal: space.xl,
        borderRadius: radius.full,
    },
    applyPath: { flex: 1 },
    applyAction: {
        minHeight: 44,
        justifyContent: 'center',
    },
    pressed: { opacity: opacity.pressed },
});
