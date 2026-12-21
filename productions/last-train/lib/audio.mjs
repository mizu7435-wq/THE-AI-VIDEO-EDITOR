// Generated score + sound effects for The Last Train (no samples, no licensing questions).
// Score: one 120 bpm grid so sections swap on any cut and stay in time; each section is a mood (see makeScore).
import fs from 'node:fs';

export const SR = 44100;
const TAU = Math.PI * 2;
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

class Bus {
  constructor(n) { this.L = new Float32Array(n); this.R = new Float32Array(n); this.n = n; }
  add(t0, buf, gain = 1, pan = 0) { // buf: Float32Array mono or {L,R}
    const s = Math.floor(t0 * SR);
    const gl = gain * Math.min(1, 1 - pan), gr = gain * Math.min(1, 1 + pan);
    if (buf.L) { for (let i = 0; i < buf.L.length; i++) { const j = s + i; if (j < 0 || j >= this.n) continue; this.L[j] += buf.L[i] * gl; this.R[j] += buf.R[i] * gr; } return; }
    for (let i = 0; i < buf.length; i++) { const j = s + i; if (j < 0 || j >= this.n) continue; this.L[j] += buf[i] * gl; this.R[j] += buf[i] * gr; }
  }
}
const buf = (sec) => new Float32Array(Math.max(1, Math.floor(sec * SR)));
function lp(x, cut) { const y = new Float32Array(x.length); let s = 0; for (let i = 0; i < x.length; i++) { const c = typeof cut === 'function' ? cut(i / SR) : cut; const a = 1 - Math.exp(-TAU * c / SR); s += a * (x[i] - s); y[i] = s; } return y; }
function hp(x, cut) { const l = lp(x, cut); const y = new Float32Array(x.length); for (let i = 0; i < x.length; i++) y[i] = x[i] - l[i]; return y; }
function bp(x, lo, hi) { return lp(hp(x, lo), hi); }
function noise(sec, seed = 1) { const r = rng(seed); const b = buf(sec); for (let i = 0; i < b.length; i++) b[i] = r() * 2 - 1; return b; }
function env(b, a, d, curve = 1) { const n = b.length; for (let i = 0; i < n; i++) { const t = i / SR; const e = t < a ? t / a : Math.pow(Math.max(0, 1 - (t - a) / d), curve); b[i] *= e; } return b; }
function tanh(b, drive) { for (let i = 0; i < b.length; i++) b[i] = Math.tanh(b[i] * drive) / Math.tanh(drive); return b; }
function verb(x, mix = 0.3, size = 1) { // small Schroeder reverb, mono in → stereo out
  const n = x.length + Math.floor(SR * 1.6 * size);
  const L = new Float32Array(n), R = new Float32Array(n);
  const combs = [1116, 1188, 1277, 1356, 1422, 1491].map((d) => Math.floor(d * size * 1.6));
  for (const [k, d] of combs.entries()) {
    const line = new Float32Array(n); const fb = 0.8;
    for (let i = 0; i < n; i++) { const inp = i < x.length ? x[i] : 0; const v = inp + (i >= d ? line[i - d] * fb : 0); line[i] = v; (k % 2 ? R : L)[i] += v * 0.08; }
  }
  for (let i = 0; i < n; i++) { const d = i < x.length ? x[i] : 0; L[i] = d * (1 - mix) + L[i] * mix; R[i] = d * (1 - mix) + R[i] * mix; }
  return { L, R };
}

