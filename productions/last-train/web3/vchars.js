// Anime characters: cel-shaded close-ups with smooth idle motion, and wide-shot bodies.
'use strict';
const K = {
  // you
  skin: '#c98a64', skinS: '#9a5f45', hair: '#2a1e1c', hairH: '#4a3631', hood: '#46557a', hoodS: '#313c5a', hoodH: '#5a6b96', str: '#f2a65a', jeans: '#2f3f63', shoe: '#eeeae3',
  // Elias
  eSkin: '#f4dfcf', eSkinS: '#d5b3a1', eHair: '#eef1f7', eHairS: '#b9c3d8', eEye: '#6fd0ff', suit: '#22243a', suitH: '#33364f', shirt: '#f1f2f7', tie: '#151522', coat: '#cfb183', coatS: '#a0845b', coatH: '#e3cc9f', band: '#f4efe2', bandL: '#cbbfa6',
  // girl
  gSkin: '#ecdcd3', gSkinS: '#c8b0aa', gHair: '#20233a', gHairH: '#3d4566', dress: '#7f92b3', dressS: '#5e6f8f', cardi: '#8c3f4f', cardiS: '#652b3a', sock: '#e9e5de', gShoe: '#b03634', bag: '#c99d6d', bagS: '#9c7651', water: '#a9dcff',
};

// ───────── anime close-ups (face centred at x=135, eyes at y≈250) ─────────
// Rim light per shot, set by the close-up set before drawing.
let RIM = { col: '#9fc4ff', dx: -2.5, dy: 0, a: 0.8 };
const HEAD = [[86, 194], [184, 194], [189, 236], [185, 262], [172, 288], [150, 309], [135, 316], [120, 309], [98, 288], [85, 262], [81, 236]];

// one anime hair lock: root span → sharp tip, curved by `bend` (perpendicular offset of both sides)
function lockP(r0, r1, tip, bend = 0) {
  const m0 = [(r0[0] + tip[0]) / 2, (r0[1] + tip[1]) / 2], m1 = [(r1[0] + tip[0]) / 2, (r1[1] + tip[1]) / 2];
  const dx = tip[0] - (r0[0] + r1[0]) / 2, dy = tip[1] - (r0[1] + r1[1]) / 2, L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L * bend, ny = dx / L * bend;
  return { r0, r1, tip, c0: [m0[0] + nx, m0[1] + ny], c1: [m1[0] + nx * 0.7, m1[1] + ny * 0.7] };
}
function lockPath(L, keep) {
  const c = D.ctx; if (!keep) c.beginPath();
  c.moveTo(L.r0[0], L.r0[1]); c.quadraticCurveTo(L.c0[0], L.c0[1], L.tip[0], L.tip[1]); c.quadraticCurveTo(L.c1[0], L.c1[1], L.r1[0], L.r1[1]); c.closePath();
}
// hair = cap + locks, flat fill, one darker cel tone near the tips, an "angel ring" highlight, coloured line
function animeHair(cap, locks, col, shade, line, ring) {
  const c = D.ctx;
  D.shape(cap, col, { ink: line, lw: 1.3 });
  for (const L of locks) {
    lockPath(L); c.fillStyle = col; c.fill();
    c.save(); c.clip();
    // shade toward the tip
    const g = c.createLinearGradient((L.r0[0] + L.r1[0]) / 2, (L.r0[1] + L.r1[1]) / 2, L.tip[0], L.tip[1]);
    g.addColorStop(0, rgba(shade, 0)); g.addColorStop(0.62, rgba(shade, 0)); g.addColorStop(0.63, rgba(shade, 0.55)); g.addColorStop(1, rgba(shade, 0.55));
    c.fillStyle = g; c.fillRect(-50, -50, 400, 600); c.restore();
    lockPath(L); c.strokeStyle = line; c.lineWidth = 1.0; c.lineJoin = 'round'; c.stroke();
  }
  if (ring) { // angel ring: short soft highlight strokes following the crown, clipped to the hair
    c.save(); D.path(cap, true, true); c.clip();
    c.globalAlpha = ring.a ?? 0.6; c.strokeStyle = ring.col || '#ffffff'; c.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const a0 = Math.PI * (1.18 + i * 0.075), a1 = a0 + 0.05, w = 3.2 - Math.abs(i - 4) * 0.45;
      c.lineWidth = w; c.beginPath();
      c.moveTo(ring.x + Math.cos(a0) * ring.rx, ring.y + Math.sin(a0) * ring.ry);
      c.lineTo(ring.x + Math.cos(a1) * ring.rx * 0.93, ring.y + Math.sin(a1) * ring.ry * 0.93 + 4);
      c.stroke();
    }
    c.restore();
  }
  D.rim(cap, RIM.col, RIM.dx, RIM.dy, RIM.a * 0.7);
}

