"""Score + sound effects + voice mix, all synthesised: python audio.py timeline.json out.wav

One 100 bpm grid; every line's `mood` switches layers on and off, so the music follows the story.
"""
import json
import subprocess
import sys
import zlib

import numpy as np
import soundfile as sf
from scipy.signal import butter, fftconvolve, sosfilt

SR = 44100
TAU = 2 * np.pi
tt = lambda d: np.arange(int(d * SR)) / SR
hz = lambda m: 440 * 2 ** ((m - 69) / 12)


def rnd(*key):
    return np.random.default_rng(zlib.crc32(repr(key).encode()))


def filt(x, lo=None, hi=None, order=2):
    if lo and hi:
        s = butter(order, [lo, hi], "band", fs=SR, output="sos")
    else:
        s = butter(order, lo or hi, "high" if lo else "low", fs=SR, output="sos")
    return sosfilt(s, x)


def noise(d, k=0):
    return rnd("noise", k).standard_normal(int(d * SR)) * 0.35


def norm(x, g=1.0):
    return x / (np.abs(x).max() + 1e-9) * g


def saw(f, d, det=(-0.005, 0, 0.006)):
    t = tt(d)
    return sum(((t * f * (1 + e) + i * 0.37) % 1) * 2 - 1 for i, e in enumerate(det)) / len(det)


def fade(x, a, r):
    n = len(x)
    e = np.ones(n)
    a, r = min(int(a * SR), n), min(int(r * SR), n)
    e[:a] *= np.linspace(0, 1, a) ** 2
    e[n - r:] *= np.linspace(1, 0, r) ** 2
    return x * e


def kick(d=0.35, f0=130, f1=42, g=1.0):
    t = tt(d)
    return np.sin(TAU * np.cumsum(f1 + (f0 - f1) * np.exp(-t * 28)) / SR) * np.exp(-t * 3 / d) * g


def cello(m, d, g=0.5, cut=900):
    t = tt(d)
    return fade(filt(saw(hz(m), d) * (1 + 0.2 * np.sin(TAU * 5.3 * t)), hi=cut), 0.02, d * 0.5) * g


def bell(m, d=3.0, g=0.4):
    t = tt(d)
    f = hz(m)
    return sum(a * np.sin(TAU * f * r * t) * np.exp(-t * k) for r, a, k in [(1, 1, 1.6), (2.76, 0.45, 3), (5.4, 0.2, 6), (0.5, 0.3, 1.2)]) * g


def swell(d, lo, hi, shape, k=0):
    t = tt(d)
    return filt(noise(d, k), lo, hi) * shape(t / d)


def join(d, *parts):
    out = np.zeros(int(d * SR))
    for at, x in parts:
        i = int(at * SR)
        n = min(len(x), len(out) - i)
        if n > 0:
            out[i:i + n] += x[:n]
    return out


def horn():
    d = 2.4
    x = filt(saw(hz(33), d, (-0.004, 0, 0.004, 0.5)) + 0.5 * saw(hz(40), d), hi=480)
    return norm(fade(x, 0.18, 0.7), 0.75)


def sob():
    # a thin voice far away: falling notes broken by short breaths
    d, out = 6.5, []
    for at, f, n in ((0.2, 520, 3), (2.4, 560, 4), (4.9, 500, 3)):
        for k in range(n):
            t = tt(0.34)
            p = np.cumsum(f * (1 - 0.07 * k) * (1 - 0.22 * t / 0.34) * (1 + 0.02 * np.sin(TAU * 7 * t))) / SR
            v = filt((p % 1) * 2 - 1, 500, 1300) + 0.25 * filt(noise(0.34, k), 1200, 3500)
            out.append((at + k * 0.4, fade(v, 0.05, 0.2) * (1 - 0.15 * k)))
    return norm(join(d, *out), 0.3)


