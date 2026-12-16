import numpy as np, subprocess, math
from scipy.signal import fftconvolve, butter, sosfilt

SR = 48000
OFF = 3.2
DUR = OFF + 68.2 + 412/30
N = int(SR * DUR)
rng = np.random.default_rng(1)


def T(s): return int((s + OFF) * SR)


def env_adsr(n, a, d, s, r, sus_len=None):
    a, d, r = int(a * SR), int(d * SR), int(r * SR)
    if sus_len is None: sus_len = max(0, n - a - d - r)
    else: sus_len = int(sus_len * SR)
    e = np.concatenate([np.linspace(0, 1, max(a, 1)), np.linspace(1, s, max(d, 1)), np.full(sus_len, s), np.linspace(s, 0, max(r, 1))])
    return e[:n] if len(e) >= n else np.pad(e, (0, n - len(e)))


def bp(x, lo, hi, order=2):
    sos = butter(order, [lo, hi], btype='band', fs=SR, output='sos'); return sosfilt(sos, x)


def lp(x, f, order=2):
    sos = butter(order, f, btype='low', fs=SR, output='sos'); return sosfilt(sos, x)


def hp(x, f, order=2):
    sos = butter(order, f, btype='high', fs=SR, output='sos'); return sosfilt(sos, x)


def sweep_filter(x, f0, f1, kind='low', steps=24):
    """time varying filter by blocks (crossfaded)"""
    out = np.zeros_like(x); n = len(x); blk = n // steps + 1
    for i in range(steps):
        f = f0 * (f1 / f0) ** (i / max(1, steps - 1))
        f = min(f, SR / 2 - 100)
        seg_s = max(0, i * blk - blk // 2); seg_e = min(n, (i + 1) * blk + blk // 2)
        y = (lp if kind == 'low' else hp)(x[:seg_e], f)[seg_s:seg_e]
        w = np.hanning(seg_e - seg_s)
        out[seg_s:seg_e] += y * w
    norm = np.zeros(n)
    for i in range(steps):
        seg_s = max(0, i * blk - blk // 2); seg_e = min(n, (i + 1) * blk + blk // 2)
        norm[seg_s:seg_e] += np.hanning(seg_e - seg_s)
    return out / np.maximum(norm, 1e-3)


def ir(length=2.4, decay=3.2, seed=3, bright=6000):
    n = int(length * SR)
    r = np.random.default_rng(seed)
    t = np.arange(n) / SR
    L = r.standard_normal(n) * np.exp(-decay * t); R = r.standard_normal(n) * np.exp(-decay * t)
    L = lp(L, bright); R = lp(R, bright)
    L[:int(0.01 * SR)] *= np.linspace(0, 1, int(0.01 * SR)); R[:int(0.01 * SR)] *= np.linspace(0, 1, int(0.01 * SR))
    return L / np.abs(L).sum() * 40, R / np.abs(R).sum() * 40


IR_L, IR_R = ir()
IR2_L, IR2_R = ir(4.0, 1.6, 9, 4500)


def reverb(st, wet=0.3, big=False):
    l, r = st
    il, irr = (IR2_L, IR2_R) if big else (IR_L, IR_R)
    wl = fftconvolve(l, il)[:len(l)]; wr = fftconvolve(r, irr)[:len(r)]
    return np.array([l * (1 - wet) + wl * wet, r * (1 - wet) + wr * wet])


def place(buf, sig, t, gain=1.0, pan=0.0):
    """sig mono or stereo; pan -1..1"""
    i = T(t)
    if sig.ndim == 1:
        gl = math.cos((pan + 1) * math.pi / 4); gr = math.sin((pan + 1) * math.pi / 4)
        sig = np.array([sig * gl * 1.414, sig * gr * 1.414])
    if i < 0: sig = sig[:, -i:]; i = 0
    e = min(N, i + sig.shape[1])
    if e <= i: return
    buf[:, i:e] += sig[:, :e - i] * gain


def note_hz(midi): return 440 * 2 ** ((midi - 69) / 12)


# ======================= instruments =======================
def santur(freq, dur=2.5, bright=0.6, seed=0):
    """Karplus-Strong with double course (two detuned strings)"""
    out = np.zeros(int(dur * SR))
    for det in (1.0, 1.0035):
        f = freq * det
        p = int(SR / f)
        r = np.random.default_rng(seed + int(f))
        buf = r.uniform(-1, 1, p)
        # hammer: brighter excitation
        buf = buf - 0.5 * np.roll(buf, 1) * (1 - bright)
        y = np.zeros(len(out))
        y[:p] = buf
        dec = 0.4985 + 0.0013 * bright
        for i in range(p, len(y)):
            y[i] = dec * (y[i - p] + y[i - p + 1])
        out += y
    out = hp(out, 120)
    out *= np.exp(-np.arange(len(out)) / SR * 1.4)
    return out / (np.abs(out).max() + 1e-9)


_santur_cache = {}


def santur_c(m, dur=2.2):
    k = (m, dur)
    if k not in _santur_cache:
        _santur_cache[k] = santur(note_hz(m), dur, seed=m)
    return _santur_cache[k]


def pad_chord(notes, dur, att=1.2, rel=1.5, bright=1800):
    n = int(dur * SR); t = np.arange(n) / SR
    L = np.zeros(n); R = np.zeros(n)
    for m in notes:
        f = note_hz(m)
        for j, d in enumerate((-0.12, 0.0, 0.11)):
            ph = rng.random() * 6.28
            ff = f * 2 ** (d / 12)
            saw = 2 * ((t * ff + ph / 6.28) % 1) - 1
            if j % 2: L += saw
            else: R += saw
            if j == 1: L += saw * 0.5; R += saw * 0.5
    L = lp(L, bright, 2); R = lp(R, bright, 2)
    e = env_adsr(n, att, 0.5, 0.85, rel)
    return np.array([L * e, R * e]) / (len(notes) * 3)


def drone(dur, root=38):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.zeros(n)
    for m, a in ((root, 1.0), (root + 7, 0.5), (root + 12, 0.35)):
        f = note_hz(m)
        s += a * (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t + 1) + 0.15 * np.sin(6 * np.pi * f * t))
    s *= 0.75 + 0.25 * np.sin(2 * np.pi * 0.11 * t)
    return lp(s, 900) * 0.25


def daf(strength=1.0, seed=0):
    n = int(0.9 * SR); t = np.arange(n) / SR
    f = 62 + 70 * np.exp(-t * 25)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 6.5)
    r = np.random.default_rng(seed)
    slap = bp(r.standard_normal(n), 300, 2500) * np.exp(-t * 40) * 0.6
    jing = hp(r.standard_normal(n), 6000) * np.exp(-t * 9) * 0.22 * (1 + 0.5 * np.sin(2 * np.pi * 37 * t))
    return (body + slap + jing) * strength


