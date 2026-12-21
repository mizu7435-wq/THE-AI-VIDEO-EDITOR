# The Last Train

A hand-drawn cartoon supernatural mystery series in vertical POV episodes (1080×1920): **you** are the greedy
protagonist, a narrator talks to you in second person, the camera punches in on whatever is being
described, object tags pop up, and every episode ends with a choice the viewers vote on.

One episode file in, one MP4 out:

```bash
cd productions/last-train
node make.mjs episodes/ep01.mjs --out=out/ep01.mp4
```

| flag | what it does |
|---|---|
| `--scratch` | no voices: estimated timing, to check the animation quickly |
| `--preview=30-45` | render only seconds 30 to 45 |
| `--no-render` | voice + timeline only (`out/<ep>.timeline.json`) |
| `node stills.mjs b3,b12,40.5` | JPEG stills of shots (b = shot index) or times into `out/stills` |

## How it works

- `episodes/ep01.mjs` is the whole episode: shots (`set`, `state`, `cam`), voiced lines with acting
  notes, camera moves (`look`, `punch`, `shake`), object tags (`label`), sound cues and the music section of each shot.
- `lib/voices.py` voices every line with Qwen3-TTS: the player (`ryan`, CustomVoice, per-line emotion),
  the narrator and Elias (a voice designed once, then cloned with the Base model so it stays the same),
  the girl and the announcer (VoiceDesign). `lib/align.py` trims each line's silence, shortens long pauses, applies the per-character tempo and
  times every word with wav2vec2 CTC forced alignment, so captions, camera moves and tags land on the spoken word.
- `web3/` (default) is the smooth anime look: clean coloured line art, anime eyes and layered hair locks with
  highlights, hard cel shadows, rim light, bloom, and idle breathing / head sway / soft blinks.
- `web2/` draws each frame in code as a simple hand-drawn cartoon: wobbly ink outlines that boil at
  8 fps, flat fills with soft shading, a lighting pass (multiply darkness, glows, light cones), paper texture and
  vignette (`LT_WEB=web2/index.html`). `web/` is the original pixel-art renderer.
- `lib/audio.mjs` generates the score (a 140 bpm grid whose sections swap on cuts: lofi, groove,
  tension, creep, hook, drop, rage, outro) and every sound effect.

## Setup

Node 18+, ffmpeg, Playwright's Chromium, Python 3.10+ with `qwen-tts librosa soundfile`:

```bash
python -m venv .venv-tts && .venv-tts/bin/pip install qwen-tts librosa soundfile "huggingface_hub[cli]"
for m in CustomVoice:cv VoiceDesign:vd Base:base; do .venv-tts/bin/hf download Qwen/Qwen3-TTS-12Hz-1.7B-${m%%:*} --local-dir models/${m##*:}; done
echo "QWEN_TTS_PYTHON=.venv-tts/bin/python" > .env
```

On a 4-core CPU the whole episode voices in about 15 minutes (lines are batched) and renders in about 6.
