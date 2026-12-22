/** 날짜는 사용하는 사람이 고른 시간대로 정한 YYYY-MM-DD 문자열이다. Date는 달력 계산에만 쓴다. */
const pad = (n: number) => String(n).padStart(2, '0');
export const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const clocks = new Map<string, Intl.DateTimeFormat>();
/** tz에서 at(기본은 지금)이 며칠인지 */
export function todayKey(tz: string, at = Date.now()) {
  let f = clocks.get(tz);
  if (!f) clocks.set(tz, f = new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }));
  const p = Object.fromEntries(f.formatToParts(at).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}
/** tz에서 다음 날이 시작되는 순간(ms). 서머타임으로 하루가 23시간이나 25시간인 날도 맞다. */
export function nextDayAt(tz: string, now = Date.now()) {
  const today = todayKey(tz, now);
  let lo = Math.floor(now / 1000), hi = lo + 26 * 3600;
  while (hi - lo > 1) { const mid = Math.floor((lo + hi) / 2); if (todayKey(tz, mid * 1000) > today) hi = mid; else lo = mid; }
  return hi * 1000;
}

export function parseDay(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export const isDay = (s: string) => /^\d{4}-\d\d-\d\d$/.test(s) && keyOf(parseDay(s)) === s;

export function formatDay(key: string) {
  const d = parseDay(key);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${'일월화수목금토'[d.getDay()]}요일`;
}