FX = {
    "boom": lambda: norm(join(2.6, (0, kick(2.4, 80, 26, 1.2)), (0, filt(noise(1.2, 1), hi=240) * np.exp(-tt(1.2) * 4))), 0.95),
    "hit": lambda: norm(join(0.9, (0, kick(0.6, 170, 45)), (0, filt(noise(0.2, 2), 500, 4000) * np.exp(-tt(0.2) * 25))), 0.75),
    "wave": lambda: norm(swell(3.4, 150, 4200, lambda u: np.sin(np.pi * u ** 0.55) ** 2, 3), 0.6),
    "whoosh": lambda: norm(swell(0.7, 350, 5000, lambda u: np.sin(np.pi * u) ** 2, 4), 0.4),
    "gull": lambda: join(2.2, *[(a, fade(np.sin(TAU * np.cumsum(1500 + 700 * np.sin(np.pi * np.minimum(1, tt(0.34) / 0.34)) ** 2) / SR) * 0.13, 0.04, 0.16)) for a in (0.1, 0.55, 0.95)]),
    "foghorn": horn,
    "heart": lambda: join(3.6, *[(k * 0.95 + o, kick(0.3, 70, 36, g)) for k in range(3) for o, g in ((0, 0.95), (0.26, 0.65))]),
    "clockrun": lambda: join(2.4, *[(k * 0.085, filt(noise(0.03, k % 2), 2000, 7000) * np.exp(-tt(0.03) * 120) * 1.3) for k in range(26)]),
    "clockstop": lambda: join(2.6, *[(a, norm(filt(noise(0.05, 7 + i % 2), 1200, 6000) * np.exp(-tt(0.05) * 90), 0.7)) for i, a in enumerate((0.0, 0.2, 0.42, 0.68, 0.98))], (0.98, kick(0.5, 90, 40, 0.6))),
    "gears": lambda: join(2.6, *[(k * 0.17, filt(noise(0.05, k % 3), 900, 3200) * np.exp(-tt(0.05) * 80) * 0.6) for k in range(14)], (0, fade(np.sin(TAU * 220 * tt(2.6)) * 0.07, 0.6, 0.8))),
    "rocket": lambda: norm(join(2.8, (0, swell(0.6, 700, 8000, lambda u: u ** 1.5, 8) * 1.2), (0.55, kick(1.2, 160, 34, 1.2)), (0.55, filt(noise(1.9, 9), 300, 7000) * np.exp(-tt(1.9) * 3) * (0.35 + (rnd("crackle").random(int(1.9 * SR)) > 0.9985) * 5))), 0.8),
    "steps": lambda: join(2.8, *[(k * 0.3, filt(noise(0.12, k), 150, 1900) * np.exp(-tt(0.12) * 35) * 1.2) for k in range(9)]),
    "creak": lambda: norm(join(1.6, (0, filt(((np.cumsum(38 + 26 * np.sin(TAU * 0.9 * tt(1.3))) / SR) % 1 < 0.08).astype(float) - 0.08, 350, 2600) * np.sin(np.pi * tt(1.3) / 1.3)), (1.25, kick(0.3, 120, 50, 0.7))), 0.45),
    "bell": lambda: bell(50, 3.5, 0.32),
    "whisper": lambda: norm(join(2.6, *[(k * 0.23 + 0.05 * (k % 2), swell(0.2, 1800 + 500 * (k % 3), 6500, lambda u: np.sin(np.pi * u) ** 1.5, 20 + k)) for k in range(10)]), 0.3),
    "thunder": lambda: norm(filt(noise(3.2, 12), hi=260) * np.exp(-tt(3.2) * 1.3) * (0.6 + 0.4 * np.sin(TAU * 3.1 * tt(3.2)) ** 2) + join(3.2, (0, filt(noise(0.25, 13), 800, 6000) * np.exp(-tt(0.25) * 16) * 0.4)), 0.85),
    "metal": lambda: norm(sum(np.sin(TAU * f * (1 + 0.03 * np.sin(TAU * 0.8 * tt(2.2))) * tt(2.2)) * np.exp(-tt(2.2) * k) for f, k in [(311, 1.8), (497, 2.2), (742, 3), (1190, 4)]), 0.42),
    "riser": lambda: norm(swell(2.6, 200, 5000, lambda u: u ** 2.2, 14) + np.sin(TAU * np.cumsum(60 + 160 * (tt(2.6) / 2.6) ** 2) / SR) * (tt(2.6) / 2.6) ** 2 * 0.3, 0.6),
    "paper": lambda: norm(swell(0.55, 1800, 8000, lambda u: np.sin(np.pi * u) * (0.6 + 0.4 * np.sin(u * 40)), 15), 0.3),
    "crickets": lambda: join(7.5, *[(0.5 + k * 0.72 + 0.1 * (k % 3), join(0.4, *[(j * 0.055, fade(np.sin(TAU * (4100 + 90 * (k % 2)) * tt(0.035)), 0.008, 0.02) * 0.09) for j in range(6)])) for k in range(9)]),
    "softsteps": lambda: join(6.5, *[(0.3 + k * 0.62, filt(noise(0.14, k), 120, 900) * np.exp(-tt(0.14) * 28) * 0.8) for k in range(10)]),
    "sob": sob,
    "scare": lambda: norm(join(4.2, (0, kick(2.6, 75, 24, 1.3)), (0, filt(noise(0.5, 31), 300, 5000) * np.exp(-tt(0.5) * 9) * 0.8),
                               (0, sum(saw(hz(m) * (1 + 0.012 * np.sin(TAU * (5 + i) * tt(4))), 4) for i, m in enumerate((74, 75, 80, 81, 87, 88))) / 6 * np.minimum(1, tt(4) * 40) * np.exp(-tt(4) * 1.1))), 1.0),
    "blowout": lambda: norm(swell(0.9, 200, 2500, lambda u: np.minimum(1, u * 9) * (1 - u) ** 2, 33), 0.5),
    "ignite": lambda: norm(join(3.0, (0.3, swell(1.2, 200, 3500, lambda u: np.minimum(1, u * 6) * (1 - u) ** 1.5, 16)), (0.35, bell(62, 2.6, 0.5)), (0.35, bell(69, 2.6, 0.4)), (0.35, kick(0.9, 90, 38, 0.7))), 0.75),
}

