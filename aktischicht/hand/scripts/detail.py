# Procedural anatomical skin detail, computed per texel from baked rest-pose position/normal maps.
# Output: height (mm), albedo (linear RGB), roughness, masks -> npz
import numpy as np, json, sys, time
from scipy.spatial import cKDTree
R = int(sys.argv[1]) if len(sys.argv) > 1 else 4096
t0 = time.time()
G = np.load(f'/home/claude/work/hand/geo{R}.npz')
valid = G['valid'] > 0.5
P = G['pos'][valid].astype(np.float64)
N = G['nor'][valid].astype(np.float64); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
NAIL = np.clip(G['nail'][valid], 0, 1)
M = len(P); print('texels', M)
B = json.load(open('/home/claude/work/hand/bones_R.json'))
V = lambda a: np.array(a, float)
rng = np.random.default_rng(7)

# ---------- noise ----------
TAB = rng.uniform(-1, 1, 1 << 20)
def vnoise(p, s, seed=0):
    q = p * s + seed * 17.123
    i = np.floor(q).astype(np.int64); f = q - i; f = f * f * f * (f * (f * 6 - 15) + 10)
    out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                h = ((i[:, 0] + dx) * 73856093 ^ (i[:, 1] + dy) * 19349663 ^ (i[:, 2] + dz) * 83492791) & ((1 << 20) - 1)
                w = (f[:, 0] if dx else 1 - f[:, 0]) * (f[:, 1] if dy else 1 - f[:, 1]) * (f[:, 2] if dz else 1 - f[:, 2])
                out = out + w * TAB[h]
    return out
def fbm(p, s, oct=4, seed=0):
    a, t, n = 1.0, 0, 0
    for o in range(oct):
        t = t + a * vnoise(p, s * 2 ** o, seed + o); n += a; a *= 0.5
    return t / n
def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# ---------- bones ----------
names = [n for n in B if n.startswith(('finger', 'metacarpal', 'wrist', 'lowerarm'))]
segd = []
for n in names:
    h, t = V(B[n]['h']), V(B[n]['t']); d = t - h; L = np.linalg.norm(d)
    u = np.clip(((P - h) @ d) / (L * L), 0, 1)
    segd.append(np.linalg.norm(P - (h + u[:, None] * d), axis=1))
segd = np.stack(segd, 1); near = np.array(names)[segd.argmin(1)]
del segd
def finger_of(f): return np.char.startswith(near, f'finger{f}-')
# dorsal direction per finger from nail normals
DOR = {}
for f in range(1, 6):
    sel = (NAIL > 0.6) & (near == f'finger{f}-3.R')
    DOR[f] = N[sel].mean(0); DOR[f] /= np.linalg.norm(DOR[f])
print('dorsal dirs', {k: v.round(2) for k, v in DOR.items()})

H = np.zeros(M)          # height, mm
crease = np.zeros(M)     # darkening mask
red = np.zeros(M)        # redness mask
rough_add = np.zeros(M)

# per-texel finger frame
fid = np.zeros(M, int)
for f in range(1, 6): fid[finger_of(f)] = f
dorsal = np.zeros(M); palmar = np.zeros(M)
hand_dor = np.array([0, 0, 1.0])
for f in range(0, 6):
    s = fid == f
    d = DOR[f] if f else hand_dor
    c = N[s] @ d
    dorsal[s] = sstep(0.05, 0.55, c); palmar[s] = sstep(0.05, 0.55, -c)

def joint_frame(bn):
    h, t = V(B[bn]['h']), V(B[bn]['t']); ax = (t - h) / np.linalg.norm(t - h); return h, ax

# ---------- 1. micro relief: skin-line cells + pores ----------
t1 = time.time()
dens_pts = P[rng.random(M) < (0.09e-3 / 1) ** 0 * 0.0]  # placeholder
# seed density: ~1 seed per 0.35 mm^2 => texel area ~ (0.09mm)^2 -> prob = 0.0081/0.35
area_tex = 0.0
SC = (2048 / R) ** 2
seeds = P[rng.random(M) < 0.022 * SC]
tree = cKDTree(seeds)
dd, _ = tree.query(P, k=2, workers=4)
edge = dd[:, 1] - dd[:, 0]
cells = np.exp(-(edge / 0.00015) ** 2)
H -= 0.07 * cells * (0.6 + 0.4 * dorsal.clip(0,1) if False else 1)
del dd, tree
# finer pores
pseeds = P[rng.random(M) < 0.006 * SC]
dp, _ = cKDTree(pseeds).query(P, k=1, workers=4)
pores = np.exp(-(dp / 0.00006) ** 2)
H -= 0.045 * pores * (1 - NAIL)
print('micro', round(time.time() - t1, 1))