// ───────── instruments ─────────
function kick(gain = 1, f0 = 150, f1 = 45, dec = 0.3) { const b = buf(dec + 0.05); let ph = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; const f = f1 + (f0 - f1) * Math.exp(-t * 30); ph += f / SR; b[i] = Math.sin(TAU * ph) * Math.exp(-t / dec * 2.2) * gain; } return b; }
function e808(note, len, drive = 1.5) { const b = buf(len); let ph = 0; const f = midi(note); for (let i = 0; i < b.length; i++) { const t = i / SR; const ff = f * (1 + 1.5 * Math.exp(-t * 40)); ph += ff / SR; b[i] = Math.sin(TAU * ph) * Math.min(1, t * 400) * Math.exp(-t * 1.2) * Math.min(1, (len - t) * 30); } return tanh(b, drive); }
function snare(g = 1, seed = 3) { const n = hp(noise(0.25, seed), 1200); const b = buf(0.25); for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] = (n[i] * Math.exp(-t * 18) * 0.8 + Math.sin(TAU * 185 * t) * Math.exp(-t * 30) * 0.5) * g; } return b; }
function clap(g = 1) { const n = bp(noise(0.3, 9), 900, 3000); const b = buf(0.3); for (let i = 0; i < b.length; i++) { const t = i / SR; const e = t < 0.03 ? (Math.floor(t / 0.009) % 2 ? 0.4 : 1) : Math.exp(-(t - 0.03) * 16); b[i] = n[i] * e * g; } return b; }
function hat(g = 0.3, len = 0.05, seed = 5) { const n = hp(noise(len, seed), 7000); return env(n, 0.001, len, 2).map((v) => v * g); }
function rhodes(notes, len, g = 0.12) { const b = buf(len); for (const n of notes) { const f = midi(n); for (let i = 0; i < b.length; i++) { const t = i / SR; const e = Math.min(1, t * 80) * Math.exp(-t * 0.9); b[i] += (Math.sin(TAU * f * t + 0.6 * Math.sin(TAU * f * 2 * t) * Math.exp(-t * 3)) * e) * g; } } return b; }
function pad(notes, len, g = 0.05, bright = 0.3) { const b = buf(len); for (const n of notes) { const f = midi(n); for (let k = -1; k <= 1; k++) { const ff = f * (1 + k * 0.004); let ph = Math.random(); for (let i = 0; i < b.length; i++) { ph += ff / SR; b[i] += ((ph % 1) * 2 - 1) * g / 3; } } } const y = lp(b, 400 + bright * 2000); const a = Math.min(0.6, len / 3); for (let i = 0; i < y.length; i++) { const t = i / SR; y[i] *= Math.min(1, t / a) * Math.min(1, (len - t) / a); } return y; }
function bell(note, len = 2.5, g = 0.18) { const b = buf(len); const f = midi(note); for (let i = 0; i < b.length; i++) { const t = i / SR; const e = Math.exp(-t * 2.2) * Math.min(1, t * 2000); b[i] = (Math.sin(TAU * f * t) + 0.5 * Math.sin(TAU * f * 2.76 * t) * Math.exp(-t * 4) + 0.25 * Math.sin(TAU * f * 5.4 * t) * Math.exp(-t * 7)) * e * g * (1 + 0.004 * Math.sin(TAU * 5 * t)); } return b; }
function pluck(note, len = 0.35, g = 0.12) { const b = buf(len); const f = midi(note); let ph = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; ph += f / SR; const saw = (ph % 1) * 2 - 1; b[i] = saw * Math.exp(-t * 9) * g; } return lp(b, (t) => 600 + 4000 * Math.exp(-t * 14)); }

// ───────── score ─────────
const CH = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 65]]; // Am7 Fmaj7 Cmaj7 G7
const ROOT = [33, 29, 36, 31];
const BOX = [76, 74, 72, 71, 72, 69, 67, 69, 72, 71, 69, 64]; // music-box lullaby, A minor
const LEAD = [69, 72, 76, 74, 72, 69, 67, 69];

