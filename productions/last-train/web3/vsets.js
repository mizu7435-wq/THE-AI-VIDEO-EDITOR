// Sets, hand-drawn. draw(st, t) paints the scene; light(st, t) adds the lighting pass on top
// (multiply shadows, screen glows, light cones, flicker). Same 270×480 layouts as the episode file expects.
'use strict';
const W = LW, H = LH;
const flick = (t, on = 0) => { if (!on) return 1; const n = noise1(t * 9, 3), m = noise1(t * 31, 7); return n > 0.35 ? 0.08 : m > 0.6 ? 0.4 : 1; };

// ───────── TRAIN INTERIOR ─────────
function centerK(st) {
  if (st.center !== 'leave') return st.center ? 1 : 0;
  const k = 1 - clamp(st._centerT / 4.5); return Math.floor(k * 5) / 5 * (noise1(st._centerT * 20, 6) > -0.6 ? 1 : 0.5);
}
const TRAIN = {
  draw(st, t) {
    const red = st.red;
    // ceiling + light housings
    D.vgrad(0, 0, W, 46, '#d9e1e4', '#b6c2c8');
    D.rect(10, 15, 114, 13, '#f2f5f4', { r: 3 }); D.rect(146, 15, 114, 13, '#f2f5f4', { r: 3 });
    const on = st._dark ? 0 : flick(t, st.flicker);
    const tube = red ? mix('#5a1010', '#ff6b6b', on) : mix('#3a4448', '#ffffff', on);
    D.rect(14, 20, 106, 4, tube, { lw: 0.6, r: 1.5 }); D.rect(150, 20, 106, 4, tube, { lw: 0.6, r: 1.5 });
    D.rect(124, 30, 22, 10, '#98a4aa', { r: 1.5 }); for (let x = 128; x < 144; x += 4) D.ink([[x, 32], [x, 38]], 0.7, '#5d6a70');
    // grab rail + straps
    D.rect(-4, 48, W + 8, 3, '#e8d790', { r: 1.5 });
    for (const x of [30, 60, 210, 240]) { D.ink([[x, 51], [x, 58]], 0.9); D.ell(x, 62, 3.5, 4, null, { lw: 1.4 }); }
    // upper wall + ads
    D.box(0, 51, W, 46, '#c4ced2');
    D.rect(10, 58, 82, 30, '#f7f4ea', { r: 2 }); D.box(11, 59, 80, 6, '#3a9a68'); D.text('CENTRAL LINE', 51, 62.5, '#ffffff', 4.6);
    D.ink([[16, 77], [86, 77]], 1.6, '#3a9a68'); for (let i = 0; i < 6; i++) D.ell(18 + i * 13.5, 77, 2.2, 2.2, '#ffffff', { lw: 0.7 });
    D.hand('??', 72, 84, '#b02a2a', 6);
    D.rect(178, 58, 82, 30, '#23304a', { r: 2 }); D.hand('NIGHT SERVICE', 219, 66, '#ffd36b', 7); D.hand('we are always on time', 219, 78, '#e8eefc', 5.5);
    // walls
    D.box(0, 97, W, 112, '#bcc8cc');
    for (const [x, w] of [[8, 86], [176, 86]]) {
      D.rect(x - 3, 98, w + 6, 110, '#8f9ca2', { r: 4 });
      // window glass
      const glass = st.moving ? '#141a2a' : st.ghost ? '#0e1410' : '#18202c';
      D.rect(x, 101, w, 104, glass, { r: 4, lw: 1.2 });
      if (st.moving) {
        for (let i = 0; i < 6; i++) { const yy = 112 + i * 16; const off = ((t * 420 * (0.8 + i * 0.07) + i * 37) % (w + 40)) - 20; D.ctx.fillStyle = 'rgba(70,90,120,0.6)'; D.ctx.fillRect(x + off, yy, 10 + i * 2, 1); }
        const lamp = (t * 1.4) % 1; const lx = W + 40 - lamp * (W + 120);
        if (lx > x - 20 && lx < x + w + 20) { D.ctx.save(); D.path(rr(x, 101, w, 104, 4), true, false, 0); D.ctx.clip(); D.glow(lx, 150, 26, red ? '#ff5050' : '#ffd99a', 0.9, 'lighter'); D.ctx.restore(); }
      } else {
        // reflection: faint ghost of the opposite seats
        D.light([[x + 6, 104], [x + 14, 104], [x + 4, 200], [x - 2, 200]], '#ffffff', 0.08, { smooth: false });
        D.light([[x + w - 26, 104], [x + w - 20, 104], [x + w - 32, 200], [x + w - 38, 200]], '#ffffff', 0.06, { smooth: false });
      }
    }
    // seats
    for (const [x, w] of [[4, 94], [172, 94]]) {
      D.rect(x, 207, w, 56, red ? '#7a2c34' : '#2d6f8c', { r: 4 });
      for (let k = 1; k < 3; k++) D.ink([[x + (w / 3) * k, 210], [x + (w / 3) * k, 260]], 0.8, '#1d4a5e');
      D.light([[x + 3, 210], [x + w - 3, 210], [x + w - 3, 216], [x + 3, 216]], '#ffffff', 0.12, { smooth: false });
      D.rect(x - 2, 262, w + 4, 14, red ? '#8e3640' : '#3985a6', { r: 3 });
      D.rect(x - 2, 276, w + 4, 24, '#566164', { r: 2 });
    }
    // floor
    D.vgrad(0, 300, W, 180, '#6b7378', '#30363c');
    for (let i = 0; i < 6; i++) { const y = 312 + i * i * 4.6; D.ink([[0, y], [W, y]], 0.6, 'rgba(30,30,40,0.35)', false, 0.2); }
    // door frame + doors
    D.rect(96, 94, 78, 240, '#97a3a8', { r: 3 });
    const ds = st._doors, leaf = 35 * (1 - ds);
    D.box(98, 96, 74, 236, st.ghost ? '#070a08' : '#2b3140');
    if (ds > 0) {
      if (st.ghost) {
        D.vgrad(98, 240, 74, 92, '#0d120e', '#223024');
        D.rect(116, 150, 38, 10, '#1d2420', { r: 1, lw: 0.8 });
        for (let i = 0; i < 9; i++) D.ell(104 + (i * 23) % 64, 270 + (i * 17) % 50, 3, 1, 'rgba(120,160,130,0.25)', { line: false });
      } else if (st.center) {
        // the Center: warm, golden, like late afternoon at midnight
        D.vgrad(98, 96, 74, 150, '#ffe7b4', '#f2b277');
        D.rect(104, 104, 62, 30, '#f8efd8', { r: 1, lw: 0.5 }); D.rect(110, 112, 22, 22, '#e4caa0', { r: 1, lw: 0.4 }); D.rect(138, 112, 22, 22, '#e4caa0', { r: 1, lw: 0.4 });
        D.rect(114, 140, 42, 11, '#2e5a48', { r: 1.5, lw: 0.6 }); D.text('CENTER', 135, 145.8, '#fff6dc', 5.4);
        D.vgrad(98, 246, 74, 86, '#e6a46a', '#b0704c');
        for (let i = 0; i < 4; i++) D.ink([[98, 262 + i * i * 6], [172, 262 + i * i * 6]], 0.4, 'rgba(120,60,30,0.3)', false, 0.1);
        D.box(98, 290, 74, 2, '#fff0b0');
        for (let i = 0; i < 7; i++) D.ell(104 + (i * 23) % 64, 300 + (i * 17) % 28, 3, 1, 'rgba(255,230,180,0.3)', { line: false });
        const m = st.mother, g = st.girl, gt = st._girlT;
        if (m && m !== 'gone') motherBody(150, 240, t, g === 'hug' ? 'hug' : m, 0.74);
        const small = (x, y, sc, pose, fr) => { const c = D.ctx; c.save(); c.translate(x, y); c.scale(sc, sc); girlBody(0, 0, pose, t, fr); c.restore(); };
        if (g === 'hug') small(146, 254, 0.62, 'stand', 0);
        if (g === 'wave') small(140, 254, 0.62, 'stand', 0);
        if (g === 'exit' && gt > 2.6) { const k = ease.io(clamp((gt - 2.6) / 1.6)); small(lerp(135, 144, k), lerp(262, 254, k), lerp(1, 0.62, k), 'stand', k < 1 ? Math.floor(gt * 6) : 0); }
      } else { D.vgrad(98, 240, 74, 92, '#5c6474', '#3a4150'); D.box(98, 300, 74, 3, '#e6c83c'); }
    }
    if (leaf > 0.5) {
      D.rect(98, 96, leaf, 236, '#cdd6d9', { r: 1 }); D.rect(172 - leaf, 96, leaf, 236, '#cdd6d9', { r: 1 });
      if (leaf > 28) {
        const wc = st.center ? mix('#18202c', '#f2b277', centerK(st)) : st.ghost ? '#0e1410' : '#18202c';
        D.rect(98 + leaf - 30, 112, 24, 74, wc, { r: 3 }); D.rect(172 - leaf + 6, 112, 24, 74, wc, { r: 3 });
      }
    }
    D.box(98, 330, 74, 4, '#e6c83c');
    for (const x of [95, 176]) D.rect(x - 1.5, 46, 3, 440, '#e6cf6a', { r: 1.5, lw: 0.8 });
    // the passenger stop-request button
    D.rect(167, 140, 14, 22, '#d8dde0', { r: 2 }); D.ell(174, 148, 4.4, 4.4, '#d22a2a', { n: 20 }); D.light(ellP(173, 146.6, 1.8, 1.2, 12), '#ffffff', 0.6);
    D.text('STOP', 174, 157.5, '#2a2a33', 2.8);
    if (st.stop) {
      const on = st._stopT < 0.6 ? (Math.floor(st._stopT * 10) % 2) : 1;
      D.ell(174, 148, 4.4, 4.4, on ? '#ff5a5a' : '#d22a2a', { n: 20, line: false }); D.light(ellP(173, 146.6, 2.2, 1.5, 12), '#ffffff', 0.8 * on);
      D.rect(106, 84, 58, 9, '#140a0c', { r: 1.5, lw: 0.6 }); if (on) D.text('STOP REQUESTED', 135, 88.8, '#ff4a4a', 3.6);
    }
    // characters
    const g = st.girl;
    if (g && g !== 'none' && g !== 'gone') {
      const gt = st._girlT;
      if (g === 'door') { girlBody(135, 262, 'stand', t, 0); D.shadow(rr(120, 258, 30, 80, 4), '#000000', 0.85); }
      else if (g === 'enter') { const y = 262 + ease.out(clamp(gt / 2.5)) * 6; girlBody(135, y, 'stand', t, gt < 2.5 ? Math.floor(gt * 4) : 0); }
      else if (g === 'exit') {
        // she slides off the seat and runs to the doors; past 2.6 s she is drawn on the platform
        const k = ease.io(clamp(gt / 2.6));
        if (gt <= 2.6) girlBody(lerp(218, 135, k), lerp(222, 262, k), k < 0.15 ? 'sit' : 'stand', t, Math.floor(gt * 7));
        // and now the water falls all the way down
        for (let i = 0; i < 5; i++) { const ph = (t * 1.3 + i * 0.21) % 1, x0 = lerp(218, 135, clamp((gt - ph * 0.5) / 2.6)) - 4 + i * 2;
          if (gt < 2.8) { D.ctx.save(); D.ctx.globalAlpha = 0.9; D.ell(x0, 268 + ph * 62, 0.9, 1.6, K.water, { line: false }); D.ctx.restore(); } }
        for (let i = 0; i < 8; i++) { const x = lerp(210, 140, i / 7); D.ell(x, 332 + (i % 2) * 2, 2.6, 0.8, 'rgba(169,220,255,0.55)', { line: false }); }
      }
      else if (g === 'give') { girlBody(135, 262, 'stand', t, 0); }
      else if (g === 'walk') { const k = ease.io(clamp(gt / 3.4)); if (k < 1) girlBody(lerp(135, 205, k), lerp(268, 238, k), 'stand', t, Math.floor(gt * 5)); else girlBody(218, 222, 'sit', t); }
      else if (g === 'sit' || g === 'shadow') {
        // in the dark she is only a silhouette sitting across from you
        if (g === 'shadow' || st._dark) { D.ctx.save(); D.ctx.filter = 'brightness(0.06)'; girlBody(218, 222, 'sit', t); D.ctx.restore(); }
        else girlBody(218, 222, 'sit', t);
      }
      // water drips off her... and fades out in mid-air, never reaching the floor
      if ((g === 'sit' && !st._dark) || (g === 'walk' && gt > 3.4)) for (let i = 0; i < 4; i++) {
        const ph = (t * 0.8 + i * 0.27) % 1, x = 212 + i * 4;
        D.ctx.save(); D.ctx.globalAlpha = clamp(1 - ph * 1.25); D.ell(x, 268 + ph * 16, 0.9, 1.5, K.water, { line: false }); D.ctx.restore();
      }
    }
    if (st.puddle) for (let i = 0; i < 8; i++) { const x = lerp(210, 140, i / 7); D.ell(x, 332 + (i % 2) * 2, 2.6, 0.8, 'rgba(169,220,255,0.5)', { line: false }); }
    if (st.you === 'sit') youSitBody(52, 212, t);
    if (st.pov) { D.bg = false; this.pov(st, t); D.bg = true; }
  },
  pov(st, t) {
    const y = 392 + Math.sin(t * 1.7) * 1.5;
    D.shape([[58, 486], [90, y + 20], [114, y + 26], [106, 486]], K.hood);
    D.shape([[212, 486], [180, y + 20], [156, y + 26], [164, 486]], K.hood);
    D.rect(104, y - 4, 62, 94, '#1c1f2a', { r: 6, lw: 1.4 });
    const scr = st.phone || 'off';
    if (scr !== 'off') {
      D.rect(107, y, 56, 86, scr === 'nosignal' ? '#2c3a58' : '#355d9c', { r: 4, line: false });
      D.text('11:50', 135, y + 14, '#ffffff', 9);
      if (scr === 'nosignal') { D.text('NO SIGNAL', 135, y + 34, '#ff8a8a', 6); D.ink([[150, y + 46], [156, y + 52]], 1.2, '#ff8a8a'); D.ink([[156, y + 46], [150, y + 52]], 1.2, '#ff8a8a'); }
    } else D.rect(107, y, 56, 86, '#0c0e14', { r: 4, line: false });
    D.shape([[86, y + 26], [100, y + 20], [110, y + 40], [108, y + 62], [94, y + 66]], K.skin, { lw: 1.1 });
    D.shape([[184, y + 26], [170, y + 20], [160, y + 40], [162, y + 62], [176, y + 66]], K.skin, { lw: 1.1 });
    D.ink([[104, y + 34], [110, y + 33]], 0.8, K.skinS); D.ink([[166, y + 33], [160, y + 34]], 0.8, K.skinS);
  },
  light(st, t) {
    const on = st._dark ? 0 : flick(t, st.flicker), red = st.red;
    if (red) { D.dark('#ff1e2e', 0.95); D.dark('#3a0610', 0.55); D.glow(135, 24, 240, '#ff2a3a', 0.3 + 0.12 * Math.sin(t * 6)); }
    else { D.dark(st.flicker ? '#4a5880' : '#6c7aa6', st.flicker ? 0.7 * (1.3 - on * 0.5) : 0.6); }
    if (on > 0.5 && !st._dark) { D.glow(67, 26, 150, red ? '#ff5a5a' : '#e8f6ff', 0.32 * on); D.glow(203, 26, 150, red ? '#ff5a5a' : '#e8f6ff', 0.32 * on); }
    // floor darker toward camera
    const c = D.ctx; c.save(); c.globalCompositeOperation = 'multiply'; const g = c.createLinearGradient(0, 300, 0, H); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(40,40,70,0.6)'); c.fillStyle = g; c.fillRect(0, 300, W, 180); c.restore();
    if (st.moving) { const lamp = (t * 1.4) % 1; D.glow(W + 40 - lamp * (W + 120), 200, 120, red ? '#ff4040' : '#ffcf86', 0.28); }
    if (st._dark) { D.dark('#04050a', 0.9); D.dark('#0a0c16', 0.5, 'source-over'); }
    if (st._doors > 0 && st.ghost) {
      D.glow(135, 220, 90, '#6fa088', 0.35 * st._doors);
      const fl = noise1(t * 7, 9) > -0.1 ? (noise1(t * 40, 2) > -0.3 ? 1 : 0.3) : 0.05; // a dying lamp at the far end
      VFX.lamp(150, 236, 3, '#d8f0c8', 0.9 * fl * st._doors, { streakLen: 14, floorY: 300, reflH: 30 });
      VFX.fog(t, 250, 330, '#7fb89a', 0.18 * st._doors, 2);
    }
    if (st.center) {
      const k = Math.max(st._doors, centerK(st) * 0.6);
      if (k > 0.01) {
        D.glow(135, 200, 130, '#ffcf8a', 0.55 * k); D.glow(135, 330, 110, '#ffb070', 0.35 * k);
        VFX.lamp(135, 100, 6, '#fff0c8', 0.9 * st._doors, { floorY: 290, reflH: 40, streakLen: 18 });
        VFX.shaft(135, 120, 100, 170, 470, '#ffd99a', 0.16 * st._doors, t, 7);
        VFX.fog(t, 250, 340, '#ffd0a0', 0.16 * st._doors, 2);
        VFX.dust(t, 18, 98, 100, 172, 330, '#fff2d0', 0.6 * st._doors, 9);
      }
    }
    if (st.stop) { const on = st._stopT < 0.6 ? (Math.floor(st._stopT * 10) % 2) : 1; D.glow(174, 148, 26, '#ff3a3a', 0.6 * on); D.glow(135, 88, 34, '#ff3a3a', 0.35 * on); }
    if (st.pov && st.phone && st.phone !== 'off') D.glow(135, 432, 110, '#7fb8ff', 0.45);
    if (st.girl === 'sit') D.glow(218, 250, 40, '#9fc8ff', 0.25);
    // depth: glowing tubes with floor reflections, light shafts, dust in the air, low fog when it turns strange
    const tc = red ? '#ff5a5a' : '#dff4ff';
    if (on > 0.3 && !st._dark) {
      for (const x of [34, 67, 100, 170, 203, 236]) VFX.lamp(x, 22, 6, tc, 0.8 * on, { floorY: 304, reflH: 110, streakLen: 26 });
      VFX.shaft(67, 26, 14, 124, 300, tc, 0.1 * on, t, 1); VFX.shaft(203, 26, 146, 256, 300, tc, 0.1 * on, t, 2);
    }
    VFX.dust(t, 46, 0, 30, W, 330, red ? '#ffb4a4' : '#eef8ff', 0.55 * Math.max(0.3, on));
    if (red || st.ghost || st.flicker) VFX.fog(t, 272, 430, red ? '#ff5a5a' : st.ghost ? '#7fb89a' : '#9fb0d0', red ? 0.22 : 0.16, 5);
    if (st._doors > 0 && st.ghost) VFX.fog(t * 0.6, 220, 330, '#8fd0a8', 0.2 * st._doors, 3);
  },
};

