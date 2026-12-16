// Background score, generated from scratch (no licensing questions), that follows
// the emotion: every script line is a section with its own `energy` (0 calm .. 1 rage).
// Energy sets the tempo (about 78 bpm sarcastic, 124 bpm shouting) and which layers play:
//   low: drone, pad, heartbeat     mid: + kick, bass pulse, hats
//   high: + snare, 16th hats, distorted bass     slams: braam stinger
// A section with mood "warm" is a soft major-key opener (pad and piano only); a section with
// `turn` starts with a record scratch and a beat of silence, for the friendly-to-brutal switch.
// plus a riser and impact into the climax line and whooshes on every cut.
import fs from 'node:fs';

const SR = 44100;

function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
const WARM_CHORDS = [[60, 64, 67, 71], [65, 69, 72, 76], [57, 60, 64, 67], [67, 71, 74, 77]];
const CHORDS = [[57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59], [57, 60, 64], [53, 57, 60]];

export function makeScore({ duration, sections, cuts = [], slams = [], climax = null, out }) {
  const N = Math.ceil(duration * SR);
  const L = new Float32Array(N);
  const R = new Float32Array(N);
  const rnd = mulberry32(7);
  const firstDark = (sections.find((s) => s.mood !== 'warm') || sections[0]).start;
  const secAt = (t) => { let k = 0; for (let i = 0; i < sections.length; i++) if (t >= sections[i].start - 0.05) k = i; return k; };

  // Smoothed energy curve, sample-accurate (0.35 s glide between sections).
  const E = new Float32Array(N);
  {
    let e = sections[0].energy;
    const a = 1 - Math.exp(-1 / (0.35 * SR));
    for (let i = 0; i < N; i++) { e += a * (sections[secAt(i / SR)].energy - e); E[i] = e; }
  }

  const add = (start, len, fn, pan = 0) => {
    const a = Math.max(0, Math.floor(start * SR));
    const b = Math.min(N, Math.floor((start + len) * SR));
    for (let i = a; i < b; i++) { const v = fn((i - a) / SR, i); L[i] += v * (1 - pan); R[i] += v * (1 + pan); }
  };

  // Drone: detuned saws, filter opens with energy.
  {
    const f = [midi(33), midi(33) * 1.004, midi(40)];
    const ph = [0, 0.3, 0.6];
    let lpL = 0, lpR = 0;
    for (let i = 0; i < N; i++) {
      const t = i / SR;
      let s = 0;
      for (let k = 0; k < 3; k++) { ph[k] = (ph[k] + f[k] / SR) % 1; s += ph[k] * 2 - 1; }
      const cut = 150 + 550 * E[i] + 80 * Math.sin(t * 0.35);
      const a = 1 - Math.exp((-2 * Math.PI * cut) / SR);
      lpL += a * (s - lpL); lpR += a * (s * 0.97 - lpR);
      const g = sections[secAt(t)].mood === 'warm' ? 0 : 0.085 * Math.min(1, Math.max(0, t - firstDark) / 0.3);
      L[i] += lpL * g; R[i] += lpR * g;
    }
  }

  // Pad: one chord per section, louder when calm, octave shimmer when loud.
  for (let i = 0; i < N; i++) {
    const t = i / SR, si = secAt(t), sec = sections[si];
    const local = t - sec.start;
    const env = Math.min(1, Math.max(0, local + 0.3) / 0.9);
    const ch = sec.mood === 'warm' ? WARM_CHORDS[Math.floor(local / 2.4) % WARM_CHORDS.length] : CHORDS[si % CHORDS.length];
    let s = 0;
    for (const n of ch) {
      const fr = midi(n);
      s += Math.sin(2 * Math.PI * fr * t) + 0.25 * Math.sin(4 * Math.PI * fr * t) + E[i] * 0.3 * Math.sin(4 * Math.PI * fr * t + 0.5);
    }
    const g = 0.02 * env * (1.25 - 0.5 * E[i]) * Math.min(1, t / 3) * (sec.mood === 'warm' ? 0.8 : 1);
    L[i] += s * g * (1 + 0.15 * Math.sin(t * 0.7)); R[i] += s * g * (1 - 0.15 * Math.sin(t * 0.7));
  }

  const kick = (t0, gain, f0 = 80, f1 = 40, dec = 0.22) => {
    let ph = 0;
    add(t0, dec * 3, (t) => {
      const f = f1 + (f0 - f1) * Math.exp(-t * 20);
      ph += (2 * Math.PI * f) / SR;
      return Math.tanh(Math.sin(ph) * 1.4) * Math.exp(-t / dec) * gain;
    });
  };
  const hat = (t0, gain, pan) => { let hp = 0, prev = 0; add(t0, 0.06, (x) => { const n = rnd() * 2 - 1; hp = 0.85 * (hp + n - prev); prev = n; return hp * Math.exp(-x * 70) * gain; }, pan); };
  const snare = (t0, gain) => { add(t0, 0.25, (x) => ((rnd() * 2 - 1) * 0.8 + Math.sin(2 * Math.PI * 190 * x) * 0.5) * Math.exp(-x * 18) * gain); };
  const bassNote = (t0, len, freq, gain, drive) => {
    let ph = 0, lp = 0;
    add(t0, len, (x) => {
      ph = (ph + freq / SR) % 1;
      const s = ph * 2 - 1;
      lp += 0.08 * (s - lp);
      const env = Math.min(1, x / 0.005) * Math.exp(-x * 5);
      return Math.tanh(lp * drive) * env * gain;
    });
  };

  // Rhythm, section by section, each on its own tempo grid.
  sections.forEach((sec, si) => {
    const bpm = sec.bpm || Math.round(70 + 54 * sec.energy);
    const beat = 60 / bpm;
    const end = si + 1 < sections.length ? sections[si + 1].start : duration - 1.2;
    const root = midi(CHORDS[si % CHORDS.length][0] - 24);
    const e = sec.energy;
    let n = 0;
    for (let t = sec.start; t < end - 0.05; t += beat / 2, n++) {
      if (climax !== null && t > climax - 3 && t < climax) continue; // riser owns this space
      const onBeat = n % 2 === 0, beatNo = Math.floor(n / 2);
      if (sec.mood === 'warm') continue; // no drums in the friendly part
      if (e < 0.45) {
        if (onBeat && beatNo % 2 === 0) { kick(t, 0.3, 62, 36, 0.2); kick(t + 0.2, 0.17, 58, 36, 0.15); }
      } else {
        if (onBeat) kick(t, 0.35 + 0.35 * e, 85, 40, 0.2);
        bassNote(t, beat / 2, root, 0.06 + 0.1 * e, e > 0.8 ? 6 : 2);
        hat(t + (onBeat ? 0 : 0), 0.05 + 0.06 * e, onBeat ? -0.3 : 0.3);
        if (e > 0.85) hat(t + beat / 4, 0.05, 0.2);
        if (e >= 0.6 && onBeat && beatNo % 2 === 1) snare(t, 0.18 + 0.1 * e);
      }
    }
    // Calm closing section: slow piano-like arpeggio.
    if (sec.mood === 'warm' || (e < 0.35 && si === sections.length - 1)) {
      let k = 0;
      for (let t = sec.start + 0.3; t < end - 0.1; t += beat / (sec.mood === 'warm' ? 2 : 1), k++) {
        const chord = sec.mood === 'warm' ? WARM_CHORDS[Math.floor((t - sec.start) / 2.4) % WARM_CHORDS.length] : CHORDS[si % CHORDS.length];
        const notes = chord.concat([chord[0] + 12]);
        const fr = midi(notes[k % notes.length] + 12);
        add(t, 1.6, (x) => (Math.sin(2 * Math.PI * fr * x) + 0.3 * Math.sin(4 * Math.PI * fr * x)) * Math.exp(-x * 2.6) * 0.05, (k % 2 ? 0.3 : -0.3));
      }
    }
  });

  // Braam stinger under every slam word, scaled by that line's energy.
  for (const s of slams) {
    const e = sections[secAt(s.time)].energy;
    const fr = [midi(33), midi(40), midi(45)];
    const ph = [0, 0, 0];
    let lp = 0;
    add(s.time, 1.6, (x) => {
      let v = 0;
      for (let k = 0; k < 3; k++) { ph[k] = (ph[k] + fr[k] * (1 + 0.003 * k) / SR) % 1; v += ph[k] * 2 - 1; }
      const cut = 200 + 2200 * Math.exp(-x * 3) * (0.5 + e);
      lp += (1 - Math.exp((-2 * Math.PI * cut) / SR)) * (v - lp);
      return Math.tanh(lp * 1.5) * Math.min(1, x / 0.02) * Math.exp(-x * 1.6) * (0.08 + 0.14 * e);
    });
  }

  // Riser into the climax, then the impact.
  if (climax !== null) {
    const rs = Math.max(0, climax - 3);
    let lp = 0;
    add(rs, climax - rs, (x) => {
      const p = x / (climax - rs);
      lp += (0.02 + 0.5 * p * p) * ((rnd() * 2 - 1) - lp);
      return (lp * 0.3 + Math.sin(2 * Math.PI * (120 + 900 * p * p) * x) * 0.05 * p) * p;
    });
    kick(climax, 1.0, 110, 28, 0.9);
    add(climax, 1.2, (x) => (rnd() * 2 - 1) * Math.exp(-x * 6) * 0.22);
  }

  // Whooshes on cuts.
  for (const c of cuts) {
    let lp = 0;
    add(Math.max(0, c - 0.25), 0.5, (x) => {
      const env = Math.sin(Math.PI * x / 0.5);
      lp += (0.03 + 0.25 * env) * ((rnd() * 2 - 1) - lp);
      return lp * env * 0.35;
    }, 0.3 * Math.sin(c));
  }

  // The turn: everything cuts out, a record scratch, then the dark section comes in.
  for (const sec of sections.filter((x) => x.turn)) {
    const a = Math.floor((sec.start - 0.12) * SR), b = Math.floor((sec.start + 0.3) * SR);
    for (let i = Math.max(0, a); i < Math.min(N, b + 2205); i++) {
      const k = i < b ? 0 : (i - b) / 2205;
      L[i] *= k; R[i] *= k;
    }
    let ph = 0, lp = 0;
    add(sec.start - 0.12, 0.42, (x) => {
      const p = x / 0.42;
      const f = 900 * Math.pow(1 - p, 2) + 60 + 300 * Math.max(0, Math.sin(x * 70));
      ph += (2 * Math.PI * f) / SR;
      lp += 0.3 * ((rnd() * 2 - 1) - lp);
      return (Math.sin(ph) * 0.4 + lp * 0.5) * Math.sin(Math.PI * Math.min(1, p * 1.2)) * 0.45;
    });
  }

  // Fade out, soft clip, normalize, 16-bit WAV.
  let peak = 0;
  for (let i = 0; i < N; i++) {
    const fo = Math.min(1, (duration - i / SR) / 1.5);
    L[i] = Math.tanh(L[i] * 1.2 * fo); R[i] = Math.tanh(R[i] * 1.2 * fo);
    peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  }
  const g = 0.89 / (peak || 1);
  const buf = Buffer.alloc(44 + N * 4);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
  for (let i = 0; i < N; i++) {
    buf.writeInt16LE(Math.round(L[i] * g * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(R[i] * g * 32767), 46 + i * 4);
  }
  fs.writeFileSync(out, buf);
  return out;
}
