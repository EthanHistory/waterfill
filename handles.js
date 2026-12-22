// 도장함의 3D 도장: 나무 손잡이, 황동 받침, 바닥에 새긴 그림. 끌면 돌아가고 누르면 뒤집힌다
const HANDLE = `
precision highp float;
uniform vec2 res; uniform vec3 turn, dark, light; uniform sampler2D art;
const float F = 5.1;
mat3 M;
float hash(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float wood(vec3 p){
  float y = p.y, r = y < -.60 ? mix(.29, .43, smoothstep(-1.04, -.60, y)) : y < -.22 ? mix(.43, .28, smoothstep(-.60, -.22, y)) : mix(.28, .44, smoothstep(-.22, .92, y));
  float a = length(p.xz), side = (a - r) * .82;
  if (y > .92) { vec2 q = vec2(a, y - .92), e = vec2(.44, .56); float k = length(q / e); side = k * (k - 1.) / max(length(q / (e * e)), .01); }
  return max(side, -1.04 - y);
}
float brass(vec3 p){
  vec2 q = vec2(length(p.xz), p.y);
  float d = box(q - vec2(0., -1.38), vec2(.66, .12), .035);
  float cone = max((q.x - mix(.46, .29, smoothstep(-1.28, -1.10, q.y))) * .75, max(-1.3 - q.y, q.y + 1.10));
  d = min(d, cone);
  return min(d, box(q - vec2(0., -1.08), vec2(.325, .035), .03));
}
float map(vec3 p){ return min(wood(p), brass(p)); }
// 찍으면 바로 보이도록 바닥 그림은 좌우가 뒤집혀 있다
float carve(vec2 q){ return texture2D(art, vec2(-q.x, q.y) / 1.22 + .5).r * step(length(q), .60); }
vec3 room(vec3 r){
  float sky = smoothstep(-.6, .9, r.y);
  vec3 c = mix(vec3(.30, .27, .27), vec3(.92, .95, 1.), sky);
  c += 1.1 * smoothstep(.16, .06, abs(r.x + .55)) * smoothstep(-.5, -.2, r.y) * smoothstep(.95, .7, r.y);
  c += .6 * smoothstep(.09, .02, abs(r.x - .72)) * smoothstep(-.5, -.1, r.y) * smoothstep(.8, .5, r.y);
  return c - .25 * smoothstep(.35, .0, abs(r.x - .12)) * smoothstep(.8, .2, abs(r.y));
}
void main(){
  vec2 u = (gl_FragCoord.xy * 2. - res) / res.y;
  float cy = cos(turn.x), sy = sin(turn.x), cp = cos(turn.y), sp = sin(turn.y), cr = cos(turn.z), sr = sin(turn.z);
  M = mat3(cr, sr, 0., -sr, cr, 0., 0., 0., 1.) * mat3(1., 0., 0., 0., cp, sp, 0., -sp, cp) * mat3(cy, 0., -sy, 0., 1., 0., sy, 0., cy);
  vec3 wd = normalize(vec3(u, -F)), ro = vec3(0., 0., 9.) * M, rd = wd * M;
  float t = 7., d = 1., near = 1.;
  for (int i = 0; i < 90; i++) { d = map(ro + rd * t); near = min(near, d); if (d < .001 || t > 11.) break; t += d * .9; }
  float px = 2. * t / (F * res.y), a = d < .004 ? 1. : smoothstep(px * 1.3, 0., near);
  if (a <= 0.) { gl_FragColor = vec4(0.); return; }
  vec3 p = ro + rd * t; vec2 k = vec2(.0015, -.0015);
  vec3 n = normalize(k.xyy * map(p + k.xyy) + k.yyx * map(p + k.yyx) + k.yxy * map(p + k.yxy) + k.xxx * map(p + k.xxx));
  bool metal = brass(p) < wood(p);
  float cut = 0.;
  if (metal && n.y < -.9 && p.y < -1.48) {
    float e = .010; cut = carve(p.xz);
    vec2 g = vec2(carve(p.xz + vec2(e, 0.)) - carve(p.xz - vec2(e, 0.)), carve(p.xz + vec2(0., e)) - carve(p.xz - vec2(0., e)));
    n = normalize(n + vec3(g.x, 0., g.y) * .85);
  }
  vec3 w = M * n, r = reflect(wd, w), c;
  float lit = max(dot(w, normalize(vec3(-.5, .75, .65))), 0.), fres = pow(1. - max(dot(w, -wd), 0.), 4.);
  if (metal) {
    // 바닥 그림이 잘 보이도록 보는 쪽에서도 빛을 준다
    lit = max(lit, .85 * max(dot(w, normalize(vec3(-.35, .45, 1.))), 0.));
    bool face = p.y < -1.48;
    c = (face ? mix(room(r), vec3(1.), .6) : room(r)) * mix(vec3(.86, .60, .24), vec3(1., .82, .48), lit) * (.62 + .45 * lit);
    c = mix(c, vec3(.40, .23, .05) * (.55 + .7 * lit), cut * .85);
  } else {
    // 길게 흐르는 나뭇결
    float warp = noise(p * vec3(2.2, .9, 2.2)) * 2.4;
    float ring = .5 + .5 * sin((p.x * 7. + p.z * 3. + warp) * 3.2 + p.y * 1.3);
    float fiber = noise(p * vec3(34., 2.2, 34.));
    c = mix(dark, light, clamp(ring * .62 + fiber * .5 - .08, 0., 1.));
    c *= .42 + .78 * lit;
    c += room(r) * (.05 + .35 * fres) + pow(max(dot(r, normalize(vec3(-.5, .75, .65))), 0.), 40.) * .45;
    c *= mix(.6, 1., smoothstep(-1.04, -.94, p.y));
  }
  c = pow(clamp(c, 0., 1.), vec3(.92));
  gl_FragColor = vec4(c * a, a);
}`;
class Handles {
  constructor() {
    this.tones = {
      black: [[.05, .045, .05], [.25, .21, .20]], orange: [[.52, .17, .03], [.95, .47, .15]],
      turtle: [[.23, .23, .09], [.54, .53, .27]], whale: [[.03, .10, .40], [.17, .38, .90]]
    };
    this.pose = {}; this.arts = {}; this.live = {};
    this.calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.cv = document.createElement('canvas'); this.cv.width = 480; this.cv.height = 520;
    const lost = () => { this.gl = null; };
    this.cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost(); });
    this.cv.addEventListener('webglcontextrestored', () => { this.arts = {}; this.init(); Object.keys(this.live).forEach((id) => this.draw(id)); });
    this.init();
  }
  init() {
    const gl = this.cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
    if (!gl) return;
    const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, make(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(pr, make(gl.FRAGMENT_SHADER, HANDLE));
    gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.viewport(0, 0, 480, 520);
    this.u = {}; for (const k of ['res', 'turn', 'dark', 'light', 'art']) this.u[k] = gl.getUniformLocation(pr, k);
    gl.uniform2f(this.u.res, 480, 520); gl.uniform1i(this.u.art, 0);
    this.gl = gl;
  }
  // 화면에 쓰는 도장 그림을 그대로 가져와 바닥에 새길 무늬로 바꾼다
  art(id) {
    if (this.arts[id]) return this.arts[id];
    const gl = this.gl, tex = this.arts[id] = gl.createTexture();
    const fill = (src) => {
      gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    };
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d', { willReadFrequently: true });
    g.fillRect(0, 0, 512, 512); fill(c);
    const body = document.getElementById('stamp-' + id).innerHTML, img = new Image();
    img.onload = () => {
      g.drawImage(img, 0, 0, 512, 512);
      // 흰 부분만 남긴다: 가장 어두운 색 성분이 밝을수록 흰색이다
      const d = g.getImageData(0, 0, 512, 512), p = d.data;
      for (let i = 0; i < p.length; i += 4) { const v = Math.max(0, Math.min(255, (Math.min(p[i], p[i + 1], p[i + 2]) - 110) * 1.76)); p[i] = p[i + 1] = p[i + 2] = v; }
      g.putImageData(d, 0, 0);
      if (this.gl === gl) { fill(c); this.draw(id); }
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 100 100"><defs><clipPath id="round"><circle cx="50" cy="50" r="48"/></clipPath></defs>' + body + '</svg>');
    return tex;
  }
  draw(id) { if (this.live[id]) this.paint(this.live[id], id, this.pose[id]); }
  paint(cv, id, p) {
    const gl = this.gl;
    if (!gl) return;
    const tex = this.art(id), [dark, light] = this.tones[id];
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform3f(this.u.turn, p.yaw, p.pitch, p.roll); gl.uniform3fv(this.u.dark, dark); gl.uniform3fv(this.u.light, light);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const g = cv.getContext('2d');
    g.clearRect(0, 0, 480, 520); g.drawImage(this.cv, 0, 0);
  }
  flip(id) {
    const p = this.pose[id], back = p.pitch > -0.5, from = { ...p }, turn = Math.PI * 2;
    const to = back ? { yaw: Math.round(p.yaw / turn) * turn, pitch: -1.22, roll: 0 } : { yaw: p.yaw, pitch: 0.32, roll: -0.2 };
    cancelAnimationFrame(p.raf);
    if (this.calm.matches) { Object.assign(p, to); this.draw(id); return; }
    const start = performance.now(), step = (now) => {
      const t = Math.min(1, Math.max(0, now - start) / 600), e = 1 - (1 - t) ** 3;
      for (const k in to) p[k] = from[k] + (to[k] - from[k]) * e;
      this.draw(id);
      if (t < 1) p.raf = requestAnimationFrame(step);
    };
    p.raf = requestAnimationFrame(step);
  }
  // 도장이 내려와 찍고 올라가는 장면. box는 #press이고, 끝나면 done을 부른다.
  // swing은 바닥에 닿기 260ms 전에 부른다: 닿는 순간 구름이 터지도록
  press(box, id, done, swing) {
    if (this.stop) this.stop();
    if (!this.gl || this.calm.matches) { done(); return; }
    const cv = box.querySelector('canvas'), shade = box.querySelector('.shade');
    cv.width = 480; cv.height = 520;
    box.className = ''; box.hidden = false;
    // 시각(ms), 가로, 세로, 크기, 앞으로 기운 정도, 옆으로 기운 정도, 진하기
    const keys = [
      [0, 90, -300, 1.32, 0.25, -0.40, 0], [420, 14, -96, 1.20, 0.95, -0.12, 1], [520, 12, -104, 1.22, 0.92, -0.14, 1],
      [660, 0, 0, 1, 1.25, 0, 1], [860, 0, 0, 1, 1.25, 0, 1], [1320, 110, -320, 1.32, 0.35, -0.45, 0]
    ];
    const ease = [(t) => 1 - (1 - t) ** 3, (t) => t, (t) => t * t * t, (t) => t, (t) => t * t];
    const start = performance.now();
    let raf = 0, hit = false, swung = false;
    const end = this.stop = () => {
      cancelAnimationFrame(raf); box.onclick = null; this.stop = null;
      box.hidden = true; box.className = ''; done();
    };
    const step = (now) => {
      const t = Math.max(0, now - start);
      if (t >= 400 && !swung) { swung = true; if (swing) swing(); }
      if (t >= 660 && !hit) { hit = true; box.classList.add('hit'); if (navigator.vibrate) navigator.vibrate(18); }
      if (t >= 2000) box.classList.add('bye');
      if (t >= 2220) { end(); return; }
      if (t < 1320) {
        const i = keys.findIndex((k) => k[0] > t) - 1, a = keys[i], b = keys[i + 1], e = ease[i]((t - a[0]) / (b[0] - a[0]));
        const [x, y, size, pitch, roll, show] = a.slice(1).map((v, n) => v + (b[n + 1] - v) * e);
        cv.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + size + ')'; cv.style.opacity = show;
        shade.style.opacity = show * Math.max(0, 1 + y / 220); shade.style.scale = 1 - y / 260;
        this.paint(cv, id, { yaw: 0.4, pitch, roll });
      } else { cv.style.opacity = 0; shade.style.opacity = 0; }
      raf = requestAnimationFrame(step);
    };
    box.onclick = end;
    raf = requestAnimationFrame(step);
  }
  // 카드 안의 [data-spin] 버튼마다 도장을 그리고 돌릴 수 있게 한다
  attach(root) {
    this.live = {};
    root.querySelectorAll('[data-spin]').forEach((b) => {
      const id = b.dataset.spin, cv = b.querySelector('canvas');
      if (!this.gl) { b.hidden = true; return; }
      const p = this.pose[id] = this.pose[id] || { yaw: 0.4, pitch: 0.32, roll: -0.2 };
      cv.width = 480; cv.height = 520; this.live[id] = cv;
      const move = (dx, dy) => { cancelAnimationFrame(p.raf); p.yaw += dx; p.pitch = Math.max(-1.5, Math.min(1.2, p.pitch + dy)); this.draw(id); };
      let at = null, far = 0;
      b.addEventListener('pointerdown', (e) => { if (e.button) return; at = [e.clientX, e.clientY]; far = 0; b.setPointerCapture(e.pointerId); });
      b.addEventListener('pointermove', (e) => {
        if (!at) return;
        const dx = e.clientX - at[0], dy = e.clientY - at[1]; at = [e.clientX, e.clientY]; far += Math.abs(dx) + Math.abs(dy);
        move(dx * 0.012, dy * 0.012);
      });
      for (const k of ['pointerup', 'pointercancel']) b.addEventListener(k, () => { at = null; });
      b.addEventListener('click', () => { if (far < 6) this.flip(id); far = 0; });
      b.addEventListener('keydown', (e) => {
        const v = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, -0.2], ArrowDown: [0, 0.2] }[e.key];
        if (v) { e.preventDefault(); move(v[0], v[1]); }
      });
      this.draw(id);
    });
  }
}
