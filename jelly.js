/* Stretchy 3D jelly letters. Needs THREE (three.min.js, r159) loaded first. */
(() => {
'use strict';

/* ---------- 1. Letter shapes: tubes [x, y, radius], rings, cuts. Baseline y = 168, y points down. ---------- */
const GLYPHS = {
  o: {rings: [[80, 109, 67, 60, 27]]},
  p: {rings: [[94, 109, 66, 60, 27]], tubes: [[[38, 72, 22], [35, 130, 21], [36, 197, 25]]]},
  r: {tubes: [[[37, 74, 24], [39, 110, 21], [36, 144, 25]], [[40, 116, 19], [58, 86, 22], [92, 77, 25]]]},
  t: {tubes: [[[54, 34, 25], [51, 78, 21], [52, 118, 22], [68, 143, 23], [98, 141, 24]], [[24, 78, 18], [58, 77, 18], [96, 77, 19]]]},
  f: {tubes: [[[108, 36, 24], [80, 31, 22], [57, 54, 22], [54, 100, 21], [52, 144, 25]], [[24, 86, 18], [56, 85, 18], [94, 85, 19]]]},
  l: {tubes: [[[36, 33, 25], [39, 86, 20], [35, 143, 25]]]},
  m: {tubes: [[[36, 74, 23], [38, 110, 20], [35, 144, 24]], [[38, 104, 18], [56, 77, 20], [84, 77, 21], [99, 106, 20], [98, 144, 24]], [[101, 104, 18], [119, 77, 20], [147, 77, 21], [162, 106, 20], [161, 144, 24]]]},
  y: {tubes: [[[34, 75, 24], [37, 114, 21], [62, 143, 22], [96, 130, 20]], [[104, 75, 24], [104, 132, 21], [94, 180, 22], [56, 197, 23]]]},
  j: {tubes: [[[64, 83, 24], [65, 130, 20], [57, 180, 22], [27, 195, 23]], [[64, 28, 24.5], [64, 28.1, 24.5]]]},
  e: {rings: [[80, 109, 67, 60, 0]], cuts: [[[64, 94, 9], [80, 89, 12], [97, 94, 9]], [[66, 129, 10], [100, 129, 9.5], [132, 124, 9], [170, 114, 9]]]},
  c: {tubes: [[[123, 78, 22], [94, 70, 21], [56, 77, 21], [38, 109, 21], [56, 141, 21], [94, 148, 21], [123, 140, 22]]]},
  s: {tubes: [[[107, 69, 19], [76, 65, 17], [43, 79, 17.5], [58, 103, 17], [92, 113, 17], [107, 135, 17.5], [76, 152, 17], [37, 148, 19.5]]]},
  i: {tubes: [[[36, 83, 24], [38, 112, 18], [35, 145, 23.5]], [[36, 28, 24.5], [36, 28.1, 24.5]]]},
  /* extra letters for the "jullian" logo */
  u: {tubes: [[[36, 74, 24], [37, 116, 21], [62, 145, 21], [94, 137, 20], [108, 112, 19]], [[111, 74, 24], [109, 110, 21], [112, 144, 24]]]},
  a: {rings: [[80, 109, 66, 60, 25]], tubes: [[[124, 74, 23], [126, 110, 21], [125, 144, 25]]]},
  n: {tubes: [[[36, 74, 23], [38, 110, 20], [35, 144, 24]], [[38, 104, 18], [58, 77, 20], [89, 77, 21], [107, 106, 20], [106, 144, 24]]]}
};
const BASE = 168, PAD = 14, GH = 235, TOP = 4, BOTTOM = 223;   // units
const COLOURS = ['#e4002b', '#ffc400', '#6a1fff', '#00a862', '#ff6a13', '#1e8bff', '#f5259b', '#b5e600', '#e4002b'];

/* ---------- 2. The one stretchiness number ---------- */
const flex = .66;                       // 0 firm, 1 very loose
const SPRING = 620 * Math.pow(.1, flex);
const DAMPING = 12 - 9.6 * flex;
const REACH = 26 * Math.pow(38, flex);

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- 3. Drawing a letter on a small hidden canvas ---------- */
function drawMask(ch) {
  const g = GLYPHS[ch];
  let xMax = 0;
  (g.rings || []).forEach(r => xMax = Math.max(xMax, r[0] + r[2]));
  (g.tubes || []).forEach(t => t.forEach(p => xMax = Math.max(xMax, p[0] + p[2])));
  const W = Math.ceil(xMax) + PAD * 2, H = GH + PAD * 2;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d', {willReadFrequently: true});
  c.translate(PAD, PAD);
  const dot = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const tube = pts => {
    const at = i => pts[clamp(i, 0, pts.length - 1)];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = at(i - 1), b = at(i), d = at(i + 1), e = at(i + 2);
      const n = Math.max(2, Math.ceil(Math.hypot(d[0] - b[0], d[1] - b[1])));
      for (let k = 0; k <= n; k++) {
        const t = k / n, q = [0, 1, 2].map(j => .5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t * t * t));
        dot(q[0], q[1], Math.max(1, q[2]));
      }
    }
  };
  (g.rings || []).forEach(r => {
    c.beginPath(); c.ellipse(r[0], r[1], r[2], r[3], 0, 0, 7); c.fill();
    if (r[4]) { c.globalCompositeOperation = 'destination-out'; dot(r[0], r[1], r[4]); c.globalCompositeOperation = 'source-over'; }
  });
  (g.tubes || []).forEach(tube);
  c.globalCompositeOperation = 'destination-out';
  (g.cuts || []).forEach(tube);
  const px = c.getImageData(0, 0, W, H).data, F = new Float32Array(W * H);
  for (let i = 0; i < F.length; i++) F[i] = px[i * 4 + 3] / 255;
  return {W, H, F: blur(F, W, H, 16)};
}
function blur(src, W, H, times) {
  let a = src.slice(), b = new Float32Array(a.length);
  while (times--) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; b[i] = (a[i - (x > 0)] + 2 * a[i] + a[i + (x < W - 1)]) / 4;
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; a[i] = (b[i - (y > 0 ? W : 0)] + 2 * b[i] + b[i + (y < H - 1 ? W : 0)]) / 4;
    }
  }
  return a;
}

