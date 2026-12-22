// 물병과 바다 친구들. 화면에 그리는 일만 하고 기록은 lib/record.ts가 맡는다
const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
// 1단계: 입체 고래를 글자 한 칸이 점 하나인 작은 그림으로 그린다
const WHALE = `
precision highp float;
uniform vec2 res; uniform float aspect, orbit, beat, lift, climb;
const float F = 3.75, S = 1.04, RAD = 1.27;
const vec3 RO = vec3(0., 1.35, 7.4), AIM = vec3(0., .02, 0.);
float smin(float a, float b, float k){ float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
float ell(vec3 p, vec3 r){ float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.) / max(b, .001); }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
// 머리에서 꼬리로 흐르는 물결과, 도는 쪽으로 휘는 등뼈
vec3 pose(vec3 p){
  float w = clamp((.55 - p.x) / 1.7, 0., 1.15);
  p.y -= .20 * w * w * sin(beat + p.x * 1.9) - .02 * sin(beat + 1.2);
  p.z += .17 * p.x * p.x - .05;
  return p;
}
float girth(float s){ return .68 * pow(s, .52) * pow(1. - s, 1.10) + .045 * s; }
float map(vec3 q){
  vec3 p = pose(q);
  float s = clamp((1. - p.x) * .5, .0005, .9995), dx = p.x - (1. - 2. * s);
  float chin = .05 * smoothstep(.75, .15, s) * smoothstep(0., .2, s);
  float e = length(vec2((p.y + chin) * 1.04, p.z * 1.02)) - girth(s);
  float d = abs(dx) < .002 ? e : length(vec2(dx, max(e, 0.)));
  vec3 a = vec3(p.x, p.y, abs(p.z));
  // 꼬리지느러미
  vec3 t = a - vec3(-.98, .0, .0);
  t.xy = rot(.55 * cos(beat - 1.7)) * t.xy;
  t.x += t.z * .52 - .02; 
  d = smin(d, ell(t - vec3(-.05, 0., .20), vec3(.16, .036, .36)), .06);
  // 가슴지느러미
  vec3 f = a - vec3(.36, -.13, .20);
  f.yz = rot(.55 + .22 * sin(beat * .5 + .6)) * f.yz;
  f.x += f.z * .62;
  d = smin(d, ell(f - vec3(0., 0., .16), vec3(.115, .034, .27)), .05);
  // 등지느러미
  vec3 b = p - vec3(-.46, .13, 0.); b.x += b.y * 1.1;
  d = smin(d, ell(b, vec3(.11, .075, .03)), .05);
  return d;
}
void main(){
  vec2 u = (gl_FragCoord.xy * 2. / res - 1.) * vec2(aspect, 1.);
  vec3 f = normalize(AIM - RO), x = normalize(cross(f, vec3(0., 1., 0.))), y = cross(x, f);
  vec3 rd = normalize(mat3(x, y, f) * vec3(u, F));
  float c = cos(orbit), s = sin(orbit);
  vec3 pos = vec3(RAD * c, lift, RAD * s);
  vec3 fw = normalize(vec3(s, climb, -c)), side = normalize(cross(fw, vec3(-.10 * c, 1., .42 - .10 * s))), top = cross(side, fw);
  mat3 M = mat3(fw, top, side);
  vec3 o = (RO - pos) * M / S, d = rd * M;
  float b = dot(o, d), h = b * b - dot(o, o) + 1.9;
  if (h < 0.) discard;
  float t = -b - sqrt(h), e = 1., far = t + 2. * sqrt(h);
  for (int i = 0; i < 90; i++) { e = map(o + d * t); if (e < .004 || t > far) break; t += e * .62; }
  if (e > .012) discard;
  vec3 q = o + d * t; vec2 k = vec2(.006, -.006);
  vec3 n = normalize(k.xyy * map(q + k.xyy) + k.yyx * map(q + k.yyx) + k.yxy * map(q + k.yxy) + k.xxx * map(q + k.xxx));
  vec3 p = pose(q), w = M * n;
  float sz = (1. - p.x) * .5, r = girth(clamp(sz, .001, .999));
  float lit = .5 + .5 * dot(w, normalize(vec3(-.45, .8, .55)));
  float rim = pow(1. - max(dot(n, -d), 0.), 2.5);
  // 등은 짙고 배는 밝다
  float back = smoothstep(-.085, .0, p.y + .05 * sin(p.x * 7.) + .06 * smoothstep(-.1, -.8, p.x));
  float body = step(abs(p.z), r + .03);
  float ink = mix(.42 - .34 * lit, 1.46 - .96 * lit, back);
  float tone = mix(.14, .60 + .75 * (1. - lit), back);
  float throat = (1. - back) * smoothstep(-.25, .0, p.x) * body;
  ink += throat * .30 * smoothstep(.1, .7, sin(p.y * 62.)); tone += throat * .18 * smoothstep(.1, .7, sin(p.y * 62.));
  ink += rim * .28; tone += rim * .22 * (1. - back);
  if (abs(p.z) > r + .02) { ink = mix(ink, .95 - .5 * lit, .8); tone = max(tone, .58); }
  float mouth = abs(p.y + .055 + .10 * (.95 - p.x) * step(p.x, .95)) ;
  if (p.x > .52 && mouth < .017) { ink = 1.; tone = 1.; }
  float eye = length(vec2(p.x - .56, p.y + .035));
  if (eye < .055 && body > .5) { ink = .10; tone = .3; }
  if (eye < .026 && body > .5) { ink = 1.; tone = 1.; }
  float front = step(0., (pos + M * q * S).z);
  gl_FragColor = vec4(clamp(ink, .03, 1.), clamp(tone, 0., 1.), front * 30. / 255., 1.);
}`;
// 열대어(1 검정, 2 주황)와 거북(3). 고래와 같은 방식으로 같은 그림 위에 그린다
const CRITTER = `
precision highp float;
uniform vec2 res; uniform float aspect, beat, kind, size; uniform vec3 pos, head;
const float F = 3.75;
const vec3 RO = vec3(0., 1.35, 7.4), AIM = vec3(0., .02, 0.);
float smin(float a, float b, float k){ float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
float ell(vec3 p, vec3 r){ float a = length(p / r), b = length(p / (r * r)); return a * (a - 1.) / max(b, .001); }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
vec3 pose(vec3 p){
  if (kind > 2.5) return p;
  float w = clamp((.6 - p.x) / 1.6, 0., 1.1);
  p.z += .30 * w * w * sin(beat + p.x * 2.2);
  return p;
}
float fish(vec3 p){
  bool tall = kind < 1.5;
  float d = ell(p - vec3(.12, 0., 0.), tall ? vec3(.62, .52, .17) : vec3(.74, .44, .22));
  d = smin(d, ell(p - vec3(-.52, 0., 0.), vec3(.26, .13, .08)), .10);
  vec3 a = vec3(p.x, abs(p.y), abs(p.z));
  // 갈라진 꼬리
  vec3 t = a - vec3(-.80, .13, 0.); t.xy = rot(-.55) * t.xy;
  d = smin(d, ell(t, vec3(.27, .13, .035)), .06);
  // 등과 배 지느러미: 검은 물고기는 길게 뒤로 뻗는다
  vec3 b = p - vec3(tall ? -.06 : -.05, tall ? .56 : .38, 0.);
  b.x += b.y * (tall ? .85 : .5);
  d = smin(d, ell(b, tall ? vec3(.20, .50, .035) : vec3(.42, .17, .04)), .06);
  vec3 c = p - vec3(tall ? -.08 : -.18, tall ? -.54 : -.36, 0.);
  c.x -= c.y * (tall ? .85 : .5);
  d = smin(d, ell(c, tall ? vec3(.18, .46, .035) : vec3(.26, .15, .04)), .06);
  vec3 f = a - vec3(.20, 0., .17); f.y = p.y + .08;
  f.xz = rot(.7 + .35 * sin(beat * 1.3)) * f.xz;
  return smin(d, ell(f - vec3(-.12, -.03, 0.), vec3(.17, .10, .03)), .03);
}
float turtle(vec3 p){
  float dome = ell(p - vec3(-.05, -.04, 0.), vec3(.68, .36, .54));
  float d = smin(max(dome, -p.y - .08), ell(p - vec3(-.05, -.07, 0.), vec3(.64, .11, .50)), .05);
  d = smin(d, ell(p - vec3(.70, .0, 0.), vec3(.20, .09, .10)), .06);
  d = smin(d, ell(p - vec3(.90, .05 + .02 * sin(beat), 0.), vec3(.19, .135, .13)), .05);
  vec3 a = vec3(p.x, p.y, abs(p.z));
  // 앞발은 날갯짓하듯, 뒷발은 살짝
  vec3 f = a - vec3(.40, -.06, .36); f.yz = rot(.10 + .55 * sin(beat)) * f.yz; f.x += f.z * f.z * 1.1 + f.z * .15;
  d = smin(d, ell(f - vec3(0., 0., .30), vec3(.16, .040, .42)), .05);
  vec3 g = a - vec3(-.52, -.07, .28); g.yz = rot(.25 * sin(beat + 1.8)) * g.yz; g.x += g.z * .8;
  return smin(d, ell(g - vec3(0., 0., .14), vec3(.13, .035, .22)), .05);
}
float map(vec3 q){ vec3 p = pose(q); return kind > 2.5 ? turtle(p) : fish(p); }
float hexline(vec2 h){
  vec2 r = vec2(1., 1.732), k = r * .5, a = mod(h, r) - k, b = mod(h - k, r) - k, g = abs(dot(a, a) < dot(b, b) ? a : b);
  return max(dot(g, normalize(r)), g.x);
}
float band(float x, float at, float w){ return step(abs(x - at), w); }
void main(){
  vec2 u = (gl_FragCoord.xy * 2. / res - 1.) * vec2(aspect, 1.);
  vec3 f = normalize(AIM - RO), x = normalize(cross(f, vec3(0., 1., 0.))), y = cross(x, f);
  vec3 rd = normalize(mat3(x, y, f) * vec3(u, F));
  vec3 fw = normalize(head), side = normalize(cross(fw, vec3(0., 1., kind > 2.5 ? .75 : .10))), top = cross(side, fw);
  mat3 M = mat3(fw, top, side);
  vec3 o = (RO - pos) * M / size, d = rd * M;
  float b = dot(o, d), h = b * b - dot(o, o) + 1.8;
  if (h < 0.) discard;
  float t = -b - sqrt(h), e = 1., far = t + 2. * sqrt(h);
  for (int i = 0; i < 80; i++) { e = map(o + d * t); if (e < .004 || t > far) break; t += e * .6; }
  if (e > .014) discard;
  vec3 q = o + d * t; vec2 k = vec2(.006, -.006);
  vec3 n = normalize(k.xyy * map(q + k.xyy) + k.yyx * map(q + k.yyx) + k.yxy * map(q + k.yxy) + k.xxx * map(q + k.xxx));
  vec3 p = pose(q), w = M * n;
  float lit = .5 + .5 * dot(w, normalize(vec3(-.45, .8, .55))), ink, tone;
  if (kind > 2.5) {
    bool shell = p.y > -.05 && length((p.xz - vec2(-.05, 0.)) / vec2(.69, .55)) < 1.;
    if (shell) {
      ink = 1.02 - .55 * lit; tone = .55 + .3 * (1. - lit);
      if (hexline(p.xz * 3. + vec2(.5, .866)) > .40) { ink = 1.; tone = 1.; }
    } else {
      ink = .80 - .50 * lit; tone = .28;
      if (sin(p.x * 21.) * sin(p.z * 21.) > .45) { ink = .8; tone = .62; }
    }
    if (length(vec2(p.x - .96, p.y - .08)) < .045 && abs(p.z) > .05) { ink = 1.; tone = 1.; }
  } else if (kind < 1.5) {
    ink = 1.14 - .42 * lit; tone = .98 - .22 * lit;
    float s = p.x - p.y * p.y * .35;
    if (band(s, .34, .045) + band(s, -.06, .045) + band(s, -.42, .045) > 0. && abs(p.y) < .62) { ink = .26; tone = .05; }
    float eye = length(vec2(p.x - .55, p.y - .07));
    if (eye < .085) { ink = .15; tone = 0.; }
    if (eye < .04) { ink = 1.; tone = 1.; }
  } else {
    ink = .98 - .58 * lit; tone = .50 + .22 * (1. - lit);
    float s = p.x + p.y * p.y * .4, m = min(abs(s - .40), min(abs(s + .06), abs(s + .56)));
    if (m < .125 && abs(p.y) < .5) { ink = .95; tone = 1.; }
    if (m < .075 && abs(p.y) < .5) { ink = .22; tone = .02; }
    float eye = length(vec2(p.x - .66, p.y - .08));
    if (eye < .05) { ink = 1.; tone = 1.; }
  }
  ink += pow(1. - max(dot(n, -d), 0.), 2.5) * .22;
  float front = step(0., pos.z);
  gl_FragColor = vec4(clamp(ink, .03, 1.), clamp(tone, 0., 1.), (kind * 2. + front) * 30. / 255., 1.);
}`;
// 2단계: 칸마다 명암과 윤곽 방향에 맞는 글자를 고른다. 칸의 위치는 움직이지 않는다
const TYPE = `
precision highp float;
uniform vec2 res, cells; uniform float cell, front, paper; uniform sampler2D whale, atlas;
vec4 at(vec2 c){ return texture2D(whale, (c + .5) / cells); }
void main(){
  vec2 g = gl_FragCoord.xy / cell, c = floor(g), l = fract(g);
  vec4 v = at(c);
  float code = floor(v.b * 255. / 30. + .5), who = floor(code * .5);
  bool on = v.a > .5 && abs(code - who * 2. - front) < .5;
  if (!on) { gl_FragColor = vec4(paper); return; }
  float L = at(c - vec2(1., 0.)).a, R = at(c + vec2(1., 0.)).a, D = at(c - vec2(0., 1.)).a, U = at(c + vec2(0., 1.)).a;
  float A = at(c + vec2(-1., 1.)).a, B = at(c + vec2(1., 1.)).a, C = at(c + vec2(-1., -1.)).a, E = at(c + vec2(1., -1.)).a;
  vec2 e = vec2(B + 2. * R + E - A - 2. * L - C, A + 2. * U + B - C - 2. * D - E);
  float id = 4. + floor(min(v.r, .999) * 7.);
  if (dot(e, e) > 3.) {
    float a = atan(e.y, e.x) / 3.14159265 * 4.;
    float o = mod(floor(a + 4.5), 4.);
    id = o; // 0 ㅣ, 1 역사선, 2 ㅡ, 3 사선
  }
  float m = texture2D(atlas, vec2((id + clamp(l.x, .02, .98)) / 16., l.y)).r;
  vec3 lo = vec3(.55, .70, .97), mi = vec3(.16, .40, .93), hi = vec3(.03, .10, .42);
  if (who > 2.5) { lo = vec3(.68, .66, .42); mi = vec3(.47, .46, .22); hi = vec3(.20, .21, .08); }
  else if (who > 1.5) { lo = vec3(.86, .80, .74); mi = vec3(.97, .43, .04); hi = vec3(.40, .13, .02); }
  else if (who > .5) { lo = vec3(.74, .74, .76); mi = vec3(.30, .30, .33); hi = vec3(.04, .04, .06); }
  vec3 col = v.g < .5 ? mix(lo, mi, v.g * 2.) : mix(mi, hi, v.g * 2. - 1.);
  gl_FragColor = vec4(mix(mix(vec3(1.), col, .03 + .15 * v.g), col, m), 1.);
}`;
const FRAG = `
precision highp float;
uniform vec2 res; uniform float level, tilt, slosh, goal, time; uniform sampler2D grid;
uniform float F, aimY;               // 화면에 담는 넓이와 보는 높이
uniform vec4 lid; uniform float loose, turn; // 뚜껑의 가운데와 기울기, 병에서 떨어진 정도, 돌린 각도
uniform vec4 stream;                 // 물줄기의 아래, 위, 굵기, 시작하는 가로 위치
const vec3 RO = vec3(0., 1.35, 7.4), CAP = vec3(0., 1.38, 0.);
mat3 cam; mat2 R;

float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
// 병의 옆모습을 한 바퀴 돌린 입체
float groove(float y, float at){ y = (y - at) / .038; return exp(-y * y); }
float prof(vec2 q){
  float body = box(q - vec2(0., -.62), vec2(.70, .92), .16);
  // 둥근 어깨
  vec2 e = q - vec2(0., .27), rr = vec2(.70, .84);
  float a = length(e / rr), dome = a * (a - 1.) / max(length(e / (rr * rr)), .001);
  float neck = box(q - vec2(0., 1.0), vec2(.30, .28), .02);
  float d = min(body, dome);
  float h = max(.10 - abs(d - neck), 0.) / .10;
  d = min(d, neck) - h * h * .025;
  // 몸통의 가로 홈
  float g = groove(q.y, .20) + groove(q.y, -.17) + groove(q.y, -.54) + groove(q.y, -.91) + groove(q.y, -1.24);
  return d + .026 * g * smoothstep(.3, .6, q.x);
}
float glass(vec3 p){ return prof(vec2(length(p.xz), p.y)); }
vec3 lidLocal(vec3 p){
  vec3 q = p - vec3(mix(lid.xy, lid.xy * R, loose), lid.z);
  float a = lid.w - tilt * loose, c = cos(a), s = sin(a);
  q.xy = vec2(c * q.x + s * q.y, c * q.y - s * q.x);
  return q + CAP;
}
float cap(vec3 w){ vec3 p = lidLocal(w); vec2 q = vec2(length(p.xz), p.y); return min(box(q - vec2(0., 1.41), vec2(.365, .19), .045), box(q - vec2(0., 1.185), vec2(.385, .03), .02)); }
vec3 up(){ float s = slosh - tilt; return vec3(sin(s), cos(s), 0.); }
float top(vec3 p){ return dot(p - vec3(0., level, 0.), up()); }
float water(vec3 p){ return max(glass(p) + .065, top(p)); }
vec3 nGlass(vec3 p){
  vec2 q = vec2(length(p.xz), p.y), e = vec2(.002, 0.);
  vec2 g = vec2(prof(q + e) - prof(q - e), prof(q + e.yx) - prof(q - e.yx));
  return normalize(vec3(p.xz / max(q.x, .001) * g.x, g.y).xzy);
}
vec3 nCap(vec3 p){ vec2 e = vec2(.002, 0.); return normalize(vec3(cap(p + e.xyy) - cap(p - e.xyy), cap(p + e.yxy) - cap(p - e.yxy), cap(p + e.yyx) - cap(p - e.yyx))); }

// 병 뒤에 있는 글자 격자를 굴절된 방향으로 읽는다
vec3 behind(vec3 p, vec3 d){
  d.z = min(d.z, -.25);
  vec3 w = p + d * ((-1.7 - p.z) / d.z);
  w.xy = R * w.xy;
  vec3 c = (w - RO) * cam;
  vec2 uv = F * c.xy / c.z; uv.x *= res.y / res.x;
  return texture2D(grid, uv * .5 + .5).rgb;
}
float softbox(vec3 r){
  float l = smoothstep(.10, .0, abs(r.x + .62) - .09) * smoothstep(-.35, -.1, r.y) * smoothstep(.75, .5, r.y);
  float s = smoothstep(.05, .0, abs(r.x - .80) - .02) * smoothstep(-.4, -.1, r.y) * smoothstep(.6, .4, r.y);
  return l + .6 * s;
}
void paint(){
  vec3 AIM = vec3(0., aimY, 0.);
  vec2 u = (gl_FragCoord.xy * 2. - res) / res.y;
  vec3 f = normalize(AIM - RO), x = normalize(cross(f, vec3(0., 1., 0.))), y = cross(x, f);
  cam = mat3(x, y, f);
  float c = cos(tilt), s = sin(tilt);
  R = mat2(c, s, -s, c);
  vec3 wd = normalize(cam * vec3(u, F));
  vec3 ro = RO, rd = wd;
  ro.xy = ro.xy * R; rd.xy = rd.xy * R;

  // 바닥 그림자와 물을 통과한 빛
  vec4 col = vec4(0.);
  float tg = (-1.55 - RO.y) / wd.y;
  if (tg > 0.) {
    vec3 g = RO + wd * tg; vec2 q = (g.xz - vec2(.22, -.12)) * vec2(1., 1.15);
    float a = exp(-dot(q, q) * 1.5) * .30 + exp(-dot(g.xz, g.xz) * 3.2) * .25;
    vec2 e = g.xz - lid.xz; a += loose * exp(-dot(e, e) * 7.) * .34 * smoothstep(1.6, -1.3, lid.y);
    col = vec4(vec3(.07, .16, .48) * a, a);
  }
  if (abs(u.x) > .95) { gl_FragColor = col; return; }

  float t = 5., d = 1., near = 1.; bool isCap = false;
  for (int i = 0; i < 80; i++) {
    vec3 p = ro + rd * t; float a = glass(p), b = cap(p);
    d = min(a, b); isCap = b < a; near = min(near, d);
    if (d < .001 || t > 10.) break;
    t += d * .8;
  }
  float px = 2. * t / (F * res.y);
  if (d > .004) {
    float a = smoothstep(px * 1.2, 0., near) * .7;
    gl_FragColor = mix(col, vec4(.30, .42, .74, 1.), a); return;
  }
  vec3 p = ro + rd * t, o;
  if (isCap) {
    vec3 n = nCap(p); p = lidLocal(p); float dif = .5 + .5 * dot(n, normalize(vec3(-.55, .75, .6)));
    o = mix(vec3(.03, .10, .45), vec3(.13, .30, .92), dif);
    o += softbox(reflect(rd, n)) * .35 + pow(1. - max(dot(n, -rd), 0.), 4.) * .25;
    float ring = smoothstep(.014, .0, abs(p.y - 1.225)); o *= 1. - .35 * ring;
    float side = smoothstep(.31, .35, length(p.xz)) * smoothstep(1.25, 1.27, p.y) * smoothstep(1.56, 1.53, p.y);
    o *= 1. + .13 * side * sin((atan(p.x, p.z) + turn) * 64.);
    gl_FragColor = vec4(o, 1.); return;
  }
  vec3 n = nGlass(p); float face = max(dot(n, -rd), 0.), edge = 1. - face;
  vec3 rg = normalize(mix(rd, refract(rd, n, 1. / 1.45), .045));

  // 병 안쪽: 물에 닿는지 확인
  float k = .02, dw = 1., skim = 1.; bool wet = false;
  float above = top(p); bool lid = false;
  if (above > 0.) {
    // 수면 위에서 들어온 시선은 수면과 만나는 점을 바로 구한다
    float fall = -dot(rg, up());
    if (fall > .001) { k = above / fall; skim = glass(p + rg * k) + .065; lid = wet = skim < 0.; }
  }
  if (!wet) k = .02;
  if (!wet) for (int i = 0; i < 60; i++) {
    vec3 q = p + rg * k; dw = water(q); skim = min(skim, dw);
    if (dw < .0015) { wet = true; break; }
    if (k > 3.2 || (k > .2 && glass(q) > .04)) break;
    k += max(dw * .8, .002);
  }
  if (wet) {
    vec3 a = p + rg * k; 
    vec3 nw = lid ? up() : nGlass(a);
    vec3 rw = refract(rg, nw, 1. / 1.33);
    float m = .03;
    for (int i = 0; i < 40; i++) { float e = -water(a + rw * m); if (e < .002) break; m += e * .95; }
    vec3 b = a + rw * m; bool roof = top(b) > glass(b) + .06;
    vec3 ne = roof ? up() : nGlass(b);
    vec3 ex = roof ? reflect(rw, -ne) : refract(rw, -ne, 1.33);
    if (dot(ex, ex) < .01) ex = reflect(rw, -ne);
    ex = mix(rd, ex, .5);
    o = behind(b, normalize(ex));
    o *= exp(-vec3(1.25, .50, .07) * (m * .95 + .12));
    // 아래로 갈수록 조금 깊게, 바닥에는 모인 빛
    o *= mix(.86, 1.05, smoothstep(-1.5, level, a.y));
    o += vec3(.25, .45, .5) * exp(-pow((a.y + 1.28) * 5., 2.)) * .35 * face;
    if (lid) {
      float rim = smoothstep(.07, .0, abs(glass(a) + .065));
      o = mix(o, vec3(.62, .82, 1.), .42) ;
      o = mix(o, vec3(.90, .97, 1.), rim * .65);
    } else {
      float line = smoothstep(.022, .004, abs(top(a)));
      o = mix(o, vec3(.10, .27, .80), line * .55);
    }
  } else {
    o = behind(p + rg * .5, rg) * vec3(.955, .975, .995);
    // 뒷벽
    float h = .3;
    for (int i = 0; i < 24; i++) { float e = -glass(p + rg * h); if (e < .002) break; h += e; }
    vec3 nb = nGlass(p + rg * h);
    o *= 1. - .22 * pow(1. - abs(dot(nb, rg)), 3.);
    o = mix(o, vec3(.22, .47, .88), smoothstep(px * 1.4, 0., skim) * .8);
  }
  // 유리 두께: 가장자리로 갈수록 짙어진다
  o *= mix(vec3(1.), vec3(.42, .56, .84), pow(edge, 3.) * .9);
  o = mix(o, vec3(1.), smoothstep(.62, .72, edge) * smoothstep(.86, .76, edge) * .38);
  o = mix(o, vec3(1.), softbox(reflect(rd, n)) * .62);

  // 뚜껑을 딴 병의 입구
  if (loose > 0. && p.y > 1.262 && n.y > .4) {
    float r = length(p.xz);
    o = mix(vec3(.90, .96, 1.), mix(vec3(.20, .42, .86), vec3(.52, .72, .97), smoothstep(-.2, .22, -p.z)), smoothstep(.262, .235, r));
  }

  // 한 잔마다 눈금
  float ang = atan(p.x, p.z), v = (p.y + 1.38) / 1.98 * goal;
  float i0 = floor(v + .5);
  if (i0 > .5 && i0 < goal + .5) {
    float line = smoothstep(.011, .004, abs(v - i0) * 1.98 / goal);
    float span = smoothstep(.01, .0, abs(ang - .44) - (i0 > goal - .5 ? .17 : .09));
    bool under = p.y < level;
    o = mix(o, under ? vec3(1.) : vec3(.07, .22, .84), line * span * .9);
  }
  gl_FragColor = vec4(clamp(o, 0., 1.), 1.);
}
void main(){
  paint();
  if (stream.z <= 0.) return;
  // 병 한가운데로 떨어지는 물줄기와 수면에 튀는 물
  vec2 u = (gl_FragCoord.xy * 2. - res) / res.y;
  vec3 f = normalize(vec3(0., aimY, 0.) - RO), x = normalize(cross(f, vec3(0., 1., 0.))), y = cross(x, f);
  vec3 wd = x * u.x + y * u.y + f * F, P = RO - wd * (RO.z / wd.z);
  float k = smoothstep(1.30, 1.66, P.y), px = 4. / (F * res.y) * 3.7;
  float w = stream.z * (1. + .16 * sin(P.y * 10. + time * 21.) + .10 * sin(P.y * 23. + time * 34.)), off = P.x - stream.w * k * k - .008 * sin(P.y * 6. + time * 15.);
  float a = smoothstep(px, -px, abs(off) - w) * smoothstep(-.02, .03, P.y - stream.x) * smoothstep(.0, -.03, P.y - stream.y);
  vec3 c = mix(vec3(.20, .50, .96), vec3(.86, .95, 1.), smoothstep(.55, .0, abs(off / w + .35)));
  gl_FragColor = mix(gl_FragColor, vec4(c, 1.), a * .92);
  float hit = smoothstep(.12, .0, stream.x - level), e = length(vec2(P.x, (P.y - level) * 3.4)), ring = fract(time * 2.2);
  float foam = smoothstep(.12, .07, e) + smoothstep(.035, .0, abs(e - .10 - ring * .34)) * (1. - ring);
  gl_FragColor = mix(gl_FragColor, vec4(1.), clamp(foam, 0., 1.) * hit * .75 * step(.01, level + 1.4));
}`;
type Pass = { pr: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
type Target = { tex: WebGLTexture; fb: WebGLFramebuffer; size: (w: number, h: number) => void };
type Swimmer = { kind: number; z: number; size?: number; beat?: number; pos?: number[]; head?: number[] };
/** 그림에 필요한 것이 모두 준비됐을 때만 있다 */
type Kit = { gl: WebGLRenderingContext; glass: Pass; back: Target; friends: Friends | null };
/** 글자로 그린 고래, 열대어, 거북. 첫 화면에서만 헤엄친다 */
type Friends = { whale: Pass; critter: Pass; type: Pass; small: Target; glyphs: WebGLTexture };
/** 뚜껑의 자리: 가운데(x, y, z), 기울기, 병에서 떨어진 정도, 돌린 각도 */
type Lid = [number, number, number, number, number, number];

const SHUT: Lid = [0, 1.38, 0, 0, 0, 0], ASIDE: Lid = [1.16, -1.32, 0.42, 0, 1, 13];
const LID_MS = 1500, MOUTH = 1.62, LIP_X = -0.17;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);
/** 돌려서 연 뒤 포물선을 그리며 병 옆에 내려앉는다 */
function lidAt(t: number): Lid {
  if (t <= 0) return SHUT;
  if (t >= 1) return ASIDE;
  const a = ease(Math.min(1, t / 0.42)), b = Math.max(0, (t - 0.42) / 0.58), f = Math.min(1, b / 0.8), land = b > 0.8 ? Math.sin(((b - 0.8) / 0.2) * Math.PI) * 0.09 : 0;
  const y0 = 1.38 + 0.34 * a;
  return [ASIDE[0] * f, mix(y0, ASIDE[1], f * f) + Math.sin(f * Math.PI) * 0.42 + land, ASIDE[2] * f, -Math.PI * 2 * ease(f), t > 0.05 ? 1 : t / 0.05, 13 * a];
}