# ---------- 2. dermal ridges (fingerprints + palm) ----------
ridge_lam = 0.00048
for f in range(1, 6):
    bn = f'finger{f}-3.R'; h, ax = joint_frame(bn); L = np.linalg.norm(V(B[bn]['t']) - h)
    d = DOR[f] - ax * (DOR[f] @ ax); d /= np.linalg.norm(d); lat = np.cross(ax, d)
    c = h + ax * L * 0.55 - d * 0.006
    s = (near == bn)
    q = P[s] - c
    u = q @ ax; v = q @ lat
    warp = 0.0005 * fbm(P[s], 900, 2, 3 + f)
    phase = np.sqrt((u * 0.75) ** 2 + v ** 2) + warp
    rid = 0.5 + 0.5 * np.cos(2 * np.pi * phase / ridge_lam)
    # occasional ridge endings
    rid *= sstep(-0.6, 0.2, vnoise(P[s], 3000, 11 + f))
    H[s] += 0.022 * rid * palmar[s]
# parallel ridges elsewhere on palm side
s = (palmar > 0) & ~np.char.endswith(near, '-3.R') & ~np.char.startswith(near, 'lowerarm')
warp = 0.0012 * fbm(P[s], 300, 2, 21)
phase = P[s] @ np.array([0.35, 0.94, 0.0]) + warp
H[s] += 0.012 * (0.5 + 0.5 * np.cos(2 * np.pi * phase / 0.00052)) * palmar[s]

# ---------- 3. dorsal knuckle wrinkles ----------
def knuckle(bn, f, rad, n_lines, depth, sp):
    h, ax = joint_frame(bn)
    d = DOR[f] - ax * (DOR[f] @ ax); d /= np.linalg.norm(d); lat = np.cross(ax, d)
    q = P - h; u = q @ ax; v = q @ lat; w = q @ d
    s = (np.abs(u) < rad * 1.6) & (w > 0) & (np.abs(v) < rad * 1.8)
    s &= (fid == f) | (fid == 0)
    u, v = u[s], v[s]
    wob = 0.0007 * fbm(P[s], 700, 3, hash(bn) % 97)
    r = np.sqrt((u * 1.0) ** 2 + (v * 0.38) ** 2) + wob
    env = np.exp(-(np.sqrt(u ** 2 + (v * 0.6) ** 2) / rad) ** 2) * dorsal[s]
    lines = np.abs(np.sin(np.pi * (u + 0.25 * wob) / sp + 0.4 * vnoise(P[s], 900, 5)))
    g = (1 - lines) ** 6  # sharp grooves
    brk = sstep(-0.5, 0.3, vnoise(P[s], 1100, 9))
    H[s] -= depth * g * env * brk
    crease[s] += 0.3 * g * env * brk
    red[s] += 0.8 * np.exp(-(np.sqrt(u ** 2 + (v * 0.7) ** 2) / (rad * 1.1)) ** 2) * dorsal[s]
    rough_add[s] += 0.06 * env
for f in range(2, 6):
    knuckle(f'finger{f}-2.R', f, 0.0062, 6, 0.20, 0.0012)   # PIP
    knuckle(f'finger{f}-3.R', f, 0.0040, 4, 0.12, 0.0010)   # DIP
    knuckle(f'finger{f}-1.R', f, 0.0070, 3, 0.07, 0.0017)  # MCP (softer)
knuckle('finger1-3.R', 1, 0.0050, 5, 0.18, 0.0012)
knuckle('finger1-2.R', 1, 0.0055, 3, 0.04, 0.0015)

# ---------- 4. palmar flexion creases ----------
def pcrease(bn, f, off, depth, width, half_len):
    h, ax = joint_frame(bn)
    d = DOR[f] - ax * (DOR[f] @ ax); d /= np.linalg.norm(d); lat = np.cross(ax, d)
    q = P - h; u = q @ ax - off; w = q @ d; v = q @ lat
    s = (np.abs(u) < 0.004) & (w < 0) & (fid == f)
    u = u[s] + 0.00025 * fbm(P[s], 500, 2, int(off * 1e5) % 50)
    g = np.exp(-(u / width) ** 2) * palmar[s] * sstep(half_len * 1.25, half_len * 0.6, np.abs(v[s]))
    H[s] -= depth * g; crease[s] += 0.55 * g; rough_add[s] += 0.08 * g
