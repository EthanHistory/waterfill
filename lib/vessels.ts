import type { VesselId } from './record';

// 물을 붓는 3D 그릇: 유리컵(200ml), 생수병(500ml), 큰 텀블러(1L)
const FRAG = `
precision highp float;
uniform vec2 res; uniform float kind, roll, pitch, yaw, level, half_, lidOn;
mat3 M;
float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float groove(float y, float at){ y = (y - at) / .022; return exp(-y * y); }
float glassCup(vec2 q){ float r = mix(.185, .25, (q.y + .31) / .62); return max((q.x - r) * .99, abs(q.y) - .31); }
float pet(vec2 q){
  float body = box(q - vec2(0., -.21), vec2(.215, .39), .05);
  vec2 e = q - vec2(0., .15), rr = vec2(.215, .27); float a = length(e / rr), dome = a * (a - 1.) / max(length(e / (rr * rr)), .001);
  float neck = box(q - vec2(0., .40), vec2(.075, .10), .01);
  float d = min(min(body, dome), neck);
  d = min(d, box(q - vec2(0., .405), vec2(.098, .012), .008));
  return d + .012 * (groove(q.y, -.34) + groove(q.y, -.42) + groove(q.y, -.50) + groove(q.y, .16)) * smoothstep(.1, .2, q.x);
}
float steel(vec3 p){
  vec2 q = vec2(length(p.xz), p.y);
  float r = mix(.235, .255, (q.y + .66) / .5) + .085 * smoothstep(-.20, -.08, q.y) + .03 * smoothstep(-.1, .6, q.y);
  float d = max((q.x - r) * .82, abs(q.y - -.03) - .63);
  // 손잡이
  vec2 h = vec2(abs(box(p.xy - vec2(-.42, .20), vec2(.20, .27), .11)) - .012, p.z);
  return min(d, max(length(h) - .036, p.x + .28));
}
float shape(vec3 p){
  vec2 q = vec2(length(p.xz), p.y);
  if (kind < .5) return glassCup(q);
  if (kind < 1.5) { float d = pet(q); return lidOn > .5 ? min(d, box(q - vec2(0., .50), vec2(.092, .062), .015)) : d; }
  return steel(p);
}
vec3 normal(vec3 p){ vec2 e = vec2(.0015, 0.); return normalize(vec3(shape(p + e.xyy) - shape(p - e.xyy), shape(p + e.yxy) - shape(p - e.yxy), shape(p + e.yyx) - shape(p - e.yyx))); }
// 물의 높이는 그릇이 기울어도 늘 수평이다
float top(vec3 p){ return dot(M * p, vec3(0., cos(pitch), sin(pitch))) - level; }
float water(vec3 p){ return max(shape(p) + (kind < .5 ? .022 : .014), max(top(p), -.27 - p.y - (kind < .5 ? 0. : 1.))); }
float softbox(vec3 r){
  float l = smoothstep(.12, .0, abs(r.x + .60) - .09) * smoothstep(-.5, -.1, r.y) * smoothstep(.85, .5, r.y);
  return l + .6 * smoothstep(.06, .0, abs(r.x - .78) - .02) * smoothstep(-.5, -.1, r.y) * smoothstep(.7, .4, r.y);
}
void main(){
  vec2 u = (gl_FragCoord.xy * 2. - res) / res.y * half_;
  float cy = cos(yaw), sy = sin(yaw), cp = cos(pitch), sp = sin(pitch), cr = cos(roll), sr = sin(roll);
  M = mat3(1., 0., 0., 0., cp, sp, 0., -sp, cp) * mat3(cr, sr, 0., -sr, cr, 0., 0., 0., 1.) * mat3(cy, 0., -sy, 0., 1., 0., sy, 0., cy);
  vec3 ro = vec3(u, 2.) * M, rd = vec3(0., 0., -1.) * M;
  float t = .6, d = 1., near = 1.;
  for (int i = 0; i < 90; i++) { d = shape(ro + rd * t); near = min(near, d); if (d < .0008 || t > 3.6) break; t += d * .8; }
  float px = 2. * half_ / res.y, a = d < .003 ? 1. : smoothstep(px * 1.3, 0., near);
  if (a <= 0.) { gl_FragColor = vec4(0.); return; }
  if (d >= .003) { gl_FragColor = vec4(vec3(.22, .40, .82) * a * .7, a * .7); return; }
  vec3 p = ro + rd * t, n = normal(p), w = M * n, r = reflect(vec3(0., 0., -1.), w);
  float dif = .5 + .5 * dot(w, normalize(vec3(-.55, .75, .6))), face = max(w.z, 0.), edge = 1. - face, rad = length(p.xz);
  vec3 c; float al = 1.;
  if (kind > 1.5) {
    c = mix(vec3(.03, .10, .45), vec3(.15, .34, .95), dif);
    // 밝은 띠와 물방울 무늬, 스테인리스 테두리와 바닥
    float drop = length(vec2(atan(p.x, p.z) * .33, (p.y - .20) * (p.y > .20 ? .72 : 1.))) - .085 * (p.y > .20 ? 1. - (p.y - .20) * 3.2 : 1.);
    if (p.z > 0.) c = mix(vec3(.95, .98, 1.), c, smoothstep(-.004, .004, drop));
    if (p.y > .535 || p.y < -.60) c = mix(vec3(.42, .48, .60), vec3(.97, .98, 1.), smoothstep(.2, .95, dif + .25 * sin(r.x * 5.)));
    if (p.y > .59 && dot(n, vec3(0., 1., 0.)) > .7) c = rad > .315 ? vec3(.93, .96, 1.) : mix(vec3(.07, .12, .30), vec3(.36, .66, 1.), smoothstep(-.14, -.04, level - (M * vec3(0., .6, 0.)).y));
    c += softbox(r) * .45 + pow(edge, 4.) * .2;
  } else if (kind > .5 && lidOn > .5 && p.y > .437) {
    c = mix(vec3(.50, .66, .95), vec3(1.), dif) * (1. + .06 * sin(atan(p.x, p.z) * 40.) * step(rad, .2) * step(.085, rad)) + softbox(r) * .3;
  } else if (kind > .5 && p.y > -.27 && p.y < .10) {
    // 생수병의 라벨: 하늘, 산, 물결
    float g = atan(p.x, p.z), ridge = -.10 + .15 * exp(-g * g * 2.6) + .025 * sin(g * 7.) + .012 * sin(g * 17.);
    c = mix(vec3(.80, .93, 1.), vec3(.97, .99, 1.), smoothstep(.08, -.10, p.y));
    c = mix(c, vec3(.10, .58, .50), smoothstep(.004, -.004, p.y - ridge));
    c = mix(c, vec3(1.), smoothstep(.004, -.004, p.y - ridge) * smoothstep(-.018, -.010, p.y - ridge + .012 * sin(g * 30.)) * step(-.01, p.y));
    c = mix(c, vec3(.07, .22, .84), smoothstep(.004, -.004, p.y + .185 - .014 * sin(g * 8.)));
    c *= .72 + .36 * dif; c += softbox(r) * .5;
  } else {
    // 투명한 벽: 안쪽에 물이 있으면 물빛, 없으면 옅은 유리
    float k = .004; bool wet = false;
    for (int i = 0; i < 50; i++) { float e = water(p + rd * k); if (e < .001) { wet = true; break; } k += max(e * .8, .003); if (k > .8) break; }
    c = vec3(.55, .72, .98); al = .14 + .62 * pow(edge, 2.2);
    c = mix(c, vec3(.16, .36, .86), pow(edge, 2.));
    if (wet) {
      vec3 b = p + rd * k; bool skin = top(b) > -.006;
      float m = .01; for (int i = 0; i < 24; i++) { float e = -water(b + rd * m); if (e < .001) break; m += e; }
      vec3 blue = mix(vec3(.55, .80, 1.), vec3(.08, .38, .93), 1. - exp(-m * 4.5));
      c = mix(skin ? vec3(.74, .89, 1.) : blue, c, pow(edge, 3.) * .6); al = .94;
    }
    // 입구의 테두리
    float open_ = kind < .5 ? .31 : .50;
    if (p.y > open_ - .012) { c = mix(c, vec3(.35, .55, .95), .6); al = max(al, .28 + .6 * smoothstep(kind < .5 ? .225 : .055, kind < .5 ? .24 : .07, rad)); }
    float s = softbox(r) * .85; c = mix(c, vec3(1.), s); al = max(al, s);
  }
  gl_FragColor = vec4(clamp(c, 0., 1.) * al * a, al * a);
}`;

