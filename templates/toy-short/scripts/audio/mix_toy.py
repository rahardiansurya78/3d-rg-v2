"""Mix one toy-short part from ElevenLabs (or any) audio files: dialogue lines + backsound + SFX -> mix.wav.

usage: python mix_toy.py spec.json        (python mix_toy.py --selftest  checks the loudness chain)

spec.json
{
  "dur": 5.0,                                  # exact length of the picture (s)
  "out": "out/audio/TES-V01-E01-P1",           # folder for mix.wav, stems, speak.json, report.txt
  "lines": [ {"file": "voice/tegar_1.mp3", "at": 1.40, "who": "TEGAR", "text": "ES TEH SATU, BU"}, ... ],
  "music": {"file": "audio/bed.mp3", "at": 0.0},                    # optional, looped/trimmed to dur
  "sfx":   [ {"file": "audio/sfx_steps.mp3", "at": 0.1, "gain_db": -2, "src": [1.2, 1.4]}, ... ]
           # gain relative to the -6 dB default; optional src = [start, end] s of the source (5 ms fades), placed at "at"
           # fallback without a file: {"gen": "clink", "args": {"dur": 0.12}, "seed": 3, "at": 0.3} calls sfx_gen.py
           # (clink, stroll_step, bird_chirps, breeze, crickets, babble, push_thump, whoa, ...)
}
Targets (toy skill, references/reports/audio_visual_tiktok.md): master -14 LUFS integrated, true peak <= -1 dBTP;
every line levelled to the same loudness; backsound ~21 dB under the voice while someone speaks and +4 dB in the
gaps (ducking keyed on the voiced spans actually found in the placed lines, not on the text); SFX ~6 dB under voice.
speak.json lists each line's voiced span in seconds and frames (30 fps) -> lip flap and subtitle timing in the scene.
Built on dsp.py (BS.1770 loudness, true peak, WAV IO) and the look-ahead limiter of cartoon-3d-short's mix.py.
"""
import json
import os
import subprocess
import sys

import numpy as np
from scipy import ndimage, signal

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dsp import SR, dbg, integrated, momentary_max, ns, place, true_peak, write_wav  # noqa: E402

TARGET_LUFS, CEIL_DBTP = -14.0, -1.2
LINE_LUFS = -20.0           # every dialogue line levelled to this before the master gain
MUSIC_UNDER, MUSIC_GAP = -21.0, -17.0   # backsound relative to the voice: while speaking / in the gaps (+4 dB)
SFX_UNDER = -6.0            # SFX peaks relative to the voice
FPS = 30


def load(path):
    """any format -> float (2, n) at 48 kHz via ffmpeg"""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, "<f4").astype(np.float64).reshape(-1, 2).T.copy()


def voiced_span(x, thr_db=-40.0):
    """first/last sample where the 20 ms envelope is within thr_db of the line's peak"""
    env = ndimage.uniform_filter1d(np.abs(x).max(0), ns(0.02))
    on = np.flatnonzero(env > env.max() * dbg(thr_db))
    return (int(on[0]), int(on[-1])) if len(on) else (0, x.shape[1])


def limiter(x, ceil_db=CEIL_DBTP, look=0.003, rel=0.08):
    """4x-oversampled peak detection, look-ahead min filter, one-pole release (from cartoon-3d-short mix.py)"""
    c = dbg(ceil_db)
    n = x.shape[1]
    up = np.abs(signal.resample_poly(x, 4, 1, axis=-1)).max(0)
    pk = np.pad(up, (0, max(0, 4 * n - len(up))))[: 4 * n].reshape(n, 4).max(1)
    gr = np.minimum(1.0, c / np.maximum(pk, 1e-12))
    La = max(1, ns(look))
    g = ndimage.minimum_filter1d(gr, 2 * La + 1, mode="nearest")
    kr = 1 - np.exp(-1 / (rel * SR))
    out, cur = np.empty(n), 1.0
    for k in range(n):  # shortcut: plain python loop, fine for a part (< 2 min); vectorise if mixing whole volumes
        cur = min(g[k], cur + (1 - cur) * kr)
        out[k] = cur
    out = np.minimum(ndimage.uniform_filter1d(out, 2 * La + 1, mode="nearest"), 1.0)
    return x * out[None, :]


