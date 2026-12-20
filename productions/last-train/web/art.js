// Characters: full-body sprites (world scale) and close-up portraits. All pixel art, drawn in code.
'use strict';

const PAL = {
  out: '#0d0c14',
  // you
  skin: '#c98c63', skinS: '#a86c4a', skinH: '#e0a77c',
  hair: '#221816', hairH: '#3d2b25',
  hood: '#363b49', hoodS: '#262a35', hoodH: '#4a5164', string: '#e0874a',
  jeans: '#38496a', jeansS: '#2a3752', shoe: '#e9e6df', shoeS: '#b4b0a8',
  // Elias
  eSkin: '#f1dccb', eSkinS: '#d7b8a4', eHair: '#e4e8f0', eHairS: '#a9b3c6', eHairD: '#7d879b', eEye: '#8fd8ff',
  suit: '#17181f', suitH: '#2a2c38', shirt: '#e9eaf0', shirtS: '#b9bccb', coat: '#bda37a', coatS: '#8d7656', coatH: '#d6c096', band: '#ece6d6', bandS: '#c6bda8',
  // girl
  gSkin: '#e3d3cb', gSkinS: '#c2adaa', gHair: '#1b1c2a', gHairH: '#33384e', dress: '#6d7d96', dressS: '#525f75', cardi: '#7c3a47', cardiS: '#5c2834',
  sock: '#d9d6d0', gShoe: '#8f2a2c', bag: '#b8916a', bagS: '#8d6b4c', bagH: '#d2ad86', water: '#9fd6ff',
};

const SPR = new Map();
function sprite(key, w, h, draw, ol = true) {
  if (SPR.has(key)) return SPR.get(key);
  const [c, x] = mk(w, h);
  draw(new P(x), x);
  const s = ol ? outline(c) : c;
  SPR.set(key, s);
  return s;
}

