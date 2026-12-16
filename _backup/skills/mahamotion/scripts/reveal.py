# paint-on reveal of element plates: every part separated and painted in progressively
import numpy as np, cv2, math
from functools import lru_cache
from lib import fbm, clamp01, c01

RW, RH = 480, 860          # reveal-field resolution (element space / 3)
SOFT = 0.07


@lru_cache(maxsize=24)
def parts(key, path):
    im = cv2.imread(path)
    im = cv2.resize(im, (RW, RH), interpolation=cv2.INTER_AREA)
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV).astype(np.float32)
    h, s, v = hsv[..., 0] * 2, hsv[..., 1] / 255, hsv[..., 2] / 255
    ink = (im.astype(np.float32).mean(-1) / 255) < 0.9
    rib = (s > 0.30) & (h > 55) & (h < 110) & (v < 0.75)
    rib = cv2.morphologyEx(rib.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    rib = cv2.dilate(rib, np.ones((7, 7), np.uint8))
    n, lab, st, cen = cv2.connectedComponentsWithStats(rib, 8)
    ribm = np.zeros_like(rib)
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] > 2500: ribm[lab == i] = 1
    art = (ink & (ribm == 0)).astype(np.uint8)
    grp = cv2.dilate(art, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
    n, lab, st, cen = cv2.connectedComponentsWithStats(grp, 8)
    # split big groups into chunks (k-means on positions) -> many separate parts
    L = np.zeros((RH, RW), np.int32); comps = []
    for i in range(1, n):
        a = st[i, cv2.CC_STAT_AREA]
        if a < 40: continue
        ys, xs = np.nonzero(lab == i)
        k = int(min(14, max(1, a // 9000)))
        if k > 1:
            pts = np.stack([xs, ys], 1).astype(np.float32)
            _, lb, cc = cv2.kmeans(pts, k, None, (cv2.TERM_CRITERIA_MAX_ITER, 12, 1.0), 2, cv2.KMEANS_PP_CENTERS)
            lb = lb[:, 0]
        else:
            lb = np.zeros(len(xs), np.int32); cc = np.array([[xs.mean(), ys.mean()]])
        for j in range(k):
            sel = lb == j
            if sel.sum() == 0: continue
            cid = len(comps) + 1
            L[ys[sel], xs[sel]] = cid
            cx, cy = cc[j]
            r = np.sqrt(((xs[sel] - cx) ** 2 + (ys[sel] - cy) ** 2)).max() + 4
            comps.append((cx / RW, cy / RH, r, sel.sum()))
    # every pixel gets nearest component (so washes/halos ride along)
    if comps:
        dist, near = None, None
        mask = (L == 0).astype(np.uint8)
        _, lbl = cv2.distanceTransformWithLabels(mask, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
        # map voronoi label -> component of seed pixel
        seedy, seedx = np.nonzero(mask == 0)
        lut = np.zeros(lbl.max() + 1, np.int32)
        lut[lbl[seedy, seedx]] = L[seedy, seedx]
        L = lut[lbl]
    # local field: normalised distance from component centre + organic noise
    yy, xx = np.mgrid[0:RH, 0:RW].astype(np.float32)
    nz = fbm(RW, RH, hash(key) % 997, octaves=5, base=6) * 0.16 + fbm(RW, RH, hash(key) % 991 + 3, octaves=3, base=70) * 0.05
    F = np.zeros((RH, RW), np.float32)
    C = np.array([(0, 0, 1, 0)] + comps, np.float32)
    cx = C[L, 0] * RW; cy = C[L, 1] * RH; rr = C[L, 2]
    F = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) / rr + nz
    # ribbon field: along its height (brush stroke), dry-brush streaks across
    streak = cv2.resize(fbm(RW, 24, hash(key) % 773, octaves=4, base=8), (RW, RH)) * 0.035
    Fr = yy / RH + streak + nz * 0.25
    return dict(L=L, F=F.astype(np.float32), comps=comps, rib=ribm.astype(np.float32), Fr=Fr.astype(np.float32))


def plan(p, key, path, cam, t_in, t_out, ribdir, anchors):
    """per-component start times: synced to camera passing over it, or to word anchors"""
    P = parts(key, path)
    ts = np.linspace(t_in, t_out, 60)
    cv = np.array([cam(t)['v'] for t in ts]); cu = np.array([cam(t)['u'] for t in ts])
    starts, durs = [0.0], [1.0]
    rng = np.random.default_rng(len(P['comps']))
    for (u, v, r, a) in P['comps']:
        d = np.abs(cv - v) * 1.0 + np.abs(cu - u) * 0.4
        tc = ts[int(np.argmin(d))] - 0.55
        tc = min(max(tc, t_in + 0.12), t_out - 1.4) + rng.random() * 0.25
        starts.append(tc); durs.append(0.55 + 0.6 * min(1, a / 15000))
    for (u, v, ta) in anchors:
        best = None
        for i, (cu_, cv_, r, a) in enumerate(P['comps']):
            d = (cu_ - u) ** 2 + (cv_ - v) ** 2
            if d < 0.006 and (best is None or d < best[0]): best = (d, i)
        for i, (cu_, cv_, r, a) in enumerate(P['comps']):
            if (cu_ - u) ** 2 + (cv_ - v) ** 2 < 0.006: starts[i + 1] = ta - 0.12 + ((cu_ - u) ** 2 + (cv_ - v) ** 2) * 20
    return dict(P=P, s=np.array(starts, np.float32), d=np.array(durs, np.float32), t_in=t_in, ribdir=ribdir)


def ease_paint(p):
    p = np.clip(p, 0, 1)
    return 1 - (1 - p) ** 3


def mask(pl, t):
    P = pl['P']
    prog = ease_paint((t - pl['s']) / pl['d']) * 1.35 - 0.05
    pr = prog[P['L']]
    m = clamp01((pr - P['F']) / SOFT)
    edge = np.clip(1 - np.abs(pr - P['F']) / 0.10, 0, 1) * (pr < 1.25)
    # ribbon brush stroke
    rp = ease_paint((t - pl['t_in'] - 0.05) / 1.25) * 1.15 - 0.05
    Fr = P['Fr'] if pl['ribdir'] > 0 else (1 - P['Fr'])
    mr = clamp01((rp - Fr) / 0.03)
    er = np.clip(1 - np.abs(rp - Fr) / 0.05, 0, 1) * (rp < 1.08)
    R = P['rib']
    m = m * (1 - R) + mr * R
    edge = edge * (1 - R) + er * R
    return m.astype(np.float32), edge.astype(np.float32)
