# fit3: anatomically constrained hand mocap from MediaPipe (2D + world landmarks)
# root = forearm (lowerarm02 bone), wrist = 2-DOF joint with ROM, fingers with ROM + DIP/PIP coupling,
# inter-finger synergy, functional-grasp prior, pinch contact, robust 2D loss, temporal prior, sequence smoothing.
# usage: python3 fit3.py VID TRACK_DIR OUT.json
import json, sys, numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Rot, Slerp
from scipy.ndimage import gaussian_filter1d, median_filter
vid, TD, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
SIDES = sys.argv[4] if len(sys.argv) > 4 else 'LR'
RIG = json.load(open('rig.json')); ELB = json.load(open('elbow.json'))[vid]
Ta = json.load(open(f'{TD}/t{vid}.json')); Tb = json.load(open(f'{TD}/c{vid}.json'))
W, H, fps = Ta['w'], Ta['h'], Ta['fps']; N = len(Ta['frames'])
f = (W / 2) / np.tan(np.radians(65) / 2)
D2R = np.pi / 180
import os
DMED = float(os.environ.get('DMED', '0.39'))
# ---------------- hand identity (same rules as v2) ----------------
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
        g['spread'] = float(np.mean(np.std([np.array(c['img'])[:, :2] * [W, H] for c in g['all']], 0))) if g['n'] > 1 else 8.0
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
    G = cands(i); opts = [None] + list(range(len(G))); bestc = 1e9; bestp = (None, None)
    for a in opts:
        for b in opts:
            if a is not None and a == b: continue
            if a is not None and b is not None and np.linalg.norm(G[a]['P'][[0, 5, 9, 13, 17]].mean(0) - G[b]['P'][[0, 5, 9, 13, 17]].mean(0)) < 90: continue
            c = 0
            for s, k in (('L', a), ('R', b)):
                lp = last[s] if i - lastI[s] < 15 else None
                c += 170 if k is None else side_cost(G[k], s, lp)
            if c < bestc: bestc = c; bestp = (a, b)
    for s, k in zip('LR', bestp):
        if k is not None:
            sel[s][i] = G[k]; last[s] = G[k]['P'][[0, 5, 9, 13, 17]].mean(0); lastI[s] = i
# ---------------- skeleton ----------------
LM = {0: ('wrist', 'h'), 1: ('finger1-1', 'h'), 2: ('finger1-2', 'h'), 3: ('finger1-3', 'h'), 4: ('finger1-3', 't')}
for fi, b in zip(range(2, 6), [5, 9, 13, 17]):
    LM[b] = (f'finger{fi}-1', 'h'); LM[b + 1] = (f'finger{fi}-2', 'h'); LM[b + 2] = (f'finger{fi}-3', 'h'); LM[b + 3] = (f'finger{fi}-3', 't')
ORDER = ['wrist', 'metacarpal1', 'metacarpal2', 'metacarpal3', 'metacarpal4', 'finger1-1', 'finger1-2', 'finger1-3'] + \
        [f'finger{i}-{j}' for i in range(2, 6) for j in (1, 2, 3)]
PAR = {'metacarpal1': 'wrist', 'metacarpal2': 'wrist', 'metacarpal3': 'wrist', 'metacarpal4': 'wrist', 'finger1-1': 'wrist'}
for i, m in zip(range(2, 6), range(1, 5)):
    PAR[f'finger{i}-1'] = f'metacarpal{m}'; PAR[f'finger{i}-2'] = f'finger{i}-1'; PAR[f'finger{i}-3'] = f'finger{i}-2'
PAR['finger1-2'] = 'finger1-1'; PAR['finger1-3'] = 'finger1-2'
BONES = [(0, 1), (1, 2), (2, 3), (3, 4), (0, 5), (5, 6), (6, 7), (7, 8), (0, 9), (9, 10), (10, 11), (11, 12),
         (0, 13), (13, 14), (14, 15), (15, 16), (0, 17), (17, 18), (18, 19), (19, 20), (5, 17)]