for f in range(2, 6):
    pcrease(f'finger{f}-3.R', f, -0.0007, 0.30, 0.00045, 0.008)
    pcrease(f'finger{f}-2.R', f, -0.0012, 0.30, 0.00045, 0.008)
    pcrease(f'finger{f}-2.R', f, 0.0011, 0.22, 0.0004, 0.008)
    pcrease(f'finger{f}-1.R', f, 0.0140, 0.30, 0.0005, 0.009)
pcrease('finger1-3.R', 1, -0.0005, 0.25, 0.0003, 0.010)
pcrease('finger1-2.R', 1, 0.0015, 0.16, 0.0003, 0.010)

# ---------- 5. palm lines ----------
K = {f: V(B[f'finger{f}-1.R']['h']) for f in range(2, 6)}
def bez(p0, p1, p2, n=80):
    t = np.linspace(0, 1, n)[:, None]; return (1 - t) ** 2 * p0 + 2 * (1 - t) * t * p1 + t * t * p2
lines = [
    (bez(V([K[5][0] + 0.013, K[5][1] - 0.024]), V([K[4][0], K[4][1] - 0.012]), V([(K[2][0] + K[3][0]) / 2, K[3][1] - 0.006])), 0.42, 0.00045),  # heart
    (bez(V([K[2][0] - 0.013, K[2][1] - 0.024]), V([K[3][0], K[3][1] - 0.036]), V([K[4][0] + 0.010, K[4][1] - 0.046])), 0.40, 0.00045),  # head
    (bez(V([K[2][0] - 0.013, K[2][1] - 0.024]), V([K[2][0] + 0.004, 0.034]), V([(K[3][0] + K[2][0]) / 2 + 0.004, 0.008])), 0.42, 0.00048),  # life
    (bez(V([(K[4][0] + K[3][0]) / 2, 0.012]), V([(K[4][0] + K[3][0]) / 2 - 0.002, 0.04]), V([K[3][0], K[3][1] - 0.03])), 0.12, 0.0003),  # faint fate
]
palm = (fid == 0) & (N[:, 2] < -0.25) & (P[:, 1] > -0.004) & (P[:, 1] < max(k[1] for k in K.values()) + 0.002)
s = palm
xy = P[s, :2] + 0.0006 * np.stack([fbm(P[s], 130, 2, 31), fbm(P[s], 130, 2, 32)], 1)
for pts, depth, width in lines:
    tr = cKDTree(pts); dist, idx = tr.query(xy, workers=4)
    # taper at ends
    tt = idx / (len(pts) - 1); taper = sstep(0, 0.12, tt) * sstep(1.0, 0.85, tt)
    g = (0.7 * np.exp(-(dist / (width * 1.8)) ** 2) + 0.3 * np.exp(-(dist / (width * 0.45)) ** 2)) * taper * sstep(-0.25, -0.5, N[s, 2])
    H[s] -= depth * 1.4 * g; crease[s] += 0.55 * g; rough_add[s] += 0.08 * g
# minor random palm creases
for k in range(26):
    c = V([rng.uniform(K[2][0], K[5][0]), rng.uniform(0.01, K[3][1] - 0.02)]); a = rng.uniform(0, np.pi)
    dv = V([np.cos(a), np.sin(a)]) * rng.uniform(0.004, 0.012)
    pts = bez(c - dv, c + V([-dv[1], dv[0]]) * 0.3, c + dv, 30)
    dist, idx = cKDTree(pts).query(xy, workers=4)
    tt = idx / 29; g = np.exp(-(dist / 0.0005) ** 2) * sstep(0, 0.3, tt) * sstep(1, 0.7, tt) * sstep(-0.25, -0.5, N[s, 2])
    H[s] -= 0.10 * g; crease[s] += 0.15 * g
# wrist creases
s = (N[:, 2] < -0.3) & (P[:, 1] < 0.006) & (P[:, 1] > -0.02)
for y0, dpt in [(-0.001, 0.22), (-0.007, 0.16), (-0.013, 0.08)]:
    y = P[s, 1] - y0 - 0.006 * (P[s, 0] / 0.03) ** 2 + 0.0004 * fbm(P[s], 300, 2, int(-y0 * 1e4))
    g = np.exp(-(y / 0.0006) ** 2) * sstep(0.028, 0.015, np.abs(P[s, 0])) * sstep(-0.3, -0.6, N[s, 2])
    H[s] -= dpt * 1.3 * g; crease[s] += 0.45 * g