/* ---------- 4. Inflating it: Poisson solve, then one front-and-back mesh ---------- */
const cache = {};
function inflate(ch) {
  if (cache[ch]) return cache[ch];
  const {W, H, F} = drawMask(ch), N = W * H, IN = i => F[i] > .5, C = .19;
  const u = new Float32Array(N), cells = [], near = [-1, 1, -W, W];
  // Where a neighbour is outside, use the true distance to the outline so the rim stays smooth.
  const ghost = new Float32Array(N * 4), diag = new Float32Array(N);
  for (let i = 0; i < N; i++) if (IN(i)) {
    cells.push(i); let d = 4;
    for (let k = 0; k < 4; k++) if (!IN(i + near[k])) {
      const t = clamp((F[i] - .5) / (F[i] - F[i + near[k]] + 1e-6), .08, 1);
      ghost[i * 4 + k] = (t - 1) / t; d += (1 - t) / t;
    }
    diag[i] = d;
  }
  for (let pass = 0; pass < 220; pass++) for (const i of cells)
    u[i] += 1.9 * ((u[i - 1] + u[i + 1] + u[i - W] + u[i + W] + 4 * C) / diag[i] - u[i]);
  const val = (i, k) => IN(i + near[k]) ? u[i + near[k]] : u[i] * ghost[i * 4 + k];

  let x0 = 1e9, x1 = -1e9;
  const L = new Float32Array(H).fill(1e9), R = new Float32Array(H).fill(-1e9);
  for (const i of cells) { const x = i % W, y = (i / W) | 0; L[y] = Math.min(L[y], x); R[y] = Math.max(R[y], x); x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
  const cx = (x0 + x1) / 2;             // letter centre, canvas pixels

  const pos = [], nor = [], thick = [], idx = [], rim = [];
  const front = new Int32Array(N).fill(-1), hE = new Int32Array(N).fill(-1), vE = new Int32Array(N).fill(-1);
  const push = (x, y, z, nx, ny, nz, th) => {
    const l = Math.hypot(nx, ny, nz) || 1;
    pos.push(x - cx, BASE + PAD - y, z); nor.push(nx / l, -ny / l, nz / l); thick.push(th);
    return pos.length / 3 - 1;
  };
  const zMax = Math.sqrt(3 * cells.reduce((m, i) => Math.max(m, u[i]), 0));
  const corner = i => {
    if (front[i] < 0) {
      const x = i % W, y = (i / W) | 0, z = Math.sqrt(3 * Math.max(u[i], 0));
      const gx = -1.5 * (val(i, 1) - val(i, 0)) / 2, gy = -1.5 * (val(i, 3) - val(i, 2)) / 2;
      front[i] = push(x, y, z, gx, gy, z, z / zMax); push(x, y, -z, gx, gy, -z, z / zMax);
    }
    return front[i];
  };
  const grad = i => [F[i + 1] - F[i - 1], F[i + W] - F[i - W]];
  const edge = (i, j, map) => {
    if (map[i] < 0) {
      const t = (F[i] - .5) / (F[i] - F[j]), a = grad(i), b = grad(j);
      const x = i % W + (j === i + 1 ? t : 0), y = ((i / W) | 0) + (j === i + W ? t : 0);
      map[i] = push(x, y, 0, -(a[0] + (b[0] - a[0]) * t), -(a[1] + (b[1] - a[1]) * t), 0, 0);
      rim.push(x - cx, BASE + PAD - y);
    }
    return -map[i] - 1;                 // negative = shared rim vertex
  };
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
    const a = y * W + x, b = a + 1, d = a + W, c = d + 1, poly = [];
    if (IN(a)) poly.push(corner(a)); if (IN(a) !== IN(b)) poly.push(edge(a, b, hE));
    if (IN(b)) poly.push(corner(b)); if (IN(b) !== IN(c)) poly.push(edge(b, c, vE));
    if (IN(c)) poly.push(corner(c)); if (IN(c) !== IN(d)) poly.push(edge(d, c, hE));
    if (IN(d)) poly.push(corner(d)); if (IN(d) !== IN(a)) poly.push(edge(a, d, vE));
    const f = v => v < 0 ? -v - 1 : v, k = v => v < 0 ? -v - 1 : v + 1;
    for (let n = 1; n < poly.length - 1; n++) {
      idx.push(f(poly[0]), f(poly[n + 1]), f(poly[n]));
      idx.push(k(poly[0]), k(poly[n]), k(poly[n + 1]));
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('thick', new THREE.Float32BufferAttribute(thick, 1));
  geo.setIndex(idx);

  // Soft shadow made from the letter's own blurred shape
  const M = 26, SW = W + M * 2, SH = H + M * 2, S = new Float32Array(SW * SH);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) S[(y + M) * SW + x + M] = F[y * W + x];
  const soft = blur(S, SW, SH, 110), tex = new Uint8Array(SW * SH * 4);
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) tex[((SH - 1 - y) * SW + x) * 4 + 3] = soft[y * SW + x] * 255;
  const shadow = new THREE.DataTexture(tex, SW, SH, THREE.RGBAFormat);
  shadow.magFilter = shadow.minFilter = THREE.LinearFilter; shadow.needsUpdate = true;
  const plane = new THREE.PlaneGeometry(SW, SH, 28, 32);
  plane.translate((W - 1) / 2 - cx, BASE + PAD - (H - 1) / 2, 0);

  return cache[ch] = {W, H, F, L, R, cx, half: (x1 - x0) / 2, geo, plane, shadow, rim: rim.filter((_, i) => ((i / 2) | 0) % 6 === 0)};
}

