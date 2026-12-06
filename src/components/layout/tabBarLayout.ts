/** 底部 tab 胶囊高度（dp，不含底部安全区） */
export const TAB_CAPSULE_HEIGHT = 62;

/** 无安全区（没有手势条）时，胶囊距屏幕底的最小距离（dp） */
export const TAB_CAPSULE_BOTTOM_MIN = 10;

/**
 * 底部 tab 栏盘踞的高度（含安全区，dp）
 *
 * tab 栏是浮在页面之上的绝对层：页面背景一路铺到屏幕底、内容从胶囊下方穿过，
 * 所以它的高度不再由导航器从场景里扣掉。谁要在底部摆常驻 chrome（播放条、列表末尾留白），
 * 谁就从这个函数取值自己让位——与 appBarLayout.appBarHeightFor 同一套做法，避免数字散落各处
 */
export function tabBarHeightFor(insetBottom: number): number {
    return TAB_CAPSULE_HEIGHT + Math.max(insetBottom, TAB_CAPSULE_BOTTOM_MIN);
}
