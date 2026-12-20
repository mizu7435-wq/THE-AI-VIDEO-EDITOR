// Cartoon characters: wide-shot bodies and big close-up faces, all hand-drawn style.
'use strict';
const K = {
  // you
  skin: '#c98a64', skinS: '#9a5f45', hair: '#2a1e1c', hairH: '#4a3631', hood: '#46557a', hoodS: '#313c5a', hoodH: '#5a6b96', str: '#f2a65a', jeans: '#2f3f63', shoe: '#eeeae3',
  // Elias
  eSkin: '#f4dfcf', eSkinS: '#d5b3a1', eHair: '#eef1f7', eHairS: '#b9c3d8', eEye: '#6fd0ff', suit: '#22243a', suitH: '#33364f', shirt: '#f1f2f7', tie: '#151522', coat: '#cfb183', coatS: '#a0845b', coatH: '#e3cc9f', band: '#f4efe2', bandL: '#cbbfa6',
  // girl
  gSkin: '#ecdcd3', gSkinS: '#c8b0aa', gHair: '#20233a', gHairH: '#3d4566', dress: '#7f92b3', dressS: '#5e6f8f', cardi: '#8c3f4f', cardiS: '#652b3a', sock: '#e9e5de', gShoe: '#b03634', bag: '#c99d6d', bagS: '#9c7651', water: '#a9dcff',
};