def dum_tek(tek=False, seed=0):
    n = int(0.4 * SR); t = np.arange(n) / SR
    r = np.random.default_rng(seed)
    if tek:
        return (bp(r.standard_normal(n), 1800, 6000) * np.exp(-t * 55) * 0.5 + hp(r.standard_normal(n), 7000) * np.exp(-t * 14) * 0.12)
    f = 85 + 60 * np.exp(-t * 30)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 11) * 0.7 + bp(r.standard_normal(n), 200, 1200) * np.exp(-t * 50) * 0.2


def bell(freq, dur=3.0, amp=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.zeros(n)
    for ratio, a, d in ((1, 1, 1.2), (2.76, .45, 2.2), (5.4, .25, 3.5), (8.93, .14, 5), (1.002, .6, 1.0)):
        s += a * np.sin(2 * np.pi * freq * ratio * t) * np.exp(-t * d)
    return s * amp * np.minimum(1, t * 400)


# ======================= SFX =======================
def sfx_drop(pitch=1.0):
    n = int(0.25 * SR); t = np.arange(n) / SR
    f = (500 + 1700 * (t / 0.05) ** 0.7) * pitch
    f = np.where(t < 0.05, f, f[int(0.05 * SR) - 1])
    plip = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 55)
    splash = bp(rng.standard_normal(n), 1500, 7000) * np.exp(-t * 30) * 0.25
    thud = np.sin(2 * np.pi * 70 * t) * np.exp(-t * 25) * 0.6
    return plip * 0.7 + splash + thud