import creatures  # noqa: E402  (needs the helpers above)

FX.update(creatures.build(sys.modules[__name__]))

#         drone ostinato heart shimmer bells sea  chord brightness
MOOD = {
    "hook":   (0.7, 0.9, 0.9, 0.5, 0.0, 0.50, 900),
    "calm":   (0.6, 0.35, 0.0, 0.5, 0.4, 0.40, 700),
    "pulse":  (0.5, 0.9, 0.5, 0.2, 0.0, 0.15, 1100),
    "dread":  (0.9, 0.35, 0.7, 0.3, 0.2, 0.30, 500),
    "storm":  (0.7, 1.0, 0.9, 0.4, 0.0, 0.75, 1200),
    "creep":  (0.9, 0.0, 0.35, 0.4, 0.8, 0.12, 420),
    "chase":  (0.7, 1.1, 1.0, 0.5, 0.0, 0.60, 1300),
    "climax": (0.9, 1.3, 1.2, 0.9, 0.0, 0.85, 1700),
    "still":  (0.35, 0.0, 0.0, 0.15, 0.5, 0.06, 420),
    "uneasy": (0.8, 0.0, 0.0, 0.35, 0.2, 0.06, 400),
    "near":   (1.2, 0.0, 0.0, 0.7, 0.0, 0.03, 360),
    "reveal": (1.2, 0.0, 0.0, 1.4, 0.0, 0.0, 900),
    "silence": (0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 400),
    "end":    (0.8, 0.0, 0.0, 0.8, 1.0, 0.45, 600),
}
CHORDS = [(38, 45, 53), (34, 41, 50), (43, 50, 58), (33, 45, 52)]  # Dm Bb Gm A5
RIFF = [0, 12, 7, 12, 0, 13, 7, 12]
TUNE = [74, 77, 76, 69, 74, 81, 80, 77]