// ───────── shared cartoon face (close-up, centred at x=135) ─────────
// o: {skin, skinS, eye, eyes:'open|smile|wide|narrow|sad|closed|half', brows:'neutral|angry|worried|raised|smug', mouth:0..1, shape:'smile|flat|frown|grin|shout|o|smirk', look, blush, sweat, money, browCol, lashes}
function cface(o) {
  const cx = 135;
  // ears + head
  D.ell(84, 252, 8, 14, o.skin); D.ell(186, 252, 8, 14, o.skin);
  D.shadow(ellP(85, 254, 4, 7), '#5a2f2a', 0.3);
  D.shape([[88, 192], [182, 192], [187, 236], [182, 268], [168, 294], [150, 310], [135, 315], [120, 310], [102, 294], [88, 268], [83, 236]], o.skin, { lw: 1.4 });
  // far-side cheek shadow + jaw shade
  D.shadow([[170, 210], [186, 236], [181, 268], [166, 293], [150, 308], [160, 280], [172, 246]], '#4a2a3a', 0.22);
  if (o.blush) { D.light(ellP(108, 278, 10, 5), '#ff8a8a', 0.35); D.light(ellP(162, 278, 10, 5), '#ff8a8a', 0.35); }
  const eye = (ex, side) => {
    const ey = 250, s = o.eyes;
    if (s === 'smile' || s === 'closed') {
      const up = s === 'smile' ? -6 : 3;
      D.ink([[ex - 12, ey + 2], [ex, ey + 2 + up], [ex + 12, ey + 2]], 2.2);
      if (o.lashes) D.ink([[ex + side * 12, ey + 2], [ex + side * 16, ey - 1]], 1.6);
      return;
    }
    const h = s === 'wide' ? 12 : s === 'narrow' ? 5.5 : s === 'half' ? 7 : s === 'sad' ? 8 : 9.5;
    const w = 13;
    const top = s === 'sad' ? [[ex - w, ey], [ex - 4, ey - h + 1 + side * 2], [ex + 5, ey - h + 1 - side * 2], [ex + w, ey]] : [[ex - w, ey + 1], [ex - 4, ey - h], [ex + 5, ey - h], [ex + w, ey + 1]];
    const bot = [[ex + w, ey + 1], [ex + 4, ey + h * 0.75], [ex - 5, ey + h * 0.75]];
    D.fill([...top, ...bot], '#fbf8f4', { wob: 0.15 });
    // iris + pupil, clipped to the eye
    const c = D.ctx; c.save(); D.path([...top, ...bot], true, true, 0.0); c.clip();
    const ix = ex + (o.look || 0) * 5, ir = s === 'wide' ? 5.2 : 7;
    D.ell(ix, ey + 1, ir, ir + 1, o.eye, { line: false, wob: 0.05 });
    D.ell(ix, ey + 1, ir, ir + 1, null, { lw: 0.9, wob: 0.05 });
    if (o.money) { D.ell(ix, ey + 1, ir - 1, ir, '#ffd23c', { line: false }); D.text('$', ix, ey + 2, '#7a5600', 9); }
    else D.ell(ix, ey + 1.5, ir * 0.48, ir * 0.55, '#120f1c', { line: false, wob: 0.05 });
    D.ell(ix - 2.4, ey - 2.4, 1.9, 1.9, '#ffffff', { line: false, wob: 0.05 });
    D.shadow([[ex - w - 2, ey - h - 4], [ex + w + 2, ey - h - 4], [ex + w, ey - h + 3], [ex - w, ey - h + 3]], '#2a1838', 0.35, { smooth: false });
    c.restore();
    // heavy upper lid line + lash flick
    D.ink(top, 2.6);
    D.ink([[ex + side * w, ey + 1], [ex + side * (w + 4), ey - 3]], 2.0);
    D.ink([[ex - 6, ey + h * 0.8 + 1], [ex + 5, ey + h * 0.8 + 1]], 0.8, '#5a3a48');
  };
  eye(111, -1); eye(159, 1);
  // brows
  const B = o.brows || 'neutral', bc = o.browCol || INK;
  const brow = (bx, side) => {
    const y = B === 'raised' ? 224 : 230;
    const tilt = B === 'angry' ? 7 : B === 'worried' ? -6 : B === 'smug' ? (side > 0 ? -3 : 2) : 0;
    const inner = [bx - side * 12, y + tilt], outer = [bx + side * 13, y - 2 - (B === 'raised' ? 2 : 0)];
    D.ink([outer, [bx, y - 3 + tilt * 0.3], inner], 3.4, bc);
  };
  brow(111, -1); brow(159, 1);
  // nose
  D.ink([[137, 258], [140, 272], [134, 275]], 1.3, '#6a3f3a');
  // mouth
  const m = clamp(o.mouth || 0), shp = o.shape || 'flat', my = 293;
  if (m > 0.1 || shp === 'shout' || shp === 'o') {
    const w = shp === 'o' ? 6 + m * 2 : shp === 'shout' ? 16 + m * 3 : 9 + m * 3;
    const h = shp === 'shout' ? 9 + m * 9 : shp === 'o' ? 5 + m * 3 : 2 + m * 8;
    const pts = [[cx - w, my], [cx, my - 1.5], [cx + w, my], [cx + w * 0.6, my + h], [cx, my + h + 1.5], [cx - w * 0.6, my + h]];
    D.shape(pts, '#4a1d2a', { lw: 1.4 });
    if (h > 5) D.fill([[cx - w * 0.8, my + 0.5], [cx + w * 0.8, my + 0.5], [cx + w * 0.6, my + 3], [cx - w * 0.6, my + 3]], '#fbf6f2', { wob: 0.1 });
    if (h > 8) D.fill(ellP(cx, my + h - 1, w * 0.45, 2.2), '#d0606e', { wob: 0.1 });
  } else if (shp === 'smile' || shp === 'grin' || shp === 'smirk') {
    if (shp === 'grin') { D.shape([[cx - 15, my - 2], [cx + 15, my - 2], [cx + 9, my + 7], [cx - 9, my + 7]], '#fbf6f2', { lw: 1.4 }); D.ink([[cx - 13, my + 1], [cx + 13, my + 1]], 0.8); }
    else if (shp === 'smirk') D.ink([[cx - 10, my + 1], [cx, my + 3], [cx + 9, my], [cx + 13, my - 4]], 1.8);
    else D.ink([[cx - 11, my - 1], [cx, my + 4], [cx + 11, my - 1]], 1.8);
  } else if (shp === 'frown') D.ink([[cx - 9, my + 3], [cx, my - 1], [cx + 9, my + 3]], 1.8);
  else D.ink([[cx - 8, my + 1], [cx + 8, my + 1]], 1.8);
  if (o.sweat) D.shape([[188, 206], [192, 216], [188, 222], [184, 216]], '#bfe6ff', { lw: 0.9 });
}

