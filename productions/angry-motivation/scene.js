// Neon stick-figure scenes on a starfield. Every frame is a pure function of time:
// window.setup(timeline) once, then window.draw(t) per frame.
const W = 1080, H = 1920;
const RED = '#ff2a4d';
const HORIZON = 1360;
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
let TL = null;
let STARS = [];
let FIG_GLOW = '#fff';
let bgLayer = null, GRAIN = [], DUST = [], SCRATCH = null, TINT = null;

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outBack = (t) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

window.setup = (timeline) => {
  TL = timeline;
  // Camera cuts: a new angle on every sentence, and long shots split near their middle.
  for (const l of TL.lines) {
    const sT = l.slamTime != null ? l.slamTime : 1e9;
    const d = l.end - l.start;
    let cuts = [];
    l.words.forEach((w, k) => { if (k > 0 && /[.?!,]$/.test(l.words[k - 1].text) && /[.?!]$/.test(l.words[k - 1].text)) cuts.push(w.start - 0.04); });
    cuts = cuts.filter((c) => Math.abs(c - sT) > 0.7 && c > 0.8 && c < d - 0.6);
    const marks = [0, ...cuts, ...(sT < d ? [sT] : []), d].sort((a, b) => a - b);
    for (let k = 0; k + 1 < marks.length; k++) {
      if (marks[k + 1] - marks[k] > 2.6) {
        const mid = (marks[k] + marks[k + 1]) / 2;
        const w = l.words.reduce((b, x) => (Math.abs(x.start - mid) < Math.abs(b.start - mid) ? x : b), l.words[0]);
        if (w.start - marks[k] > 0.9 && marks[k + 1] - w.start > 0.9) cuts.push(w.start - 0.04);
      }
    }
    l.cuts = cuts.sort((a, b) => a - b);
  }
  const r = rng(42);
  STARS = Array.from({ length: 260 }, () => ({ x: -500 + r() * (W + 1000), y: -600 + r() * (HORIZON + 600), s: 0.6 + r() * 2.2, tw: r() * 6.28, sp: 0.5 + r() * 2 }));
  GRAIN = [0, 1, 2, 3].map((k) => {
    const c = document.createElement('canvas'); c.width = 270; c.height = 480;
    const g = c.getContext('2d'); const im = g.createImageData(270, 480); const rr = rng(100 + k);
    for (let i = 0; i < im.data.length; i += 4) { const v = rr() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0); return c;
  });
  DUST = Array.from({ length: 70 }, () => ({ x: -300 + r() * (W + 600), y: r() * H, s: 1 + r() * 3, sp: 10 + r() * 40, ph: r() * 6.28 }));
  SCRATCH = document.createElement('canvas'); SCRATCH.width = W; SCRATCH.height = H;
  TINT = document.createElement('canvas'); TINT.width = W; TINT.height = H;
  bgLayer = document.createElement('canvas');
  bgLayer.width = W; bgLayer.height = H;
  const b = bgLayer.getContext('2d');
  const g = b.createRadialGradient(W / 2, H * 0.45, 100, W / 2, H * 0.5, H * 0.75);
  g.addColorStop(0, '#111116'); g.addColorStop(1, '#020203');
  b.fillStyle = g; b.fillRect(0, 0, W, H);
};

