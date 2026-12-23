#!/usr/bin/env node
// node make.mjs [episodes/ep01.mjs] [--out=out/ep01.mp4] [--scratch] [--preview=10-30] [--fps=30] [--no-render]
// Episode → Qwen3-TTS voices (cached) → tightened + word-timed → timeline → score + SFX →
// pixel-art frames (headless Chromium) → mixed, loudness-normalised 1080×1920 MP4.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { voice, align, build, lineJobs } from './lib/timeline.mjs';
import { makeScore, makeSfx } from './lib/audio.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
process.chdir(HERE);
const args = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, ...v] = a.slice(2).split('='); return [k, v.length ? v.join('=') : true]; }));
const epPath = process.argv.slice(2).find((a) => !a.startsWith('--')) || 'episodes/ep01.mjs';
const name = path.basename(epPath, '.mjs');
const out = path.resolve(args.out || `out/${name}.mp4`);
const fps = Number(args.fps || 30);
const scratch = !!args.scratch;
const envFile = path.join(HERE, '.env');
if (fs.existsSync(envFile)) for (const l of fs.readFileSync(envFile, 'utf8').split('\n')) { const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ''); }
const PY = process.env.QWEN_TTS_PYTHON || 'python3';
const M = process.env.QWEN_MODELS || 'models';
const work = path.join(HERE, 'cache');
fs.mkdirSync(path.join(HERE, 'out'), { recursive: true });

const ep = await import(pathToFileURL(path.resolve(epPath)).href);
const vdir = path.join(work, 'voice');
let jobs = lineJobs(ep, vdir);
if (!scratch) {
  jobs = voice(ep, vdir, { python: PY, models: { custom: `${M}/cv`, design: `${M}/vd`, base: `${M}/base` }, device: process.env.QWEN_TTS_DEVICE || 'cpu' });
  align(jobs, PY);
}
const tl = build(ep, jobs, { scratch });

// mouth movement: loudness envelope of each line at 30 fps
function amp(file) {
  const b = fs.readFileSync(file);
  let o = 12; while (o < b.length - 8 && b.toString('ascii', o, o + 4) !== 'data') o += 8 + b.readUInt32LE(o + 4);
  const sr = b.readUInt32LE(24), data = o + 8, n = (b.length - data) >> 1, hop = Math.floor(sr / 30);
  const env = [];
  for (let i = 0; i + hop <= n; i += hop) { let s = 0; for (let k = 0; k < hop; k++) { const v = b.readInt16LE(data + (i + k) * 2) / 32768; s += v * v; } env.push(Math.sqrt(s / hop)); }
  const mx = Math.max(...env, 1e-4);
  return env.map((v) => Math.round(Math.min(1, (v / mx) * 1.4) * 100) / 100);
}
tl.lines.forEach((l, i) => { if (tl.wavs[i].wav) l.amp = amp(tl.wavs[i].wav); });
fs.writeFileSync(path.join(HERE, 'out', `${name}.timeline.json`), JSON.stringify(tl, null, 1));
console.log(`timeline: ${tl.duration.toFixed(1)}s, ${tl.beats.length} shots, ${tl.lines.length} lines`);
if (args['no-render']) process.exit(0);

