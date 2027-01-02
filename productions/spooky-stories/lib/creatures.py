"""Nature, animal and horror sound effects, and the hummed song, all synthesised. audio.py merges FX into its table."""
import numpy as np


def build(A):
    """A is the audio module; returns {name: function -> mono samples}."""
    SR, TAU, tt, filt, noise, norm, join, fade, kick, swell, rnd = (A.SR, A.TAU, A.tt, A.filt, A.noise, A.norm, A.join, A.fade, A.kick, A.swell, A.rnd)
    smooth = lambda u, pts: np.interp(u, [p[0] for p in pts], [p[1] for p in pts])

    def throat(d, f0, formants, breath=0.15, k=0, top=9000):
        """A voiced sound: harmonics of the pitch curve f0 (Hz per sample) shaped by formants [(hz, width, gain)]."""
        ph, out = np.cumsum(f0) / SR, np.zeros(len(f0))
        for h in range(1, 40):
            f = f0 * h
            if f.min() > top:
                break
            out += np.sin(TAU * h * ph) * sum(g * np.exp(-((f - c) / w) ** 2) for c, w, g in formants) / h ** 0.35 * (f < top)
        return out + breath * filt(noise(d, k), 500, 5000)[:len(f0)]

    def owl():
        def hoot(d, f):
            t = tt(d); p = f * smooth(t / d, [(0, .93), (.25, 1), (1, .95)]) * (1 + 0.008 * np.sin(TAU * 7 * t))
            return fade(np.sin(TAU * np.cumsum(p) / SR) + 0.18 * np.sin(2 * TAU * np.cumsum(p) / SR) + 0.1 * filt(noise(d, 3), 250, 700), 0.07, 0.16)
        return norm(join(4.6, (0.5, hoot(0.35, 345)), (1.25, hoot(0.18, 350)), (1.55, hoot(0.2, 352)), (2.1, hoot(1.0, 335))), 0.42)

    def wolf():
        t = tt(5.0); u = t / 5
        f = smooth(u, [(0, 260), (.12, 420), (.3, 560), (.6, 545), (.85, 440), (1, 300)]) * (1 + 0.012 * np.sin(TAU * 5 * t))
        x = throat(5.0, f, [(520, 260, 1), (1150, 300, 0.35)], 0.04)
        return norm(filt(fade(x, 0.5, 1.4), hi=1700), 0.34)

    def crow():
        def caw(k):
            t = tt(0.34); f = 520 * smooth(t / 0.34, [(0, .9), (.2, 1.05), (1, .78)]) * (1 + 0.16 * np.sign(np.sin(TAU * 74 * t)))
            return fade(throat(0.34, f, [(1250, 500, 1), (2500, 600, .7)], 0.7, k), 0.02, 0.12)
        return norm(join(2.6, (0.4, caw(1)), (0.95, caw(2)), (1.5, caw(3))), 0.3)

    def neigh(d=1.9, hi=1180, k=5):
        t = tt(d); u = t / d
        f = hi * smooth(u, [(0, .62), (.12, 1), (.4, .86), (.75, .56), (1, .34)]) * (1 + 0.10 * np.sin(TAU * smooth(u, [(0, 9), (1, 13)]) * t))
        x = throat(d, f, [(1100, 500, 1), (2300, 700, .8), (3600, 900, .4)], 0.45, k) * (0.65 + 0.35 * np.sin(TAU * 12 * t))
        return norm(fade(np.tanh(norm(x, 2.2)), 0.05, 0.6), 0.7)

    def snort():
        t = tt(0.9)
        return norm(filt(noise(0.9, 21), 220, 2600) * smooth(t / 0.9, [(0, 0), (.06, 1), (.4, .5), (1, 0)]) * (0.55 + 0.45 * np.sign(np.sin(TAU * 27 * t))), 0.42)

    def breath():   # something large, breathing in and out, close by
        def b(d, lo, hi, k, g): return swell(d, lo, hi, lambda u: np.sin(np.pi * u ** .7) ** 1.5, k) * g
        return norm(join(6.2, (0.2, b(1.4, 500, 2600, 22, .55)), (1.8, b(1.7, 140, 1100, 23, 1.4)), (4.0, b(1.1, 500, 2600, 24, .45))), 0.34)

    def hoof(g=1.0, k=0):
        return join(0.3, (0, kick(0.16, 210, 70, g)), (0, filt(noise(0.05, 60 + k), 700, 3800) * np.exp(-tt(0.05) * 70) * g), (0.03, filt(noise(0.2, 70 + k), 150, 900) * np.exp(-tt(0.2) * 22) * g * .7))

    def gallop(d=9.0):
        out, at, n = [], 0.1, 0
        while at < d - 0.5:
            for o, g in ((0, .7), (.10, .8), (.21, 1)):
                out.append((at + o, hoof(g, n % 4)))
            at += 0.47 - 0.004 * n; n += 1
        return norm(join(d, *out) * fade(np.ones(int(d * SR)), 0.4, 2.0), 0.75)

    def cracks(d, times, seed):   # bones or wood: short dry snaps
        return join(d, *[(a, filt(noise(0.07, seed + i), 500 + 220 * (i % 3), 5200) * np.exp(-tt(0.07) * (60 + 18 * (i % 4))) * (0.5 + 0.5 * (i * 7 % 5) / 4)) for i, a in enumerate(times)])

    def bones():
        ts = np.sort(rnd("bones").random(20)) * 2.6 + 0.3
        groan = fade(filt(((np.cumsum(24 + 18 * tt(3.0) / 3) / SR) % 1 < 0.1).astype(float) - .1, 200, 1500), .5, .6)
        return norm(cracks(3.4, ts, 80) + join(3.4, (0.2, groan * .35)), 0.5)

    def cry(f, d, k):
        t = tt(d); u = t / d
        p = f * smooth(u, [(0, .75), (.15, 1.05), (.6, 1), (1, .7)]) * (1 + 0.025 * np.sin(TAU * 6.5 * t + k))
        return fade(throat(d, p, [(950, 350, 1), (1500, 350, .7), (3000, 600, .35)], 0.25, k), 0.05, 0.4)

    def cries(d=6.0, away=False):   # far off, blurred, never close
        r = rnd("cries", away)
        x = join(d, *[(a, cry(430 + 260 * r.random(), 0.7 + 0.8 * r.random(), k) * (0.5 + 0.5 * r.random())) for k, a in enumerate(np.linspace(0.1, d - 1.6, 13 if not away else 9))])
        x = filt(x, 300, 1900)
        if away:
            m = len(x); dull = filt(x, hi=420) * 1.5; q = np.linspace(0, 1, m) ** .7
            x = (x * (1 - q) + dull * q) * np.linspace(1, 0, m)
        return norm(x, 0.42)

    def bubbles():
        r = rnd("bub"); out = []
        for k in range(46):
            d = 0.05 + 0.07 * r.random(); t = tt(d); f = 180 + 520 * r.random()
            out.append((4.6 * r.random() ** 1.3, fade(np.sin(TAU * np.cumsum(f * (1 + 1.3 * t / d)) / SR), .008, d * .6) * (.3 + .7 * r.random())))
        return norm(join(5.4, *out) + filt(noise(5.4, 25), hi=170) * .5 * np.sin(np.pi * tt(5.4) / 5.4), 0.4)

    def moan():   # from under the water
        t = tt(5.5); u = t / 5.5
        f = smooth(u, [(0, 62), (.3, 88), (.7, 74), (1, 48)]) * (1 + .02 * np.sin(TAU * 3.3 * t))
        return norm(fade(throat(5.5, f, [(260, 130, 1), (620, 160, .5)], .02), 1.2, 1.8), 0.6)

    def toll():   # a church bell pulled in panic
        t = tt(4.5)
        one = sum(a * np.sin(TAU * 196 * q * t) * np.exp(-t * k) for q, a, k in ((.5, .5, .7), (1, 1, 1), (1.19, .7, 1.3), (1.5, .4, 1.7), (2, .6, 1.8), (2.74, .35, 2.6), (4.1, .2, 4)))
        return norm(join(7.5, *[(k * 1.05, one * (.8 + .2 * (k % 2))) for k in range(5)]), 0.5)

    def wind(d=9.0):
        t = tt(d)
        x = filt(noise(d, 26), 160, 700) * (.6 + .4 * np.sin(TAU * t / 4.3)) 
        whistle = sum(filt(noise(d, 27 + i), c * .97, c * 1.03) * (0.5 + 0.5 * np.sin(TAU * t / p + i)) ** 2 for i, (c, p) in enumerate(((610, 5.3), (820, 7.1))))
        return norm(fade(norm(x, 1) + norm(whistle, .8), 1.5, 2.5), 0.34)

    def bark():   # three hounds, running away
        out, r = [], rnd("bark")
        for k in range(13):
            d, f0, u0 = 0.2, (330, 250, 410)[k % 3], k / 13
            t = tt(d); f = f0 * smooth(t / d, [(0, .8), (.25, 1.25), (1, .7)])
            out.append((0.1 + k * 0.27 + 0.09 * r.random(), fade(throat(d, f, [(700, 350, 1), (1500, 500, .7), (2600, 700, .3)], .5, k), .012, .1) * (1 - .75 * u0)))
        return norm(join(4.4, *out), 0.55)

    def whine():   # a dog in pain, far off, cut short
        def y(d, f0, k):
            t = tt(d); f = f0 * smooth(t / d, [(0, .8), (.2, 1.15), (1, .6)]) * (1 + .03 * np.sin(TAU * 9 * t))
            return fade(throat(d, f, [(900, 400, 1), (1900, 500, .5)], .1, k), .03, .15)
        return norm(filt(join(2.6, (0.1, y(.38, 900, 1)), (0.6, y(.34, 980, 2)), (1.15, y(.9, 860, 3))), 300, 2400), 0.4)

    def screech(d=1.5):   # a wildcat scream
        t = tt(d); u = t / d
        f = 780 * smooth(u, [(0, .6), (.15, 1.2), (.5, 1), (1, .55)]) * (1 + .12 * np.sin(TAU * 31 * t)) * (1 + .03 * np.sin(TAU * 7 * t))
        return norm(fade(np.tanh(norm(throat(d, f, [(1300, 500, 1), (2700, 800, .9), (4200, 900, .4)], .7, 9), 2.4)), .03, .5), 0.7)

    def growl(d=3.0):   # low, wet, in the chest
        t = tt(d); u = t / d
        f = 58 * smooth(u, [(0, .8), (.4, 1.1), (1, .75)]) * (1 + .1 * np.sin(TAU * 5.1 * t))
        x = throat(d, f, [(210, 130, 1), (520, 200, .8), (1150, 350, .35)], .25, 11) * (.55 + .45 * np.sin(TAU * 23 * t))
        return norm(fade(np.tanh(norm(x, 2)), .5, .9), 0.6)

    def chatter():   # teeth of a bare skull
        return norm(cracks(2.0, [0.1 + k * 0.075 + (0.25 if k > 8 else 0) for k in range(20)], 170) + join(2.0, *[(0.1 + k * 0.15, kick(.05, 420, 260, .25)) for k in range(10)]), 0.5)

    def sniff():   # something smelling the air, close
        return norm(join(3.0, *[(a, swell(d, 900, 4200, lambda u: np.sin(np.pi * u ** 1.6) * (.7 + .3 * np.sin(u * 60)), 180 + k)) for k, (a, d) in enumerate(((.1, .28), (.45, .28), (.8, .6), (1.9, .3), (2.25, .6)))]), 0.42)

    def drums():   # a village drum, far away
        r = rnd("drums"); pat = [(0, 95, 1), (.36, 150, .5), (.54, 150, .6), (.9, 95, .8), (1.08, 180, .45), (1.26, 150, .6)]
        return norm(fade(filt(join(7.0, *[(b * 1.44 + a, kick(.3, f * 1.6, f, g * (.85 + .15 * r.random()))) for b in range(4) for a, f, g in pat]), hi=1200), .1, 2.5), 0.34)

    def hum():
        d, out, at = 5.2, [], 0.0
        for m, n in ((45, .95), (48, .8), (47, .8), (40, 1.0), (45, 1.6)):
            t = tt(n + .25); f = 440 * 2 ** ((m + .18 * np.sin(TAU * 4.3 * t) - .8 * np.exp(-t * 9) - 69) / 12)
            p = TAU * np.cumsum(f) / SR
            out.append((at, fade(sum(np.sin(h * p) * g for h, g in ((1, 1), (2, .75), (3, .3), (4, .12))) * (.9 + .1 * np.sin(TAU * 23 * t)), .16, .3))); at += n
        return norm(filt(join(d + .4, *out) + join(d + .4, *[(a + .31, x * .35) for a, x in out if a < 3.4]), 90, 900), 0.55)

    def tiks(g, top):   # two groups of three
        c = lambda q: join(.16, (0, np.sin(TAU * (1750 + 60 * (q % 3)) * tt(.05)) * np.exp(-tt(.05) * 110)), (0, np.sin(TAU * 640 * tt(.08)) * np.exp(-tt(.08) * 60) * .6), (0, filt(noise(.02, 200 + q), 1500, 8000) * .7))
        return norm(filt(join(2.2, *[(.05 + q * .24 + (.34 if q > 2 else 0), c(q)) for q in range(6)]), hi=top), g)

    drip = lambda f, k: join(0.5, (0, fade(np.sin(TAU * np.cumsum(f * (1 + .9 * (tt(.09) / .09) ** 2)) / SR), .003, .07)), (0.012, filt(noise(.03, k), 2500, 8000) * .25))
    r = rnd("drops")
    fire_t = np.sort(r.random(70)) * 7
    return {
        # one long cold breath, very close, with a dry rattle in it
        "exhale": lambda: norm(swell(3.0, 260, 2600, lambda u: np.minimum(1, u * 5) * (1 - u) ** 1.2, 171) * (0.8 + 0.2 * np.sin(TAU * 19 * tt(3.0))) + swell(3.0, 90, 420, lambda u: np.sin(np.pi * u) ** 1.5, 172) * 0.9, 0.5),
        "owl": owl, "wolf": wolf, "crow": crow, "neigh": neigh, "snort": snort, "breath": breath, "gallop": gallop, "bones": bones, "bubbles": bubbles, "moan": moan, "wind": wind, "bark": bark, "whine": whine, "screech": screech, "growl": growl, "chatter": chatter, "sniff": sniff, "drums": drums,
        "neighfar": lambda: norm(filt(join(3.0, (0.9, neigh(1.9, 900, 6))), 300, 1500), 0.32),
        "hoofstep": lambda: norm(join(2.6, (0.3, hoof(1, 1)), (0.95, hoof(.8, 2)), (1.9, hoof(1, 3))), 0.6),
        "drips": lambda: norm(join(5.5, *[(a, drip(700 + 330 * (i * 5 % 4), i)) for i, a in enumerate((0.3, 1.05, 1.5, 2.6, 3.2, 4.4))]), 0.4),
        "branch": lambda: norm(cracks(1.6, (0.5, 0.53, 0.58, 0.9), 90) + join(1.6, (0.5, kick(.2, 160, 70, .4))), 0.7),
        "squelch": lambda: norm(swell(0.8, 200, 1800, lambda u: np.sin(np.pi * u) * (0.5 + 0.5 * np.sin(u * 60)), 28), 0.5),
        "blade": lambda: norm(join(2.4, (0, swell(.28, 2500, 9000, lambda u: u ** 2, 29) * 1.4), (0.26, kick(.5, 120, 34, 1.2)), (0.26, sum(np.sin(TAU * f * tt(1.8)) * np.exp(-tt(1.8) * 4) for f in (2350, 3710, 5230)) * .12)), 0.95),
        "thud": lambda: norm(join(1.2, (0, kick(.7, 100, 34, 1)), (0.02, filt(noise(.5, 32), 150, 1400) * np.exp(-tt(.5) * 9))), 0.75),
        "splash": lambda: norm(join(4.2, (0.5, swell(3.2, 180, 5200, lambda u: np.minimum(1, u * 14) * (1 - u) ** 2.4, 34)), (0.5, kick(1.4, 80, 28, .8))), 0.85),
        "lap": lambda: norm(join(7, *[(a, swell(1.6, 250, 2400, lambda u: np.sin(np.pi * u ** .6) ** 2, 36 + i)) for i, a in enumerate((0.2, 2.3, 4.6))]), 0.3),
        "fire": lambda: norm(fade(filt(noise(7, 39), hi=380) * .35, 1, 1.5) + cracks(7, fire_t, 100)[:int(7 * SR)] * .8, 0.3),
        "knock": lambda: norm(join(2.0, *[(t, join(.3, (0, kick(.16, 230, 95, 1)), (0, filt(noise(.06, 110 + i), 350, 2200) * np.exp(-tt(.06) * 60)))) for i, t in enumerate((0, .42, .84))]), 0.9),
        "trot": lambda: norm(join(8, *[(.2 + k * .34, hoof(.6 + .3 * (k % 2), k % 4)) for k in range(21)]) * fade(np.ones(8 * SR), .8, 2.5), 0.4),
        "icecrack": lambda: norm(cracks(1.8, (0, .05, .09, .3, .36, .62, .66, .7), 120) + join(1.8, (0, sum(np.sin(TAU * f * tt(.9) * (1 - .25 * tt(.9))) * np.exp(-tt(.9) * 9) for f in (1900, 2650, 3300)) * .15), (.6, kick(.6, 110, 36, .9))), 0.85),
        # the tik-tik: dry clicks in threes; the nearer it is, the fainter (tradition), so "soft" is also dry and close
        "tikloud": lambda: tiks(0.75, 9000), "tikmid": lambda: tiks(0.34, 4200), "tiksoft": lambda: tiks(0.15, 2600),
        "flap": lambda: norm(join(4.4, *[(.05 + q * .52, swell(.42, 60, 900, lambda u: np.sin(np.pi * u ** .6) ** 2, 190 + q) * (1 - .11 * q)) for q in range(8)], *[(.14 + q * .52, kick(.3, 85, 34, .6 * (1 - .11 * q))) for q in range(8)]), 0.7),
        "sizzle": lambda: norm(fade(filt(noise(3.2, 210), 2600, 9500) * (.55 + .45 * np.abs(filt(noise(3.2, 211), hi=30)) / .05).clip(0, 1.6), .05, 1.8) + cracks(3.2, np.sort(r.random(40)) * 2.6, 220)[:int(3.2 * SR)] * .5, 0.45),
        # something singing with its mouth shut, under ice: five slow notes, muffled, and far too low for a child
        "hum": hum,
        "wetsteps": lambda: norm(join(4.6, *[(.1 + q * .85, swell(.5, 130, 1500, lambda u: np.minimum(1, u * 14) * (1 - u) ** 2 * (.6 + .4 * np.sin(u * 70)), 230 + q)) for q in range(5)], *[(.1 + q * .85, kick(.25, 95, 40, .7)) for q in range(5)]), 0.6),
        "snowsteps": lambda: norm(join(4.4, *[(.1 + q * .62, swell(.3, 900, 5200, lambda u: np.sin(np.pi * u ** .5) ** 2 * (.5 + .5 * (np.sin(u * 120 + 9 * u * u) > 0)), 240 + q)) for q in range(7)]), 0.3),
        "toll": toll, "rip": lambda: norm(swell(.75, 900, 7500, lambda u: (.35 + .65 * (np.sin(u * 230) > 0)) * (.3 + u) * (u < .96), 130), 0.7),
        "earth": lambda: norm(filt(noise(3.4, 131), 90, 1100) * (.4 + .6 * np.sin(TAU * 2.3 * tt(3.4)) ** 2) * np.sin(np.pi * tt(3.4) / 3.4) + cracks(3.4, np.sort(r.random(26)) * 3, 140)[:int(3.4 * SR)] * .25, 0.6),
        "scratch": lambda: norm(join(3.6, *[(t, swell(.55, 1500, 6000, lambda u: np.sin(np.pi * u) * (.4 + .6 * (np.sin(u * 95 + k) > .2)), 150 + k)) for k, t in enumerate((.1, .95, 1.6, 2.7))]), 0.42),
        "grind": lambda: norm(fade(filt(noise(3.2, 160), 60, 420) * (.5 + .5 * np.sign(np.sin(TAU * 13 * tt(3.2)))) , .4, .5) + join(3.2, (2.75, kick(.44, 90, 30, 3))), 0.75),
        "cries": cries, "criesaway": lambda: cries(6.5, True),
    }


