# پخت تصویر زمین و نقشهٔ ارتفاع در مختصات نقشهٔ بازی (میلر ۴۰۰۰×۱۹۸۷)
import math, json, os, sys, numpy as np
from PIL import Image, ImageDraw
Image.MAX_IMAGE_PIXELS = None
W = 4000; RR = W/(2*math.pi)
my = lambda lat: 1.25*np.log(np.tan(np.pi/4+0.4*np.radians(lat)))
Y0 = float(my(84.0))
def inv_lat(y):
    m = Y0 - y/RR; return np.degrees(2.5*np.arctan(np.exp(m/1.25)) - 5*np.pi/8)
POLY = json.load(open('/tmp/m3/polys.json'))

def mosaic(z, d):
    fs = [f for f in os.listdir(d) if f.startswith(f'{z}_')]
    xs = [int(f.split('_')[1]) for f in fs]; ys = [int(f.split('_')[2][:-4]) for f in fs]
    x0, y0 = min(xs), min(ys); A = np.zeros(((max(ys)-y0+1)*256, (max(xs)-x0+1)*256), np.float32)
    for f, x, y in zip(fs, xs, ys):
        a = np.asarray(Image.open(f'{d}/{f}').convert('RGB')).astype(np.float32)
        A[(y-y0)*256:(y-y0+1)*256, (x-x0)*256:(x-x0+1)*256] = a[..., 0]*256 + a[..., 1] + a[..., 2]/256 - 32768
    return A, x0, y0

def bil(A, px, py):
    px = np.clip(px, 0, A.shape[1]-1.001); py = np.clip(py, 0, A.shape[0]-1.001)
    ix = px.astype(int); iy = py.astype(int); fx = px-ix; fy = py-iy
    return (A[iy, ix]*(1-fx)*(1-fy) + A[iy, ix+1]*fx*(1-fy) + A[iy+1, ix]*(1-fx)*fy + A[iy+1, ix+1]*fx*fy)

def sample_dem(box, ppu, z, d):
    A, tx0, ty0 = mosaic(z, d)
    x0, y0, x1, y1 = box; nx = int(round((x1-x0)*ppu)); ny = int(round((y1-y0)*ppu))
    X = x0 + (np.arange(nx)+0.5)/ppu; Y = y0 + (np.arange(ny)+0.5)/ppu
    lon = X/W*360-180; lat = inv_lat(Y); r = np.radians(lat)
    n = 2**z*256
    px = (lon+180)/360*n - tx0*256
    py = (1-np.log(np.tan(r)+1/np.cos(r))/np.pi)/2*n - ty0*256
    PX, PY = np.meshgrid(px, py)
    return bil(A, PX-0.5, PY-0.5), lat

def land_mask(box, ppu, nx, ny):
    im = Image.new('L', (nx, ny), 0); dr = ImageDraw.Draw(im)
    x0, y0, x1, y1 = box
    for r in POLY:
        for ring in r['rings']:
            xs = [p[0] for p in ring]; ys = [p[1] for p in ring]
            if max(xs) < x0 or min(xs) > x1 or max(ys) < y0 or min(ys) > y1: continue
            dr.polygon([((p[0]-x0)*ppu, (p[1]-y0)*ppu) for p in ring], fill=255)
    return np.asarray(im).astype(np.float32)/255

def boxblur(a, r):
    if r < 1: return a
    r = int(r)
    for ax in (0, 1):
        c = np.cumsum(np.pad(a, [(r+1, r) if i == ax else (0, 0) for i in (0, 1)], mode='edge'), axis=ax)
        a = (np.take(c, range(2*r+1, c.shape[ax]), axis=ax) - np.take(c, range(0, c.shape[ax]-2*r-1), axis=ax))/(2*r+1)
    return a
def blur(a, r):
    for _ in range(3): a = boxblur(a, r/1.7)
    return a

rng = np.random.default_rng(7)
def noise(ny, nx, cell, oct=4):
    out = np.zeros((ny, nx), np.float32); amp = 1; tot = 0
    for o in range(oct):
        c = max(2, cell/(2**o)); gy = int(ny/c)+3; gx = int(nx/c)+3
        g = rng.random((gy, gx)).astype(np.float32)
        yy, xx = np.meshgrid(np.arange(ny)/c, np.arange(nx)/c, indexing='ij')
        # درون‌یابی نرم
        out += amp*bil(g, xx+1, yy+1); tot += amp; amp *= 0.5
    return out/tot

def hexc(h): return np.array([int(h[i:i+2], 16) for i in (1, 3, 5)], np.float32)/255
C = {k: hexc(v) for k, v in dict(sand='#dcc391', dune='#d29a5c', tan='#c79f68', steppe='#b8925f', rock='#9a6a42',
     rock2='#70503a', grey='#9a948a', snow='#f3f3f0', green='#839450', farm='#a4a45c', forest='#466a33',
     salt='#e9e3d4', beach='#e6d3a3', shallow='#3f93a6', deep='#163d63', mid='#215a80').items()}
def mix(a, b, t): t = np.clip(t, 0, 1)[..., None]; return a*(1-t)+b*t

def moisture_me(box, ppu, nx, ny):
    # رطوبت تقریبی از سبزیِ نقشهٔ نقاشی‌شدهٔ بازی (بسیار نرم‌شده)
    im = np.asarray(Image.open('/mnt/project-files/iran-game/v3/web/mapimg/terrain-mideast.webp').convert('RGB')).astype(np.float32)/255
    s = 6.1714285714285655; ox = -13988.571428571415; oy = -4467.456866129668
    x0, y0, x1, y1 = box
    X = x0+(np.arange(nx)+0.5)/ppu; Y = y0+(np.arange(ny)+0.5)/ppu
    PX, PY = np.meshgrid(X*s+ox, Y*s+oy)
    g = np.stack([bil(im[..., i], PX, PY) for i in range(3)], -1)
    gr = g[..., 1] - (g[..., 0]*0.6 + g[..., 2]*0.4)
    return gr

