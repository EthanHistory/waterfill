// 화면 효과: 누를 때 터지는 구름과 별, 세 조각이 맞물리며 나타나는 글자 (Meowscle의 lib/burst.ts, PopText에서 옮김)
const Fx = (() => {
  const INK = '#1238d6', TAU = Math.PI * 2;
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const out = (v) => 1 - (1 - clamp(v)) ** 3;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const list = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  function make(x, y, size, swoosh, dpr) {
    const tilt = rnd(0, TAU), count = size > 50 ? 16 : 9, half = Math.ceil(size * 2.5);
    const layer = document.createElement('canvas');
    layer.width = layer.height = half * 2 * dpr;
    return {
      x, y, size, swoosh, dpr, half, layer, start: performance.now(), turn: rnd(-0.5, -0.2),
      lobes: list(5, (i) => ({ a: tilt + i / 5 * TAU + rnd(-0.2, 0.2), d: rnd(0.44, 0.56), r: rnd(0.46, 0.64) })),
      cuts: list(13, (i) => ({ a: i / 13 * TAU + rnd(-0.18, 0.18), w: rnd(0.02, 0.075), grow: rnd(0.1, 0.32) })),
      stars: list(count, (i) => ({ a: i / count * TAU + rnd(-0.3, 0.3), from: rnd(0.5, 0.9), to: rnd(1.35, 2.2), r: rnd(0.06, 0.17), spin: rnd(-2.5, 2.5), life: rnd(520, 900) }))
    };
  }
  // 휙 감아 도는 획
  function drawSwoosh(c, b, t) {
    const head = out(t / 170), thin = 1 - clamp((t - 230) / 230);
    if (thin <= 0) return;
    const N = 46, inner = [], outer = [];
    for (let i = 0; i <= N * head; i++) {
      const s = i / N, a = -2.5 + s * 7.4, w = b.size * 0.17 * thin * Math.sin(Math.PI * Math.min(1, s * 0.97 + 0.03)) ** 0.8;
      const k = b.size * (1.1 + s * 0.55), px = Math.cos(a), py = Math.sin(a) * 0.46;
      outer.push([px * (k + w), py * (k + w)]); inner.push([px * (k - w), py * (k - w)]);
    }
    c.save(); c.rotate(b.turn); c.beginPath();
    [...outer, ...inner.reverse()].forEach(([px, py], i) => i ? c.lineTo(px, py) : c.moveTo(px, py));
    c.fill(); c.restore();
  }
  // 부풀었다가 가운데부터 찢어지는 구름
  function drawCloud(c, b, t) {
    const R = b.size, open = out((t - 60) / 560), spread = 1 + 0.42 * out((t - 60) / 640), pop = out(t / 80);
    if (t < 0 || open >= 0.995) return;
    const circles = (scale, shrink) => {
      c.beginPath();
      for (const l of b.lobes) {
        const r = l.r * R * shrink, px = Math.cos(l.a) * l.d * R * scale, py = Math.sin(l.a) * l.d * R * scale;
        c.moveTo(px + r, py); c.arc(px, py, r, 0, TAU);
      }
      c.moveTo(R * 0.5 * shrink, 0); c.arc(0, 0, R * 0.5 * shrink, 0, TAU); c.fill();
    };
    circles(pop * spread, pop * spread);
    if (t < 60) return;
    c.globalCompositeOperation = 'destination-out';
    circles(spread * (0.55 + 0.45 * open), spread * open);
    for (const cut of b.cuts) {
      const w = cut.w * clamp((t - 60) / 60) + cut.grow * open ** 3;
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R * 2.4, cut.a - w / 2, cut.a + w / 2); c.fill();
    }
    c.globalCompositeOperation = 'source-over';
  }
  function drawStars(c, b, t) {
    for (const s of b.stars) {
      const p = (t - 70) / s.life;
      if (p <= 0 || p >= 1) continue;
      const d = b.size * (s.from + (s.to - s.from) * out(p)), r = b.size * s.r * Math.min(1, p * 8) * (1 - p ** 3);
      c.save(); c.translate(Math.cos(s.a) * d, Math.sin(s.a) * d); c.rotate(s.spin * p);
      c.beginPath(); c.moveTo(0, -r);
      for (let i = 1; i <= 4; i++) {
        const a = i * TAU / 4 - TAU / 4, m = a - TAU / 8;
        c.quadraticCurveTo(Math.cos(m) * r * 0.16, Math.sin(m) * r * 0.16, Math.cos(a) * r, Math.sin(a) * r);
      }
      c.fill(); c.restore();
    }
  }

  let canvas = null, live = [], frame = 0;
  function tick(now) {
    const main = canvas.getContext('2d');
    main.clearRect(0, 0, canvas.width, canvas.height);
    live = live.filter((b) => now - b.start < (b.swoosh ? 1300 : 1000));
    for (const b of live) {
      const t = now - b.start, c = b.layer.getContext('2d'), cloud = b.swoosh ? t - 260 : t;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, b.layer.width, b.layer.height);
      c.setTransform(b.dpr, 0, 0, b.dpr, b.half * b.dpr, b.half * b.dpr); c.fillStyle = INK;
      drawCloud(c, b, cloud);   // 구멍을 뚫으므로 가장 먼저 그린다
      if (b.swoosh) drawSwoosh(c, b, t);
      drawStars(c, b, cloud);
      main.drawImage(b.layer, (b.x - b.half) * b.dpr, (b.y - b.half) * b.dpr);
    }
    if (live.length) frame = requestAnimationFrame(tick);
    else { frame = 0; canvas.remove(); canvas = null; }
  }
  // at은 요소 또는 창 안의 좌표. swoosh는 큰 순간에만 쓰고, 구름은 그 260ms 뒤에 터진다
  function burst(at, { size = 40, swoosh = false } = {}) {
    if (calm.matches) return;
    let { x, y } = at;
    if (at instanceof Element) { const r = at.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (!canvas) {
      canvas = document.createElement('canvas'); canvas.className = 'fx-canvas'; canvas.setAttribute('aria-hidden', 'true');
      canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
      document.body.append(canvas);
    }
    live.push(make(x, y, size, swoosh, dpr));
    if (!frame) frame = requestAnimationFrame(tick);
  }

  // 글자가 바뀔 때만 세 조각이 옆에서 날아와 맞물린다
  function pop(el, v) {
    if (el.dataset.pop === v) return;
    el.dataset.pop = v;
    if (!v) { el.replaceChildren(); return; }
    const box = document.createElement('span'); box.className = 'poptext';
    const add = (cls, hide) => { const s = document.createElement('span'); s.className = cls; s.textContent = v; if (hide) s.setAttribute('aria-hidden', 'true'); box.append(s); };
    add('sr'); for (const i of [0, 1, 2]) add('slice s' + i, true);
    el.replaceChildren(box);
  }
  // CSS 움직임을 처음부터 다시
  function replay(el, cls) { el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); }

  // 모든 버튼과 링크에 작은 터짐. data-fx="none"이면 쉬고, 숫자면 그 크기로.
  // 누른 버튼이 새로 그려지기 전에 자리를 알아야 해서 capture로 듣는다
  document.addEventListener('click', (e) => {
    const el = e.target.closest && e.target.closest('button, a');
    if (!el || el.disabled || el.dataset.fx === 'none') return;
    const size = Number(el.dataset.fx) || 26;
    burst(e.detail === 0 || size > 26 ? el : { x: e.clientX, y: e.clientY }, { size });
  }, true);

  return { burst, pop, replay };
})();