def score(tl, n):
    dur = n / SR
    beat = 0.6
    bar = beat * 4
    L = {k: np.zeros(n) for k in ("drone", "ost", "heart", "shim", "bells")}

    def add(k, at, x):
        i = int(at * SR)
        m = min(len(x), n - i)
        if m > 0:
            L[k][i:i + m] += x[:m]

    at_mood = lambda t: next((m["mood"] for m in tl["moods"] if m["start"] <= t < m["end"]), tl["moods"][-1]["mood"])
    for b in range(int(dur / bar) + 1):
        c, t0 = CHORDS[b // 2 % 4], b * bar
        cut = MOOD[at_mood(t0)][6]
        add("drone", t0, fade(filt(sum(saw(hz(m), bar + 0.8) for m in c), hi=cut * 0.7), 0.7, 0.8) * 0.16)
        add("shim", t0, fade(sum(np.sin(TAU * hz(m + 36) * tt(bar + 0.6) + 2 * np.sin(TAU * 0.21 * tt(bar + 0.6))) for m in c), 1.0, 1.0) * 0.025)
        for k in range(8):
            add("ost", t0 + k * beat / 2, cello(c[0] + RIFF[k], beat * 0.5, 0.34 if k % 4 else 0.5, cut))
        for o, g in ((0, 0.8), (beat * 0.5, 0.5), (beat * 2, 0.7), (beat * 2.5, 0.45)):
            add("heart", t0 + o, kick(0.32, 85, 38, g))
        for k in (0, 2):
            add("bells", t0 + k * beat, bell(tl.get("style", {}).get("tune", TUNE)[(b * 2 + k // 2) % 8], 2.6, 0.11))
    out = np.zeros(n)
    k = np.ones(int(0.25 * SR)) / int(0.25 * SR)
    idx = [(int(m["start"] * SR), int(m["end"] * SR), MOOD[m["mood"]]) for m in tl["moods"]]
    for j, name in enumerate(L):
        g = np.zeros(n)
        for a, b, v in idx:
            g[a:b] = v[j]
        out += L[name] * fftconvolve(g, k, "same")
    g = np.zeros(n)
    for a, b, v in idx:
        g[a:b] = v[5]
    t = np.arange(n) / SR
    sea = filt(noise(dur + 1, 40)[:n], 120, 1100) * (0.55 + 0.45 * np.sin(TAU * t / 5.1) * np.sin(TAU * t / 7.7 + 1))
    return out + sea * fftconvolve(g, k, "same") * 0.55


def reverb(x, wet, d=2.4):
    chans = []
    for s in (50, 51):
        ir = filt(noise(d, s), 180, 5200) * np.exp(-tt(d) * 3 / (d * 0.55))
        chans.append(x + fftconvolve(x, ir / np.sqrt((ir ** 2).sum()))[:len(x)] * wet)
    return np.stack(chans, 1)


def main():
    tl = json.load(open(sys.argv[1]))
    n = int(tl["duration"] * SR)
    voice, fx = np.zeros(n), np.zeros(n)
    for w in tl["wavs"]:
        path = w["wav"]
        if w.get("fx") == "low":   # same length, deeper and closer: something else is speaking
            path = path[:-4] + "-low.wav"
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", w["wav"], "-af", "asetrate=24000*0.84,aresample=24000,atempo=1.190476", path], check=True)
        if w.get("fx") == "thing":   # an animal that learned to talk: deeper, rough, a second throat just behind it
            path = path[:-4] + "-thing.wav"
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", w["wav"], "-filter_complex", "asplit[a][b];[a]asetrate=24000*0.78,aresample=24000,atempo=1.2821,tremolo=f=27:d=0.4[c];[b]asetrate=24000*1.16,aresample=24000,atempo=0.8621,adelay=28,highpass=f=900,volume=0.4[d];[c][d]amix=inputs=2:normalize=0", path], check=True)
        a, sr = sf.read(path)
        a = np.interp(np.arange(0, len(a) / sr, 1 / SR), np.arange(len(a)) / sr, a)
        a *= 0.11 / (np.sqrt(np.mean(a[np.abs(a) > 0.01] ** 2)) + 1e-6)   # every line equally loud
        i = int(w["start"] * SR)
        m = min(len(a), n - i)
        voice[i:i + m] += a[:m]
    cache = {}
    soft = tl.get("style", {}).get("whoosh", 0.35)
    cues = tl["sfx"] + [{"name": "whoosh", "t": s["start"] - 0.25, "g": soft} for s in tl["shots"][1:] if soft]
    for c in cues:
        x = cache.setdefault(c["name"], None)
        if x is None:
            x = cache[c["name"]] = FX[c["name"]]()
        i = max(0, int(c["t"] * SR))
        m = min(len(x), n - i)
        fx[i:i + m] += x[:m] * c.get("g", 2.4 if c["name"] == "scare" else 1) * 0.5
    voice = filt(voice, lo=75)
    env = fftconvolve(np.abs(voice), np.ones(int(0.18 * SR)) / int(0.18 * SR), "same")
    duck = 1 - 0.5 * np.clip(env / 0.05, 0, 1)
    mus = norm(score(tl, n), 1.0)
    song = np.zeros(n)
    if tl["style"].get("song"):
        song = creatures.song(sys.modules[__name__], tl, n, tl["style"].get("tune", TUNE)) * tl["style"]["song"]
    mix = reverb(voice, 0.10, 1.2) + reverb(mus, 0.35) * duck[:, None] * 0.34 + reverb(song, 0.9, 4.0) * (0.35 + 0.65 * duck)[:, None] * 0.17 + reverb(fx, 0.35) * (0.55 + 0.45 * duck)[:, None] * 0.62
    e = np.ones(n)
    r = int(1.0 * SR)
    e[-r:] = np.linspace(1, 0, r)
    mix = np.tanh(mix * e[:, None] * 1.9) * 0.89
    sf.write(sys.argv[2], mix.astype(np.float32), SR)
    rms = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
    print(f"[audio] {n / SR:.1f}s rms {rms(mix):.1f} dB, voice {rms(voice):.1f}, music under voice {rms(mus * duck * 0.34):.1f}, song {rms(song * duck * .17):.1f}, fx {rms(fx * .62):.1f}")


if __name__ == "__main__":
    main()
