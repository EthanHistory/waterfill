/** 날짜는 사용하는 사람의 기기 시간으로 정한 YYYY-MM-DD 문자열이다. */
const pad = (n: number) => String(n).padStart(2, '0');
export const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayKey = () => keyOf(new Date());

export function parseDay(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export const isDay = (s: string) => /^\d{4}-\d\d-\d\d$/.test(s) && keyOf(parseDay(s)) === s;

export function formatDay(key: string) {
  const d = parseDay(key);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${'일월화수목금토'[d.getDay()]}요일`;
}