// ───────── close-ups ─────────
function cuElias(st, talk, blink, t) {
  // coat over the shoulders
  D.shape([[-6, 480], [8, 400], [40, 360], [96, 338], [174, 338], [230, 360], [262, 400], [276, 480]], K.coat);
  D.shadow([[-6, 480], [8, 400], [40, 360], [56, 384], [34, 480]], '#3a2a10', 0.25);
  D.shadow([[276, 480], [262, 400], [230, 360], [214, 384], [236, 480]], '#3a2a10', 0.3);
  D.shape([[68, 480], [80, 366], [190, 366], [202, 480]], K.suit);
  D.shape([[112, 340], [158, 340], [146, 432], [124, 432]], K.shirt);
  D.shape([[129, 346], [141, 346], [144, 418], [135, 432], [126, 418]], K.tie);
  D.shape([[112, 340], [84, 360], [120, 452]], K.suitH);
  D.shape([[158, 340], [186, 360], [150, 452]], K.suitH);
  D.shape([[38, 362], [92, 314], [114, 346], [72, 402]], K.coatH);
  D.shape([[232, 362], [178, 314], [156, 346], [198, 402]], K.coatH);
  // neck + bandages
  D.shape([[116, 296], [154, 296], [156, 346], [114, 346]], K.eSkinS, { lw: 1 });
  D.shape([[110, 312], [160, 312], [161, 336], [109, 336]], K.band);
  for (const y of [318, 324, 330]) D.ink([[111, y], [135, y + 1.5], [159, y]], 0.8, K.bandL);
  D.shape([[150, 332], [158, 332], [164, 350], [155, 347]], K.band, { lw: 0.9 });
  // long hair behind, ponytail over his shoulder
  D.shape([[72, 196], [64, 300], [78, 342], [98, 330], [94, 220]], K.eHairS);
  D.shape([[198, 196], [206, 282], [196, 330], [178, 334], [184, 220]], K.eHairS);
  const sway = Math.sin(t * 1.3) * 2;
  D.shape([[184, 300], [198, 316], [204 + sway, 380], [201 + sway, 440], [193 + sway, 474], [186 + sway, 432], [188, 380], [180, 330]], K.eHair);
  D.ink([[192, 334], [196 + sway, 400], [194 + sway, 450]], 0.9, K.eHairS);
  D.rect(181, 324, 14, 7, '#2b2c3c', { r: 2 });
  const f = st.face || 'smile';
  cface({ skin: K.eSkin, skinS: K.eSkinS, eye: K.eEye, browCol: '#7d879e', lashes: 1,
    eyes: blink ? 'closed' : f === 'open' ? 'half' : 'smile', brows: f === 'open' ? 'smug' : 'neutral',
    mouth: talk, shape: talk > 0.1 ? 'flat' : f === 'open' ? 'smirk' : 'smile', look: f === 'open' ? -0.25 : 0 });
  // fringe: soft side-swept locks
  D.shape([[78, 240], [74, 186], [92, 150], [124, 130], [160, 130], [192, 150], [202, 188], [200, 244], [195, 212], [180, 194], [152, 186], [124, 192], [106, 208], [94, 232], [86, 248]], K.eHair, { lw: 1.4 });
  D.light([[100, 150], [150, 136], [172, 146], [122, 160]], '#ffffff', 0.7);
  D.ink([[130, 146], [124, 196]], 0.9, K.eHairS); D.ink([[164, 146], [168, 204]], 0.9, K.eHairS); D.ink([[96, 196], [86, 262]], 1.0, K.eHairS); D.ink([[186, 206], [192, 258]], 1.0, K.eHairS);
  D.ink([[120, 200], [113, 236], [110, 262]], 1.6, K.eHairS);
  if (st.lean) {
    D.shape([[26, 480], [52, 420], [86, 402], [102, 410], [98, 440], [70, 480]], K.suit);
    D.shape([[84, 392], [112, 394], [114, 414], [86, 416]], K.eSkin);
    D.shape([[82, 408], [102, 408], [102, 420], [82, 420]], K.band);
  }
}

