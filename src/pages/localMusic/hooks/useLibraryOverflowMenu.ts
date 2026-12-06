import { useNavigation } from '@react-navigation/native';
import { useSetAtom } from 'jotai';
import { useCallback } from 'react';

import {
    localMusic,
    useLocalMusicList,
    useLocalSort,
    useScanStatus,
} from '@/core/localMusic';
import { useT } from '@/i18n';
import { showActionSheetPanel } from '@/widgets/overlays/ActionSheetPanel';
import { showConfirmDialog } from '@/widgets/overlays/ConfirmDialog';

import { rescanRequestedAtom } from '../store';

import type { LocalSortBy } from '@/core/localMusic';

/** 排序字段展示顺序（与 core 解耦） */
const SORT_BYS: readonly LocalSortBy[] = [
    'title',
    'artist',
    'addedAt',
    'duration',
];

/**
 * 有库列表态的 AppBar 更多菜单：排序 / 多选 / 重新扫描 / 清空本地音乐库（危险、二次确认）
 *
 * 排序与多选原挂在「全部歌曲」小标题右侧，按设计稿收进 ⋮：小标题右侧留白，
 * 这些低频动作与重扫、清空同属「整库级操作」，集中在同一个菜单里更站得住。
 * 仅有库且非扫描中才返回菜单动作；其余态返回 undefined，AppBar 据此不渲染 ⋮
 */
export function useLibraryOverflowMenu(): { onPress: () => void } | undefined {
    const t = useT();
    const navigation = useNavigation();
    const musicList = useLocalMusicList();
    const sort = useLocalSort();
    const status = useScanStatus();
    const setRescanRequested = useSetAtom(rescanRequestedAtom);
    const hasLibrary = musicList.length > 0;
    const scanning = status === 'enumerating' || status === 'scanning';
    const count = musicList.length;

    const confirmClear = useCallback(() => {
        showConfirmDialog({
            title: t('localMusic.menu.clearConfirm.title'),
            message: t('localMusic.menu.clearConfirm.message', { count }),
            confirmText: t('localMusic.menu.clearLibrary'),
            danger: true,
        })
            .then(ok => {
                if (ok) {
                    localMusic.clearLibrary();
                }
            })
            .catch(() => {});
    }, [t, count]);

    // 排序面板叠在 ⋮ 之上：Panel 栈支持 A→B，旧面板退场时新面板同时进场
    const openSort = useCallback(() => {
        showActionSheetPanel({
            title: t('media.sort'),
            items: SORT_BYS.flatMap(by =>
                [false, true].map(desc => ({
                    label: t(
                        `media.sortOption.${
                            desc ? (`${by}Desc` as const) : by
                        }`,
                    ),
                    selected: sort.by === by && sort.desc === desc,
                    onPress: () => localMusic.setSort({ by, desc }),
                })),
            ),
        });
    }, [sort, t]);

    // 多选批量管理：走统一多选页，来源为本地库全量（快照读 + 即时写，见 pages/musicSelection）
    const openMultiSelect = useCallback(() => {
        if (musicList.length === 0) {
            return;
        }
        navigation.navigate('MusicSelection', { kind: 'localLibrary' });
    }, [musicList.length, navigation]);

    const openMenu = useCallback(() => {
        showActionSheetPanel({
            items: [
                {
                    icon: 'arrow-up-down',
                    label: t('media.sort'),
                    onPress: openSort,
                },
                {
                    icon: 'list-checks',
                    label: t('common.selectAll'),
                    onPress: openMultiSelect,
                },
                {
                    icon: 'refresh-cw',
                    label: t('localMusic.scan.rescan'),
                    separatorBefore: true,
                    // 置重扫请求 → 扫描控制台重扫态（不立即扫描，用户在控制台确认范围后再开始）
                    onPress: () => setRescanRequested(true),
                },
                {
                    icon: 'trash-2',
                    label: t('localMusic.menu.clearLibrary'),
                    danger: true,
                    separatorBefore: true,
                    onPress: confirmClear,
                },
            ],
        });
    }, [t, confirmClear, openMultiSelect, openSort, setRescanRequested]);

    if (!hasLibrary || scanning) {
        return undefined;
    }
    return { onPress: openMenu };
}
