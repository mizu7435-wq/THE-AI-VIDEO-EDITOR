// Sets. Each set: bg(Pa, Pe) static layers (cached), draw(st, t, Pa, Pe) per frame,
// lights(st, t) → light list, ambient(st, t) → [r,g,b].
'use strict';

const W = LW, H = LH;
const flick = (t, on = 1) => { // fluorescent flicker: mostly on, stutters off
  if (!on) return 1;
  const n = noise1(t * 9, 3), m = noise1(t * 31, 7);
  return n > 0.35 ? 0.06 : m > 0.6 ? 0.35 : 1;
};

// ───────── TRAIN INTERIOR ─────────
const TRAIN = {
  bg(a, e) {
    // ceiling
    a.vgrad(0, 0, W, 44, '#cfd5d2', '#a9b1ae', 4);
    a.r(0, 44, W, 2, '#7c8582');
    // light housings (emissive tubes drawn dynamically)
    a.r(10, 16, 114, 12, '#e8ecea'); a.r(146, 16, 114, 12, '#e8ecea');
    // A/C vent
    a.r(124, 30, 22, 10, '#8f9895'); for (let x = 126; x < 145; x += 3) a.r(x, 32, 1, 6, '#5d6562');
    // grab bar + straps
    a.r(0, 50, W, 2, '#d7d1b5'); a.r(0, 52, W, 1, '#8c8670');
    for (const x of [30, 60, 210, 240]) { a.r(x, 52, 1, 8, '#2a2a2a'); a.ell(x, 63, 3, 4, '#2a2a2a'); a.ell(x, 63, 1, 2, '#a9b1ae'); }
    // upper wall + ad band
    a.r(0, 54, W, 42, '#b9c2bf');
    // route map (left)
    a.r(10, 60, 82, 28, '#f1efe6'); a.r(10, 60, 82, 5, '#2f8a57'); a.text('CENTRAL LINE', 13, 60, '#ffffff');
    a.r(14, 76, 74, 2, '#2f8a57'); for (let i = 0; i < 7; i++) { a.r(14 + i * 12, 74, 3, 6, '#ffffff'); a.r(15 + i * 12, 75, 1, 4, '#2f8a57'); }
    a.text('??', 64, 81, '#8a1f1f');
    // ad (right): "THE LAST TRAIN — RIDE WITH US"
    a.r(178, 60, 82, 28, '#20283a'); a.r(180, 62, 78, 24, '#2e3b57'); a.text('NIGHT SERVICE', 184, 65, '#ffd36b'); a.text('WE ARE ALWAYS', 184, 73, '#e8eefc'); a.text('ON TIME', 184, 79, '#e8eefc');
    // walls around windows
    a.r(0, 96, W, 112, '#b3bcb9');
    // windows (dark glass; contents drawn per frame)
    for (const [x, w] of [[8, 86], [176, 86]]) { a.r(x - 2, 98, w + 4, 108, '#6f7875'); a.r(x, 100, w, 104, '#0a0d16'); }
    // seat backs + seats (teal moquette)
    for (const [x, w] of [[4, 94], [172, 94]]) {
      a.r(x, 206, w, 56, '#235a73'); for (let yy = 210; yy < 260; yy += 6) for (let xx = x + 2; xx < x + w - 2; xx += 6) a.p(xx + ((yy / 6) & 1) * 3, yy, '#2f7391');
      for (let k = 1; k < 3; k++) a.r(x + (w / 3) * k, 206, 1, 56, '#1a4659');
      a.r(x, 206, w, 3, '#2f7391');
      a.r(x - 2, 262, w + 4, 14, '#2b6c89'); a.r(x - 2, 262, w + 4, 2, '#3c86a6');
      a.r(x - 2, 276, w + 4, 24, '#4b5552'); a.r(x - 2, 276, w + 4, 2, '#2b3230');
    }
    // floor
    a.vgrad(0, 300, W, 180, '#5a5e63', '#2d3034', 6);
    for (let y = 310; y < 480; y += 14 + (y - 300) / 8) a.r(0, Math.round(y), W, 1, '#4a4e53');
    for (let i = 0; i < 260; i++) a.p((i * 97) % W, 300 + ((i * 53) % 180), '#6b7075');
    // door frame
    a.r(96, 94, 78, 240, '#7d8784'); a.r(98, 96, 74, 236, '#151820');
    a.r(98, 330, 74, 4, '#e1c13b'); // yellow threshold
    // poles
    for (const x of [94, 175]) { a.r(x, 52, 3, 428, '#d8c25e'); a.r(x, 52, 1, 428, '#f3e6a0'); }
  },
  draw(st, t, a, e, f) {
    const red = st.red, on = flick(t, st.flicker);
    // light tubes (emissive)
    const tube = red ? mix('#3a0606', '#ff3a3a', on) : mix('#20262a', '#f4fbff', on);
    e.r(12, 22, 110, 4, tube); e.r(148, 22, 110, 4, tube);
    if (on > 0.5) { e.dith(12, 18, 110, 3, red ? '#6a0b0b' : '#6a7c86', 0.5); e.dith(148, 18, 110, 3, red ? '#6a0b0b' : '#6a7c86', 0.5); }
    // windows: tunnel wall streaks when moving, reflections when still
    for (const [x, w] of [[8, 86], [176, 86]]) {
      a.r(x, 100, w, 104, '#0a0d16');
      if (st.moving) {
        const sp = 420;
        for (let i = 0; i < 6; i++) { const yy = 112 + i * 16; const off = ((t * sp * (0.8 + i * 0.07) + i * 37) % (W + 80)) - 40; e.r(x + ((off - x + W) % w), yy, 10 + i * 2, 1, '#1d2433'); }
        const lamp = ((t * 1.4) % 1);
        const lx = W + 40 - lamp * (W + 120);
        if (lx > x - 20 && lx < x + w + 20) { const cx0 = clamp(lx - 18, x, x + w), cx1 = clamp(lx + 18, x, x + w); if (cx1 > cx0) e.r(cx0, 150, cx1 - cx0, 3, red ? '#ff5656' : '#ffd99a'); }
      } else {
        a.dith(x + 4, 104, w - 8, 96, '#1b2230', 0.35);
        a.r(x + 6, 104, 2, 90, '#2a3242'); a.r(x + w - 18, 104, 1, 70, '#232a38');
      }
      // ghost-station darkness through the glass when stopped there
      if (st.ghost && !st.moving) { a.r(x, 170, w, 34, '#101410'); a.r(x, 168, w, 2, '#26302a'); }
    }
    // doors
    const ds = st._doors; // 0 closed .. 1 open (animated)
    const leaf = Math.round(35 * (1 - ds));
    // doorway interior / platform beyond
    if (ds > 0) {
      if (st.ghost) {
        a.r(98, 96, 74, 234, '#0b0e0c');
        a.vgrad(98, 260, 74, 70, '#1a221d', '#2c372f', 4); // damp platform
        for (let i = 0; i < 14; i++) a.p(100 + (i * 23) % 70, 268 + (i * 17) % 60, '#3c4a40');
        a.r(98, 176, 74, 2, '#1b231e');
        a.r(118, 150, 34, 8, '#1a1f1b'); a.r(120, 152, 30, 4, '#0d100e'); // blank name sign
      } else {
        a.r(98, 96, 74, 234, '#2a2f3d'); a.vgrad(98, 250, 74, 80, '#585e6c', '#3a3f4a', 4); a.r(98, 300, 74, 2, '#e1c13b');
      }
    }
    for (const side of [0, 1]) {
      const x = side ? 172 - leaf : 98;
      if (leaf <= 0) continue;
      a.r(x, 96, leaf, 234, '#c3cbc8'); a.r(side ? x : x + leaf - 1, 96, 1, 234, '#8b9592');
      const wx = side ? x + 6 : x + leaf - 6 - 24;
      if (leaf > 30) { a.r(wx, 112, 24, 76, '#7d8784'); a.r(wx + 2, 114, 20, 72, '#0a0d16'); if (st.ghost) a.r(wx + 2, 160, 20, 26, '#111611'); }
      a.r(x, 300, leaf, 30, '#aab3b0');
    }
    if (leaf > 0 && leaf < 35) { /* leaves mid-slide */ }
    // characters
    const g = st.girl;
    if (g && g !== 'none' && g !== 'gone') {
      const gt = st._girlT;
      if (g === 'door') { // silhouette in the doorway
        const s = girlStand(0); f.c.drawImage(s, 135 - 15, 262); f.dith(118, 262, 34, 74, '#05070a', 0.8);
      } else if (g === 'enter') {
        const y = 262 + Math.round(ease.out(clamp(gt / 2.5)) * 6);
        const s = girlStand(gt < 2.5 ? Math.floor(gt * 4) % 4 : 0); f.c.drawImage(s, 135 - 15, y);
      } else if (g === 'walk') {
        const k = ease.io(clamp(gt / 3.4));
        const x = lerp(135, 205, k), y = lerp(268, 238, k);
        if (k < 1) f.c.drawImage(girlStand(Math.floor(gt * 5) % 4), x - 15, y);
        else f.c.drawImage(girlSit(), 218 - 15, 222);
      } else if (g === 'sit') f.c.drawImage(girlSit(), 218 - 15, 222);
      if (g !== 'door') this.drips(st, t, a, e, g === 'sit' || (g === 'walk' && gt > 3.4) ? [218, 274] : null);
    }
    if (st.you === 'sit') f.c.drawImage(youSit(st.youPose || 'hands'), 52 - 20, 212);
    // POV: your hands holding the phone at the bottom of frame
    if (st.pov) this.pov(st, t, a, e);
  },
  drips(st, t, a, e, at) {
    if (!at) return;
    const [x, y] = at;
    for (let i = 0; i < 3; i++) { const ph = (t * 0.9 + i * 0.33) % 1; e.r(x - 4 + i * 4, y + ph * 30, 1, 2, '#5a8fb3'); }
    e.p(x - 3, y + 1, '#9fd6ff'); e.p(x + 4, y + 1, '#9fd6ff');
  },
  pov(st, t, a, e) {
    const bob = Math.round(Math.sin(t * 1.7) * 1.5);
    const y = 392 + bob;
    a.poly([[60, 480], [92, y + 18], [112, y + 24], [104, 480]], PAL.hood);
    a.poly([[210, 480], [178, y + 18], [158, y + 24], [166, 480]], PAL.hood);
    a.r(104, y - 4, 62, 92, '#15171f'); a.r(106, y - 2, 58, 88, '#1e212b');
    const scr = st.phone || 'off';
    if (scr !== 'off') {
      e.r(108, y + 2, 54, 80, scr === 'nosignal' ? '#24314a' : '#2d4f86');
      e.r(110, y + 6, 50, 6, '#3b5d97');
      if (scr === 'nosignal') { e.text('NO SIGNAL', 117, y + 30, '#ff7a7a'); e.text('11:50', 125, y + 44, '#ffffff'); e.r(152, y + 7, 6, 4, '#ff7a7a'); }
      else e.text('11:50', 125, y + 20, '#ffffff');
    }
    a.ell(100, y + 40, 9, 14, PAL.skin); a.ell(170, y + 40, 9, 14, PAL.skin);
    a.r(104, y + 30, 8, 4, PAL.skinS); a.r(158, y + 30, 8, 4, PAL.skinS);
    a.r(110, y + 70, 12, 6, PAL.skin); a.r(148, y + 70, 12, 6, PAL.skin);
  },
  lights(st, t) {
    const on = flick(t, st.flicker), red = st.red;
    const col = red ? C('#ff2a2a') : C('#e6f6ff');
    const L = [
      { type: 'seg', x1: 12, y1: 24, x2: 122, y2: 24, r: 300, col, i: 1.25 * on },
      { type: 'seg', x1: 148, y1: 24, x2: 258, y2: 24, r: 300, col, i: 1.25 * on },
    ];
    if (red) L.push({ type: 'point', x: 135, y: 40, r: 300, col: C('#ff1f2d'), i: 0.55 + 0.25 * Math.sin(t * 6) });
    if (st.moving) { const lamp = (t * 1.4) % 1; L.push({ type: 'point', x: W + 40 - lamp * (W + 120), y: 150, r: 150, col: red ? C('#ff4040') : C('#ffcf86'), i: 0.75 }); }
    if (st._doors > 0 && st.ghost) L.push({ type: 'point', x: 135, y: 170, r: 140, col: C('#7fa08a'), i: 0.5 * st._doors });
    if (st.pov && st.phone && st.phone !== 'off') L.push({ type: 'point', x: 135, y: 430, r: 110, col: C('#7fb8ff'), i: 0.9 });
    if (st.girl === 'sit') L.push({ type: 'point', x: 218, y: 250, r: 46, col: C('#9fc8ff'), i: 0.18 });
    return L;
  },
  ambient(st, t) { return st.red ? [0.2, 0.05, 0.07] : st.flicker ? [0.1, 0.12, 0.17] : [0.13, 0.15, 0.19]; },
};