// whispered phrases for the creepy sections (lib/whispers.py); 16-bit mono wav → Float32 at SR, resampled by `rate`
function readWav(file, rate = 1) {
  const b = fs.readFileSync(file);
  let o = 12; while (o < b.length - 8 && b.toString('ascii', o, o + 4) !== 'data') o += 8 + b.readUInt32LE(o + 4);
  const sr = b.readUInt32LE(24), ch = b.readUInt16LE(22), n = Math.floor((b.length - o - 8) / (2 * ch));
  const src = new Float32Array(n); for (let i = 0; i < n; i++) src[i] = b.readInt16LE(o + 8 + i * 2 * ch) / 32768;
  const step = (sr / SR) * rate, m = Math.floor(n / step), y = new Float32Array(m);
  for (let i = 0; i < m; i++) { const x = i * step, j = Math.floor(x), f = x - j; y[i] = (src[j] || 0) * (1 - f) + (src[j + 1] || 0) * f; }
  return y;
}
function whisperBank(dir) {
  const out = [];
  if (!dir || !fs.existsSync(dir)) return out;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.wav')).sort()) {
    for (const [rate, rev] of [[0.82, false], [0.7, true], [1.0, true]]) {
      const w = readWav(`${dir}/${f}`, rate); if (rev) w.reverse();
      out.push(verb(bp(w, 250, 6000), 0.6, 1.8));
    }
  }
  return out;
}
// a slow detuned string-like drone (two saws through a moving low-pass)
function drone(notes, len, g = 0.05, cut = 500, seed = 1) {
  const b = buf(len), r = rng(seed);
  for (const n of notes) { const f = midi(n); for (const d of [-0.006, 0, 0.007]) { let ph = r(); for (let i = 0; i < b.length; i++) { ph += f * (1 + d) / SR; b[i] += ((ph % 1) * 2 - 1) * g / 3; } } }
  const y = lp(b, (t) => cut * (0.7 + 0.3 * Math.sin(TAU * 0.13 * t + seed)));
  const a = Math.min(1.5, len / 3); for (let i = 0; i < y.length; i++) { const t = i / SR; y[i] *= Math.min(1, t / a) * Math.min(1, (len - t) / a); }
  return y;
}
function marimba(note, g = 0.12) { const b = buf(0.5), f = midi(note); for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] = (Math.sin(TAU * f * t) + 0.3 * Math.sin(TAU * f * 4 * t) * Math.exp(-t * 30)) * Math.exp(-t * 9) * Math.min(1, t * 1500) * g; } return b; }
function shaker(g = 0.05, seed = 1) { const n = bp(noise(0.09, seed), 4000, 11000); return env(n, 0.012, 0.07, 2).map((v) => v * g); }