const NAMES = ['res', 'kind', 'roll', 'pitch', 'yaw', 'level', 'half_', 'lidOn'] as const;
const KIND: Record<VesselId, number> = { cup: 0, bottle: 1, tumbler: 2 };
/** 주둥이의 반지름과 높이, 세워 두었을 때 물의 높이 */
const SHAPE: Record<VesselId, { r: number; top: number; water: number }> = {
  cup: { r: 0.25, top: 0.31, water: 0.2 }, bottle: { r: 0.075, top: 0.5, water: 0.3 }, tumbler: { r: 0.35, top: 0.6, water: 0.52 },
};
const PITCH = 0.28, SIZE = 760;
/** 버튼 그림이 담는 높이의 절반. 셋이 같아서 크기 차이가 그대로 보인다 */
export const VIEW = 0.76;

type Pose = { lean: number; yaw: number; lid: boolean; half: number; spent?: number };

/** 오른쪽으로 lean만큼 기울였을 때 주둥이 끝이 가운데에서 얼마나 떨어져 있는지 (위가 +) */
export function lipOf(id: VesselId, lean: number) {
  const { r, top } = SHAPE[id];
  return { x: r * Math.cos(lean) + top * Math.sin(lean), y: (top * Math.cos(lean) - r * Math.sin(lean)) * Math.cos(PITCH) };
}
/** 물이 주둥이에 닿아 쏟아지기 시작하는 기울기 */
export const spillAt = (id: VesselId) => Math.atan2(SHAPE[id].top - SHAPE[id].water, SHAPE[id].r);

