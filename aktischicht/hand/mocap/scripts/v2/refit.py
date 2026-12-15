# select hand identities, then fit the rig's FK to MediaPipe 2D landmarks (exact reprojection) per frame
import json, sys, numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Rot
vid = sys.argv[1]
RIG = json.load(open('rig.json'))
Ta = json.load(open(f'/home/claude/work/track/t{vid}.json')); Tb = json.load(open(f't{vid}.json'))
W, H, fps = Ta['w'], Ta['h'], Ta['fps']; N = len(Ta['frames'])
f = (W / 2) / np.tan(np.radians(65) / 2)
# ---------- candidates ----------
def cands(i):
    C = [dict(h, src='v') for h in Ta['frames'][i]] + [dict(h, src='c') for h in Tb['frames'][i]]
    out = []
    for c in C:
        P = np.array(c['img'])[:, :2] * [W, H]
        for g in out:
            if np.mean(np.linalg.norm(g['P'] - P, axis=1)) < 30: g['all'].append(c); break
        else: out.append({'P': P, 'all': [c]})
    for g in out:
        g['P'] = np.median([np.array(c['img'])[:, :2] * [W, H] for c in g['all']], 0)
        g['Wd'] = np.median([c['world'] for c in g['all']], 0); g['n'] = len(g['all'])
    return out
EXP = {'L': np.array([1.0, -0.1]), 'R': np.array([-0.15, -1.0])}
def side_cost(g, s, last):
    P = g['P']; d = P[9] - P[0]; d = d / (np.linalg.norm(d) + 1e-6)
    e = EXP[s] / np.linalg.norm(EXP[s]); ang = np.degrees(np.arccos(np.clip(d @ e, -1, 1)))
    c = max(0, ang - 70) * 2.0
    cen = P[[0, 5, 9, 13, 17]].mean(0)
    if last is not None: c += np.linalg.norm(cen - last) * 0.6
    else:
        wx, wy = P[0, 0] / W, P[0, 1] / H
        c += 40 + (150 * wx + 80 * wy if s == 'L' else 150 * (1 - wy))
    size = np.linalg.norm(P[9] - P[0])
    if size < 25 or size > 260: c += 500
    return c - 8 * min(g['n'], 4)
sel = {'L': [None] * N, 'R': [None] * N}; last = {'L': None, 'R': None}; lastI = {'L': -99, 'R': -99}
for i in range(N):
    G = cands(i)
    best = (0, {})
    import itertools
    opts = [None] + list(range(len(G)))
    bestc = 1e9; bestp = (None, None)
    for a in opts:
        for b in opts:
            if a is not None and a == b: continue
            if a is not None and b is not None and np.linalg.norm(G[a]['P'][[0,5,9,13,17]].mean(0) - G[b]['P'][[0,5,9,13,17]].mean(0)) < 90: continue
            c = 0
            for s, k in (('L', a), ('R', b)):
                lp = last[s] if i - lastI[s] < 15 else None
                c += 170 if k is None else side_cost(G[k], s, lp)
            if c < bestc: bestc = c; bestp = (a, b)
    for s, k in zip('LR', bestp):
        if k is not None:
            sel[s][i] = G[k]; last[s] = G[k]['P'][[0, 5, 9, 13, 17]].mean(0); lastI[s] = i
# ---------- FK model ----------
LM = {0: ('wrist', 'h'), 1: ('finger1-1', 'h'), 2: ('finger1-2', 'h'), 3: ('finger1-3', 'h'), 4: ('finger1-3', 't')}
for fi, b in zip(range(2, 6), [5, 9, 13, 17]):
    LM[b] = (f'finger{fi}-1', 'h'); LM[b + 1] = (f'finger{fi}-2', 'h'); LM[b + 2] = (f'finger{fi}-3', 'h'); LM[b + 3] = (f'finger{fi}-3', 't')
ORDER = ['wrist', 'metacarpal1', 'metacarpal2', 'metacarpal3', 'metacarpal4', 'finger1-1', 'finger1-2', 'finger1-3'] + \
        [f'finger{i}-{j}' for i in range(2, 6) for j in (1, 2, 3)]
PAR = {'metacarpal1': 'wrist', 'metacarpal2': 'wrist', 'metacarpal3': 'wrist', 'metacarpal4': 'wrist', 'finger1-1': 'wrist'}
for i, m in zip(range(2, 6), range(1, 5)):
    PAR[f'finger{i}-1'] = f'metacarpal{m}'; PAR[f'finger{i}-2'] = f'finger{i}-1'; PAR[f'finger{i}-3'] = f'finger{i}-2'
