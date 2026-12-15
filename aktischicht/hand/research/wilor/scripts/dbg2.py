import json, sys, numpy as np
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Rot
sys.path.insert(0, '/home/user/scripts'); exec(open('/home/user/scripts/dbg.py').read().split('for k, R0x')[0])
sub = pairs[::6]
def pj(R0x):
    Jr = mano_rest(R0x, 1.0); E = []
    for g, h in sub:
        q = hand_cam(h, Jr)[:, :2]; am, bm = q.mean(0), g.mean(0); A, B = q - am, g - bm
        U, S, Vt = np.linalg.svd(A.T @ B); R = (U @ Vt).T; s = S.sum() / (A ** 2).sum()
        E.append(np.linalg.norm((A @ R.T) * s + bm - g, axis=1))
    return np.array(E)
best = None
for k in (12, 14, 4, 7):
    R0x = rots24()[k]
    f = lambda v: np.clip(pj(Rot.from_rotvec(v).as_matrix() @ R0x), 0, 50).ravel()
    v = least_squares(f, np.zeros(3), diff_step=1e-3).x
    E = pj(Rot.from_rotvec(v).as_matrix() @ R0x); m = np.median(E)
    print(k, np.degrees(v).round(1), round(float(m), 1), np.median(E, 0).round(0))
    if best is None or m < best[0]: best = (m, Rot.from_rotvec(v).as_matrix() @ R0x)
json.dump({'R0': best[1].tolist()}, open('/home/user/w/wcal.json', 'w'))