// ───────── TUNNEL ─────────
const TUNNEL = {
  draw(st, t) {
    D.box(0, 0, W, H, '#1a0c10');
    for (let i = 0; i < 9; i++) { const k = Math.pow(0.72, i); D.ell(135, 230, 190 * k, 260 * k, i % 2 ? '#3a1820' : '#2a121a', { lw: 0.8, n: 20 }); }
    D.ell(135, 230, 18, 24, '#05030a', { line: false });
    D.shape([[60, H], [130, 246], [133, 246], [80, H]], '#7d6064', { lw: 0.8, smooth: false }); D.shape([[210, H], [140, 246], [137, 246], [190, H]], '#7d6064', { lw: 0.8, smooth: false });
    const k = clamp(st._beatT / 1.6), s = 0.15 + ease.in(k) * 1.6;
    const w = 150 * s, h = 190 * s, x0 = 135 - w / 2, y0 = 236 - h * 0.55;
    D.rect(x0, y0, w, h, '#6a6e78', { r: 10 * s, lw: 1.2 });
    D.rect(x0 + w * 0.32, y0 + h * 0.1, w * 0.36, h * 0.5, '#20232c', { r: 4 * s });
    D.rect(x0 + w * 0.36, y0 + h * 0.14, w * 0.28, h * 0.22, '#0b0c12', { r: 3 * s, line: false });
    D.ell(x0 + w * 0.18, y0 + h * 0.72, w * 0.06, w * 0.06, '#fff6e2'); D.ell(x0 + w * 0.82, y0 + h * 0.72, w * 0.06, w * 0.06, '#fff6e2');
    this._k = { x0, y0, w, h, s, k };
  },
  light(st, t) {
    const { x0, y0, w, h, s, k } = this._k;
    D.dark('#a0202c', 0.5);
    D.glow(x0 + w * 0.18, y0 + h * 0.72, 40 * s + 20, '#fff2d0', 0.9, 'lighter'); D.glow(x0 + w * 0.82, y0 + h * 0.72, 40 * s + 20, '#fff2d0', 0.9, 'lighter');
    D.glow(135, 300, 160 + 200 * s, '#ff2a3a', 0.35 + k * 0.3);
    for (let i = 0; i < 18; i++) { const ph = (t * 3 + i * 0.13) % 1; const sx = 135 + (i % 2 ? 1 : -1) * (w * 0.5 + ph * 60 * s); const sy = y0 + h + ph * 20 - ph * ph * 40; D.glow(sx, sy, 3, ph < 0.5 ? '#fff2a8' : '#ff7a3a', 1, 'lighter'); }
  },
};

