import 'server-only';
import { localStore } from './local';
import { supabaseStore } from './supabase';

export type MemberRow = { id: string; goal: number; sex: string; stamp: string; tz?: string | null };
export type DayRow = { user_id: string; day: string; opened: boolean; ml: number; goal: number; stamp: string | null };

export type Store = {
  member(id: string): Promise<MemberRow | null>;
  days(userId: string): Promise<DayRow[]>;
  saveMember(row: MemberRow): Promise<void>;
  /** 같은 날이 이미 있으면 바꾼다 */
  saveDays(rows: DayRow[]): Promise<void>;
};

/** local은 개발용이다: 배포한 서버에서는 다시 시작할 때마다 파일이 사라진다. */
export function store(): Store {
  return process.env.DATA_STORE === 'local' && process.env.NODE_ENV !== 'production' ? localStore : supabaseStore;
}
