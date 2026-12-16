"""Qwen3-TTS voice for the angry-motivation pipeline.

Reads a job JSON on argv[1]:
  {"model": "...", "speaker": "ryan", "language": "English", "device": "cpu",
   "aligner": "openai/whisper-small.en",
   "lines": [{"text": "...", "instruct": "...", "wav": "out.wav", "words": "out.json"}]}
Writes each line's WAV, then word timings (from Whisper word timestamps, matched
back onto the script's own words) to the line's JSON. Prints one JSON summary line.
"""
import difflib
import json
import os
import re
import sys
import time

import numpy as np
import soundfile as sf
import torch


def norm(w):
    return re.sub(r"[^a-z0-9']", "", w.lower())


def match_words(script_words, heard):
    """Give every script word a start/end using the recogniser's timed words."""
    a = [norm(w) for w in script_words]
    b = [norm(h["text"]) for h in heard]
    times = [None] * len(a)
    sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
    for blk in sm.get_matching_blocks():
        for k in range(blk.size):
            h = heard[blk.b + k]
            times[blk.a + k] = (h["start"], h["end"])
    # unmatched words: spread between the known neighbours
    known = [i for i, t in enumerate(times) if t]
    total = heard[-1]["end"] if heard else 0.4 * len(a)
    for i, t in enumerate(times):
        if t:
            continue
        prev = max([k for k in known if k < i], default=None)
        nxt = min([k for k in known if k > i], default=None)
        s = times[prev][1] if prev is not None else 0.0
        e = times[nxt][0] if nxt is not None else total
        span = (nxt if nxt is not None else len(a)) - (prev if prev is not None else -1)
        pos = i - (prev if prev is not None else -1)
        st = s + (e - s) * (pos - 1) / span
        times[i] = (st, st + (e - s) / span)
    return [{"text": w, "start": round(t[0], 3), "end": round(t[1], 3)} for w, t in zip(script_words, times)]


def main():
    job = json.load(open(sys.argv[1]))
    from qwen_tts import Qwen3TTSModel

    device = job.get("device", "cpu")
    if device == "cpu":
        torch.set_num_threads(max(1, torch.get_num_threads()))
    dtype = torch.float32 if device == "cpu" else torch.bfloat16
    t0 = time.time()
    lines = job["lines"]
    todo = [ln for ln in lines if not os.path.exists(ln["wav"])]  # a WAV without timings only needs aligning
    model = Qwen3TTSModel.from_pretrained(job["model"], device_map=device, dtype=dtype) if todo else None
    for ln in todo:
        wavs, sr = model.generate_custom_voice(
            text=ln["text"],
            language=job.get("language", "English"),
            speaker=job.get("speaker", "ryan"),
            instruct=ln.get("instruct") or None,
        )
        sf.write(ln["wav"], wavs[0], sr)
        print(f"[qwen-voice] {ln['wav']} {len(wavs[0]) / sr:.2f}s", file=sys.stderr, flush=True)
    del model

    from transformers import pipeline

    asr = pipeline("automatic-speech-recognition", model=job.get("aligner", "openai/whisper-small.en"), device=device)
    for ln in lines:
        audio, sr = sf.read(ln["wav"], dtype="float32")
        if audio.ndim > 1:
            audio = audio.mean(axis=1)
        duration = len(audio) / sr
        # Whisper expects 16 kHz; resample here so its word times are in real seconds.
        import librosa
        a16 = librosa.resample(audio, orig_sr=sr, target_sr=16000) if sr != 16000 else audio
        out = asr({"raw": a16, "sampling_rate": 16000}, return_timestamps="word")
        heard = [{"text": c["text"].strip(), "start": c["timestamp"][0] or 0.0,
                  "end": c["timestamp"][1] or c["timestamp"][0] or 0.0} for c in out.get("chunks", [])]
        words = match_words(ln["text"].split(), heard)
        json.dump({"words": words, "heard": out.get("text", "").strip(), "duration": duration}, open(ln["words"], "w"))
    print(json.dumps({"ok": True, "lines": len(lines), "seconds": round(time.time() - t0, 1)}))


if __name__ == "__main__":
    main()
