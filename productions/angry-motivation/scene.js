// Neon stick-figure scenes on a starfield. Every frame is a pure function of time:
// window.setup(timeline) once, then window.draw(t) per frame.
const W = 1080, H = 1920;
const RED = '#ff2a4d';
const HORIZON = 1360;
const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
let TL = null;
let STARS = [];
let bgLayer = null;

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outBack = (t) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

window.setup = (timeline) => {
  TL = timeline;
  const r = rng(42);
  STARS = Array.from({ length: 170 }, () => ({ x: r() * W, y: r() * HORIZON, s: 0.6 + r() * 2.2, tw: r() * 6.28, sp: 0.5 + r() * 2 }));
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
  ctx.drawImage(bgLayer, 0, 0);
  for (const s of STARS) {
    const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.sp + s.tw));
    ctx.fillStyle = `rgba(255,255,255,${a * 0.8})`;
    ctx.fillRect((s.x + t * 4 * s.sp) % W, s.y, s.s, s.s);
  }
  // red tint as anger builds
  if (intensity > 0) {
    const g = ctx.createRadialGradient(W / 2, HORIZON, 50, W / 2, HORIZON, 900);
    g.addColorStop(0, `rgba(255,30,60,${0.22 * intensity})`); g.addColorStop(1, 'rgba(255,30,60,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
}
function drawSea(t) {
  glow('#fff', 18);
  const pts = [];
  for (let x = -20; x <= W + 20; x += 20) pts.push([x, HORIZON + Math.sin(x * 0.012 + t * 1.6) * 6 + Math.sin(x * 0.031 - t * 2.3) * 3]);
  line(pts, 5);
  noGlow();
  const g = ctx.createLinearGradient(0, HORIZON, 0, H);
  g.addColorStop(0, 'rgba(40,40,55,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, HORIZON + 6, W, H - HORIZON);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 2;
  for (let k = 0; k < 6; k++) {
    const y = HORIZON + 40 + k * 34;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 30) { const yy = y + Math.sin(x * 0.02 + t * (1 + k * 0.2) + k) * 3; x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); }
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
  glow('#fff', 34);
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
function propCouch(lt) {
  const p = clamp(lt / 0.6), x = W / 2 + 60, y = 880;
  ctx.globalAlpha = p;
  glow('#fff', 24); ctx.strokeStyle = '#fff'; ctx.lineWidth = 10;
  rrect(x - 170, y - 80, 320, 160, 24); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(x + 152, y - 32, 24, 64);
  const fill = 0.95 - 0.02 * Math.sin(lt * 3);
  glow('#4dff88', 26); ctx.fillStyle = '#4dff88'; ctx.fillRect(x - 152, y - 62, 284 * fill, 124);
  noGlow(); font(40, 800); ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  ctx.fillText('ENERGY: 100%', x, y + 140);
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
      glow('rgba(255,255,255,0.6)', 14); ctx.fillStyle = '#fff'; ctx.fillText(it.s, x, y + (1 - clamp(age / 0.12)) * 12); noGlow();
      x += it.ww + space;
    }
  });
  ctx.globalAlpha = 1;
}
function drawSlam(line, t) {
  if (!line.slam || line.slamTime == null) return;
  const st = line.start + line.slamTime, age = t - st;
  if (age < 0) return;
  const s = age < 0.25 ? lerp(1.9, 1, outBack(clamp(age / 0.25))) : 1;
  const sh = age < 0.35 ? (1 - age / 0.35) * 18 : 0;
  ctx.save(); ctx.translate(W / 2 + Math.sin(age * 90) * sh, 600 + Math.cos(age * 77) * sh); ctx.scale(s, s);
  let size = 170; font(size); while (ctx.measureText(line.slam).width > 980 && size > 60) { size -= 6; font(size); }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  glow(RED, 60); ctx.fillStyle = RED; ctx.fillText(line.slam, 0, 0);
  glow('#ff8095', 18); ctx.fillText(line.slam, 0, 0); noGlow();
  ctx.restore(); ctx.textBaseline = 'alphabetic';
}

