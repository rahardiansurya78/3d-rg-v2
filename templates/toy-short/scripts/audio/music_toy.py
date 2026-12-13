"""Code-synthesised backsounds for the toy series: the FALLBACK when ElevenLabs credits must be kept for the voices.

usage: python music_toy.py <outdir> [mood ...]        moods: siang malam tegang (default: all)
       python music_toy.py --selftest

Each mood is 8 bars of 4/4 at 117 BPM (16.41 s) and loops seamlessly (note tails are wrapped to the start), written
as <outdir>/bed_<mood>_kode.wav at -20 LUFS, ready for mix_toy.py ("music": {"file": ".../bed_siang_kode.wav"}).
Instruments come from instruments.py (marimba is the toy addition). Style targets (references/reports/
audio_visual_tiktok.md): marimba / glockenspiel / xylophone / pizzicato, ~117 BPM, no EDM.
To add a mood: add a function below that fills the bar grid, and register it in MOODS.
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import instruments as I  # noqa: E402
from dsp import SR, ns, rng, pan, integrated, true_peak, write_wav, dbg  # noqa: E402

BPM = 117
BEAT = 60.0 / BPM
BAR = 4 * BEAT
BARS = 8
LEN = BARS * BAR
m2f = I.m2f


class Bed:
    """stereo buffer of LEN seconds; notes that ring past the end wrap to the start (seamless loop)"""

    def __init__(self):
        self.tail = ns(4.0)
        self.buf = np.zeros((2, ns(LEN) + self.tail))

    def add(self, x, t, p=0.0, g=1.0):
        x = np.asarray(x, float)
        x = pan(x, p) if x.ndim == 1 else x
        i = ns(t % LEN)
        n = min(x.shape[1], self.buf.shape[1] - i)
        self.buf[:, i:i + n] += g * x[:, :n]

    def done(self):
        n = ns(LEN)
        out = self.buf[:, :n].copy()
        out[:, :self.tail] += self.buf[:, n:n + self.tail]
        return out


def chord_tones(root, minor=False):
    return [root, root + (3 if minor else 4), root + 7]


def siang(r):
    """bright daytime: C major I-vi-IV-V twice; marimba melody in 8ths, pizzicato bass, glock sparkles, brush + shaker"""
    b = Bed()
    prog = [(60, False), (57, True), (53, False), (55, False)] * 2
    for bar, (root, mi) in enumerate(prog):
        t0 = bar * BAR
        tones = chord_tones(root, mi)
        b.add(I.pluck(m2f(root - 24), 0.8, r, 0.8), t0, -0.2, 0.9)                      # bass on 1 and 3
        b.add(I.pluck(m2f(root - 17), 0.6, r, 0.7), t0 + 2 * BEAT, -0.2, 0.8)
        for k in range(8):                                                              # marimba melody (8ths)
            if r.random() < (0.25 if k % 2 else 0.1):
                continue
            step = tones[r.integers(0, 3)] + (12 if r.random() < 0.35 else 0)
            b.add(I.marimba(m2f(step), 0.55 + 0.25 * (k % 2 == 0), r, 0.9), t0 + k * BEAT / 2, 0.15, 0.7)
        if bar % 2 == 1:                                                                # glock answer every 2nd bar
            b.add(I.glock(m2f(tones[2] + 24), 0.45, r, 1.4), t0 + 3.5 * BEAT, 0.5, 0.35)
        for k in (1, 3):
            b.add(I.brush(0.5, r, 0.3), t0 + k * BEAT, 0.3, 0.5)
        for k in range(4):
            b.add(I.brush(0.25, r, 0.12, swish=True), t0 + (k + 0.5) * BEAT, -0.4, 0.35)  # shaker off-beats
    return b.done()


def malam(r):
    """quiet night: A minor Am-F-C-G, soft vibes chords on 1, music-box melody sparse, warm pad, triangle once"""
    b = Bed()
    prog = [(57, True), (53, False), (60, False), (55, False)] * 2
    for bar, (root, mi) in enumerate(prog):
        t0 = bar * BAR
        tones = chord_tones(root, mi)
        b.add(I.pad([m2f(n - 12) for n in tones], BAR, 0.35, r, att=0.5, rel=0.8), t0, 0.0, 0.5)
        for j, n in enumerate(tones):
            b.add(I.vibes(m2f(n), 0.35, r, 2.2), t0 + j * 0.02, (j - 1) * 0.3, 0.45)
        for k in (0, 3, 5):
            if r.random() < 0.6:
                b.add(I.musicbox(m2f(tones[r.integers(0, 3)] + 12), 0.4, r, 1.6), t0 + k * BEAT / 2 + BEAT, 0.3, 0.4)
        if bar == 4:
            b.add(I.triangle(0.3, r, 1.6), t0, 0.6, 0.4)
    return b.done()


def tegang(r):
    """tension: D minor pizzicato ostinato in 8ths creeping up a semitone, soft timpani on 1, glock stabs, low pad"""
    b = Bed()
    for bar in range(BARS):
        t0 = bar * BAR
        root = 50 + (1 if bar % 4 == 3 else 0)
        b.add(I.pad([m2f(38), m2f(45)], BAR, 0.3, r, att=0.3, rel=0.6, warm=500), t0, 0.0, 0.45)
        for k in range(8):
            n = root + [0, 0, 3, 0, 0, 1, 0, 3][k]
            b.add(I.pluck(m2f(n), 0.55 + 0.25 * (k % 4 == 0), r, 0.25, bright=0.7), t0 + k * BEAT / 2, -0.25, 0.8)
        b.add(I.timpani(m2f(38), 0.45, r, 1.6), t0, 0.0, 0.5)
        if bar % 2 == 1:
            b.add(I.glock(m2f(root + 25), 0.4, r, 1.0), t0 + 3 * BEAT, 0.5, 0.3)
        b.add(I.brush(0.35, r, 0.25), t0 + 2 * BEAT, 0.3, 0.4)
    return b.done()


MOODS = {"siang": siang, "malam": malam, "tegang": tegang}


def render(mood, seed=7):
    x = MOODS[mood](rng(seed))
    x *= dbg(-20.0 - integrated(x))
    pk = true_peak(x)
    if pk > -1.0:
        x *= dbg(-1.0 - pk)
    return x


def selftest():
    for mood in MOODS:
        x = render(mood)
        assert x.shape == (2, ns(LEN)), x.shape
        assert abs(integrated(x) + 20) < 1.0 and true_peak(x) <= -0.9, (mood, integrated(x), true_peak(x))
        seam = np.abs(x[:, -1] - x[:, 0]).max()   # loop seam: last and first sample must be close (no click)
        assert seam < 0.2, (mood, seam)
    print("selftest ok")


if __name__ == "__main__":
    if sys.argv[1:] == ["--selftest"]:
        selftest()
        sys.exit()
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for mood in sys.argv[2:] or list(MOODS):
        x = render(mood)
        path = os.path.join(out, f"bed_{mood}_kode.wav")
        write_wav(path, x)
        print(f"{path}: {x.shape[1] / SR:.2f} s, {integrated(x):.1f} LUFS, TP {true_peak(x):.1f} dBTP")
