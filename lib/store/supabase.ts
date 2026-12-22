import type { DayRow, MemberRow, Store } from './index';

/** 서버에서만 secret key로 부른다. 오류에 응답 내용이나 키를 담지 않는다. */
async function rest<T = void>(path: string, init: RequestInit = {}): Promise<T> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error('SUPABASE_URL과 SUPABASE_SECRET_KEY를 채워 주세요');
  const res = await fetch(`${url.replace(/\/$/, '')}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: key, 'Content-Type': 'application/json', ...init.headers },
    signal: AbortSignal.timeout(15_000),
    cache: 'no-store',
  });
  if (!res.ok) {
    const { code } = (await res.json().catch(() => ({}))) as { code?: string };
    // 테이블이나 칸이 없다
    if (code && ['PGRST205', 'PGRST204', '42703'].includes(code)) throw new Error('DB 초기 설정이 필요해요. supabase/migrations 를 적용해 주세요');
    throw new Error(`저장소 요청에 실패했어요 (${res.status})`);
  }
  const body = await res.text();
  return (body ? JSON.parse(body) : undefined) as T;
}

const eq = (v: string) => `eq.${encodeURIComponent(v)}`;
const upsert = (table: string, rows: object) =>
  rest(table, { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(rows) });

export const supabaseStore: Store = {
  member: async (id) => (await rest<MemberRow[]>(`water_members?select=id,goal,sex,stamp,tz&id=${eq(id)}`))[0] ?? null,
  days: async (userId) => {
    // API는 한 번에 최대 1000줄을 준다
    const all: DayRow[] = [];
    for (let page: DayRow[]; ; ) {
      page = await rest<DayRow[]>(`water_days?select=user_id,day,opened,ml,goal,stamp&user_id=${eq(userId)}&order=day&limit=1000&offset=${all.length}`);
      all.push(...page);
      if (page.length < 1000) return all;
    }
  },
  saveMember: (row) => upsert('water_members', row),
  saveDays: (rows) => upsert('water_days', rows),
};