def mix(spec, base="."):
    N = ns(spec["dur"])
    p = lambda f: f if os.path.isabs(f) else os.path.join(base, f)
    voice, music, sfx = np.zeros((2, N)), np.zeros((2, N)), np.zeros((2, N))
    speaking = np.zeros(N, bool)
    spans = []
    for ln in spec["lines"]:
        x = load(p(ln["file"]))
        a, b = voiced_span(x)
        x = x[:, max(0, a - ns(0.03)): b + ns(0.06)]          # trim the silence ElevenLabs leaves around a line
        L = integrated(x)
        x = x * dbg(LINE_LUFS - L) * dbg(ln.get("gain_db", 0.0)) if np.isfinite(L) else x
        place(voice, x, ln["at"])
        s0, s1 = ln["at"] + 0.03, ln["at"] + x.shape[1] / SR - 0.06
        if s1 > spec["dur"]:
            raise SystemExit(f"line '{ln.get('text', ln['file'])}' ends at {s1:.2f}s, after the picture ({spec['dur']}s)")
        speaking[ns(s0): ns(s1)] = True
        spans.append({"who": ln.get("who", ""), "text": ln.get("text", ""), "s": round(s0, 3), "e": round(s1, 3),
                      "f0": int(np.floor(s0 * FPS)), "f1": int(np.ceil(s1 * FPS))})
    vL = integrated(voice)
    if not np.isfinite(vL):  # a part without dialogue (SFX-only scene): level music and SFX against a nominal line
        vL = LINE_LUFS
    if spec.get("music"):
        m = load(p(spec["music"]["file"]))
        reps = int(np.ceil(N / m.shape[1])) + 1
        m = np.tile(m, reps)[:, : N]
        mL = integrated(m)
        # gain curve: under the voice while speaking, +4 dB in the gaps; 80 ms in, 400 ms out
        tgt = np.where(speaking, MUSIC_UNDER, MUSIC_GAP) + vL - mL
        att = ndimage.minimum_filter1d(tgt, ns(0.08) * 2 + 1)
        curve = ndimage.uniform_filter1d(att, ns(0.4))
        music = m * dbg(curve)[None, :]
    for fx in spec.get("sfx", []):
        if "gen" in fx:  # fallback: synthesise with a sfx_gen.py function instead of a file
            import sfx_gen
            from dsp import rng
            x = getattr(sfx_gen, fx["gen"])(r=rng(fx.get("seed", 1)), **fx.get("args", {}))
            x = np.stack([x, x]) if np.ndim(x) == 1 else np.asarray(x)
        else:
            x = load(p(fx["file"]))
        if "src" in fx:  # use only [start, end] seconds of the source file (one footstep, one clink)
            x = x[:, ns(fx["src"][0]): ns(fx["src"][1])]
            x = x * np.minimum(1, np.minimum(np.arange(x.shape[1]), np.arange(x.shape[1])[::-1]) / ns(0.005))[None, :]
        x = x * dbg(vL + SFX_UNDER + fx.get("gain_db", 0.0) - momentary_max(x))
        place(sfx, x, fx["at"])
    bus = voice + music + sfx
    g = dbg(TARGET_LUFS - integrated(bus))
    master = limiter(bus * g)
    master *= dbg(TARGET_LUFS - integrated(master))          # the limiter shaves a little; re-level once
    master = limiter(master)
    out = p(spec["out"])
    os.makedirs(out, exist_ok=True)
    write_wav(os.path.join(out, "mix.wav"), master)
    for name, s in (("voice", voice), ("music", music), ("sfx", sfx)):
        write_wav(os.path.join(out, f"stem_{name}.wav"), s * g)
    json.dump({"fps": FPS, "lines": spans}, open(os.path.join(out, "speak.json"), "w"), indent=1)
    rep = [f"master  {integrated(master):6.2f} LUFS  TP {true_peak(master):5.2f} dBTP  ({spec['dur']} s)",
           f"voice   {integrated(voice * g):6.2f} LUFS"]
    if spec.get("music"):
        k = speaking
        under = 10 * np.log10(np.mean(voice[:, k] ** 2) / max(np.mean(music[:, k] ** 2), 1e-20)) if k.any() else float("nan")
        rep.append(f"voice over music while speaking: {under:5.1f} dB (target ~21)")
    for s in spans:
        rep.append(f"  {s['who']:<8} {s['s']:5.2f}-{s['e']:5.2f}s  frames {s['f0']}-{s['f1']}  {s['text']}")
    open(os.path.join(out, "report.txt"), "w", encoding="utf-8").write("\n".join(rep) + "\n")
    print("\n".join(rep))
    return master


def selftest():
    import tempfile
    d = tempfile.mkdtemp()
    t = np.arange(ns(1.0)) / SR
    tone = lambda f, a: np.stack([a * np.sin(2 * np.pi * f * t)] * 2)
    write_wav(os.path.join(d, "v.wav"), tone(220, 0.5) * np.hanning(len(t)))
    write_wav(os.path.join(d, "m.wav"), tone(440, 0.9))
    spec = {"dur": 3.0, "out": os.path.join(d, "o"), "lines": [{"file": os.path.join(d, "v.wav"), "at": 1.0}],
            "music": {"file": os.path.join(d, "m.wav")}}
    m = mix(spec, d)
    assert abs(integrated(m) - TARGET_LUFS) < 0.5, integrated(m)
    assert true_peak(m) <= -0.9, true_peak(m)
    assert m.shape[1] == ns(3.0)
    print("selftest ok")


if __name__ == "__main__":
    if sys.argv[1:] == ["--selftest"]:
        selftest()
    else:
        sp = sys.argv[1]
        mix(json.load(open(sp, encoding="utf-8")), base=os.path.dirname(os.path.abspath(sp)))
