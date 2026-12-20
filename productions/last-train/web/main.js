// Frame renderer: timeline → state → pixel world → lighting → camera → bloom/grade → UI.
'use strict';
let TL = null;
const [world, wctx] = mk(LW, LH);       // albedo
const [emis, ectx] = mk(LW, LH);        // emissive
const [lit, lctx] = mk(LW, LH);         // lit result
const [bloom, bctx] = mk(LW / 2, LH / 2);
const [fg, fctx] = mk(LW, LH);         // characters: drawn over albedo and they block emissive
const out = document.getElementById('c');
const octx = out.getContext('2d');
const litData = lctx.createImageData(LW, LH);
const bgCache = new Map();
const ANIM = { doors: 0.9 };
let VIGNETTE, GRAIN = [];

function setup(tl) {
  TL = tl;
  // history of each state key (beat states at beat start + line events), for "time since" and tweens
  const hist = {};
  const push = (k, t, v) => { (hist[k] = hist[k] || []).push({ t, v }); };
  const evs = [];
  for (const b of tl.beats) evs.push({ t: b.start, state: b.state, beat: b.i, base: true });
  for (const e of tl.events) evs.push(e);
  evs.sort((a, b) => a.t - b.t || (b.base ? 1 : 0) - (a.base ? 1 : 0));
  for (const e of evs) for (const [k, v] of Object.entries(e.state)) push(k, e.t, v);
  TL.hist = hist;
  // per-line amplitude lookups
  for (const l of tl.lines) l.amp = l.amp || null;
  // vignette + grain
  const [v, vx] = mk(OW, OH);
  const g = vx.createRadialGradient(OW / 2, OH * 0.46, OH * 0.28, OW / 2, OH * 0.5, OH * 0.72);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.62)');
  vx.fillStyle = g; vx.fillRect(0, 0, OW, OH); VIGNETTE = v;
  for (let k = 0; k < 4; k++) {
    const [gc, gx] = mk(270, 480); const id = gx.createImageData(270, 480);
    for (let i = 0; i < id.data.length; i += 4) { const n = (rnd01(i * 7 + k * 99991) * 255) | 0; id.data[i] = id.data[i + 1] = id.data[i + 2] = n; id.data[i + 3] = 255; }
    gx.putImageData(id, 0, 0); GRAIN.push(gc);
  }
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
  // doors that were set by this very beat (beat starts mid-slide only if a line set it)
  st._girlT = valAt('girl', t).since;
  st._contractT = valAt('contract', t).since;
  st._envelopeT = valAt('envelope', t).since;
  // lip sync: speaking amplitude per character
  st._talk = {};
  for (const l of TL.lines) {
    if (t < l.start || t > l.end) continue;
    let a = 0;
    if (l.amp) { const i = Math.floor((t - l.start) * 30); a = l.amp[Math.min(l.amp.length - 1, Math.max(0, i))] || 0; }
    else a = 0.5 + 0.5 * Math.sin(t * 22);
    st._talk[l.who] = a;
  }
  return st;
}

function camAt(t, beat) {
  let [x, y, z] = beat.cam;
  for (const c of TL.cams) {
    if (c.t < beat.start - 1e-6 || c.t >= beat.end) continue;
    if (c.t > t) break;
    const d = c.punch ? 0.32 : 0.85;
    const k = clamp((t - c.t) / d);
    const e = c.punch ? ease.out4(k) : ease.io(k);
    x = lerp(x, c.to[0], e); y = lerp(y, c.to[1], e); z = lerp(z, c.to[2], e);
  }
  const bt = t - beat.start;
  // cut punch: every new shot lands slightly zoomed in and settles
  z *= 1 + 0.07 * (1 - ease.out(clamp(bt / 0.4)));
  // slow push-in while holding
  z *= 1 + Math.min(0.06, bt * 0.008);
  // handheld drift
  x += noise1(t * 0.6, 11) * 1.4 / z; y += noise1(t * 0.5, 23) * 1.6 / z;
  // shakes
  let sh = 0;
  for (const l of TL.lines) if (l.shake && t >= l.start && t < l.start + 1.2) sh = Math.max(sh, l.shake * (1 - (t - l.start) / 1.2));
  if (beat.fx.shakeAll) sh = Math.max(sh, beat.fx.shakeAll);
  x += noise1(t * 28, 5) * 6 * sh / z; y += noise1(t * 30, 9) * 6 * sh / z;
  return { x, y, z, sh };
}

