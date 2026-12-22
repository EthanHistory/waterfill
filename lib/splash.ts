/**
 * 누를 때 나오는 물 효과. 작은 버튼은 손으로 그린 듯한 잔물결(ripple),
 * 중요한 순간은 왕관처럼 솟는 물과 포물선으로 떨어지는 물방울(splash).
 */
type Spot = Element | { x: number; y: number };
/** 그리는 함수. t는 시작한 뒤의 ms이고, 원점은 누른 자리다 */
type Play = { x: number; y: number; start: number; life: number; draw: (c: CanvasRenderingContext2D, t: number) => void };

const INK = '#1238d6', PALE = '#a9c8ff', PAPER = '#fff';
const TAU = Math.PI * 2;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const out = (v: number) => 1 - (1 - clamp(v)) ** 3;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- 모양. 파란 버튼 위에서도 보이도록 모두 흰 테두리를 두른다

/** 살짝 울퉁불퉁한 고리. 퍼질수록 가늘어진다. flat이 작을수록 옆에서 본 수면처럼 납작하다 */
function makeRing(radius: number, delay: number, life: number, flat = 1) {
  const a = rnd(0, TAU), b = rnd(0, TAU), turn = rnd(-0.3, 0.3);
  return (c: CanvasRenderingContext2D, t: number) => {
    const p = (t - delay) / life;
    if (p <= 0 || p >= 1) return;
    const r = radius * (0.18 + 0.82 * out(p)), width = Math.max(0, radius * 0.13 * (1 - p) ** 0.8);
    c.beginPath();
    for (let i = 0; i <= 40; i++) {
      const s = (i / 40) * TAU, k = r * (1 + 0.03 * Math.sin(s * 3 + a) + 0.018 * Math.sin(s * 5 + b));
      const x = Math.cos(s + turn) * k, y = Math.sin(s + turn) * k * flat;
      if (i) c.lineTo(x, y); else c.moveTo(x, y);
    }
    c.closePath();
    c.lineWidth = width + 3 * (1 - p); c.strokeStyle = PAPER; c.stroke();
    c.lineWidth = width; c.strokeStyle = INK; c.stroke();
  };
}

/** 물 왕관: 벌어지며 솟았다가 가라앉는다. 뒤쪽 벽은 옅게, 앞쪽 벽은 짙게 */
function makeCrown(size: number, life: number) {
  const N = 9, spikes = Array.from({ length: N }, () => rnd(0.8, 1.2)), turn = rnd(0, TAU / N);
  return (c: CanvasRenderingContext2D, t: number) => {
    const p = t / life;
    if (p <= 0 || p >= 1) return;
    const base = size * (0.3 + 0.42 * out(p)), rim = base * (1.12 + 0.3 * p), tall = size * 0.95 * Math.sin(Math.PI * p ** 0.62);
    const edge = (a: number, r: number, up: number) => [Math.cos(a) * r, Math.sin(a) * r * 0.32 - up] as const;
    const wall = (from: number, fill: string) => {
      c.beginPath();
      for (let i = 0; i <= 48; i++) {
        const a = from + (i / 48) * Math.PI, w = ((((a + turn) / TAU) * N) % N + N) % N, k = Math.floor(w);
        const peak = (0.5 - 0.5 * Math.cos((w - k) * TAU)) ** 2.4 * spikes[k];
        const [x, y] = edge(a, rim * (1 + 0.1 * peak), tall * (0.42 + 0.58 * peak));
        if (i) c.lineTo(x, y); else c.moveTo(x, y);
      }
      for (let i = 24; i >= 0; i--) c.lineTo(...edge(from + (i / 24) * Math.PI, base, 0));
      c.closePath();
      c.lineWidth = 3; c.strokeStyle = PAPER; c.stroke();
      c.fillStyle = fill; c.fill();
    };
    wall(Math.PI, PALE);
    wall(0, INK);
  };
}

