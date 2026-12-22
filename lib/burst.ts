/**
 * The ink burst: a swoosh loops past, a flat cloud pops, tears open from the middle into a ring of lobes,
 * and the ring thins into arcs while four-point stars spin away. What sits underneath shows through the hole.
 */
export type BurstOptions = {
  /** radius of the cloud, px */
  size?: number;
  /** start with the swoosh (for the big moments) */
  swoosh?: boolean;
};

const INK = '#1238d6';
const TAU = Math.PI * 2;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const out = (v: number) => 1 - (1 - clamp(v)) ** 3;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

type Burst = ReturnType<typeof makeBurst>;

function makeBurst(x: number, y: number, size: number, swoosh: boolean, dpr: number) {
  const tilt = rnd(0, TAU);
  const lobes = Array.from({ length: 5 }, (_, i) => ({ a: tilt + (i / 5) * TAU + rnd(-0.2, 0.2), d: rnd(0.44, 0.56), r: rnd(0.46, 0.64) }));
  const cuts = Array.from({ length: 13 }, (_, i) => ({ a: (i / 13) * TAU + rnd(-0.18, 0.18), w: rnd(0.02, 0.075), grow: rnd(0.1, 0.32) }));
  const count = size > 50 ? 16 : 9;
  const stars = Array.from({ length: count }, (_, i) => ({
    a: (i / count) * TAU + rnd(-0.3, 0.3), from: rnd(0.5, 0.9), to: rnd(1.35, 2.2), r: rnd(0.06, 0.17), spin: rnd(-2.5, 2.5), life: rnd(520, 900),
  }));
  const half = Math.ceil(size * 2.5);
  const layer = document.createElement('canvas');
  layer.width = layer.height = half * 2 * dpr;
  return { x, y, size, swoosh, dpr, lobes, cuts, stars, half, layer, start: performance.now(), turn: rnd(-0.5, -0.2) };
}

function drawSwoosh(c: CanvasRenderingContext2D, b: Burst, t: number) {
  const head = out(t / 170), thin = 1 - clamp((t - 230) / 230);
  if (thin <= 0) return;
  const N = 46, inner: [number, number][] = [], outer: [number, number][] = [];
  for (let i = 0; i <= N * head; i++) {
    const s = i / N, a = -2.5 + s * 7.4, w = b.size * 0.17 * thin * Math.sin(Math.PI * Math.min(1, s * 0.97 + 0.03)) ** 0.8;
    const k = b.size * (1.1 + s * 0.55), px = Math.cos(a), py = Math.sin(a) * 0.46;
    outer.push([px * (k + w), py * (k + w)]);
    inner.push([px * (k - w), py * (k - w)]);
  }
  c.save();
  c.rotate(b.turn);
  c.beginPath();
  [...outer, ...inner.reverse()].forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py)));
  c.fill();
  c.restore();
}

function drawCloud(c: CanvasRenderingContext2D, b: Burst, t: number) {
  const R = b.size, open = out((t - 60) / 560), spread = 1 + 0.42 * out((t - 60) / 640), pop = out(t / 80);
  if (t < 0 || open >= 0.995) return;
  const circles = (scale: number, shrink: number) => {
    c.beginPath();
    for (const l of b.lobes) {
      const r = l.r * R * shrink;
      const px = Math.cos(l.a) * l.d * R * scale, py = Math.sin(l.a) * l.d * R * scale;
      c.moveTo(px + r, py);
      c.arc(px, py, r, 0, TAU);
    }
    c.moveTo(R * 0.5 * shrink, 0);
    c.arc(0, 0, R * 0.5 * shrink, 0, TAU);
    c.fill();
  };
  circles(pop * spread, pop * spread);
  if (t < 60) return;
  c.globalCompositeOperation = 'destination-out';
  circles(spread * (0.55 + 0.45 * open), spread * open);
  for (const cut of b.cuts) {
    const w = cut.w * clamp((t - 60) / 60) + cut.grow * open ** 3;
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, R * 2.4, cut.a - w / 2, cut.a + w / 2);
    c.fill();
  }
  c.globalCompositeOperation = 'source-over';
}

function drawStars(c: CanvasRenderingContext2D, b: Burst, t: number) {
  for (const s of b.stars) {
    const p = (t - 70) / s.life;
    if (p <= 0 || p >= 1) continue;
    const d = b.size * (s.from + (s.to - s.from) * out(p)), r = b.size * s.r * Math.min(1, p * 8) * (1 - p ** 3);
    c.save();
    c.translate(Math.cos(s.a) * d, Math.sin(s.a) * d);
    c.rotate(s.spin * p);
    c.beginPath();
    c.moveTo(0, -r);
    for (let i = 1; i <= 4; i++) {
      const a = (i * TAU) / 4 - TAU / 4, m = a - TAU / 8;
      c.quadraticCurveTo(Math.cos(m) * r * 0.16, Math.sin(m) * r * 0.16, Math.cos(a) * r, Math.sin(a) * r);
    }
    c.fill();
    c.restore();
  }
}

let canvas: HTMLCanvasElement | null = null;
let live: Burst[] = [];
let frame = 0;

function tick(now: number) {
  const main = canvas!.getContext('2d')!;
  main.setTransform(1, 0, 0, 1, 0, 0);
  main.clearRect(0, 0, canvas!.width, canvas!.height);
  live = live.filter((b) => now - b.start < (b.swoosh ? 1300 : 1000));
  for (const b of live) {
    const t = now - b.start, c = b.layer.getContext('2d')!;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, b.layer.width, b.layer.height);
    c.setTransform(b.dpr, 0, 0, b.dpr, b.half * b.dpr, b.half * b.dpr);
    c.fillStyle = INK;
    const cloud = b.swoosh ? t - 260 : t;
    drawCloud(c, b, cloud); // first: it cuts holes, and nothing else may be cut
    if (b.swoosh) drawSwoosh(c, b, t);
    drawStars(c, b, cloud);
    main.drawImage(b.layer, (b.x - b.half) * b.dpr, (b.y - b.half) * b.dpr);
  }
  if (live.length) frame = requestAnimationFrame(tick);
  else { frame = 0; canvas!.remove(); canvas = null; }
}

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Plays the burst centred on a point of the window, or on an element. */
export function burst(at: Element | { x: number; y: number }, { size = 40, swoosh = false }: BurstOptions = {}) {
  if (calm()) return;
  let { x, y } = at as { x: number; y: number };
  if (at instanceof Element) {
    const r = at.getBoundingClientRect();
    x = r.left + r.width / 2;
    y = r.top + r.height / 2;
  }
  const dpr = Math.min(2, devicePixelRatio || 1);
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.className = 'fx-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
    document.body.append(canvas);
  }
  live.push(makeBurst(x, y, size, swoosh, dpr));
  if (!frame) frame = requestAnimationFrame(tick);
}
