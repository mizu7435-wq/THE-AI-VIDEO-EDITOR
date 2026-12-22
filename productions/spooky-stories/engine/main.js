// Timeline -> frame. Scenes register themselves in window.SCENES: (kit, s) => paint options.
(() => {
const { Kit, clamp, out, back, hash } = KIT;
const A = new Kit(), B = new Kit(), c = document.getElementById('c').getContext('2d');
const TR = 0.42; // seconds a cut takes to repaint itself
let TL, groups;

window.setup = (tl) => {
  TL = tl;
  groups = []; let g = null; // caption chunks: up to 3 words / 16 letters, broken at punctuation
  tl.words.forEach((w) => { const s = g && g.map((x) => x.text).join(' ') + ' ' + w.text; if (!g || g[0].line !== w.line || g.length >= 3 || s.length > 16 || /[.,?!…]$/.test(g[g.length - 1].text)) groups.push(g = []); g.push(w); });
};
function draw(kit, i, t) { const s = TL.shots[i]; kit.reset(); return SCENES[s.scene](kit, { ...s, t: t - s.start, d: s.end - s.start, p: clamp((t - s.start) / (s.end - s.start)), T: t, n: i }) || {}; }

function captions(t) {
  let gi = -1; groups.forEach((g, i) => { if (t >= g[0].start - 0.06) gi = i; });
  if (gi < 0) return; const g = groups[gi], last = g[g.length - 1];
  if (t > last.end + 0.45 && gi < groups.length - 1) return; // the closing question stays up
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
window.draw = (t) => {
  let i = 0; TL.shots.forEach((s, k) => { if (t >= s.start) i = k; });
  const s = TL.shots[i], lt = t - s.start, opt = draw(A, i, t), tr = Math.min(TR, (s.end - s.start) * 0.7);
  const mix = i > 0 && lt < tr; if (mix) draw(B, i - 1, t);
  c.drawImage(paint(A.gc, A.ic, mix ? B.gc : null, B.ic, t, { ...opt, trans: lt / tr }), 0, 0);
  if (opt.over) opt.over(c);
  captions(t);
};
})();