/** 포물선으로 튀는 물방울. 가는 쪽으로 꼬리가 늘어난다 */
function makeDrops(count: number, size: number, life: number) {
  const fall = size * 12;
  const drops = Array.from({ length: count }, (_, i) => {
    const a = -Math.PI / 2 + ((i + 0.5) / count - 0.5) * 2.5 + rnd(-0.12, 0.12), v = size * rnd(4.4, 6.4);
    return { vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: size * rnd(0.06, 0.14), delay: rnd(20, 90), life: life * rnd(0.75, 1), pale: i % 4 === 1 };
  });
  return (c: CanvasRenderingContext2D, t: number) => {
    for (const d of drops) {
      const p = (t - d.delay) / d.life, s = (t - d.delay) / 1000;
      if (p <= 0 || p >= 1) continue;
      const vy = d.vy + fall * s, r = d.r * Math.min(1, p * 8) * (1 - p ** 4), tail = r * (1.5 + Math.min(1.6, Math.hypot(d.vx, vy) / (size * 3)));
      c.save();
      c.translate(d.vx * s, -size * 0.25 + d.vy * s + (fall * s * s) / 2);
      c.rotate(Math.atan2(vy, d.vx));
      c.beginPath();
      c.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
      c.quadraticCurveTo(-r * 0.7, r, -tail, 0);
      c.quadraticCurveTo(-r * 0.7, -r, 0, -r);
      c.closePath();
      c.lineWidth = 3; c.strokeStyle = PAPER; c.stroke();
      c.fillStyle = d.pale ? PALE : INK; c.fill();
      c.restore();
    }
  };
}

// ---- 화면 전체를 덮는 캔버스 하나에 모두 그리고, 끝나면 치운다
let canvas: HTMLCanvasElement | null = null;
let live: Play[] = [];
let frame = 0, dpr = 1;

function tick(now: number) {
  const c = canvas!.getContext('2d')!;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, canvas!.width, canvas!.height);
  c.lineJoin = 'round';
  live = live.filter((p) => now - p.start < p.life);
  for (const p of live) {
    c.setTransform(dpr, 0, 0, dpr, p.x * dpr, p.y * dpr);
    p.draw(c, now - p.start);
  }
  if (live.length) frame = requestAnimationFrame(tick);
  else { frame = 0; canvas!.remove(); canvas = null; }
}

function play(at: Spot, life: number, draw: Play['draw'], delay = 0) {
  let { x, y } = at as { x: number; y: number };
  if (at instanceof Element) {
    const r = at.getBoundingClientRect();
    x = r.left + r.width / 2;
    y = r.top + r.height / 2;
  }
  if (!canvas) {
    dpr = Math.min(2, devicePixelRatio || 1);
    canvas = document.createElement('canvas');
    canvas.className = 'fx-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
    document.body.append(canvas);
  }
  live.push({ x, y, start: performance.now() + delay, life, draw });
  if (!frame) frame = requestAnimationFrame(tick);
}

/** 잔물결 두 겹. size는 가장 큰 고리의 반지름(px) */
export function ripple(at: Spot, size = 34) {
  if (calm()) return;
  const rings = [makeRing(size, 0, 480), makeRing(size * 0.66, 110, 430)];
  play(at, 560, (c, t) => rings.forEach((r) => r(c, t)));
}

/** 물방울 왕관. size는 왕관의 크기(px), delay는 도장이 닿는 순간에 맞출 때 쓴다 */
export function splash(at: Spot, size = 46, delay = 0) {
  if (calm()) return;
  const big = size > 60, life = big ? 620 : 480;
  const parts = [makeRing(size * 1.9, 60, life + 160, 0.36), makeRing(size * 1.25, 200, life, 0.36), makeCrown(size, life), makeDrops(big ? 18 : 9, size, big ? 950 : 780)];
  play(at, 1080, (c, t) => parts.forEach((p) => p(c, t)), delay);
}
