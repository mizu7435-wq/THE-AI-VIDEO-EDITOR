---
name: audio2face-lipsync
description: Lip sync and facial animation for 3D characters from a voice recording with NVIDIA Audio2Face-3D. Turns a voiceover into ARKit 52 blendshape keyframes (jaw, lips, tongue, eyes, brows, emotion) and keys them onto a Blender character's shape keys. Use when a 3D character in a video has to talk, lip-sync to a voiceover, or show emotion from speech.
---

# Audio2Face-3D lip sync

Voice in, face animation out. NVIDIA Audio2Face-3D reads speech and returns ARKit blendshape weights over time, with emotion inferred from the tone of the voice. This skill runs it through NVIDIA's hosted service, so no local GPU is needed, then keys the result onto a Blender mesh.

```
voiceover (wav/mp3) -> run_a2f.sh -> animation_frames.csv + out.wav -> a2f_to_blender.py -> keyed shape keys -> render
```

## What it needs

- **A character with ARKit shape keys** (`eyeBlinkLeft`, `jawOpen`, `mouthSmileLeft`, ...). Build or check them with the `blender-facial-shapekeys` skill in the blender-skills repo. Characters from Character Creator, Ready Player Me, VRoid (after ARKit conversion), MetaHuman exports and most VTuber models already have them. Names are matched case-insensitively.
- **An NVIDIA API key** (`nvapi-...`): free with an NVIDIA developer account at https://build.nvidia.com/nvidia/audio2face-3d ("Get API Key"). Ask the user for it; never print or commit it. Pass it as `NVIDIA_API_KEY`.
- `git`, `ffmpeg`, Python 3.10 to 3.12 (NVIDIA's client pins numpy 1.26). Set `PYTHON=python3.12` if the default is newer.
- Network access to `grpc.nvcf.nvidia.com:443`. A cloud sandbox with an allowlist may block it: run on the user's machine then.

## Steps

1. **Make the voice first** (TTS or a recording) and finish its edit. The face follows the audio exactly, so retiming afterwards means re-running.
2. **Get the animation:**
   ```bash
   NVIDIA_API_KEY=nvapi-... skills/audio2face-lipsync/scripts/run_a2f.sh voice.mp3 mark a2f_out
   ```
   The model can be `mark` (male), `claire` (female) or `james` (male). Pick the closest voice; any of them drives any ARKit face. The first run clones `NVIDIA/Audio2Face-3D-Samples` into `~/.cache/a2f-samples` and installs its client. The script converts the audio to 16 kHz mono 16-bit WAV and prints JSON with the paths to `animation_frames.csv` and `out.wav`.
3. **Tune if needed:** copy `~/.cache/a2f-samples/repo/scripts/audio2face_3d_api_client/config/config_<model>.yml` and edit it. `lowerFaceStrength` makes the mouth bigger or smaller, `*Smoothing` reduces jitter, `tongueStrength` sets tongue motion and `emotion_with_timecode_list` forces an emotion such as joy or anger at set times. Then run the client by hand with that config (the command is the last line of `run_a2f.sh`).
4. **Key it in Blender:**
   ```bash
   blender character.blend --background --python skills/audio2face-lipsync/scripts/a2f_to_blender.py -- \
     --csv a2f_out/<run>/animation_frames.csv --object Head --start 1 \
     --audio a2f_out/<run>/out.wav --save character_talking.blend
   ```
   Frames come from the scene fps unless you pass `--fps`. `--strength 0.8` calms the whole performance. `--audio` puts the voice in the sequencer so playback and renders stay in sync. The JSON result lists `missing_shapes` (A2F names with no matching key) and `unused_shape_keys`.
5. **Check before rendering:** watch frames at hard consonants (P, B, M close the lips; F, V touch the lower lip) and at wide vowels. If the mouth never fully closes, raise `lowerFaceStrength` or add a corrective key. If it chatters, raise `lowerFaceSmoothing`. Then render with the `blender-rendering` skill, or export FBX/GLB with the shape keys for Remotion, three.js or HyperFrames.

## Rules

- Re-run A2F whenever the voice edit changes. Never stretch the keyframes to fit new audio.
- Missing `tongue*` or eye-look keys is fine. A missing `jawOpen` or `mouthClose` is not: lip sync will look wrong.
- A 2D or pixel-art character has no shape keys: use `character-ik-lip-sync` (visemes) instead.
- Running fully offline on an NVIDIA RTX GPU is possible with the Audio2Face-3D SDK (C++, CUDA 12.8+, TensorRT 10.13+) or the NIM container, both from https://github.com/NVIDIA/Audio2Face-3D. Only set that up if the user asks.