# finger DOFs: + X = flexion (both hands), Z = abduction
JD = [('finger1-1', 'X'), ('finger1-1', 'Y'), ('finger1-1', 'Z'), ('finger1-2', 'X'), ('finger1-2', 'Z'), ('finger1-3', 'X')]
for i in range(2, 6): JD += [(f'finger{i}-1', 'X'), (f'finger{i}-1', 'Z'), (f'finger{i}-2', 'X'), (f'finger{i}-3', 'X')]
JD += [('metacarpal3', 'X'), ('metacarpal4', 'X')]
JI = {j: k for k, j in enumerate(JD)}
# ---- anatomical ROM (degrees; see research/NATURAL_HAND_MOTION.md) ----
LIM = {('finger1-1', 'X'): (-30, 50), ('finger1-1', 'Y'): (-35, 35), ('finger1-1', 'Z'): (-40, 40),   # thumb CMC (rig rest is opposed-ish)
       ('finger1-2', 'X'): (-10, 60), ('finger1-2', 'Z'): (-10, 10),                                    # thumb MCP
       ('finger1-3', 'X'): (-15, 80),                                                                   # thumb IP
       ('metacarpal3', 'X'): (0, 10), ('metacarpal4', 'X'): (0, 15)}                                   # palm arch (ring/little CMC)
ABD = {2: (-20, 15), 3: (-12, 12), 4: (-15, 15), 5: (-20, 25)}
for i in range(2, 6):
    LIM[(f'finger{i}-1', 'X')] = (-20, 90); LIM[(f'finger{i}-1', 'Z')] = ABD[i]
    LIM[(f'finger{i}-2', 'X')] = (0, 105); LIM[(f'finger{i}-3', 'X')] = (-10, 75)
NR = 8   # forearm rotvec(3) t(3) wrist flex, wrist dev
WFLEX = (-55, 60); WDEV = (-25, 25)   # extension<0<flexion ; functional ADL ~ 40/40 (Ryu 1991)
lo = np.r_[[-50] * 3, -2, -2, -0.50, WFLEX[0] * D2R, WDEV[0] * D2R, [LIM[j][0] * D2R for j in JD]]
hi = np.r_[[50] * 3, 2, 2, -0.28, WFLEX[1] * D2R, WDEV[1] * D2R, [LIM[j][1] * D2R for j in JD]]
# functional-grasp mean pose (deg) used as a weak prior instead of "relaxed 0.15 rad everywhere"
MU = np.zeros(len(JD))
for i in range(2, 6):
    MU[JI[(f'finger{i}-1', 'X')]] = [20, 25, 30, 35][i - 2] * D2R     # cascade index->little (Kapandji)
    MU[JI[(f'finger{i}-2', 'X')]] = [30, 35, 40, 45][i - 2] * D2R
    MU[JI[(f'finger{i}-3', 'X')]] = [15, 20, 20, 25][i - 2] * D2R
MU[JI[('finger1-3', 'X')]] = 15 * D2R; MU[JI[('finger1-2', 'X')]] = 10 * D2R
KDIP = {2: 0.60, 3: 0.75, 4: 0.60, 5: 0.80}   # DIP ~ k*PIP (Kim 2006 / PeerJ 2022 / Mentzel)
def axrot(ax, a):
    c, s = np.cos(a), np.sin(a)
    if ax == 'X': return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
    if ax == 'Y': return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
