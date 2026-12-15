# merge WiLoR 3D joints into MediaPipe track files for fit3: world <- WiLoR camera-space joints; add WiLoR-only hands
import json, sys, numpy as np
from scipy.ndimage import gaussian_filter1d
sys.path.insert(0, '/home/user/scripts'); from wfk import *
v = sys.argv[1]
d = json.load(open(f'wl{v}.json')); T = json.load(open(f't{v}.json')); C = json.load(open(f'c{v}.json'))
W, H, FL = d['W'], d['H'], d['focal']; N = len(T['frames'])
cal = json.load(open('wcal.json')); Jr = mano_rest(np.array(cal['R0']), 1.0)
wl = [[dict(h, P3=hand_cam(h, Jr)) for h in fr] for fr in d['frames']]
for fr in wl:
    for h in fr: h['p2'] = proj(h['P3'], np.array(h['cam_t']), FL, W, H)
def match(P, fr):
    best = None
    for h in fr:
        dd = np.median(np.linalg.norm(h['p2'] - P, axis=1))
        c = np.linalg.norm(np.array(h['box']).reshape(2, 2).mean(0) - P.mean(0))
        if c < 90 and (best is None or dd < best[0]): best = (dd, h)
    return best
used = [set() for _ in range(N)]; off = {0: np.full((N, 2), np.nan), 1: np.full((N, 2), np.nan)}
nrep = 0
for TT in (T, C):
    for i, fr in enumerate(TT['frames']):
        for c in fr:
            P = np.array(c['img'])[:, :2] * [W, H]; m = match(P, wl[i])
            if m is None: continue
            h = m[1]; used[i].add(id(h)); c['world'] = h['P3'].tolist(); c['wilor'] = 1; nrep += 1
            if TT is T: off[h['right']][i] = (P - h['p2']).mean(0)
# WiLoR-only hands (e.g. under the foil): 2D = projection + temporally interpolated offset to MediaPipe
idx = np.arange(N); nadd = 0
for r in (0, 1):
    o = off[r]; ok = ~np.isnan(o[:, 0])
    if ok.sum() > 5: off[r] = np.stack([np.interp(idx, idx[ok], gaussian_filter1d(o[ok, k], 3)) for k in range(2)], 1)
    else: off[r] = np.zeros((N, 2))
for i in range(N):
    for h in wl[i]:
        if id(h) in used[i] or h['conf'] < 0.35: continue
        P = h['p2'] + off[h['right']][i]
        C['frames'][i].append({'label': 'Right' if h['right'] else 'Left', 'n': 1, 'img': np.c_[P / [W, H], np.zeros(21)].tolist(), 'world': h['P3'].tolist(), 'wilor': 2})
        nadd += 1
json.dump(T, open(f'aug/t{v}.json', 'w')); json.dump(C, open(f'aug/c{v}.json', 'w'))
print(v, 'world replaced', nrep, 'wilor-only hands added', nadd)
