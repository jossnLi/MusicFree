import { layout } from '@/design/tokens/layout';
import { space } from '@/design/tokens/space';

import { resolveSheetDetents } from './sheetDetents';

/** 满档恒等于「窗口高 − 顶部安全区 − 顶栏 − 呼吸区」，不随屏高变化 */
function fullFor(windowHeight: number, topInset: number): number {
    return Math.max(
        168,
        windowHeight - topInset - layout.appBarHeight - space.sm,
    );
}

describe('resolveSheetDetents', () => {
    it('竖屏：露头露出把手与页签，半屏按比例，满档停在顶栏下', () => {
        const { peek, half, full } = resolveSheetDetents(800, 24);
        expect(peek).toBe(208);
        expect(half).toBeCloseTo(440, 5);
        expect(full).toBe(fullFor(800, 24));
    });

    it('小屏：露头收到下限，半屏取比例值', () => {
        const { peek, half, full } = resolveSheetDetents(600, 24);
        expect(peek).toBe(168);
        expect(half).toBe(330);
        expect(full).toBe(fullFor(600, 24));
    });

    it('矮窗（手机横屏）：三档不越界且保持单调', () => {
        const { peek, half, full } = resolveSheetDetents(360, 24);
        expect(peek).toBeLessThanOrEqual(half);
        expect(half).toBeLessThanOrEqual(full);
        expect(peek).toBe(168);
        expect(full).toBe(fullFor(360, 24));
    });

    it('极矮窗：满档也不低于露头档，不出现负高度', () => {
        const { peek, half, full } = resolveSheetDetents(200, 24);
        expect(peek).toBeGreaterThan(0);
        expect(peek).toBeLessThanOrEqual(half);
        expect(half).toBeLessThanOrEqual(full);
    });

    it('大屏上半屏封顶，不一路摊到顶', () => {
        expect(resolveSheetDetents(1400, 24).half).toBe(520);
    });
});
