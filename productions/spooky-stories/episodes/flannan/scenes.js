// Scenes for The Light That Went Out. Every shot keeps the camera moving; circles (lens, eye, clock, moon) rhyme across cuts.
(() => {
const { TAU, hash, clamp, lerp, ease, out, back } = KIT;
const N = { sky: ['#0d1c4f', '#1d4f94', '#14306f', '#2f7fb0', '#101a48', '#3a5fb0'], sea: ['#0b2a55', '#12557a', '#0d3a6b', '#1b7a8c'], foam: '#d6f3ee', rock: ['#5b5f8c', '#2b2f5c', '#12163a'] };
const DEAD = { sky: ['#121a48', '#27357a', '#1a164e', '#3d4e94', '#12123c'], sea: ['#0b1f45', '#173c66', '#0e2a54', '#22527c'], foam: '#9dbbd8', rock: ['#474f86', '#272d5e', '#12163c'] };
const WARM = ['#7a2b1e', '#c2571f', '#e89a2c', '#a13a24', '#f0b740'];
const RAGE = { sky: ['#1a1147', '#43207a', '#12305f', '#7a2a6e', '#0d1a45'], sea: ['#0a2f4f', '#0f6272', '#0b4160', '#1f8f8c'], foam: '#f0fff6', rock: ['#54497e', '#2a2458', '#100d33'] };
const S = {};
const sky = (k, P, t, y1 = 1500) => { k.fill(k.lin(0, 0, 0, 1920, P.sky[0], P.sky[1], P.sky[2])); k.bands(-200, y1, 12, P.sky, t, 80, 0.06); };
const island = (k, P, t, o = {}) => { k.rock(520, 700, P.rock, 3); k.group(o.x ?? 60, 6, o.s ?? 0.8, 0, () => k.tower({ t, ...o })); };

// 1. the hook: rush at the lighthouse, three men on the rock
S.hook = (k, s) => {
  const z = lerp(0.75, 1.75, ease(s.p)) ; sky(k, N, s.t * 1.6);
  k.cam(540 - 60 * s.p, lerp(900, 800, s.p), z, lerp(-0.1, 0.03, ease(s.p)));
  k.whorl(170, 330, 270, ['#ffd257', '#2a6ab0', '#f3a93a', '#163a80'], s.t * 1.6); k.whorl(900, 160, 200, ['#5fb7cf', '#16337a', '#93d3d0', '#20509a'], -s.t * 1.8);
  k.group(540, 1000, 1, 0, () => { island(k, N, s.T, { spin: 2.1, x: 80 }); [-205, -135, -65].forEach((x, i) => k.group(x, 4, 0.62, 0, () => k.person({ coat: ['#8c2f2a', '#20406e', '#3d5a3a'][i], rim: '#ffd980' }))); });
  k.sea(1290, 1800, 4, N.sea, N.foam, s.t * 1.5, 80);
  return { flow: { dir: 0.1, turb: 0.35, drift: 130, swirls: [[300, 420, 3, 330], [860, 330, -3, 260]] }, glow: 1.1 };
};
S.vanish = (k, s) => {
  sky(k, DEAD, s.t * 1.2); k.cam(lerp(480, 420, s.p), 815, lerp(1.75, 2.15, s.p), 0.03 - 0.05 * s.p);
  const lit = s.t < 0.18 ? 1 : 0;
  k.group(540, 1000, 1, 0, () => { island(k, DEAD, s.T, { lit, x: 80 });
    [-205, -135, -65].forEach((x, i) => { const q = clamp((s.t - 0.35 - i * 0.32) / 0.3); if (q < 1) k.group(x, 4 - q * 60, 0.62, q * 0.4, () => { k.g.globalAlpha = k.i.globalAlpha = 1 - q; k.person({ coat: '#141a38', rim: '#6c86b8', skin: '#7d86a8' }); }); if (q > 0 && q < 1) k.whorl(x, -90 - q * 80, 50 + 110 * q, ['#dfeaff', '#2a3566', '#8aa3d0'], s.t * 7); }); });
  k.sea(1290, 1800, 4, DEAD.sea, DEAD.foam, s.t, 80);
  return { flow: { dir: -1.2, turb: 0.5, drift: 120, swirls: [[330, 760, 3, 300]] }, glow: 0.8, vig: 1.3 };
};
// 2. from above: a speck in a turning sea
S.aerial = (k, s) => {
  k.fill('#0d3a6b'); k.cam(540, 780, lerp(1.5, 0.8, out(s.p)), s.t * 0.09);
  for (let r = 15; r > 0; r--) k.whorl(540, 780, r * 120, r % 2 ? ['#0d3a6b', '#1b7a8c', '#114a7c', '#2b9aa0'] : ['#0b2a55', '#156a86', '#0d3f70'], s.t * (0.5 + 1.6 / r));
  const p = k.sil([[400, 640], [560, 590], [700, 690], [690, 860], [570, 960], [420, 900], [370, 760]]);
  k.line(p, '#e9fff6', 46); k.shape(p, k.lin(380, 600, 700, 950, '#a9b45a', '#6a8247', '#4d4a6b'), 8);
  k.dot(560, 760, 46, '#f4e6c4', 7); k.dot(560, 760, 24, '#ffd257', 5); k.glow(560, 760, 120, 'rgba(255,190,70,.6)');
  for (const o of [0, Math.PI]) k.beam(560, 760, s.T * 1.6 + o, 800, 0.11, 'rgba(255,200,90,.5)');
  return { flow: { dir: s.t * 0.4, turb: 0.2, drift: 110, swirls: [[540, 960, 6, 900]] }, over: (c) => { const q = clamp(s.t / 0.3); c.save(); c.globalAlpha = q * clamp((s.d - s.t) / 0.2); c.translate(540, 330); c.scale(2 - out(q), 2 - out(q)); c.rotate(-0.05); c.font = '290px Brush'; c.textAlign = 'center'; c.lineWidth = 34; c.lineJoin = 'round'; c.strokeStyle = '#0b1030'; c.strokeText(s.big, 0, 0); c.fillStyle = '#ff6a3a'; c.fillText(s.big, 0, 0); c.restore(); } };
};
S.lonely = (k, s) => {
  const P = s.dark ? DEAD : N; sky(k, P, s.t); k.cam(540, 900, lerp(1.15, 0.92, ease(s.p)), Math.sin(s.t * 0.8) * 0.03);
  if (s.dark) { k.whorl(820, 330, 170, ['#d8e4ff', '#5a6fa8', '#aebfe6'], s.t * 0.6); k.dot(820, 330, 80, '#eef2ff', 5); } else { k.whorl(260, 380, 330, N.sky.concat('#ffd257'), s.t); k.whorl(840, 260, 230, ['#ffd257', '#1d4f94', '#ef9f3a', '#14306f'], -s.t); }
  k.group(560, 1010, 0.62, 0, () => { island(k, P, s.T, { lit: s.dark ? 0 : 1, spin: 1.5 }); if (s.dark) k.group(-160, 4, 0.7, 0, () => k.person({ lamp: true, coat: '#3a3050' })); });
  k.sea(1150, 1800, 6, P.sea, P.foam, s.t * 1.2, 95);
  return { flow: { dir: 0.05, turb: 0.4, drift: 110, swirls: [[300, 420, 3, 380], [840, 330, -3, 300]] }, glow: 1 };
};
// 3. portraits
S.face = (k, s) => {
  const [bg, coat, beard, hair] = [[['#e8a02c', '#c2571f', '#f4c84a', '#9c3b22'], '#1c2c5c', '#6b3a22', 1], [['#1f8f8c', '#0f5a72', '#5fc0ae', '#123f66'], '#7a2328', '#d8b070', 0], [['#b0302c', '#6e1f3c', '#e2603a', '#3d1a4a'], '#2c4a3c', '#2a2230', 2]][s.who];
  k.fill(bg[0]); k.bands(-300, 2100, 11, bg, s.t * 2, 90, 0.3); k.whorl(540, 760, 620, bg, s.t * 1.4 * (s.who % 2 ? -1 : 1));
  k.cam(540, 820, lerp(1.02, 1.26, out(s.p)), (s.who - 1) * 0.05 + Math.sin(s.t * 2) * 0.015);
  k.shape('M110 1500 Q150 1130 430 1090 L650 1090 Q930 1130 970 1500 L970 2000 L110 2000Z', k.lin(200, 1100, 900, 1500, coat, coat, '#0c1030'), 12);
  for (const y of [1230, 1370, 1510]) { k.dot(470, y, 19, '#f2c14a', 5); k.dot(610, y, 19, '#f2c14a', 5); }
  k.shape('M430 1080 L540 1190 L650 1080 L620 1000 L460 1000Z', '#b9774e', 9);
  k.dot(312, 780, 38, '#b9774e', 8, 62); k.dot(768, 780, 38, '#8a4f3c', 8, 62);
  k.shape('M322 640 Q310 1090 540 1110 Q770 1090 758 640 Q540 500 322 640Z', k.lin(330, 0, 760, 0, '#f3c08c', '#dc9563', '#8a4a40'), 11);
  if (hair === 2) k.shape('M400 935 Q470 890 540 920 Q610 890 680 935 Q620 965 540 948 Q460 965 400 935Z', beard, 7);
  else k.shape('M326 800 Q360 900 440 905 Q540 868 640 905 Q720 900 754 800 Q780 1110 540 1190 Q300 1110 326 800Z', k.lin(330, 800, 760, 1100, beard, beard, '#2a1a28'), 9);
  if (hair < 2) for (let n = 0; n < 9; n++) k.mark(`M${380 + n * 40} ${950 + (n % 3) * 20} q${10 - n * 2} 60 ${20 - n * 4} 120`, '#1a1226', 5);
  k.mark('M460 958 Q540 940 620 958', '#3a1420', 9);
  k.shape('M540 760 Q510 860 505 872 Q540 900 582 872Z', '#e8a474', 7);
  const bl = s.t > 0.55 && s.t < 0.66;
  for (const x of [440, 640]) { k.shape(`M${x - 58} 752 Q${x} ${bl ? 752 : 706} ${x + 58} 752 Q${x} 786 ${x - 58} 752Z`, '#fbf3dc', 7); if (!bl) { k.dot(x + 6, 748, 24, '#2f6f9c', 6); k.dot(x + 6, 748, 10, '#0a0d22'); k.mark(`M${x + 12} 738 l5 4`, '#fff', 9); } k.mark(`M${x - 70} ${690 + (x < 540 ? 6 : 0)} Q${x} 655 ${x + 72} ${690 + (x < 540 ? 0 : 6)}`, '#1a1226', 20); }
  k.shape('M282 640 Q260 420 540 400 Q820 420 798 640 Q540 540 282 640Z', '#18224e', 11); k.shape('M286 640 Q540 520 794 640 Q700 720 540 690 Q380 720 286 640Z', '#0c1230', 9);
  k.dot(540, 530, 36, '#f2c14a', 7);
  k.glow(250, 600, 500, 'rgba(255,190,90,.22)');
  return { flow: { dir: 1.2, turb: 0.4, drift: 60, swirls: [[540, 760, 4 * (s.who % 2 ? -1 : 1), 800]] }, glow: 0.35, flash: Math.max(0, 0.35 - s.t * 2.5) };
};
// 4 & 11. the lens
S.lens = (k, s) => {
  const L = s.lit; k.fill(L ? '#c2571f' : '#0c1638'); k.bands(-200, 2100, 10, L ? WARM : DEAD.sky, s.t, 60);
  k.cam(540, 800, lerp(L ? 1.35 : 0.95, L ? 0.98 : 1.22, ease(s.p)), (L ? 0.06 : 0.03) * Math.sin(s.t));
  if (!L) { k.whorl(860, 240, 170, ['#c8d8ff', '#42558f', '#9fb4e6'], s.t * 0.5); k.dot(860, 240, 74, '#eef2ff', 5); }
  k.shape('M330 1270 L750 1270 L850 1900 L230 1900Z', k.lin(300, 0, 800, 0, '#d89a3a', '#8a4d24', '#3b1d33'), 10); k.rect(260, 1215, 560, 66, '#b8782e', 10);
  const c = L ? ['#fff3b8', '#f6a72c', '#ffe07a', '#e2721f'] : ['#7fa6cf', '#26407a', '#b9d6ea', '#1a2c5e'];
  for (let r = 6; r >= 0; r--) { k.dot(540, 800, 110 + r * 52, c[r % 4], 8); for (let a = 0; a < 12; a++) { const q = a * TAU / 12 + s.t * (r % 2 ? 0.7 : -0.5) * (L ? 1 : 0), R0 = 70 + r * 52, R1 = 104 + r * 52; k.mark(`M${540 + Math.cos(q) * R0} ${800 + Math.sin(q) * R0} L${540 + Math.cos(q) * R1} ${800 + Math.sin(q) * R1}`, '#0b1030', 5); } }
  k.shape('M500 860 L580 860 L566 745 Q540 700 514 745Z', L ? '#fffbe0' : '#31447c', 7);
  if (L) { k.glow(540, 800, 900, 'rgba(255,190,60,.55)'); for (let a = 0; a < 6; a++) k.beam(540, 800, a * TAU / 6 + s.t * 0.8, 1500, 0.09, 'rgba(255,225,130,.65)'); }
  else { const x = lerp(-500, 1500, s.p); k.add((g) => { g.fillStyle = k.lin(x - 160, 0, x + 160, 0, 'rgba(0,0,0,0)', 'rgba(150,190,255,.35)', 'rgba(0,0,0,0)'); g.fillRect(x - 160, 300, 320, 1000); }); }
  return { flow: { dir: 0.4, turb: 0.3, drift: L ? 120 : 45, swirls: [[540, 800, L ? 8 : 3, 900]] }, glow: L ? 0.8 : 0.4, vig: L ? 0.6 : 1.4 };
};
// 5. the passing ship
S.ship = (k, s) => {
  sky(k, DEAD, s.t * 1.3); k.cam(540, 900, lerp(0.95, 1.12, s.p), Math.sin(s.t * 1.5) * 0.05);
  k.whorl(790, 360, 300, ['#f2ecc4', '#33407c', '#c9c79a', '#1b2450'], s.t * 0.7); k.dot(790, 360, 105, '#fbf6d2', 6);
  k.sea(1010, 1090, 2, DEAD.sea, DEAD.foam, s.t, 60);
  k.group(lerp(330, 560, s.p), 1075 + Math.sin(s.t * 2) * 22, 1, Math.sin(s.t * 2 + 1) * 0.09, () => {
    k.shape('M-330 -90 L330 -130 Q310 60 230 110 L-250 110 Q-320 30 -330 -90Z', k.lin(0, -120, 0, 110, '#3c2f55', '#8a2c2c', '#1a1030'), 9);
    k.rect(-160, -210, 270, 110, '#d8c8a0', 8); for (let n = 0; n < 4; n++) k.rect(-138 + n * 62, -180, 34, 36, '#ffc552', 5);
    k.shape('M-60 -210 L-50 -370 L40 -370 L50 -210Z', '#a8382c', 8); k.rect(-52, -350, 90, 34, '#161a3a', 5); k.line('M220 -120 V-420 M-250 -96 V-380', '#2a1d30', 14, 4);
    for (let n = 0; n < 7; n++) { const q = KIT.fr(n / 7 + s.t * 0.35); k.g.globalAlpha = 1 - q; k.whorl(-20 - q * 420, -400 - q * 260, 40 + q * 130, ['#54597e', '#23284e', '#7a7f9e'], s.t * 2 + n); k.g.globalAlpha = 1; }
    k.glow(-20, -160, 330, 'rgba(255,170,60,.5)');
  });
  k.sea(1170, 1850, 5, DEAD.sea, DEAD.foam, s.t * 1.3, 100); k.rain(s.T, 0.35);
  return { flow: { dir: 0.1, turb: 0.4, drift: 110, swirls: [[790, 380, 4, 430]] }, glow: 0.8 };
};
S.spyglass = (k, s) => {
  k.fill('#0a1030'); const x = 540 + Math.sin(s.t * 2.2) * 60, y = 800 + Math.sin(s.t * 1.7) * 30;
  k.bands(300, 1300, 8, ['#1b2c5e', '#24407a', '#152350', '#2f5a88'], s.t, 40);
  k.save(); k.at(lerp(150, -30, s.p), 0); k.group(540, 960, 0.5, 0, () => island(k, DEAD, 0, { lit: 0 })); k.restore(); k.sea(1010, 1500, 4, DEAD.sea, DEAD.foam, s.t, 50);
  const p = new Path2D(); p.rect(-200, -200, 1500, 2400); p.arc(x, y, 430, 0, TAU, true); k.shape(p, '#070a1e', 0); k.line((() => { const q = new Path2D(); q.arc(x, y, 440, 0, TAU); return q; })(), '#c98a34', 40, 8);
  k.rain(s.T, 0.3); return { flow: { dir: 0, turb: 0.4, drift: 80, swirls: [[x, y, 2, 600]] }, vig: 1.2 };
};
// 6. the eye that finds nothing
S.eye = (k, s) => {
  k.fill('#8a4a40'); k.bands(-100, 2000, 10, ['#b9684a', '#7a3a44', '#d38a5c', '#52284a'], s.t * 0.6, 60, 0.12); k.cam(540, 830, lerp(0.95, 1.65, ease(s.p)), 0.03);
  const o = 1 - 0.9 * Math.max(0, 1 - Math.abs(s.t - 0.35) / 0.1), e = `M60 850 Q540 ${850 - 470 * o} 1020 850 Q540 ${850 + 380 * o} 60 850Z`;
  k.shape(e, k.lin(0, 600, 0, 1100, '#b9c4d8', '#f6efdc', '#c9a8a0'), 20);
  k.save(); for (const c of [k.g, k.i]) c.clip(new Path2D(e));
  for (let r = 5; r > 0; r--) k.dot(540, 845, r * 44, ['#0b1030', '#4fb3c4', '#1d6f9c', '#8fd6d0', '#12406f'][r % 5], 6);
  for (let a = 0; a < 26; a++) { const q = a * TAU / 26 + s.t * 0.15; k.line(`M${540 + Math.cos(q) * 105} ${845 + Math.sin(q) * 105} L${540 + Math.cos(q) * 205} ${845 + Math.sin(q) * 205}`, a % 2 ? '#a5e4dc' : '#0f3f6e', 9, 2); }
  const pr = 100 + 34 * ease(s.t - 0.6); k.dot(540, 845, pr, '#05071a', 6);
  k.group(540, 905, 0.2, 0, () => { k.rock(420, 260, ['#33406e', '#1a2350', '#0b1030'], 3, 0); k.tower({ lit: 0, w: 10, wall: ['#5b6da0', '#33406e', '#1a2350'] }); });
  k.dot(610, 760, 24, '#ffffff'); k.restore();
  k.mark(`M40 830 Q540 ${800 - 560 * o} 1040 830`, '#2a1230', 26); k.mark('M120 560 Q540 280 1000 520', '#2a1230', 60);
  for (let n = 0; n < 9; n++) { const u = n / 8, x = lerp(150, 940, u), y = 850 - Math.sin(u * Math.PI) * 235 * o; k.mark(`M${x} ${y} q${(u - 0.5) * 60} -50 ${(u - 0.5) * 130} -84`, '#1a0c24', 13); }
  return { flow: { dir: 0.2, turb: 0.3, drift: 50, swirls: [[540, 960, 5, 420]] }, glow: 0.3, vig: 1.4 };
};
// 7. the watcher on Lewis
S.watcher = (k, s) => {
  sky(k, DEAD, s.t); k.cam(lerp(470, 590, ease(s.p)), 900, 1.12, -0.02); k.whorl(250, 370, 260, ['#c8d8ff', '#33407c', '#8ea4d8', '#1b2450'], s.t * 0.6); k.dot(250, 370, 70, '#eef2ff', 5);
  k.group(300, 1010, 0.16, 0, () => island(k, DEAD, 0, { lit: 0, w: 10 })); k.sea(1010, 1200, 3, DEAD.sea, DEAD.foam, s.t, 34);
  k.shape('M300 1230 Q560 1060 1500 1080 L1500 2400 L-300 2400 Q100 1400 300 1230Z', k.lin(300, 1080, 900, 1700, '#4d5f4a', '#2a3a4e', '#0f1433'), 8);
  for (let n = 0; n < 26; n++) { const x = 380 + n * 40, y = 1165 - Math.sin((x - 300) / 500) * 90; k.line(`M${x} ${y} q${14 + Math.sin(s.t * 4 + n) * 16} -30 ${34 + Math.sin(s.t * 4 + n) * 20} -58`, n % 2 ? '#8a9a5a' : '#3d5248', 9, 2); }
  k.group(690, 1130, 1.35, 0, () => k.person({ lamp: true, coat: '#4a2a3e', rim: '#ffb84a', back: true, w: 7 })); k.rain(s.T, 0.25);
  return { flow: { dir: 0.05, turb: 0.4, drift: 90, swirls: [[260, 430, 4, 380]] }, glow: 0.9 };
};
S.nights = (k, s) => { // days whip past, the rock stays dark
  const f = s.t * 2.6, n = Math.floor(f), u = f - n, day = n % 2 ? 0 : 1, P = [['#101a48', '#23357a', '#0c1236', '#3a4a90'], ['#c9804a', '#8a4a6a', '#e0b060', '#5a4a86']][s.p > 0.72 ? 0 : 1 - day];
  k.fill(P[0]); k.bands(-200, 1300, 9, P, s.t * 3, 70, 0.1); k.cam(540, 860, lerp(1, 1.3, s.p), 0);
  if (s.p <= 0.8) { const a = lerp(-2.9, -0.25, u), x = 540 + Math.cos(a) * 520, y = 1000 + Math.sin(a) * 720; k.whorl(x, y, 200, day ? ['#dfe8ff', P[1], '#9fb4e6'] : ['#ffe07a', P[1], '#f6a72c'], s.t * 4); k.dot(x, y, 78, day ? '#eef2ff' : '#ffdf6a', 6); }
  k.group(540, 1030, 0.62, 0, () => island(k, DEAD, 0, { lit: 0 })); k.sea(1210, 1850, 5, DEAD.sea, DEAD.foam, s.t * 2.5, 80);
  for (let q = 0; q < Math.min(10, n * 1.6); q++) k.mark(`M${230 + q * 62 + (q > 4 ? 40 : 0)} 210 l${8 - hash(q) * 16} 130${q % 5 === 4 ? ' m-290 -20 l320 -90' : ''}`, '#ff6a3a', 16);
  return { flow: { dir: 0, turb: 0.3, drift: 200, swirls: [[540, 700, 2, 700]] }, vig: 1.1 };
};
// 8. the relief boat
const boat = (k, t, o = {}) => { k.shape('M-250 -60 L270 -90 Q240 60 170 90 L-190 90 Q-250 20 -250 -60Z', k.lin(0, -80, 0, 90, '#e2603a', '#a8302c', '#3d1a3a'), 9); k.rect(-90, -170, 170, 100, '#f0dfb4', 8); k.rect(-66, -146, 44, 40, '#ffcf5a', 5); k.rect(14, -146, 44, 40, '#ffcf5a', 5); k.shape('M-30 -170 L-24 -280 L34 -280 L40 -170Z', '#20305e', 7); k.line('M180 -86 V-330', '#3a2230', 13, 4); if (o.men) [-190, 120].forEach((x) => k.group(x, -66, 0.4, 0, () => k.person({ coat: '#24505e' }))); k.glow(0, -120, 260, 'rgba(255,180,70,.45)'); };
S.boat = (k, s) => {
  sky(k, RAGE, s.t * 2); k.cam(540, 900, lerp(1.25, 1, ease(s.p)), Math.sin(s.t * 2.4) * 0.09); k.whorl(260, 330, 280, RAGE.sky, s.t * 2); k.whorl(840, 420, 260, ['#7a2a6e', '#12305f', '#c0507a', '#1a1147'], -s.t * 2);
  k.sea(980, 1080, 2, RAGE.sea, RAGE.foam, s.t * 1.8, 110);
  k.group(540 + Math.sin(s.t * 1.3) * 60, 1040 - Math.sin(s.t * 3) * 80, 1.2, Math.cos(s.t * 3) * 0.24, () => boat(k, s.t, { men: 1 }));
  k.sea(1130, 1850, 5, RAGE.sea, RAGE.foam, s.t * 2.2, 170); k.spray(700, 1090, 320, KIT.fr(s.t * 1.1), 34, 3); k.rain(s.T, 0.55, 0.6, 80);
  const fl = Math.max(0, 1 - Math.abs(s.t - 1.0) * 9); return { flow: { dir: 0.2, turb: 0.6, drift: 170, swirls: [[260, 400, 4, 380], [840, 450, -4, 360]] }, flash: fl * 0.45 };
};
S.horn = (k, s) => {
  k.fill('#12305f'); for (let r = 9; r > 0; r--) { const q = (r + s.t * 4) % 9; k.dot(400, 1000, 160 + q * 160, ['#ff8a3a', '#1f8f8c', '#ffcf5a', '#43207a'][(r + 90) % 4], 0); } const ord = [...Array(9).keys()].map((r) => (r + s.t * 4) % 9).sort((a, b) => b - a); ord.forEach((q, n) => k.dot(400, 1000, 160 + q * 160, ['#ff8a3a', '#1f8f8c', '#ffcf5a', '#43207a'][Math.round(q - s.t * 4 + 90) & 3], 7));
  k.cam(540, 900, 1.05 + 0.03 * Math.sin(s.t * 40) * (1 - s.p), 0);
  k.shape('M-60 1500 L300 1090 L380 1170 L120 1700Z', '#8a4d24', 9); k.shape('M290 1110 Q470 960 520 700 L880 1010 Q600 1060 370 1190Z', k.lin(400, 800, 700, 1100, '#d8432c', '#8a2238', '#3d1030'), 14); k.group(700, 855, 1, -0.86, () => k.dot(0, 0, 238, '#e8a03a', 14, 96)); k.group(700, 855, 1, -0.86, () => k.dot(0, 0, 190, '#1a0a26', 8, 66));
  return { flow: { dir: -0.6, turb: 0.1, drift: 220, swirls: [[400, 1000, 6, 900]] }, glow: 0.4 };
};
S.rocket = (k, s) => {
  sky(k, DEAD, s.t * 1.3); const q = clamp(s.t / 0.55), b = clamp((s.t - 0.55) / 0.9), y = lerp(1250, 430, out(q));
  k.cam(540, lerp(980, 860, q), 1.02, -0.04); k.group(330, 1100, 0.5, 0, () => island(k, DEAD, 0, { lit: 0 }));
  k.line(`M790 1240 Q${760} ${(1240 + y) / 2} ${lerp(790, 620, q)} ${y}`, '#ffb04a', 26 * (1 - b)); 
  if (b > 0) { for (let n = 0; n < 26; n++) { const a = n * TAU / 26, r = 520 * out(b) * (0.6 + 0.5 * hash(n)), x = 620 + Math.cos(a) * r, yy = 430 + Math.sin(a) * r + 190 * b * b; k.line(`M${620 + Math.cos(a) * r * 0.45} ${430 + Math.sin(a) * r * 0.45 + 90 * b * b} L${x} ${yy}`, ['#ff4a3a', '#ffcf3f', '#ff8a3a'][n % 3], 24 * (1 - b * 0.6)); k.dot(x, yy, 20 * (1 - b * 0.5), '#fff0b0'); } k.glow(620, 430, 1100, 'rgba(255,90,50,.6)', 1 - b * 0.6); }
  k.group(800, 1270 + Math.sin(s.t * 3) * 16, 0.7, 0.05, () => boat(k, s.t)); k.sea(1290, 1850, 4, DEAD.sea, b > 0 ? '#ff9a7a' : DEAD.foam, s.t * 1.6, 80);
  return { flow: { dir: -1.4, turb: 0.3, drift: 130, swirls: [[620, 430, b > 0 ? 5 : 0, 600]] }, flash: Math.max(0, 0.5 - Math.abs(s.t - 0.58) * 4), glow: 1 };
};
S.landing = (k, s) => { // empty steps
  sky(k, DEAD, s.t, 900); k.cam(540, lerp(1060, 800, ease(s.p)), 1.1, 0.02);
  k.shape('M-200 500 L380 380 L700 640 L1300 560 L1300 2400 L-200 2400Z', k.lin(0, 400, 700, 1800, ...DEAD.rock), 10);
  for (let n = 0; n < 15; n++) { const u = n / 14, w = lerp(120, 420, u), y = 450 + n * 62 + n * n * 1.2, x = 470 + Math.sin(n * 0.4) * 40; k.shape(`M${x - w / 2} ${y} l${w} 0 l${14} ${44 + n * 2} l${-w - 28} 0Z`, n % 2 ? '#7f8fb8' : '#5c6a98', 7); }
  k.sea(1420, 1850, 4, DEAD.sea, DEAD.foam, s.t, 60);
  return { flow: { dir: 1.2, turb: 0.4, drift: 60 }, vig: 1.4 };
};
S.climb = (k, s) => {
  k.fill('#141a44'); k.bands(-200, 2000, 11, DEAD.sky.concat('#4a4a90'), s.t, 80, -0.35); const n = s.t * 2.1;
  k.cam(540, 900, lerp(1.35, 1, ease(s.p)), 0.05); k.group(760, 560, 0.55, 0, () => k.tower({ lit: 0 }));
  k.shape('M-300 1900 L-300 1420 L1500 380 L1500 2600 L-300 2600Z', k.lin(0, 700, 700, 1900, ...DEAD.rock), 10);
  for (let q = -2; q < 22; q++) { const x = q * 84 - 160, y = 1370 - q * 49 + 0; k.shape(`M${x} ${y} l84 0 l0 -49 l12 0 l0 150 l-96 40Z`, q % 2 ? '#8c9ac4' : '#66749f', 6); }
  k.group(200 + n * 60, 1240 - n * 35, 1.05, 0, () => k.person({ pose: 'walk', t: s.t, lamp: true, coat: '#7a2f2a', rim: '#ffcf6a', w: 7, beard: '#5a3424' })); k.rain(s.T, 0.3, 0.5);
  return { flow: { dir: -0.55, turb: 0.35, drift: 110 }, glow: 1 };
};
// 10. inside
const room = (k, a = '#3a2d52', b = '#1c1a3e') => { k.fill(k.lin(0, 0, 1080, 1920, a, b, '#0a0b24')); k.bands(-100, 2000, 13, [a, b, '#2a2450', '#47386a'], 0.3, 14); };
S.door = (k, s) => {
  k.fill('#1a2350'); k.bands(-200, 2100, 12, ['#33406e', '#1e2a5a', '#4a5890', '#151d48'], s.t, 26); k.cam(540, 840, lerp(0.85, 1.75, ease(s.p)), Math.sin(s.t * 1.3) * 0.02);
  k.rect(225, 290, 630, 1200, '#a8b3cf', 12); k.rect(285, 350, 510, 1140, k.lin(285, 0, 795, 0, '#a8382c', '#7a2430', '#3a1536'), 12);
  for (let n = 1; n < 5; n++) k.mark(`M${285 + n * 102} 350 V1490`, '#1a0c24', 7); for (const y of [470, 1120]) k.rect(285, y, 440, 46, '#20264e', 7);
  k.dot(735, 860, 34, '#f2c14a', 9); k.shape('M726 890 h18 l8 60 h-34Z', '#0a0d22', 5); k.glow(280, 700, 700, 'rgba(255,170,70,.35)', 0.8 + 0.2 * Math.sin(s.t * 13)); k.rain(s.T, 0.25);
  return { flow: { dir: 1.5, turb: 0.2, drift: 45 }, vig: 1.5 };
};
S.beds = (k, s) => {
  room(k, s.again ? '#24305c' : '#4a3050'); k.cam(lerp(420, 660, ease(s.p)), 860, 1.1, 0.02);
  k.rect(380, 330, 300, 290, '#c8d8ff', 12); k.whorl(530, 475, 120, ['#eef2ff', '#6c86c0', '#a8bce8'], s.t); k.line('M530 330 V620 M380 475 H680', '#20264e', 16, 5);
  k.add((g) => { g.fillStyle = 'rgba(130,160,255,.2)'; g.beginPath(); g.moveTo(380, 330); g.lineTo(680, 330); g.lineTo(1050, 1500); g.lineTo(250, 1500); g.fill(); });
  [[-120, 1130, 1.05], [330, 1010, 0.8], [700, 1130, 1.05]].forEach(([x, y, z], n) => k.group(x, y, z, 0, () => { k.rect(0, -190, 26, 330, '#6a3a24', 7); k.rect(420, -110, 26, 250, '#6a3a24', 7); k.rect(10, -20, 420, 70, '#8a4d24', 7); k.shape('M22 -66 Q90 -120 158 -74 Q170 -36 150 -22 L26 -22Z', '#f4ecd4', 7); const w = Math.sin(s.t * 1.2 + n) * 5; k.shape(`M170 -62 L250 ${-92 + w} L330 -58 L440 -76 L446 40 L400 170 L340 120 L300 210 L230 90 L176 60Z`, k.lin(140, -100, 420, 120, ['#c0402e', '#2f8f8c', '#e0a02c'][n], ['#7a2430', '#17506a', '#a85a24'][n], '#1a1236'), 9); }));
  return { flow: { dir: 0.1, turb: 0.25, drift: 36, swirls: [[540, 500, 3, 260]] }, vig: 1.4 };
};
S.clock = (k, s) => {
  room(k, '#2c2456', '#171438'); k.cam(540, 760, lerp(1.05, s.again ? 1.75 : 1.45, ease(s.p)), 0.04 * Math.sin(s.t)); k.whorl(540, 760, 700, ['#2c2456', '#47386a', '#1c1a44', '#5a3a5e'], s.t * (s.t > 0.9 && !s.again ? 0 : 0.5));
  k.dot(540, 760, 390, k.lin(200, 400, 880, 1100, '#e0a03a', '#9a5a24', '#4a2432'), 14); k.dot(540, 760, 320, k.rad(480, 690, 420, '#fff6d8', '#e8d3a0', '#b08a70'), 12);
  for (let n = 0; n < 12; n++) { const a = n * TAU / 12; k.mark(`M${540 + Math.sin(a) * 288} ${760 - Math.cos(a) * 288} L${540 + Math.sin(a) * (n % 3 ? 262 : 236)} ${760 - Math.cos(a) * (n % 3 ? 262 : 236)}`, '#141030', n % 3 ? 10 : 20); }
  const st = s.again ? 1 : clamp(s.t / 0.9), m = (1 - Math.pow(1 - st, 2)) * 2.2 + 3.9 + (st >= 1 ? Math.sin(s.t * 40) * 0.05 * Math.exp(-(s.t - 0.9) * 5) : 0), h = 4.6;
  k.line(`M540 760 L${540 + Math.sin(h) * 150} ${760 - Math.cos(h) * 150}`, '#141030', 28, 26); k.line(`M540 760 L${540 + Math.sin(m) * 240} ${760 - Math.cos(m) * 240}`, '#141030', 17, 16); k.dot(540, 760, 24, '#c0402e', 6);
  return { flow: { dir: 0.4, turb: 0.3, drift: 40, swirls: [[540, 830, 5, 700]] }, vig: 1.5, glow: 0.3 };
};
// 12. coats
const coat = (k, col, t, sh = 1) => { k.dot(0, -10, 16, '#e0a03a', 6); k.shape(`M-70 30 Q0 -40 70 30 L170 330 L120 360 L88 230 L${130 + t} 640 Q0 690 ${-130 + t} 640 L-88 230 L-120 360 L-170 330Z`, k.lin(-130, 0, 150, 500, col, col, '#3a2430'), 11); k.mark(`M0 20 V650 M-60 40 Q0 110 60 40`, '#141030', 7); for (const y of [180, 300, 420]) k.dot(22, y, 11, '#141030'); };
S.coats = (k, s) => {
  room(k, '#6a3a3a', '#33204a'); k.cam(lerp(330, 760, ease(s.p)), 820, 1.25, 0); k.rect(-300, 420, 1700, 70, '#8a4d24', 10);
  for (const x of [240, 540]) { k.dot(x, 455, 18, '#e0a03a', 7); k.line(`M${x} 455 q0 60 36 60`, '#e0a03a', 16, 5); const q = clamp((s.t - (x < 400 ? 0.55 : 0.8)) / 0.5); if (q < 1) k.group(x, 470, 1, 0, () => { k.g.globalAlpha = k.i.globalAlpha = 1 - q; coat(k, '#e0a02c', Math.sin(s.t * 3) * 12); }); if (q > 0 && q < 1) k.whorl(x, 800, 300 * q + 60, ['#e0a02c', '#6a3a3a', '#f4c84a', '#33204a'], s.t * 7); }
  k.group(840, 470, 1, 0, () => coat(k, '#e0a02c', Math.sin(s.t * 2) * 8));
  return { flow: { dir: 1.4, turb: 0.25, drift: 60, swirls: [[400, 850, 2, 400]] }, vig: 1.2 };
};
S.coat = (k, s) => { room(k, '#3a2d52'); k.cam(540, 800, lerp(1.1, 1.55, ease(s.p)), 0.05 * Math.sin(s.t * 1.2)); k.rect(-300, 420, 1700, 70, '#8a4d24', 10); k.whorl(540, 820, 620, ['#3a2d52', '#5a3a5e', '#1c1a3e', '#7a4a4a'], s.t * 0.6); k.group(540, 470, 1.1, Math.sin(s.t * 1.7) * 0.05, () => coat(k, '#f0b02c', Math.sin(s.t * 2) * 14)); k.glow(540, 700, 520, 'rgba(255,180,60,.28)'); return { flow: { dir: 1.4, turb: 0.3, drift: 50, swirls: [[540, 820, 4, 700]] }, vig: 1.6 }; };
S.run = (k, s) => {
  sky(k, RAGE, s.t * 3); k.cam(540, 880, lerp(0.95, 1.2, s.p), -0.05 + Math.sin(s.t * 9) * 0.012); k.whorl(840, 300, 330, RAGE.sky, s.t * 3);
  k.group(130 - s.t * 90, 1130, 1.1, 0, () => { k.tower({ lit: 0, wall: ['#8a86b0', '#4a4480', '#241d50'] }); k.rect(40, -118, 66, 118, '#ffcf5a', 7); k.glow(80, -60, 420, 'rgba(255,190,70,.8)'); });
  k.shape('M-300 1130 Q300 1090 700 1150 T1600 1190 L1600 2500 L-300 2500Z', k.lin(0, 1100, 500, 1900, '#4a5a4a', '#2a2a58', '#100d33'), 9);
  k.group(270 + s.t * 65, 1165, 1.75, 0, () => k.person({ pose: 'run', t: s.t, coat: '#fbf2dc', rim: '#ffb84a', cap: '#3a2018', w: 7, beard: '#3a2018' })); k.rain(s.T, 0.7, 0.9, 110);
  const fl = Math.max(0, 1 - Math.abs(s.t - 0.9) * 8); return { flow: { dir: 0.1, turb: 0.5, drift: 260, swirls: [[840, 340, 4, 400]] }, flash: fl * 0.5, vig: 1 };
};
// 14. the landing
S.rails = (k, s) => {
  sky(k, RAGE, s.t); k.cam(lerp(400, 680, ease(s.p)), 860, 1.15, 0.05); k.shape('M-400 1100 L1700 980 L1700 2500 L-400 2500Z', k.lin(0, 1000, 500, 1900, ...RAGE.rock), 10);
  const tw = out(s.t / 0.9); for (const [d, col] of [[0, '#d8693a'], [130, '#a8402c']]) { const p = new Path2D(); for (let x = -300; x <= 1500; x += 20) { const b = tw * Math.exp(-Math.pow((x - 560) / 280, 2)), y = 850 + d - Math.sin((x - 560) * 0.017) * 250 * b - b * 130, xx = x + Math.cos((x - 560) * 0.02) * 130 * b; x > -300 ? p.lineTo(xx, y) : p.moveTo(xx, y); } k.i.strokeStyle = '#0b1030'; k.i.lineWidth = 46; k.i.stroke(p); k.line(p, col, 34); k.i.strokeStyle = col; k.i.lineWidth = 28; k.i.stroke(p); k.mark(p, '#ffc08a', 6); }
  for (let n = 0; n < 9; n++) { const x = -220 + n * 200, b = tw * Math.exp(-Math.pow((x - 560) / 300, 2)); k.line(`M${x} 1080 L${x + b * 230 * (n % 2 ? 1 : -1)} ${850 - b * 60}`, '#8a3a34', 24, 8); }
  k.rain(s.T, 0.35); return { flow: { dir: 0.1, turb: 0.4, drift: 90, swirls: [[540, 820, 4, 420]] } };
};
S.stone = (k, s) => {
  sky(k, RAGE, s.t); const q = out((s.t - 0.1) / 1.1), sh = Math.max(0, 0.6 - s.t) * 30; k.cam(540 + Math.sin(s.t * 60) * sh, 860, 1.05 + 0.12 * s.p, -0.04);
  k.shape('M-400 1150 L1700 1100 L1700 2500 L-400 2500Z', k.lin(0, 1100, 500, 1900, ...RAGE.rock), 10); k.line(`M${lerp(700, 200, q)} 1165 H820`, '#f0e2c0', 30);
  k.group(lerp(720, 470, q), 940, 1, -0.5 * q, () => { k.shape('M-240 -200 L180 -240 L270 40 L200 220 L-220 230 L-290 20Z', k.lin(-240, -200, 240, 220, '#d8c8b0', '#8a7f9c', '#3a3262'), 13); k.shape('M-240 -200 L180 -240 L120 -90 L-200 -50Z', '#f0e2c0', 8); k.mark('M-100 40 L-40 120 L-80 190 M90 -20 l40 90', '#1a1236', 8); });
  k.spray(760, 1150, 420, s.t / 1.2, 30, 7, '#c8bcd0'); return { flow: { dir: 3, turb: 0.3, drift: 130 }, flash: Math.max(0, 0.3 - s.t * 2) };
};
S.height = (k, s) => { // fall from the clifftop to the sea and see how far it is
  const y = lerp(300, 2350, ease(s.p * 1.1)); k.fill(k.lin(0, 0, 0, 1920, '#1a1147', '#43207a', '#0f6272')); k.bands(-200, 2100, 12, RAGE.sky, s.t * 2, 80, 0.1); k.cam(540, y + 500, 1, 0.03);
  k.group(300, 620, 0.9, 0, () => { k.tower({ lit: 0, t: s.T }); });
  k.shape('M-300 620 L640 610 L700 900 L620 1300 L720 1700 L640 2200 L760 2700 L-300 3200Z', k.lin(-100, 700, 760, 1500, ...RAGE.rock), 12); for (let n = 0; n < 22; n++) k.line(`M${hash(n) * 600} ${720 + n * 95} l60 90 l-40 70`, n % 2 ? '#7a6fa8' : '#0c0a2a', 14, 4);
  for (let f = 0; f <= 10; f++) k.mark(`M800 ${640 + f * 190} h${f % 5 ? 60 : 130}`, '#ff6a3a', 14); k.mark('M800 640 V2540', '#ff6a3a', 10);
  k.sea(2620, 3300, 5, RAGE.sea, RAGE.foam, s.t * 2, 120); k.spray(700, 2640, 500, KIT.fr(s.t * 0.9), 40, 5);
  return { flow: { dir: 1.55, turb: 0.25, drift: 200 } };
};
// 15. the best guess
const bigWave = (k, t, g) => { // g: 0 swelling .. 1 breaking
  const top = lerp(900, 170, g), p = `M-500 2600 L-500 1250 Q0 1240 260 ${lerp(1150, 760, g)} Q430 ${top} 820 ${top + 20} Q1080 ${top + 90} 1010 ${top + 390} Q960 ${top + 250} 830 ${top + 260} Q600 ${top + 360} 660 1050 Q720 1420 1700 1500 L1700 2600Z`;
  k.shape(p, k.lin(0, top, 300, 1700, '#2fb0a4', '#11607c', '#0a2850'), 13);
  for (let n = 0; n < 8; n++) { const u = n / 8; k.line(`M${-300 + u * 700} ${1330 - u * 30} Q${200 + u * 330} ${lerp(1200, 800, g) + u * 120} ${520 + u * 160} ${top + 130 + u * 130} T${960 - u * 30} ${top + 170 + u * 50}`, ['#8fe0cf', '#0f4a78', '#d8fbf0', '#1b7a8c'][n % 4], 24 - n, 3); }
  for (let n = 0; n < 34; n++) { const u = n / 33, x = lerp(400, 1030, u), y = top + 20 + Math.pow(Math.abs(u - 0.45) * 2, 2) * lerp(60, 270, u); k.dot(x + Math.sin(t * 5 + n) * 12, y + Math.cos(t * 6 + n * 2) * 12, 22 + 40 * hash(n * 3), n % 3 ? '#f6fffa' : '#a8e4da', 0); }
  k.spray(960, top + 200, 420, KIT.fr(t * 0.8), 34, 11, '#f6fffa');
};
S.wave = (k, s) => { sky(k, RAGE, s.t * 3); k.cam(540, 860, lerp(1.1, 0.95, s.p), lerp(0.06, -0.05, s.p)); k.whorl(240, 300, 280, RAGE.sky, s.t * 3); k.group(960, 1330, 0.34, 0, () => island(k, RAGE, 0, { lit: 0 })); bigWave(k, s.T, ease(s.p * 1.15)); k.sea(1560, 1900, 3, RAGE.sea, RAGE.foam, s.t * 2, 80); k.rain(s.T, 0.4, 0.8); return { flow: { dir: -0.5, turb: 0.4, drift: 260, swirls: [[760, 620, -6, 520], [240, 330, 4, 340]] }, glow: 0.6 }; };
S.caught = (k, s) => { sky(k, RAGE, s.t * 3); k.cam(lerp(560, 640, s.p), 1000, lerp(1.1, 1.35, s.p), Math.sin(s.t * 5) * 0.03); bigWave(k, s.T, 1); k.shape('M300 1440 L1700 1380 L1700 2600 L240 2600Z', k.lin(300, 1400, 900, 2000, ...RAGE.rock), 10); [[640, 0.8], [800, 0.9]].forEach(([x, z], n) => k.group(x, 1425 - n * 6, z, -0.12 + Math.sin(s.t * 7 + n) * 0.06, () => k.person({ coat: '#f0b02c', rim: '#fff0b0', cap: '#e0a02c', arms: 1.9 + Math.sin(s.t * 9 + n) * 0.3, back: true, w: 7 }))); k.rain(s.T, 0.6, 0.8, 90); return { flow: { dir: 0.6, turb: 0.4, drift: 300, swirls: [[760, 600, -6, 560]] }, flash: Math.max(0, 0.6 * (1 - (s.d - s.t) * 6)) }; };
S.save = (k, s) => {
  sky(k, RAGE, s.t * 3); k.cam(540, 900, lerp(1.35, 0.92, ease(s.p)), 0.04); k.group(-120, 0, 1, 0, () => k.group(300, 100, 1, 0, () => bigWave(k, s.T, 1)));
  k.shape('M-400 1210 L560 1230 L760 1420 L700 2600 L-400 2600Z', k.lin(-100, 1200, 700, 1900, ...RAGE.rock), 10); k.group(170 + s.t * 70, 1215, 1.35, 0, () => k.person({ pose: 'run', t: s.t, coat: '#fbf2dc', rim: '#fff', cap: '#3a2018', beard: '#3a2018', w: 7 })); k.rain(s.T, 0.6, 0.8, 100);
  return { flow: { dir: 0.3, turb: 0.4, drift: 320, swirls: [[900, 700, -7, 620]] }, flash: Math.max(0, 0.95 * (1 - (s.d - s.t) * 2.2)), vig: 1 };
};
// 16. the fake diary
S.diary = (k, s) => {
  room(k, '#5a3428', '#2a1838'); k.cam(540, 820, lerp(0.95, 1.12, ease(s.p)), -0.06 + 0.05 * s.p); k.shape('M90 420 Q320 370 540 430 Q760 370 990 420 L1010 1220 Q760 1170 540 1230 Q320 1170 70 1220Z', '#6a2a24', 14);
  k.shape('M120 420 Q330 380 540 440 L540 1200 Q330 1150 110 1190Z', k.lin(120, 0, 540, 0, '#f8ecc8', '#ecd6a0', '#b8925e'), 9); k.shape('M960 420 Q750 380 540 440 L540 1200 Q750 1150 970 1190Z', k.lin(540, 0, 960, 0, '#b8925e', '#f4e4b8', '#e4c88c'), 9);
  const m = Math.floor(s.t * 11); for (let n = 0; n < 26 && n < m; n++) { const r = n % 13, x = n < 13 ? 165 : 590, y = 510 + r * 48; let d = `M${x} ${y}`; for (let q = 0; q < 9; q++) d += ` q18 ${(hash(n * 9 + q) - 0.5) * 56} 35 ${(q % 2 ? 6 : -6)}`; k.mark(d, '#2a1a44', 6); }
  const a = Math.min(m, 25), px = (a < 13 ? 165 : 590) + KIT.fr(s.t * 11) * 320, py = 505 + (a % 13) * 48; k.line(`M${px} ${py} L${px + 150} ${py - 260}`, '#f4f0ff', 34, 6); k.mark(`M${px} ${py} l22 -40`, '#0a0d22', 14);
  for (let n = 0; n < 3; n++) { const q = KIT.fr(s.t * 0.6 + n / 3); k.dot(300 + n * 220, 560 + q * 500, 18 * (1 - q * 0.4), '#4f8fc0', 5, 26); }
  return { flow: { dir: 0.1, turb: 0.3, drift: 40, swirls: [[540, 820, 2, 900]] }, vig: 1.3 };
};
S.fake = (k, s) => ({ ...S.diary(k, { ...s, t: 3 + s.t * 0.2, p: 1 }), flash: Math.max(0, 0.3 - s.t), over: (c) => { const q = clamp((s.t - 0.25) / 0.14); if (!q) return; const sh = Math.max(0, 0.5 - s.t) * 30; c.save(); c.translate(540 + Math.sin(s.t * 70) * sh, 800); c.rotate(-0.2); c.scale(3 - 2 * q, 3 - 2 * q); c.globalAlpha = q; c.lineWidth = 22; c.strokeStyle = '#d8231c'; c.strokeRect(-390, -190, 780, 350); c.font = '330px Brush'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 20; c.strokeStyle = '#2a0610'; c.strokeText('FAKE', 0, 0); c.fillStyle = '#ff3b26'; c.fillText('FAKE', 0, 0); c.restore(); } });
// 17. never found: three lights under the sky
S.found = (k, s) => {
  sky(k, DEAD, s.t, 1200); k.cam(540, lerp(980, 780, ease(s.p)), 1.05, 0); [[250, 520], [560, 330], [840, 560]].forEach(([x, y], n) => { const f = 1 - ease((s.t - 0.7 - n * 0.55) / 0.7); k.whorl(x, y, 200, ['#ffe07a', '#1b2450', '#f6a72c', '#2a3566'].map((c, q) => (f < 0.5 && !(q % 2) ? '#33407c' : c)), s.t * (n % 2 ? -1 : 1)); k.dot(x, y, 52 * f + 6, f > 0.4 ? '#fff0b0' : '#5a6fa8', 5); k.glow(x, y, 330, 'rgba(255,190,70,.7)', f); });
  k.sea(1080, 1850, 7, DEAD.sea, DEAD.foam, s.t, 70); return { flow: { dir: 0, turb: 0.35, drift: 100, swirls: [[250, 640, 4, 260], [560, 440, -4, 260], [840, 680, 4, 260]] }, glow: 1.1, vig: 1.3 };
};
// 18-19. the lamp again
S.relight = (k, s) => { const L = ease((s.t - 0.35) / 0.9); const o = S.lens(k, { ...s, lit: L > 0.12 ? 1 : 0, p: s.p * 0.6 + (L > 0.12 ? 0 : 0.3), t: s.t }); if (L > 0.12) { k.g.setTransform(0.5, 0, 0, 0.5, 0, 0); k.g.fillStyle = `rgba(8,12,40,${0.75 * (1 - L)})`; k.g.fillRect(0, 0, 1080, 1920); } return { ...o, flash: Math.max(0, 0.5 - Math.abs(s.t - 0.62) * 2) }; };
S.end = (k, s) => {
  sky(k, N, s.t * 1.3); k.cam(540, 900, lerp(1.4, 1, out(s.p)), lerp(0.06, 0, s.p)); k.whorl(230, 330, 300, ['#ffd257', '#1d4f94', '#ef9f3a', '#14306f'], s.t * 1.3); k.whorl(860, 240, 240, ['#5fb7cf', '#16337a', '#ffe07a', '#20509a'], -s.t * 1.3);
  k.group(540, 1010, 0.85, 0, () => { island(k, N, s.T, { spin: 1.5, x: 70 }); k.group(-170, 4, 0.68, 0, () => k.person({ back: true, lamp: true, coat: '#8c2f2a' })); }); k.sea(1290, 1850, 5, N.sea, N.foam, s.t, 80);
  return { flow: { dir: 0.05, turb: 0.4, drift: 120, swirls: [[260, 400, 4, 380], [850, 320, -4, 320]] }, glow: 1.1, over: (c) => { const q = clamp((s.t - 1) / 0.5); c.save(); c.globalAlpha = q; c.font = '62px Hand'; c.textAlign = 'center'; c.lineWidth = 14; c.lineJoin = 'round'; c.strokeStyle = '#080c24'; for (const [n, l] of ['Flannan Isles, 1900. A true story.', 'A new one every day.'].entries()) { c.strokeText(l, 540, 1570 + n * 74); c.fillStyle = n ? '#ffcf3f' : '#fff6e0'; c.fillText(l, 540, 1570 + n * 74); } c.restore(); } };
};
window.SCENES = S;
})();