PAR['finger1-2'] = 'finger1-1'; PAR['finger1-3'] = 'finger1-2'
# param layout: 0:3 rotvec, 3:6 t, then joint angles
JD = []   # (bone, axis)
JD += [('finger1-1', 'X'), ('finger1-1', 'Y'), ('finger1-1', 'Z'), ('finger1-2', 'X'), ('finger1-2', 'Z'), ('finger1-3', 'X')]
for i in range(2, 6): JD += [(f'finger{i}-1', 'X'), (f'finger{i}-1', 'Z'), (f'finger{i}-2', 'X'), (f'finger{i}-3', 'X')]
JD += [('metacarpal3', 'X'), ('metacarpal4', 'X')]
D2R = np.pi / 180
LIM = {('finger1-1', 'X'): (-50, 60), ('finger1-1', 'Y'): (-50, 50), ('finger1-1', 'Z'): (-50, 50), ('finger1-2', 'X'): (-20, 80),
       ('finger1-2', 'Z'): (-25, 25), ('finger1-3', 'X'): (-30, 90), ('metacarpal3', 'X'): (-3, 12), ('metacarpal4', 'X'): (-3, 18)}
for i in range(2, 6):
    LIM[(f'finger{i}-1', 'X')] = (-25, 95); LIM[(f'finger{i}-1', 'Z')] = (-25, 25); LIM[(f'finger{i}-2', 'X')] = (-5, 110); LIM[(f'finger{i}-3', 'X')] = (-8, 85)
lo = np.array([-50, -50, -50, -2, -2, -2] + [LIM[j][0] * D2R for j in JD]); hi = np.array([50, 50, 50, 2, 2, 2] + [LIM[j][1] * D2R for j in JD])
lo[5], hi[5] = -0.50, -0.28
def axrot(ax, a):
    c, s = np.cos(a), np.sin(a)
    if ax == 'X': return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
    if ax == 'Y': return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
class Hand:
    def __init__(s, S):
        s.S = S; B = RIG[S]
        s.M = {k: np.array(B[k + '.' + S]['M']) for k in ORDER}
        s.len = {k: B[k + '.' + S]['len'] for k in ORDER}
        s.rel = {k: np.linalg.inv(s.M[PAR[k]]) @ s.M[k] for k in ORDER if k != 'wrist'}
    def local(s, x):
        R = {}
        for (b, ax), a in zip(JD, x[6:]):
            R[b] = R.get(b, np.eye(3)) @ axrot(ax, a)
        return R
    def fk(s, x, scale):
        R = s.local(x); P = {}
        G = np.eye(4); G[:3, :3] = Rot.from_rotvec(x[:3]).as_matrix(); G[:3, 3] = x[3:6]
        S4 = np.diag([scale, scale, scale, 1.0])
        Mw = {'wrist': G @ S4}
        for k in ORDER[1:]:
            T = np.eye(4); T[:3, :3] = R.get(k, np.eye(3))
            Mw[k] = Mw[PAR[k]] @ s.rel[k] @ T
        pts = np.zeros((21, 3))
        for j, (b, ht) in LM.items():
            m = Mw[b]; pts[j] = m[:3, 3] if ht == 'h' else (m @ np.array([0, s.len[b], 0, 1]))[:3]
        return pts, R