// The score follows the feeling of each shot (each beat's `music`):
//   lofi     broke at 1 a.m.: muffled rhodes, soft kick, vinyl crackle
//   groove   the interview / the job: light, playful and curious — marimba, snaps, shaker, round bass
//   drop     money, excitement: bright four-on-the-floor with sparkle arps and pops
//   tension  something is off: low drone, a ticking clock, a slow heartbeat
//   creep    the ghost: dark drone, a music-box lullaby out of tune, whispers drifting behind you
//   hook     the cold open: pounding heartbeat, dissonant strings, metallic hits
//   outro    the choice: music box over a cold drone
export function makeScore({ duration, beats, out, whispers }) {
  const N = Math.ceil(duration * SR);
  const bus = new Bus(N);
  const BPM = 120, s16 = 60 / BPM / 4, bar = s16 * 16;
  const secAt = (t) => { let m = 'silent'; for (const b of beats) if (t >= b.start - 1e-4) m = b.music; return m; };
  const r = rng(42);
  const W = whisperBank(whispers);
  const nBars = Math.ceil(duration / bar) + 1;
  const MAR = [69, 72, 76, 72, 74, 72, 69, 67, 69, 72, 77, 76, 74, 72, 71, 72];
  for (let B = 0; B < nBars; B++) {
    const t0 = B * bar, ci = B % 4;
    for (let k = 0; k < 16; k++) {
      const t = t0 + k * s16;
      if (t >= duration) break;
      const m = secAt(t);
      const sw = k % 2 ? s16 * 0.14 : 0;
      if (m === 'lofi') {
        if ([0, 10].includes(k)) bus.add(t, kick(0.45), 1);
        if (k === 8) bus.add(t, snare(0.22), 1);
        if (k % 2 === 0) bus.add(t + sw, hat(0.06, 0.04, k), 1, k % 4 ? 0.3 : -0.3);
      }
      if (m === 'groove') { // playful: plucky marimba line, finger snaps, shaker, round bass
        if ([0, 3, 6, 8, 11, 14].includes(k)) bus.add(t + sw, marimba(MAR[(k + B * 3) % 16] + (ci === 1 ? -4 : ci === 2 ? -9 : 0), 0.11), 1, k % 2 ? 0.3 : -0.3);
        if (k === 4 || k === 12) bus.add(t, clap(0.18), 1, 0.15);
        if (k % 2 === 0) bus.add(t + sw, shaker(0.045, k + B), 1, -0.4);
        if (k === 0 || k === 8 || k === 10) bus.add(t, e808(ROOT[ci] + 12, s16 * (k === 10 ? 2 : 5), 1.0), 0.22);
        if (k === 0) bus.add(t, kick(0.4, 120, 50, 0.2), 1);
      }
      if (m === 'drop') { // exciting: pops and sparkles
        if (k % 4 === 0) bus.add(t, kick(0.8), 1);
        if (k === 4 || k === 12) bus.add(t, clap(0.4), 1);
        bus.add(t + sw, hat(0.1, 0.03, k), 1, (k % 2) * 0.6 - 0.3);
        if (k % 2 === 0) bus.add(t, bell(LEAD[(k / 2 + B) % 8] + 12, 0.4, 0.06), 1, k % 4 ? 0.5 : -0.5);
        if (k === 0) bus.add(t, e808(ROOT[ci] + 12, bar * 0.9, 1.6), 0.35);
      }
      if (m === 'tension') {
        if (k % 4 === 0) bus.add(t, hat(0.06, 0.02, k), 1, 0.5);           // clock
        if (k === 0 || k === 3) bus.add(t, kick(k ? 0.35 : 0.5, 60, 35, 0.2), 1); // heartbeat
      }
      if (m === 'hook') {
        if (k % 8 === 0 || k % 8 === 3) bus.add(t, kick(k % 8 ? 0.6 : 0.9, 70, 32, 0.3), 1); // racing heartbeat
        if (k === 8 && B % 2) bus.add(t, verb(tanh(kick(0.9, 200, 60, 0.4), 3), 0.5, 1.2), 0.5); // metal hit
      }
      if (['creep', 'outro'].includes(m) && k % 4 === 0) { const n = BOX[(B * 4 + k / 4) % BOX.length]; bus.add(t, verb(bell(n + 12 + (r() < 0.15 ? 1 : 0), 2.4, 0.07), 0.55), 1, (B + k) % 2 ? 0.4 : -0.4); }
    }
    const m0 = secAt(t0 + 0.01);
    if (m0 === 'lofi') bus.add(t0, rhodes(CH[ci], bar, 0.055), 1, 0.1);
    if (m0 === 'groove') bus.add(t0, rhodes(CH[ci], bar, 0.03), 1, 0.1);
    if (m0 === 'drop') bus.add(t0, pad(CH[ci], bar, 0.04, 0.8), 1);
    if (m0 === 'tension') bus.add(t0, drone([33, 40, 46], bar + 0.5, 0.06, 420, B), 1);
    if (m0 === 'creep' || m0 === 'outro') bus.add(t0, drone([33, 34, 45, 58], bar + 0.5, 0.055, 650, B), 1);
    if (m0 === 'hook') bus.add(t0, drone([45, 46, 52, 57, 58], bar + 0.5, 0.07, 1400, B), 1);
    // whispers drift in and out behind you
    if (m0 === 'creep' && W.length && r() < 0.8) {
      for (let j = 0; j < 2; j++) { const w = W[Math.floor(r() * W.length)]; bus.add(t0 + r() * bar * 0.7, w, 0.5 + r() * 0.35, r() * 1.6 - 0.8); }
    }
    if (m0 === 'hook' && W.length) bus.add(t0 + 0.3, W[(B * 5) % W.length], 0.45, B % 2 ? 0.7 : -0.7);
  }
  // mute everything outside its own section, with 60 ms fades
  const g = new Float32Array(N);
  { let cur = 0; const a = 1 - Math.exp(-1 / (0.06 * SR)); for (let i = 0; i < N; i++) { const m = secAt(i / SR); const tgt = m === 'silent' ? 0 : 1; cur += a * (tgt - cur); g[i] = cur; } }
  for (let i = 0; i < N; i++) { bus.L[i] *= g[i]; bus.R[i] *= g[i]; }
  const rr = rng(7);
  for (let i = 0; i < N; i++) { const m = secAt(i / SR); if (m === 'lofi' && rr() < 0.0006) { const v = (rr() * 2 - 1) * 0.25; bus.L[i] += v; bus.R[i] += v; } }
  // mood changes: a riser and a hit into excitement, a low boom when things turn scary
  for (let i = 1; i < beats.length; i++) {
    const a = beats[i - 1].music, b = beats[i].music, t = beats[i].start;
    if (a === b) continue;
    if (b === 'drop') { bus.add(t - 1.2, riser(1.2), 0.25); bus.add(t, impact(), 0.5); }
    if ((b === 'creep' || b === 'tension') && !['creep', 'tension', 'hook'].includes(a)) bus.add(t, impact(), 0.35);
  }
  return writeWav(out, bus.L, bus.R);
}

