"""Whisper layer for the creepy score: a few breathy whispered phrases (child and adult) made with
Qwen3-TTS VoiceDesign. make.mjs/audio.mjs reverse, pitch and smear them under the 'creep' sections.
Usage: python lib/whispers.py <vd model dir> <out dir>"""
import os, sys, numpy as np, soundfile as sf, torch
from qwen_tts import Qwen3TTSModel

MODEL, OUT = sys.argv[1], sys.argv[2]
LINES = [
    ("child", "Mister... mister..."),
    ("child", "You can see me..."),
    ("child", "Take me to the center..."),
    ("child", "Don't leave me here..."),
    ("adult", "Stay on the train..."),
    ("adult", "Next station..."),
]
VOICE = {
    "child": "A little girl, about seven, whispering very softly and breathily right next to your ear, slow, eerie, no voice, only breath.",
    "adult": "A hoarse, breathy adult whisper, almost no voice, slow and eerie, like a ghost behind you.",
}
todo = [(i, k, t) for i, (k, t) in enumerate(LINES) if not os.path.exists(f"{OUT}/w{i}.wav")]
if todo:
    m = Qwen3TTSModel.from_pretrained(MODEL, device_map="cpu", dtype=torch.float32)
    w, sr = m.generate_voice_design(text=[t for _, _, t in todo], language=["English"] * len(todo), instruct=[VOICE[k] for _, k, _ in todo])
    for (i, k, t), a in zip(todo, w):
        sf.write(f"{OUT}/w{i}.wav", np.asarray(a, dtype=np.float32), sr)
        print("whisper", i, t, f"{len(a) / sr:.2f}s")
