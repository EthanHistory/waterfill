'use server';

import { auth } from '@clerk/nextjs/server';
import { loadLog, saveChanges } from '@/lib/account';
import type { Changes, Result } from '@/lib/sync';
import type { Log } from '@/lib/record';

/** 로그인한 사람만, 자기 기록만. */
async function asMember<T>(run: (userId: string) => Promise<T>): Promise<Result<T>> {
  try {
    const { userId } = await auth();
    if (!userId) return { ok: false, error: '로그인이 풀렸어요. 새로고침해서 다시 로그인해 주세요' };
    return { ok: true, value: await run(userId) };
  } catch (err) {
    console.error(err);
    return { ok: false, error: '지금은 이 기기에만 저장했어요. 연결되면 다시 저장할게요' };
  }
}

export async function load(): Promise<Result<Log>> { return asMember(loadLog); }
export async function save(changes: Changes): Promise<Result<void>> { return asMember((userId) => saveChanges(userId, changes)); }
