// 只取 token 文件、不走 `@/design` barrel：这里的纯函数要被单测直接加载，
// barrel 会把 reanimated 的 ESM 一起拉进 jest
import { layout } from '@/design/tokens/layout';
import { space } from '@/design/tokens/space';

/** 面板三档可见高度（dp）：露头 / 半屏 / 顶到顶栏下方 */
interface SheetDetents {
    readonly peek: number;
    readonly half: number;
    readonly full: number;
}

/** 露头档至少让把手与页签露出来；屏再矮也不低于这一档 */
const PEEK_MIN = 168;
const PEEK_MAX = 216;
const PEEK_RATIO = 0.26;
/** 半屏是默认档：够看第一屏控件，又留着预览 */
const HALF_RATIO = 0.55;
/** 大屏上不再一路摊上去，挡掉整块预览只是白占 */
const HALF_MAX = 520;

/**
 * 把窗口高换算成三档面板高度
 *
 * 满档要给顶栏留位置：面板顶边停在顶栏下沿再让 sm，标题与返回键任何时候都不被盖住。
 * 矮窗（手机横屏）里半屏与露头会撞到满档，逐档向下钳，保证 peek ≤ half ≤ full。
 */
function resolveSheetDetents(
    windowHeight: number,
    topInset: number,
): SheetDetents {
    const full = Math.max(
        PEEK_MIN,
        windowHeight - topInset - layout.appBarHeight - space.sm,
    );
    const half = clamp(
        windowHeight * HALF_RATIO,
        PEEK_MIN,
        Math.min(HALF_MAX, full),
    );
    const peek = clamp(
        windowHeight * PEEK_RATIO,
        PEEK_MIN,
        Math.min(PEEK_MAX, half),
    );
    return { peek, half, full };
}

function clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
}

export { resolveSheetDetents };
export type { SheetDetents };
