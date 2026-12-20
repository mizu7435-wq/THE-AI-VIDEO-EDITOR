"""Tighten each voiced line (shorter pauses, per-character tempo) and time its words.

argv[1]: JSON list of {"wav", "proc", "words", "text", "tempo"}. Writes proc (WAV) and words (JSON).
"""
import json, os, subprocess, sys
import soundfile as sf

sys.path.insert(0, os.path.dirname(__file__))
from voices import match_words  # noqa: E402


def main():
    items = json.load(open(sys.argv[1]))
    todo = [x for x in items if not os.path.exists(x["words"]) or not os.path.exists(x["proc"])]
    if not todo:
        return
    for x in todo:
        af = ("silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,"
              "silenceremove=stop_periods=-1:stop_duration=0.32:stop_threshold=-40dB:stop_silence=0.18,"
              f"atempo={x['tempo']:.3f},aresample=24000")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", x["wav"], "-af", af, x["proc"]], check=True)
    from transformers import pipeline
    import librosa
    asr = pipeline("automatic-speech-recognition", model="openai/whisper-small.en", device="cpu")
    for x in todo:
        audio, sr = sf.read(x["proc"], dtype="float32")
        if audio.ndim > 1:
            audio = audio.mean(axis=1)
        dur = len(audio) / sr
        a16 = librosa.resample(audio, orig_sr=sr, target_sr=16000)
        out = asr({"raw": a16, "sampling_rate": 16000}, return_timestamps="word")
        heard = [{"text": c["text"].strip(), "start": c["timestamp"][0] or 0.0,
                  "end": c["timestamp"][1] or c["timestamp"][0] or 0.0} for c in out.get("chunks", [])]
        json.dump({"words": match_words(x["text"].split(), heard, dur), "heard": out.get("text", "").strip(), "duration": dur}, open(x["words"], "w"))
        print(f"[align] {dur:5.2f}s {x['text'][:50]}", file=sys.stderr, flush=True)


if __name__ == "__main__":
    main()