// ---------- drawing helpers ----------
function glow(color = '#fff', blur = 28) { ctx.shadowColor = color; ctx.shadowBlur = blur; }
function noGlow() { ctx.shadowBlur = 0; }
function line(pts, w = 12, color = '#fff') {
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
}
function rrect(x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function font(size, weight = 900) { ctx.font = `${weight} ${size}px Montserrat`; }

// ---------- world ----------
function drawBackground(t, intensity) {
  ctx.fillStyle = '#020203'; ctx.fillRect(-1500, -1500, W + 3000, H + 3000);
  ctx.drawImage(bgLayer, 0, 0);
  for (const s of STARS) {
    const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.sp + s.tw));
    ctx.fillStyle = `rgba(255,255,255,${a * 0.8})`;
    ctx.fillRect(-500 + ((s.x + 500 + t * 4 * s.sp) % (W + 1000)), s.y, s.s, s.s);
  }
  // red tint as anger builds
  if (intensity > 0) {
    const g = ctx.createRadialGradient(W / 2, HORIZON, 50, W / 2, HORIZON, 900);
    g.addColorStop(0, `rgba(255,30,60,${0.22 * intensity})`); g.addColorStop(1, 'rgba(255,30,60,0)');
    ctx.fillStyle = g; ctx.fillRect(-1500, -1500, W + 3000, H + 3000);
  }
}
function drawWarmSky(t) {
  ctx.fillStyle = '#1d1230'; ctx.fillRect(-1500, -1500, W + 3000, H + 3000);
  const g = ctx.createLinearGradient(0, -600, 0, HORIZON);
  g.addColorStop(0, '#2a1840'); g.addColorStop(0.45, '#8a3a5a'); g.addColorStop(0.8, '#ff8a4c'); g.addColorStop(1, '#ffd08a');
  ctx.fillStyle = g; ctx.fillRect(-1500, -600, W + 3000, HORIZON + 600);
  // soft clouds
  ctx.fillStyle = 'rgba(255,190,150,0.18)';
  for (let k = 0; k < 5; k++) { const y = 500 + k * 120, x = ((k * 330 + t * (8 + k * 3)) % (W + 1200)) - 600; ctx.beginPath(); ctx.ellipse(x, y, 380, 26, 0, 0, 7); ctx.fill(); }
  const sx = W / 2 + 200, sy = HORIZON - 110;
  glow('#ffe7a0', 120); ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(sx, sy, 115, 0, 7); ctx.fill(); noGlow();
  const h = ctx.createRadialGradient(sx, sy, 100, sx, sy, 700);
  h.addColorStop(0, 'rgba(255,220,150,0.45)'); h.addColorStop(1, 'rgba(255,160,90,0)'); ctx.fillStyle = h; ctx.fillRect(-1500, -600, W + 3000, HORIZON + 600);
  return sx;
}
function warmReflection(t, sx) {
  ctx.fillStyle = 'rgba(255,240,190,0.55)';
  for (let k = 0; k < 14; k++) { const ww = 200 - k * 11 + Math.sin(t * 2.4 + k) * 20; ctx.fillRect(sx - ww / 2 + Math.sin(t * 3 + k * 1.7) * 10, HORIZON + 12 + k * 22, ww, 8); }
  ctx.fillStyle = 'rgba(255,210,150,0.6)';
  for (let k = 0; k < 18; k++) { const r = rng(k + 9); const x = -200 + r() * (W + 400), y = HORIZON + 20 + r() * 400; if (Math.sin(t * 4 + k * 2.1) > 0.6) ctx.fillRect(x, y, 14, 3); }
}
function drawSea(t, warm = false) {
  glow(warm ? '#ffd27a' : '#fff', 18);
  const pts = [];
  for (let x = -900; x <= W + 900; x += 20) pts.push([x, HORIZON + Math.sin(x * 0.012 + t * 1.6) * 6 + Math.sin(x * 0.031 - t * 2.3) * 3]);
  line(pts, 5, warm ? '#fff1d0' : '#fff');
  noGlow();
  const g = ctx.createLinearGradient(0, HORIZON, 0, H);
  if (warm) { g.addColorStop(0, 'rgba(255,140,70,0.85)'); g.addColorStop(0.5, 'rgba(120,50,60,0.9)'); g.addColorStop(1, 'rgba(30,15,30,1)'); }
  else { g.addColorStop(0, 'rgba(40,40,55,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); }
  ctx.fillStyle = g; ctx.fillRect(-900, HORIZON + 6, W + 1800, H - HORIZON + 900);
  ctx.strokeStyle = warm ? 'rgba(255,230,180,0.25)' : 'rgba(255,255,255,0.12)'; ctx.lineWidth = 2;
  for (let k = 0; k < 6; k++) {
    const y = HORIZON + 40 + k * 34;
    ctx.beginPath();
    for (let x = -900; x <= W + 900; x += 30) { const yy = y + Math.sin(x * 0.02 + t * (1 + k * 0.2) + k) * 3; x > -900 ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); }
    ctx.stroke();
  }
}

// ---------- stick figure ----------
// Angles: 0 = straight down, positive = toward +x. Torso angle: 0 = upright, positive leans right.
const POSES = {
  sit: { torso: -0.32, head: 0.45, uaL: 0.55, faL: 2.35, uaR: 0.75, faR: 2.25, thL: 1.5, shL: 0.12, thR: 1.42, shR: 0.02 },
  stand: { torso: 0.02, head: 0.0, uaL: -0.18, faL: -0.1, uaR: 0.2, faR: 0.12, thL: -0.1, shL: -0.08, thR: 0.1, shR: 0.08 },
  power: { torso: 0.0, head: -0.12, uaL: -0.55, faL: -0.25, uaR: 0.55, faR: 0.25, thL: -0.22, shL: -0.2, thR: 0.22, shR: 0.2 },
};
function mixPose(a, b, t) { const o = {}; for (const k in a) o[k] = lerp(a[k], b[k], t); return o; }
function walkPose(ph) {
  const s = Math.sin(ph), c = Math.cos(ph);
  return { torso: 0.08, head: -0.05, uaL: -0.5 * s, faL: -0.5 * s + 0.35, uaR: 0.5 * s, faR: 0.5 * s + 0.35,
    thL: 0.45 * s, shL: 0.45 * s - 0.35 * Math.max(0, c), thR: -0.45 * s, shR: -0.45 * s - 0.35 * Math.max(0, -c) };
}
function figure(hipX, hipY, p, sc = 1, opts = {}) {
  const T = 135 * sc, UA = 78 * sc, FA = 74 * sc, TH = 98 * sc, SH = 98 * sc, HR = 40 * sc;
  const at = (o, a, l) => [o[0] + Math.sin(a) * l, o[1] + Math.cos(a) * l];
  const hip = [hipX, hipY];
  const neck = [hipX + Math.sin(p.torso) * T, hipY - Math.cos(p.torso) * T];
  const sh = [lerp(hip[0], neck[0], 0.9), lerp(hip[1], neck[1], 0.9)];
  const head = [neck[0] + Math.sin(p.torso + p.head) * HR * 1.25, neck[1] - Math.cos(p.torso + p.head) * HR * 1.25];
  const elL = at(sh, p.uaL, UA), haL = at(elL, p.faL, FA);
  const elR = at(sh, p.uaR, UA), haR = at(elR, p.faR, FA);
  const knL = at(hip, p.thL, TH), ftL = at(knL, p.shL, SH);
  const knR = at(hip, p.thR, TH), ftR = at(knR, p.shR, SH);
  glow(FIG_GLOW, 34);
  const w = 15 * sc;
  line([haL, elL, sh], w, '#e8e8ee'); line([ftL, knL, hip], w, '#e8e8ee');
  line([hip, neck], w * 1.15); line([haR, elR, sh], w); line([ftR, knR, hip], w);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(head[0], head[1], HR, 0, 7); ctx.fill();
  noGlow();
  return { head, haL, haR, hip };
}
function phone(x, y, ang, t, sc = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  glow('#9fd0ff', 40); ctx.fillStyle = '#cfe6ff'; rrect(-22 * sc, -36 * sc, 44 * sc, 72 * sc, 8 * sc); ctx.fill(); noGlow();
  ctx.fillStyle = '#1a2a44'; for (let k = 0; k < 3; k++) ctx.fillRect(-16 * sc, (-28 + ((k * 20 + t * 60) % 60)) * sc, 32 * sc, 10 * sc);
  ctx.restore();
}
function chair(x, y, sc = 1, ang = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  glow('#fff', 20);
  line([[-70 * sc, 0], [70 * sc, 0]], 10 * sc);
  line([[-70 * sc, 0], [-95 * sc, -150 * sc]], 10 * sc);
  line([[-55 * sc, 0], [-75 * sc, HORIZON - y]], 8 * sc);
  line([[55 * sc, 0], [70 * sc, HORIZON - y]], 8 * sc);
  glow(RED, 25); line([[-60 * sc, -12 * sc], [60 * sc, -12 * sc]], 8 * sc, RED);
  line([[-86 * sc, -30 * sc], [-104 * sc, -140 * sc]], 7 * sc, RED);
  noGlow(); ctx.restore();
}

// ---------- props per scene ----------
function brain(x, y, r, color, t, alpha = 1) {
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha = alpha;
  glow(color, 30); ctx.strokeStyle = color; ctx.lineWidth = r * 0.06; ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 120; i++) {
    const a = (i / 120) * Math.PI * 2;
    const rr = r * (1 + 0.07 * Math.sin(a * 9 + 0.5) + 0.04 * Math.sin(a * 17));
    const px = Math.cos(a) * rr * 1.25, py = Math.sin(a) * rr * (a > 0 && a < Math.PI ? 0.75 : 0.9);
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath(); ctx.stroke();
  ctx.lineWidth = r * 0.04;
  // folds
  for (let k = 0; k < 5; k++) {
    ctx.beginPath();
    for (let i = 0; i <= 20; i++) { const u = i / 20, px = (-0.9 + u * 1.8) * r, py = (-0.5 + k * 0.25) * r + Math.sin(u * 9 + k * 2 + t * 0.6) * r * 0.06; i ? ctx.lineTo(px * (1 - Math.abs(k - 2) * 0.12), py) : ctx.moveTo(px * (1 - Math.abs(k - 2) * 0.12), py); }
    ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(0, -r * 0.8); ctx.bezierCurveTo(-r * 0.1, -r * 0.3, r * 0.1, r * 0.2, 0, r * 0.6); ctx.stroke();
  noGlow(); ctx.restore(); ctx.globalAlpha = 1;
}
const CYAN = '#7fe3ff';
function wordTime(L, w, nth = 1) { const n = (x) => x.toLowerCase().replace(/[^a-z0-9']/g, ''); const hits = L.words.filter((x) => n(x.text) === w); const h = hits[nth - 1] || hits[0]; return h ? h.start : 1e9; }
function drawFactBg(t) {
  const g = ctx.createLinearGradient(0, -600, 0, H + 600);
  g.addColorStop(0, '#061a2e'); g.addColorStop(1, '#020812');
  ctx.fillStyle = g; ctx.fillRect(-1500, -1500, W + 3000, H + 3000);
  ctx.strokeStyle = 'rgba(127,227,255,0.07)'; ctx.lineWidth = 2;
  for (let x = -600; x <= W + 600; x += 90) { ctx.beginPath(); ctx.moveTo(x, -900); ctx.lineTo(x, H + 900); ctx.stroke(); }
  for (let y = -900; y <= H + 900; y += 90) { ctx.beginPath(); ctx.moveTo(-600, y); ctx.lineTo(W + 600, y); ctx.stroke(); }
}
function drawFact(L, lt, t) {
  const bx = 540, by = 760;
  const appear = outBack(clamp(lt / 0.7));
  // energy flowing up into the brain
  ctx.fillStyle = CYAN; glow(CYAN, 16);
  for (let k = 0; k < 26; k++) { const u = ((t * 0.35 + k / 26) % 1); const x = bx + Math.sin(k * 2.3 + u * 6) * 60 * (1 - u); const y = lerp(1500, by + 120, u); ctx.globalAlpha = clamp(u * 3) * 0.8; ctx.fillRect(x, y, 6, 6); }
  ctx.globalAlpha = 1; noGlow();
  brain(bx, by, 190 * appear, CYAN, t);
  // "FUN FACT" tag
  ctx.globalAlpha = clamp(lt / 0.4);
  glow(CYAN, 20); ctx.strokeStyle = CYAN; ctx.lineWidth = 4; rrect(bx - 130, 470, 260, 70, 35); ctx.stroke(); noGlow();
  font(38, 900); ctx.fillStyle = CYAN; ctx.textAlign = 'center'; ctx.fillText('FUN FACT', bx, 520);
  ctx.globalAlpha = 1;
  // donut: 20% of energy
  const t20 = wordTime(L, 'twenty'), p20 = ease(clamp((lt - t20 + 0.1) / 0.8));
  if (p20 > 0) {
    const cx = 330, cy = 1240, R = 130;
    ctx.globalAlpha = clamp(p20 * 2);
    ctx.strokeStyle = 'rgba(127,227,255,0.18)'; ctx.lineWidth = 34; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
    glow(CYAN, 24); ctx.strokeStyle = CYAN; ctx.beginPath(); ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * 0.2 * p20); ctx.stroke(); noGlow();
    font(84, 900); ctx.fillStyle = '#fff'; ctx.fillText(`${Math.round(20 * p20)}%`, cx, cy + 30);
    font(30, 800); ctx.fillStyle = CYAN; ctx.fillText('OF YOUR ENERGY', cx, cy + R + 70);
    ctx.globalAlpha = 1;
  }
  // bar: 2% of weight
  const t2 = wordTime(L, 'two'), p2 = ease(clamp((lt - t2 + 0.1) / 0.8));
  if (p2 > 0) {
    const x0 = 600, y0 = 1110, w = 300, h = 260;
    ctx.globalAlpha = clamp(p2 * 2);
    ctx.strokeStyle = 'rgba(127,227,255,0.35)'; ctx.lineWidth = 4; ctx.strokeRect(x0, y0, w, h);
    glow(CYAN, 20); ctx.fillStyle = CYAN; ctx.fillRect(x0, y0 + h - h * 0.02 * p2 - 6, w, h * 0.02 * p2 + 6); noGlow();
    font(84, 900); ctx.fillStyle = '#fff'; ctx.fillText(`${Math.round(2 * p2)}%`, x0 + w / 2, y0 + h / 2 + 30);
    font(30, 800); ctx.fillStyle = CYAN; ctx.fillText('OF YOUR WEIGHT', x0 + w / 2, y0 + h + 70);
    ctx.globalAlpha = 1;
  }
}
function propCouch(lt) {
  // the same brain from the "fact", now with a usage meter
  const p = clamp(lt / 0.5), x = W / 2 + 60, y = 820;
  brain(x, y, 110 * outBack(p), '#fff', lt, p);
  ctx.globalAlpha = p;
  const bw = 340, by = y + 130;
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; rrect(x - bw / 2, by, bw, 46, 23); ctx.stroke();
  const blink = Math.sin(lt * 10) > 0 ? 1 : 0.4;
  glow(RED, 20); ctx.fillStyle = `rgba(255,42,77,${blink})`; rrect(x - bw / 2 + 6, by + 6, Math.max(20, bw * 0.03), 34, 17); ctx.fill(); noGlow();
  font(40, 800); ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  ctx.fillText('BRAIN IN USE: 3%', x, by + 110);
  ctx.globalAlpha = 1;
}
function propCalendar(lt) {
  const x = W / 2 + 60, y = 900, flips = Math.floor(lt / 0.32), f = (lt % 0.32) / 0.32;
  ctx.save(); ctx.translate(x, y);
  glow('#fff', 26); ctx.fillStyle = '#f4f4f6'; rrect(-170, -150, 340, 300, 26); ctx.fill();
  ctx.fillStyle = RED; rrect(-170, -150, 340, 90, 26); ctx.fill(); ctx.fillRect(-170, -90, 340, 30); noGlow();
  ctx.fillStyle = '#fff'; font(48); ctx.textAlign = 'center'; ctx.fillText('MONDAY', 0, -88);
  ctx.fillStyle = '#111'; font(120); ctx.fillText(String(((flips * 7) % 28) + 1), 0, 80);
  // page tearing off
  ctx.save(); ctx.translate(0, -60); ctx.rotate(-f * 0.9); ctx.globalAlpha = 1 - f;
  ctx.fillStyle = '#ddd'; ctx.fillRect(-170 + f * 120, 0, 340, 210 * (1 - f)); ctx.restore();
  ctx.restore();
  font(40, 800); ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  ctx.fillText(`fresh start #${156 + flips}`, x, y + 220);
}
function propScroll(lt) {
  const x = W / 2 + 60, y = 900;
  glow('#fff', 30); ctx.strokeStyle = '#fff'; ctx.lineWidth = 12; rrect(x - 125, y - 200, 250, 400, 40); ctx.stroke(); noGlow();
  ctx.save(); rrect(x - 109, y - 184, 218, 368, 28); ctx.clip();
  for (let k = -1; k < 6; k++) {
    const yy = y - 184 + ((k * 110 - lt * 900) % 660 + 660) % 660 - 110;
    ctx.fillStyle = k % 2 ? '#2b2b36' : '#3a3a48'; rrect(x - 95, yy, 190, 96, 14); ctx.fill();
  }
  ctx.restore();
  const mins = Math.floor(lt * 55) + 180;
  font(44, 800); ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  ctx.fillText('SCREEN TIME', x, y + 260);
  glow(RED, 30); ctx.fillStyle = RED; font(72); ctx.fillText(`${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, '0')}m`, x, y + 340); noGlow();
}
function propStreak(lt) {
  const marks = [1, 1, 0, 1, 0, 0, 0], y = 820, gap = 128, x0 = W / 2 - gap * 3;
  marks.forEach((ok, i) => {
    const p = clamp((lt - i * 0.35) / 0.3);
    if (p <= 0) return;
    const x = x0 + i * gap, s = outBack(p);
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    glow(ok ? '#fff' : RED, 26); ctx.strokeStyle = ok ? '#fff' : RED; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(0, 0, 46, 0, 7); ctx.stroke();
    if (ok) line([[-20, 2], [-5, 18], [22, -16]], 9); else { line([[-18, -18], [18, 18]], 9, RED); line([[18, -18], [-18, 18]], 9, RED); }
    noGlow(); ctx.restore();
  });
  // momentum graph sinking
  const gx = 420, gw = W - 520, gy = 1130, gh = 150, p = clamp(lt / 3);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 4; line([[gx, gy - gh], [gx, gy + gh * 0.2], [gx + gw, gy + gh * 0.2]], 4, 'rgba(255,255,255,0.6)');
  const pts = []; const n = Math.floor(60 * p);
  for (let i = 0; i <= n; i++) { const u = i / 60; pts.push([gx + u * gw, gy - gh * (u < 0.35 ? 0.3 + u * 1.6 : 0.86 - Math.pow((u - 0.35) / 0.65, 1.6) * 0.95)]); }
  if (pts.length > 1) { glow(RED, 24); line(pts, 7, RED); noGlow(); }
  font(30, 800); ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.textAlign = 'left'; ctx.fillText('MOMENTUM', gx, gy - gh - 20);
}

// ---------- captions ----------
function censor(w) { return TL.censor ? w.replace(/\b(f)uck/gi, '$1*ck').replace(/\b(s)hit/gi, '$1h*t').replace(/\b(b)itch/gi, '$1*tch') : w; }
function drawCaption(line, t) {
  const words = line.words.filter((w) => t >= line.start + w.start - 0.04);
  if (!words.length) return;
  font(60, 800); ctx.textAlign = 'left';
  const rows = [[]]; let wdt = 0; const maxW = 900, space = ctx.measureText(' ').width;
  for (const w of words) {
    const s = censor(w.text), ww = ctx.measureText(s).width;
    if (wdt + ww > maxW && rows[rows.length - 1].length) { rows.push([]); wdt = 0; }
    rows[rows.length - 1].push({ s, ww, w }); wdt += ww + space;
  }
  const shown = rows.slice(-3);
  shown.forEach((row, ri) => {
    let x = 90; const y = 250 + ri * 78;
    for (const it of row) {
      const age = t - (line.start + it.w.start);
      ctx.globalAlpha = clamp(age / 0.12);
      const hot = it.s !== it.w.text || (/[A-Z]{2,}/.test(it.s)) || (line.slamAt && it.w.text.toLowerCase().replace(/[^a-z']/g, '') === line.slamAt);
      const speaking = age >= 0 && age < 0.3;
      const sc = speaking ? 1 + 0.18 * (1 - age / 0.3) : 1;
      ctx.save(); ctx.translate(x + it.ww / 2, y + (1 - clamp(age / 0.12)) * 12); ctx.scale(sc, sc);
      glow(hot ? RED : 'rgba(255,255,255,0.6)', hot ? 24 : 14); ctx.fillStyle = hot ? RED : '#fff'; ctx.textAlign = 'center'; ctx.fillText(it.s, 0, 0); noGlow();
      ctx.restore(); ctx.textAlign = 'left';
      x += it.ww + space;
    }
  });
  ctx.globalAlpha = 1;
}

// ---------- camera ----------
// World is 1080x1920 around a centre point; each line has its own move and an angle cut on the slam word.
const C0 = { x: W / 2, y: H / 2, z: 1, r: 0 };
const mixCam = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t), r: lerp(a.r || 0, b.r || 0, t) });
function camera(L, lt, d, sT) {
  const before = clamp(lt / Math.max(0.5, sT));
  const after = clamp((lt - sT) / Math.max(0.5, d - sT));
  const pre = lt < sT;
  switch (L.camera) {
    case 'factPush': return mixCam({ x: 540, y: 930, z: 0.95, r: 0 }, { x: 540, y: 900, z: 1.12, r: 0.02 }, ease(clamp(lt / d)));
    case 'slowPush': return pre ? mixCam({ x: 540, y: 960, z: 1 }, { x: 470, y: 1010, z: 1.2 }, ease(before))
      : mixCam({ x: 600, y: 900, z: 1.06, r: 0.03 }, { x: 600, y: 900, z: 1.14, r: 0.035 }, after);
    case 'dutch': return pre ? mixCam({ x: 560, y: 930, z: 1.12, r: -0.08 }, { x: 540, y: 950, z: 1.2, r: -0.05 }, before)
      : mixCam({ x: 610, y: 900, z: 1.3, r: 0.07 }, { x: 610, y: 900, z: 1.4, r: 0.06 }, after);
    case 'lowAngle': return pre ? mixCam({ x: 420, y: 1150, z: 1.35, r: 0.03 }, { x: 410, y: 1140, z: 1.45, r: 0.02 }, before)
      : mixCam({ x: 600, y: 960, z: 1.12, r: -0.03 }, { x: 590, y: 960, z: 1.2, r: -0.02 }, after);
    case 'track': {
      const k = mixCam({ x: 360, y: 990, z: 1.25 }, { x: 740, y: 950, z: 1.25 }, ease(clamp(lt / d)));
      return pre ? k : mixCam(k, { x: 560, y: 960, z: 1.02 }, ease(clamp((lt - sT) / 0.6)));
    }
    case 'crash': {
      if (pre) return mixCam({ x: 230, y: 1120, z: 2.0 }, { x: 220, y: 1110, z: 2.35 }, before);
      const p = clamp((lt - sT) / 0.5);
      return mixCam({ x: 540, y: 1050, z: 0.82 }, { x: 540, y: 1000, z: 1.02 }, 1 - Math.pow(1 - p, 3));
    }
    case 'craneUp': return mixCam({ x: 520, y: 1380, z: 1.4 }, { x: 600, y: 860, z: 0.94 }, ease(clamp(lt / d)));
    default: return C0;
  }
}
function anglePool(L, standing) {
  const head = standing ? { x: 540, y: 1000 } : { x: 195, y: 1085 };
  const A = {
    face: { x: head.x + 50, y: head.y + 40, z: 2.1, r: 0.04 },
    dutchClose: { x: head.x + 70, y: head.y + 70, z: 1.75, r: -0.12 },
    prop: { x: 610, y: 920, z: 1.55, r: -0.03 },
    wide: { x: 540, y: 1010, z: 0.86, r: 0 },
    ots: { x: 430, y: 1010, z: 1.45, r: 0.06 },
    low: { x: head.x + 120, y: 1290, z: 1.55, r: -0.07 },
    sunset: { x: 720, y: 1220, z: 1.6, r: 0.02 },
    feet: { x: head.x + 60, y: 1330, z: 2.0, r: 0.05 },
    propWide: { x: 600, y: 1000, z: 1.25, r: 0.03 },
    factChart: { x: 610, y: 1230, z: 1.15, r: -0.03 },
    factBrain: { x: 560, y: 820, z: 1.4, r: 0.03 },
  };
  const names = L.scene === 'fact' ? ['factChart', 'factBrain', 'wide'] : L.scene === 'warm' ? ['sunset', 'face', 'wide', 'ots']
    : L.scene === 'getup' ? (standing ? ['low', 'wide', 'face', 'feet'] : ['face', 'low'])
    : L.scene === 'streak' ? ['propWide', 'face', 'low', 'wide'] : ['face', 'prop', 'dutchClose', 'low', 'wide', 'ots'];
  return names.map((n) => A[n]);
}
function shotCamera(L, li, lt, d, sT) {
  const base = camera(L, lt, d, sT);
  const cuts = L.cuts || [];
  let k = -1; for (let i = 0; i < cuts.length; i++) if (lt >= cuts[i]) k = i;
  if (k < 0) return { cam: base, since: lt < sT ? lt : lt - sT };
  const cutT = cuts[k];
  if (sT >= cutT && lt >= sT) return { cam: base, since: lt - sT }; // the slam angle wins once it has happened
  const pool = anglePool(L, L.scene === 'getup' && cutT > sT);
  const a = pool[(li * 3 + k * 2 + 1) % pool.length];
  const nextT = Math.min(...[...cuts.filter((c) => c > cutT), sT > cutT ? sT : d, d]);
  const p = clamp((lt - cutT) / Math.max(0.3, nextT - cutT));
  const drift = mixCam(a, { ...a, z: a.z * 1.08, x: a.x + (k % 2 ? 25 : -25) }, p);
  return { cam: drift, since: lt - cutT };
}
function applyCam(c, parallax = 1) {
  const k = parallax;
  const z = lerp(1, c.z, k), x = lerp(W / 2, c.x, k), y = lerp(H / 2, c.y, k);
  ctx.translate(W / 2, H / 2); ctx.rotate(c.r * k); ctx.scale(z, z); ctx.translate(-x, -y);
}

// ---------- effects ----------
function drawDust(t, energy) {
  for (const p of DUST) {
    const y = ((p.y - t * p.sp * (0.6 + energy * 2)) % H + H) % H;
    const x = p.x + Math.sin(t * 0.8 + p.ph) * 20;
    const ember = energy > 0.5 && p.s > 2.4;
    ctx.fillStyle = ember ? `rgba(255,60,80,${0.5 + 0.4 * Math.sin(t * 5 + p.ph)})` : 'rgba(255,255,255,0.25)';
    if (ember) glow(RED, 12);
    ctx.beginPath(); ctx.arc(x, y, p.s, 0, 7); ctx.fill(); noGlow();
  }
}
function sparks(age, seed, energy) {
  if (age < 0 || age > 0.9) return;
  const r = rng(seed);
  for (let i = 0; i < 40; i++) {
    const a = r() * 6.283, sp = 500 + r() * 900 * (0.5 + energy);
    const x = W / 2 + Math.cos(a) * sp * age, y = 600 + Math.sin(a) * sp * age * 0.6 + 400 * age * age;
    ctx.globalAlpha = clamp(1 - age / 0.9);
    ctx.fillStyle = i % 3 ? RED : '#fff'; glow(RED, 14);
    ctx.fillRect(x, y, 6, 6);
  }
  noGlow(); ctx.globalAlpha = 1;
}
function speedLines(amount, seed, radial = true) {
  if (amount <= 0) return;
  const r = rng(seed);
  ctx.strokeStyle = `rgba(255,255,255,${0.35 * amount})`; ctx.lineWidth = 3;
  for (let i = 0; i < 46; i++) {
    if (radial) {
      const a = r() * 6.283, r0 = 380 + r() * 300, r1 = r0 + 200 + r() * 500 * amount;
      ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(a) * r0, H / 2 + Math.sin(a) * r0 * 1.6); ctx.lineTo(W / 2 + Math.cos(a) * r1, H / 2 + Math.sin(a) * r1 * 1.6); ctx.stroke();
    } else {
      const y = r() * H, x = r() * W, len = 200 + r() * 600;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len * amount, y); ctx.stroke();
    }
  }
}
function chroma(px) {
  if (px < 0.8) return;
  const s = SCRATCH.getContext('2d'), tn = TINT.getContext('2d');
  s.globalCompositeOperation = 'copy'; s.drawImage(cv, 0, 0);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  // red channel shifted right, green+blue shifted left
  tn.globalCompositeOperation = 'copy'; tn.drawImage(SCRATCH, 0, 0);
  tn.globalCompositeOperation = 'multiply'; tn.fillStyle = '#00ffff'; tn.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'copy'; ctx.drawImage(TINT, -px, 0);
  tn.globalCompositeOperation = 'copy'; tn.drawImage(SCRATCH, 0, 0);
  tn.globalCompositeOperation = 'multiply'; tn.fillStyle = '#ff0000'; tn.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(TINT, px, 0);
  ctx.restore(); ctx.globalCompositeOperation = 'source-over';
}
function glitch(amount, seed) {
  if (amount <= 0) return;
  const s = SCRATCH.getContext('2d'); s.globalCompositeOperation = 'copy'; s.drawImage(cv, 0, 0);
  const r = rng(seed);
  for (let i = 0; i < 7; i++) {
    const y = Math.floor(r() * H), h = 10 + Math.floor(r() * 90), dx = (r() - 0.5) * 140 * amount;
    ctx.drawImage(SCRATCH, 0, y, W, h, dx, y, W, h);
    if (r() < 0.4) { ctx.fillStyle = `rgba(255,42,77,${0.25 * amount})`; ctx.fillRect(0, y, W, h); }
  }
}
function grain(t) {
  ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.09;
  ctx.drawImage(GRAIN[Math.floor(t * 24) % 4], 0, 0, W, H);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
function spotlight(x, a) {
  if (a <= 0) return;
  const g = ctx.createLinearGradient(0, -200, 0, HORIZON);
  g.addColorStop(0, `rgba(255,255,255,${0.02 * a})`); g.addColorStop(1, `rgba(255,255,255,${0.16 * a})`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 60, -300); ctx.lineTo(x + 60, -300); ctx.lineTo(x + 230, HORIZON + 10); ctx.lineTo(x - 230, HORIZON + 10); ctx.fill();
  ctx.fillStyle = `rgba(255,255,255,${0.12 * a})`; ctx.beginPath(); ctx.ellipse(x, HORIZON + 8, 230, 22, 0, 0, 7); ctx.fill();
}
function ripples(x, t0, t, n = 3) {
  for (let k = 0; k < n; k++) {
    const a = ((t - t0 + k * 0.5) % 1.5) / 1.5;
    ctx.strokeStyle = `rgba(255,255,255,${0.4 * (1 - a)})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, HORIZON + 6, 40 + a * 160, 6 + a * 18, 0, 0, 7); ctx.stroke();
  }
}

// ---------- slam styles ----------
function drawSlam(line, t, li) {
  if (!line.slam || line.slamTime == null) return;
  const age = t - (line.start + line.slamTime);
  if (age < 0) return;
  let size = 170; font(size); while (ctx.measureText(line.slam).width > 980 && size > 60) { size -= 6; font(size); }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const style = li % 3;
  const sh = age < 0.35 ? (1 - age / 0.35) * 18 * (0.5 + line.energy) : 0;
  ctx.save(); ctx.translate(W / 2 + Math.sin(age * 90) * sh, 600 + Math.cos(age * 77) * sh);
  if (style === 1) {
    // letters drop in one by one
    const chars = [...line.slam]; const total = ctx.measureText(line.slam).width; let x = -total / 2;
    ctx.textAlign = 'left';
    chars.forEach((ch, i) => {
      const p = clamp((age - i * 0.045) / 0.18); const w = ctx.measureText(ch).width;
      if (p > 0) { ctx.globalAlpha = p; glow(RED, 50); ctx.fillStyle = RED; ctx.fillText(ch, x, -80 * (1 - outBack(p))); }
      x += w;
    });
  } else {
    const s = age < 0.25 ? lerp(style ? 0.4 : 1.9, 1, outBack(clamp(age / 0.25))) : 1 + 0.02 * Math.sin(age * 3);
    ctx.scale(s, s);
    if (style === 2 && age < 0.5) { ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillText(line.slam, Math.sin(age * 200) * 12, 0); }
    // spinning target ring behind the word
    const rr = 150 * outBack(clamp(age / 0.3));
    ctx.save(); ctx.rotate(age * 1.4); glow(RED, 20); ctx.strokeStyle = 'rgba(255,42,77,0.8)'; ctx.lineWidth = 5; ctx.setLineDash([22, 14]);
    ctx.beginPath(); ctx.arc(0, 0, rr, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    ctx.lineWidth = 5; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * (rr + 12), Math.sin(a) * (rr + 12)); ctx.lineTo(Math.cos(a) * (rr + 40), Math.sin(a) * (rr + 40)); ctx.stroke(); }
    ctx.restore();
    glow(RED, 60); ctx.fillStyle = RED; ctx.fillText(line.slam, 0, 0);
    glow('#ff8095', 18); ctx.fillText(line.slam, 0, 0);
  }
  noGlow(); ctx.restore(); ctx.textBaseline = 'alphabetic'; ctx.globalAlpha = 1;
}

// ---------- main ----------
window.draw = (t) => {
  const li = Math.max(0, TL.lines.findIndex((l, i) => t >= l.start && (i === TL.lines.length - 1 || t < TL.lines[i + 1].start)));
  const L = TL.lines[li];
  const lt = t - L.start, d = Math.max(0.5, (li + 1 < TL.lines.length ? TL.lines[li + 1].start : TL.duration) - L.start);
  const sT = L.slamTime != null ? L.slamTime : d * 0.5;
  const slamAge = t - (L.start + sT);
  const climax = TL.climax;
  const energy = L.energy ?? 0.5;
  const intensity = clamp(energy * 0.8 + (climax != null && t > climax ? 0.3 * Math.exp(-(t - climax) * 0.6) : 0));

  // camera, with a whip-pan into every shot and a shake that grows with energy
  const shot = shotCamera(L, li, lt, d, sT);
  const cam = { ...shot.cam };
  const cutPunch = shot.since < 0.2 && lt > 0.2 ? 1 - shot.since / 0.2 : 0;
  // beat pulse locked to the music grid of this line
  const bpm = L.bpm || Math.round(70 + 54 * energy), beat = 60 / bpm;
  const ph = ((t - (L.beatStart ?? L.start)) % beat + beat) % beat;
  const pulse = energy >= 0.45 && L.scene !== 'warm' ? Math.exp(-ph * 9) : 0;
  cam.z *= 1 + 0.07 * cutPunch + 0.015 * pulse * energy;
  const dir = li % 2 ? -1 : 1;
  const whip = li > 0 && !L.turn ? 1 - ease(clamp(lt / 0.28)) : 0; // the turn is a hard cut, not a pan
  cam.x += dir * 760 * whip;
  let shake = (slamAge > 0 && slamAge < 0.45 ? (1 - slamAge / 0.45) * 26 * energy : 0) + (energy > 0.8 ? 3 : 0);
  if (climax != null && t > climax && t < climax + 0.7) shake += (1 - (t - climax) / 0.7) * 30;
  cam.x += Math.sin(t * 97) * shake; cam.y += Math.cos(t * 83) * shake;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const warm = L.scene === 'warm';
  const fact = L.scene === 'fact';
  FIG_GLOW = warm ? '#ffd9a8' : '#fff';
  let sunX = 0;
  ctx.save(); applyCam(cam, 0.35); if (fact) drawFactBg(t); else if (warm) sunX = drawWarmSky(t); else drawBackground(t, intensity); ctx.restore();
  ctx.save(); applyCam(cam, 1);

  if (L.scene === 'walk') {
    const p = ease(clamp(lt / 3));
    const sy = HORIZON - 40 - p * 240;
    glow(RED, 80); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(W / 2 + 160, sy, 110, 0, 7); ctx.fill(); noGlow();
    ctx.fillStyle = 'rgba(255,42,77,0.35)';
    for (let k = 0; k < 8; k++) { const ww = 220 - k * 22; ctx.fillRect(W / 2 + 160 - ww / 2 + Math.sin(t * 3 + k) * 8, HORIZON + 14 + k * 26, ww, 9); }
  }
  if (fact) drawFact(L, lt, t); else drawSea(t, warm);
  if (warm) warmReflection(t, W / 2 + 200);
  if (L.scene === 'streak' || (L.scene === 'getup' && lt > sT)) spotlight(L.scene === 'getup' ? W / 2 : 215, L.scene === 'getup' ? clamp((lt - sT) / 0.5) : clamp(lt / 1.2));
  if (!warm && !fact) drawDust(t, energy);

  // figure
  const seatX = 215, seatY = HORIZON - 125;
  if (['warm', 'couch', 'calendar', 'scroll', 'streak'].includes(L.scene)) {
    const sink = L.scene === 'streak' ? ease(clamp((lt - 1) / 3)) * 70 : 0;
    ctx.save(); ctx.translate(0, sink);
    chair(seatX, seatY + 10);
    const pose = { ...POSES.sit, torso: POSES.sit.torso + Math.sin(t * 1.4) * 0.02 };
    if (L.scene === 'couch') { pose.faR += Math.sin(t * 9) * 0.06 * (Math.sin(t * 1.3) > 0); pose.head += Math.sin(t * 2.1) * 0.05; }
    if (L.scene === 'calendar') pose.head = POSES.sit.head + Math.sin(t * 6) * 0.12 * clamp(Math.sin(t * 1.5) * 2);
    if (L.scene === 'scroll') { pose.torso += 0.16; pose.head += 0.15; pose.faR += Math.sin(t * 14) * 0.08; }
    if (L.scene === 'streak') { pose.torso -= 0.1 * clamp(lt / 3); pose.head += 0.3 * clamp(lt / 3); }
    const f = figure(seatX + 10, seatY - 8, pose);
    phone(f.haR[0] + 6, f.haR[1] - 10, -0.5, t * (L.scene === 'scroll' ? 2.5 : 1));
    const g = ctx.createRadialGradient(f.head[0] + 30, f.head[1] + 20, 10, f.head[0] + 30, f.head[1] + 20, 160);
    g.addColorStop(0, 'rgba(160,210,255,0.25)'); g.addColorStop(1, 'rgba(160,210,255,0)'); ctx.fillStyle = g; ctx.fillRect(-500, 0, W + 1000, H);
    ctx.restore();
    if (sink > 5) ripples(seatX, 0, t);
  } else if (L.scene === 'getup') {
    const st = L.start + sT;
    const p = ease(clamp((t - st + 0.15) / 0.55));
    const kick = clamp((t - st) / 1.2);
    chair(seatX - kick * 620, seatY + 10 + kick * kick * 60, 1, -kick * 1.6);
    const pose = p < 1 ? mixPose(POSES.sit, POSES.stand, p) : mixPose(POSES.stand, POSES.power, clamp((t - st - 0.6) / 0.4));
    if (p >= 1) { const br = Math.sin(t * 3) * 0.03; pose.uaL -= br; pose.uaR += br; }
    if (p > 0.02 && p < 1) {
      for (const dt of [0.14, 0.07]) {
        const q = ease(clamp((t - dt - st + 0.15) / 0.55));
        ctx.globalAlpha = 0.28; const keep = FIG_GLOW; FIG_GLOW = RED;
        figure(lerp(seatX + 10, W / 2, q), lerp(seatY - 8, HORIZON - 196, q), mixPose(POSES.sit, POSES.stand, q));
        FIG_GLOW = keep; ctx.globalAlpha = 1;
      }
    }
    const f = figure(lerp(seatX + 10, W / 2, p), lerp(seatY - 8, HORIZON - 196, p), pose);
    if (p < 0.6) phone(lerp(f.haR[0], 1000, p * 1.6), lerp(f.haR[1], 1700, p * 1.6), p * 8, t);
    const sw = t - st - 0.4;
    if (sw > 0 && sw < 1.2) {
      glow(RED, 30); ctx.lineWidth = 6;
      for (let k = 0; k < 2; k++) { const s2 = sw - k * 0.18; if (s2 < 0) continue; ctx.strokeStyle = `rgba(255,42,77,${clamp(1 - s2)})`; ctx.beginPath(); ctx.ellipse(W / 2, HORIZON, 60 + s2 * 700, 14 + s2 * 70, 0, 0, 7); ctx.stroke(); }
      noGlow();
    }
  } else if (L.scene === 'walk') {
    const x = lerp(140, W / 2 - 40, clamp(lt / d));
    const ph = lt * 6.5;
    figure(x, HORIZON - 196 - Math.abs(Math.sin(ph)) * 8, walkPose(ph));
    ripples(x, 0, t, 2);
  }

  if (L.scene === 'couch') propCouch(lt);
  if (L.scene === 'calendar') propCalendar(lt);
  if (L.scene === 'scroll') propScroll(lt * 1.3);
  if (L.scene === 'streak') propStreak(lt);
  ctx.restore();

  // screen-space layer
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  speedLines(whip * 1.2, li * 7 + Math.floor(t * 30), false);
  if (L.camera === 'crash' && slamAge > 0 && slamAge < 0.6) speedLines(1 - slamAge / 0.6, Math.floor(t * 30), true);
  sparks(slamAge, li * 13 + 5, energy);
  drawSlam(L, t, li);
  if (L.camera === 'craneUp' || li === 0) {
    const bar = 130 * (L.camera === 'craneUp' ? ease(clamp(lt / 0.8)) : 1 - ease(clamp((lt - 0.5) / 0.8)));
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, bar * 0.4); ctx.fillRect(0, H - bar, W, bar);
  }
  if (warm) {
    // lens flare from the sun, following the camera
    const sx = W / 2 + (W / 2 + 200 - cam.x) * cam.z * 0.6, sy = H / 2 + (HORIZON - 110 - cam.y) * cam.z * 0.6;
    ctx.globalCompositeOperation = 'lighter';
    const st = ctx.createLinearGradient(0, sy, W, sy); st.addColorStop(0, 'rgba(255,200,140,0)'); st.addColorStop(clamp(sx / W), 'rgba(255,230,180,0.35)'); st.addColorStop(1, 'rgba(255,200,140,0)');
    ctx.fillStyle = st; ctx.fillRect(0, sy - 3, W, 6);
    [0.35, 0.6, 0.85, 1.2].forEach((k, i) => { const gx = lerp(sx, W / 2, k * 1.4), gy = lerp(sy, H / 2, k * 1.4); ctx.fillStyle = `rgba(255,${180 + i * 15},140,0.07)`; ctx.beginPath(); ctx.arc(gx, gy, 30 + i * 22, 0, 7); ctx.fill(); });
    ctx.globalCompositeOperation = 'source-over';
  }
  if (warm) { const lk = ctx.createRadialGradient(W * 0.85, H * 0.2, 50, W * 0.85, H * 0.2, 900); lk.addColorStop(0, `rgba(255,180,120,${0.18 + 0.06 * Math.sin(t * 1.3)})`); lk.addColorStop(1, 'rgba(255,180,120,0)'); ctx.fillStyle = lk; ctx.fillRect(0, 0, W, H); }
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(${Math.round(40 * intensity)},0,0,${0.55 + 0.15 * intensity})`); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);

  // post: chromatic split and glitch on hits, grain always
  let ca = energy > 0.8 ? 3 : 0;
  if (L.turn && lt < 0.3) ca += (1 - lt / 0.3) * 26;
  if (slamAge > 0 && slamAge < 0.35) ca += (1 - slamAge / 0.35) * 16 * (0.4 + energy);
  if (whip > 0.3) ca += whip * 10;
  chroma(ca);
  if (energy >= 0.5 && slamAge > 0 && slamAge < 0.22) glitch(1 - slamAge / 0.22, Math.floor(t * 30));
  if (L.turn && lt < 0.25) glitch(1 - lt / 0.25, Math.floor(t * 30) + 11);
  if (climax != null && t > climax && t < climax + 0.3) glitch(1 - (t - climax) / 0.3, Math.floor(t * 30) + 3);
  // beat glow at the edges
  if (pulse > 0.05) { const bg = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.7); bg.addColorStop(0, 'rgba(255,42,77,0)'); bg.addColorStop(1, `rgba(255,42,77,${0.22 * pulse * energy})`); ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); }
  // impact frames: a flash of inverted colour on the turn and the climax
  const inv = (L.turn && lt < 0.07) || (climax != null && t > climax && t < climax + 0.1) || (slamAge > 0 && slamAge < 0.034 && energy >= 0.5);
  if (inv) { ctx.globalCompositeOperation = 'difference'; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; }
  if (cutPunch > 0) { ctx.fillStyle = `rgba(255,255,255,${0.12 * cutPunch})`; ctx.fillRect(0, 0, W, H); }
  grain(t);
  { const sh = ctx.createLinearGradient(0, 0, 0, 470); sh.addColorStop(0, 'rgba(0,0,0,0.55)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = sh; ctx.fillRect(0, 0, W, 470); }
  drawCaption(L, t); // after the glitches so the words stay readable
  if (lt < 0.1 && li > 0) { ctx.fillStyle = `rgba(255,255,255,${0.3 * (1 - lt / 0.1)})`; ctx.fillRect(0, 0, W, H); }
  if (climax != null && t > climax && t < climax + 0.2) { ctx.fillStyle = `rgba(255,42,77,${0.45 * (1 - (t - climax) / 0.2)})`; ctx.fillRect(0, 0, W, H); }
  if (TL.scratch) { font(30, 800); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.textAlign = 'center'; ctx.fillText('SCRATCH TIMING - NO VOICE', W / 2, H - 60); }
};
