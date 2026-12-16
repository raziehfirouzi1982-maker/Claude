# find the empty area of each scene for every text block (text sits in the gaps of the art)
import json, sys, math, numpy as np, cv2
sys.argv = ['x']
import compose as C
import layered as LY
import scenes as SCN
from lib import c01

res = {}
for i, b in enumerate(C.BLOCKS):
    name = C.block_owner(b)
    p = C.PL[name]
    tw = b['lines'][0][0][1]
    tref = min(tw + 1.0, b['out'])
    tl = b['out'] - 0.2
    if p['kind'] == 'lay':
        c = dict(C.calm(name, tref)); c['cz'] = 0.07 * c01((tref - p['t0']) / max(1.0, p['t1'] - p['t0']))
        cv = np.ones((C.H, C.W, 3), np.float32)
        LY.render_scene(cv, SCN.SC[name], tl, c, C.homography)
        L = cv
    else:
        L = C._plate(name, tl)[0]
    ink = np.clip((1 - L.min(-1) - 0.10) / 0.25, 0, 1)
    ink = cv2.dilate(ink, np.ones((25, 25), np.uint8))
    S = 4
    if 'near' in b:
        cc = C.calm(name, tref); Mh = C.camH(cc)
        q = Mh @ np.array([b['near'][0] * C.EW, b['near'][1] * C.EH, 1.0]); AX, AY = q[0] / q[2], q[1] / q[2]
    ii = cv2.integral(cv2.resize(ink, (C.W // S, C.H // S), interpolation=cv2.INTER_AREA).astype(np.float64))
    best = None
    for fs in ((0.85, 0.75) if 'near' in b else (1.0, 0.9, 0.8, 0.7, 0.62)):
        b['fs'] = fs; b['xc'] = 540; b['y'] = 0; b.pop('layout', None)
        C.layout_block(b)
        x0, y0, x1, y1 = b['bbox']
        w = (x1 - x0) + (180 if b.get('name') == 'stamps' else 60); h = (y1 - y0) + 40
        for yt in range(C.SAFE_TOP - (120 if 'near' in b else 0), int(C.SAFE_BOT - h), 16):
            for xc in range(int(35 + w / 2), int(1045 - w / 2) + 1, 16):
                bx0, bx1 = xc - w / 2, xc + w / 2
                if yt + h > 1100 and bx1 > 945: continue
                a0, a1, b0_, b1_ = int(bx0 / S), int(bx1 / S), int(yt / S), int((yt + h) / S)
                occ = (ii[b1_, a1] - ii[b0_, a1] - ii[b1_, a0] + ii[b0_, a0]) / max(1, (a1 - a0) * (b1_ - b0_))
                if 'near' in b:
                    dd = math.hypot(xc - AX, yt + h / 2 - AY)
                    sc = occ * 1.5 + dd / 900 + (1 - fs) * 0.12
                else:
                    sc = occ + 0.035 * (yt - 235) / 1200 + 0.03 * abs(xc - 540) / 450 + (1 - fs) * 0.12
                if best is None or sc < best[0]:
                    best = (sc, occ, fs, xc, yt + 20, h)
        if best[1] < 0.03: break
    sc, occ, fs, xc, yt, h = best
    res[i] = dict(fs=fs, xc=xc, y=yt, hh=h, occ=round(occ, 3))
    b.pop('layout', None)
    print(i, name, res[i], flush=True)
json.dump(res, open('/root/work/textpos.json', 'w'), indent=1)
