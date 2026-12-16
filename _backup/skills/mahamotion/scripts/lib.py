import numpy as np, cv2, math, os
from PIL import Image, ImageDraw, ImageFont

W, H, FPS = 1080, 1920, 30
A = '/root/assets/'

OLIVE = np.array([96, 120, 45], np.float32) / 255
OLIVE_D = np.array([44, 56, 20], np.float32) / 255
INK = np.array([30, 38, 14], np.float32) / 255
CRIMSON = np.array([125, 45, 62], np.float32) / 255
CRIMSON_D = np.array([84, 24, 38], np.float32) / 255
GOLD = np.array([201, 151, 0], np.float32) / 255
PAPER = np.array([243, 236, 222], np.float32) / 255


def clamp01(x):
    return np.clip(x, 0, 1)


def c01(x):
    return max(0.0, min(1.0, x))


def ease_out_expo(p):
    p = c01(p)
    return 1 - 2 ** (-10 * p) if p < 1 else 1.0


def ease_out_cubic(p):
    p = c01(p); return 1 - (1 - p) ** 3


def ease_in_cubic(p):
    p = c01(p); return p ** 3


def ease_io(p):
    p = c01(p); return 3 * p * p - 2 * p * p * p


def ease_io_quint(p):
    p = c01(p)
    return 16 * p ** 5 if p < .5 else 1 - (-2 * p + 2) ** 5 / 2


def ease_out_back(p, s=1.9):
    p = c01(p); p -= 1
    return 1 + (s + 1) * p ** 3 + s * p ** 2


def spring(t, freq=4.2, damp=6.5):
    """0->1 with overshoot, t seconds since start"""
    if t <= 0: return 0.0
    return 1 - math.exp(-damp * t) * math.cos(2 * math.pi * freq * t)


def lerp(a, b, p):
    return a + (b - a) * p


def keys(t, ks, ease=ease_io):
    """ks: list of (time, value). eased between keys"""
    if t <= ks[0][0]: return ks[0][1]
    for (t0, v0), (t1, v1) in zip(ks, ks[1:]):
        if t <= t1:
            p = ease((t - t0) / (t1 - t0))
            if isinstance(v0, tuple):
                return tuple(lerp(a, b, p) for a, b in zip(v0, v1))
            return lerp(v0, v1, p)
    return ks[-1][1]


# ---------- noise ----------
def fbm(w, h, seed, octaves=6, base=4, persistence=0.55):
    rng = np.random.default_rng(seed)
    out = np.zeros((h, w), np.float32); amp = 1; tot = 0
    for o in range(octaves):
        gs = base * 2 ** o
        g = rng.random((max(2, int(gs * h / w)) + 1, gs + 1)).astype(np.float32)
        out += amp * cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC)
        tot += amp; amp *= persistence
    out /= tot
    out = (out - out.mean()) / (out.std() + 1e-6)
    return out


# ---------- camera / homography ----------
def homography(iw, ih, u, v, s, rx=0, ry=0, rz=0, ox=0, oy=0, f=2200):
    """map image (iw,ih) so that point (u*iw, v*ih) lands at canvas centre (+ox,oy), scale s (canvas px per image px),
    rotated in 3D (deg)."""
    cx, cy = u * iw, v * ih
    src = np.float32([[0, 0], [iw, 0], [iw, ih], [0, ih]])
    pts = np.float32([[(x - cx) * s, (y - cy) * s, 0] for x, y in src])
    a, b, c = map(math.radians, (rx, ry, rz))
    Rx = np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]])
    Ry = np.array([[math.cos(b), 0, math.sin(b)], [0, 1, 0], [-math.sin(b), 0, math.cos(b)]])
    Rz = np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]])
    P = pts @ (Ry @ Rx @ Rz).T
    dst = np.float32([[W / 2 + ox + f * p[0] / (f + p[2]), H / 2 + oy + f * p[1] / (f + p[2])] for p in P])
    return cv2.getPerspectiveTransform(src, dst)


