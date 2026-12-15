import json, numpy as np, subprocess, os
SR = 48000; DUR = 208.6
N = int(SR * DUR)
rng = np.random.default_rng(7)
s = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'web', 'timing.js')).read(); S = json.loads(s[s.index('['):s.rindex(']') + 1])
SS = lambda i: S[i]['s']
SE = lambda i: S[i]['e']
def WT(i, k): return S[i]['w'][k][1]
sfx = np.zeros((N, 2))
def put(sig, t, g=1.0, pan=0.0):
    i = int(t * SR); j = min(N, i + len(sig))
    if i >= N: return
    l, r = np.sqrt(0.5 * (1 - pan)), np.sqrt(0.5 * (1 + pan))
    sfx[i:j, 0] += sig[:j - i] * g * l; sfx[i:j, 1] += sig[:j - i] * g * r
def env(n, a, d):
    e = np.ones(n); A = int(a * SR); e[:A] = np.linspace(0, 1, A) ** 2
    e *= np.exp(-np.arange(n) / (d * SR)); return e
def lp(x, k):  # one-pole lowpass with per-sample coefficient array
    y = np.zeros_like(x); acc = 0.0
    for i in range(len(x)): acc += k[i] * (x[i] - acc); y[i] = acc
    return y
def whoosh(d=0.75):
    n = int(d * SR); x = rng.standard_normal(n); u = np.linspace(0, 1, n)
    k = 0.02 + 0.25 * np.sin(np.pi * u) ** 2
    y = lp(x, k) - lp(x, k * 0.15); return y * np.sin(np.pi * u) ** 1.5 * 0.9
def tick(f=2400, d=0.05):
    n = int(d * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * f * t) * np.exp(-t / 0.012) * 0.5
def pop(f=520):
    n = int(0.18 * SR); t = np.arange(n) / SR; fr = f * (1 + 1.2 * np.exp(-t / 0.02))
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t / 0.05) * 0.55
def thump(f=55, d=0.9):
    n = int(d * SR); t = np.arange(n) / SR; fr = f * (1 + 2.5 * np.exp(-t / 0.04))
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t / 0.28) * 0.9
def crinkle(d):
    n = int(d * SR); x = np.zeros(n); idx = rng.integers(0, n, int(d * 260))
    x[idx] = rng.standard_normal(len(idx)); y = x - lp(x, np.full(n, 0.3))
    return np.convolve(y, np.exp(-np.arange(200) / 30), 'same') * 0.12 * np.sin(np.pi * np.linspace(0, 1, n)) ** 0.5
def shutter():
    n = int(0.16 * SR); x = rng.standard_normal(n); t = np.arange(n) / SR
    e = np.exp(-t / 0.01) + 0.7 * np.exp(-np.clip(t - 0.07, 0, None) / 0.012) * (t > 0.07)
    return (x - lp(x, np.full(n, 0.2))) * e * 0.35
def riser(d):
    n = int(d * SR); u = np.linspace(0, 1, n); x = rng.standard_normal(n)
    return (lp(x, 0.01 + 0.3 * u ** 2)) * u ** 2 * 0.8

