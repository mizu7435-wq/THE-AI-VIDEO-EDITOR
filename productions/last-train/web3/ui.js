// Full-resolution UI: object tags, punchy captions, wallet HUD, title cards, the end choice.
'use strict';
const PX = '"MontBlack"', CAP = '"MontBlack"', HAND = '"Hand"';
const SPK = { nar: '#ffd23c', you: '#ff9a4a', elias: '#8fd8ff', girl: '#c9e3ff', ann: '#ff6b6b', mom: '#ffc9a0' };

function txt(ctx, s, x, y, { font = `40px ${PX}`, fill = '#fff', stroke = null, sw = 0, align = 'center', base = 'middle' } = {}) {
  ctx.font = font; ctx.textAlign = align; ctx.textBaseline = base;
  if (stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = sw; ctx.strokeStyle = stroke; ctx.strokeText(s, x, y); }
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}

const UI = {
  // ── object tags: marker on the thing, leader line, a box that types in, then glitches out
  labels(ctx, t, beat, view) {
    for (const L of TL.labels) {
      if (L.beat !== beat.i) continue;
      const lt = t - L.t;
      if (lt < 0 || lt > L.dur) continue;
      const [px, py] = toScreen(view, L.at[0], L.at[1]);
      const out = lt > L.dur - 0.3 ? (lt - (L.dur - 0.3)) / 0.3 : 0;
      if (out > 0 && Math.floor(lt * 30) % 2) continue; // glitch blink on the way out
      const right = px < OW * 0.55;
      const up = py > 520;
      const ex = px + (right ? 1 : -1) * 120, ey = py + (up ? -150 : 150);
      const k1 = ease.out(clamp(lt / 0.22));
      ctx.save();
      // marker
      const pulse = 1 + 0.25 * Math.sin(lt * 10);
      ctx.strokeStyle = '#1d1830'; ctx.lineWidth = 12; ctx.lineCap = 'round';
      const ms = 14 * pulse;
      ctx.beginPath(); ctx.arc(px, py, ms + 6, 0, Math.PI * 2); ctx.stroke(); ctx.strokeStyle = '#ffd23c'; ctx.lineWidth = 6; ctx.stroke();
      ctx.fillStyle = '#ffd23c'; ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2); ctx.fill();
      // leader line (stepped, pixel-ish)
      ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px, lerp(py, ey, k1), lerp(px, ex, k1), lerp(py, ey, k1)); ctx.strokeStyle = '#1d1830'; ctx.lineWidth = 12; ctx.stroke(); ctx.strokeStyle = '#ffd23c'; ctx.lineWidth = 6; ctx.stroke();
      if (lt > 0.18) {
        const n = Math.min(L.text.length, Math.floor((lt - 0.18) * 38));
        const s = L.text.slice(0, n) + (n < L.text.length && Math.floor(lt * 8) % 2 ? '_' : '');
        ctx.font = `44px ${PX}`;
        const w = ctx.measureText(L.text).width + 48, h = 80;
        let bx = right ? ex : ex - w, by = ey - h / 2;
        bx = clamp(bx, 30, OW - 30 - w); by = clamp(by, 140, OH - 560);
        const pop = ease.back(clamp((lt - 0.18) / 0.2));
        ctx.translate(bx + (right ? 0 : w), by + h / 2); ctx.scale(pop, pop); ctx.translate(-(bx + (right ? 0 : w)), -(by + h / 2));
        ctx.rotate((right ? -1 : 1) * 0.02);
        ctx.fillStyle = '#ffd23c'; roundRect(ctx, bx, by, w, h, 18); ctx.fill();
        ctx.lineWidth = 6; ctx.strokeStyle = '#1d1830'; ctx.stroke();
        txt(ctx, s, bx + 24, by + h / 2 + 3, { font: `44px ${PX}`, fill: '#1d1830', align: 'left' });
      }
      ctx.restore();
    }
  },

  // ── captions: 1–3 words at a time, heavy font, the key word coloured per speaker
  captions(ctx, t) {
    const LEAD = 0.14; // captions land a hair before the word: reads as in sync, never late
    const l = TL.lines.find((x) => t >= x.start - LEAD - 0.02 && t <= x.end + 0.25);
    if (!l) return;
    if (!l._chunks) l._chunks = chunkWords(l.words);
    const c = l._chunks.find((ch, i) => t >= ch.start - LEAD && (i === l._chunks.length - 1 ? t <= l.end + 0.25 : t < l._chunks[i + 1].start - LEAD));
    if (!c) return;
    const k = clamp((t - c.start + LEAD) / 0.09);
    const sc = 0.82 + 0.18 * ease.back(k);
    const y = 1500;
    ctx.save();
    ctx.translate(OW / 2, y); ctx.scale(sc, sc);
    let size = 88;
    ctx.font = `${size}px ${CAP}`;
    const words = c.words.map((w) => w.text.toUpperCase());
    let total = words.reduce((s, w) => s + ctx.measureText(w + ' ').width, 0);
    if (total > OW - 120) { size = Math.floor(size * (OW - 120) / total); ctx.font = `${size}px ${CAP}`; total = words.reduce((s, w) => s + ctx.measureText(w + ' ').width, 0); }
    let x = -total / 2;
    const hi = c.hi;
    for (const [i, w] of words.entries()) {
      const ww = ctx.measureText(w + ' ').width;
      const col = i === hi ? (SPK[l.who] || '#ffd23c') : '#ffffff';
      ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.2; ctx.strokeStyle = '#0a0a12';
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.strokeText(w, x, 0); ctx.fillStyle = col; ctx.fillText(w, x, 0);
      x += ww;
    }
    ctx.restore();
    // speaker tag for dialogue (not the narrator)
    if (l.who !== 'nar') {
      const name = { you: 'YOU', elias: 'ELIAS', girl: '???', ann: 'ANNOUNCEMENT', mom: 'THE WOMAN' }[l.who];
      txt(ctx, name, OW / 2, y - 92, { font: `34px ${PX}`, fill: SPK[l.who], stroke: '#0a0a12', sw: 10 });
    }
  },

  // ── wallet HUD (you are the player; money is the score)
  hud(ctx, t, beat) {
    const M = TL.meta || {};
    const first = TL.beats.find((b) => b.set === (M.hudFrom || 'room'));
    if (!first || t < first.start || ['title', 'choice', 'phone', 'black', 'rabbit'].includes(beat.set)) return;
    const cash = TL.beats.find((b) => b.state.phone === 'cash' || b.state.cash);
    const w0 = M.wallet ?? 12.4;
    let v = w0;
    if (cash && t > cash.start + 0.2) v = w0 + (M.pay ?? 6000) * ease.out(clamp((t - cash.start - 0.2) / 1.4));
    const s = v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const x = 54, y = 120;
    ctx.fillStyle = 'rgba(16,14,30,0.78)'; roundRect(ctx, x, y, 430, 86, 20); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#ffd23c'; ctx.stroke();
    txt(ctx, 'WALLET', x + 28, y + 26, { font: `22px ${PX}`, fill: '#a8a8c0', align: 'left' });
    const flash = cash && t > cash.start + 0.2 && t < cash.start + 2 ? '#ffd23c' : '#ffffff';
    txt(ctx, `$${s}`, x + 28, y + 62, { font: `32px ${PX}`, fill: flash, align: 'left' });
    txt(ctx, M.mission || 'MISSION 001', OW - 54, y + 26, { font: `22px ${PX}`, fill: '#a8a8c0', align: 'right' });
    txt(ctx, M.hudName || 'QUALITY INSPECTION', OW - 54, y + 62, { font: `22px ${PX}`, fill: '#ffffff', align: 'right' });
  },

  blackText(ctx, st, bt, beat) {
    if (st.text === 'REWIND') {
      // VHS rewind: scanlines, wobbling text, ◀◀
      for (let y = 0; y < OH; y += 8) { ctx.fillStyle = `rgba(255,255,255,${0.03 + 0.03 * rnd01(y + Math.floor(bt * 30) * 977)})`; ctx.fillRect(0, y, OW, 3); }
      const off = Math.sin(bt * 40) * 6;
      txt(ctx, '◀◀ REWIND', OW / 2 + off, 640, { font: `64px ${PX}`, fill: '#ffffff', stroke: '#000', sw: 8 });
      txt(ctx, '48 HOURS EARLIER', OW / 2, 760, { font: `34px ${PX}`, fill: '#ffd23c' });
    } else if (st.text === '$') {
      const k = ease.back(clamp(st._beatT2 || 1));
      txt(ctx, '$', OW / 2, 700, { font: `260px ${PX}`, fill: '#ffd23c', stroke: '#3a2a00', sw: 20 });
    }
  },

  title(ctx, bt, beat, st) {
    ctx.fillStyle = '#05040a'; ctx.fillRect(0, 0, OW, OH);
    // red tunnel glow behind the logo
    const g = ctx.createRadialGradient(OW / 2, 820, 20, OW / 2, 820, 700);
    g.addColorStop(0, 'rgba(200,20,40,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, OW, OH);
    const k = ease.out(clamp(bt / 0.5));
    const jit = bt < 0.4 ? (rnd01(Math.floor(bt * 60)) - 0.5) * 30 : 0;
    ctx.save(); ctx.globalAlpha = k;
    if (st.end) {
      txt(ctx, 'END OF', OW / 2, 700, { font: `48px ${PX}`, fill: '#a8a8c0' });
      const M = TL.meta || {};
      txt(ctx, M.mission || 'MISSION 001', OW / 2, 800, { font: `72px ${PX}`, fill: '#ffffff', stroke: '#c81e2a', sw: 10 });
      txt(ctx, 'NEXT STOP: ???', OW / 2, 960, { font: `36px ${PX}`, fill: '#ff6b6b' });
      txt(ctx, `FOLLOW FOR ${M.next || 'MISSION 002'}`, OW / 2, 1120, { font: `30px ${PX}`, fill: '#ffd23c' });
    } else {
      txt(ctx, 'THE LAST', OW / 2 + jit, 700, { font: `96px ${PX}`, fill: '#ffffff', stroke: '#c81e2a', sw: 14 });
      txt(ctx, 'TRAIN', OW / 2 - jit, 840, { font: `150px ${PX}`, fill: '#ffffff', stroke: '#c81e2a', sw: 16 });
      const M = TL.meta || {};
      txt(ctx, M.mission || 'MISSION 001', OW / 2, 1010, { font: `40px ${PX}`, fill: '#ffd23c' });
      txt(ctx, M.name || 'THE QUALITY INSPECTION', OW / 2, 1080, { font: `34px ${PX}`, fill: '#e8e8f0' });
    }
    ctx.restore();
  },

  choice(ctx, bt, beat) {
    ctx.fillStyle = 'rgba(4,4,10,0.62)'; ctx.fillRect(0, 0, OW, OH);
    const k = ease.back(clamp(bt / 0.35));
    txt(ctx, 'WHAT WOULD', OW / 2, 330, { font: `${Math.round(64 * k)}px ${PX}`, fill: '#ffffff', stroke: '#000', sw: 10 });
    txt(ctx, 'YOU DO?', OW / 2, 430, { font: `${Math.round(80 * k)}px ${PX}`, fill: '#ffd23c', stroke: '#000', sw: 10 });
    const C = (TL.meta || {}).choice || {};
    txt(ctx, C.sub || 'THE NEXT STATION IS COMING UP.', OW / 2, 540, { font: `26px ${PX}`, fill: '#c9e3ff' });
    const opts = C.opts || [
      ['A', 'PRESS THE BUTTON', '#ff8a8a'],
      ['B', "DON'T PRESS IT", '#8fd8ff'],
    ];
    for (const [i, [key, label, col]] of opts.entries()) {
      const at = 0.6 + i * 0.45;
      if (bt < at) continue;
      const kk = ease.out4(clamp((bt - at) / 0.3));
      const y = 760 + i * 210, x = 90 + (1 - kk) * -700;
      const sel = Math.floor(bt * 2.2) % 2 === i && bt > 2.4;
      ctx.fillStyle = sel ? '#2c2a44' : '#181628'; roundRect(ctx, x, y, OW - 180, 150, 30); ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = col; ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + 70, y + 75, 42, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#1d1830'; ctx.stroke();
      txt(ctx, key, x + 70, y + 79, { font: `52px ${PX}`, fill: '#0a0a12' });
      txt(ctx, label, x + 140, y + 79, { font: `32px ${PX}`, fill: '#ffffff', align: 'left' });
      if (sel) txt(ctx, '▶', x - 40, y + 79, { font: `40px ${PX}`, fill: col });
    }
    if (bt > 2.2) {
      const blink = Math.floor(bt * 3) % 2;
      txt(ctx, 'COMMENT A OR B', OW / 2, 1360 + 0, { font: `40px ${PX}`, fill: blink ? '#ffffff' : '#ffd23c', stroke: '#000', sw: 8 });
      txt(ctx, `THE MOST VOTED CHOICE HAPPENS IN ${(TL.meta || {}).next || 'MISSION 002'}`, OW / 2, 1440, { font: `20px ${PX}`, fill: '#a8a8c0' });
    }
  },
};

function chunkWords(words) {
  const out = [];
  let cur = [];
  const flush = () => { if (!cur.length) return; out.push({ words: cur, start: cur[0].start }); cur = []; };
  for (const w of words) {
    cur.push(w);
    const chars = cur.map((x) => x.text).join(' ').length;
    if (/[.?!,…]$|\.\.\.$/.test(w.text) || cur.length >= 4 || chars > 17) flush();
  }
  flush();
  // highlight: the longest "content" word (or a number) in each chunk
  const STOP = new Set(['the', 'a', 'an', 'and', 'to', 'of', 'you', 'i', 'it', 'is', 'in', 'for', 'that', 'my', 'me', 'your', 'be', 'so', 'or', 'but', "it's", "you're", 'at', 'on', 'this', 'was', 'are']);
  for (const c of out) {
    let best = -1, bs = -1;
    c.words.forEach((w, i) => { const s = w.text.replace(/[^a-z0-9]/gi, ''); const sc = STOP.has(s.toLowerCase()) ? 0 : s.length + (/\d/.test(s) ? 10 : 0); if (sc > bs) { bs = sc; best = i; } });
    c.hi = bs > 3 ? best : -1;
  }
  return out;
}

function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
