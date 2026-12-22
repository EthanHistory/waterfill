'use client';

import { useEffect, useRef } from 'react';
import { HANDLE_H, HANDLE_W, handles } from '@/lib/handles';
import { inUse, isFull, nextStamp, owned, total, type Log } from '@/lib/record';
import { STAMPS, type Stamp, type StampId } from '@/lib/stamps';
import { StampArt } from './art';

const KEYS: Record<string, [number, number]> = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, -0.2], ArrowDown: [0, 0.2] };

/** 끌면 돌아가고 누르면 뒤집히는 3D 도장 */
function Spin({ stamp: { id, name } }: { stamp: Stamp }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ at: [number, number] | null; far: number }>({ at: null, far: 0 });
  useEffect(() => handles().show(id, canvas.current!), [id]);
  const drop = () => { drag.current.at = null; };
  return (
    <button type="button" className="spin" data-fx="none" aria-label={`${name} 도장 돌려보기. 누르면 뒤집히고 화살표 키로 돌아가요`}
      onPointerDown={(e) => { if (e.button) return; drag.current = { at: [e.clientX, e.clientY], far: 0 }; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d.at) return;
        const dx = e.clientX - d.at[0], dy = e.clientY - d.at[1];
        d.at = [e.clientX, e.clientY]; d.far += Math.abs(dx) + Math.abs(dy);
        handles().turn(id, dx * 0.012, dy * 0.012);
      }}
      onPointerUp={drop} onPointerCancel={drop}
      onClick={() => { if (drag.current.far < 6) handles().flip(id); drag.current.far = 0; }}
      onKeyDown={(e) => { const v = KEYS[e.key]; if (v) { e.preventDefault(); handles().turn(id, ...v); } }}>
      <canvas ref={canvas} width={HANDLE_W} height={HANDLE_H} />
    </button>
  );
}

/** 도장함. 기록을 읽은 뒤에만 그리므로 항상 브라우저에서 돈다. */
export function Shelf({ log, onUse }: { log: Log; onUse: (id: StampId) => void }) {
  const mine = owned(log), n = total(log), next = nextStamp(log), using = inUse(log), can3d = handles().ok;
  return (
    <main id="stamps">
      <div>
        <h1>도장함</h1>
        <p>지금까지 도장을 {n}개 모았어요. {next ? `${next.name} 도장까지 ${next.need - n}개 남았어요.` : '모든 도장을 다 얻었어요.'}</p>
        {can3d && <p className="fine" style={{ marginTop: 6 }}>도장을 끌면 돌아가고, 누르면 바닥에 새긴 그림이 보여요.</p>}
      </div>
      <div id="shelf">
        {STAMPS.map((s) => {
          const has = mine.includes(s), on = s.id === using;
          return (
            <section key={s.id} className={['card', !has && 'off', on && 'on'].filter(Boolean).join(' ')}>
              <div className="show">
                {can3d && <Spin stamp={s} />}
                <StampArt stamp={s.id} className="print" role="img" aria-label="찍은 모습" />
              </div>
              <div>
                <h2>{s.name}</h2>
                <p>{has ? `${Object.values(log.days).filter((d) => isFull(d) && d.s === s.id).length}번 찍었어요` : `도장 ${s.need}개를 모으면 열려요`}</p>
              </div>
              <div className="foot">
                {has
                  ? <button type="button" className="main" disabled={on} onClick={() => onUse(s.id)}>{on ? '쓰고 있어요' : '이 도장 쓰기'}</button>
                  : <><i><b style={{ width: `${(n / s.need) * 100}%` }} /></i><p>{n} / {s.need}</p></>}
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