// ───────── TUNNEL (head-on train rushing in) ─────────
const TUNNEL = {
  bg(a, e) {
    a.r(0, 0, W, H, '#140b0e');
    // tunnel rings in perspective toward the vanishing point
    for (let i = 0; i < 9; i++) {
      const k = Math.pow(0.72, i), cx = 135, cy = 230;
      const rx = 190 * k, ry = 260 * k;
      a.ell(cx, cy, rx, ry, i % 2 ? '#2a1418' : '#22101a');
    }
    a.ell(135, 230, 18, 24, '#05030a');
    // rails
    a.poly([[60, H], [130, 246], [133, 246], [80, H]], '#6d5a5e'); a.poly([[210, H], [140, 246], [137, 246], [190, H]], '#6d5a5e');
    for (let i = 0; i < 10; i++) { const y = 250 + Math.pow(i / 9, 1.8) * 230; const hw = 6 + (y - 246) * 0.6; a.r(135 - hw, y, hw * 2, 2 + i * 0.6, '#2b1d1f'); }
  },
  draw(st, t, a, e, f) {
    const k = clamp(st._beatT / 1.6);
    const s = 0.15 + ease.in(k) * 1.6; // train grows toward camera
    const cx = 135, cy = 236;
    const w = 150 * s, h = 190 * s;
    const x0 = cx - w / 2, y0 = cy - h * 0.55;
    a.r(x0, y0, w, h, '#5c5f66'); a.r(x0 + w * 0.08, y0 + h * 0.08, w * 0.84, h * 0.84, '#3b3e46');
    a.r(x0 + w * 0.32, y0 + h * 0.1, w * 0.36, h * 0.5, '#1d1f26'); a.r(x0 + w * 0.36, y0 + h * 0.14, w * 0.28, h * 0.24, '#0b0c12');
    e.ell(x0 + w * 0.18, y0 + h * 0.72, Math.max(1, w * 0.06), Math.max(1, w * 0.06), '#fff6e2');
    e.ell(x0 + w * 0.82, y0 + h * 0.72, Math.max(1, w * 0.06), Math.max(1, w * 0.06), '#fff6e2');
    e.ell(cx, y0 + h * 0.06, Math.max(1, w * 0.04), Math.max(1, w * 0.04), st.red ? '#ff3030' : '#9fd0ff');
    // sparks under the wheels
    for (let i = 0; i < 18; i++) { const ph = (t * 3 + i * 0.13) % 1; const sx = cx + (i % 2 ? 1 : -1) * (w * 0.5 + ph * 60 * s); const sy = y0 + h + ph * 20 - ph * ph * 40; e.p(sx, sy, ph < 0.5 ? '#fff2a8' : '#ff7a3a'); }
  },
  lights(st, t) {
    const k = clamp(st._beatT / 1.6), s = 0.15 + ease.in(k) * 1.6;
    return [{ type: 'point', x: 135, y: 236 + 50 * s, r: 120 + 260 * s, col: st.red ? C('#ff2a3a') : C('#cfe6ff'), i: 0.6 + k }];
  },
  ambient(st) { return st.red ? [0.35, 0.06, 0.09] : [0.12, 0.14, 0.2]; },
};

