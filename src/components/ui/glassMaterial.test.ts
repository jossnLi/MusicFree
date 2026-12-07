import { glassPresetFor, glassRoleFor, glassTierIsFlat } from './glassMaterial';

jest.mock('@/design', () => ({
    radius: jest.requireActual('@/design/tokens/radius').radius,
}));

describe('玻璃角色按圆角分档', () => {
    it("'pill' 一律是浮起胶囊", () => {
        expect(glassRoleFor('pill')).toBe('floating');
    });

    it('≥ xl(16) 的圆角也算浮起胶囊', () => {
        expect(glassRoleFor(16)).toBe('floating');
        expect(glassRoleFor(20)).toBe('floating');
        expect(glassRoleFor(9999)).toBe('floating');
    });

    it('小圆角与直角是贴边通栏', () => {
        expect(glassRoleFor(0)).toBe('attached');
        expect(glassRoleFor(8)).toBe('attached');
        // 15 差一档也算通栏：材质跟着「是不是一枚独立的胶囊」走，不是跟着像素
        expect(glassRoleFor(15)).toBe('attached');
    });
});

describe('角色映射到库的 preset', () => {
    it('浮起 → floatingTabBar（厚镜 + 活边光）', () => {
        expect(glassPresetFor('floating')).toBe('floatingTabBar');
    });

    it('通栏 → navigationBar（浅镜，零圆角）', () => {
        expect(glassPresetFor('attached')).toBe('navigationBar');
    });
});

describe('原生降档判定', () => {
    it('只剩色板的两档判为平', () => {
        expect(glassTierIsFlat('tint')).toBe(true);
        expect(glassTierIsFlat('none')).toBe(true);
    });

    it('有真模糊 / 折射 / 系统材质的不平', () => {
        expect(glassTierIsFlat('blur')).toBe(false);
        expect(glassTierIsFlat('refraction')).toBe(false);
        expect(glassTierIsFlat('glass')).toBe(false);
    });
});