class Hand:
    def __init__(s, S):
        s.S = S; B = RIG[S]; s.sg = 1.0 if S == 'R' else -1.0
        s.M = {k: np.array(B[k + '.' + S]['M']) for k in ORDER + ['lowerarm02']}
        s.len = {k: B[k + '.' + S]['len'] for k in ORDER}
        s.rel = {k: np.linalg.inv(s.M[PAR[k]]) @ s.M[k] for k in ORDER if k != 'wrist'}
        s.relW = (np.linalg.inv(s.M['lowerarm02']) @ s.M['wrist'])[:3, :3]
    def wrist_R(s, x):
        Rf = Rot.from_rotvec(x[:3]).as_matrix()
        return Rf, Rf @ s.relW @ axrot('Z', s.sg * x[6]) @ axrot('X', x[7])
    def fk(s, x, scale):
        Rf, Rw = s.wrist_R(x)
        G = np.eye(4); G[:3, :3] = Rw * scale; G[:3, 3] = x[3:6]
        R = {}
        for (b, ax), a in zip(JD, x[NR:]): R[b] = R.get(b, np.eye(3)) @ axrot(ax, a)
        Mw = {'wrist': G}
        for k in ORDER[1:]:
            T = np.eye(4); T[:3, :3] = R.get(k, np.eye(3)); Mw[k] = Mw[PAR[k]] @ s.rel[k] @ T
        pts = np.zeros((21, 3))
        for j, (b, ht) in LM.items():
            m = Mw[b]; pts[j] = m[:3, 3] if ht == 'h' else (m @ np.array([0, s.len[b], 0, 1]))[:3]
        return pts, Rf
def proj(p): return np.stack([W / 2 + f * p[:, 0] / -p[:, 2], H / 2 - f * p[:, 1] / -p[:, 2]], 1)
def robust(r, c):   # pseudo-Huber (soft_l1) applied to 2D only
    return np.sign(r) * np.sqrt(2 * (np.sqrt(1 + (r / c) ** 2) - 1)) * c
WJ = np.ones(21); WJ[1] = 0.3; WJ[[4, 8, 12, 16, 20]] = 0.8
def ang(x, b, ax): return x[NR + JI[(b, ax)]]
def priors(x):
    r = []
    for i in range(2, 6):   # DIP-PIP coupling (soft: allows DIP hyperextension in pinch with cost)
        r.append((ang(x, f'finger{i}-3', 'X') - KDIP[i] * ang(x, f'finger{i}-2', 'X')) * 14)
        r.append((ang(x, f'finger{i}-2', 'X') - 1.1 * ang(x, f'finger{i}-1', 'X') - 10 * D2R) * 2.5)   # weak MCP-PIP synergy
    m = [ang(x, f'finger{i}-1', 'X') for i in range(2, 6)]; p = [ang(x, f'finger{i}-2', 'X') for i in range(2, 6)]
    r += [(m[2] - m[3]) * 9, (p[2] - p[3]) * 7, (m[1] - m[2]) * 5, (p[1] - p[2]) * 4]   # ring~little, middle~ring enslaving (Hager-Ross & Schieber 2000)
    ab = [ang(x, f'finger{i}-1', 'Z') for i in range(2, 6)]
    r += [(ab[k] - ab[k + 1]) * 3 for k in range(3)]   # fan spreads together
    r.append(ang(x, 'finger1-3', 'X') - 0.5 * ang(x, 'finger1-2', 'X'))   # thumb IP~MCP
    r.append((x[NR:] - MU) * 1.6)
    r.append([(x[6] + 15 * D2R) * 4, x[7] * 4])   # wrist: functional ~15 deg extension, neutral deviation
    return np.concatenate([np.atleast_1d(np.asarray(v, float)) for v in r])