// ───────── GIRL (world scale, ~70 px tall) ─────────
function girlStand(frame = 0) {
  return sprite('girl-stand-' + frame, 30, 72, (p) => {
    const cx = 15;
    // legs (walk frames 0..3)
    const lo = [0, 2, 0, -2][frame % 4];
    p.r(cx - 5 + lo, 52, 3, 13, PAL.gSkin); p.r(cx + 2 - lo, 52, 3, 13, PAL.gSkin);
    p.r(cx - 5 + lo, 60, 3, 6, PAL.sock); p.r(cx + 2 - lo, 60, 3, 6, PAL.sock);
    p.r(cx - 6 + lo, 66, 5, 4, PAL.gShoe); p.r(cx + 2 - lo, 66, 5, 4, PAL.gShoe);
    p.p(cx - 5 + lo, 66, '#c9585a'); p.p(cx + 3 - lo, 66, '#c9585a');
    // dress
    p.poly([[cx - 7, 30], [cx + 7, 30], [cx + 10, 54], [cx - 10, 54]], PAL.dress);
    p.r(cx - 10, 52, 20, 2, PAL.dressS);
    p.r(cx - 3, 32, 1, 20, PAL.dressS);
    // cardigan
    p.poly([[cx - 8, 28], [cx - 3, 28], [cx - 4, 46], [cx - 9, 46]], PAL.cardi);
    p.poly([[cx + 3, 28], [cx + 8, 28], [cx + 9, 46], [cx + 4, 46]], PAL.cardi);
    p.r(cx - 9, 44, 5, 2, PAL.cardiS); p.r(cx + 4, 44, 5, 2, PAL.cardiS);
    // arms + paper bag held at chest
    p.r(cx - 10, 29, 3, 12, PAL.cardi); p.r(cx + 7, 29, 3, 12, PAL.cardi);
    p.r(cx - 6, 33, 12, 11, PAL.bag); p.r(cx - 6, 33, 12, 2, PAL.bagH); p.r(cx + 3, 35, 3, 9, PAL.bagS);
    p.r(cx - 7, 38, 3, 3, PAL.gSkin); p.r(cx + 4, 38, 3, 3, PAL.gSkin);
    // head
    p.r(cx - 1, 25, 3, 4, PAL.gSkinS);
    p.ell(cx, 17, 7, 8, PAL.gSkin);
    // wet hair: long, clinging, bangs over eyes
    p.poly([[cx - 9, 12], [cx - 6, 6], [cx, 4], [cx + 6, 6], [cx + 9, 12], [cx + 9, 32], [cx + 6, 30], [cx + 6, 18], [cx - 6, 18], [cx - 6, 30], [cx - 9, 32]], PAL.gHair);
    p.poly([[cx - 7, 9], [cx + 7, 9], [cx + 7, 15], [cx + 4, 14], [cx + 2, 16], [cx, 14], [cx - 3, 16], [cx - 5, 14], [cx - 7, 15]], PAL.gHair);
    p.r(cx - 4, 6, 4, 1, PAL.gHairH); p.r(cx - 8, 20, 1, 8, PAL.gHairH);
    // eyes peeking under bangs
    p.r(cx - 4, 17, 2, 2, '#121218'); p.r(cx + 2, 17, 2, 2, '#121218');
    p.p(cx - 3, 17, '#cfe6ff');
    p.r(cx - 1, 22, 2, 1, '#b48c88');
  });
}
function girlSit() {
  return sprite('girl-sit', 30, 56, (p) => {
    const cx = 15;
    // lower legs hanging from seat edge
    p.r(cx - 5, 40, 3, 10, PAL.gSkin); p.r(cx + 2, 40, 3, 10, PAL.gSkin);
    p.r(cx - 5, 45, 3, 5, PAL.sock); p.r(cx + 2, 45, 3, 5, PAL.sock);
    p.r(cx - 6, 50, 5, 4, PAL.gShoe); p.r(cx + 2, 50, 5, 4, PAL.gShoe);
    p.p(cx - 5, 50, '#c9585a'); p.p(cx + 3, 50, '#c9585a');
    // lap / dress
    p.poly([[cx - 8, 28], [cx + 8, 28], [cx + 10, 41], [cx - 10, 41]], PAL.dress);
    p.r(cx - 10, 39, 20, 2, PAL.dressS);
    p.poly([[cx - 8, 22], [cx - 3, 22], [cx - 4, 34], [cx - 9, 34]], PAL.cardi);
    p.poly([[cx + 3, 22], [cx + 8, 22], [cx + 9, 34], [cx + 4, 34]], PAL.cardi);
    p.r(cx - 10, 22, 3, 12, PAL.cardi); p.r(cx + 7, 22, 3, 12, PAL.cardi);
    // bag on lap
    p.r(cx - 6, 27, 12, 10, PAL.bag); p.r(cx - 6, 27, 12, 2, PAL.bagH); p.r(cx + 3, 29, 3, 8, PAL.bagS);
    p.r(cx - 7, 32, 3, 3, PAL.gSkin); p.r(cx + 4, 32, 3, 3, PAL.gSkin);
    p.r(cx - 1, 19, 3, 4, PAL.gSkinS);
    p.ell(cx, 11, 7, 8, PAL.gSkin);
    p.poly([[cx - 9, 6], [cx - 6, 0], [cx, -1], [cx + 6, 0], [cx + 9, 6], [cx + 9, 26], [cx + 6, 24], [cx + 6, 12], [cx - 6, 12], [cx - 6, 24], [cx - 9, 26]], PAL.gHair);
    p.poly([[cx - 7, 3], [cx + 7, 3], [cx + 7, 9], [cx + 4, 8], [cx + 2, 10], [cx, 8], [cx - 3, 10], [cx - 5, 8], [cx - 7, 9]], PAL.gHair);
    p.r(cx - 4, 0, 4, 1, PAL.gHairH);
    p.r(cx - 4, 11, 2, 2, '#121218'); p.r(cx + 2, 11, 2, 2, '#121218'); p.p(cx - 3, 11, '#cfe6ff');
    p.r(cx - 1, 16, 2, 1, '#b48c88');
  });
}

