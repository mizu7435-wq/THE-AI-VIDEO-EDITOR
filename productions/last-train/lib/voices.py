"""Multi-character Qwen3-TTS voicing for The Last Train.

argv[1] is a job JSON:
  {"models": {"custom": dir, "design": dir, "base": dir}, "device": "cpu", "batch": 6,
   "aligner": "openai/whisper-small.en",
   "voices": {who: {"engine": "custom|design|clone", "speaker", "voice", "ref"}},
   "lines": [{"who", "text", "instruct", "wav", "words"}]}

custom  CustomVoice model, a named speaker, per-line acting note (instruct)
design  VoiceDesign model, the character's voice description + per-line acting note
clone   a reference line is designed once from the description, then every line is
        cloned from it with the Base model, so the timbre stays the same all episode
Each line gets a WAV plus word timings (Whisper word timestamps matched to the script).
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

LANG = "English"


def log(*a):
    print("[voices]", *a, file=sys.stderr, flush=True)


def norm(w):
    return re.sub(r"[^a-z0-9']", "", w.lower())


def match_words(script_words, heard, total):
    a = [norm(w) for w in script_words]
    b = [norm(h["text"]) for h in heard]
    times = [None] * len(a)
    for blk in difflib.SequenceMatcher(a=a, b=b, autojunk=False).get_matching_blocks():
        for k in range(blk.size):
            h = heard[blk.b + k]
            times[blk.a + k] = (h["start"], h["end"])
    known = [i for i, t in enumerate(times) if t]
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


def chunks(xs, n):
    for i in range(0, len(xs), n):
        yield xs[i:i + n]


def trim(w, sr):
    """Cut leading/trailing near-silence, keep 60 ms of air."""
    a = np.abs(w)
    thr = max(1e-3, a.max() * 0.02)
    idx = np.where(a > thr)[0]
    if not len(idx):
        return w
    pad = int(0.06 * sr)
    return w[max(0, idx[0] - pad): idx[-1] + pad]


def main():
    job = json.load(open(sys.argv[1]))
    device = job.get("device", "cpu")
    dtype = torch.float32 if device == "cpu" else torch.bfloat16
    bs = job.get("batch", 6)
    voices = job["voices"]
    lines = job["lines"]
    todo = [ln for ln in lines if not os.path.exists(ln["wav"])]
    t0 = time.time()
    from qwen_tts import Qwen3TTSModel

    def load(kind):
        log("loading", kind)
        return Qwen3TTSModel.from_pretrained(job["models"][kind], device_map=device, dtype=dtype)

    def write(ln, w, sr):
        w = trim(np.asarray(w, dtype=np.float32), sr)
        sf.write(ln["wav"], w, sr)
        log(f"{ln['who']:6s} {len(w) / sr:5.2f}s  {ln['text'][:60]}")

    def eng(ln):
        return voices[ln["who"]]["engine"]

    # 1. CustomVoice lines
    group = [ln for ln in todo if eng(ln) == "custom"]
    if group:
        m = load("custom")
        for b in chunks(group, bs):
            w, sr = m.generate_custom_voice(text=[x["text"] for x in b], language=[LANG] * len(b),
                                            speaker=[voices[x["who"]]["speaker"] for x in b],
                                            instruct=[x.get("instruct") or "" for x in b])
            for x, a in zip(b, w):
                write(x, a, sr)
        del m

    # 2. VoiceDesign lines, plus the reference line of every clone voice
    group = [ln for ln in todo if eng(ln) == "design"]
    refs = {}
    for who, v in voices.items():
        if v["engine"] == "clone" and any(eng(ln) == "clone" and ln["who"] == who for ln in todo):
            refs[who] = {"wav": job["refdir"] + f"/ref-{who}.wav", "text": v["ref"], "voice": v["voice"]}
    need_refs = [r for r in refs.values() if not os.path.exists(r["wav"])]
    if group or need_refs:
        m = load("design")
        if need_refs:
            w, sr = m.generate_voice_design(text=[r["text"] for r in need_refs], language=[LANG] * len(need_refs),
                                            instruct=[r["voice"] for r in need_refs])
            for r, a in zip(need_refs, w):
                sf.write(r["wav"], trim(np.asarray(a, dtype=np.float32), sr), sr)
                log("ref", r["wav"], f"{len(a) / sr:.2f}s")
        for b in chunks(group, bs):
            ins = [(voices[x["who"]]["voice"] + " " + (x.get("instruct") or "")).strip() for x in b]
            w, sr = m.generate_voice_design(text=[x["text"] for x in b], language=[LANG] * len(b), instruct=ins)
            for x, a in zip(b, w):
                write(x, a, sr)
        del m

    # 3. Cloned lines
    group = [ln for ln in todo if eng(ln) == "clone"]
    if group:
        m = load("base")
        prompts = {who: m.create_voice_clone_prompt(ref_audio=r["wav"], ref_text=r["text"]) for who, r in refs.items()}
        for who in refs:
            g = [x for x in group if x["who"] == who]
            for b in chunks(g, bs):
                w, sr = m.generate_voice_clone(text=[x["text"] for x in b], language=[LANG] * len(b),
                                               voice_clone_prompt=prompts[who] * len(b))
                for x, a in zip(b, w):
                    write(x, a, sr)
        del m

    # 4. Word timings
    need = [ln for ln in lines if not os.path.exists(ln["words"])]
    if need:
        from transformers import pipeline
        import librosa
        asr = pipeline("automatic-speech-recognition", model=job.get("aligner", "openai/whisper-small.en"), device=device)
        for ln in need:
            audio, sr = sf.read(ln["wav"], dtype="float32")
            if audio.ndim > 1:
                audio = audio.mean(axis=1)
            dur = len(audio) / sr
            a16 = librosa.resample(audio, orig_sr=sr, target_sr=16000) if sr != 16000 else audio
            out = asr({"raw": a16, "sampling_rate": 16000}, return_timestamps="word")
            heard = [{"text": c["text"].strip(), "start": c["timestamp"][0] or 0.0,
                      "end": c["timestamp"][1] or c["timestamp"][0] or 0.0} for c in out.get("chunks", [])]
            words = match_words(ln["text"].split(), heard, dur)
            json.dump({"words": words, "heard": out.get("text", "").strip(), "duration": dur}, open(ln["words"], "w"))
    print(json.dumps({"ok": True, "lines": len(lines), "voiced": len(todo), "seconds": round(time.time() - t0, 1)}))


if __name__ == "__main__":
    main()
