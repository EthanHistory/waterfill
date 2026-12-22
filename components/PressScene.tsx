'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { burst, calm } from '@/lib/burst';
import { HANDLE_H, HANDLE_W, handles } from '@/lib/handles';
import type { StampId } from '@/lib/stamps';
import { StampArt } from './art';

/** 오늘 칸에 3D 도장을 쾅 찍는 장면. 누르면 건너뛴다. 3D를 못 쓰면 바로 끝내고 played=false를 알린다. */
export function PressScene({ stamp, date, onDone }: { stamp: StampId; date: number; onDone: (played: boolean) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), shade = useRef<HTMLDivElement>(null), mark = useRef<SVGSVGElement>(null);
  const [phase, setPhase] = useState('');
  const done = useEffectEvent(onDone);
  useEffect(() => {
    if (!handles().ok || calm()) { done(false); return; }
    return handles().press(canvas.current!, shade.current!, stamp, {
      swing: () => burst(mark.current!, { size: 120, swoosh: true }),
      hit: () => { setPhase('hit'); navigator.vibrate?.(18); },
      bye: () => setPhase('hit bye'),
      end: () => done(true),
    });
  }, [stamp]);
  return (
    <div id="press" className={phase} aria-hidden="true" onClick={() => onDone(true)}>
      <div id="leaf">
        <b>{date}</b>
        <StampArt ref={mark} stamp={stamp} />
        <div className="shade" ref={shade} />
        <canvas ref={canvas} width={HANDLE_W} height={HANDLE_H} />
      </div>
    </div>
  );
}