// ───────── YOU (world scale, ~96 px standing) ─────────
function youSit(pose = 'hands') {
  return sprite('you-sit-' + pose, 40, 88, (p) => {
    const cx = 20;
    // shoes + shins
    p.r(cx - 9, 58, 6, 22, PAL.jeans); p.r(cx + 3, 58, 6, 22, PAL.jeans); p.r(cx - 4, 58, 1, 22, PAL.jeansS);
    p.r(cx - 11, 79, 9, 5, PAL.shoe); p.r(cx + 2, 79, 9, 5, PAL.shoe); p.r(cx - 11, 83, 9, 1, PAL.shoeS); p.r(cx + 2, 83, 9, 1, PAL.shoeS);
    p.r(cx - 10, 58, 20, 2, PAL.jeansS);
    // thighs (foreshortened)
    p.r(cx - 10, 50, 20, 9, PAL.jeans); p.r(cx - 1, 50, 2, 9, PAL.jeansS);
    // hoodie torso
    p.poly([[cx - 11, 26], [cx + 11, 26], [cx + 12, 52], [cx - 12, 52]], PAL.hood);
    p.r(cx - 12, 47, 24, 5, PAL.hoodS); p.r(cx - 5, 40, 10, 7, PAL.hoodS); // pocket
    p.r(cx - 3, 27, 1, 9, PAL.string); p.r(cx + 2, 27, 1, 9, PAL.string);
    // arms
    p.r(cx - 15, 28, 5, 20, PAL.hood); p.r(cx + 10, 28, 5, 20, PAL.hood);
    p.r(cx - 15, 44, 5, 3, PAL.hoodS); p.r(cx + 10, 44, 5, 3, PAL.hoodS);
    if (pose === 'phone') { p.r(cx - 6, 44, 12, 5, PAL.skin); p.r(cx - 3, 39, 6, 8, '#1a1d26'); p.r(cx - 2, 40, 4, 5, '#8fd0ff'); }
    else { p.r(cx - 14, 48, 4, 4, PAL.skin); p.r(cx + 10, 48, 4, 4, PAL.skin); }
    // hood behind neck
    p.poly([[cx - 9, 22], [cx + 9, 22], [cx + 11, 28], [cx - 11, 28]], PAL.hoodH);
    // head
    p.r(cx - 3, 20, 6, 5, PAL.skinS);
    p.ell(cx, 12, 8, 10, PAL.skin);
    p.r(cx - 8, 13, 2, 4, PAL.skinS);
    // messy hair
    p.poly([[cx - 10, 10], [cx - 9, 3], [cx - 5, -1], [cx + 1, -2], [cx + 7, 0], [cx + 10, 4], [cx + 10, 11], [cx + 8, 8], [cx + 5, 6], [cx + 2, 8], [cx - 2, 6], [cx - 6, 9], [cx - 8, 13]], PAL.hair);
    p.r(cx - 4, 0, 5, 1, PAL.hairH); p.p(cx + 9, 2, PAL.hair); p.p(cx - 10, 4, PAL.hair);
    // face
    p.r(cx - 5, 12, 3, 2, '#1a1414'); p.r(cx + 2, 12, 3, 2, '#1a1414');
    p.r(cx - 5, 10, 3, 1, PAL.hair); p.r(cx + 2, 10, 3, 1, PAL.hair);
    p.r(cx - 1, 15, 2, 1, PAL.skinS); p.r(cx - 2, 18, 4, 1, '#7d4a3a');
  });
}
function youBack(frame = 0, pose = 'walk') {
  return sprite(`you-back-${pose}-${frame}`, 44, 104, (p) => {
    const cx = 22;
    const lo = pose === 'walk' ? [0, 3, 0, -3][frame % 4] : 0;
    const bob = pose === 'walk' ? [0, 1, 0, 1][frame % 4] : 0;
    // legs
    p.r(cx - 8 + lo, 62 + bob, 7, 34, PAL.jeans); p.r(cx + 1 - lo, 62 + bob, 7, 34, PAL.jeans); p.r(cx - 1, 62 + bob, 1, 12, PAL.jeansS);
    p.r(cx - 9 + lo, 95, 9, 6, PAL.shoe); p.r(cx + 1 - lo, 95, 9, 6, PAL.shoe); p.r(cx - 9 + lo, 100, 9, 1, PAL.shoeS); p.r(cx + 1 - lo, 100, 9, 1, PAL.shoeS);
    // hoodie
    p.poly([[cx - 13, 26 + bob], [cx + 13, 26 + bob], [cx + 14, 66 + bob], [cx - 14, 66 + bob]], PAL.hood);
    p.r(cx - 14, 60 + bob, 28, 6, PAL.hoodS);
    p.r(cx - 1, 30 + bob, 2, 28, PAL.hoodS);
    // arms
    const sw = pose === 'walk' ? [0, 2, 0, -2][frame % 4] : 0;
    p.r(cx - 18, 28 + bob - sw, 5, 30, PAL.hood); p.r(cx - 18, 56 + bob - sw, 5, 4, PAL.skin);
    if (pose === 'phone') { p.poly([[cx + 12, 28], [cx + 17, 28], [cx + 14, 12], [cx + 9, 14]], PAL.hood); p.r(cx + 7, 9, 5, 6, PAL.skin); p.r(cx + 8, 6, 3, 8, '#1a1d26'); }
    else { p.r(cx + 13, 28 + bob + sw, 5, 30, PAL.hood); p.r(cx + 13, 56 + bob + sw, 5, 4, PAL.skin); }
    // hood bunched at the back
    p.poly([[cx - 10, 20 + bob], [cx + 10, 20 + bob], [cx + 9, 34 + bob], [cx, 37 + bob], [cx - 9, 34 + bob]], PAL.hoodH);
    p.poly([[cx - 6, 24 + bob], [cx + 6, 24 + bob], [cx, 32 + bob]], PAL.hoodS);
    // head from behind
    p.ell(cx, 12 + bob, 9, 11, PAL.hair);
    p.poly([[cx - 10, 8 + bob], [cx - 7, 0 + bob], [cx - 2, -2 + bob], [cx + 4, -1 + bob], [cx + 9, 3 + bob], [cx + 11, 10 + bob], [cx + 9, 20 + bob], [cx - 9, 20 + bob]], PAL.hair);
    p.r(cx - 5, 1 + bob, 7, 1, PAL.hairH); p.r(cx - 7, 6 + bob, 2, 2, PAL.hairH);
    p.r(cx - 11, 11 + bob, 2, 4, PAL.skin); p.r(cx + 9, 11 + bob, 2, 4, PAL.skin);
  });
}