// ───────── BEDROOM ─────────
const ROOM = {
  draw(st, t) {
    D.vgrad(0, 0, W, 330, '#3a3f66', '#262a48');
    D.rect(158, 36, 96, 120, '#4a5078', { r: 3 }); D.rect(162, 40, 88, 112, '#121a38', { r: 2 });
    for (const [x, y, w] of [[164, 110, 14], [180, 100, 12], [194, 118, 10], [208, 104, 16], [226, 96, 12], [240, 112, 10]]) { D.box(x, y, w, 152 - y, '#1b2448'); for (let yy = y + 4; yy < 148; yy += 6) for (let xx = x + 2; xx < x + w - 2; xx += 4) if (rnd01(xx * 7 + yy) > 0.55) D.box(xx, yy, 1.6, 1.6, rnd01(xx + yy * 3) > 0.5 ? '#ffd27a' : '#8ab4ff'); }
    D.ell(232, 62, 8, 8, '#f6f1d6', { lw: 0.8 }); D.ell(236, 59, 7, 7, '#121a38', { line: false });
    D.ink([[206, 40], [206, 152]], 1.6, '#4a5078'); D.ink([[162, 96], [250, 96]], 1.6, '#4a5078');
    D.shape([[148, 30], [168, 30], [164, 172], [146, 178]], '#6a3f60');
    // calendar
    D.rect(30, 62, 52, 58, '#f2ede2', { r: 2 }); D.box(31, 63, 50, 10, '#c43c44'); D.text('RENT', 56, 68, '#ffffff', 6);
    for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) D.box(34 + i * 8, 76 + j * 8, 6, 6, '#ddd5c6');
    D.ell(57, 92, 7, 6, null, { lw: 1.6, ink: '#d42a2a' }); D.hand('4', 57, 92, '#d42a2a', 8);
    D.rect(96, 50, 40, 54, '#4a3366', { r: 2 }); D.hand('GET', 116, 64, '#ffcf6b', 9); D.hand('RICH', 116, 76, '#ffcf6b', 9); D.hand('SOON', 116, 88, '#ffcf6b', 9);
    // desk + laptop
    D.rect(-4, 232, 154, 9, '#7a5440', { r: 1 }); D.box(0, 241, 150, 50, '#4a3226');
    D.shape([[36, 232], [124, 232], [130, 238], [30, 238]], '#9aa0b0', { lw: 0.8, smooth: false });
    D.rect(40, 176, 80, 56, '#2e3240', { r: 3 }); D.rect(43, 179, 74, 50, '#dfe7f6', { r: 1, line: false });
    D.box(43, 179, 74, 6, '#5578b8');
    for (let i = 0; i < 5; i++) { D.box(46, 188 + i * 8, 5, 5, '#e04848'); D.text('REJECTED', 74, 190.5 + i * 8, '#3b3f4a', 4.6, { weight: 700 }); }
    D.rect(124, 214, 12, 18, '#f2ebdc', { r: 1 }); D.box(124, 214, 12, 4, '#d84a3c'); D.rect(134, 222, 10, 10, '#f2ebdc', { r: 1 }); D.box(134, 222, 10, 3, '#d84a3c');
    D.ink([[128, 214], [132, 202]], 0.9, '#c7b48a'); D.ink([[130, 214], [134, 203]], 0.9, '#c7b48a');
    // bed + blanket
    D.shape([[-6, 330], [W + 6, 318], [W + 6, H + 6], [-6, H + 6]], '#4a5a8c');
    for (let i = 0; i < 6; i++) D.ink([[0, 350 + i * 22], [W / 2, 344 + i * 22 + (i % 2) * 5], [W, 340 + i * 22]], 0.8, 'rgba(30,40,80,0.5)');
    D.shape([[-6, 300], [72, 294], [82, 332], [-6, 338]], '#d4d6e2');
    // POV hands + phone
    const y = 300 + Math.sin(t * 1.3) * 1.5;
    D.shape([[38, 486], [84, y + 62], [108, y + 72], [96, 486]], K.hood);
    D.shape([[232, 486], [186, y + 62], [162, y + 72], [174, 486]], K.hood);
    D.rect(100, y, 70, 120, '#16181f', { r: 7, lw: 1.4 });
    const scr = st.phone || 'feed';
    D.rect(104, y + 5, 62, 110, '#141c30', { r: 4, line: false });
    D.text('1:37', 135, y + 12, '#ffffff', 7);
    if (scr === 'feed') for (let i = 0; i < 6; i++) { D.rect(108, y + 20 + i * 15, 54, 12, '#24304e', { r: 2, line: false }); D.box(110, y + 22 + i * 15, 8, 8, ['#e07a5f', '#81b29a', '#f2cc8f', '#3d85c6', '#c06c84', '#6c5b7b'][i]); }
    if (scr === 'bank') { D.rect(108, y + 20, 54, 44, '#1d3d2f', { r: 3, line: false }); D.text('BALANCE', 135, y + 28, '#9fe0b8', 5.5); D.text('$12.40', 135, y + 44, '#ffffff', 9); D.rect(108, y + 68, 54, 9, '#3a1d1d', { r: 2, line: false }); D.text('RENT DUE', 135, y + 72.5, '#ff8c8c', 5); }
    if (scr === 'ad') { D.rect(108, y + 20, 54, 74, '#3a0d12', { r: 3, line: false }); D.box(108, y + 20, 54, 11, '#d4202c'); D.text('URGENT', 135, y + 25.5, '#ffffff', 6); D.text('$3,000', 135, y + 44, '#ffd23c', 8); D.text('2 HOURS', 135, y + 56, '#ffffff', 6); D.text('CALL NOW', 135, y + 80, '#ff8c8c', 5.5); }
    D.shape([[84, y + 50], [100, y + 42], [106, y + 70], [104, y + 96], [88, y + 98]], K.skin, { lw: 1.1 });
    D.shape([[186, y + 50], [170, y + 42], [164, y + 70], [166, y + 96], [182, y + 98]], K.skin, { lw: 1.1 });
  },
  light(st, t) {
    D.dark('#4a4f90', 0.45);
    D.glow(135, 360, 150, st.phone === 'ad' ? '#ff6b6b' : '#8fc0ff', 0.55);
    D.glow(80, 205, 110, '#b9d2ff', 0.45);
    D.cone(205, 60, 120, 260, 330, '#7d96e8', 0.18);
    D.glow(232, 62, 30, '#fff6d6', 0.5);
    VFX.shaft(205, 60, 118, 262, 334, '#9db0ff', 0.13, t, 3);
    VFX.dust(t, 34, 120, 70, 262, 330, '#d4dcff', 0.65, 2);
    VFX.lamp(232, 62, 5, '#fff6d6', 0.55, { streakLen: 30 });
    VFX.lamp(80, 205, 9, '#b9d2ff', 0.35, { streak: false });
    VFX.steam(129, 210, t, 0.55, 30); VFX.steam(139, 220, t + 1.3, 0.45, 26);
  },
};

