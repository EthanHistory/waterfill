'use client';

import { useEffect, useEffectEvent, useMemo } from 'react';
import { useNow } from '@/lib/clock';
import { nextDayAt, todayKey } from '@/lib/dates';

/** 고른 시간대의 자정까지 남은 시간. 0이 되면 onEnd로 새 하루를 연다. */
export function Countdown({ tz, onEnd }: { tz: string; onEnd: () => void }) {
  const now = useNow(), today = todayKey(tz, now);
  // 하루에 한 번만 구한다
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const until = useMemo(() => nextDayAt(tz, now), [tz, today]);
  const end = useEffectEvent(onEnd);
  useEffect(() => { end(); }, [today]);
  const left = Math.max(0, Math.ceil((until - now) / 1000)), two = (n: number) => String(n).padStart(2, '0');
  const h = Math.floor(left / 3600), m = Math.floor(left / 60) % 60, s = left % 60;
  return (
    <p id="left" role="timer">
      다음 뚜껑 따기까지
      <time dateTime={`PT${h}H${m}M${s}S`} aria-label={`${h}시간 ${m}분 ${s}초`}>{[...`${two(h)}:${two(m)}:${two(s)}`].map((c, i) => <i key={i} className={c === ':' ? 'c' : undefined} aria-hidden="true">{c}</i>)}</time>
    </p>
  );
}