// ───────── BEDROOM at 1:37 AM (POV, phone in hands) ─────────
const ROOM = {
  bg(a, e) {
    a.vgrad(0, 0, W, 330, '#2a2f45', '#1c2032', 5);
    // window with city at night
    a.r(158, 36, 96, 120, '#3b4157'); a.r(162, 40, 88, 112, '#0d1226');
    a.r(205, 40, 2, 112, '#3b4157'); a.r(162, 95, 88, 2, '#3b4157');
    e.ell(232, 60, 7, 7, '#f4f0d8'); e.ell(234, 58, 6, 6, '#0d1226');
    const bld = [[164, 110, 14], [180, 100, 12], [194, 118, 10], [208, 104, 16], [226, 96, 12], [240, 112, 10]];
    for (const [x, y, w] of bld) { a.r(x, y, w, 152 - y, '#141a30'); for (let yy = y + 4; yy < 148; yy += 6) for (let xx = x + 2; xx < x + w - 2; xx += 4) if (rnd01(xx * 7 + yy) > 0.55) e.p(xx, yy, rnd01(xx + yy * 3) > 0.5 ? '#ffd27a' : '#8ab4ff'); }
    // curtain
    a.poly([[150, 30], [166, 30], [162, 170], [148, 176]], '#4b2f45'); a.r(152, 36, 2, 130, '#3a2335');
    // calendar
    a.r(30, 62, 52, 58, '#e9e4da'); a.r(30, 62, 52, 10, '#b8343a'); a.text('RENT', 45, 64, '#ffffff');
    for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) a.r(33 + i * 8, 75 + j * 8, 6, 6, '#cfc8bc');
    a.ell(57, 91, 6, 5, '#d42a2a'); a.ell(57, 91, 4, 3, '#cfc8bc'); a.r(55, 89, 5, 5, '#cfc8bc'); a.text('4', 56, 89, '#d42a2a');
    // poster
    a.r(96, 50, 40, 54, '#3a2d4e'); a.text('GET', 104, 60, '#ffcf6b'); a.text('RICH', 102, 68, '#ffcf6b'); a.text('SOON', 102, 76, '#ffcf6b');
    // desk + laptop
    a.r(0, 232, 150, 8, '#5a4030'); a.r(0, 240, 150, 50, '#3e2b20'); a.r(4, 240, 2, 50, '#2c1e16');
    a.poly([[36, 232], [124, 232], [130, 238], [30, 238]], '#8d93a3');
    a.r(40, 176, 80, 56, '#2b2f3a');
    // noodle cups
    a.r(124, 214, 12, 18, '#e9e1d2'); a.r(124, 214, 12, 4, '#d43c32'); a.r(134, 222, 10, 10, '#e9e1d2'); a.r(134, 222, 10, 3, '#d43c32');
    a.line(128, 214, 132, 204, '#c7b48a'); a.line(130, 214, 133, 205, '#c7b48a');
    // bed + blanket (foreground)
    a.poly([[0, 330], [W, 318], [W, H], [0, H]], '#3a4870');
    for (let i = 0; i < 8; i++) a.line(0, 350 + i * 18, W, 340 + i * 18 + (i % 2) * 6, '#2f3b5e');
    a.poly([[0, 300], [70, 296], [80, 330], [0, 336]], '#c9cbd6'); // pillow corner
  },
  draw(st, t, a, e, f) {
    // laptop screen: rejection emails
    e.r(42, 178, 76, 52, '#cfd8ea'); e.r(42, 178, 76, 6, '#5578b8');
    for (let i = 0; i < 5; i++) { e.r(45, 188 + i * 8, 6, 5, '#d64545'); e.text(i === 0 ? 'REJECTED' : 'REJECTED', 54, 188 + i * 8, '#3b3f4a'); }
    // POV hands + phone, rising into view
    const bob = Math.round(Math.sin(t * 1.3) * 1.5);
    const y = 300 + bob;
    a.poly([[40, H], [86, y + 60], [108, y + 70], [96, H]], PAL.hood);
    a.poly([[230, H], [184, y + 60], [162, y + 70], [174, H]], PAL.hood);
    a.r(100, y, 70, 120, '#121419'); a.r(102, y + 2, 66, 116, '#1b1e26');
    const scr = st.phone || 'feed';
    e.r(104, y + 6, 62, 108, '#0f1422');
    e.text('1:37', 124, y + 9, '#ffffff');
    if (scr === 'feed') { for (let i = 0; i < 6; i++) { e.r(108, y + 20 + i * 15, 54, 12, '#1e2840'); e.r(110, y + 22 + i * 15, 8, 8, ['#e07a5f', '#81b29a', '#f2cc8f', '#3d85c6', '#c06c84', '#6c5b7b'][i]); } }
    if (scr === 'bank') { e.r(108, y + 20, 54, 40, '#1d3d2f'); e.text('BALANCE', 114, y + 24, '#9fe0b8'); e.text('12.40', 118, y + 38, '#ffffff'); e.text('DH', 140, y + 38, '#ffffff'); e.r(108, y + 64, 54, 6, '#3a1d1d'); e.text('-RENT', 112, y + 65, '#ff8c8c'); }
    if (scr === 'ad') { e.r(108, y + 20, 54, 70, '#3a0d12'); e.r(108, y + 20, 54, 10, '#d4202c'); e.text('URGENT', 123, y + 22, '#ffffff'); e.text('3000 DH', 120, y + 40, '#ffd23c'); e.text('2 HOURS', 120, y + 50, '#ffffff'); e.text('CALL NOW', 118, y + 74, '#ff8c8c'); }
    a.ell(96, y + 60, 10, 16, PAL.skin); a.ell(174, y + 60, 10, 16, PAL.skin);
    a.r(104, y + 104, 14, 8, PAL.skin); a.r(152, y + 104, 14, 8, PAL.skin);
  },
  lights(st, t) {
    return [
      { type: 'point', x: 135, y: 360, r: 170, col: C(st.phone === 'ad' ? '#ff6b6b' : '#7fb0ff'), i: 1.0 },
      { type: 'point', x: 80, y: 204, r: 120, col: C('#a9c4ff'), i: 0.75 },
      { type: 'cone', x: 205, y: 90, dx: -0.6, dy: 0.8, spread: 0.82, r: 300, col: C('#5d78c8'), i: 0.45 },
    ];
  },
  ambient() { return [0.16, 0.17, 0.26]; },
};