// ───────── PHONE CLOSE-UP ─────────
const PHONE = {
  draw(st, t) {
    D.vgrad(0, 0, W, H, '#1e2236', '#0c0d16');
    D.shape([[-10, 486], [10, 420], [36, 400], [40, 486]], K.hood); D.shape([[280, 486], [260, 420], [234, 400], [230, 486]], K.hood);
    D.rect(22, 22, 226, 440, '#13141a', { r: 18, lw: 1.8 });
    const m = st.phone, bt = st._beatT, x = 34, y = 50, w = 202, h = 400;
    const bg = { ad: '#1c0c12', instructions: '#101a30', clock: '#0e1324', calls: '#121a2c', cash: '#10201a' }[m] || '#101626';
    D.rect(x, y - 16, w, h + 22, bg, { r: 12, line: false });
    D.rect(110, 30, 50, 8, '#0a0a0e', { r: 4, line: false });
    D.text('11:50', x + 22, y - 4, '#ffffff', 7);
    const reveal = (i) => bt > 0.3 + i * 0.35;
    const T = (s, ty, col, i, size = 10, o = {}) => { if (!reveal(i)) return; const k = ease.out(clamp((bt - 0.3 - i * 0.35) / 0.25)); D.ctx.save(); D.ctx.globalAlpha = k; D.text(s, o.x ?? 135, ty + (1 - k) * 4, col, size, o); D.ctx.restore(); };
    if (m === 'ad') {
      D.rect(x + 6, y + 14, w - 12, 46, '#d22432', { r: 6 }); T('URGENT', y + 30, '#ffffff', 0, 17); T('RECRUITMENT', y + 49, '#ffe0e0', 0, 9);
      T('SUBWAY QUALITY INSPECTOR', y + 80, '#ffd8a8', 1, 10);
      T('• 2 hours per shift', y + 108, '#eeeef6', 2, 10, { align: 'left', x: x + 20, weight: 700 });
      T('• No experience needed', y + 126, '#eeeef6', 4, 10, { align: 'left', x: x + 20, weight: 700 });
      T('• No qualifications', y + 144, '#eeeef6', 5, 10, { align: 'left', x: x + 20, weight: 700 });
      D.rect(x + 10, y + 162, w - 20, 54, '#3e2d08', { r: 6, line: reveal(3) }); T('$3,000', y + 184, '#ffd23c', 3, 24); T('PER SHIFT', y + 204, '#ffd23c', 3, 9);
      T('LOCATION: CONFIDENTIAL', y + 280, '#ff7a7a', 7, 10);
      D.rect(x + 30, y + 312, w - 60, 38, '#d22432', { r: 19, line: reveal(8) }); T('CALL NOW', y + 331, '#ffffff', 8, 14);
      T('+212 6?? ??? ???', y + 372, '#a8a8b8', 9, 9, { weight: 700 });
    } else if (m === 'instructions') {
      D.rect(x, y + 10, w, 34, '#1e2c4c', { r: 0, line: false }); T('Unknown number', y + 27, '#9fc3ff', 0, 11, { weight: 700 });
      D.rect(x + 10, y + 60, w - 46, 210, '#263a60', { r: 12 });
      T('Board at', y + 80, '#ffffff', 1, 11, { align: 'left', x: x + 22, weight: 700 }); T('11:50 PM.', y + 98, '#ffd23c', 1, 16, { align: 'left', x: x + 22 });
      T('Stay until the final', y + 124, '#ffffff', 2, 10, { align: 'left', x: x + 22, weight: 700 }); T('announcement.', y + 138, '#ffffff', 2, 10, { align: 'left', x: x + 22, weight: 700 });
      T('Rate cleanliness, lights,', y + 162, '#ffffff', 3, 10, { align: 'left', x: x + 22, weight: 700 }); T('seats and comfort.', y + 176, '#ffffff', 3, 10, { align: 'left', x: x + 22, weight: 700 });
      T('DO NOT LEAVE', y + 210, '#ffd23c', 4, 12, { align: 'left', x: x + 22 }); T('BEFORE IT IS COMPLETE.', y + 226, '#ffd23c', 4, 9, { align: 'left', x: x + 22 });
      T(':)', y + 254, '#9fc3ff', 5, 14, { align: 'left', x: x + 22 });
    } else if (m === 'clock') {
      T('TUESDAY', y + 100, '#9fc3ff', 0, 12);
      D.text('11:50', 135, y + 150, '#ffffff', 52);
      D.text('PM', 135, y + 192, '#9fc3ff', 16);
      if (Math.sin(t * 6) > 0) D.box(x + 60, y + 230, w - 120, 2, '#ff5a5a');
    } else if (m === 'calls') {
      for (let i = 0; i < 7; i++) if (reveal(i * 0.5)) {
        D.rect(x + 8, y + 18 + i * 48, w - 16, 42, '#1d2740', { r: 8, line: false });
        D.ell(x + 28, y + 39 + i * 48, 12, 12, '#e0e3ec', { lw: 0.8 }); D.text('E', x + 28, y + 40 + i * 48, '#2a2433', 11);
        D.text('Elias', x + 48, y + 32 + i * 48, '#ffffff', 11, { align: 'left' }); D.text('Missed call', x + 48, y + 47 + i * 48, '#ff6b6b', 9, { align: 'left', weight: 700 }); D.text('11:50', x + w - 18, y + 32 + i * 48, '#8a93a8', 8, { align: 'right', weight: 700 });
      }
    } else if (m === 'cash') {
      D.rect(x, y - 16, w, h + 22, '#2a2018', { r: 12, line: false });
      D.shape([[46, 300], [224, 300], [224, 410], [46, 410]], '#e5d4ac');
      const n = Math.min(12, Math.floor(bt * 10));
      for (let i = 0; i < n; i++) {
        const ang = (i - 5.5) * 0.12, cx = 135 + Math.sin(ang) * 90, cy = 300 - Math.cos(ang) * 60;
        D.ctx.save(); D.ctx.translate(cx, cy); D.ctx.rotate(ang);
        D.rect(-22, -44, 44, 88, '#7cc68a', { r: 3 }); D.ell(0, 0, 9, 13, '#5aa86a', { lw: 0.8 }); D.text('500', 0, -32, '#24502e', 9);
        D.ctx.restore();
      }
      D.shape([[46, 300], [135, 362], [224, 300], [224, 410], [46, 410]], '#d9c49a');
    }
  },
  light(st, t) {
    D.glow(135, 250, 220, st.phone === 'ad' ? '#ff7a7a' : st.phone === 'cash' ? '#ffe28a' : '#9fc3ff', 0.22);
    if (st.phone === 'cash') for (let i = 0; i < 14; i++) { const ph = (t * 0.7 + i * 0.13) % 1; D.glow(60 + (i * 41) % 150, 120 + ph * 160, 4, '#fff6b0', 0.9, 'lighter'); }
    VFX.bokeh(t, 7, st.phone === 'ad' ? '#ff8a8a' : st.phone === 'cash' ? '#ffe28a' : '#9fc3ff', 0.1, 5);
  },
};

