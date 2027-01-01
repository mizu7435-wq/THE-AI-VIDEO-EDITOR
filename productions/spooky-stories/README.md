# Spooky Stories

A daily animated spooky story, vertical 1080×1920, drawn as a **living oil painting**: every frame is
about 45,000 brush strokes that follow a flow field, drift, and keep repainting themselves. Cuts are not cuts,
the canvas repaints into the next picture. Big captions, strong colour.

**Direction (viewer feedback up to 2026-12-24):** myths only, one simple plot, calm pictures, and VERY scary.
Hook in the first sentence. 260 to 340 simple words (2 to 3 min), one subject per shot, slow camera, danger that
grows in steps, silence before the scare. Always say what happened to everyone, then a last line that lingers.
A deep narrator who acts, an eerie hummed song, and sound effects that belong to the place (animals, wood, water).
Copy `episodes/manananggal`. `flannan` is too fast and `faceless` too short.

```bash
node make.mjs flannan                      # out/flannan-1080.mp4 and out/flannan-720-phone.mp4
node make.mjs flannan --no-render          # voice + timing only
node stills.mjs flannan all                # one still per shot in out/stills
bash small.sh flannan 222k                 # after a render: a copy under 7 MB (bitrate is explained in the file)
node make.mjs flannan --preview=10-20      # a few seconds
```

## Making a new story

1. Check the myth in good sources and stay true to the tradition.
2. `episodes/<name>/story.mjs`: about 20 short, simple lines. Each line has a music `mood`, an `act` (how
   he says it: close, soft, panic, cold), a few `hot` words (yellow) and one or two shots: `[scene, 'words it starts on', params, [sound cues]]`.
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
- `lib/voice.py` Qwen3-TTS Base cloning the narrator. `style.voice: 'deep'` uses `voice/deep/`: one clip per `act`
  (without it, the lighter `voice/narrator.wav` of the first two stories)
- `lib/creatures.py` horse, wolf, owl, crow, bones, water and more, plus the hummed song (`style.song: 1`, melody `style.tune`).
  A line with `fx: 'thing'` is spoken by the monster (`lib/audio.py`)
- `lib/align.py` word timing (wav2vec2). `lib/audio.py` score, sound effects and mix, all synthesised
  (moods: hook calm pulse dread storm creep chase climax still uneasy near reveal silence end; cues: the `FX` table)

## Setup

Node, ffmpeg, Playwright's Chromium, and Python with the voice model (3.6 GB):

```bash
python3 -m venv ~/v && ~/v/bin/pip install qwen-tts soundfile scipy librosa
HF_HUB_DISABLE_XET=1 ~/v/bin/hf download Qwen/Qwen3-TTS-12Hz-1.7B-Base --local-dir ~/models/base
export QWEN_TTS_PYTHON=~/v/bin/python QWEN_MODELS=~/models
```

Voicing needs about 11 GB of memory (batches of 3 lines; 5 can pass 16 GB): do not run `stills.mjs` at the same time. Finished lines are cached, so a stopped run continues.
