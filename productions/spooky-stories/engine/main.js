// Timeline -> frame. Scenes register themselves in window.SCENES: (kit, s) => paint options.
(() => {
const { Kit, clamp, out, back, hash } = KIT;
const A = new Kit(), B = new Kit(), c = document.getElementById('c').getContext('2d');
let TL, groups, ST;

window.setup = (tl) => {
  TL = tl; ST = tl.style || {};
  const [mw, ml] = ST.captions === 'phrase' ? [6, 26] : [3, 16];
  groups = []; let g = null; // caption chunks: up to 3 words / 16 letters (phrase style: 6 / 26), broken at punctuation
  tl.words.forEach((w) => { const s = g && g.map((x) => x.text).join(' ') + ' ' + w.text; if (!g || g[0].line !== w.line || g.length >= mw || s.length > ml || /[.,?!…]$/.test(g[g.length - 1].text)) groups.push(g = []); g.push(w); });
};
function draw(kit, i, t) { const s = TL.shots[i]; kit.reset(); return SCENES[s.scene](kit, { ...s, t: t - s.start, d: s.end - s.start, p: clamp((t - s.start) / (s.end - s.start)), T: t, n: i }) || {}; }

function captions(t) {
  let gi = -1; groups.forEach((g, i) => { if (t >= g[0].start - 0.06) gi = i; });
  if (gi < 0) return; const g = groups[gi], last = g[g.length - 1];
  if (t > last.end + 0.45 && gi < groups.length - 1) return; // the closing question stays up
  if (ST.captions === 'phrase') return phrase(g, t, gi === groups.length - 1 ? 1 : clamp(1 - (t - last.end - 0.25) / 0.2));
  const words = g.map((w) => ({ ...w, s: w.hot ? 132 : 104, text: w.text.replace(/\.\.\.$/, '…').toUpperCase() }));
  words.forEach((w) => { c.font = `${w.s}px Brush`; w.w = c.measureText(w.text).width; });
  const rows = [[]]; let rw = 0; for (const w of words) { if (rw && rw + w.w > 920) { rows.push([]); rw = 0; } rows[rows.length - 1].push(w); rw += w.w + 34; }
  let y = 1400 - (rows.length - 1) * 66;
  for (const row of rows) {
    const tot = row.reduce((a, w) => a + w.w + 34, -34), fit = Math.min(1, 960 / tot); let x = 540 - tot * fit / 2;
    for (const w of row) {
      const q = clamp((t - w.start + 0.06) / 0.16); if (q > 0) {
        c.save(); c.translate(x + w.w * fit / 2, y + (1 - out(q)) * 36); c.scale(fit * (0.6 + 0.4 * back(q)), fit * (0.6 + 0.4 * back(q))); c.rotate((hash(w.start * 9) - 0.5) * 0.07 + Math.sin(t * 5 + x) * 0.008); c.globalAlpha = q;
        c.font = `${w.s}px Brush`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
        c.lineWidth = 26; c.strokeStyle = '#080c24'; c.strokeText(w.text, 0, 6); c.fillStyle = w.hot ? '#ffcf3f' : '#fff6e0'; c.fillText(w.text, 0, 0); c.restore();
      } x += (w.w + 34) * fit;
    }
    y += 138;
  }
}
// calm captions: the whole phrase fades in at once and stays still
function phrase(g, t, a) {
  c.save(); c.font = '92px Brush'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.globalAlpha = a * clamp((t - g[0].start + 0.1) / 0.18);
  const ws = g.map((w) => ({ hot: w.hot, text: w.text.replace(/\.\.\.$/, '…'), w: 0 })); ws.forEach((w) => { w.w = c.measureText(w.text).width; });
  const tot = ws.reduce((x, w) => x + w.w + 26, -26), rows = [[]]; let r = 0;
  for (const w of ws) { if (tot > 940 && rows.length === 1 && r + w.w / 2 > tot / 2) { rows.push([]); } rows[rows.length - 1].push(w); r += w.w + 26; }
  rows.forEach((row, n) => { let x = 540 - row.reduce((q, w) => q + w.w + 26, -26) / 2; const y = 1440 + (n - (rows.length - 1) / 2) * 112;
    for (const w of row) { c.lineWidth = 22; c.strokeStyle = '#080c24'; c.strokeText(w.text, x, y + 4); c.fillStyle = w.hot ? '#ffcf3f' : '#fff6e0'; c.fillText(w.text, x, y); x += w.w + 26; } });
  c.restore();
}
window.draw = (t) => {
  let i = 0; TL.shots.forEach((s, k) => { if (t >= s.start) i = k; });
  const s = TL.shots[i], TR = s.repaint ?? ST.repaint ?? 0.42 /* seconds a cut takes to repaint itself */, lt = t - s.start, opt = draw(A, i, t), tr = Math.min(TR, (s.end - s.start) * 0.7);
  const mix = i > 0 && lt < tr; if (mix) draw(B, i - 1, t);
  c.drawImage(paint(A.gc, A.ic, mix ? B.gc : null, B.ic, t, { calm: ST.calm, ...opt, trans: lt / tr }), 0, 0);
  if (opt.over) opt.over(c);
  captions(t);
};
})();
