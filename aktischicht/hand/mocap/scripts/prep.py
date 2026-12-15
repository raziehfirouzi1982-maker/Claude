# identity assignment, gap filling, smoothing, 3D placement in a top-down camera frame
import json, sys, numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.optimize import linear_sum_assignment
tj, out, vid = sys.argv[1], sys.argv[2], sys.argv[3]
KEYS = json.load(open('/home/claude/work/track/keys.json'))[vid]
T = json.load(open(tj)); W, H, fps = T['w'], T['h'], T['fps']; N = len(T['frames'])
HFOV = np.radians(65); f = (W / 2) / np.tan(HFOV / 2)
prior = {'L': np.array([0.22, 0.45]), 'R': np.array([0.62, 0.92])}
D = {s: {'img': np.full((N, 21, 3), np.nan), 'world': np.full((N, 21, 3), np.nan)} for s in 'LR'}
last = {'L': None, 'R': None}
for i, hs in enumerate(T['frames']):
    if not hs: continue
    sides = ['L', 'R']; C = np.zeros((len(hs), 2))
    for k, h in enumerate(hs):
        c = np.array(h['img'])[[0, 5, 9, 13, 17], :2].mean(0)
        for j, s in enumerate(sides):
            ref = last[s][1] if (last[s] is not None and i - last[s][0] < 20) else prior[s]
            C[k, j] = np.linalg.norm(c - ref) + (0 if last[s] is not None and i - last[s][0] < 20 else 0.15)
    rows, cols = linear_sum_assignment(C)
    for k, j in zip(rows, cols):
        if C[k, j] > 0.6: continue
        s = sides[j]; h = hs[k]
        D[s]['img'][i] = h['img']; D[s]['world'][i] = h['world']
        last[s] = (i, np.array(h['img'])[[0, 5, 9, 13, 17], :2].mean(0))
