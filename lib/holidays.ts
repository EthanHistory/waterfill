import { keyOf } from './dates';

export type HolidayIcon = 'sunrise' | 'pouch' | 'flag' | 'helmet' | 'balloon' | 'lantern' | 'flower' | 'scale' | 'moon' | 'hangul' | 'tree' | 'ballot';
export type Holiday = { name: string; icon: HolidayIcon };

/** 음력 명절의 양력 날짜: 설날, 부처님오신날, 추석. 한국 음력(dangi)으로 미리 계산한 값이다. */
const LUNAR: Record<number, [string, string, string]> = {
  2024: ['02-10', '05-15', '09-17'], 2025: ['01-29', '05-05', '10-06'], 2026: ['02-17', '05-24', '09-25'], 2027: ['02-07', '05-13', '09-15'],
  2028: ['01-27', '05-02', '10-03'], 2029: ['02-13', '05-20', '09-22'], 2030: ['02-03', '05-09', '09-12'], 2031: ['01-23', '05-28', '10-01'],
  2032: ['02-11', '05-16', '09-19'], 2033: ['01-31', '05-06', '09-08'], 2034: ['02-19', '05-25', '09-27'], 2035: ['02-08', '05-15', '09-16'],
  2036: ['01-28', '05-03', '10-04'], 2037: ['02-15', '05-22', '09-24'], 2038: ['02-04', '05-11', '09-13'], 2039: ['01-24', '04-30', '10-02'], 2040: ['02-12', '05-18', '09-21'],
};
/** 선거일과 임시공휴일은 규칙으로 구할 수 없다. 새로 정해지면 여기에 더한다. */
const EXTRA: Record<string, Holiday> = { '2026-06-03': { name: '지방선거일', icon: 'ballot' }, '2028-04-12': { name: '국회의원선거일', icon: 'ballot' } };

const cache = new Map<number, Map<string, Holiday[]>>();

/** 그해의 공휴일. 「관공서의 공휴일에 관한 규정」의 대체공휴일까지 넣는다. */
export function holidaysOf(year: number): Map<string, Holiday[]> {
  const old = cache.get(year);
  if (old) return old;
  const all = new Map<string, Holiday[]>();
  const add = (key: string, h: Holiday) => all.set(key, [...(all.get(key) ?? []), h]);
  const shift = (key: string, n: number) => { const [y, m, d] = key.split('-').map(Number); return keyOf(new Date(y, m - 1, d + n)); };
  const week = (key: string) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d).getDay(); };
  // 하루짜리(토·일이나 다른 공휴일과 겹치면 대체)와 사흘짜리(일요일이나 다른 공휴일과 겹치면 대체)
  const single: string[] = [], triple: string[] = [];
  const day = (date: string, name: string, icon: HolidayIcon, moves = true) => { const key = `${year}-${date}`; add(key, { name, icon }); if (moves) single.push(key); };

  day('01-01', '새해 첫날', 'sunrise', false);
  day('03-01', '삼일절', 'flag');
  if (year >= 2026) day('05-01', '노동절', 'helmet');
  day('05-05', '어린이날', 'balloon');
  day('06-06', '현충일', 'flower', false);
  if (year >= 2026) day('07-17', '제헌절', 'scale');
  day('08-15', '광복절', 'flag');
  day('10-03', '개천절', 'flag');
  day('10-09', '한글날', 'hangul');
  day('12-25', '크리스마스', 'tree');
  const lunar = LUNAR[year];
  if (lunar) {
    day(lunar[1], '부처님오신날', 'lantern');
    for (const [date, name, icon] of [[lunar[0], '설날', 'pouch'], [lunar[2], '추석', 'moon']] as const) {
      for (const n of [-1, 0, 1]) add(shift(`${year}-${date}`, n), { name: n ? `${name} 연휴` : name, icon });
      triple.push(`${year}-${date}`);
    }
  }
  for (const [key, h] of Object.entries(EXTRA)) if (key.startsWith(`${year}-`)) add(key, h);

  if (year >= 2024) {
    const free = (key: string) => { let k = shift(key, 1); while (all.has(k) || week(k) % 6 === 0) k = shift(k, 1); return k; };
    const subs: { from: string; h: Holiday }[] = [];
    for (const mid of triple) {
      const three = [-1, 0, 1].map((n) => shift(mid, n));
      if (three.some((k) => week(k) === 0 || all.get(k)!.length > 1)) subs.push({ from: three[2], h: all.get(mid)!.find((h) => h.icon === 'pouch' || h.icon === 'moon')! });
    }
    const spent = new Set(triple.flatMap((mid) => [-1, 0, 1].map((n) => shift(mid, n))));
    for (const key of new Set(single)) if (!spent.has(key) && (week(key) % 6 === 0 || all.get(key)!.length > 1)) subs.push({ from: key, h: all.get(key)![0] });
    for (const { from, h } of subs.sort((a, b) => (a.from < b.from ? -1 : 1))) add(free(from), { name: `대체공휴일(${h.name})`, icon: h.icon });
  }
  cache.set(year, all);
  return all;
}
export const holidayOf = (key: string) => holidaysOf(Number(key.slice(0, 4))).get(key);

/** 한 달의 공휴일을 이어진 연휴끼리 묶는다: 2월 6일~8일 설날 */
export function monthHolidays(days: string[]) {
  const rows: { from: number; to: number; name: string; icon: HolidayIcon }[] = [];
  days.forEach((key, i) => {
    for (const h of holidayOf(key) ?? []) {
      const name = h.name.replace(' 연휴', ''), last = rows.find((r) => r.name === name && r.to === i);
      if (last) last.to = i + 1; else rows.push({ from: i + 1, to: i + 1, name, icon: h.icon });
    }
  });
  return rows;
}
