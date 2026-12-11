# numpy FK of WiLoR MANO rotations on a surrogate rest skeleton (the project rig's right hand), MANO-free
import json, numpy as np
RIG = json.load(open('/home/user/w/rig.json'))
LM = {0: ('wrist', 'h'), 1: ('finger1-1', 'h'), 2: ('finger1-2', 'h'), 3: ('finger1-3', 'h'), 4: ('finger1-3', 't')}
for fi, b in zip(range(2, 6), [5, 9, 13, 17]):
    LM[b] = (f'finger{fi}-1', 'h'); LM[b + 1] = (f'finger{fi}-2', 'h'); LM[b + 2] = (f'finger{fi}-3', 'h'); LM[b + 3] = (f'finger{fi}-3', 't')
def rig_rest(S='R'):
    P = np.zeros((21, 3))
    for j, (b, ht) in LM.items():
        B = RIG[S][b + '.' + S]; M = np.array(B['M'])
        P[j] = M[:3, 3] if ht == 'h' else (M @ np.array([0, B['len'], 0, 1]))[:3]
    return P - P[0]
M2O = [0, 13, 14, 15, 16, 1, 2, 3, 17, 4, 5, 6, 18, 10, 11, 12, 19, 7, 8, 9, 20]   # openpose j -> mano index (16..20 tips)
O2M = {m: j for j, m in enumerate(M2O)}
MPAR = [-1, 0, 1, 2, 0, 4, 5, 0, 7, 8, 0, 10, 11, 0, 13, 14]
TIPP = {16: 15, 17: 3, 18: 6, 19: 12, 20: 9}   # tip -> last joint (thumb, index, middle, ring, little)
def mano_rest(R0, s):
    P = rig_rest() @ R0.T * s
    return np.array([P[O2M[m]] for m in range(21)])   # in mano index order
def fk(go, hp, Jr):
    Rl = np.concatenate([go[None], hp], 0); G = np.zeros((16, 3, 3)); p = np.zeros((21, 3))
    for k in range(16):
        if k == 0: G[0] = Rl[0]; p[0] = 0
        else:
            q = MPAR[k]; G[k] = G[q] @ Rl[k]; p[k] = p[q] + G[q] @ (Jr[k] - Jr[q])
    for t, q in TIPP.items(): p[t] = p[q] + G[q] @ (Jr[t] - Jr[q])
    return p[M2O]   # back to openpose order, wrist-relative, camera axes (x right, y down, z fwd)
def hand_cam(d, Jr):
    p = fk(np.array(d['go']), np.array(d['hp']), Jr)
    if not d['right']: p[:, 0] *= -1
    return p
def proj(pc, t, FL, W, H):
    q = pc + t; return np.stack([FL * q[:, 0] / q[:, 2] + W / 2, FL * q[:, 1] / q[:, 2] + H / 2], 1)
def rots24():
    from itertools import permutations, product
    out = []
    for pm in permutations(range(3)):
        for sg in product([1, -1], repeat=3):
            M = np.zeros((3, 3))
            for i in range(3): M[i, pm[i]] = sg[i]
            if np.linalg.det(M) > 0: out.append(M)
    return out