/* ---------- 5. Shaders ---------- */
const BEND = `
uniform vec2 uG, uD; uniform float uFar; uniform vec3 uDent;
vec3 bend(vec3 p){
  vec2 e = p.xy - uDent.xy;
  if (p.z > 0.) p.z *= 1. - uDent.z * exp(-dot(e, e) / 620.);
  float m = length(uD);
  if (m < .001) return p;
  vec2 a = uD / m, n = vec2(-a.y, a.x), q = p.xy - uG;
  float s = dot(q, a), t = dot(q, n);
  float w = smoothstep(-uFar, 0., s);
  float side = mix(1., exp(-t * t / 5000.), .4);
  float thin = 1. - (1. - inversesqrt(1. + m / uFar)) * 4. * w * (1. - w);
  p.z *= thin;
  p.xy = uG + a * s + n * t * thin + uD * w * side;
  return p;
}`;
const VERT = `attribute float thick; varying vec3 vN; varying vec2 vR; varying float vT; uniform vec2 uHalf;` + BEND + `
void main(){
  vec3 t1 = normalize(cross(normal, abs(normal.z) < .9 ? vec3(0., 0., 1.) : vec3(1., 0., 0.))), t2 = cross(normal, t1);
  vec3 p = bend(position);
  vec3 n = cross(bend(position + t1 * .5) - p, bend(position + t2 * .5) - p);
  vN = normalize(normalMatrix * n);
  vR = vec2(position.x / uHalf.x, (position.y - 58.) / uHalf.y);
  vT = thick;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`;
