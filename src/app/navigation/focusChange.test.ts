/**
 * 导航清场只认焦点变化：后台移除失焦路由（编辑页保存后自行离栈）不清前台面板；切屏、切 tab 照常清场
 * 栈与 tab 状态的变迁都交给真实 StackRouter / TabRouter 计算，清场走真实 overlay 栈
 */
import {
    StackActions,
    StackRouter,
    TabActions,
    TabRouter,
} from '@react-navigation/routers';

import { closeBlockingOverlays, definePanel } from '@/components/overlay';

import { createFocusChangeFilter } from './focusChange';

import type {
    ParamListBase,
    StackNavigationState,
    TabNavigationState,
} from '@react-navigation/routers';

type RootState = StackNavigationState<ParamListBase>;

// 只用 overlay 的命令式栈；渲染宿主（连带 reanimated / 设计系统）与本用例无关
jest.mock('@/components/overlay/OverlayHost', () => ({
    OverlayHost: () => null,
}));

const stackRouter = StackRouter({});
const tabRouter = TabRouter({});
const rootNames = ['Home', 'Detail', 'EditLyric', 'MusicDetail'];
const stackOptions = {
    routeNames: rootNames,
    routeParamList: {},
    routeGetIdList: {},
};
const tabOptions = {
    routeNames: ['HomeTab', 'LocalMusicTab'],
    routeParamList: {},
    routeGetIdList: {},
};

function tabState(): TabNavigationState<ParamListBase> {
    return tabRouter.getInitialState(tabOptions);
}

/** 首页 → 详情 → 编辑歌词 → 正在播放：编辑页失焦、正在播放在前台 */
function rootState(): RootState {
    return {
        stale: false,
        type: 'stack',
        key: 'root',
        index: 3,
        routeNames: rootNames,
        preloadedRoutes: [],
        routes: [
            { key: 'home', name: 'Home', state: tabState() },
            { key: 'detail', name: 'Detail' },
            { key: 'edit', name: 'EditLyric' },
            { key: 'play', name: 'MusicDetail' },
        ],
    };
}

function apply(
    state: RootState,
    action: Parameters<typeof stackRouter.getStateForAction>[1],
) {
    const next = stackRouter.getStateForAction(state, action, stackOptions);
    if (!next) {
        throw new Error('action not handled');
    }
    return next as RootState;
}

function Content() {
    return null;
}

const openQueuePanel = definePanel(Content);

function setup() {
    closeBlockingOverlays();
    const onFocusChange = jest.fn(closeBlockingOverlays);
    const filter = createFocusChangeFilter(onFocusChange);
    const initial = rootState();
    filter.sync(initial);
    const panel = jest.fn();
    openQueuePanel(undefined).then(panel);
    return { filter, initial, onFocusChange, panel };
}

async function settled(fn: jest.Mock): Promise<boolean> {
    await Promise.resolve();
    await Promise.resolve();
    return fn.mock.calls.length > 0;
}

it('后台移除失焦的编辑页：焦点不变，前台面板保持打开', async () => {
    const { filter, initial, onFocusChange, panel } = setup();
    const next = apply(initial, {
        ...StackActions.pop(),
        source: 'edit',
        target: 'root',
    });
    expect(next.routes.map(r => r.name)).toEqual([
        'Home',
        'Detail',
        'MusicDetail',
    ]);
    filter.onStateChange(next);
    expect(onFocusChange).not.toHaveBeenCalled();
    expect(await settled(panel)).toBe(false);
});

it('切屏（返回上一页）照常清场', async () => {
    const { filter, initial, onFocusChange, panel } = setup();
    filter.onStateChange(apply(initial, StackActions.pop()));
    expect(onFocusChange).toHaveBeenCalledTimes(1);
    expect(await settled(panel)).toBe(true);
});

it('同层内嵌导航换页（切 tab）照常清场', () => {
    const closed = {
        ...rootState(),
        index: 0,
        routes: [rootState().routes[0]!],
    } as RootState;
    const onFocusChange = jest.fn();
    const filter = createFocusChangeFilter(onFocusChange);
    filter.sync(closed);
    const tabs = closed.routes[0]!.state as TabNavigationState<ParamListBase>;
    const switched = tabRouter.getStateForAction(
        tabs,
        TabActions.jumpTo('LocalMusicTab'),
        tabOptions,
    ) as TabNavigationState<ParamListBase>;
    filter.onStateChange({
        ...closed,
        routes: [{ ...closed.routes[0]!, state: switched }],
    });
    expect(onFocusChange).toHaveBeenCalledTimes(1);
    // 切回原 tab 也算一次
    filter.onStateChange(closed);
    expect(onFocusChange).toHaveBeenCalledTimes(2);
});
