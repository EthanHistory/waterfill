'use client';

import { useEffect, useRef } from 'react';
import { Sea } from '@/lib/sea';

/** 마신 만큼 차오르는 3D 물병. 그리는 일은 lib/sea.ts가 맡는다. */
export function Bottle({ cups, goal }: { cups: number; goal: number }) {
  const stage = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), sea = useRef<Sea | null>(null);
  useEffect(() => {
    const s = sea.current = new Sea(stage.current!, canvas.current!);
    return () => { s.dispose(); sea.current = null; };
  }, []);
  useEffect(() => { sea.current?.set(cups, goal); }, [cups, goal]);
  return (
    <div id="stage" ref={stage}>
      <canvas ref={canvas} role="img" aria-label="마신 만큼 물이 차오르는 투명한 물병과 그 둘레를 헤엄치는 고래, 열대어, 거북" />
    </div>
  );
}
