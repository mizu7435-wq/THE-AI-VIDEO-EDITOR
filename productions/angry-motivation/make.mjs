#!/usr/bin/env node
// node make.mjs scripts/sample.json --out=out/sample.mp4 [--voice=qwen|elevenlabs] [--voice-only] [--scratch] [--music=path.mp3] [--fps=30] [--preview=0-5]
// Script → ElevenLabs v3 voice (per line, with word timings) → timeline →
// generated score (or your own track) → neon animation frames → ducked, loudness-normalized MP4.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { voiceLine, voiceLinesQwen, stripTags } from './lib/voice.mjs';
import { makeScore } from './lib/music.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => {
  const [k, ...v] = a.slice(2).split('='); return [k, v.length ? v.join('=') : true];
}));
const scriptPath = process.argv.slice(2).find((a) => !a.startsWith('--')) || 'scripts/sample.json';
const out = path.resolve(args.out || `out/${path.basename(scriptPath, '.json')}.mp4`);
const fps = Number(args.fps || 30);
const scratch = Boolean(args.scratch);
const GAP = 0.35; // breath between lines
const LEAD = 0.4; // silence before first line
const TAIL = 1.6; // hold after last line

// .env support without a dependency
const envFile = path.join(HERE, '.env');
if (fs.existsSync(envFile)) {
  for (const l of fs.readFileSync(envFile, 'utf8').split('\n')) {
    const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const spec = JSON.parse(fs.readFileSync(scriptPath, 'utf8'));
const work = path.join(HERE, 'cache');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.mkdirSync(path.join(HERE, 'out'), { recursive: true });

// 1. Voice. Provider: --voice=qwen|elevenlabs|scratch, else the script's voiceProvider (default qwen).
const provider = scratch ? 'scratch' : (args.voice || spec.voiceProvider || 'qwen');
let voiced;
if (provider === 'qwen') {
  voiced = await voiceLinesQwen(spec.lines, { speaker: spec.qwen?.speaker || 'ryan', language: spec.qwen?.language || 'English', cacheDir: path.join(work, 'voice') });
} else {
  voiced = [];
  for (const [i, ln] of spec.lines.entries()) {
    process.stdout.write(`voice ${i + 1}/${spec.lines.length}… `);
    voiced.push(await voiceLine({ text: ln.say, voiceId: ln.voice || spec.voice, stability: spec.stability ?? 0, cacheDir: path.join(work, 'voice'), scratch: provider === 'scratch' }));
    console.log('');
  }
}
const lines = [];
let t = LEAD;
for (const [i, ln] of spec.lines.entries()) {
  const v = voiced[i];
  const norm = (w) => w.toLowerCase().replace(/[^a-z0-9']/g, '');
  let slamTime = null;
  if (ln.slamAt) {
    const hits = v.words.filter((w) => norm(w.text) === norm(ln.slamAt));
    const hit = hits[(ln.slamNth || 1) - 1] || hits[0];
    if (hit) slamTime = hit.start; else console.warn(`  slamAt "${ln.slamAt}" not found in line ${i + 1}`);
  }
  lines.push({ ...ln, beatStart: i ? t - GAP / 2 : 0, energy: ln.energy ?? 0.5, text: stripTags(ln.say), file: v.file, start: t, end: t + v.duration, words: v.words, slamTime });
  console.log(`line ${i + 1}: ${v.duration.toFixed(2)}s${v.heard ? `  heard: "${v.heard}"` : ''}`);
  t += v.duration + GAP;
}
const duration = lines[lines.length - 1].end + TAIL;
const climaxLine = lines.find((l) => l.climax);
const climax = climaxLine ? climaxLine.start + (climaxLine.slamTime ?? 0) : null;
const timeline = { duration, fps, censor: spec.censorCaptions !== false, scratch, climax, lines: lines.map(({ file, ...l }) => l) };
fs.writeFileSync(path.join(HERE, 'out/timeline.json'), JSON.stringify(timeline, null, 1));
if (args['voice-only']) { console.log('voice done: out/timeline.json'); process.exit(0); }
if (args['voice-only']) { console.log('voice done'); process.exit(0); }

// 2. Voice track: each line placed at its start, lightly compressed so shouting stays controlled.
const voiceWav = path.join(work, 'voice-track.wav');
{
  const inputs = lines.flatMap((l) => ['-i', l.file]);
  // each line levelled to a loudness that follows its energy: quiet lines sit back, shouting jumps out;
  // screamed lines (energy >= 0.9) get compression, saturation and a short slapback so they hit harder
  const delays = lines.map((l, i) => `[${i}:a]aresample=44100,aformat=channel_layouts=mono,loudnorm=I=${(-21 + 7 * l.energy).toFixed(1)}:TP=-2,aresample=44100,${l.energy >= 0.9 ? 'highpass=f=100,acompressor=threshold=0.06:ratio=8:attack=2:release=80:makeup=2,asoftclip=type=tanh,aecho=0.8:0.45:55|110:0.3|0.15,' : ''}adelay=${Math.round(l.start * 1000)}[d${i}]`).join(';');
  const mix = `${lines.map((_, i) => `[d${i}]`).join('')}amix=inputs=${lines.length}:normalize=0,apad=whole_dur=${duration.toFixed(3)},atrim=0:${duration.toFixed(3)},acompressor=threshold=0.12:ratio=3:attack=5:release=120[v]`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', `${delays};${mix}`, '-map', '[v]', voiceWav]);
}

// 3. Background audio: your own track (looped) or the generated score.
let musicFile;
if (args.music) {
  musicFile = path.join(work, 'music-track.wav');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-stream_loop', '-1', '-i', args.music, '-t', duration.toFixed(3),
    '-af', `afade=t=out:st=${(duration - 1.5).toFixed(3)}:d=1.5`, '-ar', '44100', '-ac', '2', musicFile]);
} else {
  musicFile = makeScore({
    duration, climax, out: path.join(work, 'score.wav'),
    sections: lines.map((l, i) => ({ start: i ? l.start - GAP / 2 : 0, energy: l.energy, bpm: l.bpm, mood: l.mood, turn: l.turn })),
    cuts: lines.slice(1).filter((l) => !l.turn).map((l) => l.start),
    slams: lines.filter((l) => l.slamTime != null && !l.climax).map((l) => ({ time: l.start + l.slamTime })),
  });
}

// 4. Frames: headless Chromium steps the clock, canvas → JPEG → ffmpeg.
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(path.join(execFileSync('npm', ['root', '-g']).toString().trim(), 'playwright')); }
const browser = await pw.chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage({ viewport: { width: 400, height: 700 } });
await page.goto(pathToFileURL(path.join(HERE, 'scene.html')).href);
await page.evaluate(async (tl) => {
  await document.fonts.load('900 40px Montserrat'); await document.fonts.load('800 40px Montserrat');
  window.setup(tl);
}, timeline);

// Encoded at about 9 MB per 40 s: small enough to send to a phone and post.
const silent = path.join(work, 'frames.mp4');
let [from, to] = [0, duration];
if (args.preview) { [from, to] = String(args.preview).split('-').map(Number); }
const nFrames = Math.ceil((to - from) * fps);
const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-maxrate', '2.5M', '-bufsize', '5M', '-pix_fmt', 'yuv420p', silent], { stdio: ['pipe', 'inherit', 'inherit'] });
const t0 = Date.now();
for (let f = 0; f < nFrames; f++) {
  const b64 = await page.evaluate((tt) => { window.draw(tt); return document.getElementById('c').toDataURL('image/jpeg', 0.92).slice(23); }, from + f / fps);
  if (!ff.stdin.write(Buffer.from(b64, 'base64'))) await new Promise((r) => ff.stdin.once('drain', r));
  if (f % 60 === 0) process.stdout.write(`\rframes ${f}/${nFrames} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
}
ff.stdin.end();
await new Promise((r) => ff.on('close', r));
await browser.close();
console.log(`\rframes ${nFrames}/${nFrames} done`);

// 5. Mix: music ducks under the voice, then loudness to -14 LUFS (Reels/TikTok/Shorts).
const mixFilter = scratch
  ? `[2:a]volume=0.9,loudnorm=I=-14:TP=-1.5:LRA=11[a]`
  : `[1:a]asplit=2[v1][sc];[2:a][sc]sidechaincompress=threshold=0.03:ratio=8:attack=15:release=350:makeup=1[duck];[duck]volume=0.55[mus];[v1][mus]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[a]`;
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', silent, '-ss', String(from), '-t', String(to - from), '-i', voiceWav,
  '-ss', String(from), '-t', String(to - from), '-i', musicFile,
  '-filter_complex', mixFilter, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-shortest', '-movflags', '+faststart', out]);
console.log(`wrote ${out} (${(to - from).toFixed(1)}s)`);
