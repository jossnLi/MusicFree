import { useNavigation } from '@react-navigation/native';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { Chip } from '@/components/ui/Chip';
import { IconButton, iconButtonEdgeInset } from '@/components/ui/IconButton';
import { layout, space } from '@/design';
import { useT } from '@/i18n';
import { showActionSheetPanel } from '@/widgets/overlays/ActionSheetPanel';
import { promptImportMediaFromPlugins } from '@/widgets/overlays/importMedia';

export type PlaylistTab = 'local' | 'starred';

/** 分段项顺序即视觉顺序 */
const SEGMENTS = ['local', 'starred'] as const;

/**
 * 歌单区工具条：两枚胶囊（我的 / 收藏）+ 溢出菜单
 *
 * 原来是「灰凹槽铺满整列 + 白色滑块」的分段控件：一条 40 高的灰条横贯到 ⋮，
 * 压在「继续收听」下面像第二道栏，切 tab 还要滑一块白板。现在换成和搜索页、
 * 源切换同一套胶囊语言——选中一枚实心墨黑，未选一枚白底发丝边，标签后跟条目数。
 * 控件宽度跟着文字走，右侧留白给 ⋮，页面少一条贯穿的横条，视觉重心回到封面网格。
 */
export function PlaylistTabs({
    tab,
    onTab,
    counts,
}: {
    tab: PlaylistTab;
    onTab: (tab: PlaylistTab) => void;
    /** 各栏条目数：有值且 > 0 时跟在标签后面，0 与缺省都不占位 */
    counts?: Partial<Record<PlaylistTab, number>>;
}) {
    const t = useT();
    const navigation = useNavigation();

    // 溢出菜单：批量管理（进歌单管理页，带当前 tab）+ 导入
    const openOverflowMenu = useCallback(() => {
        showActionSheetPanel({
            items: [
                {
                    icon: 'list-checks',
                    label: t('home.playlists.batchManage'),
                    onPress: () =>
                        navigation.navigate('PlaylistEditor', { tab }),
                },
                {
                    icon: 'import',
                    label: t('importMedia.music'),
                    separatorBefore: true,
                    onPress: () => promptImportMediaFromPlugins('music'),
                },
                {
                    icon: 'import',
                    label: t('importMedia.playlist'),
                    onPress: () => promptImportMediaFromPlugins('playlist'),
                },
            ],
        });
    }, [t, tab, navigation]);

    return (
        <View style={styles.head}>
            <View style={styles.chips} accessibilityRole="tablist">
                {SEGMENTS.map(key => {
                    const name =
                        key === 'local'
                            ? t('home.playlists.local')
                            : t('home.playlists.starred');
                    const count = counts?.[key];
                    return (
                        <Chip
                            key={key}
                            label={name}
                            trailing={count ? String(count) : undefined}
                            selected={key === tab}
                            accessibilityRole="tab"
                            onPress={() => {
                                // 点当前项不重复触发 onChange，避免调用方误重查 / 重置
                                if (key !== tab) {
                                    onTab(key);
                                }
                            }}
                        />
                    );
                })}
            </View>
            <View style={styles.actions}>
                <IconButton
                    icon="ellipsis-vertical"
                    accessibilityLabel={t('common.more')}
                    onPress={openOverflowMenu}
                />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    head: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: space.md,
        paddingLeft: layout.screenGutter,
        paddingRight: iconButtonEdgeInset(layout.screenGutter),
    },
    chips: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
    },
    actions: {
        flexDirection: 'row',
        alignItems: 'center',
    },
});