// ───────── ELIAS at the desk (office scale, head ~30 px) ─────────
function eliasDesk(blink = 0, talk = 0) {
  return sprite(`elias-desk-${blink}-${talk}`, 120, 150, (p) => {
    const cx = 60;
    // coat draped on shoulders: wide sand silhouette
    p.poly([[cx - 46, 70], [cx - 30, 58], [cx + 30, 58], [cx + 46, 70], [cx + 52, 150], [cx - 52, 150]], PAL.coat);
    p.poly([[cx - 52, 150], [cx - 46, 70], [cx - 40, 74], [cx - 42, 150]], PAL.coatS);
    p.poly([[cx + 52, 150], [cx + 46, 70], [cx + 40, 74], [cx + 42, 150]], PAL.coatS);
    p.r(cx - 44, 72, 4, 40, PAL.coatH);
    // suit body
    p.poly([[cx - 28, 62], [cx + 28, 62], [cx + 32, 150], [cx - 32, 150]], PAL.suit);
    // shirt + tie
    p.poly([[cx - 9, 60], [cx + 9, 60], [cx + 4, 96], [cx - 4, 96]], PAL.shirt);
    p.poly([[cx - 2, 64], [cx + 2, 64], [cx + 3, 92], [cx, 96], [cx - 3, 92]], '#101016');
    // lapels
    p.poly([[cx - 10, 60], [cx - 22, 64], [cx - 6, 100]], PAL.suitH);
    p.poly([[cx + 10, 60], [cx + 22, 64], [cx + 6, 100]], PAL.suitH);
    // coat collar (big, turned up)
    p.poly([[cx - 30, 58], [cx - 16, 50], [cx - 10, 62], [cx - 26, 72]], PAL.coatH);
    p.poly([[cx + 30, 58], [cx + 16, 50], [cx + 10, 62], [cx + 26, 72]], PAL.coatH);
    // neck + bandage wrap
    p.r(cx - 7, 44, 14, 16, PAL.eSkinS);
    p.r(cx - 8, 50, 16, 7, PAL.band); p.r(cx - 8, 52, 16, 1, PAL.bandS); p.r(cx - 8, 55, 16, 1, PAL.bandS);
    // forearms resting, hands laced, left wrist bandaged
    p.r(cx - 40, 128, 34, 12, PAL.suit); p.r(cx + 6, 128, 34, 12, PAL.suit);
    p.r(cx - 10, 125, 20, 13, PAL.eSkin); p.r(cx - 8, 129, 16, 2, PAL.eSkinS);
    p.r(cx - 14, 127, 5, 11, PAL.band); p.r(cx - 14, 130, 5, 1, PAL.bandS); p.r(cx - 14, 134, 5, 1, PAL.bandS);
    p.r(cx - 20, 126, 6, 13, PAL.shirt);
    // head
    p.ell(cx, 28, 15, 18, PAL.eSkin);
    p.poly([[cx - 13, 36], [cx - 6, 46], [cx, 48], [cx + 6, 46], [cx + 13, 36]], PAL.eSkin);
    p.r(cx - 13, 38, 3, 4, PAL.eSkinS); p.r(cx + 10, 38, 3, 4, PAL.eSkinS);
    // long silver hair: back mass, low tie draped over left shoulder
    p.poly([[cx - 18, 26], [cx - 18, 54], [cx - 12, 58], [cx - 12, 30]], PAL.eHairS);
    p.poly([[cx + 18, 26], [cx + 20, 52], [cx + 16, 70], [cx + 22, 96], [cx + 14, 98], [cx + 10, 66], [cx + 13, 30]], PAL.eHair);
    p.r(cx + 12, 64, 6, 3, '#202230'); // hair tie
    p.r(cx + 16, 72, 2, 20, PAL.eHairS);
    // top + bangs (side-swept, strands over the face)
    p.poly([[cx - 18, 30], [cx - 16, 14], [cx - 8, 7], [cx + 4, 6], [cx + 14, 10], [cx + 19, 22], [cx + 18, 34], [cx + 13, 22], [cx + 8, 26], [cx + 4, 19], [cx - 2, 27], [cx - 6, 20], [cx - 11, 30], [cx - 14, 24], [cx - 16, 40]], PAL.eHair);
    p.poly([[cx - 8, 10], [cx + 6, 9], [cx + 10, 14], [cx - 4, 14]], '#f7f9fc');
    p.line(cx - 15, 22, cx - 17, 42, PAL.eHairS); p.line(cx + 16, 22, cx + 17, 40, PAL.eHairS);
    p.line(cx + 2, 20, cx - 1, 33, PAL.eHairS);
    // eyes
    if (blink) { p.r(cx - 10, 31, 7, 1, '#3a3442'); p.r(cx + 3, 31, 7, 1, '#3a3442'); }
    else {
      // smiling half-lidded eyes
      p.r(cx - 10, 29, 7, 2, '#2a2433'); p.r(cx + 3, 29, 7, 2, '#2a2433');
      p.r(cx - 9, 31, 5, 2, PAL.eEye); p.r(cx + 4, 31, 5, 2, PAL.eEye);
      p.r(cx - 7, 31, 2, 2, '#2d5d84'); p.r(cx + 6, 31, 2, 2, '#2d5d84');
      p.p(cx - 9, 31, '#ffffff'); p.p(cx + 4, 31, '#ffffff');
    }
    p.r(cx - 10, 26, 6, 1, PAL.eHairD); p.r(cx + 4, 26, 6, 1, PAL.eHairD);
    p.r(cx, 36, 1, 2, PAL.eSkinS);
    // mouth: easy smile; opens with speech
    if (talk) { p.r(cx - 4, 41, 8, 3, '#7c3a43'); p.r(cx - 3, 41, 6, 1, '#f0e8ea'); }
    else { p.r(cx - 4, 41, 8, 1, '#8c4a4e'); p.p(cx - 5, 40, '#8c4a4e'); p.p(cx + 4, 40, '#8c4a4e'); }
  });
}
function eliasStand(frame = 0) {
  return sprite('elias-stand-' + frame, 60, 140, (p) => {
    const cx = 30;
    p.r(cx - 9, 84, 8, 48, PAL.suit); p.r(cx + 1, 84, 8, 48, PAL.suit);
    p.r(cx - 11, 130, 10, 5, '#0c0c10'); p.r(cx + 1, 130, 10, 5, '#0c0c10');
    p.poly([[cx - 22, 34], [cx + 22, 34], [cx + 28, 120], [cx + 16, 124], [cx, 88], [cx - 16, 124], [cx - 28, 120]], PAL.coat);
    p.poly([[cx - 14, 32], [cx + 14, 32], [cx + 15, 90], [cx - 15, 90]], PAL.suit);
    p.poly([[cx - 5, 32], [cx + 5, 32], [cx + 2, 54], [cx - 2, 54]], PAL.shirt);
    p.r(cx - 1, 36, 2, 18, '#101016');
    p.r(cx - 4, 22, 8, 10, PAL.eSkinS); p.r(cx - 5, 27, 10, 4, PAL.band);
    p.ell(cx, 14, 9, 11, PAL.eSkin);
    p.poly([[cx - 11, 16], [cx - 9, 5], [cx - 3, 1], [cx + 5, 1], [cx + 10, 6], [cx + 11, 18], [cx + 7, 11], [cx + 2, 14], [cx - 2, 9], [cx - 6, 15], [cx - 9, 22]], PAL.eHair);
    p.poly([[cx + 10, 14], [cx + 13, 30], [cx + 10, 52], [cx + 6, 50], [cx + 8, 28]], PAL.eHair);
    p.r(cx - 6, 15, 4, 1, '#2a2433'); p.r(cx + 2, 15, 4, 1, '#2a2433'); p.r(cx - 5, 16, 2, 1, PAL.eEye); p.r(cx + 3, 16, 2, 1, PAL.eEye);
    p.r(cx - 2, 21, 4, 1, '#8c4a4e');
  });
}

