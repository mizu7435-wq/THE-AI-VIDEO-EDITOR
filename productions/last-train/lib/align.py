"""Tighten each voiced line (pauses, per-character tempo) and time every word precisely.

argv[1]: JSON list of {"wav", "proc", "words", "text", "tempo"}. Writes proc (WAV) and words (JSON).
Word times come from CTC forced alignment (wav2vec2 + torchaudio.functional.forced_align) against
the script text, so captions, camera moves and labels land on the spoken word (to ~20 ms).
"""
import json, os, re, subprocess, sys
import numpy as np
import soundfile as sf
import torch
import torchaudio.functional as F

MODEL = "facebook/wav2vec2-base-960h"


def norm_word(w):
    w = w.upper().replace("-", " ").replace("’", "'")
    return [p for p in re.sub(r"[^A-Z' ]", "", w).split() if p.strip("'")]


def main():
    items = json.load(open(sys.argv[1]))
    todo = [x for x in items if not os.path.exists(x["words"]) or not os.path.exists(x["proc"])]
    if not todo:
        return
    for x in todo:
        af = ("silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.04,"
              "areverse,silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.08,areverse,"
              "silenceremove=stop_periods=-1:stop_duration=0.45:stop_threshold=-40dB:stop_silence=0.3,"
              f"atempo={x['tempo']:.3f},aresample=24000")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", x["wav"], "-af", af, x["proc"]], check=True)
    from transformers import Wav2Vec2ForCTC, Wav2Vec2Processor
    import librosa
    proc = Wav2Vec2Processor.from_pretrained(MODEL)
    model = Wav2Vec2ForCTC.from_pretrained(MODEL).eval()
    vocab = proc.tokenizer.get_vocab()
    for x in todo:
        audio, sr = sf.read(x["proc"], dtype="float32")
        if audio.ndim > 1:
            audio = audio.mean(axis=1)
        dur = len(audio) / sr
        a16 = librosa.resample(audio, orig_sr=sr, target_sr=16000)
        script = x["text"].split()
        parts = [norm_word(w) for w in script]
        tokens, owner = [], []
        for wi, ps in enumerate(parts):
            for p in ps:
                for ch in p:
                    if ch in vocab:
                        tokens.append(vocab[ch]); owner.append(wi)
                tokens.append(vocab["|"]); owner.append(-1)
        with torch.inference_mode():
            iv = proc(a16, sampling_rate=16000, return_tensors="pt").input_values
            logp = torch.log_softmax(model(iv).logits, dim=-1)
        stride = len(a16) / 16000 / logp.shape[1]
        words = [None] * len(script)
        try:
            ali, scores = F.forced_align(logp, torch.tensor([tokens], dtype=torch.int32), blank=vocab["<pad>"])
            spans = F.merge_tokens(ali[0], scores[0].exp())
            for sp, wi in zip(spans, owner):
                if wi < 0:
                    continue
                s, e = sp.start * stride, sp.end * stride
                if words[wi] is None:
                    words[wi] = [s, e]
                else:
                    words[wi][1] = e
        except Exception as ex:  # too short / mismatch: spread evenly
            print("[align] fallback", x["text"][:40], ex, file=sys.stderr)
        # words without letters (e.g. "...") or failed spans: interpolate
        for i, w in enumerate(words):
            if w is None:
                prev = next((words[j][1] for j in range(i - 1, -1, -1) if words[j]), 0.0)
                nxt = next((words[j][0] for j in range(i + 1, len(words)) if words[j]), dur)
                words[i] = [prev, max(prev + 0.05, min(nxt, prev + 0.3))]
        out = [{"text": w, "start": round(t[0], 3), "end": round(t[1], 3)} for w, t in zip(script, words)]
        json.dump({"words": out, "duration": dur, "aligner": "wav2vec2-ctc"}, open(x["words"], "w"))
        print(f"[align] {dur:5.2f}s first word {out[0]['start']:.2f}s  {x['text'][:50]}", file=sys.stderr, flush=True)


if __name__ == "__main__":
    main()
