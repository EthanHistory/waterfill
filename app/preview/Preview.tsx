'use client';

import { useState } from 'react';
import { App } from '@/components/App';
import { Landing } from '@/components/Landing';
import type { Log } from '@/lib/record';
import type { Actions } from '@/lib/sync';

/** 서버 대신 메모리에 저장한다. 새로고침하면 처음으로 돌아간다. /preview?fail 은 저장이 실패하는 모습. */
export function Preview({ fail }: { fail: boolean }) {
  const [open, setOpen] = useState(false);
  const [actions] = useState<Actions>(() => {
    let log: Log = { me: null, days: {} };
    return {
      load: async () => ({ ok: true, value: log }),
      save: async (c) => {
        await new Promise((done) => setTimeout(done, 300));
        if (fail) return { ok: false, error: '지금은 이 기기에만 저장했어요. 연결되면 다시 저장할게요' };
        log = { me: c.me ?? log.me, days: { ...log.days, ...c.days } };
        return { ok: true, value: undefined };
      },
    };
  });
  const [empty] = useState<Log>({ me: null, days: {} });
  return open
    ? <App userId="preview" saved={empty} actions={actions} account={<span />} />
    : <Landing><button type="button" className="main big" data-fx="splash" onClick={() => setOpen(true)}>로그인하고 시작하기</button></Landing>;
}
