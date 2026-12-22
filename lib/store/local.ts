import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { DayRow, MemberRow, Store } from './index';

type Db = { members: MemberRow[]; days: DayRow[] };

const dir = path.join(process.cwd(), '.data');
const file = path.join(dir, 'db.json');

async function load(): Promise<Db> {
  try {
    return JSON.parse(await readFile(file, 'utf8')) as Db;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return { members: [], days: [] };
    throw err;
  }
}

// 한 번에 하나씩 쓴다. 개발 서버가 코드를 다시 읽어도 순서를 지킨다
const g = globalThis as { __waterWrites?: Promise<unknown> };
function change(fn: (db: Db) => void): Promise<void> {
  const next = (g.__waterWrites ?? Promise.resolve()).catch(() => {}).then(async () => {
    const db = await load();
    fn(db);
    await mkdir(dir, { recursive: true });
    await writeFile(`${file}.tmp`, JSON.stringify(db, null, 2));
    await rename(`${file}.tmp`, file);
  });
  g.__waterWrites = next;
  return next;
}

export const localStore: Store = {
  member: async (id) => (await load()).members.find((m) => m.id === id) ?? null,
  days: async (userId) => (await load()).days.filter((d) => d.user_id === userId),
  saveMember: (row) => change((db) => { db.members = [...db.members.filter((m) => m.id !== row.id), row]; }),
  saveDays: (rows) => change((db) => {
    db.days = [...db.days.filter((d) => !rows.some((r) => r.user_id === d.user_id && r.day === d.day)), ...rows];
  }),
};
