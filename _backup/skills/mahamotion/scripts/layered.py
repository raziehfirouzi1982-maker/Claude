# 2.5D layer-by-layer paint-on scenes (reference style): ribbon draws as a brush stroke,
# ornaments grow out of it, illustrations bloom in as ink, text lives on its own layer in between.
import numpy as np, cv2, math, json
from functools import lru_cache
from skimage.graph import MCP_Geometric
from lib import *

EW, EH = 1440, 2580
F_ = 3                       # field downscale
FW, FH = EW // F_, EH // F_
LD = '/root/assets/lay/'
META = json.load(open(LD + 'meta.json'))


_EDGE = None


def edge_mask():
    global _EDGE
    if _EDGE is None:
        yy, xx = np.mgrid[0:EH, 0:EW].astype(np.float32)
        d = np.minimum(np.minimum(xx, EW - 1 - xx), np.minimum(yy, EH - 1 - yy))
        nz = cv2.resize(fbm(EW // 8, EH // 8, 77, octaves=4, base=4), (EW, EH))
        m = np.clip((d - 10 + nz * 90) / 170, 0, 1)
        _EDGE = (m * m * (3 - 2 * m)).astype(np.float32)
    return _EDGE


@lru_cache(maxsize=80)
def layer(name):
    a = np.load(LD + name + '.npy').copy()
    x0, y0, x1, y1 = META[name]
    a[..., 3] = (a[..., 3].astype(np.float32) * edge_mask()[y0:y1, x0:x1]).astype(np.uint8)
    return a


def bbox(name):
    return META[name]


@lru_cache(maxsize=80)
def alpha_lr(name):
    """layer alpha in global low-res field space"""
    x0, y0, x1, y1 = bbox(name)
    A = np.zeros((EH, EW), np.uint8)
    A[y0:y1, x0:x1] = layer(name)[..., 3]
    return cv2.resize(A, (FW, FH), interpolation=cv2.INTER_AREA).astype(np.float32) / 255


@lru_cache(maxsize=8)
def noise(seed):
    return fbm(FW, FH, seed, octaves=5, base=5)


def _norm(F, m):
    v = F[m > 0.05]
    if v.size == 0: return F
    lo, hi = np.percentile(v, 0.5), np.percentile(v, 99.5)
    return ((F - lo) / max(1e-6, hi - lo)).astype(np.float32)


@lru_cache(maxsize=80)
def field(name, kind, start='top', ref=None, seed=0):
    A = alpha_lr(name)
    m = (A > 0.04).astype(np.uint8)
    nz = noise(seed + 11)
    yy, xx = np.mgrid[0:FH, 0:FW].astype(np.float32)
    if kind == 'stroke':
        ys, xs = np.nonzero(m)
        if start == 'top': i = np.argmin(ys)
        elif start == 'bottom': i = np.argmax(ys)
        elif start == 'left': i = np.argmin(xs)
        elif start == 'right': i = np.argmax(xs)
        else:  # (u, v)
            u, v = start; i = np.argmin((xs - u * FW) ** 2 + (ys - v * FH) ** 2)
        cost = np.where(m > 0, 1.0, 25.0)
        mcp = MCP_Geometric(cost)
        c, _ = mcp.find_costs([(int(ys[i]), int(xs[i]))])
        F = _norm(c, m)
        # rounded brush head: centre of the stroke leads, edges trail -> curved front, never a flat cut
        dt = cv2.distanceTransform(m, cv2.DIST_L2, 5)
        w = max(2.0, np.percentile(dt[m > 0], 97))
        dn = np.clip(dt / w, 0, 1)
        lead = np.sqrt(np.clip(1 - (1 - dn) ** 2, 0, 1))
        span = w * 1.6 / max(1.0, np.percentile(c[m > 0], 99.5))
        F = F - lead * span + nz * 0.01
    elif kind == 'grow':
        R = alpha_lr(ref) > 0.08
        Fr = field(ref, 'stroke', start)
        d, lab = cv2.distanceTransformWithLabels((~R).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
        ry, rx = np.nonzero(R == 0)  # seeds = zero pixels of (~R) -> ribbon pixels
        ry, rx = np.nonzero(R)
        lut = np.zeros(lab.max() + 1, np.float32)
        lut[lab[ry, rx]] = Fr[ry, rx]
        rp = lut[lab]
        dn = d / max(1.0, np.percentile(d[m > 0], 98) if m.sum() else 1.0)
        F = _norm(rp * 0.6 + dn * 0.55 + nz * 0.07, m)
    elif kind == 'ink':
        ys, xs = np.nonzero(m)
        cx, cy = (xs.mean(), ys.mean()) if len(xs) else (FW / 2, FH / 2)
        if isinstance(start, tuple): cx, cy = start[0] * FW, start[1] * FH
        d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
        F = _norm(d + nz * 0.0, m)
        F = F + nz * 0.22
        F = _norm(F, m)
    elif kind in ('l2r', 'r2l', 't2b', 'b2t'):
        base = {'l2r': xx / FW, 'r2l': 1 - xx / FW, 't2b': yy / FH, 'b2t': 1 - yy / FH}[kind]
        F = _norm(base + nz * 0.03, m)
    else:
        F = np.zeros((FH, FW), np.float32)
    return F.astype(np.float32)


REFSTART = {}


@lru_cache(maxsize=80)
def centroid(name):
    a = layer(name)[..., 3]
    ys, xs = np.nonzero(a > 40)
    x0, y0, _, _ = bbox(name)
    return float(xs.mean() + x0), float(ys.mean() + y0)


def eo(p): p = c01(p); return 1 - (1 - p) ** 3


def tmat(dx, dy):
    return np.array([[1, 0, dx], [0, 1, dy], [0, 0, 1]], np.float64)


def smat(s, cx, cy, rot=0.0):
    a = math.radians(rot)
    R = np.array([[s * math.cos(a), -s * math.sin(a), 0], [s * math.sin(a), s * math.cos(a), 0], [0, 0, 1]])
    return tmat(cx, cy) @ R @ tmat(-cx, -cy)


def over(canvas, rgb, a):
    canvas *= (1 - a)
    canvas += rgb * a


Z_TEXT = 0.93


def zof(k):
    return 1 - (k - 1) * 0.6


def dolly_factor(z, cz):
    return z / max(0.06, z - cz)


def blur_layer(rgb, a, r):
    """depth-of-field blur on premultiplied rgba (fast: quarter-res gaussian)"""
    if r < 0.6: return rgb, a
    pm = np.concatenate([rgb * a, a], -1)
    sm = cv2.resize(pm, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
    sm = cv2.GaussianBlur(sm, (0, 0), r / 4)
    up = cv2.resize(sm, (W, H), interpolation=cv2.INTER_LINEAR)
    if r < 3:  # blend for small radii, keeps continuity
        k = (r - 0.6) / 2.4
        up = pm * (1 - k) + up * k
    aa = up[..., 3:]
    return up[..., :3] / np.maximum(aa, 1e-4), aa


def focus_depth(sc, t, text_times):
    ev = sorted([(L['t0'], zof(L.get('k', 1.0))) for L in sc['layers']] + [(tt, Z_TEXT) for tt in text_times])
    zf = ev[0][1]
    for t0, z in ev:
        if t < t0: break
        zf = lerp(zf, z, ease_io(c01((t - t0) / 1.1)))
    return zf


def depth_fx(z, cz, zf):
    """screen dolly factor, alpha multiplier, blur radius for a plane at depth z"""
    f = dolly_factor(z, cz)
    am = 1.0; bl = abs(z - zf) * 38
    if cz > 0:
        q = cz / z
        am = 1 - c01((q - 0.42) / 0.33)
        bl = math.hypot(bl, 22 * c01((q - 0.15) / 0.55))
    elif cz < 0:
        bl = math.hypot(bl, 10 * c01(-cz / 0.9) ** 1.3)
    return f, am, min(bl, 26)


def render_scene(canvas, sc, t, cam, homography, text_fn=None, text_times=()):
    """2.5D: every layer sits at its own depth; camera dolly (cam['cz']) + rack focus (DOF) between layers."""
    u0, v0 = sc['anchor']
    cz = cam.get('cz', 0.0)
    zf = focus_depth(sc, t, text_times)
    drawn_text = False
    order = list(enumerate(sc['layers']))
    for idx, L in order:
        if text_fn is not None and idx == sc.get('text_at', 99):
            f, am, bl = depth_fx(Z_TEXT, cz, zf)
            text_fn(canvas, smat(f, W / 2, H / 2), am, min(bl, 2.2) if cz <= 0.05 else bl); drawn_text = True
        t0, dur = L['t0'], L.get('dur', 0.9)
        if t < t0: continue
        name = L['name']
        k = L.get('k', 1.0)
        z = zof(k)
        f, am, bl = depth_fx(z, cz, zf)
        if am <= 0.01: continue
        u = u0 + (cam['u'] - u0) * k; v = v0 + (cam['v'] - v0) * k
        s = cam['s'] * (1 + (k - 1) * 0.35)
        M = smat(f, W / 2, H / 2) @ homography(EW, EH, u, v, s, cam.get('rx', 0) * k, cam.get('ry', 0) * k, cam.get('rz', 0), cam.get('ox', 0), cam.get('oy', 0))
        cx, cy = centroid(name)
        kind = L.get('kind', 'ink')
        p = (t - t0) / dur
        dx = dy = rot = 0.0; scl = 1.0; amul = am
        if kind == 'ink':
            e = eo(p)
            scl *= lerp(0.965, 1.0, e); dy += (1 - e) * 12
        if kind == 'pop':
            sp = eo((t - t0) / max(dur, 0.8))
            scl *= lerp(0.55, 1.0, sp); amul *= c01(p * 4)
        if 'anim' in L:
            adx, ady, arot, ascl, aa = L['anim'](t)
            dx += adx; dy += ady; rot += arot; scl *= ascl; amul *= aa
        A = smat(scl, cx, cy, rot) if (scl != 1 or rot) else np.eye(3)
        A = tmat(dx, dy) @ A
        x0, y0, x1, y1 = bbox(name)
        Mc = M @ A @ tmat(x0, y0)
        img = layer(name)
        wl = cv2.warpPerspective(img, Mc, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
        rgb = wl[..., :3].astype(np.float32) / 255
        a = wl[..., 3:].astype(np.float32) / 255 * amul
        if kind in ('stroke', 'grow', 'ink', 'l2r', 'r2l', 't2b', 'b2t'):
            st = L.get('start', REFSTART.get(L.get('ref'), 'top') if kind == 'grow' else 'top')
            Fk = field(name, kind, st, L.get('ref'), L.get('seed', idx))
            if kind == 'stroke':
                r = lerp(-0.02, 1.04, ease_io(p) if L.get('ease') == 'io' else eo(p))
                soft, wet = 0.008, 0.03
            elif kind == 'grow':
                r = lerp(-0.05, 1.08, eo(p)); soft, wet = 0.05, 0.07
            elif kind == 'ink':
                r = lerp(-0.1, 1.25, eo(p)); soft, wet = 0.09, 0.12
            else:
                r = lerp(-0.05, 1.06, eo(p)); soft, wet = 0.04, 0.06
            if p < 1.3:
                m = clamp01((r - Fk) / soft)
                band = clamp01(1 - np.abs(r - Fk) / wet) * (r < 1.02)
                if kind == 'ink':
                    m2 = clamp01((r - 0.28 - Fk) / soft)
                    m = m * 0.42 + m2 * 0.58
                Mf = M @ A @ np.diag([F_, F_, 1.0])
                mw = cv2.warpPerspective(np.dstack([m, band]).astype(np.float32), Mf, (W, H), flags=cv2.INTER_LINEAR, borderValue=(0, 0))
                a = a * mw[..., :1]
                rgb = rgb * (1 - 0.38 * mw[..., 1:2])
        elif kind == 'twinkle':
            a = a * c01(p * 2)
        rgb, a = blur_layer(rgb, a, bl)
        if L.get('glow'):
            g = cv2.GaussianBlur(a[..., 0], (0, 0), 14)[..., None] * L['glow'](t)
            canvas += (np.array([1.0, 0.85, 0.45], np.float32) - canvas) * np.clip(g, 0, 1) * 0.6
        over(canvas, rgb, a)
    if text_fn is not None and not drawn_text:
        f, am, bl = depth_fx(Z_TEXT, cz, zf)
        text_fn(canvas, smat(f, W / 2, H / 2), am, min(bl, 2.2) if cz <= 0.05 else bl)