// ───────── SFX ─────────
function riser(len) { const n = noise(len, 77); const y = bp(n, 300, 6000); for (let i = 0; i < y.length; i++) { const t = i / SR; y[i] *= Math.pow(t / len, 2); } return y; }
function impact() { const b = kick(1.2, 90, 30, 1.2); const n = lp(noise(1.2, 3), 300); for (let i = 0; i < b.length && i < n.length; i++) b[i] += n[i] * Math.exp(-i / SR * 3) * 0.8; return verb(tanh(b, 2), 0.35, 1.3); }
function tapeStop() { return buf(0.01); }

const FX = {
  impact: () => impact(),
  boom: () => { const b = kick(1.4, 70, 25, 2.2); return verb(tanh(b, 2.5), 0.4, 1.5); },
  trainRush: () => { const len = 1.8, n = noise(len, 11); const y = lp(n, (t) => 300 + 2500 * (t / len)); for (let i = 0; i < y.length; i++) { const t = i / SR; y[i] *= Math.pow(t / len, 1.5) * 1.2 * (0.7 + 0.3 * Math.sin(TAU * 7 * t)); } return y; },
  screech: () => { const len = 1.4, b = buf(len); let ph = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; const f = 2600 + 400 * Math.sin(TAU * 3 * t) + 200 * Math.sin(TAU * 41 * t); ph += f / SR; b[i] = (Math.sin(TAU * ph) + 0.4 * Math.sin(TAU * ph * 1.51)) * Math.min(1, t * 10) * Math.min(1, (len - t) * 3) * 0.25; } return verb(b, 0.25); },
  brakes: () => { const s = FX.screech(); const h = hp(noise(1.6, 4), 2000); for (let i = 0; i < h.length; i++) { const t = i / SR; h[i] *= t > 1.0 ? Math.exp(-(t - 1.0) * 4) * 0.35 : 0; } const L = new Float32Array(Math.max(s.L.length, h.length)); const R = new Float32Array(L.length); for (let i = 0; i < L.length; i++) { L[i] = (s.L[i] || 0) * 0.7 + (h[i] || 0); R[i] = (s.R[i] || 0) * 0.7 + (h[i] || 0); } return { L, R }; },
  doorOpen: () => { const h = bp(noise(0.9, 21), 1500, 7000); const b = buf(0.9); for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] = h[i] * (t < 0.35 ? Math.min(1, t * 20) * 0.5 : Math.exp(-(t - 0.35) * 8) * 0.5) + (t > 0.62 && t < 0.7 ? Math.sin(TAU * 80 * t) * Math.exp(-(t - 0.62) * 40) * 0.8 : 0); } return b; },
  doorClose: () => { const b = FX.doorOpen(); b.reverse(); const k = kick(0.9, 120, 50, 0.2); for (let i = 0; i < k.length; i++) b[b.length - k.length + i] += k[i]; return b; },
  chime: () => { const b = buf(1.6); [[76, 0], [72, 0.32], [67, 0.64]].forEach(([n, d]) => { const x = bell(n, 1, 0.22); for (let i = 0; i < x.length; i++) { const j = i + Math.floor(d * SR); if (j < b.length) b[j] += x[i]; } }); return verb(b, 0.3); },
  depart: () => { const len = 3, b = buf(len); let ph = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; const f = 90 + 220 * (t / len); ph += f / SR; b[i] = (Math.sin(TAU * ph) + 0.3 * Math.sin(TAU * ph * 3)) * Math.min(1, t) * 0.12; } return b; },
  rumble: () => { const len = 7, n = lp(noise(len, 31), 180); for (let i = 0; i < n.length; i++) { const t = i / SR; const clack = (t % 0.62) < 0.02 || ((t + 0.12) % 0.62) < 0.02 ? 2.5 : 1; n[i] *= 1.6 * clack * Math.min(1, t * 2) * Math.min(1, (len - t)); } return n; },
  drip: () => { const b = buf(0.4); let ph = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; const f = 900 + 1800 * Math.exp(-t * 60); ph += f / SR; b[i] = Math.sin(TAU * ph) * Math.exp(-t * 28) * 0.35; } return verb(b, 0.55, 1.2); },
  steps: () => { const b = buf(3.2); for (let k = 0; k < 6; k++) { const s = bp(noise(0.12, 50 + k), 200, 2500); const d = k * 0.5; for (let i = 0; i < s.length; i++) { const t = i / SR; const j = i + Math.floor(d * SR); if (j < b.length) b[j] += s[i] * Math.exp(-t * 30) * 0.6; } const dr = FX.drip(); for (let i = 0; i < dr.L.length; i++) { const j = i + Math.floor((d + 0.08) * SR); if (j < b.length) b[j] += dr.L[i] * 0.5; } } return verb(b, 0.35); },
  rewind: () => { const len = 1.4, b = buf(len); let ph = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; const f = 400 + 3000 * (t / len); ph += f / SR; b[i] = (Math.sin(TAU * ph) * 0.15 + (Math.random() * 2 - 1) * 0.05) * (0.6 + 0.4 * Math.sin(TAU * 25 * t)); } return b; },
  kaching: () => { const b = buf(1.4); const bl = bell(88, 1.2, 0.3); const bl2 = bell(93, 1.1, 0.22); const d = clap(0.4); for (let i = 0; i < d.length; i++) b[i] += d[i]; for (let i = 0; i < bl.length; i++) { const j = i + Math.floor(0.06 * SR); if (j < b.length) b[j] += bl[i] + (bl2[i] || 0); } return verb(b, 0.2); },
  sparkle: () => { const b = buf(1.6); for (let k = 0; k < 8; k++) { const x = bell(96 + (k % 4) * 2, 0.5, 0.06); const d = k * 0.12; for (let i = 0; i < x.length; i++) { const j = i + Math.floor(d * SR); if (j < b.length) b[j] += x[i]; } } return verb(b, 0.4); },
  glitch: () => { const b = buf(0.5); const r = rng(5); for (let i = 0; i < b.length; i++) { const t = i / SR; const seg = Math.floor(t * 40); b[i] = (r() < 0.5 ? Math.sign(Math.sin(TAU * (200 + (seg * 937) % 1800) * t)) : r() * 2 - 1) * 0.15 * (seg % 3 ? 1 : 0); } return b; },
  whoosh: () => { const len = 0.45, n = noise(len, 13); const y = lp(n, (t) => 400 + 5000 * Math.sin(Math.PI * t / len)); for (let i = 0; i < y.length; i++) { const t = i / SR; y[i] *= Math.sin(Math.PI * t / len) * 0.55; } return y; },
  type: () => { const b = buf(2.4); for (let k = 0; k < 18; k++) { const c = hp(noise(0.03, k), 2000); const d = k * 0.12 + (k % 3) * 0.02; for (let i = 0; i < c.length; i++) { const j = i + Math.floor(d * SR); if (j < b.length) b[j] += c[i] * Math.exp(-i / SR * 120) * 0.3; } } return b; },
  notif: () => { const b = buf(0.8); [[84, 0], [91, 0.12]].forEach(([n, d]) => { const x = bell(n, 0.6, 0.2); for (let i = 0; i < x.length; i++) { const j = i + Math.floor(d * SR); if (j < b.length) b[j] += x[i]; } }); return b; },
  ding: () => bell(81, 0.5, 0.12),
  dial: () => { const b = buf(2.2); for (let i = 0; i < b.length; i++) { const t = i / SR; const on = (t % 1.1) < 0.6; b[i] = on ? (Math.sin(TAU * 440 * t) + Math.sin(TAU * 480 * t)) * 0.05 : 0; } return bp(b, 300, 3000); },
  doorCreak: () => { const len = 0.8, b = buf(len); let ph = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; const f = 300 + 200 * Math.sin(TAU * 1.5 * t); ph += f / SR; b[i] = ((ph * 7) % 1 < 0.1 ? 1 : 0) * 0.15 * Math.sin(Math.PI * t / len); } return bp(b, 300, 3000); },
  paper: () => { const n = bp(noise(0.5, 61), 2000, 8000); for (let i = 0; i < n.length; i++) { const t = i / SR; n[i] *= Math.sin(Math.PI * t / 0.5) * 0.25; } return n; },
  tick: () => { const b = hp(noise(0.03, 7), 3000); return env(b, 0.001, 0.03, 3).map((v) => v * 0.5); },
  cricket: () => { const b = buf(1.2); for (let k = 0; k < 3; k++) for (let i = 0; i < 0.12 * SR; i++) { const t = i / SR; const j = i + Math.floor(k * 0.35 * SR); if (j < b.length) b[j] += Math.sin(TAU * 4400 * t) * (Math.sin(TAU * 45 * t) > 0 ? 1 : 0) * 0.07; } return b; },
  scribble: () => { const n = bp(noise(0.9, 71), 1500, 6000); for (let i = 0; i < n.length; i++) { const t = i / SR; n[i] *= (0.5 + 0.5 * Math.sin(TAU * 9 * t)) * 0.25; } return n; },
  stamp: () => { const k = kick(0.9, 200, 70, 0.12); const n = lp(noise(0.12, 3), 1500); for (let i = 0; i < k.length; i++) k[i] += (n[i] || 0) * Math.exp(-i / SR * 40); return k; },
  hum: () => { const len = 6, b = buf(len); for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] = (Math.sin(TAU * 100 * t) * 0.6 + Math.sin(TAU * 200 * t) * 0.3 + Math.sin(TAU * 300 * t) * 0.15) * 0.03 * Math.min(1, t) * Math.min(1, len - t); } return b; },
  flicker: () => { const b = buf(1.2); const r = rng(8); for (let i = 0; i < b.length; i++) { const t = i / SR; const on = Math.floor(t * 18) % 3 !== 1; b[i] = on ? (Math.sin(TAU * 120 * t) * 0.15 + (r() * 2 - 1) * 0.06) * (r() < 0.995 ? 1 : 4) : 0; } return b; },
  static: () => { const n = bp(noise(1.1, 91), 800, 5000); for (let i = 0; i < n.length; i++) { const t = i / SR; n[i] *= (0.5 + 0.5 * Math.sin(TAU * 13 * t)) * Math.min(1, t * 20) * Math.min(1, (1.1 - t) * 6) * 0.22; } return n; },
  wind: () => { const len = 4, n = noise(len, 17); const y = bp(n, 200, (t) => 600 + 300 * Math.sin(t * 2)); for (let i = 0; i < y.length; i++) { const t = i / SR; y[i] *= Math.sin(Math.PI * t / len) * 0.9; } return verb(y, 0.4); },
  cough: () => { const b = buf(0.9); for (const d of [0, 0.32]) { const n = bp(noise(0.2, d * 100 + 3), 500, 2500); for (let i = 0; i < n.length; i++) { const t = i / SR; const j = i + Math.floor(d * SR); b[j] += n[i] * Math.exp(-t * 14) * 0.25 * (1 + Math.sin(TAU * 240 * t)); } } return verb(b, 0.3); },
  heartbeat: () => { const b = buf(3.2); for (let k = 0; k < 3; k++) for (const [d, g] of [[0, 1], [0.24, 0.7]]) { const x = kick(g * 0.9, 60, 35, 0.18); const o = Math.floor((k * 1.0 + d) * SR); for (let i = 0; i < x.length; i++) if (o + i < b.length) b[o + i] += x[i]; } return b; },
  buzz: () => { const b = buf(0.5); for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] = Math.sign(Math.sin(TAU * 140 * t)) * 0.08 * Math.min(1, t * 50) * Math.min(1, (0.5 - t) * 50); } return lp(b, 600); },
  // the train's power dying: a falling electric whine and a heavy clunk
  powerdown: () => { const len = 1.6, b = buf(len); let ph = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; const f = 420 * Math.exp(-t * 2.2) + 40; ph += f / SR; b[i] = (Math.sin(TAU * ph) * 0.5 + Math.sin(TAU * ph * 2.01) * 0.25) * Math.exp(-t * 1.6) * 0.3; } const k = kick(1.0, 90, 40, 0.5); for (let i = 0; i < k.length; i++) b[i] += k[i] * 0.8; return verb(b, 0.35, 1.4); },
  // a horror sting: dissonant high cluster swelling in fast, with a low thud
  sting: () => { const len = 2.2, b = buf(len); for (const f of [1244, 1318, 1396, 1975]) { let ph = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; ph += (f * (1 + 0.004 * Math.sin(TAU * 6 * t))) / SR; b[i] += Math.sin(TAU * ph) * 0.06 * Math.min(1, t * 6) * Math.exp(-t * 1.4); } } const k = kick(0.8, 60, 30, 0.8); for (let i = 0; i < k.length; i++) b[i] += k[i]; return verb(b, 0.5, 2.0); },
  pop: () => { const b = buf(0.25); let ph = 0; for (let i = 0; i < b.length; i++) { const t = i / SR; const f = 600 + 900 * Math.exp(-t * 40); ph += f / SR; b[i] = Math.sin(TAU * ph) * Math.exp(-t * 22) * 0.4; } return b; },
  thrum: () => { const b = kick(0.7, 80, 38, 0.6); const n = lp(noise(0.6, 12), 220); for (let i = 0; i < b.length; i++) b[i] += (n[i] || 0) * Math.exp(-i / SR * 6) * 0.6; return verb(b, 0.4); },
  pat: () => { const b = buf(0.6); for (const d of [0, 0.22]) { const x = lp(noise(0.08, d * 10 + 2), 800); for (let i = 0; i < x.length; i++) b[i + Math.floor(d * SR)] += x[i] * Math.exp(-i / SR * 50) * 0.6; } return b; },
};

