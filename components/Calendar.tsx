'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { formatDay, keyOf, parseDay } from '@/lib/dates';
import { holidayOf, monthHolidays } from '@/lib/holidays';
import { CUP, dayIn, isFull, liters, streak, type Log } from '@/lib/record';
import { splash } from '@/lib/splash';
import { stampOf } from '@/lib/stamps';
import { ArrowIcon, Cup, StampArt } from './art';
import { Goal } from './Goal';
import { HolidayMark } from './HolidayMark';
import { PopText } from './PopText';
import { DayFact } from './Why';

type Props = {
  log: Log; today: string; goal: number;
  /** 방금 도장을 받은 날. 달력을 열 때 한 번만 찍는 움직임을 보여준다 */
  fresh: string | null; onSeen: () => void;
  onGoal: (goal: number) => void; onRedo: () => void;
  /** 다 채우고 받지 않은 도장을 받는다 */
  onClaim: (day: string) => void;
};

export function Calendar({ log, today, goal, fresh, onSeen, onGoal, onRedo, onClaim }: Props) {
  // null은 오늘과 이번 달: 자정이 지나면 저절로 따라간다
  const [chosen, setChosen] = useState<string | null>(null);
  const [back, setBack] = useState(0);
  const [inked, setInked] = useState(fresh);
  const inkedArt = useRef<SVGSVGElement>(null);
  const seen = useEffectEvent(onSeen);
  useEffect(() => {
    if (!inked) return;
    const frame = requestAnimationFrame(() => {
      const el = inkedArt.current;
      if (el) splash(el, Math.max(40, el.clientWidth * 0.62), 420); // 도장이 내려앉는 순간
      seen();
    });
    return () => cancelAnimationFrame(frame);
  }, [inked]);

  const now = parseDay(today), first = new Date(now.getFullYear(), now.getMonth() - back, 1);
  const y = first.getFullYear(), m = first.getMonth(), lead = first.getDay(), count = new Date(y, m + 1, 0).getDate();
  const days = Array.from({ length: count }, (_, i) => keyOf(new Date(y, m, i + 1)));
  const picked = chosen ?? today, one = dayIn(log, picked);
  const rest = monthHolidays(days), off = holidayOf(picked);
  const turn = (n: number) => { setBack(back + n); setInked(null); };
  const blank = (n: number, side: string) => Array.from({ length: n }, (_, i) => <em key={side + i} aria-hidden="true" />);

  return (
    <main id="calendar">
      <section className="month" aria-label="월별 기록">
        <div className="bar">
          <h1><small>{y}</small><PopText>{`${m + 1}월`}</PopText></h1>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="sq" aria-label="이전 달" onClick={() => turn(1)}><ArrowIcon back /></button>
            <button type="button" className="sq" aria-label="다음 달" disabled={back === 0} onClick={() => turn(-1)}><ArrowIcon /></button>
          </div>
        </div>
        <div className="week" aria-hidden="true">{[...'일월화수목금토'].map((d) => <span key={d}>{d}</span>)}</div>
        <div id="days">
          {blank(lead, 'a')}
          {days.map((k, i) => {
            const n = i + 1, e = dayIn(log, k), later = k > today, done = !later && !!e.stamp, holiday = holidayOf(k);
            const label = [`${m + 1}월 ${n}일`, k === today && '오늘', ...(holiday ?? []).map((h) => h.name), !later && `${liters(e.goal)} 중 ${liters(e.ml)}`, done && `${stampOf(e.stamp).name} 도장`].filter(Boolean).join(', ');
            return (
              <button key={k} type="button" aria-label={label} aria-pressed={k === picked} title={holiday?.map((h) => h.name).join(', ')} className={[k === today && 'now', (holiday || (lead + i) % 7 === 0) && 'red'].filter(Boolean).join(' ') || undefined} disabled={later}
                onClick={() => setChosen(k === today ? null : k)}>
                {!later && !done && e.ml > 0 && <i style={{ height: `${Math.round((e.ml / e.goal) * 62)}%` }} />}
                {done && <StampArt ref={k === inked ? inkedArt : undefined} stamp={stampOf(e.stamp).id} className={k === inked ? 'fresh' : undefined} aria-hidden="true" style={{ rotate: `${((n * 37) % 17) - 8}deg` }} />}
                <span>{n}</span>
                {holiday && <HolidayMark icon={holiday[0].icon} className="holi" />}
              </button>
            );
          })}
          {blank((7 - ((lead + count) % 7)) % 7, 'z')}
        </div>
        {rest.length > 0 && (
          <ul className="rest" aria-label="이달의 공휴일">
            {rest.map((r) => <li key={r.name + r.from}><HolidayMark icon={r.icon} /><b>{r.from}{r.to > r.from && `~${r.to}`}일</b>{r.name}</li>)}
          </ul>
        )}
      </section>
      <aside className="side" aria-label="요약">
        <div className="sum">
          <div>이달의 도장<strong><PopText>{`${days.filter((k) => k <= today && dayIn(log, k).stamp).length}개`}</PopText></strong></div>
          <div>이어 온 날<strong><PopText>{`${streak(log, today)}일`}</PopText></strong></div>
        </div>
        <div id="one" aria-live="polite">
          <div>
            <h2><PopText>{formatDay(picked) + (picked === today ? ', 오늘' : '')}</PopText></h2>
            {off && <p className="off">{off.map((h) => h.name).join(', ')}</p>}
            <p>{isFull(one) ? `${liters(one.goal)}를 다 마셨어요` : one.ml ? `${liters(one.goal)} 중 ${liters(one.ml)} 마셨어요` : '아직 기록이 없어요'}</p>
          </div>
          <div id="cups" key={picked} aria-hidden="true">
            {Array.from({ length: one.goal / CUP }, (_, i) => <Cup key={i} full={(i + 1) * CUP <= one.ml} style={{ '--i': i } as React.CSSProperties} />)}
          </div>
          {isFull(one) && !one.stamp && <button type="button" className="main" onClick={() => { onClaim(picked); setInked(picked); }}>도장 받기</button>}
          {one.stamp && <DayFact key={`why${picked}`} day={picked} />}
        </div>
        <Goal goal={goal} onChange={onGoal} />
        <div style={{ display: 'grid', gap: 6 }}>
          <button type="button" id="again" onClick={onRedo}>목표와 시간대 다시 정하기</button>
          <p className="fine">기록은 내 계정에 저장돼서 다른 기기에서도 이어져요.</p>
        </div>
      </aside>
    </main>
  );
}
