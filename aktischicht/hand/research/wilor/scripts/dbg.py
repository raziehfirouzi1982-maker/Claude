import json, sys, numpy as np, cv2
sys.path.insert(0, '/home/user/scripts'); exec(open('/home/user/scripts/calib.py').read().split('sub = pairs')[0])
cal = json.load(open('wcal.json')); R0 = np.array(cal['R0'])
def proc2(a, b):  # similarity-align a to b in 2D, return median err
    am, bm = a.mean(0), b.mean(0); A, B = a - am, b - bm
    U, S, Vt = np.linalg.svd(A.T @ B); R = (U @ Vt).T; s = S.sum() / (A ** 2).sum()
    return np.median(np.linalg.norm((A @ R.T) * s + bm - b, axis=1)), s
for k, R0x in enumerate(rots24()):
    Jr = mano_rest(R0x, 1.0); e = []
    for g, h in pairs[::5]:
        p = hand_cam(h, Jr); q = p[:, :2] / 1.0   # orthographic
        e.append(proc2(q, g)[0])
    print(k, round(float(np.median(e)), 1))
