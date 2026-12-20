# پخت تصویر زمین و نقشهٔ ارتفاع در مختصات نقشهٔ بازی (میلر ۴۰۰۰×۱۹۸۷)
import math, json, os, sys, numpy as np
from PIL import Image, ImageDraw
Image.MAX_IMAGE_PIXELS = None
W = 4000; RR = W/(2*math.pi)
my = lambda lat: 1.25*np.log(np.tan(np.pi/4+0.4*np.radians(lat)))
Y0 = float(my(84.0))
def inv_lat(y):
    m = Y0 - y/RR; return np.degrees(2.5*np.arctan(np.exp(m/1.25)) - 5*np.pi/8)
OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/m3/out'
os.makedirs(OUT, exist_ok=True)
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

def moisture(box, ppu, nx, ny):
    # رطوبت تقریبی از سبزیِ نقشهٔ نقاشی‌شدهٔ بازی (بسیار نرم‌شده)
    im = np.asarray(Image.open('/mnt/project-files/iran-game/v3/web/mapimg/terrain-mideast.webp').convert('RGB')).astype(np.float32)/255
    s = 6.1714285714285655; ox = -13988.571428571415; oy = -4467.456866129668
    x0, y0, x1, y1 = box
    X = x0+(np.arange(nx)+0.5)/ppu; Y = y0+(np.arange(ny)+0.5)/ppu
    PX, PY = np.meshgrid(X*s+ox, Y*s+oy)
    g = np.stack([bil(im[..., i], PX, PY) for i in range(3)], -1)
    gr = g[..., 1] - (g[..., 0]*0.6 + g[..., 2]*0.4)
    return gr