// shared anime face. o: {skin, skinS, eye, eyes:'open|smile|wide|narrow|sad|closed|half', brows, mouth:0..1, shape, look, blush, sweat, money, browCol, lashes, fem, fringe}
function cface(o) {
  const cx = 135, c = D.ctx;
  D.ell(83, 250, 7, 13, o.skin, { n: 16 }); D.ell(187, 250, 7, 13, o.skin, { n: 16 });
  D.shape(HEAD, o.skin, { lw: 1.3 });
  D.cel(HEAD, o.skinS, -9, -5, 0.85);                    // hard shadow on the far side and under the jaw
  D.rim(HEAD, RIM.col, RIM.dx, RIM.dy, RIM.a);
  // cast shadow of the fringe across the forehead
  if (o.fringe) { c.save(); D.path(HEAD, true, true); c.clip(); D.fill(o.fringe, o.skinS, {}); c.restore(); }
  if (o.blush) { D.light(ellP(106, 279, 11, 4.5, 16), '#ff7f8a', 0.3); D.light(ellP(164, 279, 11, 4.5, 16), '#ff7f8a', 0.3); }
  const eye = (ex, side) => {
    const ey = 252, s = o.eyes, lc = o.lineCol || '#2a1626';
    if (s === 'smile' || s === 'closed') {
      const up = s === 'smile' ? -7 : 2;
      c.beginPath(); c.moveTo(ex - 15, ey + 1); c.quadraticCurveTo(ex, ey + 1 + up * 2, ex + 15, ey + 1); c.lineWidth = 2.6; c.strokeStyle = lc; c.lineCap = 'round'; c.stroke();
      if (o.lashes) D.ink([[ex + side * 14, ey + 1], [ex + side * 19, ey - 3]], 1.8, lc);
      return;
    }
    const h = { wide: 14, narrow: 6.5, half: 8, sad: 10 }[s] || 11.5, w = 16;
    // almond: flatter top on the inner side, a lift to the outer corner
    const top = (k) => { c.moveTo(ex - side * w, ey + 2); c.bezierCurveTo(ex - side * w * 0.6, ey - h * (s === 'sad' ? 0.7 : 1.05), ex + side * w * 0.5, ey - h * 1.12, ex + side * (w + 1), ey - 1); };
    const bot = () => { c.bezierCurveTo(ex + side * w * 0.6, ey + h * 0.75, ex - side * w * 0.5, ey + h * 0.8, ex - side * w, ey + 2); };
    c.beginPath(); top(); bot(); c.closePath(); c.fillStyle = '#fbf8f6'; c.fill();
    c.save(); c.clip();
    const ix = ex + (o.look || 0) * 6, iy = ey + 1, rx = s === 'wide' ? 6.5 : 8.2, ry = s === 'wide' ? 8 : 10.5;
    if (o.money) { D.ell(ix, iy, rx, ry, '#ffd23c', { line: false, n: 20 }); D.text('$', ix, iy + 1, '#7a5600', 11); }
    else {
      const g = c.createLinearGradient(0, iy - ry, 0, iy + ry);
      g.addColorStop(0, mix(o.eye, '#0a0610', 0.7)); g.addColorStop(0.45, o.eye); g.addColorStop(1, mix(o.eye, '#ffffff', 0.45));
      c.beginPath(); c.ellipse(ix, iy, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = g; c.fill();
      c.lineWidth = 0.9; c.strokeStyle = mix(o.eye, '#0a0610', 0.75); c.stroke();
      c.beginPath(); c.ellipse(ix, iy + 0.5, rx * 0.45, ry * 0.52, 0, 0, Math.PI * 2); c.fillStyle = mix(o.eye, '#0a0610', 0.85); c.fill();
      c.beginPath(); c.ellipse(ix + 1, iy + ry * 0.55, rx * 0.55, ry * 0.18, 0, 0, Math.PI * 2); c.fillStyle = rgba('#ffffff', 0.22); c.fill();
      c.beginPath(); c.ellipse(ix - rx * 0.38, iy - ry * 0.4, 2.6, 3.2, -0.4, 0, Math.PI * 2); c.fillStyle = '#ffffff'; c.fill();
      c.beginPath(); c.arc(ix + rx * 0.42, iy + ry * 0.3, 1.2, 0, Math.PI * 2); c.fill();
    }
    // upper lid shadow on the eyeball
    c.beginPath(); c.ellipse(ex, ey - h - 2, w + 4, 6, 0, 0, Math.PI * 2); c.fillStyle = rgba('#3a2440', 0.35); c.fill();
    c.restore();
    // thick upper lash line that thickens to the outer corner, with a flick
    c.beginPath(); top(); c.lineTo(ex + side * (w + 5), ey - 5); c.lineTo(ex + side * (w - 1), ey + 0.5);
    c.bezierCurveTo(ex + side * w * 0.5, ey - h * 1.0, ex - side * w * 0.6, ey - h * 0.92, ex - side * w, ey + 2.6); c.closePath();
    c.fillStyle = lc; c.fill();
    if (o.lashes) D.ink([[ex + side * (w - 2), ey - h * 0.55], [ex + side * (w + 3), ey - h * 0.95]], 1.4, lc);
    // lower lash, outer half only
    D.ink([[ex + side * w * 0.1, ey + h * 0.82], [ex + side * w * 0.75, ey + h * 0.55]], 1.0, lc);
    // lid crease
    D.ink([[ex - side * w * 0.4, ey - h - 3.5], [ex + side * w * 0.7, ey - h - 2.5]], 0.7, mix(o.skinS, lc, 0.4));
  };
  eye(110, -1); eye(160, 1);
  const B = o.brows || 'neutral', bc = o.browCol || INK;
  const brow = (bx, side) => {
    const y = B === 'raised' ? 222 : 229;
    const tilt = B === 'angry' ? 7 : B === 'worried' ? -6 : B === 'smug' ? (side > 0 ? -3 : 2) : 0;
    c.beginPath(); c.moveTo(bx - side * 12, y + tilt); c.quadraticCurveTo(bx, y - 4 + tilt * 0.3, bx + side * 15, y - 1 - (B === 'raised' ? 2 : 0));
    c.lineWidth = 2.2; c.strokeStyle = bc; c.lineCap = 'round'; c.stroke();
  };
  brow(110, -1); brow(160, 1);
  // nose: one shadow plane + a small stroke
  D.fill([[138, 262], [142, 275], [136, 277]], o.skinS);
  D.ink([[135, 276], [139, 277]], 1.0, mix(o.skinS, '#2a1626', 0.5));
  // mouth
  const m = clamp(o.mouth || 0), shp = o.shape || 'flat', my = 293, lc = '#4a2030';
  if (m > 0.1 || shp === 'shout' || shp === 'o') {
    const w = shp === 'o' ? 5 + m * 2 : shp === 'shout' ? 14 + m * 3 : 6 + m * 3;
    const h = shp === 'shout' ? 9 + m * 9 : shp === 'o' ? 5 + m * 3 : 1.5 + m * 7;
    const pts = [[cx - w, my], [cx, my - 1], [cx + w, my], [cx + w * 0.6, my + h], [cx, my + h + 1], [cx - w * 0.6, my + h]];
    D.shape(pts, '#5a1f30', { ink: lc, lw: 1.2 });
    if (h > 5) { c.save(); D.path(pts, true, true); c.clip(); D.fill(ellP(cx, my + h, w * 0.6, h * 0.45, 16), '#d4626f'); D.box(cx - w, my - 1, w * 2, 2.6, '#fbf6f2'); c.restore(); }
  } else if (shp === 'smile' || shp === 'grin' || shp === 'smirk') {
    if (shp === 'grin') { D.shape([[cx - 14, my - 2], [cx + 14, my - 2], [cx + 8, my + 7], [cx - 8, my + 7]], '#fbf6f2', { ink: lc, lw: 1.3 }); }
    else if (shp === 'smirk') D.ink([[cx - 8, my + 1], [cx + 2, my + 2.5], [cx + 9, my - 1.5]], 1.4, lc);
    else D.ink([[cx - 8, my], [cx, my + 3], [cx + 8, my]], 1.4, lc);
  } else if (shp === 'frown') D.ink([[cx - 7, my + 2.5], [cx, my], [cx + 7, my + 2.5]], 1.4, lc);
  else D.ink([[cx - 5, my + 1], [cx + 5, my + 1]], 1.4, lc);
  if (o.sweat) D.shape([[190, 206], [194, 217], [190, 223], [186, 217]], '#bfe6ff', { lw: 0.9 });
}
// smooth idle: breathing and a slow head sway around the neck
function headXf(t, seed, amt = 1) {
  const c = D.ctx, r = (noise1(t * 0.35, seed) * 0.035 + Math.sin(t * 0.9 + seed) * 0.012) * amt, b = Math.sin(t * 1.7 + seed) * 0.9;
  c.translate(135, 330 + b); c.rotate(r); c.translate(-135, -330);
}
function bodyXf(t, seed) { const c = D.ctx, s = 1 + Math.sin(t * 1.7 + seed) * 0.006; c.translate(135, 480); c.scale(1, s); c.translate(-135, -480); }

function cuElias(st, talk, blink, t) {
  const c = D.ctx, f = st.face || 'smile', sway = Math.sin(t * 1.3) * 2.5;
  // hair behind the head
  c.save(); headXf(t, 1);
  D.shape([[78, 190], [66, 300], [80, 344], [100, 330], [96, 220]], '#c4cde0', { ink: '#6e7896' });
  D.shape([[192, 190], [204, 284], [196, 330], [178, 334], [184, 220]], '#c4cde0', { ink: '#6e7896' });
  c.restore();
  c.save(); bodyXf(t, 1);
  const coat = [[-6, 480], [8, 400], [40, 360], [96, 338], [174, 338], [230, 360], [262, 400], [276, 480]];
  D.shape(coat, K.coat); D.cel(coat, K.coatS, -10, -6, 0.9); D.rim(coat, RIM.col, RIM.dx * 1.5, 0, RIM.a);
  const suit = [[68, 480], [80, 366], [190, 366], [202, 480]];
  D.shape(suit, K.suit); D.cel(suit, '#14152a', -8, -4, 0.9);
  D.shape([[112, 340], [158, 340], [146, 432], [124, 432]], K.shirt); D.cel([[112, 340], [158, 340], [146, 432], [124, 432]], '#c9cddd', -5, -3);
  D.shape([[129, 346], [141, 346], [144, 418], [135, 432], [126, 418]], K.tie);
  D.shape([[112, 340], [84, 360], [120, 452]], K.suitH); D.shape([[158, 340], [186, 360], [150, 452]], K.suitH);
  D.shape([[38, 362], [92, 314], [114, 346], [72, 402]], K.coatH); D.shape([[232, 362], [178, 314], [156, 346], [198, 402]], K.coatH);
  D.cel([[232, 362], [178, 314], [156, 346], [198, 402]], K.coat, -6, -4);
  c.restore();
  c.save(); headXf(t, 1);
  D.shape([[116, 296], [154, 296], [156, 346], [114, 346]], K.eSkinS, { lw: 1 });
  D.fill([[116, 296], [154, 296], [154, 312], [116, 318]], mix(K.eSkinS, '#5a3a4a', 0.25));
  const band = [[110, 312], [160, 312], [161, 336], [109, 336]];
  D.shape(band, K.band); D.cel(band, K.bandL, -5, -3);
  for (const y of [318, 325, 331]) D.ink([[111, y], [135, y + 1.5], [159, y]], 0.7, K.bandL);
  D.shape([[150, 332], [158, 332], [164, 350], [155, 347]], K.band, { lw: 0.9 });
  const fr = [[86, 196], [184, 196], [184, 214], [160, 222], [134, 214], [110, 226], [86, 232]];
  const eyesOpen = blink > 0.6 ? 'closed' : blink > 0.2 ? 'narrow' : f === 'open' ? 'half' : 'smile';
  cface({ skin: K.eSkin, skinS: K.eSkinS, eye: K.eEye, browCol: '#8d97ae', lashes: 1, fringe: fr,
    eyes: f === 'open' ? eyesOpen : 'smile', brows: f === 'open' ? 'smug' : 'neutral',
    mouth: talk, shape: talk > 0.1 ? 'flat' : f === 'open' ? 'smirk' : 'smile', look: f === 'open' ? -0.25 : 0 });
  const cap = [[78, 236], [76, 184], [96, 146], [135, 130], [174, 146], [194, 184], [192, 236], [182, 196], [135, 176], [90, 196]];
  const locks = [
    lockP([84, 176], [104, 160], [84, 262], -4), lockP([96, 158], [124, 148], [104, 232], -6), lockP([118, 146], [146, 144], [122, 214], -5),
    lockP([136, 144], [164, 148], [150, 220], 4), lockP([156, 148], [182, 162], [172, 236], 5), lockP([174, 164], [194, 186], [190, 270], 4),
    lockP([110, 150], [132, 146], [138, 206], 3),
  ];
  animeHair(cap, locks, K.eHair, '#c9d2e6', '#6e7896', { x: 135, y: 182, rx: 50, ry: 34, col: '#ffffff', a: 0.75 });
  c.restore();
  // ponytail over the shoulder
  const pt = [[184, 300], [198, 316], [205 + sway, 380], [202 + sway, 440], [194 + sway, 476], [186 + sway, 432], [188, 380], [180, 330]];
  D.shape(pt, K.eHair, { ink: '#6e7896' }); D.cel(pt, '#c9d2e6', -4, -3); D.rim(pt, RIM.col, RIM.dx, 0, RIM.a * 0.6);
  D.ink([[192, 334], [197 + sway, 400], [195 + sway, 450]], 0.8, '#9aa4bf');
  D.rect(181, 324, 14, 7, '#2b2c3c', { r: 2 });
  if (st.lean) {
    D.shape([[26, 480], [52, 420], [86, 402], [102, 410], [98, 440], [70, 480]], K.suit);
    D.shape([[84, 392], [112, 394], [114, 414], [86, 416]], K.eSkin);
    D.shape([[82, 408], [102, 408], [102, 420], [82, 420]], K.band);
  }
}

function cuYou(st, talk, blink, t) {
  const c = D.ctx, f = st.face || 'neutral';
  c.save(); bodyXf(t, 2);
  const hood = [[-6, 480], [6, 410], [46, 362], [100, 344], [170, 344], [224, 362], [264, 410], [276, 480]];
  D.shape(hood, K.hood); D.cel(hood, K.hoodS, -10, -6, 0.9); D.rim(hood, RIM.col, RIM.dx * 1.5, 0, RIM.a);
  D.shape([[74, 350], [196, 350], [180, 386], [90, 386]], K.hoodH); D.cel([[74, 350], [196, 350], [180, 386], [90, 386]], K.hood, -5, -4);
  D.shape([[96, 358], [174, 358], [162, 376], [108, 376]], K.hoodS);
  D.ink([[118, 376], [116, 420]], 2.2, K.str); D.ink([[152, 376], [154, 420]], 2.2, K.str);
  c.restore();
  c.save(); headXf(t, 2, f === 'scared' ? 1.8 : 1);
  if (f === 'scared') c.translate(Math.sin(t * 40) * 0.6, 0);
  D.shape([[116, 298], [154, 298], [156, 352], [114, 352]], K.skinS, { lw: 1 });
  const map = {
    neutral: { eyes: 'open', brows: 'neutral', shape: 'flat' },
    confused: { eyes: 'open', brows: 'raised', shape: 'o' },
    angry: { eyes: 'narrow', brows: 'angry', shape: 'shout' },
    scared: { eyes: 'wide', brows: 'worried', shape: 'o', sweat: 1 },
    greedy: { eyes: 'open', brows: 'raised', shape: 'grin', money: 1 },
  }[f] || {};
  const ey = blink > 0.6 && f !== 'angry' ? 'closed' : blink > 0.2 && f !== 'angry' ? 'narrow' : map.eyes;
  const fr = [[86, 196], [184, 196], [184, 220], [164, 214], [140, 226], [112, 216], [86, 228]];
  cface({ skin: K.skin, skinS: K.skinS, eye: '#6b4430', browCol: K.hair, fringe: fr, eyes: ey, brows: map.brows, mouth: talk,
    shape: talk > 0.12 && f !== 'angry' ? 'flat' : map.shape, sweat: map.sweat, money: map.money });
  const cap = [[80, 240], [72, 196], [82, 156], [106, 128], [135, 118], [172, 124], [196, 146], [204, 184], [200, 240], [186, 200], [135, 180], [92, 200]];
  const locks = [
    lockP([80, 190], [98, 168], [82, 244], -3), lockP([92, 168], [118, 150], [96, 222], -5), lockP([110, 152], [138, 146], [116, 214], -6),
    lockP([132, 146], [158, 148], [140, 222], 4), lockP([152, 148], [180, 160], [168, 212], 6), lockP([174, 160], [198, 180], [196, 238], 3),
    lockP([96, 134], [118, 124], [78, 112], -6), lockP([140, 120], [162, 124], [160, 96], 4), lockP([178, 134], [196, 148], [214, 126], 6),
  ];
  animeHair(cap, locks, K.hair, '#140e10', '#0e0808', { x: 135, y: 168, rx: 54, ry: 36, col: '#8a6f6a', a: 0.6 });
  if (f === 'angry') for (let i = 0; i < 3; i++) D.ink([[204 + i * 7, 146], [212 + i * 7, 168]], 2.4, '#ff5a5a');
  if (f === 'greedy') { const k = (Math.sin(t * 8) + 1) / 2; D.text('$', 210, 168 + k * 4, '#ffd23c', 18, { stroke: INK, sw: 2 }); D.text('$', 60, 196 - k * 4, '#ffd23c', 14, { stroke: INK, sw: 2 }); }
  if (f === 'scared') { D.ink([[64, 180], [58, 190]], 1.5); D.fill([[96, 230], [174, 230], [174, 244], [96, 244]], rgba('#3a3a7a', 0.18)); }
  c.restore();
}

function cuGirl(st, talk, blink, t) {
  const c = D.ctx, f = st.face || 'neutral';
  c.save(); headXf(t, 3, 0.6);
  const bl = [[66, 180], [58, 330], [70, 420], [94, 440], [100, 300], [96, 200]], br = [[204, 180], [212, 330], [200, 420], [176, 440], [170, 300], [174, 200]];
  D.shape(bl, K.gHair); D.shape(br, K.gHair); D.cel(br, '#14162a', -5, -3);
  c.restore();
  c.save(); bodyXf(t, 3);
  const cardi = [[18, 480], [30, 372], [80, 336], [190, 336], [240, 372], [252, 480]];
  D.shape(cardi, K.cardi); D.cel(cardi, K.cardiS, -10, -6); D.rim(cardi, RIM.col, RIM.dx * 1.5, 0, RIM.a);
  D.shape([[96, 336], [174, 336], [166, 480], [104, 480]], K.dress); D.cel([[96, 336], [174, 336], [166, 480], [104, 480]], K.dressS, -6, -4);
  D.shape([[116, 332], [154, 332], [150, 346], [120, 346]], '#ede8e1');
  const bag = [[96, 428], [110, 420], [160, 420], [174, 428], [174, 486], [96, 486]];
  D.shape(bag, K.bag); D.cel(bag, K.bagS, -6, -4);
  D.ink([[100, 434], [170, 434]], 0.9, K.bagS);
  D.ell(98, 446, 10, 8, K.gSkin, { n: 16 }); D.ell(172, 446, 10, 8, K.gSkin, { n: 16 });
  c.restore();
  c.save(); headXf(t, 3, 0.6);
  D.shape([[120, 298], [150, 298], [151, 338], [119, 338]], K.gSkinS, { lw: 1 });
  const fr = [[86, 196], [184, 196], [184, 236], [86, 236]];
  const ey = blink > 0.6 ? 'closed' : blink > 0.2 ? 'narrow' : f === 'sad' ? 'sad' : 'open';
  cface({ skin: K.gSkin, skinS: K.gSkinS, eye: '#4a5890', browCol: K.gHair, lashes: 1, fringe: fr, eyes: ey, brows: f === 'sad' ? 'worried' : 'neutral',
    mouth: talk * 0.7, shape: f === 'smile' ? 'smile' : f === 'sad' ? 'frown' : 'flat', look: f === 'sad' ? 0.25 : 0, blush: 1 });
  const cap = [[76, 250], [72, 190], [92, 148], [135, 130], [178, 148], [198, 190], [194, 250], [180, 210], [135, 196], [90, 210]];
  const locks = [];
  for (let i = 0; i < 7; i++) { const x = 84 + i * 15.5; locks.push(lockP([x - 2, 160], [x + 16, 160], [x + 7 + (i - 3) * 1.5, 230 + (i % 2) * 4], (i - 3) * 0.8)); }
  locks.push(lockP([74, 200], [90, 190], [80, 300], -2), lockP([180, 190], [196, 200], [190, 300], 2));
  animeHair(cap, locks, K.gHair, '#151830', '#0c0d1c', { x: 135, y: 176, rx: 52, ry: 36, col: '#9fb0e0', a: 0.55 });
  for (let i = 0; i < 5; i++) { const ph = (t * 0.5 + i * 0.37) % 1; const x = [92, 178, 124, 160, 104][i], y0 = [240, 236, 262, 250, 300][i]; D.shape([[x, y0 + ph * 60], [x + 2, y0 + 4 + ph * 60], [x, y0 + 6 + ph * 60], [x - 2, y0 + 4 + ph * 60]], K.water, { lw: 0.6 }); }
  c.restore();
}

// ───────── wide-shot bodies (x = centre, y = top of head) ─────────
function girlBody(x, y, pose, t, frame = 0) {
  const sit = pose === 'sit';
  const lo = sit ? 0 : [0, 2, 0, -2][frame % 4];
  if (sit) {
    D.shape([[x - 6, y + 40], [x - 3, y + 40], [x - 3, y + 50], [x - 6, y + 50]], K.gSkin, { lw: 0.6, smooth: false });
    D.shape([[x + 3, y + 40], [x + 6, y + 40], [x + 6, y + 50], [x + 3, y + 50]], K.gSkin, { lw: 0.6, smooth: false });
    D.ell(x - 5, y + 52, 3.5, 2.2, K.gShoe, { lw: 0.6 }); D.ell(x + 5, y + 52, 3.5, 2.2, K.gShoe, { lw: 0.6 });
    D.shape([[x - 9, y + 26], [x + 9, y + 26], [x + 11, y + 41], [x - 11, y + 41]], K.dress, { lw: 0.7 });
  } else {
    for (const [sx, o] of [[-4, lo], [4, -lo]]) { D.shape([[x + sx - 1.5 + o, y + 50], [x + sx + 1.5 + o, y + 50], [x + sx + 1.5 + o, y + 64], [x + sx - 1.5 + o, y + 64]], K.sock, { lw: 0.6, smooth: false }); D.ell(x + sx + o, y + 66, 3.5, 2.2, K.gShoe, { lw: 0.6 }); }
    D.shape([[x - 8, y + 26], [x + 8, y + 26], [x + 11, y + 52], [x - 11, y + 52]], K.dress, { lw: 0.7 });
  }
  D.shape([[x - 9, y + 22], [x + 9, y + 22], [x + 10, y + 36], [x - 10, y + 36]], K.cardi, { lw: 0.7 });
  D.shape([[x - 6, y + 27], [x + 6, y + 27], [x + 6, y + 37], [x - 6, y + 37]], K.bag, { lw: 0.6 });
  D.ell(x - 7, y + 33, 2, 2, K.gSkin, { lw: 0.5 }); D.ell(x + 7, y + 33, 2, 2, K.gSkin, { lw: 0.5 });
  D.shape([[x - 8, y + 8], [x - 6, y + 2], [x, y], [x + 6, y + 2], [x + 8, y + 8], [x + 8, y + 28], [x + 5, y + 26], [x - 5, y + 26], [x - 8, y + 28]], K.gHair, { lw: 0.7 });
  D.ell(x, y + 12, 6, 7, K.gSkin, { lw: 0.6 });
  D.shape([[x - 6.5, y + 7], [x, y + 4], [x + 6.5, y + 7], [x + 6, y + 11], [x - 6, y + 11]], K.gHair, { lw: 0.5 });
  D.ell(x - 2.4, y + 13, 1, 1.2, INK, { line: false }); D.ell(x + 2.4, y + 13, 1, 1.2, INK, { line: false });
}
function youSitBody(x, y, t) {
  D.shape([[x - 9, y + 58], [x - 3, y + 58], [x - 3, y + 80], [x - 9, y + 80]], K.jeans, { lw: 0.7, smooth: false });
  D.shape([[x + 3, y + 58], [x + 9, y + 58], [x + 9, y + 80], [x + 3, y + 80]], K.jeans, { lw: 0.7, smooth: false });
  D.ell(x - 7, y + 82, 5, 2.6, K.shoe, { lw: 0.7 }); D.ell(x + 7, y + 82, 5, 2.6, K.shoe, { lw: 0.7 });
  D.shape([[x - 11, y + 50], [x + 11, y + 50], [x + 11, y + 60], [x - 11, y + 60]], K.jeans, { lw: 0.7 });
  D.shape([[x - 12, y + 24], [x + 12, y + 24], [x + 13, y + 52], [x - 13, y + 52]], K.hood, { lw: 0.8 });
  D.shape([[x - 17, y + 26], [x - 12, y + 26], [x - 11, y + 48], [x - 16, y + 48]], K.hood, { lw: 0.7 });
  D.shape([[x + 12, y + 26], [x + 17, y + 26], [x + 16, y + 48], [x + 11, y + 48]], K.hood, { lw: 0.7 });
  D.ell(x - 13, y + 50, 2.5, 2.5, K.skin, { lw: 0.5 }); D.ell(x + 13, y + 50, 2.5, 2.5, K.skin, { lw: 0.5 });
  D.ink([[x - 3, y + 26], [x - 3, y + 34]], 0.8, K.str); D.ink([[x + 3, y + 26], [x + 3, y + 34]], 0.8, K.str);
  D.ell(x, y + 12, 8, 10, K.skin, { lw: 0.7 });
  D.shape([[x - 9, y + 10], [x - 8, y + 3], [x - 3, y - 1], [x + 3, y - 1], [x + 8, y + 3], [x + 9, y + 10], [x + 5, y + 6], [x, y + 8], [x - 5, y + 6]], K.hair, { lw: 0.7 });
  D.ell(x - 3, y + 12, 1, 1.3, INK, { line: false }); D.ell(x + 3, y + 12, 1, 1.3, INK, { line: false });
  D.ink([[x - 2, y + 17], [x + 2, y + 17]], 0.6);
}
function youBackBody(x, y, t, pose = 'walk', sc = 1) {
  const c = D.ctx; c.save(); c.translate(x, y); c.scale(sc, sc);
  const fr = Math.floor(t * 5) % 4, lo = pose === 'walk' ? [0, 3, 0, -3][fr] : 0, bob = pose === 'walk' ? [0, 1, 0, 1][fr] : 0;
  for (const [sx, o] of [[-5, lo], [5, -lo]]) { D.shape([[sx - 3.5 + o, 62 + bob], [sx + 3.5 + o, 62 + bob], [sx + 3.5 + o, 96], [sx - 3.5 + o, 96]], K.jeans, { lw: 0.8, smooth: false }); D.ell(sx + o, 98, 5, 3, K.shoe, { lw: 0.7 }); }
  D.shape([[-13, 26 + bob], [13, 26 + bob], [14, 66 + bob], [-14, 66 + bob]], K.hood, { lw: 0.9 });
  D.shadow([[-14, 58 + bob], [14, 58 + bob], [14, 66 + bob], [-14, 66 + bob]], '#101530', 0.3, { smooth: false });
  D.shape([[-18, 28 + bob], [-13, 28 + bob], [-13, 58 + bob], [-18, 58 + bob]], K.hood, { lw: 0.8 });
  if (pose === 'phone') { D.shape([[12, 28], [17, 28], [14, 12], [9, 14]], K.hood, { lw: 0.8 }); D.ell(9, 10, 3.5, 4, K.skin, { lw: 0.6 }); }
  else D.shape([[13, 28 + bob], [18, 28 + bob], [18, 58 + bob], [13, 58 + bob]], K.hood, { lw: 0.8 });
  D.shape([[-10, 20 + bob], [10, 20 + bob], [9, 34 + bob], [0, 37 + bob], [-9, 34 + bob]], K.hoodH, { lw: 0.8 });
  D.ell(0, 11 + bob, 9.5, 11, K.hair, { lw: 0.9 });
  D.ell(-10, 13 + bob, 2, 3, K.skin, { lw: 0.5 }); D.ell(10, 13 + bob, 2, 3, K.skin, { lw: 0.5 });
  D.ink([[-5, 2 + bob], [2, 1 + bob]], 0.8, K.hairH);
  c.restore();
}
function eliasDeskBody(x, y, t, talk, blink, st) {
  // coat silhouette
  D.shape([[x - 46, y + 70], [x - 30, y + 58], [x + 30, y + 58], [x + 46, y + 70], [x + 52, y + 152], [x - 52, y + 152]], K.coat);
  D.shadow([[x - 52, y + 152], [x - 46, y + 70], [x - 38, y + 76], [x - 40, y + 152]], '#3a2a10', 0.3);
  D.shape([[x - 27, y + 62], [x + 27, y + 62], [x + 31, y + 152], [x - 31, y + 152]], K.suit);
  D.shape([[x - 9, y + 60], [x + 9, y + 60], [x + 4, y + 96], [x - 4, y + 96]], K.shirt, { lw: 0.8 });
  D.shape([[x - 2, y + 64], [x + 2, y + 64], [x + 3, y + 92], [x, y + 96], [x - 3, y + 92]], K.tie, { lw: 0.6 });
  D.shape([[x - 30, y + 58], [x - 16, y + 50], [x - 10, y + 62], [x - 26, y + 72]], K.coatH, { lw: 0.8 });
  D.shape([[x + 30, y + 58], [x + 16, y + 50], [x + 10, y + 62], [x + 26, y + 72]], K.coatH, { lw: 0.8 });
  D.shape([[x - 7, y + 44], [x + 7, y + 44], [x + 7, y + 60], [x - 7, y + 60]], K.eSkinS, { lw: 0.7 });
  D.shape([[x - 8, y + 50], [x + 8, y + 50], [x + 8, y + 57], [x - 8, y + 57]], K.band, { lw: 0.7 });
  // hands laced on the desk
  D.shape([[x - 40, y + 128], [x - 6, y + 126], [x - 6, y + 140], [x - 40, y + 142]], K.suit, { lw: 0.8 });
  D.shape([[x + 6, y + 126], [x + 40, y + 128], [x + 40, y + 142], [x + 6, y + 140]], K.suit, { lw: 0.8 });
  D.shape([[x - 11, y + 124], [x + 11, y + 124], [x + 10, y + 138], [x - 10, y + 138]], K.eSkin, { lw: 0.8 });
  D.shape([[x - 16, y + 126], [x - 10, y + 126], [x - 10, y + 138], [x - 16, y + 138]], K.band, { lw: 0.6 });
  // hair back + ponytail over the shoulder
  D.shape([[x - 18, y + 24], [x - 19, y + 54], [x - 12, y + 60], [x - 12, y + 30]], K.eHairS, { lw: 0.8 });
  const sw = Math.sin(t * 1.3);
  D.shape([[x + 15, y + 26], [x + 21, y + 52], [x + 17, y + 70], [x + 23 + sw, y + 96], [x + 15 + sw, y + 98], [x + 11, y + 66], [x + 12, y + 30]], K.eHair, { lw: 0.8 });
  // head
  D.shape([[x - 15, y + 18], [x + 15, y + 18], [x + 14, y + 36], [x + 6, y + 46], [x, y + 48], [x - 6, y + 46], [x - 14, y + 36]], K.eSkin, { lw: 0.9 });
  D.shape([[x - 18, y + 30], [x - 16, y + 14], [x - 8, y + 6], [x + 4, y + 5], [x + 14, y + 10], [x + 19, y + 22], [x + 18, y + 34], [x + 13, y + 22], [x + 7, y + 26], [x + 3, y + 18], [x - 3, y + 27], [x - 7, y + 20], [x - 12, y + 30], [x - 15, y + 24], [x - 16, y + 40]], K.eHair, { lw: 0.9 });
  D.light([[x - 8, y + 9], [x + 6, y + 8], [x + 10, y + 13], [x - 4, y + 13]], '#ffffff', 0.7);
  if (blink) { D.ink([[x - 9, y + 31], [x - 4, y + 31]], 0.8); D.ink([[x + 4, y + 31], [x + 9, y + 31]], 0.8); }
  else { D.ink([[x - 10, y + 30], [x - 6, y + 28.5], [x - 3, y + 30]], 1.0); D.ink([[x + 3, y + 30], [x + 6, y + 28.5], [x + 10, y + 30]], 1.0); D.ell(x - 6, y + 31, 1.4, 1.2, K.eEye, { line: false }); D.ell(x + 6, y + 31, 1.4, 1.2, K.eEye, { line: false }); }
  if (talk) D.shape([[x - 3, y + 40], [x + 3, y + 40], [x + 2, y + 43], [x - 2, y + 43]], '#5a2030', { lw: 0.5 });
  else D.ink([[x - 4, y + 40], [x, y + 41.5], [x + 4, y + 39.5]], 0.8);
}