def sfx_bloom(dur=0.9, low=200, high=2200):
    n = int(dur * SR); t = np.arange(n) / SR
    x = rng.standard_normal(n)
    y = sweep_filter(x, low, high, 'low', 18)
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.6 * np.exp(-t * 1.2)
    # bubbles
    b = np.zeros(n)
    for _ in range(int(dur * 22)):
        i = int(rng.random() * n * 0.8); L = int(0.03 * SR)
        tt = np.arange(L) / SR; f = 400 + rng.random() * 900
        bb = np.sin(2 * np.pi * (f + 3000 * tt) * tt) * np.exp(-tt * 90)
        b[i:i + L] += bb[:n - i] * 0.25
    sub = np.sin(2 * np.pi * 48 * t) * np.exp(-t * 4) * 0.5
    return y * e * 0.8 + b + sub


def sfx_brush(dur=0.5, rev=False):
    n = int(dur * SR); t = np.arange(n) / SR
    x = rng.standard_normal(n)
    grain = (rng.random(n // 200 + 2) ** 3)
    grain = np.interp(np.arange(n), np.arange(len(grain)) * 200, grain)
    y = sweep_filter(x * (0.4 + grain), 900, 3800, 'high', 12)
    y = bp(y, 400, 9000)
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.8
    e *= np.linspace(1, 0.6, n) if not rev else np.linspace(0.6, 1, n)
    return y * e


def sfx_drips(dur=0.8):
    n = int(dur * SR); out = np.zeros(n)
    for k in range(7):
        i = int((0.04 + 0.11 * k + rng.random() * 0.05) * SR)
        d = sfx_drop(0.7 + rng.random() * 0.8) * (0.5 + 0.4 * rng.random())
        e = min(n, i + len(d)); out[i:e] += d[:e - i]
    t = np.arange(n) / SR
    out += lp(rng.standard_normal(n), 500) * np.sin(np.pi * t / dur) * 0.35
    return out


def sfx_flood(dur=1.2):
    n = int(dur * SR); t = np.arange(n) / SR
    y = sweep_filter(rng.standard_normal(n), 120, 2400, 'low', 20)
    e = (t / dur) ** 1.6
    rumble = np.sin(2 * np.pi * (40 + 20 * t / dur) * t) * e * 0.7
    b = sfx_bloom(dur, 300, 1500) * 0.4
    return y * e * 0.9 + rumble + b


def sfx_boom(dur=3.0):
    n = int(dur * SR); t = np.arange(n) / SR
    f = 32 + 60 * np.exp(-t * 8)
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.6)
    crack = lp(rng.standard_normal(n), 2500) * np.exp(-t * 14) * 0.5
    return sub + crack


def sfx_riser(dur=2.0):
    n = int(dur * SR); t = np.arange(n) / SR
    y = sweep_filter(rng.standard_normal(n), 300, 12000, 'low', 24)
    tone = np.sin(2 * np.pi * np.cumsum(110 * 2 ** (2 * t / dur)) / SR) * 0.25
    e = (t / dur) ** 2.4
    return (y * 0.7 + tone) * e


def sfx_shimmer(dur=1.4, base=1568):
    n = int(dur * SR); out = np.zeros(n)
    for k in range(9):
        f = base * 2 ** ((k * 3 + rng.integers(0, 2)) / 12)
        i = int(k * 0.07 * SR)
        b = bell(f, dur, 0.3 / (1 + k * 0.15))
        e = min(n, i + len(b)); out[i:e] += b[:e - i]
    return out


def sfx_tok(pitch=1.0):
    n = int(0.15 * SR); t = np.arange(n) / SR
    body = np.sin(2 * np.pi * 220 * pitch * t) * np.exp(-t * 45) + np.sin(2 * np.pi * 560 * pitch * t) * np.exp(-t * 80) * 0.5
    click = bp(rng.standard_normal(n), 2000, 7000) * np.exp(-t * 300) * 0.4
    return body + click


def sfx_scratch(dur=1.6):
    n = int(dur * SR); t = np.arange(n) / SR
    x = hp(rng.standard_normal(n), 3000)
    strokes = np.zeros(n)
    tt = 0.0
    while tt < dur - 0.1:
        L = 0.08 + rng.random() * 0.22
        i0, i1 = int(tt * SR), int(min(dur, tt + L) * SR)
        strokes[i0:i1] = np.sin(np.linspace(0, np.pi, i1 - i0)) * (0.5 + 0.5 * rng.random())
        tt += L + 0.02 + rng.random() * 0.06
    fr = (rng.random(n // 120 + 2) ** 2)
    fr = np.interp(np.arange(n), np.arange(len(fr)) * 120, fr)
    return x * strokes * (0.4 + fr) * 0.6


def sfx_crackle(dur=0.8):
    n = int(dur * SR); out = np.zeros(n); t = np.arange(n) / SR
    for _ in range(int(dur * 260)):
        i = int(rng.random() * n); L = int(0.004 * SR)
        out[i:i + L] += rng.standard_normal(min(L, n - i)) * rng.random()
    return hp(out, 2500) * np.exp(-t * 2.5) * 0.6 + sfx_brush(dur) * 0.3


def sfx_trickle(dur=1.4):
    n = int(dur * SR); out = np.zeros(n); t = np.arange(n) / SR
    for _ in range(int(dur * 40)):
        i = int(rng.random() * n * 0.9); L = int(0.04 * SR)
        tt = np.arange(L) / SR; f = 700 + rng.random() * 1400
        bb = np.sin(2 * np.pi * (f + 2500 * tt) * tt) * np.exp(-tt * 70)
        out[i:i + L] += bb[:n - i] * (0.2 + 0.3 * rng.random())
    out += bp(rng.standard_normal(n), 300, 2000) * 0.15
    return out * np.sin(np.pi * t / dur) ** 0.5


def sfx_glass(f=2637):
    return bell(f, 2.0, 0.6) + bell(f * 1.5, 2.0, 0.2)


def sfx_whoosh(dur=0.6, lo=300, hi=4000):
    n = int(dur * SR); t = np.arange(n) / SR
    y = sweep_filter(rng.standard_normal(n), lo, hi, 'low', 14)
    return y * np.sin(np.pi * t / dur) ** 1.5


def sfx_metal_sweep(dur=1.6):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.zeros(n)
    for r_, a in ((1, 1), (2.41, .5), (3.9, .3), (5.2, .2)):
        f = 98 * r_ * (1 + 0.05 * t)
        s += a * np.sin(2 * np.pi * np.cumsum(f) / SR)
    e = np.minimum(1, t / 0.4) * np.exp(-t * 1.4)
    return s * e * 0.4 + sfx_whoosh(dur, 100, 1800) * 0.5


# ======================= compose =======================
mus = np.zeros((2, N))
sfx = np.zeros((2, N))

# --- drone bed (D) ---
dr = drone(DUR)
fade = np.ones(N)
fade[:int(0.25 * SR)] = np.linspace(0, 1, int(0.25 * SR))
dr *= fade
dr[T(45.8):T(46.05)] *= np.linspace(1, 0.0, T(46.05) - T(45.8))
place(mus, dr, -OFF, 0.55)

# scale D Shur-ish: D Eb F G A Bb C
SC = [62, 63, 65, 67, 69, 70, 72, 74, 75, 77, 79, 81]


def phrase(t0, t1, density, octave=0, seed=0, vel=0.45, motif=None):
    r = np.random.default_rng(seed)
    t = t0
    i = 0
    while t < t1:
        if motif is not None:
            m = motif[i % len(motif)] + octave
        else:
            m = SC[int(r.integers(0, 8))] + octave
        s = santur_c(m)
        pan = (r.random() - 0.5) * 0.8
        place(mus, s, t, vel * (0.7 + 0.3 * r.random()), pan)
        # santur tremolo / grace double strike
        if r.random() < 0.3:
            place(mus, s, t + 0.07, vel * 0.45, pan)
        t += density * (0.75 + 0.5 * r.random()) if motif is None else density
        i += 1


# INTRO HOOK (-3.2..0): pen writes -> drop -> splash
place(mus, sfx_boom(2.5), -3.2, 0.8)
place(mus, daf(1.2, 1), -3.2, 0.8)
place(mus, pad_chord([38, 50, 57, 62, 65, 69], 3.6, att=0.05, rel=1.2, bright=2600), -3.2, 0.5)
phrase(-3.15, -0.6, 0.155, 12, 77, 0.33, motif=[74, 77, 81, 86, 81, 77, 74, 72, 70, 74, 69, 74])
for k, tt in enumerate(np.arange(-3.2, -0.5, 0.233)):
    place(mus, dum_tek(k % 2 == 1, 300 + k), tt, 0.32 if k % 4 == 0 else 0.18)
    if k % 4 == 2: place(mus, daf(0.7, 400 + k), tt, 0.35)
place(sfx, sfx_scratch(2.2), -3.15, 0.3, 0.2)
place(sfx, sfx_riser(1.6), -2.0, 0.45)
place(sfx, sfx_whoosh(0.45, 1500, 8000), -0.75, 0.3)
place(sfx, sfx_drop(1.0), -0.4, 1.0)
place(sfx, sfx_bloom(1.1, 150, 1800), -0.38, 0.6)
place(mus, sfx_boom(3.0), -0.4, 0.75)
place(mus, bell(note_hz(74), 3.5, 0.3), -0.38, 0.7)
place(mus, pad_chord([50, 57, 62, 65, 69], 6.0, att=0.3, rel=2.0, bright=1900), -0.4, 0.45)
# A: 0-15 (pulse keeps it alive under the voice)
for k, tt in enumerate(np.arange(0.0, 15.2, 0.466)):
    place(mus, dum_tek(k % 2 == 1, 500 + k), tt, 0.15 if k % 2 else 0.2)
phrase(0.3, 6.0, 0.62, 0, 1, 0.35, motif=[74, 72, 70, 69, 70, 69, 67, 65, 67, 69])
phrase(6.3, 15.2, 0.38, 0, 2, 0.38, motif=[62, 65, 69, 70, 69, 65, 67, 70, 74, 72, 70, 69])
# B: 15-22 keywords: rhythmic
phrase(15.3, 22.0, 0.31, 0, 3, 0.4, motif=[74, 74, 72, 74, 75, 74, 72, 70])
for tt in [17.6, 18.42, 19.66, 20.44]:
    place(mus, daf(1.0, int(tt * 10)), tt, 0.55)
for k in range(28):
    tt = 15.36 + k * 0.233
    if tt > 21.9: break
    place(mus, dum_tek(k % 2 == 1, k), tt, 0.25 if k % 2 else 0.3)
# C: 22-41 flowing arpeggios
phrase(22.0, 29.2, 0.24, 0, 4, 0.32, motif=[62, 65, 69, 74, 69, 65, 63, 67, 70, 74, 70, 67])
phrase(29.3, 35.2, 0.24, 0, 5, 0.32, motif=[58, 62, 65, 70, 65, 62, 60, 63, 67, 72, 67, 63])
phrase(35.4, 40.6, 0.20, 0, 6, 0.32, motif=[62, 65, 69, 74, 77, 74, 69, 65])
for tt in np.arange(29.3, 40.6, 0.933):
    place(mus, dum_tek(False, int(tt * 7)), tt, 0.18)
    place(mus, dum_tek(True, int(tt * 9)), tt + 0.466, 0.13)
# pads
place(mus, pad_chord([50, 57, 62, 65], 7.2), 22.0, 0.42)
place(mus, pad_chord([46, 53, 58, 62], 6.0), 29.2, 0.42)
place(mus, pad_chord([48, 55, 60, 64], 5.6), 35.2, 0.42)
# D: 41-46 suspense + riser
place(mus, pad_chord([50, 57, 63, 69], 4.6, att=2.0, rel=0.3, bright=1200), 41.5, 0.5)
phrase(41.8, 45.4, 0.5, 12, 7, 0.22, motif=[74, 75, 74, 72, 70, 69])
place(sfx, sfx_riser(2.0), 44.0, 0.55)
# E: 46 impact + logo
place(mus, sfx_boom(3.5), 46.0, 0.9)
place(mus, pad_chord([38, 50, 57, 62, 66, 69], 4.0, att=0.02, rel=2.0, bright=2600), 46.0, 0.55)
place(mus, bell(note_hz(86), 4.0, 0.25), 46.02, 0.8)
place(mus, bell(note_hz(81), 4.0, 0.2), 46.1, 0.8)
phrase(46.6, 49.8, 0.2, 12, 8, 0.25, motif=[74, 78, 81, 86, 81, 78])
# F: 50-61 fuller groove
phrase(50.0, 61.0, 0.233, 0, 9, 0.34, motif=[62, 66, 69, 74, 72, 70, 69, 67, 69, 70, 72, 74])
for k, tt in enumerate(np.arange(50.0, 60.9, 0.466)):
    place(mus, dum_tek(k % 4 in (1, 3), k + 99), tt, 0.24 if k % 4 not in (1, 3) else 0.17)
    if k % 8 == 0: place(mus, daf(0.8, k), tt, 0.4)
place(mus, pad_chord([50, 57, 62, 66], 5.0), 50.0, 0.4)
place(mus, pad_chord([46, 55, 58, 62], 6.0), 55.0, 0.4)
# G: 61-72 resolve
place(mus, pad_chord([43, 50, 55, 58, 62], 4.0, att=0.8), 61.0, 0.42)
place(mus, pad_chord([45, 52, 57, 61, 64], 3.6, att=0.8), 64.6, 0.42)
phrase(61.0, 67.8, 0.47, 0, 10, 0.28, motif=[74, 72, 70, 69, 67, 69, 70, 74])
place(mus, pad_chord([38, 50, 57, 62, 66, 69, 74], 2.4, att=0.05, rel=1.2, bright=2400), 67.7, 0.5)
place(mus, bell(note_hz(74), 2.0, 0.3), 67.72, 0.7)
place(mus, daf(1.0, 5), 67.7, 0.45)

# ======================= SFX timeline =======================
TR = [(-1.5, 1.0, 'up'), (5.7, 1.7, 'left'), (10.9, 1.6, 'right'), (14.8, 1.6, 'up'), (21.5, 1.7, 'left'), (28.6, 1.7, 'right'),
      (34.7, 1.7, 'up'), (40.6, 1.7, 'left'), (49.3, 1.6, 'up'), (54.2, 1.7, 'right'), (63.9, 1.7, 'left')]
for k, (tt, dd, d) in enumerate(TR):
    w = sfx_whoosh(dd * 1.1, 120, 2600)
    n = w.shape[-1]
    pn = np.linspace(-0.6, 0.6, n) * (-1 if d == 'left' else 1 if d == 'right' else 0.3)
    st = np.array([w * np.cos((pn + 1) * np.pi / 4) * 1.414, w * np.sin((pn + 1) * np.pi / 4) * 1.414])
    place(sfx, st, tt, 0.30)
    place(sfx, sfx_shimmer(1.4, [1175, 1319, 1568][k % 3]), tt + dd * 0.55, 0.08)
# word accents
for tt, p in [(0.42, 1.0), (4.33, 0.7), (5.02, 1.1), (8.58, 1.0), (11.5, 0.8), (31.36, 0.8), (35.36, 1.0), (42.94, 1.1), (49.98, 0.9), (53.24, 1.1), (64.88, 0.9)]:
    place(sfx, sfx_tok(p), tt, 0.35)
# stop jolt
place(sfx, sfx_whoosh(0.22, 1200, 7000), 4.12, 0.35, 0.3)
place(sfx, sfx_boom(0.8), 4.33 + 0.2, 0.45)
place(sfx, sfx_tok(0.55), 4.33 + 0.2, 0.5)
# gold numbers
place(sfx, sfx_shimmer(1.2, 1175), 6.3, 0.22)
# strike
place(sfx, sfx_brush(0.3), 14.6, 0.55, -0.2)
place(sfx, sfx_scratch(0.35), 14.62, 0.35)
# stamps: brush + ink hits
for k, tt in enumerate([17.6, 18.42, 19.66, 20.44]):
    place(sfx, sfx_brush(0.32), tt - 0.02, 0.45, [-.3, .3, -.2, .2][k])
    place(sfx, sfx_drop(0.8 + 0.1 * k), tt + 0.05, 0.35)
# sheens
for tt in [22.5, 27.0, 43.2, 58.5]:
    place(sfx, sfx_shimmer(1.4), tt + 0.1, 0.2)
place(sfx, sfx_whoosh(1.2, 200, 2500), 22.0, 0.25)
# dissolve
place(sfx, sfx_crackle(0.9), 34.95, 0.45)
# flow
place(sfx, sfx_trickle(1.6), 39.9, 0.4)
# punch into teardrop
place(sfx, sfx_whoosh(0.8, 200, 9000), 45.25, 0.55)
place(sfx, sfx_shimmer(2.2, 2093), 46.05, 0.35)
place(sfx, sfx_scratch(2.6), 46.86, 0.12, -0.2)
# kw3
place(sfx, sfx_glass(2637), 55.38, 0.35, 0.4)
for r in range(3): place(sfx, sfx_drop(0.6 - r * 0.1) * 0.7, 56.2 + r * 0.18, 0.35, -0.3 + r * 0.3)
for r in range(4): place(sfx, sfx_tok(1.3 + r * 0.1), 56.9 + r * 0.08, 0.3 * (1 - r * 0.2), [-0.6, 0.6, -0.3, 0.3][r])
# path + emblem
place(sfx, sfx_whoosh(1.2, 200, 2500), 60.9, 0.3)
place(sfx, sfx_shimmer(1.6, 1568), 65.1, 0.25)
place(sfx, sfx_whoosh(0.6, 300, 6000), 67.9, 0.3)

# ======================= mix =======================
mus = reverb(mus, 0.28, big=True)
sfx = reverb(sfx, 0.18)

a = subprocess.run(['ffmpeg', '-v', 'error', '-i', '/root/in/narr.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
v = np.frombuffer(a, np.float32).astype(np.float64)
voice = np.zeros(N); i0 = T(0); n = min(N - i0, len(v)); voice[i0:i0 + n] = v[:n]
voice = voice / np.abs(voice).max() * 0.85
# light voice polish: high-pass rumble, gentle presence
voice = hp(voice, 70)
# ducking envelope
env = np.abs(voice)
k = int(0.05 * SR)
env = np.convolve(env, np.ones(k) / k, mode='same')
env = np.maximum.accumulate(env[::-1])[::-1] * 0 + env
duck = 1 - 0.55 * np.clip(env / 0.08, 0, 1)
duck = np.convolve(duck, np.ones(int(0.15 * SR)) / int(0.15 * SR), mode='same')

mus = mus / (np.abs(mus).max() + 1e-9) * 0.5 * duck
sfx = sfx / (np.abs(sfx).max() + 1e-9) * 0.42
duck_sfx = 1 - 0.45 * np.clip(env / 0.08, 0, 1)
duck_sfx = np.convolve(duck_sfx, np.ones(int(0.12 * SR)) / int(0.12 * SR), mode='same')
sfx = sfx * duck_sfx   # voice always wins
mix = np.array([voice, voice]) + mus + sfx
lm = subprocess.run(['ffmpeg', '-v', 'error', '-i', '/root/in/logo_motion.mp4', '-vn', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
lm = np.frombuffer(lm, np.float32).reshape(-1, 2).T.astype(np.float64)
LOGO_AUDIO = lm
# end fade
mix[:, T(68.4):T(69.8)] *= np.linspace(1, 0, T(69.8) - T(68.4)) ** 2
mix[:, T(69.8):] = 0
i0 = T(68.2); n = min(N - i0, LOGO_AUDIO.shape[1]); mix[:, i0:i0 + n] += LOGO_AUDIO[:, :n]
mix = np.tanh(mix * 1.1) / np.tanh(1.1)
out = (np.clip(mix, -1, 1).T * 32767).astype(np.int16)
import wave
with wave.open('/root/out/mix_raw.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(out.tobytes())
print('done')