SING = {"hook": .8, "still": 1.0, "calm": 1.0, "uneasy": .8, "near": .7, "dread": .35, "climax": .45, "chase": .4, "end": 1.35, "silence": 0, "reveal": 0}


def song(A, tl, n, tune):
    """An eerie wordless lullaby ("ooh") over the whole story: slides between notes, slow vibrato, a second voice behind it."""
    SR, TAU = A.SR, A.TAU
    beat, notes, at = 0.6, [], 0.0
    length = [3, 1, 3, 1, 2, 2, 4, 5]                      # beats; the last one is held, then a breath of silence
    while at < n / SR + 2:
        for m, b in zip(tune, length):
            notes.append((at, b * beat, m + 12)); at += b * beat
        at += 3 * beat
    t = np.arange(n) / SR
    goal, amp = np.full(n, float(notes[0][2])), np.zeros(n)
    for a, d, m in notes:
        i, j = int(a * SR), min(n, int((a + d) * SR))
        if i >= n:
            break
        goal[i:] = m
        u = np.linspace(0, 1, j - i)
        amp[i:j] = 0.75 + 0.25 * np.sin(np.pi * u)
    hold = lambda x, s: A.fftconvolve(np.pad(x, int(s * SR), "edge"), np.hanning(int(s * SR)) / np.hanning(int(s * SR)).sum(), "same")[int(s * SR):int(s * SR) + n]
    amp = hold(amp, .35)
    out = np.zeros(n)
    for det, vib, lag, g in ((0, .22, .26, 1.0), (-.13, .3, .5, .45)):
        f = 440 * 2 ** ((hold(goal, lag) + det + vib * np.sin(TAU * 4.7 * t + 9 * det) + .06 * np.sin(TAU * .6 * t) - 69) / 12)
        ph = np.cumsum(f) / SR
        v = np.zeros(n)
        for h in range(1, 8):
            fh = f * h
            v += np.sin(TAU * h * ph) * (np.exp(-((fh - 420) / 330) ** 2) + .28 * np.exp(-((fh - 900) / 260) ** 2) + .05 * np.exp(-((fh - 2600) / 600) ** 2))
        out += v * g
    air = A.filt(A.noise(n / SR + 1, 55)[:n], 500, 2600) * .10
    gain = np.zeros(n)
    for m in tl["moods"]:
        gain[int(m["start"] * SR):int(m["end"] * SR)] = SING.get(m["mood"], .6)
    return A.norm((out + air) * amp) * hold(gain, .5)
