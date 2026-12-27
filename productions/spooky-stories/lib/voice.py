"""Voice the narration: python voice.py job.json  -> {"lines":[{"text","wav","act"}], "ref", "models"}

`ref` is a voice folder (voice/deep): one reference clip per way of speaking (close, soft, panic, cold) plus
refs.json with the words of each clip. Every line is cloned with the Qwen3-TTS Base model from the clip its
`act` names, so the delivery changes with the story. The speaker embedding always comes from the first clip,
so it stays the same man. `ref` can also be a single WAV (voice/narrator.wav, the first two stories).
"""
import json
import os
import sys

import numpy as np
import soundfile as sf
import torch
from qwen_tts import Qwen3TTSModel

NARRATOR = "Come closer. Something happened out there, in the dark. And to this day... nobody can explain it."


def main():
    job = json.load(open(sys.argv[1]))
    todo = [x for x in job["lines"] if not os.path.exists(x["wav"])]
    if not todo:
        return
    m = Qwen3TTSModel.from_pretrained(f"{job['models']}/base", device_map="cpu", dtype=torch.float32)
    ref = job["ref"]
    if os.path.isdir(ref):
        texts = json.load(open(f"{ref}/refs.json"))
        acts = {k: m.create_voice_clone_prompt(ref_audio=f"{ref}/{k}.wav", ref_text=v)[0] for k, v in texts.items()}
        first = next(iter(acts.values()))
        for p in acts.values():
            p.ref_spk_embedding = first.ref_spk_embedding
    else:
        first = m.create_voice_clone_prompt(ref_audio=ref, ref_text=NARRATOR)[0]
        acts = {}
    for i in range(0, len(todo), 3):
        b = todo[i:i + 3]  # five at once can pass 16 GB
        torch.manual_seed(b[0].get("seed", 7))
        w, sr = m.generate_voice_clone(text=[x["text"] for x in b], language=["English"] * len(b),
                                       voice_clone_prompt=[acts.get(x.get("act"), first) for x in b],
                                       max_new_tokens=260)  # 21 s: a line that never ends would eat all memory
        for x, a in zip(b, w):
            sf.write(x["wav"], np.asarray(a, dtype=np.float32), sr)
            print(f"[voice] {len(a) / sr:5.2f}s {x['text'][:60]}", file=sys.stderr, flush=True)


if __name__ == "__main__":
    main()
