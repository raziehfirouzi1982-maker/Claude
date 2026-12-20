# مسیریابی راه‌ها روی ارتفاع واقعی (A*) بین مراکز مناطق همسایه
import json, heapq, math, numpy as np
from PIL import Image
meta = json.load(open('/tmp/m3/out/iran.json')); box = meta['box']; P = meta['hppu']
a = np.asarray(Image.open('/tmp/m3/out/iran-height.png')).astype(np.float32)
H = a[..., 0]*256 + a[..., 1]; L = a[..., 2] > 127
K = 2  # کاهش وضوح برای جست‌وجو
H = H[::K, ::K]; L = L[::K, ::K]; ppu = P/K; ny, nx = H.shape
mpp = 1000*40075/4000/ppu*0.85
adj = json.load(open('/tmp/m3/adj.json'))
R = {r['i']: r for r in adj['R']}
def g(x, y): return (int((x-box[0])*ppu), int((y-box[1])*ppu))
def snap(p):
    x, y = p
    if 0 <= x < nx and 0 <= y < ny and L[y, x]: return p
    for r in range(1, 40):
        for dy in range(-r, r+1):
            for dx in range(-r, r+1):
                X, Y = x+dx, y+dy
                if 0 <= X < nx and 0 <= Y < ny and L[Y, X]: return (X, Y)
    return None
NB = [(1, 0, 1), (-1, 0, 1), (0, 1, 1), (0, -1, 1), (1, 1, 1.414), (1, -1, 1.414), (-1, 1, 1.414), (-1, -1, 1.414)]
def astar(s, t):
    x0 = max(0, min(s[0], t[0])-40); x1 = min(nx-1, max(s[0], t[0])+40)
    y0 = max(0, min(s[1], t[1])-40); y1 = min(ny-1, max(s[1], t[1])+40)
    best = {s: 0}; prev = {}; q = [(0, 0, s)]
    while q:
        f, c, p = heapq.heappop(q)
        if p == t: break
        if c > best.get(p, 1e18): continue
        x, y = p; h0 = H[y, x]
        for dx, dy, w in NB:
            X, Y = x+dx, y+dy
            if X < x0 or X > x1 or Y < y0 or Y > y1 or not L[Y, X]: continue
            gr = abs(H[Y, X]-h0)/(w*mpp)
            cc = c + w*(1 + 260*gr*gr + 4*gr + (0.3 if H[Y, X] > 2500 else 0))
            if cc < best.get((X, Y), 1e18):
                best[(X, Y)] = cc; prev[(X, Y)] = p
                heapq.heappush(q, (cc + math.hypot(X-t[0], Y-t[1]), cc, (X, Y)))
    if t not in prev: return None
    path = [t]
    while path[-1] != s: path.append(prev[path[-1]])
    return path[::-1]
def rdp(pts, eps):
    if len(pts) < 3: return pts
    a, b = np.array(pts[0]), np.array(pts[-1]); d = b-a; n = np.hypot(*d) or 1
    dist = [abs(d[0]*(a[1]-p[1]) - d[1]*(a[0]-p[0]))/n for p in pts]
    i = int(np.argmax(dist))
    if dist[i] > eps: return rdp(pts[:i+1], eps)[:-1] + rdp(pts[i:], eps)
    return [pts[0], pts[-1]]
out = []
for i, j in adj['E']:
    A, B = R[i], R[j]
    s = snap(g(A['x'], A['y'])); t = snap(g(B['x'], B['y']))
    if not s or not t: continue
    if math.hypot(s[0]-t[0], s[1]-t[1]) > 260: continue
    p = astar(s, t)
    if not p: continue
    p = rdp(p, 0.9)
    out.append({'a': i, 'b': j, 'p': [round(box[0]+(x+0.5)/ppu, 2) for x, y in p for _ in [0]] and
                [v for x, y in p for v in (round(box[0]+(x+0.5)/ppu, 2), round(box[1]+(y+0.5)/ppu, 2))]})
json.dump({'R': [{'i': r['i'], 'x': r['x'], 'y': r['y']} for r in adj['R']], 'E': out}, open('/tmp/m3/out/roads.json', 'w'), separators=(',', ':'))
print(len(out))
