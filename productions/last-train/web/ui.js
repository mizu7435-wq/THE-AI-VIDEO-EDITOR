// Full-resolution UI: object tags, punchy captions, wallet HUD, title cards, the end choice.
'use strict';
const PX = '"PS2P"', CAP = '"MontBlack"', VT = '"VT"';
const SPK = { nar: '#ffd23c', you: '#ff9a4a', elias: '#8fd8ff', girl: '#c9e3ff', ann: '#ff6b6b' };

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
      ctx.strokeStyle = '#ffd23c'; ctx.lineWidth = 6;
      const ms = 26 * pulse;
      ctx.strokeRect(px - ms / 2, py - ms / 2, ms, ms);
      ctx.fillStyle = '#ffd23c'; ctx.fillRect(px - 5, py - 5, 10, 10);
      // leader line (stepped, pixel-ish)
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(lerp(px, ex, k1), lerp(py, ey, k1)); ctx.stroke();
      if (lt > 0.18) {
        const n = Math.min(L.text.length, Math.floor((lt - 0.18) * 38));
        const s = L.text.slice(0, n) + (n < L.text.length && Math.floor(lt * 8) % 2 ? '_' : '');
        ctx.font = `34px ${PX}`;
        const w = ctx.measureText(L.text).width + 44, h = 72;
        let bx = right ? ex : ex - w, by = ey - h / 2;
        bx = clamp(bx, 30, OW - 30 - w); by = clamp(by, 140, OH - 560);
        const pop = ease.back(clamp((lt - 0.18) / 0.2));
        ctx.translate(bx + (right ? 0 : w), by + h / 2); ctx.scale(pop, pop); ctx.translate(-(bx + (right ? 0 : w)), -(by + h / 2));
        ctx.fillStyle = 'rgba(8,8,16,0.92)'; ctx.fillRect(bx, by, w, h);
        ctx.fillStyle = '#ffd23c'; ctx.fillRect(bx, by, w, 6); ctx.fillRect(bx, by + h - 6, w, 6); ctx.fillRect(bx, by, 6, h); ctx.fillRect(bx + w - 6, by, 6, h);
        ctx.fillStyle = '#ffd23c'; ctx.fillRect(bx + (right ? -12 : w + 2), by + h / 2 - 5, 10, 10);
        txt(ctx, s, bx + 22, by + h / 2 + 3, { font: `34px ${PX}`, fill: '#ffffff', align: 'left' });
      }
      ctx.restore();
    }
  },

  // ── captions: 1–3 words at a time, heavy font, the key word coloured per speaker
  captions(ctx, t) {
    const l = TL.lines.find((x) => t >= x.start - 0.05 && t <= x.end + 0.25);
    if (!l) return;
    if (!l._chunks) l._chunks = chunkWords(l.words);
    const c = l._chunks.find((ch, i) => t >= ch.start - 0.04 && (i === l._chunks.length - 1 ? t <= l.end + 0.25 : t < l._chunks[i + 1].start - 0.04));
    if (!c) return;
    const k = clamp((t - c.start + 0.04) / 0.12);
    const sc = 0.82 + 0.18 * ease.back(k);
    const y = 1500;
    ctx.save();
    ctx.translate(OW / 2, y); ctx.scale(sc, sc);
    let size = 92;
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
      const name = { you: 'YOU', elias: 'ELIAS', girl: '???', ann: 'ANNOUNCEMENT' }[l.who];
      txt(ctx, name, OW / 2, y - 92, { font: `28px ${PX}`, fill: SPK[l.who], stroke: '#0a0a12', sw: 10 });
    }
  },

  // ── wallet HUD (you are the player; money is the score)
  hud(ctx, t, beat) {
    const first = TL.beats.find((b) => b.set === 'room');
    if (!first || t < first.start || ['title', 'choice', 'phone', 'black'].includes(beat.set)) return;
    const cash = TL.beats.find((b) => b.state.phone === 'cash');
    let v = 12.4;
    if (cash && t > cash.start + 0.2) v = 12.4 + 6000 * ease.out(clamp((t - cash.start - 0.2) / 1.4));
    const s = v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const x = 54, y = 120;
    ctx.fillStyle = 'rgba(8,8,16,0.75)'; ctx.fillRect(x, y, 430, 86);
    ctx.fillStyle = '#ffd23c'; ctx.fillRect(x, y, 8, 86);
    txt(ctx, 'WALLET', x + 28, y + 26, { font: `22px ${PX}`, fill: '#a8a8c0', align: 'left' });
    const flash = cash && t > cash.start + 0.2 && t < cash.start + 2 ? '#ffd23c' : '#ffffff';
    txt(ctx, `${s} DH`, x + 28, y + 62, { font: `32px ${PX}`, fill: flash, align: 'left' });
    txt(ctx, 'MISSION 001', OW - 54, y + 26, { font: `22px ${PX}`, fill: '#a8a8c0', align: 'right' });
    txt(ctx, 'QUALITY INSPECTION', OW - 54, y + 62, { font: `22px ${PX}`, fill: '#ffffff', align: 'right' });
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
      txt(ctx, 'MISSION 001', OW / 2, 800, { font: `72px ${PX}`, fill: '#ffffff', stroke: '#c81e2a', sw: 10 });
      txt(ctx, 'NEXT STOP: ???', OW / 2, 960, { font: `36px ${PX}`, fill: '#ff6b6b' });
      txt(ctx, 'FOLLOW FOR MISSION 002', OW / 2, 1120, { font: `30px ${PX}`, fill: '#ffd23c' });
    } else {
      txt(ctx, 'THE LAST', OW / 2 + jit, 700, { font: `96px ${PX}`, fill: '#ffffff', stroke: '#c81e2a', sw: 14 });
      txt(ctx, 'TRAIN', OW / 2 - jit, 840, { font: `150px ${PX}`, fill: '#ffffff', stroke: '#c81e2a', sw: 16 });
      txt(ctx, 'MISSION 001', OW / 2, 1010, { font: `40px ${PX}`, fill: '#ffd23c' });
      txt(ctx, 'THE QUALITY INSPECTION', OW / 2, 1080, { font: `34px ${PX}`, fill: '#e8e8f0' });
    }
    ctx.restore();
  },

  choice(ctx, bt, beat) {
    ctx.fillStyle = 'rgba(4,4,10,0.62)'; ctx.fillRect(0, 0, OW, OH);
    const k = ease.back(clamp(bt / 0.35));
    txt(ctx, 'WHAT WOULD', OW / 2, 330, { font: `${Math.round(64 * k)}px ${PX}`, fill: '#ffffff', stroke: '#000', sw: 10 });
    txt(ctx, 'YOU DO?', OW / 2, 430, { font: `${Math.round(80 * k)}px ${PX}`, fill: '#ffd23c', stroke: '#000', sw: 10 });
    txt(ctx, 'TOMORROW, SHE WILL ASK YOU FOR SOMETHING.', OW / 2, 540, { font: `24px ${PX}`, fill: '#c9e3ff' });
    const opts = [
      ['A', 'TAKE THE PAPER BAG', '#ffd23c'],
      ['B', 'WALK HER TO CENTRAL', '#8fd8ff'],
      ['C', 'IGNORE HER. GET PAID.', '#7cff9a'],
    ];
    for (const [i, [key, label, col]] of opts.entries()) {
      const at = 0.6 + i * 0.45;
      if (bt < at) continue;
      const kk = ease.out4(clamp((bt - at) / 0.3));
      const y = 700 + i * 190, x = 90 + (1 - kk) * -700;
      const sel = Math.floor(bt * 2.2) % 3 === i && bt > 2.4;
      ctx.fillStyle = sel ? 'rgba(40,36,10,0.95)' : 'rgba(10,10,20,0.92)'; ctx.fillRect(x, y, OW - 180, 150);
      ctx.fillStyle = col; ctx.fillRect(x, y, OW - 180, 6); ctx.fillRect(x, y + 144, OW - 180, 6); ctx.fillRect(x, y, 6, 150); ctx.fillRect(x + OW - 186, y, 6, 150);
      ctx.fillStyle = col; ctx.fillRect(x + 30, y + 35, 80, 80);
      txt(ctx, key, x + 70, y + 79, { font: `52px ${PX}`, fill: '#0a0a12' });
      txt(ctx, label, x + 140, y + 79, { font: `32px ${PX}`, fill: '#ffffff', align: 'left' });
      if (sel) txt(ctx, '▶', x - 40, y + 79, { font: `40px ${PX}`, fill: col });
    }
    if (bt > 2.2) {
      const blink = Math.floor(bt * 3) % 2;
      txt(ctx, 'COMMENT A, B OR C', OW / 2, 1360 + 0, { font: `40px ${PX}`, fill: blink ? '#ffffff' : '#ffd23c', stroke: '#000', sw: 8 });
      txt(ctx, 'THE MOST VOTED CHOICE HAPPENS IN MISSION 002', OW / 2, 1440, { font: `20px ${PX}`, fill: '#a8a8c0' });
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
    if (/[.?!,…]$|\.\.\.$/.test(w.text) || cur.length >= 3 || chars > 13) flush();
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
