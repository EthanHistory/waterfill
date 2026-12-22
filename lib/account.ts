import 'server-only';
import { cleanDays, cleanMe, type Log } from './record';
import { store } from './store';

/** 한 사람의 모든 기록 */
export async function loadLog(userId: string): Promise<Log> {
  const [member, days] = await Promise.all([store().member(userId), store().days(userId)]);
  return { me: cleanMe(member), days: cleanDays(Object.fromEntries(days.map((d) => [d.day, { open: d.opened, ml: d.ml, goal: d.goal, stamp: d.stamp }]))) };
}

/** 브라우저가 보낸 변경. 무엇이 올지 모르므로 규칙에 맞게 다듬어서 저장한다. */
export async function saveChanges(userId: string, raw: unknown) {
  const v = (raw && typeof raw === 'object' ? raw : {}) as { me?: unknown; days?: unknown };
  const me = cleanMe(v.me), days = Object.entries(cleanDays(v.days));
  // 지구에서 가장 빠른 시간대(UTC+14)에서도 아직 오지 않은 날은 버린다
  const latest = new Date(Date.now() + 14 * 3_600_000).toISOString().slice(0, 10);
  const rows = days.filter(([day]) => day <= latest).map(([day, d]) => ({ user_id: userId, day, opened: d.open, ml: d.ml, goal: d.goal, stamp: d.stamp ?? null }));
  if (me) await store().saveMember({ id: userId, ...me }); // 날짜 기록이 회원을 가리키므로 먼저
  if (rows.length) await store().saveDays(rows);
}