tEsp = [w[1] for w in S[67]['w'] if 'especially' in w[0].lower()][0]
trans = [2.75, 11.6, 21.55, 58.7, 64.05, 73.95, 85.75, 135.45, 157.15, 159.7, 175.05, 180.0, tEsp - 2.45, tEsp - 0.1, 202.0]
for i, b in enumerate(trans): put(whoosh(), b - 0.38, 0.55, (-0.4 if i % 2 else 0.4))
put(riser(0.4), 0.05, 0.5); put(thump(48), 0.45, 0.9); put(whoosh(1.2), 0.3, 0.5)  # opening slice
put(thump(60), 1.6, 0.5)
for k in range(9): put(tick(2200), SS(5 + 2 * k) - 0.05, 0.5)
for k in range(9): put(pop(700 + k * 40), SS(23) + 0.15 + k * 0.09, 0.35, -0.5)
put(thump(52), WT(24, 4), 0.7)
for t in [SS(6), SS(20)]: put(shutter(), t + 0.5, 0.8)
put(pop(500), SS(8), 0.4); put(whoosh(0.5), SS(12), 0.3)
for i in range(12): put(tick(5200 + i * 50, 0.03), SS(14) - 0.2 + i * 0.11, 0.18, rng.uniform(-0.5, 0.5))
for t in [58.8, 157.2, 175.1]: put(thump(58), t + 0.4, 0.75); put(tick(1800), t + 0.5, 0.4)
for (n, t) in [(1, SS(27)), (2, SS(30)), (3, SS(34)), (4, SS(40)), (5, SS(45)), (6, SS(58))]: put(pop(620), t, 0.45)
t1o = WT(28, 0); put(crinkle(1.9), t1o + 0.2, 1.0, 0.3); put(whoosh(0.8), SS(29) + 2.4, 0.25, -0.3); put(crinkle(2.8), SS(29) + 0.3, 0.7, 0.4)
put(crinkle(5.0), WT(31, 0) + 0.2, 1.0, -0.2); put(whoosh(0.9), SE(32) + 0.2, 0.3, 0.5)
pt = [WT(37, 7) + 0.25, WT(37, 7) + 1.05, WT(37, 7) + 1.85, SS(44) + 0.3, SS(44) + 1.3, SS(44) + 2.3, SS(44) + 3.3]
for t in pt: put(thump(90, 0.3), t + 0.25, 0.35); put(tick(900, 0.06), t + 0.25, 0.2)
put(whoosh(1.3), [w[1] for w in S[37]['w'] if w[0] == 'air'][0], 0.35)
put(pop(380), SS(38), 0.5)
for i in range(8): put(pop(800 + i * 30), SS(42) - 0.2 + i * 0.38 + 0.3, 0.3, rng.uniform(-0.6, 0.6))
put(tick(3000), SS(48) + 1.2, 0.5)
for i in range(5): put(thump(70, 0.4), WT(54, i) + 0.35, 0.4); put(tick(1500), WT(54, i) + 0.35, 0.3)
tc = SS(61); put(riser(2.2), tc + 1.4, 0.25)
put(whoosh(1.2), SS(62) - 0.1, 0.4); put(thump(50), SS(62) + 1.75, 0.8)
put(whoosh(0.9), 180.9, 0.35); put(thump(64), 182.4, 0.6)
for k in range(1, 4): put(pop(560 + k * 60), WT(66, k), 0.4)
put(thump(70, 0.5), tEsp - 2.45 + 1.5, 0.6)
for k in [4, 5, 7]: put(tick(2000), WT(68, k), 0.4)
put(riser(1.0), 204.4, 0.35); put(thump(46, 1.6), 205.4, 0.9); put(tick(2600), 206.0, 0.4)

# ambient pad: soft chords, slow
t = np.arange(N) / SR
chords = [[220.0, 277.18, 329.63, 415.3], [196.0, 246.94, 293.66, 369.99], [174.61, 220.0, 261.63, 349.23], [196.0, 246.94, 329.63, 392.0]]
pad = np.zeros(N); seglen = 13.0
for ci in range(int(DUR / seglen) + 1):
    ch = chords[ci % 4]; a = int(ci * seglen * SR); b = min(N, int((ci + 1) * seglen * SR + 3 * SR))
    if a >= N: break
    tt = np.arange(b - a) / SR; e = np.minimum(1, tt / 3.0) * np.minimum(1, (tt[-1] - tt) / 3.0)
    for f in ch:
        pad[a:b] += (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * f * 2.003 * tt) + 0.5 * np.sin(2 * np.pi * f * 0.5 * tt)) * e * 0.05
pad *= np.minimum(1, t / 2.5) * np.minimum(1, (DUR - t) / 3.0)
# duck pad under text-only section slightly brighter? keep constant
mus = np.stack([pad, np.roll(pad, 240)], 1) * 0.55
mix = sfx * 0.5 + mus
mix = np.clip(mix, -1, 1)
(mix * 32767).astype(np.int16).tofile('/tmp/fx.raw')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '/tmp/fx.raw', '/tmp/fx.wav'], check=True)
print('ok')
