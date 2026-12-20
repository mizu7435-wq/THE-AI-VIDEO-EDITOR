// Episode beats + voiced lines → one absolute timeline the renderer and the mixer both read.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

export const GAP = 0.12; // breath between lines in a beat
export const CUT_PRE = 0.15;
// Stickmotion-style pace: the narrator and you talk fast; Elias takes his time.
export const TEMPO = { nar: 1.18, you: 1.12, elias: 1.06, girl: 1.02, ann: 1.0 };

// Censor swears in captions only (the audio keeps them).
const SWEARS = /\b(fuck\w*|shit\w*|ass|hell|damn\w*|goddamn)\b/gi;
export const censor = (s) => s.replace(SWEARS, (w) => w[0] + '*'.repeat(w.length - 1));

export function lineJobs(ep, cacheDir) {
  const out = [];
  for (const [bi, b] of ep.beats.entries()) {
    for (const [li, ln] of (b.lines || []).entries()) {
      const v = ep.voices[ln.who];
      const key = JSON.stringify([ln.who, ln.say, ln.emo || '', v]);
      const h = crypto.createHash('sha1').update(key).digest('hex').slice(0, 14);
      out.push({ bi, li, who: ln.who, text: ln.say, instruct: ln.emo || '', wav: path.join(cacheDir, `${ln.who}-${h}.wav`), words: path.join(cacheDir, `${ln.who}-${h}.json`),
        tempo: TEMPO[ln.who] || 1, proc: path.join(cacheDir, 'proc', `${ln.who}-${h}-${TEMPO[ln.who] || 1}.wav`), pwords: path.join(cacheDir, 'proc', `${ln.who}-${h}-${TEMPO[ln.who] || 1}.json`) });
    }
  }
  return out;
}

export function voice(ep, cacheDir, { python, models, device = 'cpu' }) {
  fs.mkdirSync(cacheDir, { recursive: true });
  const jobs = lineJobs(ep, cacheDir);
  const todo = jobs.filter((j) => !fs.existsSync(j.wav) || !fs.existsSync(j.words));
  if (todo.length) {
    const job = path.join(cacheDir, 'job.json');
    fs.writeFileSync(job, JSON.stringify({ models, device, batch: 6, refdir: cacheDir, voices: ep.voices, lines: todo }));
    console.log(`voicing ${todo.length} line(s)…`);
    execFileSync(python, [path.join(path.dirname(new URL(import.meta.url).pathname), 'voices.py'), job], { stdio: ['ignore', 'inherit', 'inherit'] });
  }
  return jobs;
}

export function align(jobs, python) {
  fs.mkdirSync(path.join(path.dirname(jobs[0].wav), 'proc'), { recursive: true });
  const todo = jobs.filter((j) => fs.existsSync(j.wav) && (!fs.existsSync(j.pwords) || !fs.existsSync(j.proc)));
  if (!todo.length) return;
  const f = path.join(path.dirname(jobs[0].wav), 'align-job.json');
  fs.writeFileSync(f, JSON.stringify(todo.map((j) => ({ wav: j.wav, proc: j.proc, words: j.pwords, text: j.text, tempo: j.tempo }))));
  execFileSync(python, [path.join(path.dirname(new URL(import.meta.url).pathname), 'align.py'), f], { stdio: ['ignore', 'inherit', 'inherit'] });
}

// Estimated timing for a silent animation check (--scratch).
function estimate(text) {
  const words = [];
  let t = 0.05;
  for (const w of text.split(/\s+/)) {
    const d = 0.13 + 0.05 * w.replace(/[^a-z0-9']/gi, '').length;
    words.push({ text: w, start: t, end: t + d });
    t += d + (/[.?!]$/.test(w) ? 0.3 : /[,…]$|\.\.\.$/.test(w) ? 0.18 : 0.03);
  }
  return { words, duration: t + 0.1 };
}

export function build(ep, jobs, { scratch = false } = {}) {
  const beats = [];
  const lines = [];
  const sfx = [];
  const labels = [];
  const cams = [];
  let t = 0;
  for (const [bi, b] of ep.beats.entries()) {
    const start = t;
    let lt = t + (b.pre ?? (b.lines?.length ? CUT_PRE : 0));
    const bl = [];
    for (const [li, ln] of (b.lines || []).entries()) {
      const j = jobs.find((x) => x.bi === bi && x.li === li);
      let meta;
      if (scratch || !fs.existsSync(j.pwords)) meta = estimate(ln.say);
      else meta = JSON.parse(fs.readFileSync(j.pwords, 'utf8'));
      const L = { beat: bi, who: ln.who, text: ln.say, caption: censor(ln.say), start: lt, end: lt + meta.duration,
        words: meta.words.map((w) => ({ text: censor(w.text), start: lt + w.start, end: lt + w.end })),
        wav: scratch || !fs.existsSync(j.proc) ? null : j.proc, shake: ln.shake || 0 };
      if (ln.look) cams.push({ t: lt, to: ln.look, punch: !!ln.punch });
      if (ln.state) L.state = ln.state;
      if (ln.label) {
        const lab = Array.isArray(ln.label) ? ln.label : [ln.label];
        for (const lb of lab) {
          let at = lt + 0.15;
          if (lb.word) { const w = L.words.find((x) => x.text.toLowerCase().includes(lb.word.toLowerCase())); if (w) at = w.start; }
          labels.push({ beat: bi, t: at, text: lb.t, at: lb.at, dur: Math.max(2.0, Math.min(3.2, L.end - at + 0.6)) });
        }
      }
      for (const [name, off] of ln.sfx || []) sfx.push({ name, t: lt + off });
      lines.push(L); bl.push(L);
      lt = L.end + GAP;
    }
    const end = b.lines?.length ? (bl[bl.length - 1].end + (b.post ?? 0.12)) : start + (b.dur || 1);
    const dur = Math.max(end - start, b.dur || 0);
    for (const [name, off] of b.sfx || []) sfx.push({ name, t: start + off });
    for (const lb of b.labels || []) labels.push({ beat: bi, t: start + (lb.at_t || 0.2), text: lb.t, at: lb.at, dur: 2.6 });
    beats.push({ i: bi, set: b.set, state: b.state || {}, cam: b.cam || [135, 240, 1], start, end: start + dur, music: b.music || 'groove', fx: b.fx || {} });
    t = start + dur;
  }
  // State changes carried by lines become timed events.
  const events = lines.filter((l) => l.state).map((l) => ({ beat: l.beat, t: l.start, state: l.state }));
  return { title: ep.title, duration: t, beats, lines: lines.map(({ wav, ...l }) => l), wavs: lines.map((l) => ({ wav: l.wav, start: l.start, who: l.who, end: l.end })), sfx, labels, cams, events };
}

export function probe(file) {
  return parseFloat(String(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file])));
}
