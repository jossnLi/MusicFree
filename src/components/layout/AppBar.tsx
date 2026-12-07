/**
 * 页面头部导航条（纯 UI，导航无关）：吸顶部安全区、标题单行——
 * 非大标题页（栈页 / 二级页）标题以整条栏为轴居中、返回键恒在左；
 * 大标题页（tab 根页）标题放大贴内容线起排。
 * leading 恒占 44 位（大标题页无前导按钮时收起，标题落到内容线）、
 * trailing 行内动作 + 可选溢出 ⋮
 * 底部用 1px 描边分隔（非 elevation：AppBar 是锚定 chrome、不是浮层）
 * 溢出仅渲染 ⋮ 触发器，具体弹什么由调用方接（不认识 ActionSheet，保持分层）
 */
import { useState, type ReactNode } from 'react';
import {
    Pressable,
    StyleSheet,
    View,
    type StyleProp,
    type ViewStyle,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePressAnimation } from '@/components/hooks/usePressAnimation';
import { IconButton, iconButtonEdgeInset } from '@/components/ui/IconButton';
import { iconButtonShellPad } from '@/components/ui/iconButtonGeometry';
import { Text } from '@/components/ui/Text';
import { layout, opacity, pressScale, space, useColors } from '@/design';
import { useCompactHeight } from '@/hooks/useCompactHeight';
import { useLayoutClass } from '@/hooks/useLayoutClass';
import { useT } from '@/i18n';

import {
    APP_BAR_BORDER_WIDTH,
    appBarRowStyleFor,
    appBarTitleInsetFor,
} from './appBarLayout';

import type { IconName } from '@/components/ui/icons.generated';
import type { ContentColumnKind } from '@/hooks/useContentColumn';

/** 行内边距：两端图标按钮外推后，图标本体落在内容线上 */
const ROW_INSET = iconButtonEdgeInset(layout.screenGutter);

/** 行的共有排布；两档行高各自 spread 出一份静态样式 */
const ROW_BASE = {
    flexDirection: 'row',
    alignItems: 'center',
    /** 两端子元素都是图标按钮 / 文字动作，外推后图标本体才落在内容线上 */
    paddingHorizontal: ROW_INSET,
} as const;

type AppBarActionTone = 'text' | 'textSecondary' | 'primary' | 'danger';

export interface AppBarIconAction {
    icon: IconName;
    /** 无障碍 label，兼作 IconButton 的 accessibilityLabel */
    label: string;
    onPress: () => void;
    disabled?: boolean;
    tone?: AppBarActionTone;
}

export interface AppBarTextAction {
    /** 显示文本，兼作 accessibilityLabel */
    label: string;
    onPress: () => void;
    disabled?: boolean;
    /** 缺省 primary（完成 / 搜索这类肯定动作） */
    tone?: AppBarActionTone;
}

/** 行内动作：图标或文字（靠有无 icon 判别） */
type AppBarAction = AppBarIconAction | AppBarTextAction;

interface AppBarOverflowAction {
    onPress: () => void;
    /** 默认 t('common.more') */
    label?: string;
    disabled?: boolean;
}

interface AppBarProps {
    /** 标题；与 center 二选一，都不给则中间留空 */
    title?: string;
    /** 中间自定义内容（如搜索输入框）；给了则取代 title 占据 flex:1 */
    center?: ReactNode;
    /** 缺省=不渲染图标，但仍占 44 位（标题起始横坐标跨页面稳定）；大标题页例外，见 collapseLeading */
    leading?: AppBarIconAction;
    /** 行内常驻动作（图标 | 文字）；哪些放这、哪些收进 overflow 由调用方按频率分级 */
    actions?: AppBarAction[];
    /** 溢出 ⋮：给了才渲染，按下调用方自行唤起 ActionSheet 等 */
    overflow?: AppBarOverflowAction;
    /**
     * 平板上行内内容对齐到哪一档内容列（reading 680 / list 840）：单列页传、分栏页不传
     * 栏本身恒通栏铺色；只影响行内元素的横向位置。手机上无效果
     */
    contentWidth?: ContentColumnKind;
    /**
     * 标题对齐：center = 以整条栏为轴居中（栈页默认，返回键在左、标题居中）；
     * start = 贴前导槽右缘起排（大标题页固定这种，正文型页面也可显式要求）
     */
    titleAlign?: 'center' | 'start';
    /**
     * 大标题：标题放大到 3xl 与行内动作同排（tab 根页用它，
     * 页面因此只剩一条页头，大标题不再独占一行）
     */
    large?: boolean;
    /** 透明顶栏：页面顶部有自己的环境光 / 底光时用，避免 1px 分隔线把光截断 */
    transparent?: boolean;
    /**
     * 大标题下的一行小字（首数 · 体积 · 更新时间这类页级摘要）
     * 只影响页头，不参与行内排布——动作图标仍与大标题同一行
     */
    subtitle?: string;
    style?: StyleProp<ViewStyle>;
}