def proj(p): return np.stack([W / 2 + f * p[:, 0] / -p[:, 2], H / 2 - f * p[:, 1] / -p[:, 2]], 1)
WJ = np.ones(21); WJ[1] = 0.3; WJ[[4, 8, 12, 16, 20]] = 0.8
def fit_side(S):
    hd = Hand(S); res = {'x': np.zeros((N, 6 + len(JD))), 'ok': np.zeros(N, bool), 'err': np.full(N, np.nan)}
    obs = sel[S]; xprev = None; scale = 1.0
    # palm-based initial guess
    def init(g, scale):
        P2 = g['P']; Wd = np.array(g['Wd']) * [1, -1, -1]
        x0 = np.zeros(6 + len(JD)); x0[6:] = np.clip(0.2, lo[6:], hi[6:])
        # orientation from world landmarks (camera-aligned)
        y = Wd[9] - Wd[0]; y /= np.linalg.norm(y); xr = (Wd[17] - Wd[5]) if S == 'R' else (Wd[5] - Wd[17])
        xa = xr - y * (xr @ y); xa /= np.linalg.norm(xa); z = np.cross(xa, y)
        x0[:3] = Rot.from_matrix(np.stack([xa, y, z], 1)).as_rotvec()
        Lw = np.linalg.norm(Wd[9] - Wd[0]); Li = np.linalg.norm(P2[9] - P2[0]); d = f * Lw / max(Li, 1) * scale
        x0[3:6] = [(P2[0, 0] - W / 2) / f * d, -(P2[0, 1] - H / 2) / f * d, -d]
        return x0
    def resid(x, g, xp, scale, wprior):
        pts, _ = hd.fk(x, scale)
        r = [((proj(pts) - g['P']) * WJ[:, None]).ravel()]
        Wd = np.array(g['Wd']) * [1, -1, -1]; rel = (pts - pts[0]) / scale - (Wd - Wd[0])
        r.append(rel.ravel() * 120 * wprior)
        if xp is not None:
            r.append((x[:3] - xp[:3]) * 40); r.append((x[3:6] - xp[3:6]) * 300); r.append((x[6:] - xp[6:]) * 12)
        r.append((x[6:] - 0.15) * 3)   # mild relaxed-pose prior
        return np.concatenate(r)
    # pass 1: estimate hand scale (rig vs this person) on good frames
    scales = []
    for i in range(0, N, 5):
        g = obs[i]
        if g is None: continue
        x0 = np.clip(init(g, 1.0), lo + 1e-6, hi - 1e-6); xs = np.concatenate([x0, [1.0]])
        r = least_squares(lambda z: resid(z[:-1], g, None, z[-1], 0.3), xs, bounds=(np.r_[lo, 0.7], np.r_[hi, 1.4]), max_nfev=200)
        if np.sqrt(np.mean(r.fun[:42] ** 2)) < 8: scales.append(r.x[-1])
    scale = float(np.median(scales)) if scales else 1.0
    print(S, 'scale', round(scale, 3), 'from', len(scales))
    for i in range(N):
        g = obs[i]
        if g is None: xprev = None if (xprev is not None and i - lastok > 10) else xprev; continue
        x0 = np.clip(xprev.copy() if xprev is not None else init(g, scale), lo + 1e-6, hi - 1e-6)
        best = None
        tries = [x0] if xprev is not None else [x0]
        if xprev is None:
            xf = x0.copy(); xf[:3] = (Rot.from_rotvec(x0[:3]) * Rot.from_euler('y', 180, degrees=True)).as_rotvec(); tries.append(xf)
        for xt in tries:
            r = least_squares(resid, np.clip(xt, lo, hi), args=(g, xprev, scale, 1.0), bounds=(lo, hi), max_nfev=300)
            if best is None or r.cost < best.cost: best = r
        e = np.sqrt(np.mean((best.fun[:42] / np.repeat(WJ, 2)) ** 2))
        res['x'][i] = best.x; res['err'][i] = e; res['ok'][i] = e < 14
        if res['ok'][i]: xprev = best.x; lastok = i
    res['scale'] = scale
    print(S, 'ok', res['ok'].sum(), '/', N, 'err med', np.nanmedian(res['err']).round(2))
    return res

import copy
D = json.load(open(f'fit{vid}.json'))
for S in 'LR':
    hd = Hand(S); x = np.array(D[S]['x']); ok = np.array(D[S]['ok']); sc = D[S]['scale']
    d = -x[:, 5]; good = ok & (d < 0.45)
    idx = np.arange(N)
    if good.sum() < 5: continue
    from scipy.ndimage import median_filter
    tgt = np.interp(idx, idx[good], median_filter(d[good], 9))
    bad = [i for i in idx if sel[S][i] is not None and (not good[i])]
    print(S, 'refit', len(bad))
    for i in bad:
        g = sel[S][i]
        l2, h2 = lo.copy(), hi.copy(); l2[5] = -tgt[i] - 0.02; h2[5] = -tgt[i] + 0.02
        xp = x[i - 1] if i > 0 and (ok[i - 1]) else None
        x0 = x[i].copy() if ok[i] else (xp.copy() if xp is not None else np.zeros_like(x[i]))
        x0[3:6] *= tgt[i] / max(-x0[5], 1e-3) if x0[5] < 0 else 1
        if x0[5] >= 0: x0[3:6] = [(g['P'][0,0]-W/2)/f*tgt[i], -(g['P'][0,1]-H/2)/f*tgt[i], -tgt[i]]
        x0 = np.clip(x0, l2 + 1e-6, h2 - 1e-6)
        def resid(xx):
            pts, _ = hd.fk(xx, sc); r = [((proj(pts) - g['P']) * WJ[:, None]).ravel()]
            Wd = np.array(g['Wd']) * [1, -1, -1]; r.append(((pts - pts[0]) / sc - (Wd - Wd[0])).ravel() * 120)
            if xp is not None: r += [(xx[:3] - xp[:3]) * 40, (xx[6:] - xp[6:]) * 12]
            r.append((xx[6:] - 0.15) * 3); return np.concatenate(r)
        r = least_squares(resid, x0, bounds=(l2, h2), max_nfev=300)
        e = np.sqrt(np.mean((r.fun[:42] / np.repeat(WJ, 2)) ** 2))
        x[i] = r.x; ok[i] = e < 20; D[S]['err'][i] = float(e)
    D[S]['x'] = x.tolist(); D[S]['ok'] = ok.tolist()
    print(S, 'ok now', ok.sum())
json.dump(D, open(f'fit{vid}.json', 'w'))
