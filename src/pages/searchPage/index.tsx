/**
 * 搜索页壳：编辑态（输入 + 历史 / 常听歌手 / 最近播放）↔ 结果态（真实结果列表）
 * 会话态用本页私有 atoms（store）；提交 = 存历史 + 落 submittedQuery + 转结果态
 */
import { useAtom } from 'jotai';
import { useCallback, useEffect } from 'react';
import { Keyboard } from 'react-native';

import { Screen } from '@/components/layout/Screen';
import { useBackAction } from '@/hooks/useBackAction';
import { MusicBar } from '@/widgets/MusicBar';

import { SearchHeader } from './components/SearchHeader';
import { SearchLanding } from './components/SearchLanding';
import { SearchResultsPane } from './components/SearchResultsPane';
import { addSearchHistory } from './lib/history';
import { draftQueryAtom, phaseAtom, submittedQueryAtom } from './store';

/** 搜索页 */
export default function SearchPage() {
    const back = useBackAction();
    const [draftQuery, setDraftQuery] = useAtom(draftQueryAtom);
    const [phase, setPhase] = useAtom(phaseAtom);
    const [submittedQuery, setSubmittedQuery] = useAtom(submittedQueryAtom);

    // 页面卸载时重置会话态，下次进入从空编辑态开始
    useEffect(
        () => () => {
            setDraftQuery('');
            setPhase('editing');
            setSubmittedQuery('');
        },
        [setDraftQuery, setPhase, setSubmittedQuery],
    );

    const submit = useCallback(
        (raw: string) => {
            const q = raw.trim();
            if (!q) {
                return;
            }
            addSearchHistory(q);
            setDraftQuery(q);
            setSubmittedQuery(q);
            setPhase('result');
            Keyboard.dismiss();
        },
        [setDraftQuery, setSubmittedQuery, setPhase],
    );

    return (
        <Screen edges={[]}>
            <SearchHeader
                value={draftQuery}
                onChangeText={setDraftQuery}
                onSubmit={() => submit(draftQuery)}
                onBackPress={back.onPress}
                onFocus={() => setPhase('editing')}
                onClear={() => setPhase('editing')}
            />
            {phase === 'editing' ? (
                <SearchLanding onPick={submit} />
            ) : (
                <SearchResultsPane query={submittedQuery} />
            )}
            {/* 栈页不挂 tabbar，播放条以胶囊形态留在布局里，自己承接底部安全区 */}
            <MusicBar capsule />
        </Screen>
    );
}
