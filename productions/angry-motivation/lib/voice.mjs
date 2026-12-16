// Voice: ElevenLabs v3 (audio tags like [angry], [shouting], [sighs]) with
// character timestamps, so captions and slams land on the spoken word.
// Without a key, --scratch makes silent lines with estimated timing.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const API = process.env.ELEVENLABS_BASE_URL || 'https://api.elevenlabs.io';

const stripTags = (s) => s.replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();

// Words with times from ElevenLabs character alignment. Bracketed tags are dropped.
function wordsFromAlignment(al) {
  const words = [];
  let cur = null;
  let inTag = false;
  for (let i = 0; i < al.characters.length; i++) {
    const ch = al.characters[i];
    if (ch === '[') { inTag = true; continue; }
    if (ch === ']') { inTag = false; continue; }
    if (inTag) continue;
    if (/\s/.test(ch)) { if (cur) { words.push(cur); cur = null; } continue; }
    const s = al.character_start_times_seconds[i];
    const e = al.character_end_times_seconds[i];
    if (!cur) cur = { text: '', start: s, end: e };
    cur.text += ch;
    cur.end = e;
  }
  if (cur) words.push(cur);
  return words;
}

function estimateWords(text) {
  const words = [];
  let t = 0.15;
  for (const w of stripTags(text).split(' ')) {
    const d = 0.16 + 0.055 * w.replace(/[^a-z0-9']/gi, '').length;
    words.push({ text: w, start: t, end: t + d });
    t += d + (/[.?!]$/.test(w) ? 0.35 : /,$/.test(w) ? 0.15 : 0.04);
  }
  return { words, duration: t + 0.2 };
}

function probeDuration(file) {
  const out = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]);
  return parseFloat(String(out));
}

export async function voiceLine({ text, voiceId, stability = 0.0, cacheDir, scratch }) {
  fs.mkdirSync(cacheDir, { recursive: true });
  if (scratch) {
    const { words, duration } = estimateWords(text);
    const file = path.join(cacheDir, `silent-${duration.toFixed(2)}.wav`);
    if (!fs.existsSync(file)) {
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', duration.toFixed(3), file]);
    }
    return { file, words, duration };
  }
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) throw new Error('ELEVENLABS_API_KEY is not set. Put it in .env, or run with --scratch for a silent timing test.');
  const model = process.env.ELEVENLABS_MODEL || 'eleven_v3';
  const hash = crypto.createHash('sha1').update(JSON.stringify([text, voiceId, model, stability])).digest('hex').slice(0, 16);
  const mp3 = path.join(cacheDir, `${hash}.mp3`);
  const meta = path.join(cacheDir, `${hash}.json`);
  if (!fs.existsSync(mp3) || !fs.existsSync(meta)) {
    const res = await fetch(`${API}/v1/text-to-speech/${voiceId}/with-timestamps?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { 'xi-api-key': key, 'content-type': 'application/json' },
      body: JSON.stringify({
        text,
        model_id: model,
        // v3 accepts stability 0.0 (Creative, most emotional), 0.5 (Natural) or 1.0 (Robust).
        voice_settings: { stability, similarity_boost: 0.8, style: 0.6, use_speaker_boost: true },
      }),
    });
    if (!res.ok) throw new Error(`ElevenLabs ${res.status}: ${(await res.text()).slice(0, 400)}`);
    const body = await res.json();
    fs.writeFileSync(mp3, Buffer.from(body.audio_base64, 'base64'));
    fs.writeFileSync(meta, JSON.stringify(body.alignment || body.normalized_alignment));
  }
  const al = JSON.parse(fs.readFileSync(meta, 'utf8'));
  let words = al ? wordsFromAlignment(al) : [];
  const duration = probeDuration(mp3);
  if (!words.length) words = estimateWords(text).words; // alignment missing: fall back to estimates
  return { file: mp3, words, duration };
}

export { stripTags };