def fit_side(S):
    hd = Hand(S); E = np.array(ELB[S], float)
    X = np.zeros((N, len(lo))); ok = np.zeros(N, bool); err = np.full(N, np.nan)
    def init(g, scale):
        P2 = g['P']; Wd = np.array(g['Wd']) * [1, -1, -1]
        x0 = np.zeros(len(lo)); x0[NR:] = MU; x0[6] = -15 * D2R
        y = Wd[9] - Wd[0]; y /= np.linalg.norm(y); xr = (Wd[17] - Wd[5]) if S == 'R' else (Wd[5] - Wd[17])
        xa = xr - y * (xr @ y); xa /= np.linalg.norm(xa); z = np.cross(xa, y)
        Rw = np.stack([xa, y, z], 1)   # wrist bone frame (approx), back out forearm
        _, Rw0 = hd.wrist_R(np.r_[0, 0, 0, 0, 0, 0, x0[6], 0])
        x0[:3] = Rot.from_matrix(Rw @ Rw0.T).as_rotvec()
        Lw = np.linalg.norm(Wd[9] - Wd[0]); Li = np.linalg.norm(P2[9] - P2[0]); d = f * Lw / max(Li, 1) * scale
        x0[3:6] = [(P2[0, 0] - W / 2) / f * d, -(P2[0, 1] - H / 2) / f * d, -d]
        return x0
    def resid(x, g, xp, scale, w3=1.0, anc=None, dz=None):
        pts, Rf = hd.fk(x, scale); P2 = proj(pts)
        r = [robust(((P2 - g['P']) * WJ[:, None]).ravel(), 6.0)]
        Wd = np.array(g['Wd']) * [1, -1, -1]
        a = pts[[j for _, j in BONES]] - pts[[i for i, _ in BONES]]; b = Wd[[j for _, j in BONES]] - Wd[[i for i, _ in BONES]]
        a /= np.linalg.norm(a, axis=1, keepdims=True); b /= np.linalg.norm(b, axis=1, keepdims=True) + 1e-9
        r.append((a - b).ravel() * 9 * w3)   # 3D bone directions from MediaPipe world landmarks (depth cue)
        # forearm: from wrist toward the arm's entry point, elbow lower (further from camera)
        fy = -Rf[:, 1]; e2 = E - P2[0]; e2 /= np.linalg.norm(e2) + 1e-9
        u = np.array([fy[0], -fy[1]]); un = np.linalg.norm(u) + 1e-9
        cs = (u / un) @ e2; r.append([max(0.0, 0.64 - cs) * 40]); r.append([(fy[2] + 0.3) * 10])   # forearm within ~50 deg of entry direction
        # pinch contact: if thumb tip and index tip touch in 2D, make them touch in 3D (~8 mm apart: foil/lid edge)
        pl = np.linalg.norm(g['P'][9] - g['P'][0])
        for t2 in (8, 12):
            d2 = np.linalg.norm(g['P'][4] - g['P'][t2])
            if d2 < 0.22 * pl: r.append([(np.linalg.norm(pts[4] - pts[t2]) - 0.009) * 600 * (1 - d2 / (0.22 * pl))])
        r.append(priors(x))
        if xp is not None:
            r += [(x[:3] - xp[:3]) * 30, (x[3:6] - xp[3:6]) * 300, (x[6:8] - xp[6:8]) * 20, (x[NR:] - xp[NR:]) * 10]
        if anc is not None:
            r += [(x[:3] - anc[:3]) * 12, (x[6:8] - anc[6:8]) * 8, (x[NR:] - anc[NR:]) * 5]
        if dz is not None: r.append([(x[5] - dz) * 150])
        r.append([(x[5] + DMED) * 60])   # tabletop workspace: hands stay within a few cm of the scene's median depth
        return np.concatenate(r)
    # scale of this person's hand vs the rig
    scs = []
    for i in range(0, N, 6):
        g = sel[S][i]
        if g is None: continue
        x0 = np.clip(init(g, 1.0), lo + 1e-6, hi - 1e-6)
        rr = least_squares(lambda z: resid(z[:-1], g, None, z[-1], 0.5), np.r_[x0, 1.0], bounds=(np.r_[lo, 0.75], np.r_[hi, 1.35]), max_nfev=150)
        if np.sqrt(np.mean(rr.fun[:42] ** 2)) < 6: scs.append(rr.x[-1])
    scale = float(np.median(scs)) if scs else 1.0
    import os
    if os.environ.get('FIXSCALE'): scale = float(os.environ['FIXSCALE'])   # same person: both hands share one scale
    print(vid, S, 'scale', round(scale, 3), len(scs), flush=True)
    xprev = None; lastok = -99
    for i in range(N):
        g = sel[S][i]
        if g is None: continue
        if xprev is not None and i - lastok > 8: xprev = None
        tries = [np.clip(xprev, lo + 1e-6, hi - 1e-6)] if xprev is not None else []
        x0 = np.clip(init(g, scale), lo + 1e-6, hi - 1e-6); tries.append(x0)
        best = None
        for xt in tries:
            rr = least_squares(resid, xt, args=(g, xprev, scale), bounds=(lo, hi), max_nfev=250, x_scale='jac')
            e = np.sqrt(np.mean(((proj(hd.fk(rr.x, scale)[0]) - g['P'])) ** 2))
            if best is None or e + rr.cost * 1e-4 < best[0]: best = (e, rr)
        e, rr = best; X[i] = rr.x; err[i] = e; ok[i] = e < 12
        if ok[i]: xprev = rr.x; lastok = i
        if i % 100 == 0: print(vid, S, i, round(e, 1), flush=True)
    print(vid, S, 'pass1 ok', ok.sum(), '/', N, 'median px err', np.nanmedian(err).round(2), flush=True)
    # pass 2: depth prior from the hand's smoothed depth track + anchor to the smoothed pass-1 sequence (forward/backward consistency)
    idx = np.arange(N)
    if ok.sum() > 10:
        Y = postprocess(X, ok); dz = np.interp(idx, idx[ok], median_filter(X[ok, 5], 31, mode='nearest'))
        for i in range(N):
            g = sel[S][i]
            if g is None: continue
            xp = X[i - 1] if i > 0 and ok[i - 1] else None
            rr = least_squares(resid, np.clip(Y[i], lo + 1e-6, hi - 1e-6), args=(g, xp, scale, 1.0, Y[i], dz[i]), bounds=(lo, hi), max_nfev=200, x_scale='jac')
            e = np.sqrt(np.mean(((proj(hd.fk(rr.x, scale)[0]) - g['P'])) ** 2))
            if e < 14 or not ok[i]: X[i] = rr.x; err[i] = e; ok[i] = e < 14
    print(vid, S, 'ok', ok.sum(), '/', N, 'median px err', np.nanmedian(err).round(2), flush=True)
    return X, ok, err, scale
