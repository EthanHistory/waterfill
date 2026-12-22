'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { cleanDays, cleanMe, type Day, type Log, type Me } from './record';

/** 아직 서버에 저장하지 못한 것. 값은 더하기가 아니라 결과라서 여러 번 보내도 같다. */
export type Changes = { me?: Me; days: Record<string, Day> };
export type Result<T> = { ok: true; value: T } | { ok: false; error: string };
export type Actions = { load: () => Promise<Result<Log>>; save: (changes: Changes) => Promise<Result<void>> };

/** 로그인이 없던 때의 기록. 처음 로그인하면 계정으로 옮긴다. */
const OLD = 'muloreum.v1';
const AT_ONCE = 500, RETRY = 15_000;

const isEmpty = (c: Changes) => !c.me && !Object.keys(c.days).length;
const merge = (log: Log, c: Changes): Log => ({ me: c.me ?? log.me, days: { ...log.days, ...c.days } });

function read(key: string): Log {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? 'null');
    return { me: cleanMe(v?.me), days: cleanDays(v?.days) };
  } catch { return { me: null, days: {} }; }
}
function write(key: string, c: Changes) {
  try {
    if (isEmpty(c)) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(c));
    return true;
  } catch { return false; } // 저장 공간이 막혀 있어도 화면과 서버 저장은 계속된다
}

/**
 * 기록을 화면에 먼저 바꾸고 이어서 서버에 저장한다. 실패하면 이 기기에 두었다가 다시 보낸다.
 * log는 브라우저에서 처음 그린 뒤에 생긴다: 날짜가 기기의 시간대를 따르기 때문이다.
 */
export function useLog(userId: string, saved: Log, given: Actions) {
  const key = `${OLD}:${userId}`;
  const [log, setLog] = useState<Log | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  // 서버가 페이지를 다시 그려 새 값을 줘도 처음 것을 쓴다: 그 뒤의 기록은 여기서 관리한다
  const [actions] = useState(given);
  const first = useRef(saved);
  const waiting = useRef<Changes>({ days: {} });
  const busy = useRef(false), version = useRef(0), timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    if (busy.current || isEmpty(waiting.current)) return;
    busy.current = true;
    const sent: Changes = { me: waiting.current.me, days: Object.fromEntries(Object.entries(waiting.current.days).slice(0, AT_ONCE)) };
    const result = await actions.save(sent).catch((): Result<void> => ({ ok: false, error: '연결이 끊겨서 이 기기에만 저장했어요. 연결되면 다시 저장할게요' }));
    busy.current = false;
    if (!result.ok) {
      setProblem(result.error);
      timer.current = setTimeout(flush, RETRY);
      return;
    }
    // 보내는 동안 또 바뀐 것은 남긴다
    const now = waiting.current;
    waiting.current = {
      me: now.me === sent.me ? undefined : now.me,
      days: Object.fromEntries(Object.entries(now.days).filter(([k, d]) => sent.days[k] !== d)),
    };
    write(key, waiting.current);
    setProblem(null);
    flush();
  }, [actions, key]);

  useEffect(() => {
    const left = read(key), old = read(OLD);
    let next: Changes = { me: left.me ?? undefined, days: left.days };
    const isNew = !first.current.me && isEmpty(next);
    if (isNew && old.me) {
      next = { me: old.me, days: old.days };
      if (write(key, next)) localStorage.removeItem(OLD); // 다른 사람이 로그인해도 다시 옮기지 않게
    }
    waiting.current = next;
    setLog(merge(first.current, next));
    flush();

    // 다른 기기에서 마신 것도 돌아올 때 따라잡는다
    const back = async () => {
      if (document.visibilityState !== 'visible') return;
      if (busy.current || !isEmpty(waiting.current)) { flush(); return; }
      const at = version.current, result = await actions.load().catch(() => null);
      if (result?.ok && at === version.current) setLog(result.value);
    };
    document.addEventListener('visibilitychange', back);
    addEventListener('online', flush);
    return () => { clearTimeout(timer.current); document.removeEventListener('visibilitychange', back); removeEventListener('online', flush); };
  }, [actions, flush, key]);

  const update = (next: Log) => {
    if (!log || next === log) return;
    version.current++;
    const changed = Object.entries(next.days).filter(([k, d]) => log.days[k] !== d);
    waiting.current = { me: next.me !== log.me && next.me ? next.me : waiting.current.me, days: { ...waiting.current.days, ...Object.fromEntries(changed) } };
    write(key, waiting.current);
    setLog(next);
    flush();
  };
  return { log, update, problem };
}
