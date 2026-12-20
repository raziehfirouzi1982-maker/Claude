# راه‌های همهٔ دنیا روی ارتفاع ۲ پیکسلی کاشی‌ها (A*)؛ راه‌های ایران از roads.json دقیق‌تر
import json, heapq, math, os, numpy as np
from PIL import Image
P = 2; TU = 256; nx, ny = 4000*P, 1988*P
H = np.zeros((ny, nx), np.float32); L = np.zeros((ny, nx), bool)
for f in os.listdir('/tmp/m3/world/t'):
    if f[0] != 'h': continue
    tx, ty = map(int, f[1:-5].split('_')); a = np.asarray(Image.open('/tmp/m3/world/t/'+f)).astype(np.float32)
    y0, x0 = ty*TU*P, tx*TU*P; hh = min(a.shape[0], ny-y0); ww = min(a.shape[1], nx-x0)
    H[y0:y0+hh, x0:x0+ww] = (a[:hh, :ww, 0]/255)**2*8800; L[y0:y0+hh, x0:x0+ww] = a[:hh, :ww, 1] > 127
adj = json.load(open('/tmp/m3/adjw.json')); R = {r['i']: r for r in adj['R']}
ir = json.load(open('/tmp/m3/out/roads.json')); done = {(e['a'], e['b']) for e in ir['E']}
IRB = [2483, 798, 2711, 997]
def inIr(r): return IRB[0] < r['x'] < IRB[2] and IRB[1] < r['y'] < IRB[3]
def g(x, y): return (int(x*P), int(y*P))
def snap(p):
    x, y = p
    for r in range(0, 30):
        for dy in range(-r, r+1):
            for dx in range(-r, r+1):
                X, Y = x+dx, y+dy
                if 0 <= X < nx and 0 <= Y < ny and L[Y, X]: return (X, Y)
    return None
NB = [(1, 0, 1), (-1, 0, 1), (0, 1, 1), (0, -1, 1), (1, 1, 1.414), (1, -1, 1.414), (-1, 1, 1.414), (-1, -1, 1.414)]
def astar(s, t, mpp):
    x0 = max(0, min(s[0], t[0])-30); x1 = min(nx-1, max(s[0], t[0])+30)
    y0 = max(0, min(s[1], t[1])-30); y1 = min(ny-1, max(s[1], t[1])+30)
    best = {s: 0}; prev = {}; q = [(0, 0, s)]; n = 0
    while q:
        f, c, p = heapq.heappop(q); n += 1
        if p == t or n > 400000: break
        if c > best.get(p, 1e18): continue
        x, y = p; h0 = H[y, x]
        for dx, dy, w in NB:
            X, Y = x+dx, y+dy
            if X < x0 or X > x1 or Y < y0 or Y > y1 or not L[Y, X]: continue
            gr = abs(H[Y, X]-h0)/(w*mpp)
            cc = c + w*(1 + 260*gr*gr + 4*gr)
            if cc < best.get((X, Y), 1e18):
                best[(X, Y)] = cc; prev[(X, Y)] = p; heapq.heappush(q, (cc + math.hypot(X-t[0], Y-t[1]), cc, (X, Y)))
    if t not in prev: return None
    path = [t]
    while path[-1] != s: path.append(prev[path[-1]])
    return path[::-1]
def rdp(pts, eps):
    if len(pts) < 3: return pts
    a, b = np.array(pts[0]), np.array(pts[-1]); d = b-a; nn = np.hypot(*d) or 1
    dist = [abs(d[0]*(a[1]-p[1]) - d[1]*(a[0]-p[0]))/nn for p in pts]; i = int(np.argmax(dist))
    if dist[i] > eps: return rdp(pts[:i+1], eps)[:-1] + rdp(pts[i:], eps)
    return [pts[0], pts[-1]]
out = list(ir['E'])
for i, j in adj['E']:
    A, B = R[i], R[j]
    if inIr(A) and inIr(B): continue
    if math.hypot(A['x']-B['x'], A['y']-B['y']) > 120: continue
    s = snap(g(A['x'], A['y'])); t = snap(g(B['x'], B['y']))
    if not s or not t: continue
    lat = 90 - A['y']/1987*170
    mpp = 1000*40075/4000/P*max(0.2, math.cos(math.radians(abs(lat)*0.8)))
    p = astar(s, t, mpp)
    if not p: continue
    p = rdp(p, 0.8)
    out.append({'a': i, 'b': j, 'p': [v for x, y in p for v in (round((x+0.5)/P, 2), round((y+0.5)/P, 2))]})
json.dump({'E': out}, open('/tmp/m3/world/roads.json', 'w'), separators=(',', ':'))
print(len(out))