def postprocess(X, ok):
    idx = np.arange(N); okI = idx[ok]; Y = X.copy()
    if len(okI) < 2: return Y
    for c in range(3, X.shape[1]):
        v = X[okI, c]; m = median_filter(v, 7, mode='nearest'); mad = median_filter(np.abs(v - m), 7, mode='nearest') + 1e-3
        v = np.where(np.abs(v - m) > 3 * 1.4826 * mad, m, v)   # Hampel outlier rejection
        Y[:, c] = np.interp(idx, okI, v)
    sl = Slerp(okI, Rot.from_rotvec(X[okI, :3])); Y[:, :3] = sl(np.clip(idx, okI[0], okI[-1])).as_rotvec()
    # smoothing bandwidth: fingers ~4-5 Hz, wrist ~3 Hz, forearm ~1.5 Hz (voluntary hand motion < ~8 Hz)
    Y[:, NR:] = gaussian_filter1d(Y[:, NR:], 1.2, axis=0); Y[:, 6:8] = gaussian_filter1d(Y[:, 6:8], 2.0, axis=0)
    Y[:, 3:6] = gaussian_filter1d(Y[:, 3:6], 1.5, axis=0)
    q = Rot.from_rotvec(Y[:, :3]).as_quat()
    for i in range(1, N):
        if q[i] @ q[i - 1] < 0: q[i] = -q[i]
    q = gaussian_filter1d(q, 3.0, axis=0); Y[:, :3] = Rot.from_quat(q / np.linalg.norm(q, axis=1)[:, None]).as_rotvec()
    return Y
out = {'N': N, 'fps': fps, 'W': W, 'H': H, 'f': f, 'JD': JD, 'NR': NR, 'layout': 'x[0:3]=forearm(lowerarm02) world rotvec, x[3:6]=wrist pos (camera, m), x[6]=wrist flex(+)/ext(-) rad, x[7]=wrist dev rad, x[8:]=JD angles rad'}
for S in SIDES:
    X, ok, err, sc = fit_side(S)
    Y = postprocess(X, ok)
    out[S] = {'x': Y.tolist(), 'raw': X.tolist(), 'ok': ok.tolist(), 'err': np.nan_to_num(err, nan=-1).tolist(), 'scale': sc,
              'P2': [None if g is None else g['P'].tolist() for g in sel[S]]}
json.dump(out, open(OUT, 'w'))
print('saved', OUT)
