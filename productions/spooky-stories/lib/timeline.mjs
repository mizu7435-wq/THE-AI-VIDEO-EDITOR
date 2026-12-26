// story.mjs -> voiced, word-timed lines -> one timeline {duration, words, shots, moods, sfx, wavs}
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const LIB = path.dirname(new URL(import.meta.url).pathname);
const bare = (w = '') => w.toLowerCase().replace(/[^a-z0-9']/g, '');
const PRE = 0.12; // a shot starts just before its words

export function voice(story, cache, { python, models, ref }) {
  fs.mkdirSync(cache, { recursive: true });
  const files = fs.statSync(ref).isDirectory() ? fs.readdirSync(ref).sort().map((f) => path.join(ref, f)) : [ref];
  const refKey = crypto.createHash('sha1').update(Buffer.concat(files.map((f) => fs.readFileSync(f)))).digest('hex');
  const tempo = story.style?.tempo ?? 1.04;
  const jobs = story.lines.map((l) => {
    const h = crypto.createHash('sha1').update(refKey + l.say + (l.take || '') + (l.act || '')).digest('hex').slice(0, 14);
    return { text: l.say, act: l.act, seed: 7 + (l.take || 0), wav: `${cache}/${h}.wav`, proc: `${cache}/${h}-${tempo}.wav`, words: `${cache}/${h}-${tempo}.json`, tempo };
  });
  const job = `${cache}/job.json`;
  const run = (script, data) => { fs.writeFileSync(job, JSON.stringify(data)); execFileSync(python, [path.join(LIB, script), job], { stdio: 'inherit' }); };
  for (let n = 0; n < jobs.length; n += 10) if (jobs.slice(n, n + 10).some((j) => !fs.existsSync(j.wav))) run('voice.py', { models, ref, lines: jobs.slice(n, n + 10) }); // a fresh process every 10 lines, memory grows
  if (jobs.some((j) => !fs.existsSync(j.words))) run('align.py', jobs);
  return jobs;
}

export function build(story, jobs) {
  const words = [], shots = [], moods = [], sfx = [], wavs = [];
  let t = 0.15;
  story.lines.forEach((l, li) => {
    const m = JSON.parse(fs.readFileSync(jobs[li].words, 'utf8'));
    const lead = l.pre ?? 0; // seconds of picture before the voice
    const cut = li ? t - PRE : 0; t += lead;
    const toks = l.say.split(/\s+/);
    wavs.push({ wav: jobs[li].proc, start: t, fx: l.fx });
    moods.push({ mood: l.mood, start: cut });
    m.words.forEach((w, i) => words.push({ text: w.text, start: t + w.start, end: t + w.end, line: li, hot: (l.hot || []).includes(w.text) }));
    for (const [scene, at, params = {}, cues = []] of l.shots) {
      let i = 0;
      if (at) { const a = at.split(' '); i = toks.findIndex((_, k) => a.every((x, n) => bare(toks[k + n]) === bare(x))); if (i < 0) throw new Error(`"${at}" not in: ${l.say}`); }
      // params.after: seconds to wait after those words are finished (a reveal that answers the line)
      const start = params.after != null ? t + m.words[i + at.split(' ').length - 1].end + params.after : shots.length === 0 ? 0 : i ? t + m.words[i].start - PRE : cut;
      shots.push({ scene, start, ...params });
      for (const c of cues) { const [name, late = 0.05] = [c].flat(); sfx.push({ name, t: start + late }); } // 'owl' or ['owl', seconds into the shot]
    }
    t += m.duration + (l.gap ?? 0.28);
  });
  shots.forEach((s, i) => { s.end = shots[i + 1]?.start ?? t; });
  moods.forEach((s, i) => { s.end = moods[i + 1]?.start ?? t; });
  return { title: story.title, style: story.style || {}, duration: t, words, shots, moods, sfx, wavs };
}
