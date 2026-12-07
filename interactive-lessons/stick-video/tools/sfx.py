"""Cartoon SFX synthesised in code, placed on measured word times, mixed under the narration -> audio/mix.wav.

    ../.tts-env/bin/python tools/sfx.py <topic>

The topic's cues.py defines cues(A) -> [(sound, seconds)], where A(line, word) is that spoken word's start
(minus 0.1 s, the same cue the shots use). A whoosh is added at every whip transition listed in audio/shots.json,
which render.js writes.
"""
import importlib.util
import json
import re
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

SR = 44100
TOPIC = Path(__file__).resolve().parents[1] / sys.argv[1]
vo, sr = sf.read(TOPIC / "audio" / "vo.wav", dtype="float32")
assert sr == SR
js = (TOPIC / "web" / "words.js").read_text(encoding="utf-8")
SENT = json.loads(re.search(r"const SENT=(.*?);\n", js).group(1))
A = lambda si, k: SENT[si][k] - .1
rng = np.random.default_rng(7)


def env(n, a=.005, r=.1):
    t = np.arange(n) / SR
    return np.minimum(1, t / a) * np.exp(-t / r)


def tone(f0, f1, d, r=.08, kind="sin"):
    n = int(d * SR); f = np.linspace(f0, f1, n); ph = 2 * np.pi * np.cumsum(f) / SR
    w = np.sin(ph) if kind == "sin" else np.sign(np.sin(ph)) * .5
    return w * env(n, .003, r)


def noise(d, lo, hi, r):
    n = int(d * SR); x = rng.standard_normal(n)
    X = np.fft.rfft(x); fr = np.fft.rfftfreq(n, 1 / SR); X[(fr < lo) | (fr > hi)] = 0
    return np.fft.irfft(X, n) * env(n, .02, r)


def add(*xs):
    out = np.zeros(max(len(x) for x in xs))
    for x in xs:
        out[: len(x)] += x
    return out


SFX = {
    "pop": lambda: tone(700, 260, .09, .03) * .9,
    "whoosh": lambda: noise(.35, 300, 3000, .12) * np.hanning(int(.35 * SR)) * 4,
    "scribble": lambda: np.concatenate([noise(.07, 2500, 7000, .025) * 2 for _ in range(4)]),
    "buzz": lambda: tone(150, 140, .32, .2, "sq") * .5,
    "bonk": lambda: add(tone(220, 90, .25, .08) * 1.2, noise(.1, 100, 1500, .03)),
    "thud": lambda: tone(120, 60, .3, .1) * 1.3,
    "clank": lambda: add(sum(np.sin(2 * np.pi * f * np.arange(int(.5 * SR)) / SR) * env(int(.5 * SR), .001, .12) for f in (523, 1187, 1733, 2549)) * .35, noise(.05, 2000, 8000, .01) * 2),
    "ding": lambda: np.concatenate([tone(988, 988, .14, .12) * .7, tone(1319, 1319, .5, .25) * .7]),
    "jingle": lambda: add(*[np.pad(tone(f, f, .18, .06) * .4, (int(i * .05 * SR), 0)) for i, f in enumerate((2093, 2637, 2349, 3136))]),
    "bang": lambda: tone(500, 900, .12, .05) * .8,
}
spec = importlib.util.spec_from_file_location("cues", TOPIC / "cues.py"); mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
cues = list(mod.cues(A))
shots = json.loads((TOPIC / "audio" / "shots.json").read_text())
cues += [("whoosh", a["end"] - .2) for a in shots[:-1] if a["tr"] == "whip"]
total = int((len(vo) / SR + 1.0) * SR)
fx = np.zeros(total, np.float32)
for name, t in cues:
    x = SFX[name]().astype(np.float32); i = int(max(0, t) * SR); fx[i:i + len(x)] += x[: total - i]
fx /= max(1e-6, np.abs(fx).max())
mix = np.zeros(total, np.float32); mix[: len(vo)] += vo
# duck the effects a little while the voice speaks
vol = np.convolve(np.abs(np.pad(vo, (0, total - len(vo)))), np.ones(2205) / 2205, "same")
mix += fx * (.30 - .12 * np.clip(vol / (vol.max() + 1e-9) * 4, 0, 1))
mix /= max(1.0, np.abs(mix).max() / .95)
sf.write(TOPIC / "audio" / "mix.wav", mix, SR)
print("cues", len(cues), "dur", round(total / SR, 2))