// ───────── PHONE CLOSE-UP ─────────
const PHONE = {
  bg(a, e) {
    a.vgrad(0, 0, W, H, '#151826', '#0a0b12', 5);
    a.r(22, 22, 226, 440, '#0c0d12'); a.r(26, 26, 218, 432, '#1c1f29');
    a.r(110, 34, 50, 8, '#0c0d12');
    a.ell(40, 470, 40, 30, PAL.skin); a.ell(232, 470, 40, 30, PAL.skin); a.r(0, 420, 30, 60, PAL.hood); a.r(240, 420, 30, 60, PAL.hood);
  },
  draw(st, t, a, e, f) {
    const m = st.phone;
    const bt = st._beatT;
    const x = 34, y = 50, w = 202, h = 400;
    const bg = { ad: '#160a0e', instructions: '#0f1626', clock: '#0b0f1c', calls: '#101624', cash: '#0e1a12' }[m] || '#0f1422';
    e.r(x, y, w, h, bg);
    e.text('11:50', x + 6, y + 5, '#ffffff', 2); e.r(x + w - 22, y + 6, 14, 7, '#9fe0b8');
    const reveal = (i) => bt > 0.2 + i * 0.28; // lines type in one by one
    const T = (s, ty, col, i, sc = 2, tx = null) => { if (!reveal(i)) return; const n = Math.min(s.length, Math.floor((bt - 0.2 - i * 0.28) * 45)); const str = s.slice(0, n); if (tx === null) e.text(str + ' '.repeat(s.length - n), 135, ty, col, sc, true); else e.text(str, tx, ty, col, sc); };
    if (m === 'ad') {
      e.r(x, y + 22, w, 34, '#c81e2a'); T('URGENT', y + 26, '#ffffff', 0, 3); T('RECRUITMENT', y + 44, '#ffe0e0', 0, 2);
      e.r(x + 8, y + 64, w - 16, 44, '#2a0f16'); T('SUBWAY QUALITY', y + 70, '#ffd8a8', 1); T('INSPECTOR', y + 88, '#ffd8a8', 1, 3);
      T('2 HOURS PER SHIFT', y + 124, '#e8e8f0', 2);
      e.r(x + 8, y + 158, w - 16, 44, '#3a2a06'); T('3,000 DH', y + 164, '#ffd23c', 3, 4); T('PER SHIFT', y + 188, '#ffd23c', 3);
      T('NO EXPERIENCE', y + 216, '#e8e8f0', 4); T('NO QUALIFICATIONS', y + 234, '#e8e8f0', 5); T('START TONIGHT', y + 252, '#e8e8f0', 6);
      e.r(x + 8, y + 276, w - 16, 26, '#2a0a0e'); T('LOCATION:', y + 280, '#ff7a7a', 7); T('CONFIDENTIAL', y + 292, '#ff7a7a', 7, 1);
      e.r(x + 26, y + 322, w - 52, 34, '#c81e2a'); T('CALL NOW', y + 330, '#ffffff', 8, 3);
      T('+212 6?? ??? ???', y + 370, '#a8a8b8', 9);
    } else if (m === 'instructions') {
      e.r(x, y + 22, w, 28, '#1d2b4a'); T('UNKNOWN NUMBER', y + 30, '#9fc3ff', 0);
      e.r(x + 8, y + 62, w - 30, 220, '#22324f');
      T('BOARD AT', y + 72, '#ffffff', 1, 2, x + 16); T('11:50 PM.', y + 86, '#ffd23c', 1, 3, x + 16);
      T('STAY UNTIL THE', y + 116, '#ffffff', 2, 2, x + 16); T('FINAL ANNOUNCEMENT.', y + 130, '#ffffff', 2, 2, x + 16);
      T('RATE: CLEANLINESS,', y + 156, '#ffffff', 3, 2, x + 16); T('LIGHTS, SEATS,', y + 170, '#ffffff', 3, 2, x + 16); T('COMFORT.', y + 184, '#ffffff', 3, 2, x + 16);
      e.r(x + 12, y + 206, w - 38, 50, '#3a2a06');
      T('DO NOT LEAVE', y + 214, '#ffd23c', 4, 2, x + 18); T('BEFORE IT IS', y + 228, '#ffd23c', 4, 2, x + 18); T('COMPLETE.', y + 242, '#ffd23c', 4, 2, x + 18);
      T(':)', y + 300, '#9fc3ff', 5, 3, x + 16);
    } else if (m === 'clock') {
      e.r(x, y, w, h, '#0b0f1c');
      const s = 'big';
      // big pixel clock
      const big = (str, cx, cy, sc, col) => { let xx = cx - (str.length * 4 * sc) / 2; for (const ch of str) { const g = FONT3x5[ch]; for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (g && g[j * 3 + i] === '1') e.r(xx + i * sc, cy + j * sc, sc, sc, col); xx += 4 * sc; } };
      big('11:50', 135, y + 120, 9, '#ffffff'); big('PM', 135, y + 186, 4, '#9fc3ff');
      T('TUESDAY', x + 74, y + 100, '#9fc3ff', 0);
      if (Math.sin(t * 6) > 0) e.r(x + 60, y + 230, w - 120, 2, '#ff5a5a');
    } else if (m === 'calls') {
      for (let i = 0; i < 7; i++) if (reveal(i * 0.5)) {
        e.r(x + 8, y + 30 + i * 46, w - 16, 40, '#1b2438');
        e.ell(x + 28, y + 50 + i * 46, 12, 12, '#d9dce6'); e.text('E', x + 27, y + 48 + i * 46, '#2a2433');
        e.text('ELIAS', x + 48, y + 38 + i * 46, '#ffffff', 2); e.text('MISSED CALL', x + 48, y + 54 + i * 46, '#ff6b6b'); e.text('11:50', x + w - 32, y + 40 + i * 46, '#8a93a8');
      }
    } else if (m === 'cash') {
      // envelope opened, banknotes fanning out
      e.r(x, y, w, h, '#0e1a12');
      a.r(46, 300, 178, 110, '#d9c9a3'); a.poly([[46, 300], [135, 360], [224, 300]], '#c6b38a');
      const n = Math.min(12, Math.floor(bt * 10));
      for (let i = 0; i < n; i++) {
        const ang = (i - 5.5) * 0.12, cx = 135 + Math.sin(ang) * 90, cy = 260 - Math.cos(ang) * 60 + 40;
        a.c.save(); a.c.translate(Math.round(cx), Math.round(cy)); a.c.rotate(ang);
        a.r(-22, -44, 44, 88, '#5aa86a'); a.r(-20, -42, 40, 84, '#7cc68a'); a.r(-8, -12, 16, 24, '#4c8f5a'); a.text('500', -6, -36, '#24502e');
        a.c.restore();
      }
      for (let i = 0; i < 16; i++) { const ph = (t * 0.7 + i * 0.13) % 1; e.p(60 + (i * 41) % 150, 120 + ph * 160, ph < 0.5 ? '#fff6b0' : '#ffd23c'); }
    }
  },
  lights(st) { return [{ type: 'point', x: 135, y: 250, r: 260, col: C(st.phone === 'ad' ? '#ff7a7a' : st.phone === 'cash' ? '#ffe28a' : '#9fc3ff'), i: 0.7 }]; },
  ambient() { return [0.5, 0.5, 0.55]; },
};

