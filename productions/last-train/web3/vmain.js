// Frame renderer (anime version): timeline → state → camera → set + lighting pass → paper/grade → UI.
'use strict';
let TL = null;
const out = document.getElementById('c');
const octx = out.getContext('2d');
let VIGNETTE, PAPER, BLOOM, BLOOM2, ATMO;
const ANIM = { doors: 0.9 };

function setup(tl) {
  TL = tl;
  const hist = {};
  const evs = [];
  for (const b of tl.beats) evs.push({ t: b.start, state: b.state, base: true });
  for (const e of tl.events) evs.push(e);
  evs.sort((a, b) => a.t - b.t || (b.base ? 1 : 0) - (a.base ? 1 : 0));
  for (const e of evs) for (const [k, v] of Object.entries(e.state)) (hist[k] = hist[k] || []).push({ t: e.t, v });
  TL.hist = hist;
  const [v, vx] = mk(OW, OH);
  const g = vx.createRadialGradient(OW / 2, OH * 0.46, OH * 0.3, OW / 2, OH * 0.5, OH * 0.75);
  g.addColorStop(0, 'rgba(10,6,30,0)'); g.addColorStop(1, 'rgba(10,6,30,0.55)');
  vx.fillStyle = g; vx.fillRect(0, 0, OW, OH); VIGNETTE = v;
  // paper texture: soft blotches + fine grain, multiplied very lightly so it feels painted on paper
  const [p, px] = mk(540, 960);
  const id = px.createImageData(540, 960);
  for (let i = 0; i < id.data.length; i += 4) {
    const k = i / 4, x = k % 540, y = (k / 540) | 0;
    const n = 0.55 * rnd01(k * 13) + 0.45 * (0.5 + 0.5 * noise1(x * 0.05 + noise1(y * 0.03, 4) * 3, 7));
    const c = 225 + n * 30;
    id.data[i] = c; id.data[i + 1] = c - 3; id.data[i + 2] = c - 10; id.data[i + 3] = 255;
  }
  px.putImageData(id, 0, 0); PAPER = p;
}

function valAt(k, t) { const h = TL.hist[k]; if (!h) return { v: undefined, since: 0 }; let cur = null, prev = null; for (const e of h) { if (e.t <= t + 1e-6) { prev = cur; cur = e; } else break; } return cur ? { v: cur.v, since: t - cur.t, prev: prev ? prev.v : undefined } : { v: undefined, since: 0 }; }
function beatAt(t) { const b = TL.beats; for (let i = b.length - 1; i >= 0; i--) if (t >= b[i].start) return b[i]; return b[0]; }

function stateAt(t, beat) {
  const st = { ...beat.state };
  for (const e of TL.events) if (e.beat === beat.i && e.t <= t) Object.assign(st, e.state);
  st._beatT = t - beat.start;
  const d = valAt('doors', t);
  const target = st.doors ? 1 : 0, from = d.prev ? 1 : 0;
  st._doors = d.v === undefined ? 0 : (from === target ? target : lerp(from, target, ease.io(clamp(d.since / ANIM.doors))));
  st._girlT = valAt('girl', t).since;
  st._momT = valAt('mother', t).since; st._centerT = valAt('center', t).since; st._stopT = valAt('stop', t).since;
  // train lights: 'off' is a blackout; after 'on' the tubes stay dead ~2.3 s, stutter, then catch
  { const L = valAt('lights', t); st._dark = 0;
    if (L.v === 'off') st._dark = 1;
    else if (L.v === 'on' && L.since < 2.8) st._dark = L.since < 2.3 ? 1 : (noise1(t * 30, 4) > 0 ? 1 : 0); }
  st._contractT = valAt('contract', t).since;
  st._envelopeT = valAt('envelope', t).since;
  st._talk = {}; st._vis = {};
  for (const l of TL.lines) {
    if (t < l.start || t > l.end) continue;
    let a = 0;
    // mouths lead the sound by one frame (reads as in sync); smoothed between frames
    if (l.amp) { const f = (t - l.start) * 30 + 1, i = Math.floor(f), k = f - i, g = (j) => l.amp[Math.min(l.amp.length - 1, Math.max(0, j))] || 0; a = lerp(g(i), g(i + 1), k); }
    else a = 0.5 + 0.5 * Math.sin(t * 22);
    st._talk[l.who] = a;
    st._vis[l.who] = viseme(l, t + 0.03, a);
  }
  return st;
}

// mouth shape from the word being spoken: the letter under the playhead, spread evenly over the word
// A (open: a, ah), O (round: o, u, w), E (wide: e, i, y), M (closed: m, b, p), F (teeth: f, v), rest = small open
function viseme(l, t, amp) {
  if (amp < 0.08) return 'M';
  const w = l.words.find((x) => t >= x.start && t < x.end + 0.04);
  if (!w) return amp > 0.3 ? 'A' : 'M';
  const s = w.text.toLowerCase().replace(/[^a-z]/g, '') || 'a';
  const ch = s[Math.min(s.length - 1, Math.floor(clamp((t - w.start) / Math.max(0.05, w.end - w.start)) * s.length))];
  if ('mbp'.includes(ch)) return 'M';
  if ('fv'.includes(ch)) return 'F';
  if ('ouw'.includes(ch)) return 'O';
  if ('eiy'.includes(ch)) return 'E';
  if ('a'.includes(ch)) return 'A';
  return amp > 0.45 ? 'A' : 'E';
}