export class Sea {
  private cups = 0; private goal = 8;
  private fill: number | null = null;
  private slosh = 0; private sv = 0; private tilt = 0; private aim = 0; private time = 0;
  private W = 0; private H = 0; private cell = 3; private cols = 0; private rows = 0;
  private kit: Kit | null = null;
  private lidT = 0; private lidFrom = 0; private lidDone: (() => void) | null = null;
  private flow: { on: number; off: number; from: number; to: number; ms: number } | null = null;
  private near: number; private aimY: number;
  private lost = false; private dirty = true; private raf = 0; private last = 0;
  private mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  private off = new AbortController();
  private watch: ResizeObserver;

  /** hero는 첫 화면: 바다 친구들이 있고 병을 크게 본다. 아니면 물을 부을 자리를 위해 조금 멀리서 본다 */
  constructor(private stage: HTMLElement, private wc: HTMLCanvasElement, private hero: boolean) {
    this.near = hero ? 3.75 : 3.05; this.aimY = hero ? 0.02 : 0.42;
    const signal = this.off.signal;
    this.initGL();
    // 휴대폰에서 그래픽이 잠시 끊겼다 돌아오면 다시 준비한다
    wc.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.kit = null; this.lost = true; }, { signal });
    wc.addEventListener('webglcontextrestored', () => { this.lost = false; this.initGL(); this.layout(); }, { signal });
    this.mq.addEventListener('change', this.start, { signal });
    this.watch = new ResizeObserver(() => { this.layout(); this.frame(0); });
    this.watch.observe(stage);
    stage.addEventListener('pointermove', (e) => {
      if (this.still()) return;
      const b = stage.getBoundingClientRect();
      this.aim = -((e.clientX - b.left) / b.width - 0.5) * 0.16;
    }, { signal });
    stage.addEventListener('pointerleave', () => { this.aim = 0; }, { signal });
    this.layout(); this.start();
    if (hero) document.fonts?.load("700 14px 'IBM Plex Sans KR'", '물ㅁㄹㅇㅅㅡㅣ').then(() => { if (this.kit?.friends && !signal.aborted) { this.atlas(this.kit.gl, this.kit.friends); this.dirty = true; this.frame(0); } }).catch(() => {});
  }
  /** 화면에서 사라질 때 모든 움직임과 듣기를 멈춘다 */
  dispose() { cancelAnimationFrame(this.raf); this.watch.disconnect(); this.off.abort(); }
  private start = () => {
    cancelAnimationFrame(this.raf);
    this.last = performance.now();
    if (this.still()) { this.fill = null; this.slosh = this.sv = this.tilt = this.aim = 0; this.frame(0); }
    else this.raf = requestAnimationFrame(this.tick);
  };
  private tick = (now: number) => {
    if (now - this.last >= 15) { const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.frame(dt); }
    this.raf = requestAnimationFrame(this.tick);
  };
  private still() { return this.mq.matches; }
  /** 뚜껑을 연다(또는 새 날에 닫혀 있다). play면 여는 모습을 보여주고 done을 부른다 */
  setLid(open: boolean, play = false, done?: () => void) {
    if (open && play && !this.still() && this.kit) { this.lidFrom = performance.now(); this.lidDone = done ?? null; this.dirty = true; return; }
    this.lidFrom = 0; this.lidT = open ? 1 : 0; this.dirty = true;
    if (this.still()) this.frame(0);
    done?.();
  }
  /** wait 뒤에 물줄기가 ms 동안 떨어지며 to(0~1)까지 채운다 */
  pour(to: number, wait: number, ms: number) {
    const on = performance.now() + wait;
    this.flow = { on, off: on + ms, from: this.fill ?? 0, to, ms };
  }
  stopPour() { this.flow = null; this.dirty = true; }
  /** 그릇의 주둥이가 올 자리: #stage 안의 px과, 그 거리에서 1만큼의 길이가 몇 px인지 */
  mouth() {
    const H = this.H || 1, fy = this.aimY - 1.35, len = Math.hypot(fy, 7.4), f = [fy / len, -7.4 / len], up = [-f[1], f[0]];
    const y = MOUTH - 1.35, z = -7.4, depth = y * f[0] + z * f[1], scale = (this.zoom / depth) * (H / 2);
    return { x: this.stage.clientWidth / 2 + LIP_X * scale, y: H / 2 - (y * up[0] + z * up[1]) * scale, scale };
  }
  /** 좁고 긴 화면에서는 옆에 놓인 뚜껑까지 보이게 물러선다 */
  private get zoom() { return this.hero ? this.near : Math.min(this.near, (7.4 / 1.75) * (this.stage.clientWidth / (this.H || 1))); }
  get ok() { return this.kit !== null; }
  // 마신 잔 수와 목표를 알려주면 물이 그만큼 차오른다
  set(cups: number, goal: number) {
    if (cups === this.cups && goal === this.goal) return;
    if (!this.still() && cups !== this.cups) this.sv += cups > this.cups ? 0.75 : -0.4;
    this.cups = cups; this.goal = goal; this.dirty = true;
    if (this.still()) { this.fill = null; this.frame(0); }
  }
  private initGL() {
    const gl = this.wc.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return;
    const make = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
    const link = (src: string, names: string[]): Pass | null => {
      const pr = gl.createProgram();
      gl.attachShader(pr, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, make(gl.FRAGMENT_SHADER, src));
      gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
      const u: Pass['u'] = {}; for (const k of names) u[k] = gl.getUniformLocation(pr, k);
      return { pr, u };
    };
    const target = (filter: number): Target => {
      const tex = gl.createTexture(), fb = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, filter);
      const size = (w: number, h: number) => {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      };
      return { tex, fb, size };
    };
    const glass = link(FRAG, ['res', 'level', 'tilt', 'slosh', 'goal', 'grid', 'time', 'F', 'aimY', 'lid', 'loose', 'turn', 'stream']);
    if (!glass) return;
    const make3 = (): Friends | null => {
    const whale = link(WHALE, ['res', 'aspect', 'orbit', 'beat', 'lift', 'climb']);
    const critter = link(CRITTER, ['res', 'aspect', 'beat', 'kind', 'size', 'pos', 'head']);
    const type = link(TYPE, ['res', 'cells', 'cell', 'front', 'paper', 'whale', 'atlas']);
    return whale && critter && type && { whale, critter, type, small: target(gl.NEAREST), glyphs: gl.createTexture() };
    };
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.kit = { gl, glass, back: target(gl.LINEAR), friends: this.hero ? make3() : null };
    if (this.kit.friends) this.atlas(gl, this.kit.friends);
  }
  // 글자판: 앞의 넷은 윤곽용, 나머지는 옅은 글자에서 짙은 글자 순서
  private atlas(gl: WebGLRenderingContext, { glyphs }: Friends) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 64;
    const g = c.getContext('2d')!;
    g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 64); g.fillStyle = g.strokeStyle = '#fff';
    g.lineWidth = 11; g.lineCap = 'round';
    [[32, 6, 32, 58], [8, 8, 56, 56], [6, 32, 58, 32], [8, 56, 56, 8]].forEach((l, i) => { g.beginPath(); g.moveTo(i * 64 + l[0], l[1]); g.lineTo(i * 64 + l[2], l[3]); g.stroke(); });
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    ['·', 'ㅡ', 'ㅅ', 'ㅇ', 'ㅁ', 'ㄹ', '물'].forEach((ch, i) => {
      const x = (i + 4) * 64;
      if (i === 0) { g.beginPath(); g.arc(x + 32, 32, 8, 0, 7); g.fill(); return; }
      // 칸에 꽉 차도록 실제 글자 크기에 맞춰 넣는다
      g.font = "700 64px 'IBM Plex Sans KR', sans-serif";
      const m = g.measureText(ch), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
      const kx = Math.min(1.7, 56 / Math.max(w, 1)), ky = i === 1 ? 1 : Math.min(1.7, 56 / Math.max(h, 1));
      g.save(); g.translate(x + 32, 32); g.scale(kx, ky);
      g.fillText(ch, (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
      g.restore();
    });
    gl.bindTexture(gl.TEXTURE_2D, glyphs);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  private layout() {
    const W = this.wc.clientWidth, H = this.wc.clientHeight;
    if (!W || !H) return;
    const q = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(2.4e6 / (W * H)));
    this.W = W; this.H = H;
    this.wc.width = Math.round(W * q); this.wc.height = Math.round(H * q);
    this.cell = Math.max(3, Math.round(Math.max(3.2, Math.min(4.6, W / 215)) * q));
    this.cols = Math.ceil(this.wc.width / this.cell); this.rows = Math.ceil(this.wc.height / this.cell);
    if (this.kit) { this.kit.friends?.small.size(this.cols, this.rows); this.kit.back.size(this.wc.width, this.wc.height); }
    this.dirty = true;
  }
  private frame(dt: number) {
    if (!this.W || !this.stage.clientWidth) return;
    this.time += dt;
    let changed = this.hero && dt > 0;
    const now = performance.now();
    if (this.lidFrom) {
      this.lidT = Math.min(1, (now - this.lidFrom) / LID_MS); changed = true;
      if (this.lidT === 1) { this.lidFrom = 0; this.lidDone?.(); this.lidDone = null; }
    }
    // 물: 차오르며 살짝 출렁이고 곧 잔잔해진다
    const to = Math.min(1, this.cups / this.goal);
    if (this.fill === null) this.fill = to;
    if (this.flow) {
      const f = this.flow, p = ease(Math.max(0, Math.min(1, (now - f.on - 160) / f.ms)));
      this.fill = mix(f.from, f.to, p); changed = true;
      if (now > f.on + 160 && now < f.off) this.sv += Math.sin(now / 90) * dt * 1.6;
    }
    const gap = this.flow ? 0 : to - this.fill;
    if (Math.abs(gap) > 0.0004) { this.fill += gap * Math.min(1, dt * 2.2); changed = true; }
    const lean = (this.aim - this.tilt) * Math.min(1, dt * 5);
    this.tilt += lean;
    this.sv += (-60 * this.slosh - 3.2 * this.sv) * dt - lean * 2.5;
    this.slosh += this.sv * dt;
    if (Math.abs(lean) > 0.00005 || Math.abs(this.slosh) + Math.abs(this.sv) > 0.0008) changed = true;
    if (changed || this.dirty) this.render(this.fill);
    this.dirty = false;
  }
  private render(full: number) {
    const level = -1.38 + 1.98 * full;
    if (this.lost) return;
    if (!this.kit) { this.flat(level); return; }
    const { gl, back, friends } = this.kit, w = this.wc.width, h = this.wc.height;
    const pass = (p: Pass, fb: WebGLFramebuffer | null, pw: number, ph: number) => { gl.useProgram(p.pr); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, pw, ph); };
    const bind = (n: number, tex: WebGLTexture, loc: WebGLUniformLocation | null) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(loc, n); };
    const fill = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.BLEND);

    const t = this.time, c = this.kit.glass;
    let front = () => {};
    gl.clearColor(0, 0, 0, 0);
    if (friends) {
    const { whale: a, critter: d, type: b, small, glyphs } = friends;
    pass(a, small.fb, this.cols, this.rows);
    gl.clear(gl.COLOR_BUFFER_BIT);
    {
      const whale = 2.5 - t * 0.27;
      // 종류, 크기, 도는 반지름, 높이, 시작 각도, 도는 속도, 지느러미 박자
      const swim: Swimmer[] = [
        [1, 0.40, 1.42, -1.02, 0.75, -0.20, 5.2],
        [2, 0.38, 1.36, -0.50, 4.3, 0.33, 6.4],
        [3, 0.47, 1.28, 1.16, 5.75, -0.15, 1.7]
      ].map(([kind, size, rad, high, from, speed, fin]) => {
        const q = from + t * speed, m = Math.sign(speed), sway = t * 0.4 + kind * 2;
        return { kind, size, beat: t * fin, z: rad * Math.sin(q),
          pos: [rad * Math.cos(q), high + Math.sin(sway) * 0.10, rad * Math.sin(q)],
          head: [-m * Math.sin(q), Math.cos(sway) * 0.12, m * Math.cos(q)] };
      });
      swim.push({ kind: 0, z: 1.27 * Math.sin(whale) });
      // 먼 것부터 그려서 가까운 것이 위에 오게 한다
      swim.sort((m, n) => m.z - n.z).forEach((v) => {
        const p = v.kind ? d : a;
        gl.useProgram(p.pr);
        gl.uniform2f(p.u.res, w / this.cell, h / this.cell); gl.uniform1f(p.u.aspect, w / h);
        if (v.pos && v.head) {
          gl.uniform1f(p.u.beat, v.beat ?? 0); gl.uniform1f(p.u.kind, v.kind); gl.uniform1f(p.u.size, v.size ?? 0);
          gl.uniform3fv(p.u.pos, v.pos); gl.uniform3fv(p.u.head, v.head);
        } else {
          gl.uniform1f(p.u.orbit, whale); gl.uniform1f(p.u.beat, t * 2.1);
          gl.uniform1f(p.u.lift, 0.32 + Math.sin(t * 0.31) * 0.22); gl.uniform1f(p.u.climb, Math.cos(t * 0.31) * 0.18);
        }
        fill();
      });
    }
    const type = (front: number, paper: number) => {
      gl.uniform2f(b.u.cells, this.cols, this.rows); gl.uniform1f(b.u.cell, this.cell); gl.uniform1f(b.u.front, front); gl.uniform1f(b.u.paper, paper);
      bind(0, small.tex, b.u.whale); bind(1, glyphs, b.u.atlas); fill();
    };
    // 물병 뒤쪽 고래 → 화면과 굴절용 그림
    pass(b, back.fb, w, h); type(0, 1);
    pass(b, null, w, h); type(0, 0);
    front = () => { pass(b, null, w, h); type(1, 0); };
    } else {
      gl.bindFramebuffer(gl.FRAMEBUFFER, back.fb); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    }
    gl.enable(gl.BLEND);
    pass(c, null, w, h);
    bind(0, back.tex, c.u.grid);
    gl.uniform2f(c.u.res, w, h);
    gl.uniform1f(c.u.level, full < 0.004 ? -3 : level);
    gl.uniform1f(c.u.tilt, this.tilt); gl.uniform1f(c.u.slosh, this.slosh); gl.uniform1f(c.u.goal, this.goal);
    const lid = lidAt(this.lidT), now = performance.now(), f = this.flow;
    gl.uniform1f(c.u.time, (now / 1000) % 60); gl.uniform1f(c.u.F, this.zoom); gl.uniform1f(c.u.aimY, this.aimY);
    gl.uniform4f(c.u.lid, lid[0], lid[1], lid[2], lid[3]); gl.uniform1f(c.u.loose, lid[4]); gl.uniform1f(c.u.turn, lid[5]);
    // 물줄기의 머리가 먼저 떨어지고, 다 부으면 꼬리가 따라 떨어진다
    const drop = (at: number) => MOUTH - 14 * (Math.max(0, now - at) / 1000) ** 2 - 1.5 * Math.max(0, now - at) / 1000;
    const low = f ? Math.max(level, drop(f.on)) : 0, high = f ? drop(f.off) : 0;
    gl.uniform4f(c.u.stream, low, high, f && now > f.on && high > low ? 0.05 : 0, LIP_X);
    fill();
    // 물병 앞쪽을 지나는 고래
    front();
  }
  // 3D를 쓸 수 없는 기기에서는 평면 물병
  private flat(level: number) {
    const g = this.wc.getContext('2d'); if (!g) return;
    const w = this.wc.width, h = this.wc.height, u = h * 0.25;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
    g.setTransform(u, 0, 0, -u, w / 2, h / 2);
    const p = new Path2D('M-.3 1.2V1.03C-.55 .93-.7 .6-.7 .27V-1.37Q-.7-1.54-.53-1.54H.53Q.7-1.54.7-1.37V.27C.7 .6 .55 .93 .3 1.03V1.2Z');
    g.save(); g.clip(p); g.fillStyle = 'rgba(18,86,214,.6)'; g.fillRect(-1, -1.6, 2, level + 1.6); g.restore();
    g.lineWidth = 0.05; g.strokeStyle = '#6f8fe0'; g.stroke(p);
    g.fillStyle = '#1238d6'; g.fillRect(-0.37, 1.16, 0.74, 0.44);
  }
}