// ───────── CLOSE-UP PORTRAITS (fill the 270×480 frame) ─────────
// face(p, o): shared anime-pixel face. o = {skin, skinS, eye, eyes:'open|smile|wide|narrow|sad|closed', brows:'neutral|angry|worried|raised', mouth:0..1 open, mouthShape:'smile|flat|frown|grin|shout|o'}
function face(p, o) {
  const cx = 135;
  // head
  p.poly([[86, 196], [184, 196], [186, 246], [174, 284], [152, 308], [135, 314], [118, 308], [96, 284], [84, 246]], o.skin);
  p.poly([[96, 284], [118, 308], [135, 314], [135, 318], [116, 312], [92, 288]], o.skinS);
  p.ell(84, 252, 7, 13, o.skin); p.ell(186, 252, 7, 13, o.skin); p.ell(84, 254, 3, 7, o.skinS); p.ell(186, 254, 3, 7, o.skinS);
  // cheek shade on the far side
  p.poly([[176, 230], [186, 246], [174, 284], [160, 298], [170, 270]], o.skinS);
  if (o.blush) { p.dith(98, 270, 20, 6, '#e07f80', 0.5); p.dith(152, 270, 20, 6, '#e07f80', 0.5); }
  // eyes
  const E = (ex, flip) => {
    const ey = 248, w = 26;
    const x0 = ex - w / 2;
    const s = o.eyes;
    if (s === 'smile' || s === 'closed') {
      const up = s === 'smile' ? -1 : 0.5;
      for (let i = 0; i < w; i++) { const k = (i / (w - 1)) * 2 - 1; const yy = ey + 2 + Math.round(up * 5 * (1 - k * k)); p.r(x0 + i, yy, 1, 3, '#231d2a'); }
      return;
    }
    let h = s === 'wide' ? 22 : s === 'narrow' ? 12 : s === 'sad' ? 14 : 17;
    const top = ey - h / 2;
    // white
    p.r(x0 + 1, top, w - 2, h, '#f4f1f4');
    // iris
    const iw = s === 'wide' ? 10 : 14, ih = Math.min(h, s === 'wide' ? 12 : 18);
    const ix = ex - iw / 2 + (o.look || 0) * 3;
    p.r(ix, top + (s === 'wide' ? (h - ih) / 2 : 0), iw, ih, o.eye);
    p.r(ix, top + (s === 'wide' ? (h - ih) / 2 : 0), iw, 3, mix(o.eye, '#000000', 0.45));
    p.r(ix + iw / 2 - 2, top + (s === 'wide' ? (h - ih) / 2 + 3 : 4), 4, Math.max(3, ih - 8), '#120f18');
    if (o.money) { p.r(ix + 2, top + 2, iw - 4, ih - 4, '#ffd23c'); p.text('$', ix + iw / 2 - 1, top + ih / 2 - 3, '#7a5a00'); }
    p.r(ix + 1, top + 2, 3, 3, '#ffffff'); p.p(ix + iw - 3, top + ih - 4, '#ffffff');
    // lids
    p.r(x0 - 1, top - 3, w + 2, 4, '#1d1722');
    p.r(flip ? x0 + w - 1 : x0 - 3, top - 2, 3, 2, '#1d1722');
    if (s === 'narrow') { p.r(x0, top - 1, w, 4, '#1d1722'); p.r(ix + 1, top + 3, 3, 2, '#ffffff'); }
    p.r(x0 + 2, top + h, w - 4, 1, mix(o.skin, '#000000', 0.35));
    if (s === 'sad') p.r(x0, top - 1, w, 3, o.skin), p.r(x0, top + 1, w, 2, '#1d1722');
  };
  E(111, false); E(159, true);
  // brows
  const B = o.brows || 'neutral';
  const brow = (bx, side) => {
    // side 1 = screen-left brow (inner end on its right)
    const y = B === 'raised' ? 218 : 226;
    const tilt = B === 'angry' ? 7 : B === 'worried' ? -6 : 0;
    const xi = bx + side * 14, xo = bx - side * 15;
    const yi = y + tilt, yo = y - (B === 'raised' ? 2 : 0);
    p.poly([[xo, yo], [xi, yi], [xi, yi + 4], [xo, yo + 3]], o.browCol || '#2a1f1c');
  };
  brow(111, 1); brow(159, -1);
  // nose
  p.r(cx + 2, 262, 2, 12, o.skinS); p.r(cx - 2, 274, 6, 2, o.skinS);
  // mouth
  const m = clamp(o.mouth || 0);
  const shp = o.mouthShape || 'flat';
  const my = 294;
  if (m > 0.08 || shp === 'shout' || shp === 'o') {
    const mw = shp === 'o' ? 10 : shp === 'shout' ? 28 : 18 + m * 6, mh = shp === 'shout' ? 10 + m * 12 : shp === 'o' ? 8 + m * 4 : 3 + m * 11;
    p.ell(cx, my + mh / 2, mw / 2, mh / 2, '#4a1c24');
    if (mh > 6) p.r(cx - mw / 2 + 3, my, mw - 6, 3, '#efe6e8');
    if (mh > 10) p.ell(cx, my + mh - 3, mw / 3, 2, '#c0545f');
  } else if (shp === 'smile' || shp === 'grin') {
    const w = shp === 'grin' ? 26 : 18;
    for (let i = 0; i < w; i++) { const k = (i / (w - 1)) * 2 - 1; p.r(cx - w / 2 + i, my + Math.round(3 * (1 - k * k)), 1, 2, '#6c2f38'); }
    if (shp === 'grin') p.r(cx - 9, my + 2, 18, 3, '#efe6e8');
  } else if (shp === 'frown') {
    for (let i = 0; i < 16; i++) { const k = (i / 15) * 2 - 1; p.r(cx - 8 + i, my + 3 - Math.round(3 * (1 - k * k)), 1, 2, '#6c2f38'); }
  } else p.r(cx - 8, my, 16, 2, '#6c2f38');
  if (o.sweat) { p.ell(188, 220, 3, 5, '#bfe6ff'); p.p(187, 217, '#ffffff'); }
}