const FRAG = `
varying vec3 vN; varying vec2 vR; varying float vT; uniform vec3 uCol, uDeep, uGlow;
/* a small studio, evaluated per pixel at roughness .09 */
float slab(vec2 p, vec2 c, vec2 h, float r){ vec2 d = smoothstep(h + r, h - r, abs(p - c)); return d.x * d.y; }
void main(){
  vec3 N = normalize(vN); float nv = clamp(N.z, 0., 1.);
  vec3 R = vec3(2. * N.z * N.xy, 2. * N.z * N.z - 1.);
  // colour: deep at the top and edges, glowing at the bottom right
  float dir = dot(normalize(vec2(.62, -.78)), N.xy);
  float g = clamp(.56 + .26 * dot(vec2(.55, -.75), vR) + .34 * dir, 0., 1.);
  vec3 col = mix(uDeep, uCol, smoothstep(.0, .46, g));
  col = mix(col, uGlow, smoothstep(.55, 1.05, g) * .85);
  col = mix(uDeep, col, smoothstep(-.3, .42, nv + .3 * dir));
  col += uGlow * .22 * pow(max(dir, 0.), 2.) * (1. - nv) * 1.6;
  // reflections
  float r = .09, l = 0.;
  if (R.y > .01) l += slab(vec2(R.x, R.z) / R.y, vec2(-.12, .62), vec2(1.05, .36), r) * .96;
  if (R.x < -.01) l += slab(vec2(R.y, R.z) / -R.x, vec2(.05, .55), vec2(.62, .13), r) * .62;
  if (R.y < -.01) l += slab(vec2(R.x, R.z) / -R.y, vec2(.15, .30), vec2(.9, .09), r) * .30;
  float fres = .04 + .96 * pow(1. - nv, 5.);
  col += (vec3(1.) - col) * clamp(l + fres * .30 * smoothstep(-.4, .9, R.y), 0., 1.);
  gl_FragColor = vec4(col, 1.);
}`;
const SVERT = `varying vec2 vUv;` + BEND + `void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(bend(position), 1.); }`;
const SFRAG = `varying vec2 vUv; uniform sampler2D uMap; uniform vec3 uShade; uniform float uAlpha;
void main(){ gl_FragColor = vec4(uShade, texture2D(uMap, vUv).a * uAlpha); }`;

function tones(hex) {
  const c = new THREE.Color(hex), h = {}; c.getHSL(h);
  const yellow = h.h > .09 && h.h < .2, warm = yellow ? -.042 : h.h < .08 ? -.018 : h.h < .25 ? .035 : .012;
  const v = c => new THREE.Vector3(c.r, c.g, c.b), mk = (H, S, L) => v(new THREE.Color().setHSL((H + 1) % 1, S, L));
  return {col: v(c), deep: mk(h.h + warm, 1, h.l * (yellow ? .92 : .74)), glow: mk(h.h - warm * 1.4, 1, Math.min(.76, h.l + .2)), shade: mk(h.h + warm, .8, h.l * .5)};
}

