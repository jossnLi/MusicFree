/**
 * 底部常驻迷你播放条是否已经接管底部安全区
 *
 * 播放条挂在导航器的 screenLayout 上、排在页面下方，安全区由它自己垫。
 * 页面壳（Screen）据此不再缩底边——否则「页面自己留一遍安全区 + 播放条再留一遍」
 * 会在条上方叠出一道几十像素的空档
 */
import { createContext, useContext } from 'react';

const MiniPlayerDockContext = createContext(false);

export const MiniPlayerDockProvider = MiniPlayerDockContext.Provider;

export function useMiniPlayerDock(): boolean {
    return useContext(MiniPlayerDockContext);
}
