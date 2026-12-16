// Background score, generated from scratch (no licensing questions):
// dark drone + minor pad + heartbeat kick, a riser into the climax line,
// an impact on it, a driving beat after it, and whooshes on every cut.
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

export function makeScore({ duration, cuts = [], climax = null, bpm = 70, out }) {
  const N = Math.ceil(duration * SR);
  const L = new Float32Array(N);
  const R = new Float32Array(N);
  const rnd = mulberry32(7);
  const beat = 60 / bpm;
  const post = (t) => climax !== null && t >= climax;

  // Drone: detuned saws, low-passed, slowly breathing.
  {
    const f = [midi(33), midi(33) * 1.004, midi(40)];
    const ph = [0, 0.3, 0.6];
    let lpL = 0, lpR = 0;
    for (let i = 0; i < N; i++) {
      const t = i / SR;
      let s = 0;
      for (let k = 0; k < 3; k++) { ph[k] = (ph[k] + f[k] / SR) % 1; s += ph[k] * 2 - 1; }
      const cut = 180 + 120 * Math.sin(t * 0.35) + (post(t) ? 260 : 0);
      const a = 1 - Math.exp((-2 * Math.PI * cut) / SR);
      lpL += a * (s - lpL); lpR += a * (s * 0.97 - lpR);
      const fade = Math.min(1, t / 2.5);
      L[i] += lpL * 0.09 * fade; R[i] += lpR * 0.09 * fade;
    }
  }

  // Pad: Am - F - Dm - E, two bars each, soft sines with octave shimmer after the climax.
  {
    const chords = [[57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59]];
    const len = beat * 8;
    for (let i = 0; i < N; i++) {
      const t = i / SR;
      const idx = Math.floor(t / len);
      const local = t - idx * len;
      const env = Math.min(1, local / 1.2) * Math.min(1, (len - local) / 0.8);
      const ch = chords[idx % chords.length];
      let s = 0;
      for (const n of ch) {
        const fr = midi(n);
        s += Math.sin(2 * Math.PI * fr * t) + 0.25 * Math.sin(4 * Math.PI * fr * t);
        if (post(t)) s += 0.35 * Math.sin(2 * Math.PI * fr * 2 * t + 0.5);
      }
      const g = 0.022 * env * Math.min(1, t / 4);
      L[i] += s * g * (1 + 0.15 * Math.sin(t * 0.7));
      R[i] += s * g * (1 - 0.15 * Math.sin(t * 0.7));
    }
  }

  const add = (start, len, fn, pan = 0) => {
    const a = Math.max(0, Math.floor(start * SR));
    const b = Math.min(N, Math.floor((start + len) * SR));
    for (let i = a; i < b; i++) {
      const v = fn((i - a) / SR);
      L[i] += v * (1 - pan); R[i] += v * (1 + pan);
    }
  };
  const kick = (t0, gain, f0 = 70, f1 = 38, dec = 0.28) => {
    let ph = 0;
    add(t0, dec * 3, (t) => {
      const f = f1 + (f0 - f1) * Math.exp(-t * 18);
      ph += (2 * Math.PI * f) / SR;
      return Math.sin(ph) * Math.exp(-t / dec) * gain;
    });
  };

  // Heartbeat before the climax, full beat after it.
  for (let t = 2 * beat; t < duration - 0.5; t += beat) {
    if (post(t)) {
      kick(t, 0.55, 90, 42, 0.22);
      if (Math.round(t / beat) % 2 === 1) {
        add(t, 0.18, (x) => (rnd() * 2 - 1) * Math.exp(-x * 28) * 0.12); // snare-ish noise
      }
    } else if (climax === null || t < climax - 3.2) {
      kick(t, 0.32, 62, 36, 0.2);
      kick(t + 0.22, 0.18, 58, 36, 0.16);
    }
  }

  // Riser into the climax, then the impact.
  if (climax !== null) {
    const rs = Math.max(0, climax - 3);
    let lp = 0;
    add(rs, climax - rs, (x) => {
      const p = x / (climax - rs);
      const a = 0.02 + 0.5 * p * p;
      lp += a * ((rnd() * 2 - 1) - lp);
      const tone = Math.sin(2 * Math.PI * (120 + 900 * p * p) * x) * 0.05 * p;
      return (lp * 0.25 + tone) * p;
    });
    kick(climax, 1.0, 110, 28, 0.9);
    add(climax, 1.2, (x) => (rnd() * 2 - 1) * Math.exp(-x * 6) * 0.22);
  }

  // Whooshes on cuts.
  for (const c of cuts) {
    let lp = 0;
    add(Math.max(0, c - 0.25), 0.5, (x) => {
      const p = x / 0.5;
      const env = Math.sin(Math.PI * p);
      const a = 0.03 + 0.25 * env;
      lp += a * ((rnd() * 2 - 1) - lp);
      return lp * env * 0.35;
    }, 0.3 * Math.sin(c));
  }

  // Fade out, soft clip, normalize, 16-bit WAV.
  let peak = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const fo = Math.min(1, (duration - t) / 1.5);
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
