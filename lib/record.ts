import { isDay, keyOf, parseDay } from './dates';
import { STAMPS, stampOf, type StampId } from './stamps';

export type Sex = 'f' | 'm';
/** 하루 목표, 성별, 쓰고 있는 도장 */
export type Me = { goal: number; sex: Sex; stamp: StampId };
/** c: 마신 잔, g: 그날의 목표, s: 찍은 도장 (다 마신 날에만) */
export type Day = { c: number; g: number; s?: StampId };
export type Log = { me: Me | null; days: Record<string, Day> };

export const MIN = 3, MAX = 12;
export const BASE: Record<Sex, number> = { f: 8, m: 10 };

const clamp = (n: unknown, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(Number(n)) || 0));
export const clampGoal = (n: unknown) => clamp(n, MIN, MAX);
const entry = (c: number, g: number, s: unknown): Day => (c >= g ? { c, g, s: stampOf(s).id } : { c, g });

export const isFull = (d: Day) => d.c >= d.g;
export const dayIn = (log: Log, key: string): Day => log.days[key] ?? { c: 0, g: log.me?.goal ?? BASE.f };
export const total = (log: Log) => Object.values(log.days).filter(isFull).length;
export const owned = (log: Log) => { const n = total(log); return STAMPS.filter((s) => n >= s.need); };
export const nextStamp = (log: Log) => { const n = total(log); return STAMPS.find((s) => s.need > n); };
export const inUse = (log: Log): StampId => (owned(log).find((s) => s.id === log.me?.stamp) ?? STAMPS[0]).id;

/** 오늘까지 이어 온 날. 오늘을 아직 못 채웠어도 끊긴 것은 아니다. */
export function streak(log: Log, today: string) {
  let n = 0;
  for (const d = parseDay(today); ; d.setDate(d.getDate() - 1)) {
    const key = keyOf(d), e = log.days[key];
    if (e && isFull(e)) n++;
    else if (key !== today) return n;
  }
}

/** 오늘 n잔을 더하거나 뺀다. 바뀐 것이 없으면 같은 log를 돌려준다. */
export function drink(log: Log, today: string, n: number): Log {
  const d = dayIn(log, today), c = clamp(d.c + n, 0, d.g);
  return c === d.c ? log : { ...log, days: { ...log.days, [today]: entry(c, d.g, inUse(log)) } };
}

/** 지난 날의 도장은 그날의 목표로 남기고, 오늘부터 새 목표를 쓴다. */
export function setGoal(log: Log, today: string, goal: number, sex: Sex): Log {
  const me: Me = { goal, sex, stamp: log.me?.stamp ?? 'black' }, d = log.days[today];
  const days = d ? { ...log.days, [today]: entry(Math.min(d.c, goal), goal, d.s ?? inUse({ ...log, me })) } : log.days;
  return { me, days };
}

/** 쓸 도장을 고른다. restamp면 이미 찍힌 오늘 도장도 바꿔 찍는다. */
export function pickStamp(log: Log, today: string, id: StampId, restamp: boolean): Log {
  if (!log.me || !owned(log).some((s) => s.id === id)) return log;
  const d = dayIn(log, today);
  const days = restamp && isFull(d) ? { ...log.days, [today]: { ...d, s: id } } : log.days;
  return { me: { ...log.me, stamp: id }, days };
}

// ---- 밖에서 온 값(DB, localStorage, 브라우저의 요청)을 규칙에 맞게 다듬는다
type Raw = Record<string, unknown> | null | undefined;
export function cleanMe(raw: unknown): Me | null {
  const v = raw as Raw;
  return Number(v?.goal) ? { goal: clampGoal(v!.goal), sex: v!.sex === 'm' ? 'm' : 'f', stamp: stampOf(v!.stamp).id } : null;
}
export function cleanDays(raw: unknown): Record<string, Day> {
  const days: Record<string, Day> = {};
  if (!raw || typeof raw !== 'object') return days;
  for (const [k, value] of Object.entries(raw)) {
    const v = value as Raw;
    if (!isDay(k) || !v) continue;
    const g = clampGoal(v.g);
    days[k] = entry(clamp(v.c, 0, g), g, v.s);
  }
  return days;
}