// ── audio ──
const D = tl.duration;
const score = makeScore({ duration: D, beats: tl.beats, out: path.join(work, 'score.wav'), whispers: path.join(work, 'whispers') });
// every tag that pops up gets a sound that matches the mood of its shot
for (const lb of tl.labels) { const b = tl.beats[lb.beat]; tl.sfx.push({ name: ['creep', 'tension', 'hook'].includes(b.music) ? 'thrum' : 'pop', t: lb.t }); }
const sfx = makeSfx({ duration: D, cues: tl.sfx, beats: tl.beats, out: path.join(work, 'sfx.wav') });
const voiceWav = path.join(work, 'voice-track.wav');
const lw = tl.wavs.filter((w) => w.wav);
if (lw.length) {
  // per-character treatment: the announcer is an old PA speaker, the girl has a faint ghostly echo
  const fx = { ann: 'highpass=f=450,lowpass=f=3200,acrusher=bits=10:mix=0.3,aecho=0.8:0.5:120|260:0.35|0.2,volume=1.3', girl: 'aecho=0.8:0.35:90|180:0.18|0.1', mom: 'aecho=0.8:0.4:110|230:0.2|0.12', nar: 'acompressor=threshold=0.1:ratio=3:attack=5:release=100', you: '', elias: '',
    // a thought inside his head: close, with a short tight room around it
    inner: 'highpass=f=110,acompressor=threshold=0.08:ratio=4:attack=3:release=80,aecho=0.85:0.55:28|61|97:0.32|0.22|0.12,volume=1.15' };
  const inputs = lw.flatMap((w) => ['-i', w.wav]);
  const chains = lw.map((w, i) => `[${i}:a]aresample=44100,aformat=channel_layouts=mono,loudnorm=I=${w.who === 'girl' ? -20 : -18}:TP=-2${fx[w.fx || w.who] ? ',' + fx[w.fx || w.who] : ''},adelay=${Math.round(w.start * 1000)}[d${i}]`).join(';');
  // amix in chunks (ffmpeg dislikes hundreds of inputs in one amix)
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', `${chains};${lw.map((_, i) => `[d${i}]`).join('')}amix=inputs=${lw.length}:normalize=0,apad=whole_dur=${D.toFixed(3)},atrim=0:${D.toFixed(3)}[v]`, '-map', '[v]', '-ac', '1', voiceWav]);
} else execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', D.toFixed(3), voiceWav]);

// ── frames ──
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require(path.join(execFileSync('npm', ['root', '-g']).toString().trim(), 'playwright')); }
const browser = await pw.chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage({ viewport: { width: 400, height: 700 } });
page.on('pageerror', (e) => console.log('[page error]', e.message));
await page.goto(pathToFileURL(path.join(HERE, process.env.LT_WEB || 'web3/index.html')).href);
await page.evaluate(async (tl) => { await document.fonts.load('900 40px MontBlack'); await document.fonts.load('40px Hand'); window.setup(tl); }, tl);
let [from, to] = [0, D];
if (args.preview) [from, to] = String(args.preview).split('-').map(Number);
const silent = path.join(work, 'frames.mp4');
const nF = Math.ceil((to - from) * fps);
const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '24', '-tune', 'animation', '-pix_fmt', 'yuv420p', silent], { stdio: ['pipe', 'inherit', 'inherit'] });
const t0 = Date.now();
for (let f = 0; f < nF; f++) {
  const b64 = await page.evaluate((tt) => { window.draw(tt); return document.getElementById('c').toDataURL('image/jpeg', 0.9).slice(23); }, from + f / fps);
  if (!ff.stdin.write(Buffer.from(b64, 'base64'))) await new Promise((r) => ff.stdin.once('drain', r));
  if (f % 150 === 0) console.log(`frames ${f}/${nF} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
}
ff.stdin.end();
await new Promise((r) => ff.on('close', r));
await browser.close();

// ── mix: music ducks under the voice; SFX ride on top; -14 LUFS for Reels/TikTok/Shorts ──
const mix = '[1:a]asplit=2[v1][sc];[2:a][sc]sidechaincompress=threshold=0.04:ratio=6:attack=20:release=300[duck];[duck]volume=0.5[mus];[3:a]volume=0.85[fx];[v1][mus][fx]amix=inputs=3:normalize=0,alimiter=limit=0.95,loudnorm=I=-14:TP=-1.5:LRA=11[a]';
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', silent,
  '-ss', String(from), '-t', String(to - from), '-i', voiceWav,
  '-ss', String(from), '-t', String(to - from), '-i', score,
  '-ss', String(from), '-t', String(to - from), '-i', sfx,
  '-filter_complex', mix, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-ar', '44100', '-shortest', '-movflags', '+faststart', out]);
console.log(`wrote ${out} (${(to - from).toFixed(1)}s, ${(fs.statSync(out).size / 1e6).toFixed(1)} MB)`);