// ---------- main ----------
window.draw = (t) => {
  const li = Math.max(0, TL.lines.findIndex((l, i) => t >= l.start && (i === TL.lines.length - 1 || t < TL.lines[i + 1].start)));
  const L = TL.lines[li];
  const lt = t - L.start;
  const climax = TL.climax;
  const intensity = clamp(li / (TL.lines.length - 1)) * 0.6 + (climax != null && t > climax ? 0.4 * Math.exp(-(t - climax) * 0.6) + 0.25 : 0);

  // cut punch-in
  const punch = 1 + 0.05 * (1 - ease(clamp(lt / 0.35)));
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  ctx.setTransform(punch, 0, 0, punch, (W - W * punch) / 2, (H - H * punch) / 2);
  if (climax != null && t > climax && t < climax + 0.6) {
    const k = (1 - (t - climax) / 0.6) * 22;
    ctx.translate(Math.sin(t * 97) * k, Math.cos(t * 83) * k);
  }
  drawBackground(t, intensity);

  // walk scene: red sun rising
  if (L.scene === 'walk') {
    const p = ease(clamp(lt / 3));
    const sy = HORIZON - 40 - p * 220;
    glow(RED, 80); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(W / 2 + 160, sy, 110, 0, 7); ctx.fill(); noGlow();
    ctx.fillStyle = 'rgba(255,42,77,0.35)';
    for (let k = 0; k < 8; k++) { const ww = 220 - k * 22; ctx.fillRect(W / 2 + 160 - ww / 2 + Math.sin(t * 3 + k) * 8, HORIZON + 14 + k * 26, ww, 9); }
  }
  drawSea(t);

  // figure
  const seatX = 215, seatY = HORIZON - 125;
  if (['couch', 'calendar', 'scroll', 'streak'].includes(L.scene)) {
    chair(seatX, seatY + 10);
    const breathe = Math.sin(t * 1.4) * 0.02;
    const f = figure(seatX + 10, seatY - 8, { ...POSES.sit, torso: POSES.sit.torso + breathe });
    phone(f.haR[0] + 6, f.haR[1] - 10, -0.5, t);
    // phone light on face
    const g = ctx.createRadialGradient(f.head[0] + 30, f.head[1] + 20, 10, f.head[0] + 30, f.head[1] + 20, 160);
    g.addColorStop(0, 'rgba(160,210,255,0.25)'); g.addColorStop(1, 'rgba(160,210,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  } else if (L.scene === 'getup') {
    const st = L.slamTime != null ? L.start + L.slamTime : L.start + 0.6;
    const p = ease(clamp((t - st + 0.15) / 0.55));
    const kick = clamp((t - st) / 1.2);
    chair(seatX - kick * 520, seatY + 10 + kick * kick * 60, 1, -kick * 1.6);
    const pose = p < 1 ? mixPose(POSES.sit, POSES.stand, p) : mixPose(POSES.stand, POSES.power, clamp((t - st - 0.6) / 0.4));
    const hipY = lerp(seatY - 8, HORIZON - 196, p);
    const f = figure(lerp(seatX + 10, W / 2, p), hipY, pose);
    if (p < 0.6) phone(lerp(f.haR[0], 900, p * 1.6), lerp(f.haR[1], 1600, p * 1.6), p * 8, t);
    // shockwave
    const sw = t - st - 0.4;
    if (sw > 0 && sw < 1) { glow(RED, 30); ctx.strokeStyle = `rgba(255,42,77,${1 - sw})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(W / 2, HORIZON, 60 + sw * 600, 14 + sw * 60, 0, 0, 7); ctx.stroke(); noGlow(); }
  } else if (L.scene === 'walk') {
    const x = lerp(140, W / 2 - 40, clamp(lt / (L.end - L.start)));
    const ph = lt * 6.5;
    figure(x, HORIZON - 196 - Math.abs(Math.sin(ph)) * 8, walkPose(ph));
  }

  // props
  if (L.scene === 'couch') propCouch(lt);
  if (L.scene === 'calendar') propCalendar(lt);
  if (L.scene === 'scroll') propScroll(lt);
  if (L.scene === 'streak') propStreak(lt);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawSlam(L, t);
  drawCaption(L, t);
  // vignette + flash on cuts
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.6)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  if (lt < 0.12 && li > 0) { ctx.fillStyle = `rgba(255,255,255,${0.35 * (1 - lt / 0.12)})`; ctx.fillRect(0, 0, W, H); }
  if (climax != null && t > climax && t < climax + 0.2) { ctx.fillStyle = `rgba(255,42,77,${0.45 * (1 - (t - climax) / 0.2)})`; ctx.fillRect(0, 0, W, H); }
  if (TL.scratch) { font(30, 800); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.textAlign = 'center'; ctx.fillText('SCRATCH TIMING - NO VOICE', W / 2, H - 60); }
};
