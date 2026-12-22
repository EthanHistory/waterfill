'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { burst } from '@/lib/burst';
import { parseDay, todayKey } from '@/lib/dates';
import { handles } from '@/lib/handles';
import { BASE, clampGoal, dayIn, drink, isFull, owned, pickStamp, setGoal, type Log } from '@/lib/record';
import { stampOf, type StampId } from '@/lib/stamps';
import { useLog, type Actions } from '@/lib/sync';
import { CalendarIcon, DropIcon, Logo, StampIcon } from './art';
import { Bottle } from './Bottle';
import { Calendar } from './Calendar';
import { Drink } from './Drink';
import { PressScene } from './PressScene';
import { Shelf } from './Shelf';
import { Start, type Draft } from './Start';

const TABS = [['drink', '물 마시기', DropIcon], ['calendar', '달력', CalendarIcon], ['stamps', '도장함', StampIcon]] as const;
type Tab = (typeof TABS)[number][0];

const onHash = (f: () => void) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); };
/** 주소의 #calendar, #stamps가 화면을 정한다: 새로고침과 뒤로 가기가 그대로 된다. */
const useHash = () => useSyncExternalStore(onHash, () => location.hash.slice(1), () => '');

/** 오늘 날짜. 자정이 지나면 새 물병으로 바뀐다. sync는 누른 순간의 날짜를 맞춰 돌려준다. */
function useToday() {
  const [today, setToday] = useState(todayKey);
  const sync = useCallback(() => { const k = todayKey(); setToday(k); return k; }, []);
  useEffect(() => {
    const timer = setInterval(sync, 30_000);
    document.addEventListener('visibilitychange', sync);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', sync); };
  }, [sync]);
  return [today, sync] as const;
}

type Props = { userId: string; saved: Log; actions: Actions; account: ReactNode };

export function App({ userId, saved, actions, account }: Props) {
  const { log, update, problem } = useLog(userId, saved, actions); // log가 null이면 아직 읽지 않음
  const [today, sync] = useToday();
  const hash = useHash();
  const [redo, setRedo] = useState(false); // 목표를 다시 정하는 중
  const [draft, setDraft] = useState<Draft>({ goal: BASE.f, sex: 'f' });
  const [fresh, setFresh] = useState<string | null>(null);
  const [won, setWon] = useState<string | null>(null);
  const [scene, setScene] = useState<StampId | null>(null);
  const [lifts, setLifts] = useState(0);
  const [seals, setSeals] = useState(0);
  const seal = useRef<SVGSVGElement>(null);

  const tab: Tab = TABS.find(([key]) => key === hash)?.[0] ?? 'drink';
  const view = !log ? 'wait' : !log.me || redo ? 'start' : tab;
  useEffect(() => { setRedo(false); setScene(null); }, [hash]);
  useEffect(() => { scrollTo(0, 0); if (view !== 'drink') setWon(null); }, [view]);
  useEffect(() => { setWon(null); }, [today]);

  const sip = (n: number) => {
    if (!log) return;
    const day = sync(), next = drink(log, day, n);
    if (next === log) return;
    const full = isFull(dayIn(next, day)), mine = owned(next);
    update(next);
    setFresh(full ? day : null);
    setWon(mine.length > owned(log).length ? mine[mine.length - 1].name : null);
    if (n > 0) setLifts((v) => v + 1);
    handles(); // 도장 찍는 장면이 끊기지 않게 미리 준비한다
    if (full) setScene(stampOf(dayIn(next, day).s).id);
  };
  const pick = (id: StampId, restamp: boolean) => {
    if (!log) return;
    const day = sync(), before = dayIn(log, day);
    update(pickStamp(log, day, id, restamp));
    if (restamp && isFull(before) && before.s !== id) { setFresh(day); setScene(id); }
  };
  const aim = (goal: number) => { if (log?.me) update(setGoal(log, sync(), clampGoal(goal), log.me.sex)); };
  const begin = () => {
    if (!log) return;
    update(setGoal(log, sync(), draft.goal, draft.sex));
    setRedo(false);
    location.hash = 'drink';
  };
  const stamped = (played: boolean) => {
    setScene(null);
    setSeals((v) => v + 1);
    if (!played && seal.current) burst(seal.current, { size: 60, swoosh: true });
  };

  const d = log ? dayIn(log, today) : { c: 0, g: draft.goal };
  const onTank = view !== 'calendar' && view !== 'stamps';
  return (
    <>
      <header>
        <Logo beat={lifts} />
        <div className="head-end">
          {log?.me && view !== 'start' && (
            <nav id="tabs" aria-label="메뉴">
              {TABS.map(([key, label, Icon]) => <a key={key} href={`#${key}`} aria-current={view === key ? 'page' : undefined}><Icon />{label}</a>)}
            </nav>
          )}
          <div className="account">{account}</div>
        </div>
      </header>

      <main id="tank" hidden={!onTank}>
        {view === 'wait' && <section className="col" aria-live="polite"><p style={{ fontSize: 18 }}>기록을 불러오고 있어요</p></section>}
        {view === 'start' && <Start draft={draft} onDraft={setDraft} onBegin={begin} />}
        {log && view === 'drink' && (
          <Drink log={log} today={today} won={won} fresh={fresh === today} seals={seals} seal={seal}
            onSip={sip} onCalendar={() => { location.hash = 'calendar'; }} onStamp={(id) => pick(id, true)} />
        )}
        {view === 'start' ? <Bottle key="bottle" cups={log?.me ? Math.min(d.c, draft.goal) : 0} goal={draft.goal} /> : <Bottle key="bottle" cups={d.c} goal={d.g} />}
      </main>
      {log?.me && view === 'calendar' && (
        <Calendar log={log} today={today} goal={log.me.goal} fresh={fresh} onSeen={() => setFresh(null)} onGoal={aim}
          onRedo={() => { setDraft({ goal: log.me!.goal, sex: log.me!.sex }); setRedo(true); }} />
      )}
      {log && view === 'stamps' && <Shelf log={log} onUse={(id) => pick(id, false)} />}
      {scene && view === 'drink' && <PressScene key={scene} stamp={scene} date={parseDay(today).getDate()} onDone={stamped} />}
      <p className="toast" role="status">{problem && <span>{problem}</span>}</p>
    </>
  );
}