// ───────── OFFICE ─────────
const OFFICE = {
  draw(st, t) {
    D.vgrad(0, 0, W, 300, '#3a3248', '#2a2436');
    D.rect(36, 36, 198, 200, '#4a4058', { r: 3 }); D.rect(40, 40, 190, 192, '#141a3a', { r: 2 });
    for (let i = 0; i < 26; i++) { const x = 40 + i * 7.5, hgt = 40 + rnd01(i * 13) * 110; D.box(x, 232 - hgt, 7.6, hgt, i % 3 ? '#1a2148' : '#202a58'); for (let yy = 236 - hgt; yy < 228; yy += 6) if (rnd01(i * 97 + yy) > 0.6) D.box(x + 2 + (yy % 3), yy, 1.6, 1.6, rnd01(yy + i) > 0.5 ? '#ffd27a' : '#7fa6ff'); }
    D.ell(196, 72, 11, 11, '#f6f2df', { lw: 0.8 });
    D.ink([[135, 40], [135, 232]], 2, '#4a4058'); D.ink([[40, 136], [230, 136]], 2, '#4a4058');
    D.rect(240, 148, 22, 7, '#5a4030', { r: 1 }); D.shape([[236, 128], [252, 102], [264, 130], [250, 148]], '#5a8a52'); D.shape([[246, 148], [244, 118], [256, 116]], '#4a7a46');
    D.rect(6, 118, 26, 114, '#4a3628', { r: 2 }); for (let yy = 130; yy < 230; yy += 22) { D.box(8, yy, 22, 2, '#2a1f19'); D.box(10, yy - 10, 4, 10, '#a83838'); D.box(15, yy - 12, 3, 12, '#3870a8'); D.box(19, yy - 9, 4, 9, '#d8b060'); }
    // Elias (behind the desk)
    if (st.elias === 'sit') { VIS = (st._vis && st._vis.elias) || 'M'; } if (st.elias === 'sit') eliasDeskBody(135, 150, t, st._talk.elias || 0, (t % 4.3) < 0.13 ? 1 : 0, st);
    // desk
    D.rect(18, 296, 234, 15, '#7a5236', { r: 2 }); D.shape([[24, 311], [246, 311], [246, 372], [24, 372]], '#523624');
    D.light([[20, 297], [250, 297], [250, 300], [20, 300]], '#ffffff', 0.18, { smooth: false });
    D.vgrad(0, 372, W, 108, '#221c28', '#120f16');
    D.ink([[52, 264], [52, 296]], 2.2); D.ell(54, 296, 10, 2, '#2a2a2a', { lw: 0.8 }); D.shape([[40, 264], [68, 264], [60, 248], [48, 248]], '#2a7a5e');
    D.rect(196, 282, 14, 14, '#f2eee8', { r: 2 }); D.ell(212, 289, 3, 4, null, { lw: 1.2 }); D.ell(203, 283, 6, 1.5, '#5a321e', { lw: 0.5 });
    D.rect(150, 288, 36, 8, '#d4b050', { r: 1 }); D.text('ELIAS', 168, 292.3, '#2a1f10', 5);
    if (st.contract) { const k = st.contract === 1 ? ease.out(clamp(st._contractT / 0.8)) : 1; const y = lerp(296, 318, k); D.rect(112, y - 2, 36, 11, '#f6f3ea', { r: 0.5, lw: 0.8 }); for (let i = 0; i < 3; i++) D.ink([[116, y + 1 + i * 2.6], [142, y + 1 + i * 2.6]], 0.5, '#b9b4a6'); if (st.contract === 2) { D.ink([[128, y + 7], [134, y + 5], [140, y + 7]], 0.8, '#2a3fa0'); D.ell(117, y + 6, 2.5, 2, '#c8323a', { line: false }); } }
    if (st.envelope) { const k = ease.out(clamp(st._envelopeT / 0.8)); const y = lerp(298, 322, k); D.rect(114, y - 3, 42, 16, '#e5d4ac', { r: 1 }); D.ink([[114, y - 3], [135, y + 6], [156, y - 3]], 0.8); D.ell(135, y + 5, 3, 2.5, '#b8323a', { lw: 0.5 }); }
    // you, over the shoulder
    D.shape([[-20, 486], [-10, 420], [40, 396], [92, 418], [112, 486]], K.hood);
    D.ell(50, 402, 27, 32, K.hair, { lw: 1.2 });
    D.shape([[24, 392], [30, 370], [50, 362], [72, 370], [78, 392]], K.hair);
    D.ell(22, 410, 3, 6, K.skinS, { lw: 0.6 });
  },
  light(st, t) {
    D.dark('#5a5280', 0.35);
    D.cone(54, 262, 20, 100, 340, '#ffc879', 0.35);
    D.glow(54, 300, 90, '#ffb85c', 0.4);
    D.glow(135, 150, 160, '#6a86d8', 0.22);
    D.glow(196, 72, 40, '#fff6d6', 0.4);
    D.glow(203, 285, 30, '#ffd9a0', 0.2);
    VFX.lamp(54, 262, 6, '#ffc879', 0.8, { streakLen: 36 });
    VFX.shaft(54, 262, 14, 104, 345, '#ffc879', 0.16, t, 4);
    VFX.dust(t, 22, 14, 262, 104, 340, '#ffe2b0', 0.8, 3);
    VFX.lamp(196, 72, 6, '#fff6d6', 0.45, { streakLen: 30 });
    VFX.steam(203, 280, t, 0.75, 36);
    VFX.dust(t, 20, 40, 40, 230, 230, '#bcd0ff', 0.35, 4);
  },
};