function drawWorld(beat, st, t) {
  const S = SETS[beat.set];
  const key = beat.set;
  if (!bgCache.has(key)) {
    const [a, ax] = mk(LW, LH), [e, ex] = mk(LW, LH);
    ax.fillStyle = '#000'; ax.fillRect(0, 0, LW, LH); ex.fillStyle = '#000'; ex.fillRect(0, 0, LW, LH);
    S.bg(new P(ax), new P(ex));
    bgCache.set(key, [a, e]);
  }
  const [ba, be] = bgCache.get(key);
  wctx.drawImage(ba, 0, 0); ectx.drawImage(be, 0, 0);
  fctx.clearRect(0, 0, LW, LH);
  S.draw(st, t, new P(wctx), new P(ectx), new P(fctx));
  wctx.drawImage(fg, 0, 0);
  ectx.globalCompositeOperation = 'destination-out'; ectx.drawImage(fg, 0, 0); ectx.globalCompositeOperation = 'source-over';
  const A = wctx.getImageData(0, 0, LW, LH), E = ectx.getImageData(0, 0, LW, LH);
  const glitch = (st.red && noise1(t * 12, 4) > 0.55) ? 2 : 0;
  shade(A, E, S.lights(st, t), S.ambient(st, t), litData, { rgbSplit: glitch, ...(S.shadeOpts || {}) });
  lctx.putImageData(litData, 0, 0);
}

function composite(cam, beat, t) {
  const vw = LW / cam.z, vh = LH / cam.z;
  let sx = clamp(cam.x - vw / 2, 0, LW - vw), sy = clamp(cam.y - vh / 2, 0, LH - vh);
  octx.imageSmoothingEnabled = false;
  octx.globalCompositeOperation = 'source-over';
  octx.globalAlpha = 1;
  octx.drawImage(lit, sx, sy, vw, vh, 0, 0, OW, OH);
  // bloom: bright parts glow (half-res, blurred)
  bctx.filter = 'brightness(0.75) contrast(2.4) blur(2px)';
  bctx.clearRect(0, 0, LW / 2, LH / 2);
  bctx.drawImage(lit, 0, 0, LW / 2, LH / 2);
  bctx.filter = 'none';
  octx.imageSmoothingEnabled = true;
  octx.globalCompositeOperation = 'screen';
  octx.globalAlpha = 0.55;
  octx.drawImage(bloom, sx / 2, sy / 2, vw / 2, vh / 2, 0, 0, OW, OH);
  octx.globalCompositeOperation = 'source-over';
  octx.globalAlpha = 1;
  octx.drawImage(VIGNETTE, 0, 0);
  // grain
  octx.globalAlpha = 0.05; octx.globalCompositeOperation = 'overlay';
  octx.imageSmoothingEnabled = false;
  octx.drawImage(GRAIN[Math.floor(t * 24) % 4], 0, 0, OW, OH);
  octx.globalAlpha = 1; octx.globalCompositeOperation = 'source-over';
  return { sx, sy, vw, vh };
}

function toScreen(view, x, y) { return [((x - view.sx) / view.vw) * OW, ((y - view.sy) / view.vh) * OH]; }

function draw(t) {
  const beat = beatAt(t);
  const st = stateAt(t, beat);
  octx.setTransform(1, 0, 0, 1, 0, 0);
  octx.fillStyle = '#000'; octx.fillRect(0, 0, OW, OH);
  let view = { sx: 0, sy: 0, vw: LW, vh: LH };
  if (beat.set === 'choice') {
    drawWorld({ set: 'train' }, { girl: 'sit', red: 0, flicker: 0, _beatT: t - beat.start, _doors: 0, _talk: {}, _girlT: 99 }, t);
    view = composite({ x: 218, y: 250, z: 1.4 + (t - beat.start) * 0.01, sh: 0 }, beat, t);
    UI.choice(octx, t - beat.start, beat);
  } else if (beat.set !== 'black' && beat.set !== 'title') {
    drawWorld(beat, st, t);
    const cam = camAt(t, beat);
    view = composite(cam, beat, t);
  }
  if (beat.set === 'black') UI.blackText(octx, st, t - beat.start, beat);
  if (beat.set === 'title') UI.title(octx, t - beat.start, beat, st);
  UI.labels(octx, t, beat, view);
  UI.hud(octx, t, beat);
  UI.captions(octx, t);
  // cut flash: 2 frames of white-ish at hard cuts into scares
  const bt = t - beat.start;
  if (beat.music === 'hook' && bt < 0.06) { octx.fillStyle = 'rgba(255,40,40,0.35)'; octx.fillRect(0, 0, OW, OH); }
}

window.setup = setup;
window.draw = draw;
