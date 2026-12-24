#!/usr/bin/env node
// node make.mjs <episode> [--no-render] [--preview=10-20] [--workers=3]
// story.mjs + scenes.js -> narration (Qwen3-TTS) -> word timing -> painted frames -> score + SFX -> MP4s in out/
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { voice, build } from './lib/timeline.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FPS = 24;

export async function openStage(ep, tl) {
  const require = createRequire(import.meta.url);
  let pw; try { pw = require('playwright'); } catch { pw = require(path.join(execFileSync('npm', ['root', '-g']).toString().trim(), 'playwright')); }
  const browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 400, height: 700 } });
  page.on('pageerror', (e) => console.log('[page error]', e.message)); page.on('console', (m) => m.type() === 'error' && console.log('[console]', m.text()));
  await page.goto(pathToFileURL(path.join(HERE, 'engine/index.html')).href);
  await page.addScriptTag({ path: path.join(HERE, 'episodes', ep, 'scenes.js') });
  await page.evaluate(async (t) => { await document.fonts.load('40px Brush'); await document.fonts.load('40px Hand'); window.setup(t); }, tl);
  return { frame: async (t) => Buffer.from(await page.evaluate((x) => { window.draw(x); return document.getElementById('c').toDataURL('image/jpeg', 0.92).slice(23); }, t), 'base64'), close: () => browser.close() };
}

async function main() {
  process.chdir(HERE);
  const args = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
  const ep = process.argv.slice(2).find((a) => !a.startsWith('--'));
  const PY = process.env.QWEN_TTS_PYTHON || 'python3', models = process.env.QWEN_MODELS || 'models';
  const story = (await import(pathToFileURL(path.resolve('episodes', ep, 'story.mjs')).href)).default;
  fs.mkdirSync('out', { recursive: true });
  const tl = build(story, voice(story, path.join(HERE, 'cache/voice'), { python: PY, models, ref: path.join(HERE, 'voice', story.style?.voice || 'narrator.wav') }));
  const tlFile = `out/${ep}.timeline.json`; fs.writeFileSync(tlFile, JSON.stringify(tl, null, 1));
  console.log(`${tl.duration.toFixed(1)}s, ${tl.shots.length} shots`);
  if (args['no-render']) return;
  execFileSync(PY, ['lib/audio.py', tlFile, `cache/${ep}-mix.wav`], { stdio: 'inherit' });

  const [from, to] = args.preview ? String(args.preview).split('-').map(Number) : [0, tl.duration];
  const n = Math.ceil((to - from) * FPS), W = Number(args.workers || 3), t0 = Date.now(); let done = 0;
  const parts = await Promise.all([...Array(W).keys()].map(async (w) => {
    const a = Math.floor(n * w / W), b = Math.floor(n * (w + 1) / W), file = `cache/${ep}-part${w}.mp4`, st = await openStage(ep, tl);
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', FPS, '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '14', '-pix_fmt', 'yuv420p', file], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let f = a; f < b; f++) { if (!ff.stdin.write(await st.frame(from + f / FPS))) await new Promise((r) => ff.stdin.once('drain', r)); if (++done % 240 === 0) console.log(`${done}/${n} frames, ${((Date.now() - t0) / 1000).toFixed(0)}s`); }
    ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await st.close(); return file;
  }));
  fs.writeFileSync('cache/parts.txt', parts.map((p) => `file '${path.resolve(p)}'`).join('\n'));
  const enc = (vf, rate, file) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', 'cache/parts.txt', '-ss', from, '-t', to - from, '-i', `cache/${ep}-mix.wav`, '-map', '0:v', '-map', '1:a', '-vf', vf, '-c:v', 'libx264', '-preset', 'slow', '-crf', '22', '-maxrate', rate, '-bufsize', `${parseInt(rate) * 2}k`, '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', file], { stdio: 'inherit' });
  enc('null', '6000k', `out/${ep}-1080.mp4`); enc('scale=720:-2', '1500k', `out/${ep}-720-phone.mp4`);
  console.log('done', ((Date.now() - t0) / 1000).toFixed(0) + 's');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