// ───────── STATION ─────────
const STATION = {
  draw(st, t) {
    D.box(0, 0, W, 64, '#323b42'); for (let x = 0; x < W; x += 18) D.box(x, 0, 2, 64, '#2a3238');
    D.rect(30, 20, 80, 8, '#e8f2f4', { r: 2 }); D.rect(160, 20, 80, 8, '#e8f2f4', { r: 2 });
    D.ink([[100, 64], [100, 72]], 1); D.ink([[170, 64], [170, 72]], 1);
    D.rect(88, 72, 94, 20, '#2456a0', { r: 2 }); D.text('PLATFORM 2', 135, 82.5, '#ffffff', 8);
    D.vgrad(0, 64, W, 60, '#5a6e70', '#475a5c'); for (let y = 70; y < 124; y += 6) D.ink([[0, y], [W, y]], 0.4, 'rgba(30,40,40,0.4)', false, 0.1);
    D.shape([[-6, 112], [W + 6, 112], [W + 6, 334], [-6, 334]], '#353848');
    D.box(0, 280, W, 4, '#3a9a68');
    for (const x of [8, 64, 210]) { D.rect(x, 140, 46, 60, '#48495c', { r: 3 }); D.rect(x + 2, 142, 42, 30, '#57503e', { r: 2, line: false }); D.rect(x + 2, 172, 42, 26, '#151620', { r: 2, line: false }); }
    D.rect(140, 128, 64, 172, '#48495c', { r: 3 });
    D.rect(144, 132, 56, 166, '#f0dfae', { r: 2 }); D.rect(150, 150, 20, 90, '#d8c491', { r: 2, lw: 0.6 }); D.rect(176, 150, 20, 90, '#d8c491', { r: 2, lw: 0.6 }); D.rect(158, 250, 32, 22, '#9e5644', { r: 2, lw: 0.6 });
    D.rect(108, 60, 22, 430, '#45474f', { r: 1 }); D.light([[110, 60], [114, 60], [114, 480], [110, 480]], '#ffffff', 0.12, { smooth: false });
    D.vgrad(0, 334, W, 146, '#5a5e7a', '#2e3044');
    D.box(0, 338, W, 4, '#e6c83c');
    for (let x = -200; x < W + 200; x += 40) D.ink([[135 + (x - 135) * 0.4, 342], [x, H]], 0.5, 'rgba(20,20,40,0.35)', false, 0.1);
    D.ell(135, 98, 9, 9, '#f6f6ee', { lw: 1 }); D.ink([[135, 98], [135, 92]], 0.9); D.ink([[135, 98], [140, 98]], 0.9);
    D.text('11:50', 135, 112, '#ff6464', 6);
    if (st.you === 'walk') { const k = clamp(st._beatT / 4); youBackBody(lerp(60, 150, ease.io(k)), lerp(370, 300, ease.io(k)), t, 'walk', lerp(1, 0.78, k)); }
    if (st.you === 'stand') youBackBody(150, 340, t, 'stand');
    if (st.you === 'phone') youBackBody(150, 340, t, 'phone');
  },
  light(st, t) {
    D.dark('#4a5284', 0.55);
    const f = 0.85 + 0.15 * noise1(t * 4, 2);
    D.glow(70, 24, 120, '#cfeeff', 0.35 * f); D.glow(200, 24, 120, '#cfeeff', 0.35);
    D.cone(172, 132, 120, 250, 420, '#ffd99a', 0.3);
    D.glow(172, 220, 90, '#ffe2b0', 0.35);
    D.glow(135, 98, 20, '#ffffff', 0.25);
    for (const x of [44, 96, 174, 226]) VFX.lamp(x, 24, 5, '#cfeeff', 0.5 * f, { floorY: 336, reflH: 100, streakLen: 30 });
    VFX.shaft(172, 132, 116, 254, 430, '#ffd99a', 0.14, t, 5);
    VFX.lamp(172, 140, 7, '#ffe2b0', 0.5, { streak: false });
    VFX.dust(t, 40, 0, 40, W, 420, '#e6f2ff', 0.5, 5);
    VFX.fog(t, 300, 470, '#a8b8d8', 0.14, 3);
  },
};