def warp(img, M, border=(255, 255, 255)):
    return cv2.warpPerspective(img, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=border)


# ---------- sprites ----------
_spr = {}


def sprite(name):
    if name not in _spr:
        im = np.asarray(Image.open(A + 'spr/' + name + '.png')).astype(np.float32) / 255
        _spr[name] = im
    return _spr[name]


def tint(rgba, col, amt=1.0):
    out = rgba.copy()
    lum = rgba[..., :3].mean(-1, keepdims=True)
    t = col[None, None, :] * (0.55 + 0.9 * lum)
    out[..., :3] = rgba[..., :3] * (1 - amt) + clamp01(t) * amt
    return out


def paste(dst, rgba, cx, cy, scale=1.0, rot=0.0, alpha=1.0, mode='over', blur=0, sy=1.0):
    """composite rgba sprite centred at (cx,cy) into dst (float RGB) in place"""
    if alpha <= 0.003 or scale <= 0.002: return
    h, w = rgba.shape[:2]
    M = cv2.getRotationMatrix2D((w / 2, h / 2), rot, scale)
    if sy != 1.0:
        Sm = np.array([[1, 0, 0], [0, sy, h / 2 * (1 - sy)], [0, 0, 1]])
        M = (np.vstack([M, [0, 0, 1]]) @ Sm)[:2]
    M[0, 2] += cx - w / 2; M[1, 2] += cy - h / 2
    # bounding box
    corners = np.array([[0, 0, 1], [w, 0, 1], [w, h, 1], [0, h, 1]]) @ M.T
    x0, y0 = np.floor(corners.min(0)).astype(int) - 2 - int(blur * 3)
    x1, y1 = np.ceil(corners.max(0)).astype(int) + 2 + int(blur * 3)
    X0, Y0, X1, Y1 = int(max(0, x0)), int(max(0, y0)), int(min(W, x1)), int(min(H, y1))
    if X1 <= X0 or Y1 <= Y0: return
    M2 = M.copy(); M2[0, 2] -= X0; M2[1, 2] -= Y0
    s = cv2.warpAffine(rgba, M2, (X1 - X0, Y1 - Y0), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
    if blur > 0.3:
        s = cv2.GaussianBlur(s, (0, 0), blur)
    a = s[..., 3:4] * alpha
    reg = dst[Y0:Y1, X0:X1]
    if mode == 'over':
        col = s[..., :3] / np.maximum(s[..., 3:4], 1e-4) if False else s[..., :3]
        reg[:] = reg * (1 - a) + col * a
    elif mode == 'multiply':
        reg[:] = reg * (1 - a + a * s[..., :3])
    elif mode == 'add':
        reg[:] = reg + s[..., :3] * a


# ---------- text ----------
FONTS = {}


def font(weight, size):
    k = (weight, size)
    if k not in FONTS:
        FONTS[k] = ImageFont.truetype(A + f'vz-arabic-{weight}.ttf', size)
    return FONTS[k]


_word_cache = {}


def word_sprite(text, weight, size, color):
    k = (text, weight, size, tuple(np.round(color, 3)))
    if k in _word_cache: return _word_cache[k]
    f = font(weight, size)
    bb = f.getbbox(text, direction='rtl', features=['-liga'] if False else None)
    pad = int(size * 0.35)
    w = bb[2] - bb[0] + 2 * pad; h = int(size * 1.9) + 2 * pad
    im = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(im)
    d.text((pad - bb[0], pad + int(size * 0.15)), text, font=f, fill=255, direction='rtl')
    a = np.asarray(im).astype(np.float32) / 255
    rgba = np.dstack([np.broadcast_to(color, a.shape + (3,)), a]).astype(np.float32)
    adv = f.getlength(text, direction='rtl')
    _word_cache[k] = (rgba, adv, pad, size)
    return _word_cache[k]


def load_rgb(path, size=None):
    im = Image.open(path).convert('RGB')
    if size: im = im.resize(size, Image.LANCZOS)
    return np.asarray(im).astype(np.float32) / 255