export function makeSfx({ duration, cues, beats, out }) {
  const N = Math.ceil(duration * SR);
  const bus = new Bus(N);
  const cache = {};
  for (const c of cues) {
    if (!FX[c.name]) { console.warn('no sfx', c.name); continue; }
    const b = cache[c.name] || (cache[c.name] = FX[c.name]());
    const gain = { kaching: 0.6, boom: 0.7, impact: 0.6, trainRush: 0.7, rumble: 0.5, hum: 0.6 }[c.name] ?? 0.55;
    bus.add(c.t, b, gain, c.pan || 0);
  }
  // whoosh on every hard cut between different sets, ambience per set
  for (let i = 1; i < beats.length; i++) if (beats[i].set !== beats[i - 1].set) bus.add(beats[i].start - 0.18, cache.whoosh || (cache.whoosh = FX.whoosh()), 0.22);
  for (const b of beats) {
    if (b.set === 'train' && b.state.moving) for (let t = b.start; t < b.end; t += 6.5) bus.add(t, cache.rumble || (cache.rumble = FX.rumble()), 0.35);
    if (b.set === 'train' || b.set === 'station') for (let t = b.start; t < b.end; t += 5.8) bus.add(t, cache.hum || (cache.hum = FX.hum()), 0.5);
  }
  return writeWav(out, bus.L, bus.R);
}

export function writeWav(file, L, R) {
  const n = L.length, b = Buffer.alloc(44 + n * 4);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVE', 8); b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  let peak = 0; for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  const k = peak > 0.98 ? 0.98 / peak : 1;
  for (let i = 0; i < n; i++) { b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * k)) * 32767), 44 + i * 4); b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * k)) * 32767), 46 + i * 4); }
  fs.writeFileSync(file, b);
  return file;
}
