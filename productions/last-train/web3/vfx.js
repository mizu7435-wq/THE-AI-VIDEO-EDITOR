// Atmosphere and light effects that give the flat sets depth: glowing lamps with halos, lens streaks
// and floor reflections, volumetric light shafts, drifting dust and out-of-focus bokeh, rising steam,
// low fog. Everything is a pure function of time, drawn in world units (270×480) unless noted.
'use strict';
let FOG = null; const FOGT = {};
function fogTex() {
  if (FOG) return FOG;
  const [c, x] = mk(256, 64);
  const id = x.createImageData(256, 64);
  for (let i = 0; i < 256 * 64; i++) {
    const px = i % 256, py = (i / 256) | 0;
    let v = 0, a = 1, f = 1 / 40;
    for (let o = 0; o < 4; o++) { v += a * (0.5 + 0.5 * noise1(px * f + noise1(py * f * 1.7, o + 9) * 2, o * 7 + 3)); a *= 0.5; f *= 2; }
    v = clamp((v / 1.875 - 0.35) * 1.8);
    const edge = Math.sin(Math.PI * py / 63);
    id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = 255; id.data[i * 4 + 3] = Math.round(255 * v * edge);
  }
  x.putImageData(id, 0, 0);
  FOG = c; return c;
}

const VFX = {
  // a lamp: hot core, soft wide halo, faint horizontal lens streak, optional reflection on a shiny floor
  lamp(x, y, r, col, a = 1, o = {}) {
    const c = D.ctx;
    D.glow(x, y, r * 3.2, col, 0.22 * a, 'screen');
    D.glow(x, y, r * 1.3, col, 0.55 * a, 'lighter');
    D.glow(x, y, r * 0.45, '#ffffff', 0.7 * a, 'lighter');
    if (o.streak !== false) {
      c.save(); c.globalCompositeOperation = 'lighter';
      const L = (o.streakLen || r * 7);
      const g = c.createLinearGradient(x - L, 0, x + L, 0);
      g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.5, rgba(mix(col, '#ffffff', 0.5), 0.35 * a)); g.addColorStop(1, rgba(col, 0));
      c.fillStyle = g; c.fillRect(x - L, y - 0.6, L * 2, 1.2);
      c.restore();
    }
    if (o.floorY) { // long soft reflection streak on the floor
      c.save(); c.globalCompositeOperation = 'screen';
      const h = o.reflH || 90;
      const g = c.createLinearGradient(0, o.floorY, 0, o.floorY + h);
      g.addColorStop(0, rgba(col, 0.32 * a)); g.addColorStop(1, rgba(col, 0));
      c.fillStyle = g; c.beginPath(); c.ellipse(x, o.floorY + h / 2, r * 1.1, h / 2, 0, 0, Math.PI * 2); c.fill();
      c.restore();
    }
  },
  // a volumetric light shaft from (x, y) spreading to [x0, x1] at yb, with slow moving density bands
  shaft(x, y, x0, x1, yb, col, a, t, seed = 1) {
    const c = D.ctx; c.save(); c.globalCompositeOperation = 'screen';
    c.beginPath(); c.moveTo(x - 3, y); c.lineTo(x + 3, y); c.lineTo(x1, yb); c.lineTo(x0, yb); c.closePath(); c.clip();
    const g = c.createLinearGradient(0, y, 0, yb); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g; c.fillRect(Math.min(x0, x) - 4, y, Math.abs(x1 - x0) + 8, yb - y);
    // density bands drifting through the beam
    for (let i = 0; i < 5; i++) {
      const bx = lerp(x0, x1, ((i * 0.23 + t * 0.03 * (i % 2 ? 1 : -1) + seed * 0.37) % 1 + 1) % 1);
      const gg = c.createLinearGradient(bx - 10, 0, bx + 10, 0);
      gg.addColorStop(0, rgba(col, 0)); gg.addColorStop(0.5, rgba(col, a * 0.35 * (0.6 + 0.4 * Math.sin(t * 0.7 + i)))); gg.addColorStop(1, rgba(col, 0));
      c.fillStyle = gg; c.fillRect(bx - 10, y, 20, yb - y);
    }
    c.restore();
  },
  // drifting dust motes in a region, lit where they cross light; a few big soft bokeh discs near the lens
  dust(t, n, x0, y0, x1, y1, col = '#fff4dc', a = 0.8, seed = 0) {
    const c = D.ctx; c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const k = i + seed * 1000, sp = 0.02 + rnd01(k * 3) * 0.04;
      const px = x0 + (((rnd01(k) + noise1(t * 0.13 + k, 3) * 0.08 + t * sp * 0.3) % 1 + 1) % 1) * (x1 - x0);
      const py = y0 + (((rnd01(k * 7) - t * sp + noise1(t * 0.11 + k, 5) * 0.05) % 1 + 1) % 1) * (y1 - y0);
      const tw = 0.5 + 0.5 * Math.sin(t * (1 + rnd01(k * 5) * 2) + k);
      const r = 0.35 + rnd01(k * 11) * 0.6;
      c.fillStyle = rgba(col, a * tw * 0.8); c.beginPath(); c.arc(px, py, r, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  },
  bokeh(t, n, col = '#ffe2b0', a = 0.25, seed = 0) {
    const c = D.ctx; c.save(); c.globalCompositeOperation = 'screen';
    for (let i = 0; i < n; i++) {
      const k = i + seed * 77;
      const px = rnd01(k * 13) * W + Math.sin(t * 0.2 + k) * 6, py = rnd01(k * 17) * H + Math.cos(t * 0.17 + k) * 8;
      const r = 8 + rnd01(k * 19) * 16;
      const g = c.createRadialGradient(px, py, r * 0.6, px, py, r);
      const aa = a * (0.5 + 0.5 * Math.sin(t * 0.5 + k * 2));
      g.addColorStop(0, rgba(col, aa * 0.6)); g.addColorStop(0.85, rgba(col, aa)); g.addColorStop(1, rgba(col, 0));
      c.fillStyle = g; c.beginPath(); c.arc(px, py, r, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  },
  // rising steam: soft puffs that drift up, sway, grow and fade
  steam(x, y, t, a = 0.5, h = 40, col = '#ffffff') {
    const c = D.ctx; c.save(); c.globalCompositeOperation = 'screen';
    for (let i = 0; i < 9; i++) {
      const ph = ((t * 0.35 + i / 9) % 1);
      const px = x + Math.sin(t * 1.3 + i * 1.7 + ph * 4) * (2 + ph * 6), py = y - ph * h;
      const r = 1.5 + ph * 7;
      const g = c.createRadialGradient(px, py, 0, px, py, r);
      const aa = a * Math.sin(Math.PI * ph) * 0.55;
      g.addColorStop(0, rgba(col, aa)); g.addColorStop(1, rgba(col, 0));
      c.fillStyle = g; c.fillRect(px - r, py - r, r * 2, r * 2);
    }
    c.restore();
  },
  // low fog band drifting sideways between y0 and y1
  fog(t, y0, y1, col, a, speed = 4) {
    const c = D.ctx, tex = fogTex(); c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = a;
    FOGT[col] = FOGT[col] || (() => { const [tc, tx] = mk(256, 64); tx.drawImage(tex, 0, 0); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = col; tx.fillRect(0, 0, 256, 64); return tc; })();
    const tc = FOGT[col];
    const w = W * 1.6, off = ((t * speed) % w + w) % w;
    c.drawImage(tc, -off, y0, w, y1 - y0); c.drawImage(tc, w - off, y0, w, y1 - y0);
    c.restore();
  },
};