// ───────── OFFICE ─────────
const OFFICE = {
  bg(a, e) {
    a.vgrad(0, 0, W, 300, '#2b2a33', '#1e1d25', 4);
    // big window, night city
    a.r(36, 36, 198, 200, '#3a3944'); a.r(40, 40, 190, 192, '#0b0f22');
    for (let i = 0; i < 26; i++) { const x = 40 + i * 7.5, hgt = 40 + rnd01(i * 13) * 110; a.r(x, 232 - hgt, 7, hgt, i % 3 ? '#111733' : '#151c3c'); for (let yy = 236 - hgt; yy < 228; yy += 6) if (rnd01(i * 97 + yy) > 0.6) e.p(x + 2 + (yy % 3), yy, rnd01(yy + i) > 0.5 ? '#ffd27a' : '#7fa6ff'); }
    e.ell(196, 70, 10, 10, '#f6f2df'); a.r(134, 40, 2, 192, '#3a3944'); a.r(40, 136, 190, 2, '#3a3944');
    // plant + shelf
    a.r(240, 150, 22, 6, '#4a3528'); a.r(244, 122, 6, 28, '#3c5c3a'); a.poly([[236, 126], [252, 104], [262, 128]], '#4f7a4a');
    a.r(8, 120, 22, 110, '#3a2c24'); for (let yy = 130; yy < 230; yy += 22) { a.r(8, yy, 22, 2, '#2a1f19'); a.r(10, yy - 10, 4, 10, '#8a2f2f'); a.r(15, yy - 12, 3, 12, '#2f5f8a'); }
    // desk
    a.r(20, 296, 230, 14, '#5b3d2c'); a.r(20, 296, 230, 2, '#7a5640'); a.r(26, 310, 218, 60, '#3f2a1f'); a.r(26, 310, 218, 2, '#2c1d15');
    a.vgrad(0, 370, W, 110, '#1c1a20', '#0f0e12', 4);
    // lamp
    a.r(52, 262, 4, 34, '#2a2a2a'); a.r(44, 294, 20, 3, '#2a2a2a'); a.poly([[40, 262], [68, 262], [60, 248], [48, 248]], '#1f5a46');
    // coffee cup
    a.r(196, 282, 14, 14, '#ece8e2'); a.r(210, 286, 4, 6, '#ece8e2'); a.r(196, 282, 14, 2, '#4a2a1a');
    // name plate
    a.r(150, 289, 34, 7, '#c9a64a'); a.text('ELIAS', 157, 290, '#2a1f10');
  },
  draw(st, t, a, e, f) {
    // lamp bulb glow
    e.r(48, 262, 12, 2, '#ffe2a6');
    // steam (still hot… always)
    for (let i = 0; i < 4; i++) { const ph = (t * 0.5 + i * 0.25) % 1; a.dith(200 + Math.sin(ph * 6 + i) * 3, 278 - ph * 26, 2, 3, '#bfbac6', 0.6 * (1 - ph)); }
    const blink = (t % 4.3) < 0.13 ? 1 : 0;
    const talk = st._talk.elias > 0.15 ? 1 : 0;
    if (st.elias === 'sit') f.c.drawImage(eliasDesk(blink, talk), 135 - 60, 150);
    // contract sliding over
    if (st.contract) { const k = st.contract === 1 ? ease.out(clamp(st._contractT / 0.8)) : 1; const y = lerp(296, 318, k); a.r(112, y - 2, 36, 10, '#f2efe6'); for (let i = 0; i < 3; i++) a.r(116, y + i * 3 - 1, 26, 1, '#b9b4a6'); if (st.contract === 2) { a.line(130, y + 6, 142, y + 4, '#2a3fa0'); a.ell(118, y + 4, 3, 2, '#c8323a'); } }
    if (st.envelope) { const k = ease.out(clamp(st._envelopeT / 0.8)); const y = lerp(298, 322, k); a.r(116, y - 2, 40, 14, '#d9c9a3'); a.poly([[116, y - 2], [136, y + 6], [156, y - 2]], '#c6b38a'); a.r(133, y + 3, 6, 4, '#a8323a'); }
    // your back of head + shoulders, foreground (over-the-shoulder)
    f.ell(40, 470, 70, 40, PAL.hood); f.poly([[0, 480], [0, 420], [40, 400], [90, 420], [110, 480]], PAL.hood);
    f.ell(50, 404, 26, 32, PAL.hair); f.poly([[22, 396], [30, 372], [50, 364], [72, 372], [78, 396]], PAL.hair);
    f.r(40, 366, 18, 2, PAL.hairH);
  },
  lights(st, t) {
    return [
      { type: 'cone', x: 54, y: 262, dx: 0.25, dy: 0.97, spread: 0.55, r: 160, col: C('#ffc879'), i: 1.0 },
      { type: 'point', x: 54, y: 268, r: 120, col: C('#ffb85c'), i: 0.55 },
      { type: 'point', x: 135, y: 140, r: 230, col: C('#6a86d8'), i: 0.55 }, // city glow through the window, rim light
      { type: 'point', x: 200, y: 70, r: 90, col: C('#cfd8ff'), i: 0.25 },
    ];
  },
  ambient() { return [0.2, 0.19, 0.24]; },
};

