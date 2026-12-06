import { useNavigation } from '@react-navigation/native';
import { memo, type ReactNode } from 'react';
import {
    Pressable,
    StyleSheet,
    View,
    type StyleProp,
    type ViewStyle,
} from 'react-native';

import { IconButton, iconButtonEdgeInset } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { layout, space } from '@/design';
import { useT } from '@/i18n';

import { PLAYER_COMPACT_NAV_HEIGHT, PLAYER_NAV_HEIGHT } from '../lib/layout';
import { type NowPlayingMode } from '../lib/mode';

import { NowPlayingToolsMenu } from './NowPlayingToolsMenu';

interface NowPlayingNavProps {
    /** 当前视图模式（页面持有） */
    mode: NowPlayingMode;
    onModeChange: (mode: NowPlayingMode) => void;
    /**
     * 中段是可点的来源文案（点一下切封面 / 歌词）；false 时改为渲染 middle，
     * 供封面与歌词并排的分栏形态占位
     */
    showModeSwitch?: boolean;
    /** 平板：行内容对齐到页面内容列（手机不传，静态样式原样） */
    rowStyle?: StyleProp<ViewStyle>;
    /** 短窗口（手机横屏 / 分屏）：行高收一档（默认走 52 的竖屏档） */
    compact?: boolean;
    /** 替换尾部的 ⋮ 溢出菜单 */
    trailing?: ReactNode;
    /** 首部占位：`trailing` 比默认的单个图标键宽时传等宽的空占位 */
    leading?: ReactNode;
    /** 无切换时中段放什么（默认空占位） */
    middle?: ReactNode;
    /** 中段文案：当前曲来自哪张专辑 / 哪个音源（设计稿 73 的「来自 深夜写代码」） */
    sourceLabel?: string;
    /** 封面顶部明暗：亮底走深字，暗底走白字 */
    tone?: 'light' | 'dark';
}

/**
 * 顶栏（设计稿 73）：收起键 · 居中「来自 X」· ⋮
 * 中段同时承担封面 / 歌词的切换：点一下换一页，页面上不再单占一条分段控件
 */
export const NowPlayingNav = memo(function NowPlayingNavBase({
    mode,
    onModeChange,
    showModeSwitch = true,
    rowStyle,
    compact = false,
    trailing,
    leading,
    middle,
    sourceLabel,
    tone = 'light',
}: NowPlayingNavProps) {
    const navigation = useNavigation();
    const t = useT();

    // 手机竖屏（无 rowStyle、非 compact）恒走 else 分支，拿到注册过的那个 style 对象本身
    const navStyle = compact
        ? [styles.nav, styles.navCompact, rowStyle]
        : rowStyle
        ? [styles.nav, rowStyle]
        : styles.nav;
    const nextMode = mode === 'cover' ? 'lyric' : 'cover';
    // 暗封面顶上要白字：token 里 surface 就是恒白，比手写 #fff 更守规矩
    const fg = tone === 'dark' ? 'surface' : 'text';
    const fgSoft = tone === 'dark' ? 'surface' : 'textSecondary';
    return (
        <View style={navStyle}>
            <IconButton
                icon="chevron-down"
                tone={fg}
                accessibilityLabel={t('common.back')}
                onPress={() => navigation.goBack()}
            />
            {leading}
            {showModeSwitch ? (
                <Pressable
                    onPress={() => onModeChange(nextMode)}
                    accessibilityRole="button"
                    accessibilityLabel={
                        sourceLabel
                            ? t('musicDetail.fromSource', {
                                  name: sourceLabel,
                              })
                            : t(`musicDetail.${mode}`)
                    }
                    accessibilityHint={t(`musicDetail.${nextMode}`)}
                    style={styles.middle}
                >
                    <Text
                        size="sm"
                        color={fgSoft}
                        numberOfLines={1}
                        style={styles.sourceLabel}
                    >
                        {t('musicDetail.fromSource', {
                            name: sourceLabel || t(`musicDetail.${mode}`),
                        })}
                    </Text>
                </Pressable>
            ) : (
                <View style={styles.middle}>{middle}</View>
            )}
            {trailing ?? <NowPlayingToolsMenu variant="more" tone={tone} />}
        </View>
    );
});

const styles = StyleSheet.create({
    nav: {
        height: PLAYER_NAV_HEIGHT,
        flexDirection: 'row',
        alignItems: 'center',
        /** 两端是贴边图标按钮，外推后图标本体与页面内容线对齐 */
        paddingHorizontal: iconButtonEdgeInset(space.xl),
    },
    navCompact: {
        height: PLAYER_COMPACT_NAV_HEIGHT,
    },
    middle: {
        flex: 1,
        minHeight: layout.hitTarget,
        justifyContent: 'center',
        alignItems: 'center',
    },
    sourceLabel: {
        maxWidth: '100%',
        paddingHorizontal: space.sm,
    },
});
