/**
 * 迷你播放条的几何：卡片高度、底部安全区留白、栈页要让出的整条高度
 *
 * 播放条是压在页面之上的浮层，页面（连壁纸）一路铺到屏幕底；谁在它下面摆内容，
 * 谁就按这里的函数自己让位，数字不散落在各处——与 `tabBarLayout` 同一套做法
 */
import { layout, space } from '@/design';

/** 卡片自身的视觉高度（dp）：浮起卡与胶囊卡同高，行高在卡片里再矮一档 */
export const MINI_PLAYER_CARD_HEIGHT = layout.miniPlayerHeight;

/** 卡片下方的留白：有手势条就照手势条，没有也至少留一档，卡片不贴屏幕边 */
export function miniPlayerBottomPaddingFor(insetBottom: number): number {
    return Math.max(insetBottom, space.md);
}

/** 栈页正文要让出的高度（dp）：卡片 + 上方一档缝隙 + 底部留白 */
export function miniPlayerDockSpaceFor(insetBottom: number): number {
    return (
        MINI_PLAYER_CARD_HEIGHT +
        space.sm +
        miniPlayerBottomPaddingFor(insetBottom)
    );
}