function cuYou(st, talk, blink, t) {
  const f = st.face || 'neutral';
  D.shape([[-6, 480], [6, 410], [46, 362], [100, 344], [170, 344], [224, 362], [264, 410], [276, 480]], K.hood);
  D.shadow([[-6, 480], [6, 410], [46, 362], [62, 392], [36, 480]], '#101530', 0.3);
  D.shape([[74, 350], [196, 350], [180, 386], [90, 386]], K.hoodH);
  D.shape([[96, 358], [174, 358], [162, 376], [108, 376]], K.hoodS);
  D.ink([[118, 376], [116, 420]], 2.2, K.str); D.ink([[152, 376], [154, 420]], 2.2, K.str);
  D.shape([[116, 298], [154, 298], [156, 352], [114, 352]], K.skinS, { lw: 1 });
  const map = {
    neutral: { eyes: 'open', brows: 'neutral', shape: 'flat' },
    confused: { eyes: 'open', brows: 'raised', shape: 'o' },
    angry: { eyes: 'narrow', brows: 'angry', shape: 'shout' },
    scared: { eyes: 'wide', brows: 'worried', shape: 'o', sweat: 1 },
    greedy: { eyes: 'open', brows: 'raised', shape: 'grin', money: 1 },
  }[f] || {};
  cface({ skin: K.skin, skinS: K.skinS, eye: '#5b3a2a', eyes: blink && f !== 'angry' ? 'closed' : map.eyes, brows: map.brows, mouth: talk, shape: talk > 0.12 && f !== 'angry' ? 'flat' : map.shape, sweat: map.sweat, money: map.money });
  // messy hair
  D.shape([[80, 252], [72, 200], [80, 160], [96, 134], [128, 118], [168, 122], [194, 140], [206, 176], [200, 238], [190, 212], [184, 192], [172, 208], [162, 184], [148, 206], [136, 180], [124, 208], [110, 186], [98, 212], [90, 198], [88, 238]], K.hair, { lw: 1.4 });
  D.shape([[96, 136], [80, 116], [112, 124]], K.hair); D.shape([[148, 122], [160, 100], [172, 126]], K.hair); D.shape([[186, 138], [212, 128], [198, 162]], K.hair);
  D.ink([[110, 140], [140, 128]], 1.2, K.hairH); D.ink([[152, 132], [182, 146]], 1.2, K.hairH);
  if (f === 'angry') for (let i = 0; i < 3; i++) D.ink([[204 + i * 7, 146], [212 + i * 7, 168]], 2.4, '#ff5a5a');
  if (f === 'greedy') { const k = (Math.sin(t * 8) + 1) / 2; D.text('$', 206, 168 + k * 4, '#ffd23c', 18, { stroke: INK, sw: 2 }); D.text('$', 62, 196 - k * 4, '#ffd23c', 14, { stroke: INK, sw: 2 }); }
  if (f === 'scared') D.ink([[64, 180], [58, 190]], 1.5);
}

function cuGirl(st, talk, blink, t) {
  const f = st.face || 'neutral';
  D.shape([[66, 180], [58, 330], [70, 420], [94, 440], [100, 300], [96, 200]], K.gHair);
  D.shape([[204, 180], [212, 330], [200, 420], [176, 440], [170, 300], [174, 200]], K.gHair);
  D.shape([[18, 480], [30, 372], [80, 336], [190, 336], [240, 372], [252, 480]], K.cardi);
  D.shape([[96, 336], [174, 336], [166, 480], [104, 480]], K.dress);
  D.shadow([[96, 336], [118, 336], [112, 480], [100, 480]], '#200818', 0.35); D.shadow([[152, 336], [174, 336], [170, 480], [158, 480]], '#200818', 0.35);
  D.shape([[116, 332], [154, 332], [150, 346], [120, 346]], '#ede8e1');
  D.shape([[96, 428], [110, 420], [160, 420], [174, 428], [174, 486], [96, 486]], K.bag);
  D.shadow([[150, 432], [174, 428], [174, 486], [150, 486]], '#3a2410', 0.3);
  D.ink([[100, 434], [170, 434]], 0.9, K.bagS);
  D.ell(98, 446, 10, 8, K.gSkin); D.ell(172, 446, 10, 8, K.gSkin);
  D.shape([[120, 298], [150, 298], [151, 338], [119, 338]], K.gSkinS, { lw: 1 });
  cface({ skin: K.gSkin, skinS: K.gSkinS, eye: '#2a3050', browCol: K.gHair, lashes: 1, eyes: blink ? 'closed' : f === 'sad' ? 'sad' : 'open', brows: f === 'sad' ? 'worried' : 'neutral',
    mouth: talk * 0.7, shape: f === 'smile' ? 'smile' : f === 'sad' ? 'frown' : 'flat', look: f === 'sad' ? 0.25 : 0 });
  // wet fringe in clumps
  D.shape([[74, 252], [72, 190], [90, 150], [122, 132], [150, 132], [182, 150], [198, 190], [196, 252], [190, 228], [182, 220], [174, 230], [166, 218], [156, 230], [146, 218], [136, 232], [126, 218], [116, 230], [106, 218], [96, 230], [88, 222], [82, 236]], K.gHair, { lw: 1.4 });
  D.light([[98, 152], [130, 140], [150, 142], [116, 156]], '#9fb0e0', 0.45);
  D.ink([[126, 226], [122, 250], [119, 268]], 2.2, K.gHair);
  for (let i = 0; i < 5; i++) { const ph = (t * 0.5 + i * 0.37) % 1; const x = [92, 178, 124, 160, 104][i], y0 = [240, 236, 262, 250, 300][i]; D.shape([[x, y0 + ph * 60], [x + 2, y0 + 4 + ph * 60], [x, y0 + 6 + ph * 60], [x - 2, y0 + 4 + ph * 60]], K.water, { lw: 0.6 }); }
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