function portraitElias(st, talk, blink, t) {
  const p = st.P;
  // coat + body
  p.poly([[0, 480], [10, 400], [40, 360], [96, 338], [174, 338], [230, 360], [260, 400], [270, 480]], PAL.coat);
  p.poly([[0, 480], [10, 400], [40, 360], [52, 380], [30, 480]], PAL.coatS);
  p.poly([[270, 480], [260, 400], [230, 360], [218, 380], [240, 480]], PAL.coatS);
  p.poly([[70, 480], [80, 366], [190, 366], [200, 480]], PAL.suit);
  p.poly([[112, 340], [158, 340], [146, 430], [124, 430]], PAL.shirt);
  p.poly([[129, 346], [141, 346], [144, 420], [135, 432], [126, 420]], '#101016');
  p.poly([[112, 340], [82, 360], [120, 452]], PAL.suitH);
  p.poly([[158, 340], [188, 360], [150, 452]], PAL.suitH);
  // high coat collar
  p.poly([[40, 360], [92, 316], [112, 346], [70, 400]], PAL.coatH);
  p.poly([[230, 360], [178, 316], [158, 346], [200, 400]], PAL.coatH);
  p.poly([[40, 360], [70, 400], [60, 404]], PAL.coatS); p.poly([[230, 360], [200, 400], [210, 404]], PAL.coatS);
  // neck + bandages
  p.r(116, 296, 38, 50, PAL.eSkinS);
  p.r(112, 312, 46, 22, PAL.band);
  for (let y = 316; y < 334; y += 5) p.line(112, y, 158, y + 2, PAL.bandS);
  p.poly([[150, 330], [158, 330], [162, 346], [154, 344]], PAL.band); // loose end
  // hair back (long, silver) + ponytail over his left shoulder (screen right)
  p.poly([[70, 200], [66, 300], [80, 340], [96, 330], [92, 220]], PAL.eHairS);
  p.poly([[200, 200], [206, 280], [196, 330], [178, 336], [184, 220]], PAL.eHairS);
  const sway = Math.sin(t * 1.3) * 2;
  p.poly([[188, 300], [206, 318], [214 + sway, 380], [210 + sway, 440], [196 + sway, 470], [190 + sway, 430], [196, 380], [184, 330]], PAL.eHair);
  p.line(200, 330, 204 + sway, 440, PAL.eHairS); p.r(188, 330, 16, 6, '#22232e');
  face(p, {
    skin: PAL.eSkin, skinS: PAL.eSkinS, eye: PAL.eEye, browCol: '#8a93a8',
    eyes: blink ? 'closed' : st.face === 'open' ? 'narrow' : 'smile', brows: st.face === 'open' ? 'raised' : 'neutral',
    mouth: talk, mouthShape: 'smile', look: st.face === 'open' ? -0.3 : 0,
  });
  // hair front: side-swept fringe with long strands crossing the face
  p.poly([[78, 236], [76, 190], [92, 152], [124, 132], [160, 132], [192, 152], [200, 190], [198, 246], [186, 214], [176, 196], [164, 214], [150, 190], [134, 222], [120, 196], [104, 226], [94, 206], [88, 250]], PAL.eHair);
  p.poly([[100, 150], [150, 138], [170, 146], [120, 160]], '#f8fafd');
  p.line(92, 200, 82, 270, PAL.eHairS); p.line(96, 210, 90, 290, PAL.eHair); p.line(182, 206, 190, 268, PAL.eHairS);
  p.line(130, 150, 116, 232, PAL.eHairS); p.line(164, 150, 172, 214, PAL.eHairS);
  p.line(118, 198, 108, 262, PAL.eHair); p.line(119, 198, 109, 262, PAL.eHair); // strand across the eye
  if (st.face === 'open') { p.p(112, 246, '#d8f4ff'); p.p(160, 246, '#d8f4ff'); } // eye glint
  // hand with bandaged wrist when leaning
  if (st.lean) {
    p.poly([[30, 480], [56, 420], [86, 404], [100, 412], [96, 440], [70, 480]], PAL.suit);
    p.r(84, 396, 28, 20, PAL.eSkin); p.r(84, 412, 18, 10, PAL.band); p.line(84, 416, 102, 418, PAL.bandS);
  }
}

