// Drawing kit shared by every story. Each shape goes on the colour guide (what the brush strokes sample)
// and leaves a dark contour on the ink layer; a shape in front erases the ink of whatever it covers.
(() => {
const TAU = Math.PI * 2;
const fr = (x) => x - Math.floor(x);
const hash = (n) => fr(Math.sin(n * 127.1 + 11.7) * 43758.5453);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const out = (t) => 1 - Math.pow(1 - clamp(t), 3);
const back = (t) => { t = clamp(t) - 1; return 1 + 2.7 * t * t * t + 1.7 * t * t; };
const INK = '#0b1030';

class Kit {
  constructor() { this.gc = Object.assign(document.createElement('canvas'), { width: 540, height: 960 }); this.ic = Object.assign(document.createElement('canvas'), { width: 1080, height: 1920 }); this.g = this.gc.getContext('2d'); this.i = this.ic.getContext('2d'); this.reset(); }
  reset() { this.g.setTransform(0.5, 0, 0, 0.5, 0, 0); this.i.setTransform(1, 0, 0, 1, 0, 0); this.i.clearRect(0, 0, 1080, 1920); this.g.globalAlpha = this.i.globalAlpha = 1; this.g.globalCompositeOperation = 'source-over'; this.i.lineCap = this.i.lineJoin = this.g.lineCap = this.g.lineJoin = 'round'; }
  save() { this.g.save(); this.i.save(); } restore() { this.g.restore(); this.i.restore(); }
  at(x, y, s = 1, r = 0, sy) { for (const c of [this.g, this.i]) { c.translate(x, y); c.rotate(r); c.scale(s, sy ?? s); } }
  group(x, y, s, r, fn) { this.save(); this.at(x, y, s, r); fn(); this.restore(); }
  cam(x, y, z, r = 0) { this.at(540, 960, z, r); this.at(-x, -y); }     // look at x,y
  shape(p, fill, w = 5, col = INK) { const q = typeof p === 'string' ? new Path2D(p) : p; if (fill) { this.g.fillStyle = fill; this.g.fill(q); this.i.save(); this.i.globalCompositeOperation = 'destination-out'; this.i.fill(q); this.i.restore(); } if (w) { this.i.strokeStyle = col; this.i.lineWidth = w; this.i.stroke(q); } }
  line(p, col, w, ink = 0) { const q = typeof p === 'string' ? new Path2D(p) : p; this.g.strokeStyle = col; this.g.lineWidth = w; this.g.stroke(q); if (ink) { this.i.strokeStyle = INK; this.i.lineWidth = ink; this.i.stroke(q); } }
  limb(p, col, w) { const q = new Path2D(p); this.g.strokeStyle = col; this.g.lineWidth = w; this.g.stroke(q); this.i.strokeStyle = INK; this.i.lineWidth = w + 11; this.i.stroke(q); this.i.save(); this.i.globalCompositeOperation = 'destination-out'; this.i.lineWidth = w; this.i.stroke(q); this.i.restore(); }
  mark(p, col, w) { this.i.strokeStyle = col; this.i.lineWidth = w; this.i.stroke(typeof p === 'string' ? new Path2D(p) : p); }      // ink layer only
  dot(x, y, r, fill, w = 0, ry = r) { const q = new Path2D(); q.ellipse(x, y, r, ry, 0, 0, TAU); this.shape(q, fill, w); }
  rect(x, y, w, h, fill, ink = 5) { const q = new Path2D(); q.rect(x, y, w, h); this.shape(q, fill, ink); }
  lin(x0, y0, x1, y1, ...st) { const g = this.g.createLinearGradient(x0, y0, x1, y1); st.forEach((c, n) => g.addColorStop(n / (st.length - 1), c)); return g; }
  rad(x, y, r, ...st) { const g = this.g.createRadialGradient(x, y, 0, x, y, r); st.forEach((c, n) => g.addColorStop(n / (st.length - 1), c)); return g; }
  fill(style) { this.g.save(); this.g.setTransform(0.5, 0, 0, 0.5, 0, 0); this.g.fillStyle = style; this.g.fillRect(0, 0, 1080, 1920); this.g.restore(); }
  add(fn) { this.g.save(); this.g.globalCompositeOperation = 'lighter'; fn(this.g); this.g.restore(); }
  glow(x, y, r, col, a = 1) { this.add((g) => { g.globalAlpha *= a; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }); }
  beam(x, y, ang, len, spread, col, a = 1) { this.add((g) => { g.globalAlpha *= a; const q = g.createRadialGradient(x, y, 0, x, y, len); q.addColorStop(0, col); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(x, y); g.arc(x, y, len, ang - spread, ang + spread); g.fill(); }); }
  // concentric rings of alternating colour, slowly turning: the swirling sky
  whorl(x, y, R, cols, t, sq = 1) { const n = 9, g = this.g; for (let k = n; k > 0; k--) { const r = R * k / n; g.strokeStyle = cols[k % cols.length]; g.lineWidth = R / n * 1.1; for (let a = 0; a < 3; a++) { g.beginPath(); const s = t * (0.5 + k * 0.05) + k * 1.3 + a * TAU / 3; g.ellipse(x, y, r, r * sq, 0, s, s + 1.75); g.stroke(); } } }
  // long flowing bands of colour
  bands(y0, y1, n, cols, t, amp = 60, slope = 0) { const g = this.g; for (let k = 0; k < n; k++) { const y = lerp(y0, y1, k / n), h = (y1 - y0) / n; g.strokeStyle = cols[k % cols.length]; g.lineWidth = h * (0.5 + 0.7 * hash(k)); g.beginPath(); for (let x = -400; x <= 1500; x += 90) { const yy = y + slope * x + Math.sin(x * 0.005 + t * (0.5 + hash(k + 9) * 0.6) + k) * amp + Math.sin(x * 0.011 - t * 0.7 + k * 2) * amp * 0.4; x === -400 ? g.moveTo(x, yy) : g.lineTo(x, yy); } g.stroke(); } }
  // layered waves with foam crests; amp = height of the swell
  sea(y0, y1, n, cols, foam, t, amp = 60, x0 = -500, x1 = 1600) {
    for (let k = 0; k < n; k++) {
      const u = k / (n - 1 || 1), y = lerp(y0, y1, Math.pow(u, 1.3)), a = amp * (0.35 + u), L = 0.004 / (0.6 + u), sp = (k % 2 ? 1 : 0.75) * (0.9 + u);
      const ph = (x) => { const q = x * L * TAU * 0.5 + t * sp + k * 2.1; return q + 0.55 * Math.sin(q + 0.6); };
      const f = (x) => y - Math.pow(0.5 + 0.5 * Math.sin(ph(x)), 1.7) * a * 1.25 + Math.sin(x * 0.013 + t * 1.7 + k) * a * 0.18;
      const p = new Path2D(), c = new Path2D(); p.moveTo(x0, y1 + 2500);
      for (let x = x0; x <= x1; x += 26) { p.lineTo(x, f(x)); }
      p.lineTo(x1, y1 + 2500); p.closePath();
      this.shape(p, this.lin(0, y - a, 0, y + a * 2.4, cols[k % cols.length], cols[(k + 1) % cols.length]), 0);
      for (let x = x0; x <= x1; x += 26) { const v = Math.sin(ph(x)); if (v > 0.45 + 0.35 * hash(Math.floor(x / 160) + k * 9)) { c.moveTo(x, f(x)); c.lineTo(x + 26, f(x + 26)); } else if (hash(Math.floor((x + t * 40) / 90) * 3 + k * 17) > 0.72) { c.moveTo(x, f(x) + a * 0.55); c.lineTo(x + 22, f(x + 22) + a * 0.55); } }
      this.g.strokeStyle = foam; this.g.lineWidth = 7 + 13 * u; this.g.stroke(c);
    }
  }
  rain(t, a = 0.5, ang = 0.35, n = 60, col = '#cfe6ff') { this.i.save(); this.i.setTransform(1, 0, 0, 1, 0, 0); this.i.strokeStyle = col; for (let k = 0; k < n; k++) { const sp = 2.2 + hash(k), y = fr(hash(k * 3) + t * sp) * 2300 - 200, x = hash(k * 7 + Math.floor(hash(k * 3) + t * sp)) * 1500 - 100 - y * ang * 0.3, L = 60 + 90 * hash(k + 4); this.i.globalAlpha = a * (0.3 + 0.7 * hash(k + 8)); this.i.lineWidth = 2 + 3 * hash(k + 2); this.i.beginPath(); this.i.moveTo(x, y); this.i.lineTo(x - L * ang, y + L); this.i.stroke(); } this.i.restore(); }
  spray(x, y, r, t, n = 40, seed = 1, col = '#eafaff') { for (let k = 0; k < n; k++) { const a = -Math.PI * hash(k + seed), v = r * (0.4 + 0.8 * hash(k * 2 + seed)), q = clamp(t); this.dot(x + Math.cos(a) * v * q, y + Math.sin(a) * v * q + r * 0.9 * q * q, (6 + 16 * hash(k * 5 + seed)) * (1 - q * 0.6), col); } }
  sil(pts, close = true) { const p = new Path2D(); pts.forEach(([x, y], n) => { const [a, b] = pts[(n + 1) % pts.length]; const mx = (x + a) / 2, my = (y + b) / 2; n ? p.quadraticCurveTo(x, y, mx, my) : p.moveTo(mx, my); }); if (close) { const [x, y] = pts[0], [a, b] = pts[1]; p.quadraticCurveTo(x, y, (x + a) / 2, (y + b) / 2); p.closePath(); } return p; }
  // full figure, feet at 0,0, about 300 tall. pose: stand | walk | run
  person({ coat = '#24304f', rim = '#ffd06a', skin = '#d9a27a', cap = '#141a33', legs = '#39406e', pose = 'stand', t = 0, lamp = false, back = false, w = 6, beard = null, arms = 0 } = {}) {
    const run = pose === 'run', mv = pose === 'stand' ? 0 : Math.sin(t * (run ? 13 : 7)), sw = mv * (run ? 0.85 : 0.45), bob = -Math.abs(mv) * (run ? 14 : 6);
    this.save(); this.at(0, bob, 1, run ? 0.16 : 0);
    const leg = (a) => { const kx = Math.sin(a) * 62, ky = -124 + Math.cos(a) * 62, b = a - (run ? Math.max(0, -Math.sin(t * 13 + (a > 0 ? 0 : 1))) * 0.6 : 0.1); this.limb(`M0 -124 L${kx} ${ky} L${kx + Math.sin(b) * 62} ${ky + Math.cos(b) * 62}`, legs, 30); };
    const st = pose === 'stand' ? 0.13 : 0; leg(sw + st); leg(-sw - st);
    const arm = (a, c) => this.limb(`M0 -226 L${Math.sin(a) * 50} ${-226 + Math.cos(a) * 50} L${Math.sin(a + (run ? 1.1 : 0.2)) * 46 + Math.sin(a) * 50} ${-226 + Math.cos(a) * 50 + Math.cos(a + (run ? 1.1 : 0.2)) * 46}`, c, 24);
    arm(-sw * 1.1 + arms + (st ? 0.42 : 0), coat);
    this.shape('M-40 -232 Q0 -262 38 -232 L50 -96 Q0 -78 -50 -96Z', coat, w);
    this.line('M36 -226 L47 -104', rim, 9);
    if (st) { this.limb('M-30 -218 L-52 -170 L-50 -122', coat, 22); if (arms) arm(-arms, coat); this.dot(5, -190, 5, rim); this.dot(5, -160, 5, rim); this.dot(5, -130, 5, rim); } else arm(sw * 1.1 - arms, coat);
    if (lamp) { const lx = Math.sin(0.7) * 88, ly = -150; this.line(`M22 -214 L${lx} ${ly}`, coat, 22); this.rect(lx - 12, ly, 24, 34, '#fff0a8', 4); this.glow(lx, ly + 16, 190, 'rgba(255,190,70,.75)'); }
    this.dot(0, -274, 29, skin, w, 33);
    if (beard) this.shape('M-28 -268 Q0 -250 28 -268 Q26 -226 0 -222 Q-26 -226 -28 -268Z', beard, 0);
    if (back) this.dot(0, -276, 30, cap, 0, 32);
    this.shape('M-33 -284 Q-30 -322 2 -320 Q34 -320 34 -286 L48 -280 L-33 -282Z', cap, w);
    this.restore();
  }
  // lighthouse tower with its base at 0,0, about 560 tall
  tower({ lit = 1, t = 0, wall = ['#f4e6c4', '#8fa3c4', '#3a4a7c'], beams = true, w = 6, spin = 0.9 } = {}) {
    if (beams && lit > 0.02) for (const o of [0, Math.PI]) { const a = t * spin + o, c = Math.cos(a); this.beam(0, -520, c > 0 ? -0.05 : Math.PI + 0.05, 1500 * (0.35 + 0.65 * Math.abs(c)), 0.05 + 0.13 * Math.abs(c), 'rgba(255,196,80,.8)', lit * (0.35 + 0.65 * Math.abs(c))); }
    this.shape('M-150 0 L-150 -92 L-105 -130 L105 -130 L150 -92 L150 0Z', this.lin(-150, 0, 150, 0, wall[0], wall[1], wall[2]), w);
    for (const x of [-105, 85]) this.rect(x, -76, 26, 36, lit > 0.3 ? '#ffc552' : '#0d1330', 4);
    this.shape('M-62 0 L-46 -440 L46 -440 L62 0Z', this.lin(-60, 0, 60, 0, wall[0], wall[1], wall[2]), w);
    for (const y of [-130, -250, -360]) this.rect(-9, y, 18, 30, '#17204a', 3);
    this.rect(-66, -462, 132, 24, '#26315f', w);
    this.rect(-38, -556, 76, 94, lit > 0.02 ? '#ffe9a0' : '#101838', w);
    this.line('M-14 -556 V-462 M14 -556 V-462', '#26315f', 5);
    this.shape('M-50 -556 Q0 -632 50 -556Z', '#1a234c', w); this.line('M0 -600 V-640', '#1a234c', 7);
    if (lit > 0.02) { this.glow(0, -510, 420, 'rgba(255,160,40,.55)', lit); this.glow(0, -510, 130, 'rgba(255,225,130,.9)', lit); }
  }
  // jagged sea stack, top edge at y=0
  rock(w0, h, cols, seed = 3, w = 7) { const L = [], R = []; for (let k = 0; k <= 6; k++) { const u = k / 6; L.push([-w0 * (0.5 + u * 0.32) - hash(k + seed) * w0 * 0.12, u * h]); R.push([w0 * (0.5 + u * 0.32) + hash(k + seed + 9) * w0 * 0.12, u * h]); } const p = new Path2D(); p.moveTo(L[0][0], 0); L.forEach(([x, y]) => p.lineTo(x, y)); R.reverse().forEach(([x, y]) => p.lineTo(x, y)); p.closePath(); this.shape(p, this.lin(-w0 / 2, 0, w0 / 2, h * 0.4, ...cols), w); for (let k = 0; k < 9; k++) { const x = (hash(k * 3 + seed) - 0.5) * w0 * 0.85, y = h * hash(k * 5 + seed) * 0.8; this.line(`M${x} ${y} l${w0 * 0.05} ${h * 0.12} l${-w0 * 0.04} ${h * 0.1}`, k % 2 ? cols[0] : '#0c1230', w0 * 0.022, 2); } }
}
window.KIT = { Kit, TAU, fr, hash, clamp, lerp, ease, out, back, INK };
})();
