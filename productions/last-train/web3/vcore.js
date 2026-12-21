// Smooth anime core: clean coloured line art, flat cel fills with hard shadow/highlight shapes, rim light.
// All drawing is in world units (270×480 per set); the camera maps them to 1080×1920.
'use strict';
const LW = 270, LH = 480, OW = 1080, OH = 1920, S = OW / LW;
const INK = '#2a1a2e';

function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = {
  io: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  out: (k) => 1 - Math.pow(1 - k, 3),
  out4: (k) => 1 - Math.pow(1 - k, 4),
  back: (k) => { const c = 1.7; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); },
  in: (k) => k * k * k,
  sine: (k) => 0.5 - 0.5 * Math.cos(Math.PI * k),
};
function hash(n) { n = (n << 13) ^ n; return 1 - ((n * (n * n * 15731 + 789221) + 1376312589) & 0x7fffffff) / 1073741824; }
const rnd01 = (n) => (hash(n | 0) + 1) / 2;
function noise1(t, seed = 0) { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return lerp(hash(i * 57 + seed * 131), hash((i + 1) * 57 + seed * 131), u); }
function hex(c) { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function mix(c1, c2, k) { const a = hex(c1), b = hex(c2); return '#' + a.map((v, i) => Math.round(lerp(v, b[i], k)).toString(16).padStart(2, '0')).join(''); }
function rgba(c, a) { const [r, g, b] = hex(c); return `rgba(${r},${g},${b},${a})`; }

// The drawing context for one frame.
const D = {
  ctx: null, t: 0, boil: 0, id: 0, wob: 0, bg: false,
  begin(ctx, t) { this.ctx = ctx; this.t = t; this.boil = 0; this.id = 0; },
  j(i, amt) { const a = 0; if (!a) return [0, 0]; const s = this.id * 7919 + i * 104729 + this.boil * 15485863; return [hash(s) * a, hash(s + 1) * a]; },
  path(pts, closed = true, smooth = true, amt, keep = false) {
    this.id++;
    const c = this.ctx, n = pts.length;
    const P = pts;
    if (!keep) c.beginPath();
    if (!smooth || n < 3) { c.moveTo(P[0][0], P[0][1]); for (let i = 1; i < n; i++) c.lineTo(P[i][0], P[i][1]); if (closed) c.closePath(); return; }
    const get = (i) => (closed ? P[(i + n) % n] : P[Math.max(0, Math.min(n - 1, i))]);
    c.moveTo(P[0][0], P[0][1]);
    const last = closed ? n : n - 1;
    for (let i = 0; i < last; i++) {
      const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
      c.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
    }
    if (closed) c.closePath();
  },
  // filled shape with ink outline
  shape(pts, fill, o = {}) {
    const c = this.ctx;
    if (o.native) { c.beginPath(); o.native(c); } else this.path(pts, true, o.smooth !== false, o.wob);
    if (fill) {
      if (this.bg && fill[0] === '#' && fill.length === 7) {
        // painted background: every surface gets a soft top-light gradient instead of a flat fill
        let y0 = 1e9, y1 = -1e9; for (const p of pts) { if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
        const g = c.createLinearGradient(0, y0, 0, Math.max(y1, y0 + 1));
        g.addColorStop(0, mix(fill, '#ffffff', 0.16)); g.addColorStop(0.45, fill); g.addColorStop(1, mix(fill, '#0a0618', 0.3));
        c.fillStyle = g;
      } else c.fillStyle = fill;
      c.fill();
    }
    if (o.line !== false && this.bg) { // backgrounds carry no ink line, only a faint darker edge
      c.lineWidth = 0.5; c.strokeStyle = fill && fill[0] === '#' && fill.length === 7 ? rgba(mix(fill, '#0a0618', 0.5), 0.5) : 'rgba(10,6,24,0.3)'; c.stroke();
    } else if (o.line !== false) { c.lineWidth = (o.lw ?? 1.15) * 0.8; c.strokeStyle = o.ink || (fill && fill[0] === '#' ? mix(fill, '#140a1e', 0.72) : INK); c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
  },
  // hard cel shadow: the part of the shape not covered by itself shifted toward the light
  cel(pts, col, dx = 3, dy = -3, a = 1, mode = 'source-over') {
    const c = this.ctx; c.save(); this.path(pts, true, true); c.clip();
    c.globalAlpha = a; c.globalCompositeOperation = mode; c.beginPath();
    this.path(pts, true, true, 0, true); this.path(pts.map(([x, y]) => [x + dx, y + dy]), true, true, 0, true);
    c.fillStyle = col; c.fill('evenodd'); c.restore();
  },
  // rim light: a thin bright crescent on the side facing a light behind
  rim(pts, col, dx = -2, dy = 0, a = 0.85) { this.cel(pts, col, dx, dy, a, 'screen'); },
  fill(pts, fill, o = {}) { this.shape(pts, fill, { ...o, line: false }); },
  // soft cel shadow: multiply-ish darker shape without outline
  shadow(pts, col = '#2a2048', a = 0.28, o = {}) { const c = this.ctx; c.save(); c.globalAlpha = a; this.path(pts, true, o.smooth !== false, o.wob); c.fillStyle = col; c.fill(); c.restore(); },
  light(pts, col = '#ffffff', a = 0.3, o = {}) { const c = this.ctx; c.save(); c.globalAlpha = a; this.path(pts, true, o.smooth !== false, o.wob); c.fillStyle = col; c.fill(); c.restore(); },
  ink(pts, lw = 1.0, col = INK, smooth = true, amt) { const c = this.ctx; this.path(pts, false, smooth, amt); c.lineWidth = lw; c.strokeStyle = col; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); },
  // true rounded rectangle (spline-smoothing a small box overshoots into bow-ties)
  rect(x, y, w, h, fill, o = {}) { const r = Math.max(0, Math.min(o.r ?? 1.5, w / 2, h / 2)); this.shape([[x, y], [x + w, y + h]], fill, { ...o, native: (c) => { if (r > 0) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); } }); },
  ell(cx, cy, rx, ry, fill, o = {}) { this.shape(ellP(cx, cy, rx, ry, o.n || 12), fill, o); },
  // flat rect, no outline, no wobble (backgrounds)
  box(x, y, w, h, fill) { const c = this.ctx; c.fillStyle = fill; c.fillRect(x, y, w, h); },
  vgrad(x, y, w, h, c1, c2) { const c = this.ctx; const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, c1); g.addColorStop(1, c2); c.fillStyle = g; c.fillRect(x, y, w, h); },
  glow(x, y, r, col, a = 0.6, mode = 'screen') { const c = this.ctx; c.save(); c.globalCompositeOperation = mode; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(0.45, rgba(col, a * 0.35)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); },
  cone(x, y, x0, x1, yb, col, a = 0.35) { const c = this.ctx; c.save(); c.globalCompositeOperation = 'screen'; const g = c.createLinearGradient(0, y, 0, yb); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.beginPath(); c.moveTo(x - 4, y); c.lineTo(x + 4, y); c.lineTo(x1, yb); c.lineTo(x0, yb); c.closePath(); c.fill(); c.restore(); },
  dark(col, a, mode = 'multiply') { const c = this.ctx; c.save(); c.globalCompositeOperation = mode; c.globalAlpha = a; c.fillStyle = col; c.fillRect(-50, -50, LW + 100, LH + 100); c.restore(); },
  text(s, x, y, col, size = 8, o = {}) { const c = this.ctx; c.save(); c.font = `${o.weight || 900} ${size}px ${o.font || '"MontBlack"'}`; c.textAlign = o.align || 'center'; c.textBaseline = 'middle'; if (o.stroke) { c.lineWidth = o.sw || 2; c.strokeStyle = o.stroke; c.lineJoin = 'round'; c.strokeText(s, x, y); } c.fillStyle = col; c.fillText(s, x, y); c.restore(); },
  hand(s, x, y, col, size = 8, o = {}) { this.text(s, x, y, col, size, { ...o, font: '"Hand"', weight: 700 }); },
};
function ellP(cx, cy, rx, ry, n = 12) { const p = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; }
function rr(x, y, w, h, r) { if (r <= 0) return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; return [[x + r, y], [x + w - r, y], [x + w, y + r], [x + w, y + h - r], [x + w - r, y + h], [x + r, y + h], [x, y + h - r], [x, y + r]]; }