/* ---------- 6. A word of jelly ---------- */
class Letter {
  constructor(ch, colour, word, shadowOn) {
    const s = this.shape = inflate(ch), t = tones(colour);
    this.ch = ch; this.word = word;
    this.u = {uG: {value: new THREE.Vector2()}, uD: {value: new THREE.Vector2()}, uFar: {value: 80}, uDent: {value: new THREE.Vector3()}};
    this.mesh = new THREE.Mesh(s.geo, new THREE.ShaderMaterial({vertexShader: VERT, fragmentShader: FRAG,
      uniforms: {...this.u, uHalf: {value: new THREE.Vector2(s.half, 70)}, uCol: {value: t.col}, uDeep: {value: t.deep}, uGlow: {value: t.glow}}}));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 2;
    this.sh = new THREE.Mesh(s.plane, new THREE.ShaderMaterial({vertexShader: SVERT, fragmentShader: SFRAG, transparent: true, depthTest: true, depthWrite: false,
      uniforms: {...this.u, uMap: {value: s.shadow}, uShade: {value: t.shade}, uAlpha: {value: .42}}}));
    this.sh.frustumCulled = false; this.sh.renderOrder = 1; this.sh.visible = shadowOn;
    this.x = this.y = 0;
    this.D = [0, 0]; this.V = [0, 0]; this.held = null; this.kick = null;
    this.lift = 0; this.vy = 0; this.sq = 0; this.vs = 0; this.rot = 0; this.vr = 0; this.wait = 0; this.hopT = 0;
    this.dent = 0; this.dentTo = 0;
  }
  grabAt(x, y) { this.u.uG.value.set(x, y); }
  hop() { if (!calm.matches && !this.hopT && this.lift < 1) this.hopT = .1; this.word.wake(); }
  drop(delay, from) {
    this.lift = from; this.vy = 0; this.wait = delay; this.rot = (Math.random() < .5 ? -1 : 1) * (.25 + Math.random() * .3);
  }
  step(dt) {
    if (this.wait > 0) { this.wait -= dt; return true; }
    const D = this.D, V = this.V; let busy = false;
    // the pull
    if (this.held) {
      const k = 1 - Math.exp(-dt * 40);
      for (const i of [0, 1]) D[i] += (this.held.to[i] - D[i]) * k;
      V[0] = V[1] = 0; busy = true;
    } else {
      if (this.kick && (this.kick.t -= dt) <= 0) { V[0] += this.kick.v[0]; V[1] += this.kick.v[1]; this.kick = null; }
      if (this.kick) busy = true;
      if (D[0] || D[1] || V[0] || V[1]) {
        if (calm.matches) { const k = Math.exp(-dt * 14); D[0] *= k; D[1] *= k; V[0] = V[1] = 0; }
        else for (const i of [0, 1]) { V[i] += (-SPRING * D[i] - DAMPING * V[i]) * dt; D[i] += V[i] * dt; }
        if (Math.hypot(...D) < .06 && Math.hypot(...V) < .8) D[0] = D[1] = V[0] = V[1] = 0; else busy = true;
      }
    }
    // hop, landing, squash and spin
    if (this.hopT > 0) { this.hopT -= dt; this.vs += 28 * dt * 5; if (this.hopT <= 0) { this.hopT = 0; this.vy = 860; this.vs = -5.5; } busy = true; }
    if (this.lift > 0 || this.vy > 0) {
      this.vy -= 3500 * dt; this.lift += this.vy * dt; busy = true;
      if (this.lift <= 0) { this.lift = 0; const hit = -this.vy; this.vs += Math.min(hit * .0042, 6); this.vy = hit > 260 ? hit * .3 : 0; }
    }
    if (this.sq || this.vs) {
      this.vs += (-430 * this.sq - 13 * this.vs) * dt; this.sq += this.vs * dt; busy = true;
      if (Math.abs(this.sq) < .0006 && Math.abs(this.vs) < .01) this.sq = this.vs = 0;
    }
    if (this.rot || this.vr) {
      this.vr += (-95 * this.rot - 11 * this.vr) * dt; this.rot += this.vr * dt; busy = true;
      if (Math.abs(this.rot) < .0004 && Math.abs(this.vr) < .004) this.rot = this.vr = 0;
    }
    // the dent under the cursor
    if (this.dent !== this.dentTo) {
      this.dent += (this.dentTo - this.dent) * (1 - Math.exp(-dt * 16)); busy = true;
      if (Math.abs(this.dent - this.dentTo) < .003) this.dent = this.dentTo;
    }
    return busy;
  }
  place(k) {
    const D = this.D, m = Math.hypot(D[0], D[1]), G = this.u.uG.value, sq = clamp(this.sq, -.32, .38);
    this.u.uD.value.set(D[0], D[1]); this.u.uDent.value.z = this.dent;
    if (m > .001) {
      let far = 0; const r = this.shape.rim, ax = D[0] / m, ay = D[1] / m;
      for (let i = 0; i < r.length; i += 2) far = Math.max(far, (G.x - r[i]) * ax + (G.y - r[i + 1]) * ay);
      this.u.uFar.value = Math.max(far, 48);
    }
    const sx = k * (1 + sq * .55), sy = k * (1 - sq);
    this.mesh.position.set(this.x, this.y + this.lift * k, Math.min(m * 8, 300)); this.mesh.scale.set(sx, sy, k);
    this.mesh.rotation.set(0, this.rot * .7, this.rot);
    const up = Math.min(this.lift, 400);
    this.sh.position.set(this.x + (9 + up * .10) * k, this.y - (15 + up * .05) * k, -200); this.sh.scale.set(sx, sy, k); this.sh.rotation.z = this.rot;
    this.sh.material.uniforms.uAlpha.value = .42 * Math.max(0, 1 - up / 260);
  }
}