# ---------- 6. dorsal veins + tendons ----------
dors = (N[:, 2] > 0.2) & (P[:, 1] < K[3][1] - 0.008)
s = dors; xy = P[s, :2] + 0.0012 * np.stack([fbm(P[s], 120, 2, 41), fbm(P[s], 120, 2, 42)], 1)
vein = np.zeros(s.sum())
VE = [
    bez(V([0.006, -0.07]), V([0.010, 0.01]), V([(K[3][0] + K[4][0]) / 2, K[3][1] - 0.015])),
    bez(V([0.014, 0.03]), V([0.022, 0.05]), V([(K[4][0] + K[5][0]) / 2, K[4][1] - 0.012])),
    bez(V([-0.012, -0.06]), V([-0.016, 0.02]), V([(K[2][0] + K[3][0]) / 2, K[2][1] - 0.016])),
    bez(V([0.002, 0.045]), V([0.006, 0.040]), V([0.016, 0.036]), 30),
    bez(V([-0.004, 0.06]), V([-0.006, 0.05]), V([-0.012, 0.042]), 30),
]
for i, pts in enumerate(VE):
    dist, idx = cKDTree(pts).query(xy, workers=4)
    tt = idx / (len(pts) - 1)
    g = np.exp(-(dist / 0.0011) ** 2) * sstep(0, 0.15, tt) * sstep(1, 0.85, tt) * (0.55 + 0.45 * vnoise(P[s], 90, 50 + i))
    vein = np.maximum(vein, g)
H[s] += 0.32 * vein * sstep(0.2, 0.5, N[s, 2])
veinmask = np.zeros(M); veinmask[s] = vein * sstep(0.2, 0.5, N[s, 2])
# extensor tendons
for f in range(2, 6):
    pts = bez(V([K[f][0] * 0.35, 0.0]), V([K[f][0] * 0.7, K[f][1] * 0.6]), V([K[f][0], K[f][1] - 0.004]))
    dist, idx = cKDTree(pts).query(xy, workers=4); tt = idx / 79
    g = np.exp(-(dist / 0.0018) ** 2) * sstep(0.3, 0.95, tt)
    H[s] += 0.22 * g * sstep(0.2, 0.5, N[s, 2])

# ---------- 7. nails ----------
nl = NAIL
plate = sstep(0.25, 0.75, nl)
H += 0.0 * plate
fold = np.exp(-((nl - 0.18) / 0.12) ** 2)        # groove around plate (nail fold)
H -= 0.12 * fold
# longitudinal micro ridges on plate
for f in range(1, 6):
    bn = f'finger{f}-3.R'; h, ax = joint_frame(bn)
    d = DOR[f] - ax * (DOR[f] @ ax); d /= np.linalg.norm(d); lat = np.cross(ax, d)
    s = (near == bn) & (nl > 0.2)
    v = (P[s] - h) @ lat
    H[s] += 0.012 * np.sin(2 * np.pi * v / 0.00035 + 2 * vnoise(P[s], 400, 70 + f)) * plate[s]
nail_u = np.zeros(M)  # 0 at cuticle -> 1 at tip (along finger axis)
for f in range(1, 6):
    bn = f'finger{f}-3.R'; h, ax = joint_frame(bn)
    s = (near == bn) & (nl > 0.05)
    u = (P[s] - h) @ ax
    if s.sum(): nail_u[s] = (u - np.percentile(u, 2)) / (np.percentile(u, 98) - np.percentile(u, 2) + 1e-6)
H -= np.where(plate > 0.5, 0.6, 1.0) * 0  # keep

# wrinkle-free plate: suppress micro relief on nail
# (micro relief already subtracted; add back proportionally)
H += plate * (0.022 * cells + 0.03 * pores * 0)

# ---------- 8. colour ----------
def srgb2lin(c): c = np.array(c) / 255.0; return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
base_d = srgb2lin([206, 149, 120])   # dorsal / forearm
base_p = srgb2lin([226, 165, 138])   # palm
redc = srgb2lin([196, 112, 98])
pal = sstep(-0.1, -0.55, N[:, 2]) * (fid == 0) + palmar * (fid > 0)
pal = np.clip(pal, 0, 1)
col = base_d[None] * (1 - pal[:, None]) + base_p[None] * pal[:, None]
# fingertip / palm redness
tipr = np.zeros(M)
for f in range(1, 6):
    bn = f'finger{f}-3.R'; h, ax = joint_frame(bn); L = np.linalg.norm(V(B[bn]['t']) - h)
    tipr = np.maximum(tipr, sstep(0.0, 0.9, ((P - h) @ ax) / L) * (fid == f))