// ───────── STATION PLATFORM ─────────
const STATION = {
  bg(a, e) {
    a.r(0, 0, W, 64, '#2b3236'); for (let x = 0; x < W; x += 18) a.r(x, 0, 2, 64, '#232a2e');
    a.r(30, 20, 80, 8, '#cfd8d6'); a.r(160, 20, 80, 8, '#cfd8d6');
    // hanging sign + clock
    a.r(100, 64, 2, 8, '#222'); a.r(168, 64, 2, 8, '#222'); a.r(90, 72, 90, 18, '#1d4a8a'); a.text('PLATFORM 2', 115, 79, '#ffffff');
    // back wall tiles
    a.vgrad(0, 64, W, 60, '#4a5a5c', '#3c4a4c', 3);
    for (let y = 66; y < 124; y += 6) a.r(0, y, W, 1, '#3a4648');
    // train side
    a.r(0, 112, W, 222, '#2a2c38'); a.r(0, 112, W, 4, '#3c3f4e'); a.r(0, 300, W, 34, '#1e2029'); a.r(0, 280, W, 4, '#2f8a57');
    for (const x of [8, 64, 210]) { a.r(x, 140, 46, 60, '#3c3f4e'); a.r(x + 2, 142, 42, 56, '#0e0f16'); }
    a.r(140, 128, 64, 172, '#3c3f4e'); // door frame (open door lit warm)
    // pillar
    a.r(108, 64, 22, 416, '#3a3c42'); a.r(108, 64, 4, 416, '#4c4f57'); a.r(126, 64, 4, 416, '#2a2c31');
    // platform
    a.vgrad(0, 334, W, 146, '#4a4e66', '#2b2d3c', 6);
    a.r(0, 338, W, 4, '#d7b93a');
    for (let y = 360; y < H; y += 26) a.r(0, y, W, 1, '#3c3f52');
    for (let x = -200; x < W + 200; x += 40) a.line(135 + (x - 135) * 0.4, 342, x, H, '#3c3f52');
  },
  draw(st, t, a, e, f) {
    // lit carriage interior through the open door + windows
    e.r(144, 132, 56, 166, '#4a3f2a'); a.r(144, 132, 56, 166, '#c9b88f');
    e.r(146, 134, 52, 4, '#fff7dc');
    a.r(150, 150, 20, 90, '#b9a57a'); a.r(176, 150, 20, 90, '#b9a57a'); a.r(160, 250, 30, 20, '#8f4a3a');
    for (const x of [8, 64, 210]) { e.r(x + 2, 142, 42, 30, '#3d3a32'); e.r(x + 4, 144, 38, 2, '#cdbb8e'); }
    // clock on the sign
    e.ell(135, 98, 8, 8, '#f2f2ea'); a.ell(135, 98, 8, 8, '#f2f2ea'); a.line(135, 98, 135, 92, '#111'); a.line(135, 98, 140, 98, '#111');
    e.text('11:50', 126, 108, '#ff6464');
    // you
    if (st.you === 'walk') { const k = clamp(st._beatT / 4); const x = lerp(60, 150, ease.io(k)), y = lerp(370, 300, ease.io(k)); const s = youBack(Math.floor(st._beatT * 5) % 4); const sc = lerp(1, 0.78, k); f.c.drawImage(s, Math.round(x - 22 * sc), Math.round(y), Math.round(44 * sc), Math.round(104 * sc)); }
    if (st.you === 'stand') f.c.drawImage(youBack(0, 'stand'), 150 - 22, 340);
    if (st.you === 'phone') f.c.drawImage(youBack(0, 'phone'), 150 - 22, 340);
  },
  lights(st, t) {
    const f = 0.85 + 0.15 * noise1(t * 4, 2);
    return [
      { type: 'seg', x1: 30, y1: 24, x2: 110, y2: 24, r: 220, col: C('#bfe8ff'), i: 0.8 * f },
      { type: 'seg', x1: 160, y1: 24, x2: 240, y2: 24, r: 220, col: C('#bfe8ff'), i: 0.8 },
      { type: 'point', x: 172, y: 330, r: 150, col: C('#ffd99a'), i: 1.1, squash: 0.45 }, // warm pool from the door on the platform
      { type: 'point', x: 172, y: 210, r: 90, col: C('#ffe2b0'), i: 0.45 },
    ];
  },
  ambient() { return [0.16, 0.17, 0.27]; },
};