const words = []; let raf = 0, last = 0;
function loop(now) {
  const dt = Math.min(.034, (now - last) / 1000 || .016); last = now;
  let any = false;
  for (const w of words) if (w.onScreen && w.started && w.awake) { w.tick(dt); any = any || w.awake; }
  raf = any ? requestAnimationFrame(loop) : 0;
}
function run() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }

class Word {
  /* opts: slot, host, lines(slotWidth, slotHeight) -> {rows, scale, align}, colours, shadow, pad */
  constructor(opts) {
    Object.assign(this, {shadow: true, pad: [0, 0]}, opts);
    this.canvas = document.createElement('canvas'); this.canvas.className = 'jelly-canvas'; this.canvas.setAttribute('aria-hidden', 'true');
    this.gl = new THREE.WebGLRenderer({canvas: this.canvas, alpha: true, antialias: true, preserveDrawingBuffer: !!opts.keep});
    this.gl.outputColorSpace = THREE.LinearSRGBColorSpace; this.gl.setClearColor(0, 0);
    this.scene = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(0, 1, 0, -1, -4000, 4000);
    this.host.append(this.canvas);
    this.letters = [...this.text].filter(c => c !== ' ').map((c, i) => new Letter(c, this.colours[i % this.colours.length], this, this.shadow));
    this.letters.forEach(l => this.scene.add(l.sh, l.mesh));
    this.k = 1; this.started = false; this.onScreen = false; this.awake = true;
    words.push(this); this.layout();
    new IntersectionObserver(e => { this.onScreen = e[e.length - 1].isIntersecting; if (this.onScreen) { this.onSeen && this.onSeen(); this.wake(); } }, {rootMargin: '0px'}).observe(this.canvas);
    new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); this.enter(); } }, {threshold: .35}).observe(this.slot);
    new ResizeObserver(() => this.layout()).observe(this.host);
  }
  wake() { this.awake = true; if (this.onScreen && this.started) run(); }
  /* slide each letter left until its outline is 5 units from the one before */
  measure(text) {
    let x = 0, prev = null, gap = 5; const at = []; let min = 0, max = 0;
    for (const ch of text) {
      if (ch === ' ') { gap += 46; continue; }
      const s = inflate(ch);
      if (prev) {
        let push = -1e9;
        for (let y = 0; y < s.H; y++) if (s.L[y] < 1e8) for (let j = Math.max(0, y - 5); j <= Math.min(s.H - 1, y + 5); j++)
          if (prev.R[j] > -1e8) push = Math.max(push, prev.R[j] - prev.cx - (s.L[y] - s.cx) - Math.abs(j - y) * .35);
        x += push + gap; gap = 5;
      } else min = -s.half;
      at.push(x); max = Math.max(max, x + s.half); prev = s;
    }
    return {at: at.map(v => v - min), width: max - min};
  }
  layout() {
    const host = this.host.getBoundingClientRect(), w = this.host.clientWidth;
    const plan = this.lines(this), rows = plan.rows.map(t => this.measure(t));
    const slot = this.slot.getBoundingClientRect(), k = this.k = plan.scale(rows, slot.width, slot.height, w), pitch = plan.pitch || 212;
    const tall = (BOTTOM - TOP + pitch * (rows.length - 1)) * k;
    if (plan.setHeight) this.slot.style.height = tall + 'px';
    const top = slot.top - host.top + (plan.setHeight ? 0 : (slot.height - tall) / 2);
    this.top = Math.max(this.floor ?? -1e9, top - this.pad[0]);
    const h = Math.ceil(top + tall + this.pad[1] - this.top);
    let n = 0;
    rows.forEach((r, i) => {
      const left = plan.align === 'left' ? slot.left - host.left : (w - r.width * k) / 2;
      r.at.forEach(x => { const l = this.letters[n++]; l.x = left + x * k; l.y = -(top - this.top + (BASE - TOP + pitch * i) * k); });
    });
    if (w !== this.w || h !== this.h) {
      this.w = w; this.h = h;
      this.gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2, Math.sqrt(1.1e7 / (w * h))));
      this.gl.setSize(w, h, false);
      Object.assign(this.cam, {right: w, bottom: -h}); this.cam.updateProjectionMatrix();
    }
    this.canvas.style.cssText = `top:${this.top}px;width:${w}px;height:${h}px`;
    this.draw(); this.wake();
  }
  enter() {
    this.started = true;
    if (!calm.matches) this.letters.forEach((l, i) => l.drop(i * .06, (-l.y + 60) / this.k + 60));
    this.draw(); this.wake();
  }
  tick(dt) {
    let busy = false; const n = Math.max(1, Math.ceil(dt / .004));
    for (const l of this.letters) { let b = false; for (let i = 0; i < n; i++) b = l.step(dt / n); busy = busy || b; }
    this.awake = busy; this.draw();
  }
  draw() { if (!this.started) { this.gl.clear(); return; } this.letters.forEach(l => l.place(this.k)); this.gl.render(this.scene, this.cam); }
  local(l, cx, cy) { const r = this.canvas.getBoundingClientRect(); return [(cx - r.left - l.x) / this.k, (-(cy - r.top) - l.y) / this.k]; }
  hit(cx, cy, touch) {
    if (!this.started || !this.onScreen) return null;
    const ring = touch ? [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9]] : [[0, 0]];
    for (const l of this.letters) {
      const [x, y] = this.local(l, cx, cy), s = l.shape;
      for (const o of ring) {
        const px = Math.round(x + s.cx + o[0]), py = Math.round(BASE + PAD - y + o[1]);
        if (px >= 0 && py >= 0 && px < s.W && py < s.H && s.F[py * s.W + px] > .5) return {word: this, l, x, y};
      }
    }
    return null;
  }
  letGo(l) {
    l.held = null; const m = Math.hypot(...l.D);
    if (!calm.matches && m > 6) {
      const n = this.letters.indexOf(l);
      this.letters.forEach((o, i) => {
        const d = Math.abs(i - n);
        if (!d || d > 3 || o.held) return;
        if (!o.D[0] && !o.D[1]) o.grabAt(0, 95);
        const f = -1.5 * Math.pow(.55, d - 1); o.kick = {t: .035 * d, v: [l.D[0] * f, l.D[1] * f]};
      });
    }
    this.wake();
  }
  tug(ch, to) {
    const l = this.letters.find(x => x.ch === ch); if (!l || calm.matches || l.held) return;
    l.grabAt(l.shape.half * .7, 130); l.held = {to}; this.wake();
    setTimeout(() => { if (l.held && !l.held.id) this.letGo(l); }, 330);
  }
}