res = {'fps': fps, 'w': W, 'h': H, 'f': f, 'N': N}
for s in 'LR':
    img = D[s]['img']; wl = D[s]['world']; ok = ~np.isnan(img[:, 0, 0])
    print(s, 'detected', ok.sum(), '/', N)
    # 3D camera-space points: depth from metric palm length vs image length
    L_w = np.linalg.norm(wl[:, 9] - wl[:, 0], axis=1)
    px = img[..., :2] * np.array([W, H])
    L_i = np.linalg.norm(px[:, 9] - px[:, 0], axis=1)
    # use a more stable size: mean of several palm edges
    def L(a, b, arr): return np.linalg.norm(arr[:, a] - arr[:, b], axis=1)
    Lw = (L(0, 5, wl) + L(0, 17, wl) + L(5, 17, wl) + L(0, 9, wl)) / 4
    Li = (L(0, 5, px) + L(0, 17, px) + L(5, 17, px) + L(0, 9, px)) / 4
    depth = f * Lw / np.maximum(Li, 1)
    idx = np.arange(N)
    def fill(a):
        a = a.copy(); m = ~np.isnan(a)
        if m.sum() == 0: return a
        return np.interp(idx, idx[m], a[m])
    from scipy.ndimage import median_filter
    depth = np.where(ok & (depth > 0.25) & (depth < 0.65), depth, np.nan)
    depth = fill(depth)
    med = np.nanmedian(depth); depth = med + np.clip(median_filter(depth, 15) - med, -0.05, 0.05)
    depth = gaussian_filter1d(depth, 8)
    depth = np.clip(depth - (0.06 if s == 'R' else 0.0), 0.33, 0.44)
    cx = fill(np.where(ok, px[:, 0, 0], np.nan)); cy = fill(np.where(ok, px[:, 0, 1], np.nan))
    cx = gaussian_filter1d(cx, 1.5); cy = gaussian_filter1d(cy, 1.5)
    # wrist camera coords (x right, y down, z forward)
    wx = (cx - W / 2) / f * depth; wy = (cy - H / 2) / f * depth
    # local landmark shape (world landmarks, camera-aligned axes), fill + smooth per coordinate
    shape = wl - wl[:, :1]
    for j in range(21):
        for c in range(3):
            shape[:, j, c] = gaussian_filter1d(fill(np.where(ok, shape[:, j, c], np.nan)), 1.2)
    # scene frame (Blender, top-down camera at origin looking -Z): X = x_cam, Y = -y_cam, Z = -z_cam
    conv = lambda a: np.stack([a[..., 0], -a[..., 1], -a[..., 2]], -1)
    wrist = conv(np.stack([wx, wy, depth], -1))
    # overrides for gaps from authored keys
    keys = KEYS[s]; w = np.zeros(N); ov = [None] * N
    if keys:
        kt = np.array([k[0] for k in keys]) * fps
        gap = ~ok.copy()
        # only gaps that overlap the keyed span
        span = (idx >= kt.min() - 3) & (idx <= kt.max() + 3)
        g = gap & span
        # grow small: a gap frame count
        w = gaussian_filter1d(g.astype(float), 3); w = np.clip(w * 1.6, 0, 1); w[g] = 1
        dmed = float(np.median(depth))
        for i in np.where(w > 0)[0]:
            j = np.searchsorted(kt, i)
            j0 = max(0, min(j - 1, len(keys) - 1)); j1 = min(j, len(keys) - 1)
            a = 0.0 if j0 == j1 else (i - kt[j0]) / (kt[j1] - kt[j0]); a = np.clip(a, 0, 1); a = a * a * (3 - 2 * a)
            k0, k1 = keys[j0], keys[j1]
            u = k0[1] + (k1[1] - k0[1]) * a; v = k0[2] + (k1[2] - k0[2]) * a
            yaw = k0[3] + (k1[3] - k0[3]) * a; pit = k0[4] + (k1[4] - k0[4]) * a; rol = k0[5] + (k1[5] - k0[5]) * a
            pose = k0[6] if a < 0.5 else k1[6]
            d = 0.41
            X = (u * W - W / 2) / f * d; Y = -((v * H - H / 2) / f * d); Z = -d
            ov[int(i)] = {'wrist': [X, Y, Z], 'yaw': yaw, 'pitch': pit, 'roll': rol, 'pose': pose}
    shp = conv(shape)
    # chirality / palm-facing check from reliable 2D landmarks
    pi = np.stack([fill(np.where(ok, px[:, j, c], np.nan)) for j in range(21) for c in range(2)], 1).reshape(N, 21, 2)
    pi[..., 1] *= -1
    a2 = pi[:, 5] - pi[:, 0]; b2 = pi[:, 17] - pi[:, 0]; cr = a2[:, 0] * b2[:, 1] - a2[:, 1] * b2[:, 0]
    cr = gaussian_filter1d(cr, 2)
    dorsal_up_2d = (cr < 0) if s == 'R' else (cr > 0)
    y3 = shp[:, 9] - shp[:, 0]; xr = (shp[:, 17] - shp[:, 5]) if s == 'R' else (shp[:, 5] - shp[:, 17])
    z3 = np.cross(xr, y3)
    dorsal_up_3d = z3[:, 2] > 0
    flip = dorsal_up_2d != dorsal_up_3d
    # only trust 2D when the palm is not edge-on
    flip &= np.abs(cr) > 0.15 * (np.linalg.norm(a2, axis=1) * np.linalg.norm(b2, axis=1))
    shp[flip, :, 2] *= -1
    print(s, 'flipped frames', int(flip.sum()))
    res[s] = {'wrist': wrist.tolist(), 'shape': shp.tolist(), 'ok': ok.tolist(), 'w': w.tolist(), 'ov': ov}
    print(s, 'depth range', np.percentile(depth, [5, 50, 95]).round(3))
json.dump(res, open(out, 'w'))