function portraitYou(st, talk, blink, t) {
  const p = st.P;
  const f = st.face || 'neutral';
  // hoodie
  p.poly([[0, 480], [6, 410], [46, 362], [100, 346], [170, 346], [224, 362], [264, 410], [270, 480]], PAL.hood);
  p.poly([[0, 480], [6, 410], [46, 362], [60, 390], [36, 480]], PAL.hoodS);
  p.poly([[76, 352], [194, 352], [178, 384], [92, 384]], PAL.hoodH);
  p.poly([[96, 360], [174, 360], [162, 376], [108, 376]], PAL.hoodS);
  p.r(116, 376, 3, 44, PAL.string); p.r(151, 376, 3, 44, PAL.string); p.r(115, 418, 5, 6, '#c7c2b8'); p.r(150, 418, 5, 6, '#c7c2b8');
  p.r(116, 300, 38, 54, PAL.skinS);
  const map = {
    neutral: { eyes: 'open', brows: 'neutral', shape: 'flat' },
    confused: { eyes: 'open', brows: 'raised', shape: 'o' },
    angry: { eyes: 'narrow', brows: 'angry', shape: 'shout' },
    scared: { eyes: 'wide', brows: 'worried', shape: 'o', sweat: 1 },
    greedy: { eyes: 'open', brows: 'raised', shape: 'grin', money: 1 },
  }[f] || {};
  face(p, { skin: PAL.skin, skinS: PAL.skinS, eye: '#5a3a28', eyes: blink && f !== 'angry' ? 'closed' : map.eyes, brows: map.brows, mouth: talk, mouthShape: talk > 0.1 && f !== 'angry' ? 'flat' : map.shape, sweat: map.sweat, money: map.money });
  // messy black hair
  p.poly([[80, 250], [72, 200], [80, 160], [100, 134], [130, 120], [166, 124], [192, 142], [204, 176], [200, 236], [190, 212], [186, 190], [174, 206], [164, 182], [152, 204], [138, 178], [126, 206], [112, 184], [100, 212], [92, 196], [88, 236]], PAL.hair);
  p.poly([[100, 134], [86, 118], [112, 126]], PAL.hair); p.poly([[150, 122], [160, 104], [170, 128]], PAL.hair); p.poly([[186, 138], [210, 130], [198, 160]], PAL.hair);
  p.line(110, 140, 140, 130, PAL.hairH); p.line(150, 132, 180, 146, PAL.hairH); p.line(96, 160, 104, 150, PAL.hairH);
  if (f === 'angry') { for (let i = 0; i < 3; i++) p.line(206 + i * 6, 150, 214 + i * 6, 170, '#ff5a5a'); }
  if (f === 'greedy') { const k = (Math.sin(t * 8) + 1) / 2; p.r(200, 170 + k * 4, 6, 6, '#ffd23c'); p.r(62, 200 - k * 4, 5, 5, '#ffd23c'); }
}

