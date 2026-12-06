/**
 * 「定位到当前曲」浮标
 *
 * 位置：列表右下角，浮在列表自己的边界内。浮标只在有当前曲时才可能出现（MusicBar 也正是
 * 无当前曲就不渲染），故能出现的场合底部安全区必由 MusicBar 承接：tab 页的播放条与 tab 栏
 * 都压在页面上、不占布局，列表一路铺到屏幕底，这时由调用方把这一整条高度经 `bottomInset`
 * 传下来（`MediaList.locateBottomInset`），浮标才抬得到玻璃条上方；栈页没有底部 chrome，不传。
 *
 * **水平方向贴行内容盒的右缘**（`layout.screenGutter`），也就是与行尾的时长对齐，
 * 距右边框 16dp。这里原先为了让开每行最右的 ⋮ 多收了 `hitTarget + sm`（52dp），
 * 但单曲行的 ⋮ 早已收进长按、行尾只剩时长文本，那 36dp 的让位只把浮标推得离右边框
 * 很远、悬在行身中段。现在只避让「行尾真有按钮」的情形；本仓没有这种列表，
 * 若将来出现（行尾是可点的 ⋮），要按 `hitTarget + sm` 把这一格加回来。
 * 净间隙那条经验仍成立：⋮ 壳右缘比行内容盒右缘还在里 4dp（ListItem.trailing 的
 * paddingRight 16 减去 edgeAlign="end" 外拉的 shellPad 12），再算浮标 hitSlop 外扩 2dp
 *
 * 但「右」是**行的右缘**，不是屏幕右缘：宽屏档行会限宽居中（如 780 × 500 收到 640，
 * 每侧留白 70），此时按屏幕右缘算浮标就会跳出行的内容线。故本组件接 `rowGutter`——
 * 调用方把行两侧的留白量传进来，浮标据此再往里收。
 *
 * 「与行同轴」是**按数字收内距**实现的，不是靠把行的限宽样式套在浮标上：
 * 那条路走不通——`left: 0` 的绝对定位节点及其子节点上，`maxWidth` 生效而 `alignSelf` 不生效
 * （Yoga 对绝对定位子节点「inline-start inset 已定义就按它落位，永不走对齐分支」，
 * 见 ReactCommon/yoga/yoga/algorithm/AbsoluteLayout.cpp；插一层普通流内壳也没能救回来）。
 * 于是改由 `MediaList` 把**实测**的行留白（列表实宽与行限宽之差的一半）算成 `rowGutter` 传进来，
 * 浮标把它叠加到右内距上，几何由 ui/mediaListLayout.locateGutterFor 算、四档都有断言。
 * 实测钉住过这个坑：670dp 窗口（手机横屏 640 封顶、每侧留白 15）下浮标右缘应在 639，
 * 漏算那一档留白时会跑到 654、压进行尾的时长里
 *
 * 淡出后必须 pointerEvents: 'none'：否则会留一个看不见却能点的按钮，比遮挡更糟。
 * 淡**入**那 250ms 里确实存在「近乎透明但可点」的一瞬，这是知情取舍：浮标只在用户
 * 正在滑动时出现，那段时间的触摸基本被滚动容器吃掉，为它再加一个滞后状态不划算
 */
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
    useAnimatedStyle,
    useReducedMotion,
    useSharedValue,
    withTiming,
} from 'react-native-reanimated';

import { Icon } from '@/components/ui/Icon';
import {
    duration,
    easing,
    elevation,
    iconSize,
    layout,
    radius,
    space,
    useColors,
    zIndex,
} from '@/design';
import { useT } from '@/i18n';

/**
 * 浮标圆的视觉直径（dp）
 *
 * 比 hitTarget(44) 小一圈，纯视觉考量——44 的实心圆压在列表上偏重。
 * 差出来的部分由 hitSlop 补回，命中区仍是 44（同 Chip 的做法，见 layout.chipHeight 注释）
 */
const BUTTON_SIZE = 40;

/** hitSlop 每边补的量：把视觉圆补回 hitTarget 的命中区 */
const BUTTON_HIT_SLOP = (layout.hitTarget - BUTTON_SIZE) / 2;

export function LocateCurrentButton({
    visible,
    onPress,
    rowGutter = 0,
    bottomInset = 0,
}: {
    visible: boolean;
    onPress: () => void;
    /**
     * 行两侧的留白（dp）：行被限宽居中时列表边缘到行边缘的距离，由 `MediaList` 实测算出
     *
     * 浮标据此再往里收，才落在**行的**右缘而不是列表的右缘
     */
    rowGutter?: number;
    /**
     * 列表下缘压着的浮层高度（dp）：列表铺到屏幕底时，浮标要抬到迷你播放条 / tab 栏之上
     * 才点得到。由 `MediaList` 透传，没有底部 chrome 的页面不传
     */
    bottomInset?: number;
}) {
    const colors = useColors();
    const t = useT();
    const reduced = useReducedMotion();
    const opacity = useSharedValue(visible ? 1 : 0);

    useEffect(() => {
        const target = visible ? 1 : 0;
        opacity.value = reduced
            ? target
            : withTiming(target, {
                  duration: duration.base,
                  easing: easing.standard,
              });
    }, [visible, reduced, opacity]);

    const animated = useAnimatedStyle(() => ({ opacity: opacity.value }));
    // 贴行内容盒右缘（就是行内时长所在的那条竖线），再加上行两侧的限宽留白
    const rightInset = layout.screenGutter + rowGutter;

    return (
        <Animated.View
            style={[styles.root, { bottom: space.lg + bottomInset }, animated]}
            /*
             * box-none 而非 auto：外层为了与行同宽是**满幅**的，若它自己也能当触摸目标，
             * 就会在列表底部横着吃掉一条 44dp 高的触摸带——滚动后 3s 内点不到最后一行。
             * box-none 让外层永不作目标、只有里面那个按钮（视觉 40、命中区 44）接触摸
             */
            pointerEvents={visible ? 'box-none' : 'none'}
            // 不可见时从无障碍树摘掉：读屏不该聚到一个正在淡出的按钮上
            accessibilityElementsHidden={!visible}
            importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
        >
            <View style={[styles.slot, { marginRight: rightInset }]}>
                <Pressable
                    onPress={onPress}
                    hitSlop={BUTTON_HIT_SLOP}
                    accessibilityRole="button"
                    accessibilityLabel={t('mediaList.a11y.locate')}
                    style={[
                        styles.button,
                        {
                            backgroundColor: colors.surface,
                            borderColor: colors.border,
                            shadowColor: colors.shadow,
                        },
                    ]}
                >
                    <Icon
                        name="locate-fixed"
                        size={iconSize.md}
                        color="primary"
                    />
                </Pressable>
            </View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    /** 外层只负责定位：绝对定位贴住列表下缘、满幅铺开，限宽交给中间层 */
    root: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: space.lg,
        zIndex: zIndex.sticky,
    },
    /** 浮标本体：贴列表右缘，再让开一个 ⋮ 的位置（行留白由 rightInset 叠加） */
    slot: {
        alignSelf: 'flex-end',
    },
    button: {
        width: BUTTON_SIZE,
        height: BUTTON_SIZE,
        borderRadius: radius.full,
        borderWidth: StyleSheet.hairlineWidth,
        alignItems: 'center',
        justifyContent: 'center',
        ...elevation.md,
    },
});
