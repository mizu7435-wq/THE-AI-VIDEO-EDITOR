"""Voice the narration: python voice.py job.json  -> {"lines":[{"text","wav"}], "ref", "models"}

The narrator (voice/narrator.wav) was designed once with Qwen3-TTS VoiceDesign and is cloned with the
Base model, so he sounds the same in every story. If the reference is missing it is designed again.
"""
import json
import os
import sys

import numpy as np
import soundfile as sf
import torch
from qwen_tts import Qwen3TTSModel

REF_TEXT = "Come closer. Something happened out there, in the dark. And to this day... nobody can explain it."
VOICE = ("Male storyteller in his forties. Low, warm, gravelly voice, very close to the microphone, hushed but urgent, "
         "like telling a ghost story by the fire. Vivid, expressive, brisk pace, dramatic pauses.")


def main():
    job = json.load(open(sys.argv[1]))
    todo = [x for x in job["lines"] if not os.path.exists(x["wav"])]
    if not todo:
        return
    load = lambda k: Qwen3TTSModel.from_pretrained(f"{job['models']}/{k}", device_map="cpu", dtype=torch.float32)
    if not os.path.exists(job["ref"]):
        w, sr = load("vd").generate_voice_design(text=[REF_TEXT], language=["English"], instruct=[VOICE])
        sf.write(job["ref"], np.asarray(w[0], dtype=np.float32), sr)
    m = load("base")
    prompt = m.create_voice_clone_prompt(ref_audio=job["ref"], ref_text=REF_TEXT)
    for i in range(0, len(todo), 5):
        b = todo[i:i + 5]
        w, sr = m.generate_voice_clone(text=[x["text"] for x in b], language=["English"] * len(b), voice_clone_prompt=prompt * len(b))
        for x, a in zip(b, w):
            sf.write(x["wav"], np.asarray(a, dtype=np.float32), sr)
            print(f"[voice] {len(a) / sr:5.2f}s {x['text'][:60]}", file=sys.stderr, flush=True)


if __name__ == "__main__":
    main()
