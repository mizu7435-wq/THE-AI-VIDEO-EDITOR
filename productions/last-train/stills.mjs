// node stills.mjs t1,t2,... [episodes/epNN.mjs] [--scratch] → out/stills/*.jpg  (quick visual check)
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module'; import { execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require(path.join(execFileSync('npm', ['root', '-g']).toString().trim(), 'playwright')); }
const { chromium } = pw;
import { build, lineJobs } from './lib/timeline.mjs';
const epArg = process.argv.slice(3).find((a) => !a.startsWith('--')) || 'episodes/ep01.mjs';
const ep = await import(pathToFileURL(path.resolve(epArg)).href);
const jobs = lineJobs(ep, path.resolve('cache/voice'));
const tl = build(ep, jobs, { scratch: process.argv.includes('--scratch') });
fs.mkdirSync('out/stills', { recursive: true });
const times = (process.argv[2] || '').split(',').filter(Boolean).map((s) => s.startsWith('b') ? tl.beats[+s.slice(1)].start + 0.9 : +s);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 400, height: 700 } });
p.on('console', (m) => console.log('[page]', m.text())); p.on('pageerror', (e) => console.log('[err]', e.message));
await p.goto(pathToFileURL(path.resolve(process.env.LT_WEB || 'web3/index.html')).href);
await p.evaluate(async (tl) => { await document.fonts.load('900 40px MontBlack'); await document.fonts.load('40px Hand'); window.setup(tl); }, tl);
for (const t of times) { const d = await p.evaluate((t) => { window.draw(t); return document.getElementById('c').toDataURL('image/jpeg', 0.85).slice(23); }, t); fs.writeFileSync(`out/stills/${t.toFixed(2)}.jpg`, Buffer.from(d, 'base64')); }
console.log('duration', tl.duration.toFixed(1), 'beats', tl.beats.length);
await b.close();
