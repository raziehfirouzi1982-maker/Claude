import sys, math, numpy as np, cv2
from functools import lru_cache
sys.path.insert(0, '/root/scripts')
from lib import *
import reveal as RV
import layered as LY
import scenes as SCN
OFF = 3.2

V10T = 68.2
TOTAL = V10T + 412/30  # narration time; global = +OFF
EW, EH = 1440, 2580
S0 = W / EW

# ======================= paper =======================
rng = np.random.default_rng(7)
_pw, _ph = W + 200, H + 300
_n = fbm(_pw, _ph, 3, octaves=7, base=6) * 0.018 + fbm(_pw, _ph, 9, octaves=3, base=60) * 0.012
paper_big = PAPER[None, None, :] * (1 + _n[..., None])
# fibres
fib = np.zeros((_ph, _pw), np.float32)
for i in range(900):
    x, y = rng.random() * _pw, rng.random() * _ph
    a = rng.random() * math.pi; l = 10 + rng.random() * 40
    cv2.line(fib, (int(x), int(y)), (int(x + l * math.cos(a)), int(y + l * math.sin(a))), float(rng.random() * 0.5 + 0.5), 1, cv2.LINE_AA)
fib = cv2.GaussianBlur(fib, (0, 0), 0.8)
paper_big = paper_big * (1 - 0.035 * fib[..., None])
paper_big = paper_big.astype(np.float32)


def paper(cx, cy):
    x = int(100 + cx); y = int(150 + cy)
    x = max(0, min(200, x)); y = max(0, min(300, y))
    return paper_big[y:y + H, x:x + W].copy()


# ======================= elements =======================
@lru_cache(maxsize=6)
def element(key):
    return load_rgb(A + f'el/{key}.jpg')


@lru_cache(maxsize=6)
def element_gold(key):
    return np.asarray(Image.open(A + f'el/{key}_gold.png')).astype(np.float32) / 255


def ribbon_u(v, pts):
    vs = [p[0] for p in pts]; us = [p[1] for p in pts]
    return float(np.interp(v, vs, us))


# ======================= video plates =======================
@lru_cache(maxsize=4)
def v00(i):
    i = max(1, min(143, i))
    im = cv2.imread(A + f'v00/{i:04d}.jpg')
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV).astype(np.float32)
    h, s, v = hsv[..., 0] * 2, hsv[..., 1] / 255, hsv[..., 2] / 255
    blue = np.clip((s - 0.08) / 0.12, 0, 1) * ((h > 160) & (h < 280))
    hsv[..., 0] = (h * (1 - blue) + 80 * blue) / 2
    hsv[..., 2] = np.clip(v ** (1 + 0.12 * blue), 0, 1) * 255
    rgb = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR)[..., ::-1].astype(np.float32) / 255
    rgb = cv2.resize(rgb, (W, H))
    bg = np.median(rgb.reshape(-1, 3)[::97], axis=0) * 1.0
    bg = np.percentile(rgb.reshape(-1, 3)[::31], 85, axis=0)
    return np.clip(rgb / bg, 0, 1).astype(np.float32)


@lru_cache(maxsize=4)
def v10(i):
    i = max(1, min(245, i))
    im = cv2.imread(A + f'v10/{i:04d}.jpg')[..., ::-1].astype(np.float32) / 255
    if i < 79:
        return im * 1.0, True
    small = cv2.resize(im, (54, 96), interpolation=cv2.INTER_AREA)
    lum = small.mean(-1)
    bgl = cv2.dilate(lum, np.ones((9, 9)))
    bgl = cv2.GaussianBlur(bgl, (0, 0), 6)
    bg = cv2.resize(bgl, (W, H), interpolation=cv2.INTER_CUBIC)[..., None]
    tintc = np.median(small.reshape(-1, 3), axis=0) / max(1e-3, np.median(lum))
    out = np.clip(im / (bg * tintc[None, None, :]), 0, 1)
    lum2 = out.mean(-1, keepdims=True)
    sat = out.max(-1, keepdims=True) - out.min(-1, keepdims=True)
    kk = clamp01((lum2 - 0.84) / 0.1) * clamp01((0.10 - sat) / 0.06)
    out = out * (1 - kk) + kk
    return out.astype(np.float32), False


@lru_cache(maxsize=4)
def v10raw(i):
    i = max(1, min(412, i))
    return cv2.imread(A + f'v10full/{i:04d}.jpg')[..., ::-1].astype(np.float32) / 255


_edge = np.ones((H, W), np.float32)
for i in range(90):
    a = (i / 90) ** 1.5
    _edge[i, :] = np.minimum(_edge[i, :], a); _edge[H - 1 - i, :] = np.minimum(_edge[H - 1 - i, :], a)
    _edge[:, i] = np.minimum(_edge[:, i], a); _edge[:, W - 1 - i] = np.minimum(_edge[:, W - 1 - i], a)
EDGE = _edge


# ======================= transitions (ink fields) =======================
TW, TH = 540, 960


