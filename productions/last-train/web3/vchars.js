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
let VIS = 'M'; // current mouth shape (viseme) of the speaking character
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
  const HD = o.head || HEAD, dy = (o.eyeY || 252) - 252, es = o.eyeS || 1;
  D.shape(HD, o.skin, { lw: 1.3 });
  D.cel(HD, o.skinS, -9, -5, 0.85);                    // hard shadow on the far side and under the jaw
  D.rim(HD, RIM.col, RIM.dx, RIM.dy, RIM.a);
  // cast shadow of the fringe across the forehead
  if (o.fringe) { c.save(); D.path(HD, true, true); c.clip(); D.fill(o.fringe, o.skinS, {}); c.restore(); }
  if (o.blush) { D.light(ellP(106, 279, 11, 4.5, 16), '#ff7f8a', 0.3); D.light(ellP(164, 279, 11, 4.5, 16), '#ff7f8a', 0.3); }
  const eye = (ex, side) => {
    const ey = 252 + dy, s = o.eyes, lc = o.lineCol || '#2a1626';
    if (s === 'smile' || s === 'closed') {
      const up = s === 'smile' ? -7 : 2;
      c.beginPath(); c.moveTo(ex - 15, ey + 1); c.quadraticCurveTo(ex, ey + 1 + up * 2, ex + 15, ey + 1); c.lineWidth = 2.6; c.strokeStyle = lc; c.lineCap = 'round'; c.stroke();
      if (o.lashes) D.ink([[ex + side * 14, ey + 1], [ex + side * 19, ey - 3]], 1.8, lc);
      return;
    }
    const h = ({ wide: 14, narrow: 6.5, half: 8, sad: 10 }[s] || 11.5) * es, w = 16 * es;
    // almond: flatter top on the inner side, a lift to the outer corner
    const top = (k) => { c.moveTo(ex - side * w, ey + 2); c.bezierCurveTo(ex - side * w * 0.6, ey - h * (s === 'sad' ? 0.7 : 1.05), ex + side * w * 0.5, ey - h * 1.12, ex + side * (w + 1), ey - 1); };
    const bot = () => { c.bezierCurveTo(ex + side * w * 0.6, ey + h * 0.75, ex - side * w * 0.5, ey + h * 0.8, ex - side * w, ey + 2); };
    c.beginPath(); top(); bot(); c.closePath(); c.fillStyle = '#fbf8f6'; c.fill();
    c.save(); c.clip();
    const ix = ex + (o.look || 0) * 6, iy = ey + 1, rx = (s === 'wide' ? 6.5 : 8.2) * es, ry = (s === 'wide' ? 8 : 10.5) * es;
    if (o.money) { D.ell(ix, iy, rx, ry, '#ffd23c', { line: false, n: 20 }); D.text('$', ix, iy + 1, '#7a5600', 11); }
    else {
      const g = c.createLinearGradient(0, iy - ry, 0, iy + ry);
      g.addColorStop(0, mix(o.eye, '#0a0610', 0.7)); g.addColorStop(0.45, o.eye); g.addColorStop(1, mix(o.eye, '#ffffff', 0.45));
      c.beginPath(); c.ellipse(ix, iy, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = g; c.fill();
      c.lineWidth = 0.9; c.strokeStyle = mix(o.eye, '#0a0610', 0.75); c.stroke();
      const pp = o.pin ? 0.16 : 0.45; // pinpoint pupils for the creepy stare
      c.beginPath(); c.ellipse(ix, iy + 0.5, rx * pp, ry * pp * 1.15, 0, 0, Math.PI * 2); c.fillStyle = mix(o.eye, '#0a0610', 0.9); c.fill();
      c.beginPath(); c.ellipse(ix + 1, iy + ry * 0.55, rx * 0.55, ry * 0.18, 0, 0, Math.PI * 2); c.fillStyle = rgba('#ffffff', 0.22); c.fill();
      if (!o.pin) { c.beginPath(); c.ellipse(ix - rx * 0.38, iy - ry * 0.4, 2.6 * es, 3.2 * es, -0.4, 0, Math.PI * 2); c.fillStyle = '#ffffff'; c.fill(); }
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
  eye(135 - 25 * (o.eyeGap || 1), -1); eye(135 + 25 * (o.eyeGap || 1), 1);
  const B = o.brows || 'neutral', bc = o.browCol || INK;
  const brow = (bx, side) => {
    const y = B === 'raised' ? 222 : 229;
    const tilt = B === 'angry' ? 7 : B === 'worried' ? -6 : B === 'smug' ? (side > 0 ? -3 : 2) : 0;
    c.beginPath(); c.moveTo(bx - side * 12, y + tilt); c.quadraticCurveTo(bx, y - 4 + tilt * 0.3, bx + side * 15, y - 1 - (B === 'raised' ? 2 : 0));
    c.lineWidth = 2.2; c.strokeStyle = bc; c.lineCap = 'round'; c.stroke();
  };
  brow(110, -1); brow(160, 1);
  // nose: one shadow plane + a small stroke
  const nd = dy * 0.6, ns = o.noseS || 1;
  D.fill([[138, 262 + nd + (1 - ns) * 10], [138 + 4 * ns, 275 + nd], [138 - 2 * ns, 277 + nd]], o.skinS);
  D.ink([[135 + (1 - ns) * 2, 276 + nd], [139, 277 + nd]], 1.0, mix(o.skinS, '#2a1626', 0.5));
  // mouth
  const m = clamp(o.mouth || 0), shp = o.shape || 'flat', my = o.mouthY || 293, lc = '#4a2030';
  if (shp === 'creepy') {
    // a slow, too-wide smile: corners pulled high, a thin dark gap
    const op = clamp(m) * 5;
    c.beginPath(); c.moveTo(cx - 17, my - 6); c.quadraticCurveTo(cx, my + 9 + op, cx + 17, my - 6); c.quadraticCurveTo(cx, my + 3, cx - 17, my - 6); c.fillStyle = '#3a0f1c'; c.fill();
    c.lineWidth = 1.3; c.strokeStyle = lc; c.stroke();
  } else if (m > 0.1 && shp !== 'shout' && shp !== 'o') {
    // talking: viseme shape, opened by loudness
    const v = VIS, open = clamp(m * 1.25);
    const W = { A: 8, O: 4.8, E: 9.5, M: 7, F: 7.5 }[v] || 7, Hh = { A: 10, O: 8, E: 4.5, M: 0.6, F: 2.4 }[v] || 4;
    const w = W * (0.85 + 0.15 * open), h = Math.max(0.6, Hh * (0.35 + 0.65 * open));
    if (v === 'M' || h < 1.2) D.ink([[cx - w * 0.8, my + 1], [cx, my + 1.6], [cx + w * 0.8, my + 1]], 1.5, lc);
    else {
      const pts = v === 'O' ? ellP(cx, my + h * 0.5, w, h * 0.55, 16) : [[cx - w, my], [cx - w * 0.4, my - 1], [cx + w * 0.4, my - 1], [cx + w, my], [cx + w * 0.55, my + h], [cx, my + h + 0.8], [cx - w * 0.55, my + h]];
      D.shape(pts, '#5a1f30', { ink: lc, lw: 1.2 });
      c.save(); D.path(pts, true, true); c.clip();
      if (v === 'F' || v === 'E') D.box(cx - w, my - 1.5, w * 2, 2.6, '#fbf6f2');
      if (h > 4) D.fill(ellP(cx, my + h * 0.95, w * 0.6, h * 0.4, 16), '#d4626f');
      c.restore();
    }
  } else if (m > 0.1 || shp === 'shout' || shp === 'o') {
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

function cuElias(st, talk, blink, t) { const _bg = D.bg; D.bg = false; try { cuElias_(st, talk, blink, t); } finally { D.bg = _bg; } }
function cuElias_(st, talk, blink, t) {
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

function cuYou(st, talk, blink, t) { const _bg = D.bg; D.bg = false; try { cuYou_(st, talk, blink, t); } finally { D.bg = _bg; } }
function cuYou_(st, talk, blink, t) {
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

function cuGirl(st, talk, blink, t) { const _bg = D.bg; D.bg = false; try { cuGirl_(st, talk, blink, t); } finally { D.bg = _bg; } }
function cuGirl_(st, talk, blink, t) {
  // a small child: round face, big eyes set low, short wet bob, a one-eyed rabbit plushie held to her chest
  const c = D.ctx, f = st.face || 'neutral';
  const HC = [[84, 196], [186, 196], [193, 238], [189, 266], [177, 290], [157, 304], [135, 308], [113, 304], [93, 290], [81, 266], [77, 238]];
  c.save(); headXf(t, 3, f === 'creepy' ? 0.25 : 0.6);
  if (f === 'creepy') { c.translate(135, 330); c.rotate(-0.09 * ease.io(clamp(st._beatT / 2.5))); c.translate(-135, -330); }
  const bl = [[70, 190], [62, 300], [78, 334], [98, 322], [96, 210]], br = [[200, 190], [208, 300], [192, 334], [172, 322], [174, 210]];
  D.shape(bl, K.gHair); D.shape(br, K.gHair); D.cel(br, '#14162a', -5, -3);
  c.restore();
  c.save(); bodyXf(t, 3);
  const cardi = [[40, 480], [50, 392], [92, 356], [178, 356], [220, 392], [230, 480]];
  D.shape(cardi, K.cardi); D.cel(cardi, K.cardiS, -10, -6); D.rim(cardi, RIM.col, RIM.dx * 1.5, 0, RIM.a);
  D.shape([[106, 356], [164, 356], [158, 480], [112, 480]], K.dress); D.cel([[106, 356], [164, 356], [158, 480], [112, 480]], K.dressS, -6, -4);
  D.shape([[118, 350], [152, 350], [148, 364], [122, 364]], '#ede8e1');
  // the rabbit plushie: grubby white, one button eye, the other torn out with a loose thread
  const bob = Math.sin(t * 1.7 + 3) * 0.8;
  c.save(); c.translate(0, bob);
  plushie(t);
  c.restore();
  D.ell(104, 446 + bob, 11, 9, K.gSkin, { n: 16 }); D.ell(166, 446 + bob, 11, 9, K.gSkin, { n: 16 });
  c.restore();
  c.save(); headXf(t, 3, f === 'creepy' ? 0.25 : 0.6);
  if (f === 'creepy') { c.translate(135, 330); c.rotate(-0.09 * ease.io(clamp(st._beatT / 2.5))); c.translate(-135, -330); }
  D.shape([[122, 296], [148, 296], [149, 352], [121, 352]], K.gSkinS, { lw: 1 });
  const fr = [[86, 196], [184, 196], [184, 232], [86, 232]];
  const ey = f === 'creepy' ? (blink > 0.6 ? 'half' : 'wide') : blink > 0.6 ? 'closed' : blink > 0.2 ? 'narrow' : f === 'sad' ? 'sad' : 'open';
  cface({ skin: K.gSkin, skinS: K.gSkinS, eye: f === 'creepy' ? '#a4aec4' : '#4a5890', browCol: K.gHair, lashes: 1, fringe: fr, eyes: ey, brows: f === 'sad' ? 'worried' : 'neutral',
    head: HC, eyeY: 262, eyeS: 1.14, eyeGap: 1.04, mouthY: 290, noseS: 0.7, pin: f === 'creepy',
    mouth: talk * 0.6, shape: f === 'creepy' ? 'creepy' : f === 'smile' ? 'smile' : f === 'sad' ? 'frown' : 'flat', look: f === 'sad' ? 0.25 : 0, blush: f !== 'creepy' });
  if (f === 'sad' && st._talk && talk > 0.05) for (const x of [108, 162]) { const ph = (t * 0.6 + x) % 1; D.shape([[x, 272 + ph * 30], [x + 1.6, 276 + ph * 30], [x, 278 + ph * 30], [x - 1.6, 276 + ph * 30]], '#cfeaff', { lw: 0.5 }); }
  // short wet bob with blunt bangs and two small ribbons
  const cap = [[74, 252], [72, 192], [92, 150], [135, 132], [178, 150], [198, 192], [196, 252], [182, 212], [135, 198], [88, 212]];
  const locks = [];
  for (let i = 0; i < 7; i++) { const x = 84 + i * 15.5; locks.push(lockP([x - 2, 162], [x + 16, 162], [x + 7 + (i - 3) * 1.2, 228 + (i % 2) * 3], (i - 3) * 0.6)); }
  locks.push(lockP([72, 200], [88, 190], [80, 292], -2), lockP([182, 190], [198, 200], [192, 292], 2));
  animeHair(cap, locks, K.gHair, '#151830', '#0c0d1c', { x: 135, y: 178, rx: 52, ry: 36, col: '#9fb0e0', a: 0.55 });
  for (const [x, s2] of [[82, -1], [188, 1]]) { D.shape([[x, 196], [x + s2 * 12, 186], [x + s2 * 12, 206]], '#b8324a'); D.shape([[x, 196], [x - s2 * 4, 186], [x - s2 * 4, 206]], '#b8324a'); }
  for (let i = 0; i < 5; i++) { const ph = (t * 0.5 + i * 0.37) % 1; const x = [92, 178, 124, 160, 104][i], y0 = [240, 236, 262, 250, 300][i]; D.shape([[x, y0 + ph * 60], [x + 2, y0 + 4 + ph * 60], [x, y0 + 6 + ph * 60], [x - 2, y0 + 4 + ph * 60]], K.water, { lw: 0.6 }); }
  c.restore();
}

// the one-eyed rabbit plushie (head centre 135,424 in close-up units): grubby white, one button eye,
// the other torn out with a dangling thread. Shared by the girl's close-up and the charm shot.
function plushie(t) {
  const earL = [[112, 400], [100, 350], [104, 330], [116, 336], [122, 396]], earR = [[150, 398], [160, 344], [170, 332], [176, 344], [160, 402]];
  for (const e of [earL, earR]) { D.shape(e, '#d9d4cc'); D.cel(e, '#a9a39a', -4, -3); }
  D.fill([[108, 390], [104, 352], [110, 344], [116, 390]], '#e8b9b9'); D.fill([[154, 392], [162, 352], [168, 346], [160, 394]], '#e8b9b9');
  const head = ellP(135, 424, 34, 30, 24);
  D.shape(head, '#ddd8d0'); D.cel(head, '#a9a39a', -6, -5); D.rim(head, RIM.col, RIM.dx, 0, RIM.a * 0.6);
  D.ell(120, 420, 4.2, 4.6, '#16121c', { line: false, n: 16 }); D.ell(118.8, 418.6, 1.2, 1.2, '#ffffff', { line: false });
  D.ell(150, 420, 5, 5.5, '#2a1f24', { line: false, n: 16 });            // the torn socket
  D.ink([[146, 415], [154, 425]], 0.8, '#5a4a50'); D.ink([[154, 415], [146, 425]], 0.8, '#5a4a50');
  const sw = Math.sin(t * 1.4) * 2;
  D.ink([[151, 424], [153 + sw * 0.5, 434], [150 + sw, 444]], 0.9, '#3a2e34');  // a dangling thread
  D.ell(135, 432, 3, 2.2, '#d98a98', { lw: 0.6 }); D.ink([[135, 434], [135, 438], [131, 440]], 0.7, '#6a5050'); D.ink([[135, 438], [139, 440]], 0.7, '#6a5050');
  D.ink([[112, 438], [118, 446]], 0.7, '#8a8278'); // a stitched seam
}

// ───────── wide-shot bodies (x = centre, y = top of head) ─────────
function girlBody(x, y, pose, t, frame = 0) { const _bg = D.bg; D.bg = false; try { girlBody_(x, y, pose, t, frame); } finally { D.bg = _bg; } }
function girlBody_(x, y, pose, t, frame = 0) {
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
  // the one-eyed rabbit plushie on her lap
  D.shape([[x - 4.5, y + 26], [x - 5.5, y + 18], [x - 3.5, y + 17], [x - 2.5, y + 26]], '#d9d4cc', { lw: 0.5 });
  D.shape([[x + 2.5, y + 26], [x + 4, y + 18], [x + 6, y + 18.5], [x + 4.5, y + 26]], '#d9d4cc', { lw: 0.5 });
  D.ell(x, y + 30, 6, 5, '#ddd8d0', { lw: 0.6, n: 16 }); D.ell(x - 2.2, y + 29.5, 0.7, 0.8, '#16121c', { line: false }); D.ell(x + 2.2, y + 29.5, 0.8, 0.8, '#3a2a30', { line: false });
  D.ell(x - 7, y + 33, 2, 2, K.gSkin, { lw: 0.5 }); D.ell(x + 7, y + 33, 2, 2, K.gSkin, { lw: 0.5 });
  D.shape([[x - 8, y + 8], [x - 6, y + 2], [x, y], [x + 6, y + 2], [x + 8, y + 8], [x + 8, y + 28], [x + 5, y + 26], [x - 5, y + 26], [x - 8, y + 28]], K.gHair, { lw: 0.7 });
  D.ell(x, y + 12, 6.6, 6.8, K.gSkin, { lw: 0.6 });
  D.shape([[x - 8, y + 6], [x - 11, y + 3], [x - 11, y + 9]], '#b8324a', { lw: 0.4 }); D.shape([[x + 8, y + 6], [x + 11, y + 3], [x + 11, y + 9]], '#b8324a', { lw: 0.4 });
  D.shape([[x - 6.5, y + 7], [x, y + 4], [x + 6.5, y + 7], [x + 6, y + 11], [x - 6, y + 11]], K.gHair, { lw: 0.5 });
  D.fill([[x + 1, y + 7], [x + 6.6, y + 9], [x + 6, y + 15], [x + 3, y + 18.5], [x + 4.5, y + 12]], K.gSkinS); // soft shade on the far cheek
  D.light(ellP(x - 3.6, y + 16, 1.6, 0.8, 10), '#ff8a9a', 0.35); D.light(ellP(x + 3.6, y + 16, 1.6, 0.8, 10), '#ff8a9a', 0.35);
  D.ink([[x - 1, y + 17.6], [x, y + 18], [x + 1, y + 17.6]], 0.45, '#6a3a44');
  D.ink([[x - 3.8, y + 11.6], [x - 1.4, y + 11.4]], 0.45, '#2a2440'); D.ink([[x + 1.4, y + 11.4], [x + 3.8, y + 11.6]], 0.45, '#2a2440');
  D.ell(x - 2.5, y + 13.5, 1.3, 1.6, '#2a3050', { line: false }); D.ell(x + 2.5, y + 13.5, 1.3, 1.6, '#2a3050', { line: false });
  D.ell(x - 2.9, y + 13, 0.4, 0.4, '#ffffff', { line: false }); D.ell(x + 2.1, y + 13, 0.4, 0.4, '#ffffff', { line: false });
}
function youSitBody(x, y, t) { const _bg = D.bg; D.bg = false; try { youSitBody_(x, y, t); } finally { D.bg = _bg; } }
function youSitBody_(x, y, t) {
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
function youBackBody(x, y, t, pose = 'walk', sc = 1) { const _bg = D.bg; D.bg = false; try { youBackBody_(x, y, t, pose, sc); } finally { D.bg = _bg; } }
function youBackBody_(x, y, t, pose = 'walk', sc = 1) {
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
function eliasDeskBody(x, y, t, talk, blink, st) { const _bg = D.bg; D.bg = false; try { eliasDeskBody_(x, y, t, talk, blink, st); } finally { D.bg = _bg; } }
function eliasDeskBody_(x, y, t, talk, blink, st) {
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
  if (talk > 0.12 && VIS !== 'M') { const h = 0.8 + 2.6 * clamp(talk), w = VIS === 'O' ? 1.8 : 3; D.shape([[x - w, y + 40], [x + w, y + 40], [x + w * 0.6, y + 40 + h], [x - w * 0.6, y + 40 + h]], '#5a2030', { lw: 0.5 }); }
  else D.ink([[x - 4, y + 40], [x, y + 41.5], [x + 4, y + 39.5]], 0.8);
}

// the woman waiting on the platform: an adult, long dark hair, an old-fashioned pale dress, an open umbrella
// x = centre, y = top of head, sc = scale (1 ≈ adult seen at the far end of the platform)
function motherBody(x, y, t, pose = 'wait', sc = 1) { const _bg = D.bg; D.bg = false; try { motherBody_(x, y, t, pose, sc); } finally { D.bg = _bg; } }
function motherBody_(x, y, t, pose, sc) {
  const c = D.ctx; c.save(); c.translate(x, y); c.scale(sc, sc);
  const sw = Math.sin(t * 1.1) * 0.6;
  // dress: long, flared, pale blue-grey with a darker hem
  const dress = [[-7, 18], [7, 18], [10, 40], [15, 70], [-15, 70], [-10, 40]];
  D.shape(dress, '#b9c4d6', { lw: 0.6 }); D.cel(dress, '#8996ad', -3, -1);
  D.shape([[-15, 66], [15, 66], [15.5, 70], [-15.5, 70]], '#7d88a0', { lw: 0.4, smooth: false });
  D.ell(-4, 71.5, 2.6, 1.4, '#3a2e34', { lw: 0.4 }); D.ell(4, 71.5, 2.6, 1.4, '#3a2e34', { lw: 0.4 });
  // long hair down her back, behind the shoulders
  D.shape([[-7, 2], [7, 2], [9, 14], [8, 34], [-8, 34], [-9, 14]], '#2a2230', { lw: 0.6 });
  // arms
  if (pose === 'hug') {
    D.shape([[-8, 19], [-5, 19], [-2, 34], [-6, 36]], '#b9c4d6', { lw: 0.5 }); D.shape([[8, 19], [5, 19], [3, 34], [7, 36]], '#b9c4d6', { lw: 0.5 });
  } else if (pose === 'wave') {
    const wv = Math.sin(t * 7) * 2.5;
    D.shape([[-8, 19], [-5, 19], [-6, 38], [-9, 38]], '#b9c4d6', { lw: 0.5 }); D.ell(-7.5, 39.5, 1.6, 1.8, '#efe0d6', { lw: 0.4 });
    D.shape([[8, 19], [5, 20], [9 + wv, 6], [12 + wv, 7]], '#b9c4d6', { lw: 0.5 }); D.ell(11 + wv, 4.5, 1.7, 1.9, '#efe0d6', { lw: 0.4 });
  } else {
    D.shape([[-8, 19], [-5, 19], [-6, 38], [-9, 38]], '#b9c4d6', { lw: 0.5 }); D.ell(-7.5, 39.5, 1.6, 1.8, '#efe0d6', { lw: 0.4 });
    D.shape([[8, 19], [5, 19], [4, 30], [7, 31]], '#b9c4d6', { lw: 0.5 });
  }
  // head + face
  D.shape([[-3, 13], [3, 13], [3, 19], [-3, 19]], '#d8c4ba', { lw: 0.4, smooth: false });
  D.ell(0, 8, 5.6, 6.6, '#efe0d6', { lw: 0.6 });
  D.shape([[-6.5, 8], [-5.5, 1], [0, -1.5], [5.5, 1], [6.5, 8], [4, 4], [0, 3], [-4, 4]], '#2a2230', { lw: 0.5 });
  D.ell(-2.2, 9, 0.9, 1.1, '#2a2440', { line: false }); D.ell(2.2, 9, 0.9, 1.1, '#2a2440', { line: false });
  D.ink([[-1.5, 12.6], [0, 13.2], [1.5, 12.6]], 0.45, '#8a4a50');
  D.light(ellP(-2.8, 11.2, 1.3, 0.6, 10), '#ff9aa0', 0.3); D.light(ellP(2.8, 11.2, 1.3, 0.6, 10), '#ff9aa0', 0.3);
  // the umbrella: held over her even though it isn't raining
  if (pose !== 'hug') {
    const ux = 7, uy = -6 + sw;
    D.ink([[7, 30], [ux + 1, uy]], 0.8, '#3a2a20');
    const can = [[ux - 18, uy + 4], [ux - 12, uy - 6], [ux + 1, uy - 10], [ux + 14, uy - 6], [ux + 20, uy + 4], [ux + 13, uy + 1.5], [ux + 7, uy + 4], [ux + 1, uy + 1.5], [ux - 5, uy + 4], [ux - 11, uy + 1.5]];
    D.shape(can, '#7a1f2c', { lw: 0.6 }); D.cel(can, '#4e1019', 4, 1);
  }
  c.restore();
}
