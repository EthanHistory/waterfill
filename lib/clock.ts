import { useEffect, useState } from 'react';

/** 1초마다 새로 알려주는 지금(ms). 초가 바뀌는 순간에 맞추고, 탭이 돌아오면 바로 따라잡는다. */
export function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => { clearTimeout(timer); const t = Date.now(); setNow(t); timer = setTimeout(tick, 1005 - (t % 1000)); };
    tick();
    document.addEventListener('visibilitychange', tick);
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', tick); };
  }, []);
  return now;
}