/* ---------- 7. Hands ---------- */
const hands = new Map(); let hovered = null, touched = false;
const find = (x, y, touch) => { for (const w of words) { const h = w.hit(x, y, touch); if (h) return h; } return null; };
const root = document.documentElement;
const onLink = e => e.target.closest && e.target.closest('a,button');
function unhover() { if (hovered) { hovered.l.dentTo = 0; hovered.word.wake(); hovered = null; } root.classList.remove('can-grab'); }
addEventListener('touchstart', e => { const t = e.changedTouches[0]; if (!onLink(e) && find(t.clientX, t.clientY, true)) e.preventDefault(); }, {passive: false});
addEventListener('pointerdown', e => {
  touched = true;
  if (e.button || onLink(e)) return;
  const h = find(e.clientX, e.clientY, e.pointerType !== 'mouse'); if (!h) return;
  e.preventDefault(); const {l} = h;
  if (l.held && l.held.id) return;
  l.D[0] = l.D[1] = l.V[0] = l.V[1] = 0;
  l.grabAt(h.x, h.y); l.held = {id: e.pointerId, to: [0, 0]};
  l.u.uDent.value.set(h.x, h.y, l.dent); l.dentTo = .55;
  hands.set(e.pointerId, {...h, sx: e.clientX, sy: e.clientY, far: 0}); root.classList.add('is-grabbing'); h.word.wake();
});
addEventListener('pointermove', e => {
  const h = hands.get(e.pointerId);
  if (h) {
    const dx = (e.clientX - h.sx) / h.word.k, dy = -(e.clientY - h.sy) / h.word.k, d = Math.hypot(dx, dy);
    h.far = Math.max(h.far, d * h.word.k);
    const f = d ? REACH * (1 - Math.exp(-d / REACH)) / d : 0;   // runs out like real rubber
    h.l.held.to = [dx * f, dy * f]; h.l.dentTo = d > 12 ? .12 : .55; h.word.wake(); return;
  }
  if (e.pointerType !== 'mouse') return;
  const o = onLink(e) ? null : find(e.clientX, e.clientY);
  if (!o) return unhover();
  if (hovered && hovered.l !== o.l) unhover();
  hovered = o; root.classList.add('can-grab');
  o.l.u.uDent.value.x = o.x; o.l.u.uDent.value.y = o.y; o.l.dentTo = .3; o.word.wake();
});
function release(e) {
  const h = hands.get(e.pointerId); if (!h) return;
  hands.delete(e.pointerId); if (!hands.size) root.classList.remove('is-grabbing');
  h.l.dentTo = 0; h.word.letGo(h.l);
  if (h.far < 5 && e.type === 'pointerup') { h.l.D[0] = h.l.D[1] = 0; h.l.hop(); }
}
addEventListener('pointerup', release); addEventListener('pointercancel', release);
addEventListener('blur', () => { for (const id of [...hands.keys()]) release({pointerId: id, type: 'blur'}); });
document.addEventListener('pointerleave', unhover);
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1 || /^(input|textarea|select)$/i.test(e.target.tagName)) return;
  const ch = e.key.toLowerCase(); let hit = false;
  for (const w of words) if (w.onScreen && w.started) w.letters.forEach(l => { if (l.ch === ch) { l.hop(); hit = true; } });
  if (hit) touched = true;
});

window.Jelly = {Word, COLOURS, words, wasTouched: () => touched, ready: () => { try { return !!window.THREE && !!document.createElement('canvas').getContext('webgl'); } catch (_) { return false; } }};
if (window.THREE) THREE.ColorManagement.enabled = false;
})();
