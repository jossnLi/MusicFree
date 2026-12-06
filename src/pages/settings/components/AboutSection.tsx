import { CommonActions, useNavigation } from '@react-navigation/native';
import { useState } from 'react';
import { Platform } from 'react-native';

import { Section } from '@/components/ui/Section';
import { useT } from '@/i18n';
import { appVersion } from '@/infra/device';
import systemGates from '@/infra/systemGates';

import { ActionRow } from './SettingRows';

/** dev 屏标签不进 i18n：仅 __DEV__ 可见，翻译它没有受众 */
const DEV_ROUTES = [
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
] as const;

/**
 * 关于分区：版本与关于页入口、Android 退出，__DEV__ 下再挂一折叠的诊断屏清单
 * 开发工具默认收起——它不是正式功能，不该占用正文的扫读带宽
 */
export function AboutSection() {
    const t = useT();
    const navigation = useNavigation();
    const [expanded, setExpanded] = useState(false);
    return (
        <Section title={t('settings.about.section')}>
            <ActionRow
                label={t('common.about')}
                value={appVersion}
                onPress={() => navigation.navigate('About')}
            />
            {/* iOS 的 exitApp 是 no-op，给个点了没反应的入口比不给更伤 */}
            {Platform.OS === 'android' ? (
                <ActionRow
                    label={t('settings.about.exitApp')}
                    onPress={() => systemGates.exitApp()}
                />
            ) : null}
            {__DEV__ ? (
                <ActionRow
                    label="开发工具"
                    value={expanded ? '收起' : '展开'}
                    onPress={() => setExpanded(value => !value)}
                />
            ) : null}
            {__DEV__ && expanded
                ? DEV_ROUTES.map(item => (
                      <ActionRow
                          key={item.route}
                          label={item.label}
                          // 诊断屏是整批路由名，用 dispatch 收下字符串，免得逐个 navigate 重载
                          onPress={() =>
                              navigation.dispatch(
                                  CommonActions.navigate(item.route),
                              )
                          }
                      />
                  ))
                : null}
        </Section>
    );
}
