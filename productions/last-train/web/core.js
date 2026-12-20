// Core: low-res pixel painter, deferred pixel lighting, easing, seeded noise.
'use strict';
const LW = 270, LH = 480;        // pixel world (every set is drawn at this size)
const OW = 1080, OH = 1920;       // output

function mk(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false;
  return [c, x];
}
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = {
  io: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  out: (k) => 1 - Math.pow(1 - k, 3),
  out4: (k) => 1 - Math.pow(1 - k, 4),
  back: (k) => { const c = 1.7; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); },
  in: (k) => k * k * k,
};
function hash(n) { n = (n << 13) ^ n; return 1 - ((n * (n * n * 15731 + 789221) + 1376312589) & 0x7fffffff) / 1073741824; }
const rnd01 = (n) => (hash(n | 0) + 1) / 2;
function noise1(t, seed = 0) { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return lerp(hash(i * 57 + seed * 131), hash((i + 1) * 57 + seed * 131), u); }
function hex(c) { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function rgb(r, g, b) { return `rgb(${r | 0},${g | 0},${b | 0})`; }
function mix(c1, c2, k) { const a = hex(c1), b = hex(c2); return '#' + a.map((v, i) => Math.round(lerp(v, b[i], k)).toString(16).padStart(2, '0')).join(''); }
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

// Painter: integer-only drawing so everything stays crisp pixel art.
class P {
  constructor(ctx) { this.c = ctx; }
  r(x, y, w, h, col) { if (col) this.c.fillStyle = col; this.c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  p(x, y, col) { this.r(x, y, 1, 1, col); }
  hl(x0, x1, y, col) { if (x1 < x0) [x0, x1] = [x1, x0]; this.r(x0, y, x1 - x0 + 1, 1, col); }
  line(x0, y0, x1, y1, col) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    this.c.fillStyle = col;
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    for (;;) { this.c.fillRect(x0, y0, 1, 1); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  }
  ell(cx, cy, rx, ry, col) {
    this.c.fillStyle = col;
    for (let y = -ry; y <= ry; y++) { const k = 1 - (y * y) / (ry * ry + 0.01); if (k < 0) continue; const hw = Math.round(rx * Math.sqrt(k)); this.c.fillRect(Math.round(cx - hw), Math.round(cy + y), hw * 2 + 1, 1); }
  }
  poly(pts, col) {
    this.c.fillStyle = col;
    let y0 = Infinity, y1 = -Infinity;
    for (const [, y] of pts) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
      const xs = [];
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
        const yy = y + 0.5;
        if ((ay <= yy && by > yy) || (by <= yy && ay > yy)) xs.push(ax + ((yy - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) { const a = Math.round(xs[i]), b = Math.round(xs[i + 1]); if (b > a) this.c.fillRect(a, y, b - a, 1); }
    }
  }
  // ordered-dither fill: level 0..1 of col over what's there
  dith(x, y, w, h, col, level) {
    this.c.fillStyle = col;
    x = Math.round(x); y = Math.round(y);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (BAYER[((y + j) & 3) * 4 + ((x + i) & 3)] < level) this.c.fillRect(x + i, y + j, 1, 1);
  }
  // vertical banded gradient with dithered steps
  vgrad(x, y, w, h, c1, c2, steps = 6) {
    for (let j = 0; j < h; j++) {
      const k = j / Math.max(1, h - 1) * (steps - 1), i0 = Math.floor(k), f = k - i0;
      const a = mix(c1, c2, i0 / (steps - 1)), b = mix(c1, c2, Math.min(steps - 1, i0 + 1) / (steps - 1));
      this.r(x, y + j, w, 1, a);
      if (f > 0.01) this.dith(x, y + j, w, 1, b, f);
    }
  }
  text(s, x, y, col, sc = 1, center = false) { // 3x5 pixel font for in-world signs and phone screens
    const G = FONT3x5;
    let cx = Math.round(center ? x - (s.length * 4 * sc - sc) / 2 : x);
    this.c.fillStyle = col;
    for (const ch of s.toUpperCase()) {
      const g = G[ch] || G['?'];
      for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (g[j * 3 + i] === '1') this.c.fillRect(cx + i * sc, Math.round(y) + j * sc, sc, sc);
      cx += 4 * sc;
    }
  }
}
const FONT3x5 = (() => {
  const d = {
    A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100',
    G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
    M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101110011', R: '110101110101101',
    S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
    Y: '101101010010010', Z: '111001010100111', '0': '111101101101111', '1': '010110010010111', '2': '110001010100111', '3': '110001010001110',
    '4': '101101111001001', '5': '111100110001110', '6': '011100111101111', '7': '111001010010010', '8': '111101111101111', '9': '111101111001110',
    ' ': '000000000000000', '.': '000000000000010', ',': '000000000010100', ':': '000010000010000', '-': '000000111000000', '!': '010010010000010',
    '?': '110001010000010', '/': '001001010100100', '$': '011110010011110', '%': '101001010100101', '×': '000101010101000', "'": '010010000000000',
    '(': '010100100100010', ')': '010001001001010', '+': '000010111010000', '=': '000111000111000', '>': '100010001010100', '<': '001010100010001', '#': '101111101111101', '*': '101010101000000',
  };
  return d;
})();

// Outline an offscreen sprite canvas with a 1px dark border (pixel-art style).
function outline(cv, col = '#0b0b12') {
  const [o, ox] = mk(cv.width + 2, cv.height + 2);
  ox.drawImage(cv, 1, 1);
  const id = ox.getImageData(0, 0, o.width, o.height), d = id.data, W = o.width, H = o.height;
  const a = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) a[i] = d[i * 4 + 3] > 40 ? 1 : 0;
  const [r, g, b] = hex(col);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (a[i]) continue;
    if ((x > 0 && a[i - 1]) || (x < W - 1 && a[i + 1]) || (y > 0 && a[i - W]) || (y < H - 1 && a[i + W])) { d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; d[i * 4 + 3] = 255; }
  }
  ox.putImageData(id, 0, 0);
  return o;
}

// ---------- deferred pixel lighting ----------
// albedo (what things look like under white light) × (ambient + lights) + emissive,
// each light's falloff quantised into dithered bands so the light itself reads as pixel art.
// light: {type:'point', x,y, r, col:[r,g,b] 0..1, i}  {type:'seg', x1,y1,x2,y2, r, col, i}
//        {type:'cone', x,y, dx,dy, spread(cos), r, col, i}
const LIGHT = { steps: 7 };
function shade(albedo, emis, lights, ambient, outData, opts = {}) {
  const A = albedo.data, E = emis.data, O = outData.data;
  const N = LW * LH;
  const LR = new Float32Array(N), LG = new Float32Array(N), LB = new Float32Array(N);
  LR.fill(ambient[0]); LG.fill(ambient[1]); LB.fill(ambient[2]);
  const steps = opts.steps || LIGHT.steps;
  const dith = opts.dither !== false;
  for (const L of lights) {
    if (!(L.i > 0.001)) continue;
    const r = L.r, r2 = r * r;
    let x0, x1, y0, y1;
    if (L.type === 'seg') { x0 = Math.min(L.x1, L.x2) - r; x1 = Math.max(L.x1, L.x2) + r; y0 = Math.min(L.y1, L.y2) - r; y1 = Math.max(L.y1, L.y2) + r; }
    else { x0 = L.x - r; x1 = L.x + r; y0 = L.y - r; y1 = L.y + r; }
    x0 = Math.max(0, Math.floor(x0)); x1 = Math.min(LW - 1, Math.ceil(x1)); y0 = Math.max(0, Math.floor(y0)); y1 = Math.min(LH - 1, Math.ceil(y1));
    const cr = L.col[0] * L.i, cg = L.col[1] * L.i, cb = L.col[2] * L.i;
    let sx = 0, sy = 0, sl2 = 1;
    if (L.type === 'seg') { sx = L.x2 - L.x1; sy = L.y2 - L.y1; sl2 = sx * sx + sy * sy || 1; }
    const sq = L.squash || 1; // vertical squash (ellipse) for floor pools
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        let dx, dy;
        if (L.type === 'seg') { let k = ((x - L.x1) * sx + (y - L.y1) * sy) / sl2; k = k < 0 ? 0 : k > 1 ? 1 : k; dx = x - (L.x1 + k * sx); dy = y - (L.y1 + k * sy); }
        else { dx = x - L.x; dy = (y - L.y) / sq; }
        const d2 = dx * dx + dy * dy;
        if (d2 >= r2) continue;
        let f = 1 - Math.sqrt(d2) / r; f = f * f;
        if (L.type === 'cone') { const dl = Math.sqrt(d2) || 1; const c = (dx * L.dx + dy * L.dy) / dl; if (c < L.spread) continue; f *= clamp((c - L.spread) / (1 - L.spread) * 2.2); }
        // dithered banding
        const q = Math.floor(f * steps + (dith ? BAYER[(y & 3) * 4 + (x & 3)] : 0.5)) / steps;
        if (q <= 0) continue;
        const i = y * LW + x; LR[i] += cr * q; LG[i] += cg * q; LB[i] += cb * q;
      }
    }
  }
  const glitch = opts.rgbSplit || 0;
  for (let i = 0, p = 0; i < N; i++, p += 4) {
    O[p] = Math.min(255, A[p] * LR[i] + E[p]);
    O[p + 1] = Math.min(255, A[p + 1] * LG[i] + E[p + 1]);
    O[p + 2] = Math.min(255, A[p + 2] * LB[i] + E[p + 2]);
    O[p + 3] = 255;
  }
  if (glitch) { // chromatic split on the red channel
    const s = Math.round(glitch);
    for (let y = 0; y < LH; y++) for (let x = LW - 1; x >= s; x--) { const p = (y * LW + x) * 4; O[p] = O[p - s * 4]; }
  }
}
const C = (h, k = 1) => hex(h).map((v) => (v / 255) * k);
