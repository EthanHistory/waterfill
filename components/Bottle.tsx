'use client';

import { useEffect, useEffectEvent, useRef } from 'react';
import { CUP, type VesselId } from '@/lib/record';
import { Sea } from '@/lib/sea';
import { lipOf, spillAt, vessels, VIEW } from '@/lib/vessels';

/** 어떤 그릇으로 붓는지, 그 그릇의 버튼 그림이 화면 어디에 있는지 */
export type Pour = { id: VesselId; from: DOMRect };
type Props = {
  ml: number; goal: number;
  /** 첫 화면: 바다 친구들이 헤엄친다 */
  hero?: boolean;
  open?: boolean;
  /** 지금 막 뚜껑을 따는 중 */
  opening?: boolean; onOpened?: () => void;
  pour?: Pour | null; onPoured?: () => void;
};

const HALF = 1.15; // 날아다니는 그릇 그림이 담는 높이의 절반
const FLY = 620, BACK = 460, SETTLE = 640; // SETTLE: 물줄기의 꼬리가 바닥까지 떨어지는 시간
const FLOW: Record<VesselId, number> = { cup: 800, bottle: 1250, tumbler: 1700 };
const ease = (t: number) => { const v = Math.min(1, Math.max(0, t)); return v * v * (3 - 2 * v); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** 마신 만큼 차오르는 3D 물병. 병은 lib/sea.ts가, 물을 붓는 그릇은 lib/vessels.ts가 그린다. */
export function Bottle({ ml, goal, hero = false, open = false, opening = false, onOpened, pour = null, onPoured }: Props) {
  const stage = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), hand = useRef<HTMLCanvasElement>(null), sea = useRef<Sea | null>(null);
  const opened = useEffectEvent(() => onOpened?.()), poured = useEffectEvent(() => onPoured?.());

  useEffect(() => {
    const s = sea.current = new Sea(stage.current!, canvas.current!, hero);
    return () => { s.dispose(); sea.current = null; };
  }, [hero]);
  useEffect(() => { sea.current?.setLid(open, opening, opening ? opened : undefined); }, [open, opening, hero]);

  // 버튼에서 날아와 기울여 붓고 돌아간다
  useEffect(() => {
    const s = sea.current, cv = hand.current;
    if (!pour || !s || !cv) return;
    if (!s.ok || !vessels().ok || matchMedia('(prefers-reduced-motion: reduce)').matches) { poured(); return; }
    const { id, from } = pour, lip = s.mouth(), box = stage.current!.getBoundingClientRect();
    const size = lip.scale * HALF * 2, spill = spillAt(id), full = 2.12, ms = FLOW[id];
    const home = { x: from.left + from.width / 2 - box.left, y: from.top + from.height / 2 - box.top, k: (from.height / (VIEW * 2)) / lip.scale };
    cv.width = cv.height = Math.min(760, Math.round(size * Math.min(2, devicePixelRatio || 1)));
    cv.style.width = cv.style.height = `${size}px`;
    s.pour(ml / goal, FLY, ms);
    const start = performance.now(), end = FLY + ms;
    let raf = 0;
    const step = (now: number) => {
      const t = Math.max(0, now - start);
      if (t >= end + SETTLE) { s.stopPour(); poured(); return; }
      const go = ease(t / FLY), back = ease((t - end) / BACK), p = (t - FLY) / ms;
      const lean = t < FLY ? spill * ease((t - FLY * 0.35) / (FLY * 0.65)) : mix(mix(spill, full, Math.min(1, p) ** 0.8), 0.5, back);
      // 주둥이가 병 입구 위에 머물도록 그릇의 가운데를 옮긴다
      const o = lipOf(id, lean), at = { x: lip.x - o.x * lip.scale, y: lip.y + o.y * lip.scale };
      const x = mix(home.x, at.x, go) - back * size * 0.3, y = mix(home.y, at.y, go) - Math.sin(go * Math.PI) * size * 0.16 - back * size * 0.14;
      cv.style.transform = `translate(${x - size / 2}px,${y - size / 2}px) scale(${mix(home.k, 1, go)})`;
      cv.style.opacity = String(1 - back);
      vessels().paint(cv, id, { lean, yaw: mix(0.35, 0, go), lid: id === 'bottle' && t < FLY * 0.3, half: HALF, spent: Math.min(1, Math.max(0, p)) });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); s.stopPour(); };
    // ml과 goal은 붓기 시작할 때의 값이면 된다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pour]);
  useEffect(() => { sea.current?.set(ml / CUP, goal / CUP); }, [ml, goal, hero]);

  return (
    <div id="stage" ref={stage}>
      <canvas ref={canvas} role="img" aria-label={hero ? '투명한 물병과 그 둘레를 헤엄치는 고래, 열대어, 거북' : `물이 ${Math.round((ml / goal) * 100)}% 찬 투명한 물병`} />
      {pour && <canvas ref={hand} className="hand" aria-hidden="true" />}
    </div>
  );
}