// ───────── CLOSE-UPS ─────────
function cuBg(kind, a, e, t, st) {
  if (kind === 'office') {
    a.vgrad(0, 0, W, H, '#1f2136', '#141422', 5);
    for (let i = 0; i < 14; i++) { const x = rnd01(i * 3) * W, y = 40 + rnd01(i * 7) * 240, r = 6 + rnd01(i) * 10; e.ell(x, y, r, r, rnd01(i * 11) > 0.5 ? '#2a2a1c' : '#1a2238'); }
  } else if (kind === 'station') {
    a.vgrad(0, 0, W, H, '#2a3140', '#1a1d28', 5); e.r(0, 40, W, 4, '#34404a');
  } else { // train
    a.vgrad(0, 0, W, H, st.red ? '#3a1214' : '#7b8784', st.red ? '#160608' : '#3a4240', 5);
    a.r(0, 90, W, 140, '#0b0e16'); a.r(0, 86, W, 4, '#5f6a67'); a.r(0, 230, W, 4, '#5f6a67');
    if (st.moving) { const lx = W - ((t * 360) % (W + 200)); e.r(lx, 150, 40, 3, '#ffd99a'); }
  }
}
const CU = (kind, fn, bgKind) => ({
  shadeOpts: { dither: false, steps: 5 },
  bg() {},
  draw(st, t, a, e, f) {
    cuBg(st.bg || bgKind, a, e, t, st);
    st.P = f;
    const blink = (t % 3.7) < 0.12 ? 1 : 0;
    fn(st, st._talk[kind] || 0, blink, t);
  },
  lights(st, t) {
    const bgk = st.bg || bgKind;
    if (kind === 'elias') return [{ type: 'point', x: 60, y: 320, r: 280, col: C('#ffc27a'), i: 0.85 }, { type: 'point', x: 240, y: 160, r: 220, col: C('#7e98ff'), i: 0.6 }];
    if (kind === 'girl') { const on = noise1(t * 5, 3) > 0.5 ? 0.55 : 1; return [{ type: 'point', x: 135, y: -60, r: 480, col: C('#d6ecff'), i: 0.95 * on }, { type: 'point', x: 270, y: 260, r: 180, col: C('#6fb6ff'), i: 0.55 }, { type: 'point', x: 135, y: 470, r: 160, col: C('#7aa4c8'), i: 0.3 }]; }
    if (bgk === 'station') return [{ type: 'point', x: 135, y: -20, r: 460, col: C('#bfe8ff'), i: 0.8 }, { type: 'point', x: 260, y: 300, r: 200, col: C('#ff4a4a'), i: st.face === 'angry' ? 0.5 : 0 }];
    if (bgk === 'office') return [{ type: 'point', x: 200, y: 300, r: 300, col: C('#ffc27a'), i: 0.85 }];
    return [{ type: 'point', x: 135, y: -40, r: 480, col: C('#e6f6ff'), i: flick(t, st.flicker) }, { type: 'point', x: 30, y: 300, r: 200, col: C('#7fb8ff'), i: 0.35 }];
  },
  ambient(st) { return kind === 'girl' ? [0.3, 0.32, 0.4] : [0.3, 0.29, 0.34]; },
});
const ELIAS_CU = CU('elias', portraitElias, 'office');
const YOU_CU = CU('you', portraitYou, 'train');
const GIRL_CU = CU('girl', portraitGirl, 'train');

const BLACK = { bg(a) { a.r(0, 0, W, H, '#000000'); }, draw() {}, lights() { return []; }, ambient() { return [1, 1, 1]; } };

const SETS = { train: TRAIN, tunnel: TUNNEL, room: ROOM, phone: PHONE, office: OFFICE, station: STATION, eliasCU: ELIAS_CU, youCU: YOU_CU, girlCU: GIRL_CU, black: BLACK, title: BLACK, choice: BLACK };