def bake(name, box, hppu, appu, z, d):
    print('bake', name)
    x0, y0, x1, y1 = box
    H, lat = sample_dem(box, appu, z, d); ny, nx = H.shape
    if z != 6:  # عمق آب از کاشی‌های یکدست‌تر
        H6, _ = sample_dem(box, appu, 6, '/tmp/m3/dem6'); H = np.where(H6 < -5, np.minimum(H6, -6), H)
    land = land_mask(box, appu, nx, ny)
    mpp = 1000*40075/W/appu*np.cos(np.radians(lat))[:, None]*1.0  # متر بر پیکسل (تقریبی)
    Hl = np.where(land > 0.5, np.maximum(H, -20), H)
    gy, gx = np.gradient(Hl); gx = gx/mpp; gy = gy/mpp
    slope = np.degrees(np.arctan(np.hypot(gx, gy)))
    # سایه‌روشن با خورشید شمال‌غرب
    az = np.radians(315); alt = np.radians(42); ex = 2.2
    nxv = -gx*ex; nyv = -gy*ex; nn = np.sqrt(nxv**2+nyv**2+1)
    lx, ly, lz = math.cos(alt)*math.sin(az)*-1, math.cos(alt)*math.cos(az)*-1, math.sin(alt)
    shade = (nxv*lx + nyv*ly + lz)/nn
    shade = np.clip(shade/ math.sin(alt), 0.35, 1.35)
    m = moisture(box, appu, nx, ny); m = blur(m, 8*appu/6)
    wet = np.clip((m-0.035)/0.09, 0, 1)**1.3
    X = x0+(np.arange(nx)+0.5)/appu; lonv = X/W*360-180
    LON = np.broadcast_to(lonv[None, :], (ny, nx)); LAT = np.broadcast_to(lat[:, None], (ny, nx))
    casp = ((1-land) > 0.5) & (LAT > 36.4) & (LAT < 47.5) & (LON > 46.5) & (LON < 55.5)
    prox = blur(casp.astype(np.float32), 28*appu/6)
    hyr = np.clip(prox*9, 0, 1)*np.clip((2300-np.maximum(H, 0))/600, 0, 1)*np.clip((38.3-LAT)/0.4,0,1)*np.clip((LON-48.0)/0.6,0,1)*np.clip((57.0-LON)/0.8,0,1)
    wet = np.maximum(wet, hyr)
    zag = np.clip((LON-45.3)/0.6,0,1)*np.clip((51.5-LON)/1.0,0,1)*np.clip((LAT-29.5)/1.5,0,1)*np.clip((35.8-LAT)/0.8,0,1)
    oak = zag*np.clip((H-1100)/300, 0, 1)*np.clip((2700-H)/300, 0, 1)
    # اقلیم: شمال البرز و دامنه‌های غربی زاگرس مرطوب‌ترند
    n1 = noise(ny, nx, 40*appu/6); n2 = noise(ny, nx, 6*appu/6, 3); n3 = noise(ny, nx, 1.5*appu/6, 2)
    rel = Hl - blur(Hl, 6*appu/6)
    flat = blur(slope, 4*appu/6)
    h = Hl
    col = mix(C['sand'], C['tan'], np.clip((h-300)/900, 0, 1) + (n1-0.5)*0.8)
    col = mix(col, C['dune'], np.clip((0.35-n1)*3, 0, 1)*np.clip((900-h)/400, 0, 1)*np.clip((1.2-flat)/1.2, 0, 1)*(1-wet))
    col = mix(col, C['steppe'], np.clip((h-900)/700, 0, 1)*0.7)
    col = mix(col, C['salt'], np.clip((0.35-flat)/0.25, 0, 1)*np.clip((h-300)/200, 0, 1)*np.clip((1100-h)/200, 0, 1)*np.clip((n2-0.45)*4, 0, 1)*(1-wet)*0.8)
    col = mix(col, C['farm'], wet*np.clip((n2-0.3)*2, 0, 1)*np.clip((2.5-slope)/2.5, 0, 1))
    col = mix(col, C['green'], wet*0.75)
    col = mix(col, C['forest'], np.clip((wet-0.55)*2.2, 0, 1)*np.clip((2400-h)/500, 0, 1)*np.clip(slope/2.5+hyr*0.6, 0, 1))
    col = mix(col, C['forest']*0.95, oak*np.clip((n2-0.42)*3, 0, 1)*0.55)
    rk = np.clip((slope-3)/11, 0, 1)*np.clip((h-400)/600, 0, 1)
    col = mix(col, mix(C['rock'], C['rock2'], n2), rk*(0.85-wet*0.75))
    col = mix(col, C['grey'], np.clip((h-2600)/900, 0, 1)*0.6)
    sn = np.clip((h-3500 - (n2-0.5)*500)/500, 0, 1)*np.clip((35-slope)/15, 0, 1)
    col = mix(col, C['snow'], sn)
    col = col*(0.92+0.16*n3[..., None])*(1+np.clip(rel/250, -0.25, 0.2)[..., None]*0.5)
    col = col*shade[..., None]
    # آب: عمق
    dep = np.clip(-H, 0, 4000)
    wc = mix(C['shallow'], C['mid'], np.clip(dep/60, 0, 1)); wc = mix(wc, C['deep'], np.clip((dep-60)/1500, 0, 1))
    wc = wc*(0.97+0.06*n3[..., None])
    coast = np.clip(blur(land, 1.2*appu/6), 0, 1)
    beach = np.clip((coast-0.15)*3, 0, 1)*np.clip((1-land), 0, 1)
    wc = mix(wc, C['shallow']*1.15, np.clip(coast*2, 0, 1)*0.6)
    col = mix(wc, col, land)
    col = mix(col, C['beach'], np.clip(land*(1-np.clip(blur(land, 0.6*appu/6), 0, 1))*4, 0, 1)*0.0)
    img = np.clip(col**(1/1.0)*255, 0, 255).astype(np.uint8)
    Image.fromarray(img).save(f'{OUT}/{name}-albedo.webp', quality=82, method=5)
    # ارتفاع ۱۶بیتی برای جابه‌جایی رأس‌ها (آب = صفر)
    Hh, _ = sample_dem(box, hppu, z, d); lh = land_mask(box, hppu, Hh.shape[1], Hh.shape[0])
    v = np.where(lh > 0.5, np.clip(Hh, 1, 8800), 0).round().astype(np.uint16)
    rgb = np.stack([(v >> 8).astype(np.uint8), (v & 255).astype(np.uint8), (lh*255).astype(np.uint8)], -1)
    Image.fromarray(rgb).save(f'{OUT}/{name}-height.png', optimize=True)
    json.dump(dict(box=box, appu=appu, hppu=hppu, aw=nx, ah=ny, hw=int(Hh.shape[1]), hh=int(Hh.shape[0])), open(f'{OUT}/{name}.json', 'w'))

ME = [2266.6666666666665, 723.8934736784191, 2888.888888888889, 1073.8934736784195]
IR = [2483.0, 798.0, 2711.0, 997.0]
which = sys.argv[2] if len(sys.argv) > 2 else 'all'
if which in ('all', 'me'): bake('mideast', ME, 3, 6, 6, '/tmp/m3/dem6')
if which in ('all', 'ir'): bake('iran', IR, 8, 16, 8, '/tmp/m3/dem8')