// ───────── CLOSE-UPS ─────────
function cuBg(kind, st, t) {
  if (kind === 'office') {
    D.vgrad(0, 0, W, H, '#2e2a48', '#1a1828');
    for (let i = 0; i < 12; i++) { const x = rnd01(i * 3) * W, y = 40 + rnd01(i * 7) * 220, r = 8 + rnd01(i) * 12; D.glow(x, y, r, rnd01(i * 11) > 0.5 ? '#ffd27a' : '#7fa6ff', 0.35); }
  } else if (kind === 'center') {
    // the train doorway with the golden Center platform behind
    D.vgrad(0, 0, W, H, '#93a2a8', '#4a5458');
    D.rect(30, 20, 210, 470, '#97a3a8', { r: 4 }); D.vgrad(40, 30, 190, 300, '#ffe7b4', '#f2b277'); D.vgrad(40, 330, 190, 160, '#e6a46a', '#a8684a');
    D.rect(80, 120, 110, 26, '#2e5a48', { r: 3 }); D.text('CENTER', 135, 134, '#fff6dc', 13);
    D.box(40, 326, 190, 4, '#fff0b0');
    if (st.mother) motherBody(190, 190, t, 'wait', 2.2);
  } else if (kind === 'station') {
    D.vgrad(0, 0, W, H, '#3a4458', '#1e2230'); D.box(0, 40, W, 4, '#4a5868');
  } else {
    D.vgrad(0, 0, W, H, st.red ? '#4a1418' : '#93a2a8', st.red ? '#1a0608' : '#4a5458');
    D.rect(-4, 90, W + 8, 140, '#151c28', { r: 0, lw: 1.2 }); D.box(0, 236, W, 120, st.red ? '#6a2228' : '#2d6f8c');
    if (st.moving) D.glow(W - ((t * 360) % (W + 200)), 150, 40, '#ffd99a', 0.7);
  }
}
let CUBG = null, CUBG2 = null;
const CU = (kind, fn, bgKind) => ({
  draw(st, t) {
    // depth of field: the background is painted on its own layer and blurred behind the sharp character
    if (!CUBG) CUBG = mk(270, 480);
    const [bc, bx] = CUBG, keep = D.ctx;
    bx.setTransform(1, 0, 0, 1, 0, 0); bx.filter = 'none'; bx.clearRect(0, 0, 270, 480);
    D.ctx = bx; cuBg(st.bg || bgKind, st, t); D.ctx = keep;
    if (!CUBG2) CUBG2 = mk(270, 480);
    const [b2, b2x] = CUBG2; b2x.clearRect(0, 0, 270, 480); b2x.filter = 'blur(1.6px)'; b2x.drawImage(bc, 0, 0); b2x.filter = 'none';
    keep.drawImage(b2, -4, -4, W + 8, H + 8);
    // smooth blink: lids close and open over ~0.18 s every few seconds
    const bt = (t + (kind === 'girl' ? 1.3 : kind === 'you' ? 0.6 : 0)) % 3.7, blink = bt < 0.18 ? Math.sin(Math.PI * bt / 0.18) : 0;
    const bgk = st.bg || bgKind;
    RIM = bgk === 'center' ? { col: '#ffd08a', dx: 3, dy: 0, a: 0.8 } : kind === 'elias' ? { col: '#ffcf8a', dx: 3, dy: 0, a: 0.75 } : st.red ? { col: '#ff5a5a', dx: -3, dy: 0, a: 0.8 } : bgk === 'station' ? { col: '#bfe8ff', dx: -3, dy: 0, a: 0.6 } : { col: '#cfe6ff', dx: -3, dy: 0, a: 0.6 };
    VIS = (st._vis && st._vis[kind]) || 'M';
    fn(st, st._talk[kind] || 0, blink, t);
  },
  light(st, t) {
    const bgk = st.bg || bgKind;
    VFX.bokeh(t, 6, kind === 'elias' ? '#ffd27a' : st.red ? '#ff6a6a' : '#cfe6ff', 0.12, kind.length);
    VFX.dust(t, 24, 0, 0, W, H, '#ffffff', 0.35, 7);
    if (kind === 'elias') { D.dark('#6a5a90', 0.25); D.glow(40, 330, 240, '#ffc27a', 0.35); D.glow(250, 160, 200, '#7e98ff', 0.3); return; }
    if (bgk === 'center') { D.dark('#a07a60', 0.25); D.glow(135, 120, 280, '#ffd08a', 0.45); D.glow(250, 300, 200, '#ffb070', 0.3); return; }
    if (kind === 'girl') { const on = noise1(t * 5, 3) > 0.5 ? 0.6 : 1; D.dark('#50608a', 0.45 * (1.4 - on * 0.4)); D.glow(135, 60, 260, '#e0f0ff', 0.3 * on); D.glow(270, 260, 160, '#6fb6ff', 0.3); return; }
    if (bgk === 'station') { D.dark('#5a6290', 0.35); D.glow(135, 40, 260, '#cfeeff', 0.3); if (st.face === 'angry') D.glow(260, 300, 200, '#ff4a4a', 0.35); return; }
    D.dark('#7080a8', 0.3); D.glow(135, 0, 300, '#eaf6ff', 0.3 * flick(t, st.flicker)); D.glow(20, 320, 180, '#7fb8ff', 0.25);
  },
});
const ELIAS_CU = CU('elias', cuElias, 'office');
const YOU_CU = CU('you', cuYou, 'train');
const GIRL_CU = CU('girl', cuGirl, 'train');
// ───────── the charm: you hold the one-eyed rabbit (POV) ─────────
const RABBIT = {
  draw(st, t) {
    D.vgrad(0, 0, W, H, '#5a6a74', '#262c36');
    D.rect(-4, 60, W + 8, 170, '#141a28', { r: 0 });
    if (st.moving) for (let i = 0; i < 4; i++) D.glow(W - ((t * 300 + i * 160) % (W + 200)), 140, 34, '#ffd99a', 0.5);
    D.box(0, 230, W, 140, '#2d6f8c'); D.box(0, 370, W, 110, '#3a4148');
    D.bg = false;
    const c = D.ctx, y = Math.sin(t * 1.6) * 2;
    // sleeves + hands cupping the plushie
    D.shape([[-20, 480], [-10, 380], [40, 352 + y], [70, 380 + y], [40, 480]], K.hood); D.cel([[-20, 480], [-10, 380], [40, 352 + y], [70, 380 + y], [40, 480]], K.hoodS, 6, 4);
    D.shape([[290, 480], [280, 380], [230, 352 + y], [200, 380 + y], [230, 480]], K.hood); D.cel([[290, 480], [280, 380], [230, 352 + y], [200, 380 + y], [230, 480]], K.hoodS, -6, 4);
    c.save(); c.translate(135, 300 + y); c.scale(1.6, 1.6); c.translate(-135, -424);
    RIM = { col: '#ffd08a', dx: 3, dy: 0, a: 0.7 };
    // body under the head
    D.shape(ellP(135, 462, 30, 26, 20), '#d6d0c6'); D.cel(ellP(135, 462, 30, 26, 20), '#a9a39a', -5, -4);
    plushie(t);
    c.restore();
    const hl = [[56, 408 + y], [92, 372 + y], [112, 384 + y], [104, 424 + y], [70, 440 + y]];
    const hr = [[214, 408 + y], [178, 372 + y], [158, 384 + y], [166, 424 + y], [200, 440 + y]];
    for (const h of [hl, hr]) { D.shape(h, K.skin); D.cel(h, K.skinS, 0, 6); }
    // still wet: drops roll off and fall
    for (let i = 0; i < 4; i++) { const ph = (t * 0.7 + i * 0.29) % 1, x = [104, 168, 128, 150][i]; D.shape([[x, 380 + ph * 100], [x + 2, 386 + ph * 100], [x, 389 + ph * 100], [x - 2, 386 + ph * 100]], K.water, { lw: 0.5 }); }
    D.bg = true;
  },
  light(st, t) {
    D.dark('#6a6a90', 0.3);
    D.glow(135, 260, 150, '#ffd08a', 0.35 + 0.08 * Math.sin(t * 2));
    D.glow(135, 0, 300, '#eaf6ff', 0.25);
    VFX.bokeh(t, 7, '#ffe2b0', 0.16, 4);
    VFX.dust(t, 22, 0, 0, W, H, '#fff2d0', 0.45, 3);
    if (st.glint) { const k = clamp(1 - Math.abs(st._beatT - 1.2) / 0.5); D.glow(111, 292, 22, '#ffffff', 0.9 * k); }
  },
};
const BLACK = { draw() { D.box(0, 0, W, H, '#000'); }, light() {} };
const SETS = { train: TRAIN, tunnel: TUNNEL, room: ROOM, phone: PHONE, office: OFFICE, station: STATION, eliasCU: ELIAS_CU, youCU: YOU_CU, girlCU: GIRL_CU, rabbit: RABBIT, black: BLACK, title: BLACK, choice: BLACK };
