import { isDay, keyOf, parseDay } from './dates';
import { isZone } from './zones';
import { STAMPS, stampOf, type StampId } from './stamps';

export type Sex = 'f' | 'm';
/** 하루 목표(ml), 성별, 최애 도장, 하루가 바뀌는 시간대(없으면 기기를 따른다) */
export type Me = { goal: number; sex: Sex; stamp: StampId; tz?: string };
/** 뚜껑을 땄는지, 채운 물(ml), 그날의 목표(ml), 받은 도장. 도장은 다 채운 뒤 직접 받아야 생긴다. */
export type Day = { open: boolean; ml: number; goal: number; stamp?: StampId };
export type Log = { me: Me | null; days: Record<string, Day> };

/** 물병에 물을 채우는 그릇 */
export type VesselId = 'cup' | 'bottle' | 'tumbler';
export const VESSELS: { id: VesselId; name: string; ml: number; label: string }[] = [
  { id: 'cup', name: '한 컵', ml: 200, label: '200ml' },
  { id: 'bottle', name: '생수병', ml: 500, label: '500ml' },
  { id: 'tumbler', name: '텀블러', ml: 1000, label: '1L' },
];

/** 한 잔. 목표는 잔 단위로 바꾼다 */
export const CUP = 200;
export const MIN = 3 * CUP, MAX = 12 * CUP;
export const BASE: Record<Sex, number> = { f: 8 * CUP, m: 10 * CUP };

const clamp = (n: unknown, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(Number(n)) || 0));
export const clampGoal = (n: unknown) => clamp(Math.round(Number(n) / CUP) * CUP, MIN, MAX);
export const liters = (ml: number) => `${Number((ml / 1000).toFixed(2))}L`;

export const isFull = (d: Day) => d.ml >= d.goal;
export const dayIn = (log: Log, key: string): Day => log.days[key] ?? { open: false, ml: 0, goal: log.me?.goal ?? BASE.f };
export const total = (log: Log) => Object.values(log.days).filter((d) => d.stamp).length;
export const owned = (log: Log) => { const n = total(log); return STAMPS.filter((s) => n >= s.need); };
export const favorite = (log: Log): StampId => (owned(log).find((s) => s.id === log.me?.stamp) ?? STAMPS[0]).id;

/** 오늘까지 이어 온 날. 오늘을 아직 못 채웠어도 끊긴 것은 아니다. */
export function streak(log: Log, today: string) {
  let n = 0;
  for (const d = parseDay(today); ; d.setDate(d.getDate() - 1)) {
    const key = keyOf(d), e = log.days[key];
    if (e && isFull(e)) n++;
    else if (key !== today) return n;
  }
}

// ---- 하루의 순서: 뚜껑 따기 → 물 채우기 → 도장 받기. 바뀐 것이 없으면 같은 log를 돌려준다
const put = (log: Log, key: string, d: Day): Log => ({ ...log, days: { ...log.days, [key]: d } });

/** 되돌릴 수 없다. */
export function openLid(log: Log, today: string): Log {
  const d = dayIn(log, today);
  return d.open ? log : put(log, today, { ...d, open: true });
}
/** 넘치는 만큼은 버린다. 실제로 들어간 양은 앞뒤의 ml 차이다. */
export function pour(log: Log, today: string, ml: number): Log {
  const d = dayIn(log, today);
  return !d.open || isFull(d) ? log : put(log, today, { ...d, ml: Math.min(d.goal, d.ml + ml) });
}
/** 방금 넣은 물을 뺀다. 도장을 받은 뒤에는 뺄 수 없다. */
export function unpour(log: Log, today: string, ml: number): Log {
  const d = dayIn(log, today);
  return d.stamp || !d.ml ? log : put(log, today, { ...d, ml: Math.max(0, d.ml - ml) });
}
/** 다 채운 날의 도장을 받는다. 하루에 하나, 가진 도장 중에서. */
export function claim(log: Log, key: string, id: StampId): Log {
  const d = dayIn(log, key);
  return d.stamp || !isFull(d) || !owned(log).some((s) => s.id === id) ? log : put(log, key, { ...d, stamp: id });
}

/** 지난 날은 그날의 목표로 남긴다. 오늘 도장을 이미 받았으면 새 목표는 내일부터다. */
export function setGoal(log: Log, today: string, goal: number, sex: Sex, tz = log.me?.tz): Log {
  const me: Me = { goal, sex, stamp: log.me?.stamp ?? 'black', ...(tz ? { tz } : {}) }, d = log.days[today];
  return { me, days: d && !d.stamp ? { ...log.days, [today]: { ...d, goal, ml: Math.min(d.ml, goal) } } : log.days };
}
export function setFavorite(log: Log, id: StampId): Log {
  return !log.me || !owned(log).some((s) => s.id === id) ? log : { ...log, me: { ...log.me, stamp: id } };
}

// ---- 밖에서 온 값(DB, localStorage, 브라우저의 요청)을 규칙에 맞게 다듬는다
type Raw = Record<string, unknown> | null | undefined;
/** 예전에는 목표를 잔 수(3~12)로 적었다 */
const goalOf = (v: unknown) => clampGoal(Number(v) <= 12 ? Number(v) * CUP : v);

export function cleanMe(raw: unknown): Me | null {
  const v = raw as Raw;
  return Number(v?.goal) ? { goal: goalOf(v!.goal), sex: v!.sex === 'm' ? 'm' : 'f', stamp: stampOf(v!.stamp).id, ...(isZone(v!.tz) ? { tz: v!.tz } : {}) } : null;
}
export function cleanDays(raw: unknown): Record<string, Day> {
  const days: Record<string, Day> = {};
  if (!raw || typeof raw !== 'object') return days;
  for (const [k, value] of Object.entries(raw)) {
    const v = value as Raw;
    if (!isDay(k) || !v || typeof v !== 'object') continue;
    // { c, g, s }는 잔으로 적던 때의 기록
    const old = 'c' in v, goal = goalOf(old ? v.g : v.goal), ml = clamp(old ? Number(v.c) * CUP : v.ml, 0, goal), stamp = old ? v.s : v.stamp;
    days[k] = { open: ml > 0 || v.open === true, ml, goal, ...(stamp && ml >= goal ? { stamp: stampOf(stamp).id } : {}) };
  }
  return days;
}
