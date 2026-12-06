import { ScrollView, StyleSheet, View } from 'react-native';

import { AppBar } from '@/components/layout/AppBar';
import { PaperPane } from '@/components/layout/PaperPane';
import { Screen } from '@/components/layout/Screen';
import { Text } from '@/components/ui/Text';
import { BUILTIN_THEME_PACKS } from '@/core/theme';
import { layout, space } from '@/design';
import { useBackAction } from '@/hooks/useBackAction';
import { useContentColumn } from '@/hooks/useContentColumn';
import { useT } from '@/i18n';

import { SystemModeSection } from './components/SystemModeSection';
import { ThemePackGrid } from './components/ThemePackGrid';
import { useThemePackActions } from './hooks/useThemePackActions';
import { useThemePreferences } from './hooks/useThemePreferences';

import type { ReactNode } from 'react';

/**
 * 外观：先「跟随系统」这条策略，再整面主题墙——两层都对整套配置生效，点哪张立刻换上
 *
 * 自上而下是一条决策链：要不要跟系统走 → 跟的话日夜各绑哪套 → 不跟就点一张卡。
 * 主题卡两列铺开，缩览就是主题本身（底色 + 一条强调色），选中项套主色环、
 * 名称后跟「使用中」，不靠角标堆信息。
 */
function AppearanceScreen() {
    const t = useT();
    const back = useBackAction();
    const { packs, selection } = useThemePreferences();
    const allPacks = [...BUILTIN_THEME_PACKS, ...packs];
    const actions = useThemePackActions(allPacks, selection);
    // 平板：单列限阅读宽，主题墙在列内按实际宽度算列数（手机 undefined，样式原样）
    const column = useContentColumn('reading');
    return (
        <Screen edges={['bottom']}>
            <AppBar
                title={t('appearance.title')}
                leading={back}
                contentWidth="reading"
            />
            <PaperPane width="reading">
                <ScrollView
                    contentContainerStyle={
                        column ? [styles.content, column] : styles.content
                    }
                >
                    <Group title={t('appearance.mode.section')}>
                        <SystemModeSection
                            packs={allPacks}
                            selection={selection}
                            onToggleFollowSystem={actions.toggleFollowSystem}
                            onPickSlot={actions.pickSlot}
                        />
                    </Group>
                    <Group title={t('appearance.theme.section')}>
                        <ThemePackGrid
                            packs={allPacks}
                            selection={selection}
                            onSelect={actions.select}
                            onOpenMenu={actions.openMenu}
                            onCreate={actions.create}
                        />
                    </Group>
                </ScrollView>
            </PaperPane>
        </Screen>
    );
}

/**
 * 分组：一行灰标签 + 内容
 *
 * 与 Section 的 label 档同一套排版，差别只在标题自带横向留白——这一页的行与网格
 * 各自管自己的 gutter（列表行要吃满幅才够点），标题得自己对齐到同一条内容线
 */
function Group({ title, children }: { title: string; children: ReactNode }) {
    return (
        <View style={styles.group}>
            <Text
                size="sm"
                weight="medium"
                color="textSecondary"
                accessibilityRole="header"
                style={styles.groupTitle}
            >
                {title}
            </Text>
            {children}
        </View>
    );
}

const styles = StyleSheet.create({
    content: {
        width: '100%',
        maxWidth: layout.listContentMaxWidth,
        alignSelf: 'center',
        gap: space['2xl'],
        paddingTop: space.md,
        paddingBottom: space['3xl'],
    },
    group: {
        gap: space.sm,
    },
    groupTitle: {
        paddingHorizontal: layout.screenGutter,
    },
});

export default AppearanceScreen;