@lru_cache(maxsize=16)
def field(kind, seed, cx=0.5, cy=0.5):
    yy, xx = np.mgrid[0:TH, 0:TW].astype(np.float32)
    xn, yn = xx / TW, yy / TH * (TH / TW)
    n1 = fbm(TW, TH, seed, octaves=6, base=3)
    n2 = fbm(TW, TH, seed + 1, octaves=4, base=40)
    if kind == 'bloom':
        d = np.sqrt((xn - cx) ** 2 + (yn - cy * TH / TW) ** 2)
        F = d / 2.0 + n1 * 0.07 + n2 * 0.018
    elif kind == 'multi':
        rr = np.random.default_rng(seed)
        d = np.full_like(xn, 9.0)
        for k in range(4):
            px, py = rr.random(), rr.random() * TH / TW
            d = np.minimum(d, np.sqrt((xn - px) ** 2 + (yn - py) ** 2) * (0.8 + 0.4 * rr.random()))
        F = d / 1.2 + n1 * 0.06 + n2 * 0.02
    elif kind == 'brush':  # right to left with dry brush streaks
        streak = fbm(1, TH, seed + 5, octaves=5, base=30)[:, :1] * np.ones((1, TW))
        streak = cv2.resize(fbm(8, TH, seed + 5, octaves=5, base=20), (TW, TH))
        F = (1 - xn) * 0.9 + 0.12 * (yn / (TH / TW)) + streak * 0.05 + n2 * 0.015 + n1 * 0.02
    elif kind == 'drips':
        cols = np.random.default_rng(seed).random(TW // 6 + 2)
        sp = cv2.resize(cols[None, :].astype(np.float32), (TW, 1), interpolation=cv2.INTER_CUBIC)[0]
        sp = 0.55 + 0.9 * sp ** 3
        wide = cv2.resize(fbm(6, 1, seed + 2, octaves=2, base=3)[:1], (TW, 1))[0]
        F = (yn / (TH / TW)) / (sp + 0.25 * wide) * 0.8 + n2 * 0.01
    elif kind == 'flood':
        wave = np.sin(xn * 9 + seed) * 0.02 + np.sin(xn * 23 + seed * 2) * 0.008
        F = (1 - yn / (TH / TW)) + wave + n1 * 0.04 + n2 * 0.01
    F = (F - F.min()) / (F.max() - F.min())
    return F.astype(np.float32)


def trans_masks(tr, t):
    """returns (inner, outer) masks full res"""
    t0, dur, kind, seed, cx, cy = tr['t0'], tr['dur'], tr['kind'], tr['seed'], tr.get('cx', .5), tr.get('cy', .5)
    p = (t - t0) / dur
    F = field(kind, seed, cx, cy)
    # explosive: fast start, long settle
    e = 1 - (1 - c01(p)) ** 2.6 if tr.get('ease', 'out') == 'out' else ease_io(p)
    lvl = lerp(-0.08, 1.12, e)
    rim = tr.get('rim', 0.07)
    soft = 0.012
    outer = clamp01((lvl - F) / soft)
    inner = clamp01((lvl - rim - F) / soft)
    outer = cv2.resize(outer, (W, H), interpolation=cv2.INTER_LINEAR)
    inner = cv2.resize(inner, (W, H), interpolation=cv2.INTER_LINEAR)
    return inner[..., None], outer[..., None]


# ======================= timeline =======================
def cam_static(u, v, z, **k):
    return lambda t: dict(u=u, v=v, s=S0 * z, **k)


RIB01 = [(0.0, .80), (0.12, .62), (0.25, .36), (0.42, .45), (0.52, .62), (0.66, .55), (0.78, .38), (0.92, .2), (1.0, .12)]


def cam01(t):
    v = keys(t, [(-1.2, .2), (1.0, .21), (4.36, .47), (5.0, .49), (6.25, .97)], ease_io)
    if 4.36 <= t < 5.06:  # hard stop with a jolt
        k = t - 4.36
        v = .47 + 0.012 * math.exp(-9 * k) * math.sin(k * 40)
    dv = 0.01
    du = ribbon_u(v + dv, RIB01) - ribbon_u(v - dv, RIB01)
    z = keys(t, [(-1.2, 0.95), (1.0, 1.05), (4.3, 1.65)], ease_io)
    uu = lerp(0.6, ribbon_u(v, RIB01), c01((t - 0.5) / 3.0))
    return dict(u=uu, v=v, s=S0 * z, rz=-du * 22 * c01((t - 1) / 2), ry=math.sin(t * 1.3) * 4, rx=6)


def cam02a(t):
    v = keys(t, [(5.9, .80), (8.9, .38)], ease_io)
    return dict(u=.52, v=v, s=S0 * keys(t, [(5.9, 1.35), (8.9, 1.15)]), ry=keys(t, [(5.9, -10), (8.9, 6)]), rx=8, rz=keys(t, [(5.9, 2), (8.9, -1)]))


def cam02b(t):
    v = keys(t, [(8.3, .80), (11.6, .42)], ease_io)
    return dict(u=.5, v=v, s=S0 * keys(t, [(8.3, 1.5), (11.6, 1.15)]), ry=keys(t, [(8.3, 8), (11.6, -6)]), rx=10)


def camclass(t):
    return dict(u=keys(t, [(11.2, .42), (15.4, .58)]), v=keys(t, [(11.2, .68), (15.4, .56)]), s=S0 * keys(t, [(11.2, 1.55), (15.4, 1.2)]),
                ry=keys(t, [(11.2, -12), (15.4, 8)]), rx=6, rz=keys(t, [(11.2, -2), (15.4, 1)]))


def cam03(t):
    return dict(u=.5, v=keys(t, [(15.0, .70), (17.8, .58)]), s=S0 * keys(t, [(15.0, 1.45), (17.8, 1.25)]), ry=keys(t, [(15, 10), (17.8, -4)]), rx=5)


def camhaq(t):
    v = keys(t, [(15.0, .52), (16.8, .5), (17.9, .22), (18.9, .32), (20.1, .55), (21.6, .74)], ease_io)
    u = keys(t, [(15.0, .5), (16.8, .5), (17.9, .38), (18.9, .52), (20.1, .45), (21.6, .45)], ease_io)
    z = keys(t, [(15.0, 1.0), (16.8, 1.08), (17.9, 1.4), (21.6, 1.4)], ease_io)
    return dict(u=u, v=v, s=S0 * z, ry=0.0, rx=4, rz=0.0, oy=120)


def cam04(t):
    z = keys(t, [(21.8, 1.62), (23.6, 1.5), (26.0, 1.2), (29.5, 1.1)], ease_io)
    v = keys(t, [(21.8, .40), (23.6, .40), (26.0, .43), (29.5, .45)], ease_io)
    return dict(u=.5, v=v, s=S0 * z, ry=keys(t, [(21.8, -6), (29.5, 6)]), rx=4, oy=keys(t, [(21.8, 0), (26.0, 260)]))


def camgoftan(t):
    u = keys(t, [(29.0, .30), (31.5, .32), (33.6, .45), (34.6, .82), (35.5, .86)], ease_io)
    v = keys(t, [(29.0, .60), (33.6, .55), (35.5, .52)])
    return dict(u=u, v=v, s=S0 * 1.75, ry=keys(t, [(29, -10), (35.5, 10)]), rx=5, oy=200)


def camkonesh(t):
    return dict(u=keys(t, [(35.0, .30), (38.2, .42), (41.0, .55)]), v=keys(t, [(35.0, .66), (41.0, .55)]),
                s=S0 * keys(t, [(35.0, 1.7), (41.0, 1.35)]), ry=keys(t, [(35, 8), (41, -8)]), rx=6, oy=230)


def cam06(t):
    # rise along ribbon to the teardrop motif, then punch into it
    v = keys(t, [(41.5, .78), (44.9, .30), (46.0, .245)], ease_io)
    u = keys(t, [(41.5, .55), (44.9, .44), (46.0, .435)], ease_io)
    z = keys(t, [(41.5, 1.3), (44.9, 1.55), (45.25, 1.5), (46.0, 7.5)], lambda p: ease_in_cubic(p) if t > 45.2 else ease_io(p))
    rz = keys(t, [(41.5, -4), (44.9, 0), (46.0, 0)])
    return dict(u=u, v=v, s=S0 * z, rz=rz, ry=keys(t, [(41.5, 8), (45.2, 0)]), oy=keys(t, [(44.9, 120), (46.0, 0)]))


def cam05(t):
    return dict(u=keys(t, [(49.6, .45), (55.1, .55)]), v=keys(t, [(49.6, .72), (55.1, .50)]), s=S0 * keys(t, [(49.6, 1.55), (55.1, 1.25)]),
                ry=keys(t, [(49.6, -8), (55.1, 8)]), rx=6, oy=220)


def cam07(t):
    return dict(u=keys(t, [(54.5, .55), (61.2, .45)]), v=keys(t, [(54.5, .86), (58.0, .55), (61.2, .30)], ease_io), s=S0 * keys(t, [(54.5, 1.6), (61.2, 1.4)]),
                ry=keys(t, [(54.5, 8), (61.2, -8)]), rx=8, rz=keys(t, [(54.5, 2), (61.2, -2)]), oy=260)


def cam01b(t):
    v = keys(t, [(60.8, .97), (65.2, .30)], ease_io)
    dv = 0.01
    du = ribbon_u(v + dv, RIB01) - ribbon_u(v - dv, RIB01)
    return dict(u=ribbon_u(v, RIB01), v=v, s=S0 * 1.5, rz=du * 20, ry=math.sin(t * 1.2) * 5, rx=6, oy=150)


def cam06b(t):
    return dict(u=.435, v=keys(t, [(64.3, .26), (68.9, .40)], ease_io), s=S0 * keys(t, [(64.3, 2.3), (68.9, 1.25)], ease_out_cubic),
                rz=keys(t, [(64.3, 3), (68.9, 0)]), ry=keys(t, [(64.3, -6), (68.9, 4)]), oy=330)


PLATES = [
    dict(name='v00', t0=-OFF - 1, t1=-0.4, kind='v00'),
    dict(name='01', t0=-2.2, t1=7.6, kind='lay', cam=cam01),
    dict(name='02b', t0=5.5, t1=12.7, kind='lay', cam=cam02b),
    dict(name='class', t0=10.7, t1=16.6, kind='lay', cam=camclass),
    dict(name='haq', t0=14.6, t1=23.4, kind='lay', cam=camhaq),
    dict(name='04', t0=21.3, t1=30.5, kind='lay', cam=cam04),
    dict(name='goftan', t0=28.4, t1=36.6, kind='lay', cam=camgoftan),
    dict(name='konesh', t0=34.5, t1=42.5, kind='lay', cam=camkonesh),
    dict(name='06', t0=40.4, t1=46.1, kind='lay', cam=cam06),
    dict(name='logo', t0=45.98, t1=50.6, kind='logo'),
    dict(name='05', t0=49.1, t1=56.1, kind='lay', cam=cam05),
    dict(name='07', t0=54.0, t1=65.8, kind='lay', cam=cam07),
    dict(name='06b', t0=63.7, t1=69.5, kind='lay', cam=cam06b),
    dict(name='v10', t0=V10T - 0.1, t1=TOTAL + 1, kind='v10'),
]

TRANS = [
    dict(a='v00', b='01', t0=-1.5, dur=1.0, kind='3d'),
    dict(a='01', b='02b', t0=5.7, dur=1.7, kind='3d'),
    dict(a='02b', b='class', t0=10.9, dur=1.6, kind='3d'),
    dict(a='class', b='haq', t0=14.8, dur=1.6, kind='3d'),
    dict(a='haq', b='04', t0=21.5, dur=1.7, kind='3d'),
    dict(a='04', b='goftan', t0=28.6, dur=1.7, kind='3d'),
    dict(a='goftan', b='konesh', t0=34.7, dur=1.7, kind='3d'),
    dict(a='konesh', b='06', t0=40.6, dur=1.7, kind='3d'),
    dict(a='logo', b='05', t0=49.3, dur=1.6, kind='3d'),
    dict(a='05', b='07', t0=54.2, dur=1.7, kind='3d'),
    dict(a='07', b='06b', t0=63.9, dur=1.7, kind='3d'),
    dict(a='06b', b='v10', t0=68.1, dur=1.1, kind='fadev'),
]


def calm(cam, p):
    # heavy temporal smoothing + reduced rotation/zoom swings => slow, steady camera
    mid = cam((p['t0'] + p['t1']) / 2)
    ks = np.linspace(-1.1, 1.1, 9); wts = np.exp(-(ks / 0.7) ** 2); wts /= wts.sum()
    def f(t):
        cs = [cam(t + k) for k in ks]
        out = dict(cs[4])
        for key in ('u', 'v', 's', 'rx', 'ry', 'rz', 'ox', 'oy'):
            if key in out:
                out[key] = float(sum(w * c.get(key, 0) for w, c in zip(wts, cs)))
        for key, f_ in (('rx', .45), ('ry', .4), ('rz', .45)):
            if key in out: out[key] *= f_
        out['s'] = mid['s'] + (out['s'] - mid['s']) * 0.6
        # gentle constant push-in
        out['s'] *= 1 + 0.025 * (t - p['t0']) / max(1, p['t1'] - p['t0'])
        return out
    return f


for _p in PLATES:
    if _p['kind'] == 'lay' or _p['kind'] == 'img':
        _p['cam'] = calm(_p['cam'], _p)
PL = {p['name']: p for p in PLATES}

# ======================= logo =======================
_logo = np.asarray(Image.open(A + 'logo.png')).astype(np.float32) / 255  # 2951x3204
LOGO_SPLIT = 2928
logo_emb = _logo[:LOGO_SPLIT]
logo_txt = _logo[LOGO_SPLIT:]


def logo_layer(t, base_scale=0.27, cy=900, intro=45.98, reveal_txt=(46.86, 49.6)):
    """paper-white layer with logo, normal composite RGB (white bg)"""
    L = np.ones((H, W, 3), np.float32)
    k = t - intro
    # emblem: from huge (matched to teardrop) to rest with overshoot
    sc = base_scale * (1 + 2.8 * math.exp(-7 * k) * (1 if k > 0 else 1)) if k > 0 else base_scale * 3.8
    sc = base_scale * lerp(3.4, 1.0, ease_out_expo(k / 0.9))
    sc *= 1 + 0.035 * math.sin(min(k, 0.9) / 0.9 * math.pi) * (1 if k < 0.9 else 0)
    # emblem reveal by horizontal wipe from centre (the central teardrop already there)
    eh, ew = logo_emb.shape[:2]
    emb = logo_emb.copy()
    emb[..., 3] *= logo_bloom_mask(ease_out_cubic(c01((k + 0.05) / 0.85)), eh, ew)
    paste(L, emb, W / 2, cy, scale=sc, mode='over')
    # gold text, words revealed RTL
    th, tw = logo_txt.shape[:2]
    tx = logo_txt.copy()
    pr = keys(t, [(reveal_txt[0] - .1, 0.0), (reveal_txt[1], 1.0)], ease_io)
    xs2 = 1 - np.arange(tw) / tw  # 0 at right
    tx[..., 3] *= clamp01((pr * 1.1 - xs2) / 0.06)[None, :]
    paste(L, tx, W / 2, cy + (eh / 2 + 140) * base_scale, scale=base_scale, mode='over')
    return L


LB_F = None


def logo_bloom_mask(p, eh, ew):
    global LB_F
    if LB_F is None:
        yy, xx = np.mgrid[0:eh:8, 0:ew:8].astype(np.float32)
        d = np.sqrt(((xx - ew * 0.5) / ew) ** 2 + ((yy - eh * 0.55) / ew) ** 2)
        n = cv2.resize(fbm(64, 64, 17, octaves=5, base=3), (d.shape[1], d.shape[0])) * 0.05
        LB_F = (d + n).astype(np.float32)
    m = clamp01((p * 0.85 - LB_F) / 0.025)
    return cv2.resize(m, (ew, eh))


def logo_sheen(t, cy=900, base_scale=0.27, t0=46.5):
    p = (t - t0) / 1.0
    if p < 0 or p > 1: return None
    return p


# ======================= plates =======================
_MID = {}
SAFE_TOP, SAFE_BOT = 300, 1420   # body text zone (px)
# ---- layout archetypes (pick one per body scene; never the same archetype 3 scenes in a row) ----
#  zf: how much of the raw camera push survives, pf: how much of the raw pan survives,
#  r: allowed pan radius (None = derived from zoom), frame: (ox, oy, scale) screen offset of the plate
ARCHETYPES = {
    's_flow':    dict(zf=0.2, pf=0.36, r=None, frame=(0, 0, 1.0)),      # central S ribbon, wide, gentle push
    'h_flow':    dict(zf=0.35, pf=0.7, r=0.18, frame=(0, 60, 1.0)),     # horizontal ink stream: camera travels sideways
    'sym_frame': dict(zf=0.12, pf=0.2, r=None, frame=(0, 120, 0.9)),    # symmetric eslimi frame/toranj, centred, still
    'split':     dict(zf=0.6, pf=0.85, r=0.22, frame=(0, 0, 1.0)),      # two-part top/bottom: camera travels between halves
    'closeup':   dict(zf=0.9, pf=0.85, r=0.24, frame=(0, 0, 1.0)),      # detail close-up, labels beside each element
    'open_top':  dict(zf=0.2, pf=0.36, r=None, frame=(100, 280, 0.86)), # art pushed low-right, big empty sky for text
}
SCENE_ARCH = {'01': 's_flow', '02b': 's_flow', 'class': 's_flow', 'haq': 'closeup', '04': 'sym_frame', 'goftan': 'h_flow',
              'konesh': 's_flow', '06': 'sym_frame', '05': 's_flow', '07': 'open_top', '06b': 'sym_frame'}
ZF = {n: ARCHETYPES[a]['zf'] for n, a in SCENE_ARCH.items()}
FRAME = {n: ARCHETYPES[a]['frame'] for n, a in SCENE_ARCH.items() if ARCHETYPES[a]['frame'] != (0, 0, 1.0)}
FRAME['06'] = (0, 230, 0.9)


def calm(name, t):
    p = PL[name]; raw = p['cam']
    if name not in _MID: _MID[name] = raw((p['t0'] + p['t1']) / 2)
    m = _MID[name]
    acc = {}; wsum = 0.0
    for o in np.linspace(-1.4, 1.4, 11):
        w = math.exp(-(o / 0.7) ** 2)
        c = raw(t + o)
        for k2, v2 in c.items(): acc[k2] = acc.get(k2, 0.0) + v2 * w
        wsum += w
    c = {k2: v2 / wsum for k2, v2 in acc.items()}
    arch = ARCHETYPES[SCENE_ARCH.get(name, 's_flow')]
    pf = arch['pf']
    c['u'] = m['u'] + (c['u'] - m['u']) * pf
    c['v'] = m['v'] + (c['v'] - m['v']) * pf
    c['s'] = m['s'] * (c['s'] / m['s']) ** 0.45
    for k2 in ('rx', 'ry', 'rz'): c[k2] = c.get(k2, 0.0) * 0.3
    # wide framing: whole element visible, gentle push only
    z = c['s'] / S0
    zc = 1.0 + max(0.0, z - 1.0) * ZF.get(name, 0.2)
    if name == '06':
        w = c01((t - 45.0) / 0.9); zc = lerp(zc, z, w * w)
    r = max(0.0, (1 - 1 / zc) / 2) + 0.015
    if arch['r'] is not None: r = arch['r']
    c['u'] = min(max(c['u'], 0.5 - r), 0.5 + r)
    c['v'] = min(max(c['v'], 0.5 - r - 0.01), 0.5 + r + 0.01)
    c['s'] = S0 * zc * 0.94
    c['oy'] = 150.0 * (1 - (w if name == '06' else 0.0) if name == '06' else 1.0)
    fr = FRAME.get(name)
    if fr:
        k = (1 - w) if name == '06' else 1.0
        c['ox'] = c.get('ox', 0.0) + fr[0] * k; c['oy'] += fr[1] * k; c['s'] *= 1 + (fr[2] - 1) * k
    return c


def camH(c):
    return homography(EW, EH, c['u'], c['v'], c['s'], c.get('rx', 0), c.get('ry', 0), c.get('rz', 0), c.get('ox', 0), c.get('oy', 0))


def stick_text(canvas, name, t, Md=None, am=1.0, bl=0.0):
    for b in BLOCKS:
        if block_owner(b) != name: continue
        tw = b['lines'][0][0][1]
        amb = am
        if not (tw - 0.4 <= t <= b['out'] + 0.9): continue
        tc = np.ones((H, W, 3), np.float32); wb = np.zeros((H, W, 1), np.float32)
        draw_text(tc, t, owner=name, only=b, washbuf=wb)
        R = camH(calm(name, t)) @ np.linalg.inv(camH(calm(name, min(tw + 1.0, b['out']))))
        nl = len(b['lines']); ay = b['y']
        p = R @ np.array([540.0, ay, 1.0]); py = p[1] / p[2]
        lo, hi = SAFE_TOP, SAFE_BOT - b.get('hh', 120 * nl)
        if 'near' in b:   # element labels ride with the camera; fade before the safe edge instead of piling up
            amb = am * c01((py - (SAFE_TOP - 160)) / 160) * c01((hi + 160 - py) / 160)
        elif py < lo: R = np.array([[1, 0, 0], [0, 1, lo - py], [0, 0, 1.0]]) @ R
        elif py > hi: R = np.array([[1, 0, 0], [0, 1, hi - py], [0, 0, 1.0]]) @ R
        layout_block(b); bx0, _, bx1, _ = b['bbox']
        q0 = R @ np.array([bx0 - 30, ay, 1.0]); q1 = R @ np.array([bx1 + 30, ay, 1.0])
        qx0, qx1 = q0[0] / q0[2], q1[0] / q1[2]
        if qx0 < 35: R = np.array([[1, 0, 35 - qx0], [0, 1, 0], [0, 0, 1.0]]) @ R
        elif qx1 > 1045: R = np.array([[1, 0, 1045 - qx1], [0, 1, 0], [0, 0, 1.0]]) @ R
        if Md is not None: R = Md @ R
        ink = 1 - cv2.warpPerspective(tc, R, (W, H), flags=cv2.INTER_LINEAR, borderValue=(1, 1, 1))
        wbw = cv2.warpPerspective(wb[..., 0], R, (W, H), flags=cv2.INTER_LINEAR, borderValue=0)[..., None] * 0.85 * amb
        if bl > 0.6:
            ink = cv2.GaussianBlur(ink, (0, 0), bl * 0.6)
        # soft contact shadow: lifts the text off the paper (depth)
        sh = ink.max(-1)
        sh = cv2.GaussianBlur(cv2.resize(sh, (W // 4, H // 4)), (0, 0), 2.5)
        sh = np.roll(cv2.resize(sh, (W, H)), (12, 7), (0, 1))[..., None]
        canvas[:] = canvas * (1 - wbw) + wbw
        canvas *= 1 - sh * 0.22 * amb
        canvas *= 1 - ink * amb


RV_PLANS = {}
RIBDIR = {}


def rv_plan(name):
    if name not in RV_PLANS:
        p = PL[name]
        tin = p['t0']
        for tr in TRANS:
            if tr['b'] == name: tin = tr['t0'] + 0.1
        c0, c1 = p['cam'](p['t0'])['v'], p['cam'](p['t1'])['v']
        RV_PLANS[name] = RV.plan(p, p['key'], A + f"el/{p['key']}.jpg", p['cam'], tin, p['t1'], 1 if c1 >= c0 else -1, p.get('anchors', []))
    return RV_PLANS[name]


def plate(name, t, cz=0.0):
    L_, g_, c_ = _plate(name, t, cz)
    if PL[name]['kind'] != 'lay' and abs(cz) > 1e-4:
        f, am, bl = LY.depth_fx(1.0, cz, 1.0)
        L_ = warp(L_, LY.smat(f, W / 2, H / 2), (1, 1, 1))
        if bl > 0.6:
            L_ = 1 - LY.blur_layer(1 - L_, np.ones((H, W, 1), np.float32), bl)[0]
        L_ = 1 - (1 - L_) * am
        g_ = None
    return L_, g_, c_


def _plate(name, t, cz=0.0):
    """returns (layer RGB white-bg, gold mask or None, cam dict or None)"""
    p = PL[name]
    k = p['kind']
    if k == 'blank':
        return np.ones((H, W, 3), np.float32), None, None
    if k == 'solid':
        return np.broadcast_to(p['col'], (H, W, 3)).astype(np.float32).copy(), None, None
    if k == 'img':
        c = calm(name, t)
        M = homography(EW, EH, c['u'], c['v'], c['s'], c.get('rx', 0), c.get('ry', 0), c.get('rz', 0), c.get('ox', 0), c.get('oy', 0))
        L = warp(element(p['key']), M, (1, 1, 1))
        pl = rv_plan(name)
        mm, ee = RV.mask(pl, t)
        Ml = M @ np.diag([EW / RV.RW, EH / RV.RH, 1.0])
        mw = cv2.warpPerspective(mm, Ml, (W, H), flags=cv2.INTER_LINEAR, borderValue=0)[..., None]
        ew = cv2.warpPerspective(ee, Ml, (W, H), flags=cv2.INTER_LINEAR, borderValue=0)[..., None]
        inkamt = 1 - L
        L = 1 - inkamt * mw
        L = L * (1 - 0.55 * ew * inkamt) * (1 - 0.07 * ew * np.array([0.55, 0.35, 0.8], np.float32))
        g = None
        for (ts, d) in p.get('sheen', []):
            if ts <= t <= ts + d:
                gm = warp(element_gold(p['key']), M, 0)
                pr = (t - ts) / d
                yy, xx = np.mgrid[0:H, 0:W]
                pos = lerp(-600, W + H + 600, ease_io(pr))
                band = np.exp(-((xx + yy * 0.55 - pos) / 140.0) ** 2).astype(np.float32)
                g = gm * band * mw[..., 0]
        L = np.ascontiguousarray(L, dtype=np.float32)
        draw_text(L, t, owner=name)
        return L, g, c
    if k == 'v00':
        lt = t + OFF
        i = int(lt * 24 * 0.85) + 1
        fr = v00(i)
        z = keys(lt, [(0.0, 1.4), (2.8, 1.28)], ease_io)
        M = homography(W, H, 0.55, 0.5, z, rx=4, ry=keys(lt, [(0, -5), (2.8, 3)]), rz=keys(lt, [(0, -3), (2.8, 1)]))
        return warp(fr, M, (1, 1, 1)), None, dict(u=.5, v=.5)
    if k == 'v10':
        return v10raw(int((t - V10T) * 30) + 1), None, None
    if k == 'logo':
        return logo_layer(t), None, None
    if k == 'lay':
        c = calm(name, t)
        cv = np.ones((H, W, 3), np.float32)
        c = dict(c); c['cz'] = cz + 0.07 * c01((t - p['t0']) / max(1.0, p['t1'] - p['t0']))
        tts = [b['lines'][0][0][1] for b in BLOCKS if block_owner(b) == name]
        LY.render_scene(cv, SCN.SC[name], t, c, homography, text_fn=lambda fr, Md, am, bl: stick_text(fr, name, t, Md, am, bl), text_times=tts)
        return cv, None, c
    raise ValueError(k)


# ======================= text =======================
ST = {
    'ctx': (400, 66, np.array([46, 38, 36]) / 255),
    'key': (900, 100, CRIMSON),
    'keyO': (900, 84, np.array([176, 128, 0]) / 255),
    'keyC': (900, 84, CRIMSON),
    'keyG': (900, 84, np.array([176, 128, 0]) / 255),
    'big': (900, 108, np.array([46, 34, 32]) / 255),
    'bigG': (900, 124, np.array([176, 128, 0]) / 255),
    'huge': (900, 176, CRIMSON),
    'stop': (900, 160, CRIMSON),
    'stamp': (900, 100, CRIMSON),
    'kw': (900, 86, CRIMSON),
    'flow': (900, 118, CRIMSON),
}


def L(*ws):
    return [(w[0], w[1], w[2] if len(w) > 2 else 'ctx') for w in ws]


BLOCKS = [
    dict(y=300, out=2.72, lines=[L(('بعضی', 0.05), ('مسیرها', 0.42, 'key')), L(('با', 0.95), ('یک', 1.25), ('نام', 1.45, 'keyO'), ('شروع', 1.78), ('می‌شوند', 2.2))]),
    dict(y=290, out=5.98, lines=[L(('اما', 2.92), ('در', 3.2), ('همان', 3.55), ('نام', 3.95, 'keyO')), L(('متوقف', 4.33, 'stop')), L(('نمی‌مانند', 5.02, 'key'))]),
    dict(y=300, out=9.3, lines=[L(('دو', 6.3, 'bigG'), ('سال', 6.76, 'bigG'), ('پیش', 6.96, 'bigG')), L(('مسیری', 7.3), ('با', 7.88), ('دغدغهٔ', 8.04, 'keyO')), L(('معلمانی', 8.58, 'key'))]),
    dict(y=300, out=11.3, lines=[L(('آغاز', 9.44, 'big'), ('شد', 9.74, 'big')), L(('که', 10.04), ('باور', 10.5), ('داشتند', 10.8))]),
    dict(y=290, out=15.08, name='strike', lines=[L(('مدرسه', 11.5, 'huge')), L(('فقط', 12.14), ('محل', 12.58), ('آموزش', 13.04)), L(('کتاب', 13.66, 'keyO'), ('درسی', 14.14, 'keyO'), ('نیست', 14.7, 'keyC'))]),
    dict(y=300, out=17.4, lines=[L(('میدانی‌ست', 15.32, 'big')), L(('برای', 16.24), ('تربیت', 16.52), ('نسلی', 17.16, 'keyO'))]),
    dict(y=250, out=21.85, name='stamps', near=(.35, .12), lines=[L(('حق‌طلب', 17.6, 'stamp'))]),
    dict(y=250, out=21.85, name='stamps', near=(.56, .33), lines=[L(('ظلم‌ستیز', 18.42, 'stamp'))]),
    dict(y=250, out=21.85, name='stamps', near=(.41, .60), lines=[L(('مقاوم', 19.66, 'stamp'))]),
    dict(y=250, out=21.85, name='stamps', near=(.42, .86), lines=[L(('استکبارستیز', 20.44, 'stamp'))]),
    dict(y=290, out=29.05, lines=[L(('تلاشی', 24.1), ('برای', 25.0)), L(('شناسایی', 25.36, 'key'), ('و', 26.1), ('معرفی', 26.18, 'key')), L(('تجربه‌های', 26.78), ('تربیتی', 27.58), ('این', 28.3), ('معلمان', 28.62, 'keyO'))]),
    dict(y=300, out=31.3, lines=[L(('تجربه‌هایی', 29.3, 'big')), L(('که', 30.5), ('نشان', 30.66), ('داد', 31.0))]),
    dict(y=262, out=35.15, name='dissolve', lines=[L(('مقاومت', 31.36, 'huge')), L(('فقط', 32.24), ('یک', 32.56), ('مفهوم', 32.82), ('برای', 33.42)), L(('گفتن', 33.72, 'keyO'), ('و', 34.28), ('شنیدن', 34.4, 'keyO'), ('نیست', 34.88, 'keyC'))]),
    dict(y=262, out=40.6, name='flow', lines=[L(('بلکه', 35.36, 'key')), L(('در', 36.04), ('متن', 36.32), ('زندگی', 36.68), ('مدرسه', 37.2)), L(('و', 37.86), ('کنش‌های', 38.22, 'keyO'), ('دانش‌آموزان', 38.9, 'keyO')), L(('جاری', 39.94, 'flow'), ('می‌شود', 40.22, 'flow'))]),
    dict(y=300, out=45.25, lines=[L(('حالا', 41.68), ('این', 42.52), ('مسیر', 42.94, 'key')), L(('با', 43.38), ('نامی', 43.6), ('تازه', 44.02, 'keyG')), L(('ادامه', 44.62, 'big'), ('دارد', 45.06, 'big'))]),
    dict(y=262, out=54.65, lines=[L(('مها', 49.98, 'huge')), L(('آمده', 51.3), ('تا', 51.86), ('همان', 52.18), ('دغدغه', 52.54, 'keyO'), ('را', 53.08)), L(('جدی‌تر', 53.24, 'key'), ('دنبال', 53.9), ('کند', 54.3))]),
    dict(y=262, out=60.75, name='kw3', lines=[L(('با', 54.84)), L(('شناسایی،', 55.38, 'kw'), ('ترویج', 56.2, 'kw'), ('و', 56.75), ('تکثیر', 56.9, 'kw')), L(('تجربه‌های', 57.46), ('تربیتی', 58.18), ('معلمان', 58.96, 'keyO')), L(('در', 59.66), ('این', 59.96), ('عرصه', 60.24, 'keyO'))]),
    dict(y=262, out=64.42, wash_from=62.55, lines=[L(('الف‌تای', 61.08, 'bigG'), ('مقاومت', 61.8, 'bigG')), L(('آغاز', 62.66), ('این', 63.46), ('مسیر', 63.72, 'key'), ('بود', 64.16))]),
    dict(y=262, out=67.15, lines=[L(('مها', 64.88, 'huge')), L(('ادامهٔ', 65.24), ('همان', 66.5), ('راه', 67.04 - .3, 'key'), ('است', 67.3 - .3))]),
]


def layout_block(b):
    if 'layout' in b: return b['layout']
    items = []
    y = b['y']
    for ln in b['lines']:
        fs = b.get('fs', 1.0)
        sprs = [word_sprite(w, ST[s][0], int(ST[s][1] * fs), ST[s][2]) + (w, t, s) for (w, t, s) in ln]
        size = max(sp[3] for sp in sprs)
        lh = size * b.get('gap', 1.22)
        space = 0.28 * size
        if b.get('name') == 'kw3' and len(ln) == 3: space = 0.55 * size
        total = sum(sp[1] for sp in sprs) + space * (len(sprs) - 1)
        x = b.get('xc', W / 2) + total / 2
        for sp in sprs:
            rgba, adv, pad, sz, w, t, s = sp
            cx = x - adv / 2
            cy = y + lh / 2
            items.append(dict(rgba=rgba, cx=cx, cy=cy, w=w, t=t, s=s, adv=adv, size=sz))
            x -= adv + space
        y += lh
    b['layout'] = items
    b['bbox'] = (min(i['cx'] - i['adv'] / 2 for i in items), b['y'], max(i['cx'] + i['adv'] / 2 for i in items), y)
    return items


STAMP_BLOTS = ['b4_0', 'b5_11', 'b4_6', 'b5_15']
_tinted = {}


def tinted(name, col):
    k = (name, tuple(col))
    if k not in _tinted:
        s = sprite(name).copy()
        s[..., :3] = col[None, None, :] * (0.75 + 0.5 * s[..., :3].mean(-1, keepdims=True))
        _tinted[k] = np.clip(s, 0, 1)
    return _tinted[k]


def flow_warp(rgba, t, amp=10):
    h, w = rgba.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    mx = xx + np.sin(yy / 13 + t * 9) * amp * 0.5 + np.sin(xx / 40 - t * 6) * amp * 0.3
    my = yy + np.sin(xx / 60 - t * 5) * amp
    return cv2.remap(rgba, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)


def block_owner(b):
    if 'owner' not in b:
        tw = b['lines'][0][0][1]
        cands = [p for p in PLATES if p['t0'] <= tw < p['t1'] and p['kind'] in ('lay', 'img', 'logo')]
        b['owner'] = max(cands, key=lambda p: p['t0'])['name'] if cands else None
    return b['owner']


def draw_text(frame, t, camdx=0.0, owner=None, only=None, washbuf=None):
    for b in BLOCKS:
        if only is not None and b is not only: continue
        ow = block_owner(b)
        if owner is not None and ow != owner: continue
        if owner is None and ow in PL and PL[ow]['kind'] in ('lay', 'img'): continue
        washc = np.ones(3, np.float32) if owner is not None else PAPER
        items = layout_block(b)
        tin = items[0]['t'] - 0.1
        if t < tin - 0.2 or t > b['out'] + 0.6: continue
        # paper wash behind block
        x0, y0, x1, y1 = b['bbox']
        wa = c01((t - max(tin, b.get('wash_from', 0))) / 0.35) * (1 - c01((t - b['out'] - 0.1) / 0.35))
        if wa > 0:
            wash_mask = WASH_CACHE.get(id(b))
            if wash_mask is None:
                m = np.zeros((H // 4, W // 4), np.float32)
                cv2.ellipse(m, (int((x0 + x1) / 8), int((y0 + y1) / 8)), (int((x1 - x0) / 8 + 50), int((y1 - y0) / 8 + 26)), 0, 0, 360, 1, -1)
                m = cv2.GaussianBlur(m, (0, 0), 14)
                wash_mask = cv2.resize(m, (W, H))[..., None] * 0.62
                WASH_CACHE[id(b)] = wash_mask
            if washbuf is not None: np.maximum(washbuf, wash_mask * wa, out=washbuf)
            else: frame[:] = frame * (1 - wash_mask * wa) + washc[None, None, :] * wash_mask * wa
        for idx, it in enumerate(items):
            k = t - (it['t'] - 0.06)
            if k < 0: continue
            ko = t - (b['out'] + idx * 0.012)
            s = it['s']
            rgba = it['rgba']
            cx, cy = it['cx'] + camdx * 0.0, it['cy']
            alpha = 1.0; sc = 1.0; blur = 0; dy = 0; dx = 0; rot = 0
            if s == 'stop':
                p = c01(k / 0.22)
                dx = lerp(-520, 0, ease_out_cubic(p)) if p < 1 else 0
                # slide from the right (RTL flow) overshoot then hard stop with shake
                dx = lerp(220, 0, ease_out_cubic(p))

                alpha = c01(k / 0.08); blur = (1 - p) * 6
                sc = 1 + 0.12 * (1 - p)
            elif s in ('stamp',):
                sp = spring(k, 3.4, 7.5)
                sc = lerp(1.18, 1.0, ease_out_cubic(k / 0.7))
                alpha = c01(k / 0.07)
                br = tinted(['b1_21', 'b1_18', 'b1_19', 'b1_18'][idx % 4], GOLD).copy()
                bh, bw = br.shape[:2]
                pr = ease_out_cubic(k / 0.32)
                xs = 1 - np.arange(bw) / bw
                br[..., 3] *= clamp01((pr * 1.15 - xs) / 0.06)[None, :]
                bsx = (it['adv'] + 150) / bw
                paste(frame, br, cx, cy + it['size'] * 0.62, scale=bsx, sy=min(1.0, (it['size'] * 0.32) / (bh * bsx)), rot=[-2, 1.5, -1.5, 2][idx % 4], alpha=0.9 * (1 - c01(ko / 0.25)))
                drops = tinted(['b5_17', 'b1_26', 'b1_27', 'b4_5'][idx % 4], CRIMSON_D)
                paste(frame, drops, cx + (it['adv'] / 2 + 60) * (1 if idx % 2 else -1), cy - 20, scale=0.45 * ease_out_expo(k / 0.3), alpha=0.85 * (1 - c01(ko / 0.25)), rot=idx * 50)
                alpha = c01(k / 0.08)
            else:
                p = ease_out_expo(k / 0.38)
                alpha = c01(k / 0.2)
                blur = (1 - p) * 9
                dy = (1 - p) * 26
                sc = 0.93 + 0.07 * p
                if s in ('key', 'huge', 'keyC', 'kw', 'bigG'):
                    sp = spring(k, 2.6, 6.0)
                    sc = lerp(0.6, 1.0, sp)
                    dy = (1 - ease_out_cubic(k / 0.3)) * 30
            if s == 'flow' and k > 0:
                rgba = flow_warp(rgba, t, amp=lerp(5, 2.2, c01(k / 1.2)))
            if b.get('name') == 'dissolve' and it['w'] in ('گفتن', 'شنیدن') and t > 34.95:
                dk = (t - 34.95) / 0.5
                rgba = dissolve(rgba, dk, idx)
            if b.get('name') == 'kw3' and s == 'kw':
                kw_fx(frame, it, k, t, ko)
            if ko > 0:
                pe = ease_in_cubic(ko / 0.24)
                alpha *= 1 - pe; blur += pe * 10; dy -= pe * 30
            if alpha <= 0.003: continue
            # soft shadow (2.5D lift)
            if s not in ('stamp',):
                sh = rgba.copy(); sh[..., :3] = 0.15
                paste(frame, sh, cx + 5, cy + dy + 9, scale=sc, rot=rot, alpha=alpha * 0.16, blur=6 + blur)
            paste(frame, rgba, cx + dx, cy + dy, scale=sc, rot=rot, alpha=alpha, blur=blur)
        # block specials
        if b.get('name') == 'strike' and t > 14.62:
            strike(frame, b, t)


WASH_CACHE = {}


def strike(frame, b, t):
    its = [i for i in b['layout'] if i['w'] in ('کتاب', 'درسی')]
    x1 = max(i['cx'] + i['adv'] / 2 for i in its) + 20
    x0 = min(i['cx'] - i['adv'] / 2 for i in its) - 20
    cy = its[0]['cy'] + 8
    p = ease_out_cubic((t - 14.62) / 0.28)
    ko = t - b['out']
    if ko > 0.25: return
    br = tinted('b1_18', CRIMSON)
    h, w = br.shape[:2]
    sc = (x1 - x0) / w
    br = br.copy()
    # reveal right-to-left
    xs = 1 - np.arange(w) / w
    br[..., 3] *= clamp01((p * 1.1 - xs) / 0.05)[None, :]
    paste(frame, br, (x0 + x1) / 2, cy, scale=sc * 1.05, rot=-3, alpha=1 - c01(ko / 0.25))


def dissolve(rgba, p, seed):
    p = c01(p)
    h, w = rgba.shape[:2]
    n = DISS.get((h, w, seed))
    if n is None:
        n = cv2.resize(np.random.default_rng(seed).random((h // 6 + 1, w // 6 + 1)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
        n = (n - n.min()) / (n.max() - n.min())
        DISS[(h, w, seed)] = n
    out = rgba.copy()
    edge = clamp01((n - p * 1.1) / 0.08)
    out[..., 3] *= edge
    # ink colour shift near edge
    ring = clamp01(1 - np.abs(n - p * 1.1) / 0.1)
    out[..., :3] = out[..., :3] * (1 - ring[..., None] * 0.7) + INK * ring[..., None] * 0.7
    return out


DISS = {}


def kw_fx(frame, it, k, t, ko):
    return  # rule: no rings/ripples/copies over letters
    fade = 1 - c01(ko / 0.25) if ko > 0 else 1
    if it['w'] == 'شناسایی':
        ring = sprite('b5_16')
        sc = (it['adv'] + 40) / ring.shape[1] * lerp(1.6, 1.0, ease_out_expo(k / 0.5))
        paste(frame, ring, it['cx'], it['cy'] + 10, scale=sc, rot=lerp(-40, 0, ease_out_cubic(k / 0.9)), alpha=0.45 * c01(k / 0.3) * fade, mode='multiply')
    elif it['w'] == 'ترویج':
        for r in range(3):
            kk = k - r * 0.18
            if kk <= 0: continue
            pr = c01(kk / 0.9)
            m = np.zeros((420, 700, 4), np.float32)
            cv2.ellipse(m, (350, 210), (int(60 + 280 * ease_out_cubic(pr)), int(30 + 150 * ease_out_cubic(pr))), 0, 0, 360, (*GOLD.tolist(), 1.0), 3, cv2.LINE_AA)
            paste(frame, m, it['cx'], it['cy'] + 8, alpha=(1 - pr) * 0.8 * fade)
    elif it['w'] == 'تکثیر' and False:
        for r in range(1, 4):
            kk = k - 0.08 * r
            if kk <= 0: continue
            pr = ease_out_expo(kk / 0.5)
            cop = it['rgba'].copy()
            cop[..., :3] = [GOLD, CRIMSON, CRIMSON_D][r - 1]
            paste(frame, cop, it['cx'] - 26 * r * pr, it['cy'] - 16 * r * pr, alpha=0.32 * fade * (1 - 0.18 * r))


# ======================= particles =======================
PRNG = np.random.default_rng(5)
DUST = [(PRNG.random() * W, PRNG.random() * H, 2 + PRNG.random() * 7, PRNG.random() * 6.28, 0.3 + PRNG.random()) for _ in range(34)]
_dot = {}


def dot(r, blur):
    k = (int(r), int(blur))
    if k not in _dot:
        s = int(r * 2 + blur * 6 + 6)
        m = np.zeros((s, s), np.float32)
        cv2.circle(m, (s // 2, s // 2), int(r), 1.0, -1, cv2.LINE_AA)
        if blur: m = cv2.GaussianBlur(m, (0, 0), blur)
        rgba = np.dstack([np.ones((s, s, 3), np.float32) * GOLD, m])
        _dot[k] = rgba
    return _dot[k]


def particles(frame, t, pan):
    for i, (x, y, r, ph, sp) in enumerate(DUST):
        depth = 0.4 + (r / 9) * 1.6
        px = (x + math.sin(t * 0.6 * sp + ph) * 30 - pan[0] * depth * 0.35) % W
        py = (y - t * 22 * sp * depth - pan[1] * depth * 0.35) % (H + 100) - 50
        blur = 0 if r < 4 else (r - 3) * 1.6
        tw = 0.45 + 0.55 * (0.5 + 0.5 * math.sin(t * 3 * sp + ph * 3))
        paste(frame, dot(r * 0.8, blur), px, py, alpha=0.55 * tw, mode='over')


# foreground blurred ink blobs flying past during transitions (depth layer)
FG = []  # no ink splashes during transitions (camera moves only)


def fg_layer(frame, t):
    for f in FG:
        p = (t - f['t0']) / f['dur']
        if p < 0 or p > 1: continue
        y1 = H + 400 if f['y0'] < 0 else -400
        e = ease_io(p)
        x = lerp(f['x0'], f['x1'], e); y = lerp(f['y0'], y1, e)
        paste(frame, tinted(f['spr'], f['col']), x, y, scale=f['sc'] * 1.4, rot=f['rot'] + p * 40, alpha=0.75, blur=9, mode='over')


# ======================= drop (intro / outro) =======================
def drop_sprite(col):
    m = np.zeros((220, 120), np.float32)
    cv2.circle(m, (60, 160), 44, 1, -1, cv2.LINE_AA)
    pts = np.array([[60, 20], [20, 150], [100, 150]], np.int32)
    cv2.fillPoly(m, [pts], 1, cv2.LINE_AA)
    m = cv2.GaussianBlur(m, (0, 0), 2)
    hl = np.zeros_like(m); cv2.circle(hl, (44, 150), 10, 1, -1, cv2.LINE_AA); hl = cv2.GaussianBlur(hl, (0, 0), 4)
    rgb = np.ones((220, 120, 3), np.float32) * col + hl[..., None] * 0.35
    return np.dstack([np.clip(rgb, 0, 1), m])


DROP = drop_sprite(OLIVE_D)


# ======================= grade =======================
_yy, _xx = np.mgrid[0:H, 0:W].astype(np.float32)
VIG = (1 - 0.30 * clamp01(((_xx - W / 2) / (W * 0.75)) ** 2 + ((_yy - H / 2) / (H * 0.72)) ** 2) ** 1.4)[..., None].astype(np.float32)
del _yy, _xx
GRAIN = [(np.random.default_rng(100 + i).standard_normal((H // 2, W // 2)).astype(np.float32)) for i in range(6)]


def grade(img, fidx):
    img = clamp01(img)
    # gentle S-curve + warmth
    img = img + 0.06 * (img - 0.5) * (1 - np.abs(img - 0.5) * 2)
    img = img * np.array([1.01, 1.0, 0.975], np.float32)
    img = img * VIG
    g = cv2.resize(GRAIN[fidx % 6], (W, H), interpolation=cv2.INTER_LINEAR)[..., None]
    img = img + g * 0.012
    return clamp01(img)


# ======================= frame =======================
def active_plates(t):
    """returns list of (name) and transition affecting"""
    for tr in TRANS:
        if tr['t0'] <= t < tr['t0'] + tr['dur']:
            return tr
    return None


def current_plate(t):
    # last transition finished before t determines plate
    cur = 'v00'
    for tr in TRANS:
        if t >= tr['t0'] + tr['dur']: cur = tr['b']
    # special hard switch at logo match-cut
    if 45.98 <= t and cur == '06': cur = 'logo'
    return cur


def render(fidx):
    t = fidx / FPS - OFF
    if t >= 69.2:
        return v10raw(int((t - V10T) * 30) + 1)
    tr = active_plates(t)
    pan = (0, 0)
    vmix = None
    if tr:
        p = c01((t - tr['t0']) / tr['dur']); e = 0.5 - 0.5 * math.cos(math.pi * p)
        la, ga, ca = plate(tr['a'], t, cz=0.9 * e)
        if tr['kind'] == 'fadev':
            lb, gb, cb = plate(tr['b'], t)
            layer = la; vmix = (lb, ease_io(c01((p - 0.15) / 0.85)))
        elif tr['kind'] == 'glide':
            lb, gb, cb = plate(tr['b'], t)
            layer = glide(la, lb, tr.get('d', 'up'), p)
        else:
            lb, gb, cb = plate(tr['b'], t, cz=-1.0 * (1 - e))
            layer = la * lb
        gold = None
        cam = cb
    else:
        name = current_plate(t)
        layer, gold, cam = plate(name, t)
    if cam and 'u' in cam:
        pan = (cam['u'] * EW * S0, cam['v'] * EH * S0)
    base = paper(0, 0)
    frame = base * layer
    if gold is not None:
        frame = frame + gold[..., None] * np.array([1.0, 0.85, 0.45], np.float32) * 0.55
    # logo match-cut flash
    if 45.9 < t < 46.35:
        fl = math.exp(-((t - 46.0) / 0.09) ** 2)
        frame = frame * (1 - fl * 0.6) + np.array([1, .93, .72], np.float32) * fl * 0.6
    # intro: ink drop falls from the nib stroke onto paper, splashes, ribbon is born from it
    if -0.75 < t < -0.38:
        k = (t + 0.75) / 0.37
        y = lerp(-160, DROP_Y, ease_in_cubic(k))
        paste(frame, DROP, DROP_X, y - 60, scale=lerp(0.45, 0.6, k), sy=lerp(1.0, 1.25, k), alpha=1)
    if -0.4 < t < 1.2:
        k = t + 0.4
        ink_bloom(frame, DROP_X, DROP_Y, k)
    # outro: ink drop from nib -> logo bloom
    particles(frame, t, pan)
    fg_layer(frame, t)
    draw_text(frame, t)
    out = grade(frame, fidx)
    if vmix is not None:
        out = out * (1 - vmix[1]) + vmix[0] * vmix[1]
    return out


def glide(la, lb, d, p):
    """continuous camera travel across one long paper: old scene slides out, new one follows from the same direction (no blur, feathered edges)"""
    e = 0.5 - 0.5 * math.cos(math.pi * p)
    sx, sy = {'left': (-1, 0), 'right': (1, 0), 'up': (0, -1), 'down': (0, 1)}[d]
    D = 1.15
    la = 1 - (1 - la) * PLANE_EDGE; lb = 1 - (1 - lb) * PLANE_EDGE
    Ma = np.array([[1, 0, sx * W * D * e], [0, 1, sy * H * D * e], [0, 0, 1.0]])
    Mb = np.array([[1, 0, sx * W * D * (e - 1)], [0, 1, sy * H * D * (e - 1)], [0, 0, 1.0]])
    return warp(la, Ma, (1, 1, 1)) * warp(lb, Mb, (1, 1, 1))


def trans3d(la, lb, d, p):
    """camera glides across two planes in 3D: the old plane swings away, the new one swings in"""
    e = ease_io(p)
    dip = math.sin(math.pi * p)
    s = 1 - 0.16 * dip
    ang = 38
    sx, sy = {'left': (-1, 0), 'right': (1, 0), 'up': (0, -1), 'down': (0, 1)}[d]
    D = 1.08

    def M(off, a):
        return homography(W, H, .5, .5, s, rx=-sy * a, ry=sx * a, rz=0, ox=sx * W * D * off, oy=sy * H * D * off)
    la = 1 - (1 - la) * PLANE_EDGE; lb = 1 - (1 - lb) * PLANE_EDGE
    wa = warp(la, M(e, ang * e), (1, 1, 1)); wb = warp(lb, M(e - 1, -ang * (1 - e)), (1, 1, 1))
    return wa * wb


def _plane_edge():
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.minimum(np.minimum(xx, W - 1 - xx), np.minimum(yy, H - 1 - yy))
    nz = cv2.resize(fbm(W // 8, H // 8, 91, octaves=4, base=3), (W, H))
    m = np.clip((d - 20 + nz * 120) / 260, 0, 1)
    return (m * m * (3 - 2 * m))[..., None].astype(np.float32)


PLANE_EDGE = _plane_edge()


NIB_TIP = (540, 1028)
DROP_X, DROP_Y = 0, 0
LOGO_END_Y = 1250


def outro(frame, t):
    # drop forms at tip 68.3, falls 68.55-68.9, impact -> logo blooms
    if 68.2 < t < 68.95:
        k = t - 68.2
        grow = ease_out_cubic(k / 0.35)
        fall = ease_in_cubic((k - 0.35) / 0.35)
        y = lerp(NIB_TIP[1] + 20, LOGO_END_Y - 40, fall)
        paste(frame, DROP, NIB_TIP[0], y, scale=0.22 * grow + 0.05 * fall, alpha=1)
    if t > 68.9:
        k = t - 68.9
        # ink splash ring
        paste(frame, tinted('b4_4', OLIVE_D), 540, LOGO_END_Y, scale=lerp(0.2, 1.0, ease_out_expo(k / 0.3)), alpha=0.85 * (1 - c01((k - 0.15) / 0.5)), mode='multiply')
        # logo bloom: emblem scales up with spring, masked by growing ink circle
        sp = spring(k, 2.2, 5.5)
        lg = _logo.copy()
        sc = 0.165 * lerp(0.3, 1.0, sp)
        lh, lw = lg.shape[:2]
        yy, xx = np.mgrid[0:lh:8, 0:lw:8]
        d = np.sqrt((xx - lw / 2) ** 2 + (yy - lh * 0.55) ** 2) / (lh * 0.75)
        n = cv2.resize(fbm(lw // 8, lh // 8, 4, octaves=4, base=4), (d.shape[1], d.shape[0])) * 0.08
        m = clamp01((ease_out_cubic(k / 0.7) * 1.15 - d - n) / 0.06)
        lg[..., 3] *= cv2.resize(m.astype(np.float32), (lw, lh))
        paste(frame, lg, 540, LOGO_END_Y, scale=sc, alpha=1)
        # sheen
        if 69.6 < t < 70.6:
            pass


_BLOOM_NZ = None


def ink_bloom(frame, x, y, k, col=None):
    """organic ink diffusion (no vector blot): noisy radial front that spreads, feathers and settles into the ribbon"""
    global _BLOOM_NZ
    if _BLOOM_NZ is None:
        _BLOOM_NZ = (fbm(256, 256, 501, octaves=5, base=4) * 0.6 + fbm(256, 256, 502, octaves=3, base=24) * 0.4).astype(np.float32)
    col = OLIVE_D if col is None else col
    R = 260
    x0, y0 = int(x - R), int(y - R)
    yy, xx = np.mgrid[0:2 * R, 0:2 * R].astype(np.float32)
    d = np.sqrt((xx - R) ** 2 + (yy - R) ** 2) / R
    nz = cv2.resize(_BLOOM_NZ, (2 * R, 2 * R))
    ang = np.arctan2(yy - R, xx - R)
    fingers = 0.10 * np.sin(ang * 7 + nz * 6) + 0.18 * nz
    front = ease_out_expo(c01(k / 0.9)) * 0.85
    m = np.clip((front - d + fingers) / 0.12, 0, 1)
    core = np.clip((front * 0.45 - d + fingers * 0.5) / 0.1, 0, 1)
    a = (m * 0.32 + core * 0.45) * (1 - c01((k - 0.5) / 0.9))
    xa, ya = max(0, x0), max(0, y0); xb, yb = min(W, x0 + 2 * R), min(H, y0 + 2 * R)
    if xb <= xa or yb <= ya: return
    sub = a[ya - y0:yb - y0, xa - x0:xb - x0, None]
    frame[ya:yb, xa:xb] = frame[ya:yb, xa:xb] * (1 - sub * (1 - col))


def _drop_point():
    global DROP_X, DROP_Y
    import cv2 as _c
    Fk = LY.field('01__01_blue_stroke', 'stroke', 'top', None, 0)
    Fm = np.where(LY.alpha_lr('01__01_blue_stroke') > 0.3, Fk, 9)
    iy, ix = np.unravel_index(np.argmin(Fm), Fm.shape)
    ex, ey = ix * LY.F_, iy * LY.F_
    c = PL['01']['cam'](-0.4)
    M = homography(EW, EH, c['u'], c['v'], c['s'], c.get('rx', 0), c.get('ry', 0), c.get('rz', 0), c.get('ox', 0), c.get('oy', 0))
    pt = M @ np.array([ex, ey, 1.0]); DROP_X, DROP_Y = pt[0] / pt[2], pt[1] / pt[2]


_drop_point()

try:
    import json as _js
    for _k, _v in _js.load(open('/root/work/textpos.json')).items():
        _b = BLOCKS[int(_k)]; _b.update(fs=_v['fs'], xc=_v['xc'], y=_v['y'], hh=_v['hh']); _b.pop('layout', None)
except FileNotFoundError:
    pass


if __name__ == '__main__':
    import os
    a, b = int(sys.argv[1]), int(sys.argv[2])
    outdir = sys.argv[3]
    step = int(sys.argv[4]) if len(sys.argv) > 4 else 1
    os.makedirs(outdir, exist_ok=True)
    for f in range(a, b, step):
        img = render(f)
        cv2.imwrite(f'{outdir}/{f:05d}.png', (img[..., ::-1] * 255).astype(np.uint8), [cv2.IMWRITE_PNG_COMPRESSION, 1])
        print(f, flush=True)
