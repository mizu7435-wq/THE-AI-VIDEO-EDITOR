# Spooky Stories

A daily animated spooky story, vertical 1080×1920, drawn as a **living oil painting**: every frame is
about 45,000 brush strokes that follow a flow field, drift, and keep repainting themselves. Cuts are not cuts,
the canvas repaints into the next picture. Big captions, strong colour.

**Direction since 2026-12-23 (viewer feedback on `flannan`: great art, but not scary, hard to follow, an overload):**
myths only, one simple plot, real dread, and calm pictures. 10 to 14 shots of 5 to 8 s, 110 to 150 words, one
subject per shot, slow camera, few sound effects, silence before the scare. `flannan` is too fast to copy.

```bash
node make.mjs flannan                      # out/flannan-1080.mp4 and out/flannan-720-phone.mp4
node make.mjs flannan --no-render          # voice + timing only
node stills.mjs flannan all                # one still per shot in out/stills
node make.mjs flannan --preview=10-20      # a few seconds
```

## Making a new story

1. Check the myth in good sources and stay true to the tradition.
2. `episodes/<name>/story.mjs`: 10 to 14 short, simple lines (60 to 90 s). Each line has a music `mood`, a few
   `hot` words (yellow and bigger) and usually one shot: `[scene, 'words it starts on', params, [sound cues]]`.
   Ordinary place, small wrong detail, threat coming closer, one clear reveal, chilling last line.
3. `episodes/<name>/scenes.js`: `SCENES.<scene> = (k, s) => options`. `k` is the drawing kit, `s` has
   `t` (seconds into the shot), `p` (0..1), `T` (global time) and the params.
   Return `{ flow: { dir, turb, drift, swirls: [[x, y, strength, radius]] }, glow, vig, flash, over }`.
4. `--no-render`, look at `stills.mjs`, fix, then render.

What works: bold flat shapes and strong colour contrast (the strokes add the detail), a camera that never stops,
swirls around whatever matters, one repeated shape across cuts (here: circles), subject above y = 1250 so the
captions (y = 1400) stay clear.

- `engine/painter.js` guide picture → brush strokes, impasto light, ink contours, glow (WebGL2, works without a GPU)
- `engine/kit.js` sky, sea, rock, lighthouse, people, rain, spray
- `lib/voice.py` Qwen3-TTS Base cloning `voice/narrator.wav`, so the narrator is always the same man
- `lib/align.py` word timing (wav2vec2). `lib/audio.py` score, sound effects and mix, all synthesised
  (moods: hook calm pulse dread storm creep chase climax end; cues: the `FX` table)

## Setup

Node, ffmpeg, Playwright's Chromium, and Python with the voice model (3.6 GB):

```bash
python3 -m venv ~/v && ~/v/bin/pip install qwen-tts soundfile scipy librosa
HF_HUB_DISABLE_XET=1 ~/v/bin/hf download Qwen/Qwen3-TTS-12Hz-1.7B-Base --local-dir ~/models/base
export QWEN_TTS_PYTHON=~/v/bin/python QWEN_MODELS=~/models
```