/** 文字动作按钮：tone 着色文本 + 44 命中区，按压 / 禁用反馈对齐 IconButton */
function AppBarTextButton({ action }: { action: AppBarTextAction }) {
    const { animatedStyle, onPressIn, onPressOut } = usePressAnimation(
        pressScale.compact,
    );
    const tone = action.tone ?? 'primary';
    const isNeutral = tone === 'text' || tone === 'textSecondary';
    const color = action.disabled && isNeutral ? 'textDisabled' : tone;
    return (
        <Pressable
            onPress={action.disabled ? undefined : action.onPress}
            onPressIn={action.disabled ? undefined : onPressIn}
            onPressOut={action.disabled ? undefined : onPressOut}
            disabled={action.disabled}
            accessibilityRole="button"
            accessibilityLabel={action.label}
            accessibilityState={{ disabled: action.disabled ?? false }}
            style={[
                styles.textAction,
                action.disabled && !isNeutral
                    ? { opacity: opacity.disabled }
                    : null,
            ]}
        >
            <Animated.View style={action.disabled ? undefined : animatedStyle}>
                <Text size="md" weight="medium" color={color}>
                    {action.label}
                </Text>
            </Animated.View>
        </Pressable>
    );
}

/** 页面头部导航条 */
export function AppBar({
    title,
    center,
    leading,
    actions,
    overflow,
    contentWidth,
    titleAlign = 'center',
    large = false,
    transparent = false,
    subtitle,
    style,
}: AppBarProps) {
    const colors = useColors();
    const insets = useSafeAreaInsets();
    const t = useT();
    const layoutClass = useLayoutClass();
    // 平板：行内内容对齐到内容列（手机恒 undefined → 仍传原来的 styles.row 单值，prop 也一字不变）
    const rowLayout = appBarRowStyleFor(layoutClass, contentWidth);
    // 矮窗（手机横屏）换矮档行高。两档都是静态样式，不按帧拼 { height } 字面量
    const rowBase = useCompactHeight() ? styles.rowCompact : styles.row;
    // 无尾部动作时 center 右侧无物可靠，需自补到内容线（填充型 center 如首页搜索 pill 尤其明显）
    const hasTrailing = (actions?.length ?? 0) > 0 || overflow != null;
    // 大标题页（tab 根页）没有返回键：槽位不再空占 44 位，标题左缘因此落到内容线
    const collapseLeading = large && leading == null;
    /**
     * 居中标题只给「自带标题的二级页」：大标题页照旧贴内容线起排，
     * 传了自定义中段（搜索框这类）的页面由那个中段自己撑满，不套居中层
     */
    const centeredTitle =
        center == null && title != null && !large && titleAlign === 'center';
    // 两侧实际占位。居中标题要在整条栏上对称让白，必须知道两边各多宽：
    // 只按返回键的 44 让，右侧一挂两个动作标题就被挤歪，反之亦然
    const [leadingWidth, setLeadingWidth] = useState(
        leading == null ? 0 : layout.hitTarget,
    );
    const [trailingWidth, setTrailingWidth] = useState(0);
    return (
        <View
            style={[
                styles.container,
                { paddingTop: insets.top, borderBottomColor: colors.border },
                transparent
                    ? styles.bgTransparent
                    : { backgroundColor: colors.surface },
                transparent ? styles.transparentBar : null,
                style,
            ]}
        >
            <View
                style={[
                    rowLayout ? [rowBase, rowLayout] : rowBase,
                    large ? styles.rowLarge : null,
                ]}
            >
                <View
                    style={[
                        styles.leading,
                        collapseLeading ? styles.leadingCollapsed : null,
                    ]}
                    onLayout={event =>
                        setLeadingWidth(event.nativeEvent.layout.width)
                    }
                >
                    {leading ? (
                        <IconButton
                            icon={leading.icon}
                            accessibilityLabel={leading.label}
                            onPress={leading.onPress}
                            disabled={leading.disabled}
                            tone={leading.tone}
                        />
                    ) : null}
                </View>
                {centeredTitle ? (
                    // 标题搬进绝对居中层后，行里留一根弹簧把动作推到右端
                    <View style={styles.spacer} />
                ) : (
                    <View
                        style={[
                            styles.center,
                            hasTrailing ? null : styles.centerToGutter,
                        ]}
                    >
                        {center ??
                            (title != null ? (
                                <Text
                                    size={large ? '3xl' : '2xl'}
                                    weight="bold"
                                    numberOfLines={1}
                                    style={[
                                        styles.title,
                                        large ? styles.titleLarge : null,
                                        collapseLeading
                                            ? styles.titleToContentLine
                                            : null,
                                    ]}
                                >
                                    {title}
                                </Text>
                            ) : null)}
                    </View>
                )}
                <View
                    style={styles.trailing}
                    onLayout={event =>
                        setTrailingWidth(event.nativeEvent.layout.width)
                    }
                >
                    {actions?.map(action =>
                        'icon' in action ? (
                            <IconButton
                                key={action.label}
                                icon={action.icon}
                                accessibilityLabel={action.label}
                                onPress={action.onPress}
                                disabled={action.disabled}
                                tone={action.tone}
                            />
                        ) : (
                            <AppBarTextButton
                                key={action.label}
                                action={action}
                            />
                        ),
                    )}
                    {overflow ? (
                        <IconButton
                            icon="ellipsis-vertical"
                            accessibilityLabel={
                                overflow.label ?? t('common.more')
                            }
                            onPress={overflow.onPress}
                            disabled={overflow.disabled}
                        />
                    ) : null}
                </View>
                {centeredTitle ? (
                    // 不参与触摸：只借整条栏的宽度定位，点击照旧落到行里的按钮
                    <View
                        style={[
                            styles.titleLayer,
                            {
                                paddingHorizontal: appBarTitleInsetFor(
                                    leadingWidth,
                                    trailingWidth,
                                ),
                            },
                        ]}
                        pointerEvents="none"
                    >
                        <Text
                            size="2xl"
                            weight="bold"
                            numberOfLines={1}
                            style={styles.titleCentered}
                        >
                            {title}
                        </Text>
                    </View>
                ) : null}
            </View>
            {subtitle ? (
                <Text
                    size="sm"
                    color="textSecondary"
                    numberOfLines={1}
                    style={styles.subtitle}
                >
                    {subtitle}
                </Text>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        borderBottomWidth: APP_BAR_BORDER_WIDTH,
    },
    transparentBar: {
        borderBottomWidth: 0,
    },
    bgTransparent: {
        backgroundColor: 'transparent',
    },
    row: { ...ROW_BASE, height: layout.appBarHeight },
    /** 矮窗档：只换高度，内容线与排布不变 */
    rowCompact: { ...ROW_BASE, height: layout.appBarCompactHeight },
    leading: {
        width: layout.hitTarget,
        alignItems: 'center',
        justifyContent: 'center',
    },
    /** 大标题页没有前导按钮：槽位收起，标题不再被这 44 位推到右侧 */
    leadingCollapsed: {
        width: 0,
    },
    center: {
        flex: 1,
    },
    /** 居中标题页的行内弹簧：把尾部动作顶到右端，标题本身在绝对层里 */
    spacer: {
        flex: 1,
    },
    /** 尾部动作成组：整体宽度要单独量出来，居中标题按它对称让白 */
    trailing: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    /** 居中标题层：铺满整条栏的绝对层，两侧由 appBarTitleInsetFor 对称收边 */
    titleLayer: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
        alignItems: 'center',
        justifyContent: 'center',
    },
    titleCentered: {
        textAlign: 'center',
    },
    /** 无尾部动作时把 center 自身补到内容线（填充型 center 不能贴到壳边距上） */
    centerToGutter: {
        marginRight: layout.screenGutter - ROW_INSET,
    },
    title: {
        /** 接在 leading 槽(44)之后固定留白，标题起点 = ROW_INSET + hitTarget + lg */
        marginLeft: space.lg,
    },
    /** 大标题贴内容线起排，字重与字号自己立住层级，不再额外缩进 */
    titleLarge: {
        marginLeft: 0,
    },
    /** 槽位收起后标题要自己补回一档：行内边距(ROW_INSET) + 壳内留白 = 内容线 */
    titleToContentLine: {
        marginLeft: iconButtonShellPad('md'),
    },
    rowLarge: {
        height: layout.appBarHeight + space.sm,
    },
    /** 摘要行：与大标题同一条内容线起排，行高留给大标题自己的下沉 */
    subtitle: {
        paddingHorizontal: layout.screenGutter,
        paddingBottom: space.sm,
        marginTop: -space.xs,
    },
    textAction: {
        minWidth: layout.hitTarget,
        height: layout.hitTarget,
        /** 贴边时文字也要落在内容线：ROW_INSET + md = screenGutter */
        paddingHorizontal: space.md,
        alignItems: 'center',
        justifyContent: 'center',
    },
});
