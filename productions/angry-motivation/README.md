# Angry motivation shorts

Tough-love, passive-aggressive motivation reels in a neon stick-figure style:
a black starfield, a glowing white figure on a sea horizon, red neon "slam" words,
word-by-word captions, an angry human-sounding voice and a background score that
builds to a climax.

One JSON script in, one 1080×1920 MP4 out (about a minute to render 40 seconds on a laptop CPU).

## Setup

You need Node.js 18+, ffmpeg on your PATH, and Python 3.10+ for the voice.

```bash
cd productions/angry-motivation
npm install
npx playwright install chromium

# Voice: Qwen3-TTS (free, open weights, runs locally)
python -m venv .venv-tts
.venv-tts/bin/pip install qwen-tts "huggingface_hub[cli]"        # Windows: .venv-tts\Scripts\pip
.venv-tts/bin/hf download Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice --local-dir models/qwen3-tts-1.7b-customvoice
```

`.env` (see `.env.example`):

```
QWEN_TTS_PYTHON=.venv-tts/bin/python
QWEN_TTS_MODEL=models/qwen3-tts-1.7b-customvoice
QWEN_TTS_DEVICE=cpu          # cuda:0 if you have an NVIDIA GPU
```

On a 4-core CPU the 1.7B model takes about 40 seconds per line; on an NVIDIA GPU a few seconds.
The first run also downloads `openai/whisper-small.en` (about 1 GB) for caption timing.

Each line's delivery comes from its `emotion` field, a plain-English acting note such as
"Screaming at the top of your lungs, furious, like a drill sergeant". Speakers: `ryan` (default, dynamic male),
`aiden` (sunny American male), and seven others listed in the Qwen3-TTS README.

ElevenLabs v3 is still supported: put `ELEVENLABS_API_KEY` in `.env` and run with `--voice=elevenlabs`.

## Make a video

```bash
node make.mjs scripts/sample.json --out=out/sample.mp4
```

Options:

| flag | what it does |
|---|---|
| `--voice=qwen\|elevenlabs` | voice engine (default: the script's `voiceProvider`, else qwen) |
| `--voice-only` | voice the lines and write `out/timeline.json`, no video |
| `--scratch` | no voice: silent track with estimated timing, to check the animation |
| `--music=path.mp3` | use your own background track (looped and ducked under the voice) instead of the generated score |
| `--preview=10-20` | render only seconds 10 to 20 |
| `--fps=30` | frame rate |

Voice lines are cached in `cache/voice`, so re-rendering after an animation tweak doesn't voice them again.

## Writing a script

Copy `scripts/sample.json`. Each line is one shot:

```json
{ "scene": "calendar", "say": "[annoyed] You've been starting on Monday for three fucking years.",
  "slam": "MONDAY.", "slamAt": "monday" }
```

- `say`: what the voice says. Square-bracket tags are ElevenLabs delivery tags; they are never spoken or captioned. CAPS and `!` push Qwen3-TTS louder.
- `emotion`: the acting note Qwen3-TTS follows for this line.
- `energy`: 0 (calm, sarcastic) to 1 (shouting). Drives the music tempo and layers, the voice level, shake, embers, glitch and colour.
- `camera`: `factPush`, `slowPush`, `dutch`, `lowAngle`, `track`, `crash`, `craneUp`: the opening move of the line. After that the camera cuts to a new angle (face close-up, prop, low, over-the-shoulder, wide, tilted) on every sentence and on the slam word, and long shots are split in two. Shots whip-pan in, except the turn, which is a hard cut.
- `mood: "warm"` (scene `warm`): the friendly sunset opener, with soft major-key music and no drums.
- `turn: true`: the line where it flips from friendly to brutal: music cuts out, record scratch, inverted impact frame, glitch, and the world goes dark.
- `scene`: `fact` (science-video opener: brain diagram, animated stats, "FUN FACT" tag), `warm` (sunset opener), `couch` (slumped on a chair, phone, brain "in use: 3%"), `calendar` (endless Mondays), `scroll` (screen time ticking up),
  `streak` (checks and skips, momentum sinking), `getup` (the figure rises, chair flies, impact), `walk` (walks into a red sunrise).
- `slam` / `slamAt` / `slamNth`: the big red word and the spoken word it lands on.
- `climax: true`: the line where the score hits the impact and switches to the full beat.

Top-level: `voice` (ElevenLabs voice id; Adam by default, Harry and Callum noted as alternatives),
`stability` (`0.0` most emotional, `0.5` natural, `1.0` steady), `censorCaptions`
(swearing is spoken in full but shown as `f*ck` on screen, so platforms don't bury the reel).

## How it works

1. `lib/qwen_voice.py` voices every line with Qwen3-TTS, then Whisper finds when each word is said (`lib/voice.mjs` does the same with ElevenLabs' own timestamps).
2. `make.mjs` lays the lines on a timeline with a breath between them.
3. `lib/music.mjs` generates the score from scratch, so there is no music licensing question. Each line is a section whose tempo (about 78 to 124 bpm) and layers (heartbeat, kick, bass, hats, snare, distortion) follow its `energy`, with a braam under every slam word, a riser and impact into the climax and whooshes on cuts.
4. `scene.js` draws every frame as a pure function of time on a canvas: camera moves with parallax, whip pans, slam sparks, chromatic split, glitch slices, speed lines, spotlight, embers and film grain. Headless Chromium steps the clock and pipes JPEG frames to ffmpeg.
5. ffmpeg ducks the music under the voice and normalizes to −14 LUFS for Reels, TikTok and Shorts.
