// node stills.mjs <episode> [time,time | all] [out dir]: frames as JPEG, to look at before a full render
import fs from 'node:fs';
import { openStage } from './make.mjs';
const [ep, which = 'all', dir = 'out/stills'] = process.argv.slice(2);
const tl = JSON.parse(fs.readFileSync(`out/${ep}.timeline.json`));
fs.mkdirSync(dir, { recursive: true });
const times = which === 'all' ? tl.shots.map((s) => s.start + (s.end - s.start) * 0.65) : which.split(',').map(Number);
const st = await openStage(ep, tl);
for (const [i, t] of times.entries()) { const t0 = Date.now(); fs.writeFileSync(`${dir}/${String(i).padStart(2, '0')}.jpg`, await st.frame(t)); if (i < 4) console.log(t.toFixed(2), Date.now() - t0, 'ms'); }
await st.close();