function portraitGirl(st, talk, blink, t) {
  const p = st.P;
  const f = st.face || 'neutral';
  // hair back (long, wet, clinging)
  p.poly([[66, 180], [60, 330], [70, 420], [92, 440], [100, 300], [96, 200]], PAL.gHair);
  p.poly([[204, 180], [210, 330], [200, 420], [178, 440], [170, 300], [174, 200]], PAL.gHair);
  // cardigan + dress
  p.poly([[20, 480], [30, 370], [80, 336], [190, 336], [240, 370], [250, 480]], PAL.cardi);
  p.poly([[96, 336], [174, 336], [166, 480], [104, 480]], PAL.dress);
  p.poly([[96, 336], [118, 336], [112, 480], [100, 480]], PAL.cardiS); p.poly([[152, 336], [174, 336], [170, 480], [158, 480]], PAL.cardiS);
  p.r(118, 334, 34, 10, '#e4e0da'); p.r(120, 336, 30, 2, '#c8c2b8');
  // paper bag clutched at the bottom of frame
  p.r(98, 430, 74, 50, PAL.bag); p.r(98, 430, 74, 6, PAL.bagH); p.r(150, 436, 22, 44, PAL.bagS);
  p.poly([[98, 430], [110, 424], [160, 424], [172, 430]], PAL.bagH);
  p.r(88, 440, 18, 14, PAL.gSkin); p.r(164, 440, 18, 14, PAL.gSkin);
  p.r(120, 300, 30, 38, PAL.gSkinS);
  face(p, { skin: PAL.gSkin, skinS: PAL.gSkinS, eye: '#2a2f45', browCol: '#1b1c2a', eyes: blink ? 'closed' : f === 'sad' ? 'sad' : 'open', brows: f === 'sad' ? 'worried' : 'neutral',
    mouth: talk * 0.7, mouthShape: f === 'smile' ? 'smile' : f === 'sad' ? 'frown' : 'flat', look: f === 'sad' ? 0.2 : 0 });
  // wet fringe: heavy, clumped strands
  p.poly([[74, 250], [72, 190], [90, 150], [122, 132], [150, 132], [182, 150], [198, 190], [196, 250], [190, 228], [184, 222], [176, 226], [168, 220], [158, 226], [148, 222], [138, 228], [128, 222], [118, 228], [108, 222], [98, 228], [88, 222], [82, 234]], PAL.gHair);
  p.poly([[96, 150], [132, 138], [120, 146]], PAL.gHairH);
  p.line(100, 160, 120, 146, PAL.gHairH); p.line(150, 146, 172, 160, PAL.gHairH); p.line(80, 200, 82, 240, PAL.gHairH);
  p.line(126, 214, 122, 262, PAL.gHair); p.line(127, 214, 123, 262, PAL.gHair); // strand clinging across the cheek
  // droplets running down
  for (let i = 0; i < 5; i++) {
    const ph = (t * 0.6 + i * 0.37) % 1;
    const x = [92, 178, 124, 160, 104][i], y0 = [240, 236, 262, 250, 300][i];
    p.r(x, y0 + ph * 60, 2, 3, PAL.water);
  }
}
