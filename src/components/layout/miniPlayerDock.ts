/**
 * 底部常驻迷你播放条占掉的高度（dp），由导航器的 screenLayout 提供
 *
 * 播放条是压在页面之上的浮层：它不占布局，页面的底边由页面壳（Screen）自己让出一档，
 * 壁纸与整页背景因此仍铺到屏幕底。页面里凡是「自己画一整块底」的（如集合详情页的整页封面）
 * 要按这个数值把自己的底色往下多铺这一档，否则让位那一条就会露出按钮底下的页面底色，
 * 和上面的背景断成两块
 */
import { createContext, useContext } from 'react';

const MiniPlayerDockSpaceContext = createContext(0);

export const MiniPlayerDockSpaceProvider = MiniPlayerDockSpaceContext.Provider;

/** 播放条占掉的高度；0 = 这一屏没有播放条 */
export function useMiniPlayerDockSpace(): number {
    return useContext(MiniPlayerDockSpaceContext);
}

/** 是否有播放条接管了底部（页面壳据此不再重复缩一次底边安全区） */
export function useMiniPlayerDock(): boolean {
    return useMiniPlayerDockSpace() > 0;
}
