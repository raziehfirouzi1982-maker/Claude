import json, sys, numpy as np
sys.path.insert(0, '/home/user/scripts'); from wfk import *
d = json.load(open('wl02.json')); P2 = json.load(open('/mnt/project-files/aktischicht/hand/research/fit3_02.json'))
W, H, FL = d['W'], d['H'], d['focal']
pairs = []
for i, fr in enumerate(d['frames']):
    for S, rr in (('L', 0), ('R', 1)):
        g = P2[S]['P2'][i]
        if g is None or not P2[S]['ok'][i]: continue
        g = np.array(g); best = None
        for h in fr:
            if h['right'] != rr: continue
            c = np.array(h['box']).reshape(2, 2).mean(0); dd = np.linalg.norm(c - g.mean(0))
            if best is None or dd < best[0]: best = (dd, h)
        if best and best[0] < 80: pairs.append((g, best[1]))
print(len(pairs))
sub = pairs[::4]
res = []
for k, R0 in enumerate(rots24()):
    for s in (0.8, 1.0, 1.2):
        Jr = mano_rest(R0, s); e = [np.median(np.linalg.norm(proj(hand_cam(h, Jr), np.array(h['cam_t']), FL, W, H) - g, axis=1)) for g, h in sub]
        res.append((np.median(e), k, s))
res.sort(); print(res[:6]); k = res[0][1]; print(rots24()[k].tolist())
