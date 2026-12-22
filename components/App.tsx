'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { parseDay, todayKey } from '@/lib/dates';
import { handles } from '@/lib/handles';
import { BASE, claim, clampGoal, dayIn, favorite, openLid, owned, pour as pourIn, setFavorite, setGoal, unpour, VESSELS, type Log } from '@/lib/record';
import { deviceZone } from '@/lib/zones';
import type { StampId } from '@/lib/stamps';
import { splash } from '@/lib/splash';
import { useLog, type Actions } from '@/lib/sync';
import { Brand, CalendarIcon, DropIcon, StampIcon } from './art';
import { Bottle, type Pour } from './Bottle';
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
function useToday(tz: string) {
  const [today, setToday] = useState(() => todayKey(tz));
  const sync = useCallback(() => { const k = todayKey(tz); setToday(k); return k; }, [tz]);
  useEffect(() => {
    sync();
    const timer = setInterval(sync, 30_000);
    document.addEventListener('visibilitychange', sync);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', sync); };
  }, [sync]);
  return [today, sync] as const;
}

type Props = { userId: string; saved: Log; actions: Actions; account: ReactNode };

export function App({ userId, saved, actions, account }: Props) {
  const { log, update, problem } = useLog(userId, saved, actions); // log가 null이면 아직 읽지 않음
  const [device] = useState(deviceZone);
  const tz = log?.me?.tz ?? device;
  const [today, sync] = useToday(tz);
  const hash = useHash();
  const [redo, setRedo] = useState(false); // 목표를 다시 정하는 중
  const [draft, setDraft] = useState<Draft>({ goal: BASE.f, sex: 'f', tz: device });
  const [fresh, setFresh] = useState<string | null>(null);
  const [won, setWon] = useState<string | null>(null);
  const [scene, setScene] = useState<StampId | null>(null);
  const [opening, setOpening] = useState(false);
  const [pour, setPour] = useState<Pour | null>(null);
  const [last, setLast] = useState(0); // 방금 넣어서 아직 뺄 수 있는 물(ml)
  const [lifts, setLifts] = useState(0);
  const [seals, setSeals] = useState(0);
  const seal = useRef<SVGSVGElement>(null);

  const tab: Tab = TABS.find(([key]) => key === hash)?.[0] ?? 'drink';
  const view = !log ? 'wait' : !log.me || redo ? 'start' : tab;
  useEffect(() => { setRedo(false); setScene(null); }, [hash]);
  useEffect(() => { scrollTo(0, 0); if (view !== 'drink') { setWon(null); setOpening(false); setPour(null); } }, [view]);
  useEffect(() => { setWon(null); setLast(0); setOpening(false); setPour(null); }, [today]);

  const open = () => {
    if (!log) return;
    const next = openLid(log, sync());
    if (next === log) return;
    update(next); setOpening(true);
  };
  const fill = (p: Pour) => {
    if (!log) return;
    const day = sync(), next = pourIn(log, day, VESSELS.find((v) => v.id === p.id)!.ml);
    if (next === log) return;
    update(next); // 붓는 동안 화면을 떠나도 기록은 남는다
    setLast(dayIn(next, day).ml - dayIn(log, day).ml);
    setPour(p);
    handles(); // 도장 찍는 장면이 끊기지 않게 미리 준비한다
  };
  const poured = () => { setPour(null); setLifts((v) => v + 1); };
  const undo = () => {
    if (!log || !last) return;
    update(unpour(log, sync(), last));
    setLast(0);
  };
  const stamp = (day: string, id: StampId) => {
    if (!log) return false;
    const next = claim(log, day, id), mine = owned(next);
    if (next === log) return false;
    update(next);
    setLast(0);
    setWon(mine.length > owned(log).length ? mine[mine.length - 1].name : null);
    return true;
  };
  const stampToday = (id: StampId) => { const day = sync(); if (stamp(day, id)) { setFresh(day); setScene(id); } };
  const aim = (goal: number) => { if (log?.me) { update(setGoal(log, sync(), clampGoal(goal), log.me.sex)); setLast(0); } };
  const begin = () => {
    if (!log) return;
    update(setGoal(log, todayKey(draft.tz), draft.goal, draft.sex, draft.tz));
    setLast(0);
    setRedo(false);
    location.hash = 'drink';
  };
  const stamped = (played: boolean) => {
    setScene(null);
    setSeals((v) => v + 1);
    if (!played && seal.current) splash(seal.current, 60, 120);
  };

  const d = log ? dayIn(log, today) : { open: false, ml: 0, goal: draft.goal };
  const onTank = view !== 'calendar' && view !== 'stamps';
  return (
    <>
      <header>
        <Brand beat={lifts} onHome={() => setRedo(false)} />
        <div className="head-end">
          {log?.me && view !== 'start' && (
            <nav id="tabs" aria-label="메뉴">
              {TABS.map(([key, label, Icon]) => <a key={key} href={`#${key}`} aria-current={view === key ? 'page' : undefined}><Icon />{label}</a>)}
            </nav>
          )}
          <div className="account">{account}</div>
        </div>
      </header>

      <main id="tank" className="sip" hidden={!onTank}>
        {view === 'wait' && <section className="col" aria-live="polite"><p style={{ fontSize: 18 }}>기록을 불러오고 있어요</p></section>}
        {view === 'start' && <Start draft={draft} onDraft={setDraft} onBegin={begin} />}
        {log && view === 'drink' && (
          <Drink log={log} today={today} tz={tz} onNewDay={sync} opening={opening} pour={pour} last={last} won={won} fresh={fresh === today} seals={seals} seal={seal}
            onOpen={open} onPour={fill} onUndo={undo} onStamp={stampToday} onCalendar={() => { location.hash = 'calendar'; }} />
        )}
        {view !== 'start' && <Bottle ml={d.ml} goal={d.goal} open={d.open} opening={opening} onOpened={() => setOpening(false)} pour={pour} onPoured={poured} />}
      </main>
      {log?.me && view === 'calendar' && (
        <Calendar log={log} today={today} goal={log.me.goal} fresh={fresh} onSeen={() => setFresh(null)} onGoal={aim} onClaim={(day) => stamp(day, favorite(log))}
          onRedo={() => { setDraft({ goal: log.me!.goal, sex: log.me!.sex, tz }); setRedo(true); }} />
      )}
      {log && view === 'stamps' && <Shelf log={log} onUse={(id) => update(setFavorite(log, id))} />}
      {scene && view === 'drink' && <PressScene key={scene} stamp={scene} date={parseDay(today).getDate()} onDone={stamped} />}
      <p className="toast" role="status">{problem && <span>{problem}</span>}</p>
    </>
  );
}