thenar = np.exp(-(np.linalg.norm(P[:, :2] - V([K[2][0] - 0.004, 0.025]), axis=1) / 0.016) ** 2) * pal
hypo = np.exp(-(np.linalg.norm(P[:, :2] - V([K[5][0] + 0.004, 0.03]), axis=1) / 0.014) ** 2) * pal
red = np.clip(red * 0.55 + tipr * 0.45 + thenar * 0.30 + hypo * 0.28 + 0.14 * pal * (fid > 0), 0, 1)
red *= 0.8 + 0.4 * (fbm(P, 220, 3, 80) * 0.5 + 0.5)
col = col * (1 - red[:, None] * 0.55) + redc[None] * red[:, None] * 0.55
# mottling
m1 = fbm(P, 180, 4, 90); m2 = fbm(P, 900, 3, 91)
col *= (1 + 0.10 * m1 + 0.05 * m2)[:, None]
col[:, 0] *= 1 + 0.03 * fbm(P, 300, 3, 92)
col[:, 2] *= 1 - 0.03 * fbm(P, 300, 3, 93)
# freckles / small moles on dorsum + forearm
fr = P[(rng.random(M) < 2.0e-6 * SC) & (N[:, 2] > 0.1) & (fid == 0)]
if len(fr):
    dfr, ifr = cKDTree(fr).query(P, workers=4)
    rad = 0.00035 + 0.0005 * (np.abs(np.sin(ifr * 12.9898)) )
    spot = np.exp(-(dfr / rad) ** 2) * (0.25 + 0.5 * np.abs(np.sin(ifr * 78.233)))
    col *= (1 - spot[:, None] * np.array([0.30, 0.42, 0.50])[None])
# hair follicles on forearm dorsal (fine dots)
fol = P[(rng.random(M) < 0.004 * SC) & (P[:, 1] < -0.015) & (N[:, 2] > -0.2)]
dfo, _ = cKDTree(fol).query(P, workers=4)
folm = np.exp(-(dfo / 0.00007) ** 2) * sstep(-0.01, -0.04, P[:, 1])
col *= (1 - 0.35 * folm[:, None])
# creases darker, cells subtly darker
col *= (1 - np.clip(crease, 0, 1)[:, None] * np.array([0.16, 0.22, 0.22])[None])
col *= (1 - 0.06 * cells[:, None] * (1 - plate[:, None]))
# veins tint
col = col * (1 - veinmask[:, None] * 0.10) + veinmask[:, None] * 0.10 * srgb2lin([150, 140, 150])[None]
# nails
nail_col = srgb2lin([226, 170, 160]) * (1 + 0.05 * fbm(P, 600, 2, 95))[:, None]
lun = sstep(0.32, 0.12, nail_u) * plate
nail_col = nail_col * (1 - lun[:, None] * 0.6) + srgb2lin([240, 222, 214])[None] * lun[:, None] * 0.6
edge_w = sstep(0.86, 0.98, nail_u) * plate
nail_col = nail_col * (1 - edge_w[:, None] * 0.6) + srgb2lin([238, 228, 215])[None] * edge_w[:, None] * 0.6
cut = fold * (1 - plate)
col = col * (1 - plate[:, None]) + nail_col * plate[:, None]
col = col * (1 - 0.25 * cut[:, None]) + srgb2lin([236, 200, 184])[None] * 0.25 * cut[:, None]

# ---------- 9. roughness ----------
rough = 0.50 + 0.04 * pal + 0.06 * fbm(P, 500, 3, 99) + rough_add + 0.10 * cells - 0.05 * tipr * pal
rough = rough * (1 - plate) + (0.20 + 0.04 * fbm(P, 800, 2, 98)) * plate
rough = np.clip(rough, 0.15, 0.85)
sss = 1 - 0.7 * plate

def back(a, fill=0.0):
    sh = (R, R) + a.shape[1:]
    out = np.full(sh, fill, np.float32); out[valid] = a; return out
np.savez_compressed(f'/home/claude/work/hand/detail{R}.npz', H=back(H), col=back(col), rough=back(rough, 0.5), nail=back(plate), crease=back(np.clip(crease, 0, 1)))
print('H range mm', np.percentile(H, [1, 50, 99]).round(3), 'time', round(time.time() - t0, 1))
