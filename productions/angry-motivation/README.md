# Angry motivation shorts

Tough-love, passive-aggressive motivation reels in a neon stick-figure style:
a black starfield, a glowing white figure on a sea horizon, red neon "slam" words,
word-by-word captions, an angry human-sounding voice and a background score that
builds to a climax.

One JSON script in, one 1080×1920 MP4 out (about a minute to render 40 seconds on a laptop CPU).

## Setup

You need Node.js 18+, ffmpeg on your PATH, and an ElevenLabs account.

```bash
cd productions/angry-motivation
npm install
npx playwright install chromium
cp .env.example .env   # then paste your key into .env
```

`.env`:

```
ELEVENLABS_API_KEY=sk_...
```

Get the key at <https://elevenlabs.io/app/settings/api-keys>. The free plan (10,000 credits a month,
about 10 minutes of speech) is enough to try it. The pipeline uses the **Eleven v3** model, which
acts out audio tags such as `[angry]`, `[shouting]`, `[sighs]`, `[sarcastically]`, `[quietly]`.

## Make a video

```bash
node make.mjs scripts/sample.json --out=out/sample.mp4
```

Options:

| flag | what it does |
|---|---|
| `--scratch` | no API call: silent voice with estimated timing, to check the animation |
| `--music=path.mp3` | use your own background track (looped and ducked under the voice) instead of the generated score |
| `--preview=10-20` | render only seconds 10 to 20 |
| `--fps=30` | frame rate |

Voice lines are cached in `cache/voice`, so re-rendering after an animation tweak costs no credits.

## Writing a script

Copy `scripts/sample.json`. Each line is one shot:

```json
{ "scene": "calendar", "say": "[annoyed] You've been starting on Monday for three fucking years.",
  "slam": "MONDAY.", "slamAt": "monday" }
```

- `say`: what the voice says. Square-bracket tags steer the delivery and are not spoken or captioned.
- `scene`: `couch` (slumped on a chair, phone), `calendar` (endless Mondays), `scroll` (screen time ticking up),
  `streak` (checks and skips, momentum sinking), `getup` (the figure rises, chair flies, impact), `walk` (walks into a red sunrise).
- `slam` / `slamAt` / `slamNth`: the big red word and the spoken word it lands on.
- `climax: true`: the line where the score hits the impact and switches to the full beat.

Top-level: `voice` (ElevenLabs voice id; Adam by default, Harry and Callum noted as alternatives),
`stability` (`0.0` most emotional, `0.5` natural, `1.0` steady), `censorCaptions`
(swearing is spoken in full but shown as `f*ck` on screen, so platforms don't bury the reel).

## How it works

1. `lib/voice.mjs`: one ElevenLabs `with-timestamps` request per line gives the audio and per-character timing, turned into word timings.
2. `make.mjs` lays the lines on a timeline with a breath between them.
3. `lib/music.mjs` generates the score from scratch (drone, minor pad, heartbeat kick, riser, impact, whooshes on cuts), so there is no music licensing question.
4. `scene.js` draws every frame as a pure function of time on a canvas; headless Chromium steps the clock and pipes JPEG frames to ffmpeg.
5. ffmpeg ducks the music under the voice and normalizes to −14 LUFS for Reels, TikTok and Shorts.