function camAt(t, beat) {
  let [x, y, z] = beat.cam;
  for (const c of TL.cams) {
    if (c.t < beat.start - 1e-6 || c.t >= beat.end) continue;
    if (c.t > t) break;
    const d = c.punch ? 0.35 : 0.8; // the move lands as the line starts
    const k = clamp((t - c.t) / d);
    const e = c.punch ? ease.out4(k) : ease.io(k);
    x = lerp(x, c.to[0], e); y = lerp(y, c.to[1], e); z = lerp(z, c.to[2], e);
  }
  const bt = t - beat.start;
  z *= 1 + 0.04 * (1 - ease.out(clamp(bt / 0.5)));
  z *= 1 + Math.min(0.05, bt * 0.006);
  x += noise1(t * 0.5, 11) * 1.2 / z; y += noise1(t * 0.45, 23) * 1.4 / z;
  let sh = 0;
  for (const l of TL.lines) if (l.shake && t >= l.start && t < l.start + 1.2) sh = Math.max(sh, l.shake * (1 - (t - l.start) / 1.2));
  if (beat.fx.shakeAll) sh = Math.max(sh, beat.fx.shakeAll);
  x += noise1(t * 26, 5) * 5 * sh / z; y += noise1(t * 28, 9) * 5 * sh / z;
  return { x, y, z };
}

function render(setName, st, t, cam) {
  const vw = LW / cam.z, vh = LH / cam.z;
  const sx = clamp(cam.x - vw / 2, 0, LW - vw), sy = clamp(cam.y - vh / 2, 0, LH - vh);
  const k = S * cam.z;
  octx.setTransform(k, 0, 0, k, -sx * k, -sy * k);
  D.begin(octx, t);
  const Sx = SETS[setName];
  D.bg = true; Sx.draw(st, t); D.bg = false;
  octx.save(); Sx.light(st, t); octx.restore();
  // painted-background atmosphere: cooler and darker toward the floor, a touch of warm haze up top
  if (!ATMO) { const [a, ax] = mk(4, 64); const g = ax.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,240,230,0)'); g.addColorStop(0.55, 'rgba(120,110,170,0)'); g.addColorStop(1, 'rgba(40,30,80,0.55)'); ax.fillStyle = g; ax.fillRect(0, 0, 4, 64); ATMO = a; }
  octx.save(); octx.globalCompositeOperation = 'multiply'; octx.drawImage(ATMO, 0, 0, LW, LH); octx.restore();
  octx.setTransform(1, 0, 0, 1, 0, 0);
  // anime finish: bloom from the bright parts (small blurred copy, contrast pushes the darks out), very light grain, vignette
  if (!BLOOM) BLOOM = mk(135, 240);
  const [bc, bx] = BLOOM;
  bx.filter = 'none'; bx.globalCompositeOperation = 'source-over'; bx.drawImage(out, 0, 0, 135, 240);
  bx.globalCompositeOperation = 'multiply'; bx.drawImage(bc, 0, 0); bx.drawImage(bc, 0, 0); // ~cube: keeps only highlights
  bx.globalCompositeOperation = 'source-over';
  if (!BLOOM2) BLOOM2 = mk(135, 240);
  const [b2, b2x] = BLOOM2; b2x.clearRect(0, 0, 135, 240); b2x.filter = 'blur(3.5px)'; b2x.drawImage(bc, 0, 0); b2x.filter = 'none';
  octx.save(); octx.globalCompositeOperation = 'screen'; octx.globalAlpha = 0.6; octx.drawImage(b2, 0, 0, OW, OH); octx.restore();
  octx.globalCompositeOperation = 'multiply'; octx.globalAlpha = 0.18; octx.drawImage(PAPER, 0, 0, OW, OH);
  octx.globalCompositeOperation = 'source-over'; octx.globalAlpha = 1;
  octx.drawImage(VIGNETTE, 0, 0);
  return { sx, sy, vw, vh };
}
function toScreen(view, x, y) { return [((x - view.sx) / view.vw) * OW, ((y - view.sy) / view.vh) * OH]; }

function draw(t) {
  const beat = beatAt(t);
  const st = stateAt(t, beat);
  octx.setTransform(1, 0, 0, 1, 0, 0);
  octx.globalCompositeOperation = 'source-over'; octx.globalAlpha = 1;
  octx.fillStyle = '#000'; octx.fillRect(0, 0, OW, OH);
  let view = { sx: 0, sy: 0, vw: LW, vh: LH };
  if (beat.set === 'choice') {
    view = render('train', { girl: 'sit', _beatT: t - beat.start, _doors: 0, _talk: {}, _girlT: 99 }, t, { x: 218, y: 250, z: 1.4 + (t - beat.start) * 0.01 });
    UI.choice(octx, t - beat.start, beat);
  } else if (beat.set !== 'black' && beat.set !== 'title') {
    view = render(beat.set, st, t, camAt(t, beat));
  }
  if (beat.set === 'black') UI.blackText(octx, st, t - beat.start, beat);
  if (beat.set === 'title') UI.title(octx, t - beat.start, beat, st);
  UI.labels(octx, t, beat, view);
  UI.hud(octx, t, beat);
  UI.captions(octx, t);
  const bt = t - beat.start;
  if (beat.music === 'hook' && bt < 0.06) { octx.fillStyle = 'rgba(255,40,40,0.35)'; octx.fillRect(0, 0, OW, OH); }
}
window.setup = setup;
window.draw = draw;