export class Vessels {
  private cv = document.createElement('canvas');
  private kit: { gl: WebGLRenderingContext; u: Record<string, WebGLUniformLocation | null> } | null = null;
  private live = new Set<() => void>();
  constructor() {
    this.cv.width = this.cv.height = SIZE;
    this.cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.kit = null; });
    this.cv.addEventListener('webglcontextrestored', () => { this.init(); this.live.forEach((f) => f()); });
    this.init();
  }
  get ok() { return this.kit !== null; }
  private init() {
    const gl = this.cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
    if (!gl) return;
    const make = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, make(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(pr, make(gl.FRAGMENT_SHADER, FRAG));
    gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.kit = { gl, u: Object.fromEntries(NAMES.map((k) => [k, gl.getUniformLocation(pr, k)])) };
  }
  /** 캔버스 크기(최대 760px)에 맞춰 그린다. spent(0~1)는 부어서 비운 정도 */
  paint(cv: HTMLCanvasElement, id: VesselId, { lean, yaw, lid, half, spent = 0 }: Pose) {
    if (!this.kit) return;
    const { gl, u } = this.kit, w = cv.width, h = cv.height, s = SHAPE[id];
    const brim = s.top * Math.cos(lean) - s.r * Math.sin(lean);
    gl.viewport(0, 0, w, h);
    gl.uniform2f(u.res, w, h); gl.uniform1f(u.kind, KIND[id]); gl.uniform1f(u.roll, -lean); gl.uniform1f(u.pitch, PITCH); gl.uniform1f(u.yaw, yaw);
    gl.uniform1f(u.level, Math.min(s.water * Math.cos(lean), brim) - spent ** 3 * 0.7); gl.uniform1f(u.half_, half); gl.uniform1f(u.lidOn, lid ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const g = cv.getContext('2d')!;
    g.clearRect(0, 0, w, h); g.drawImage(this.cv, 0, SIZE - h, w, h, 0, 0, w, h);
  }
  /** 화면이 끊겼다 돌아오면 다시 그릴 그림을 맡긴다. 돌려주는 함수를 부르면 뺀다 */
  keep(draw: () => void) { this.live.add(draw); draw(); return () => { this.live.delete(draw); }; }
}

let shared: Vessels | null = null;
/** WebGL 화면은 하나만 만들어 함께 쓴다. 브라우저에서만 부를 것 */
export const vessels = () => shared ??= new Vessels();
