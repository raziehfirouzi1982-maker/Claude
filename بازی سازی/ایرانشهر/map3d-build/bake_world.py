# پخت کاشی‌های تصویر و ارتفاع کل دنیا (۴ پیکسل در هر واحد نقشه) + لایهٔ پایهٔ ۱ پیکسلی
import sys, os, json, math, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from bakelib import *
OUT = '/tmp/m3/world'; os.makedirs(OUT+'/t', exist_ok=True)
FINE = len(sys.argv) > 1 and sys.argv[1] == 'fine'
if not FINE:
    A, TX0, TY0 = mosaic(6, '/tmp/m3/dem6w'); Z = 6
    print('mosaic', A.shape)
_T7 = {}
def t7(x, y):
    k = (x, y)
    if k not in _T7:
        p = f'/tmp/m3/dem7/7_{x}_{y}.png'
        if os.path.exists(p):
            a = np.asarray(Image.open(p).convert('RGB')).astype(np.float32); _T7[k] = a[..., 0]*256 + a[..., 1] + a[..., 2]/256 - 32768
        else: _T7[k] = None
        if len(_T7) > 300: _T7.pop(next(iter(_T7)))
    return _T7[k]
def mosaic7(lon0, lon1, lat0, lat1):
    z = 7; n = 2**z
    def tyy(lat): r = math.radians(max(-84.9, min(84.9, lat))); return (1-math.log(math.tan(r)+1/math.cos(r))/math.pi)/2*n
    x0 = int((lon0+180)/360*n); x1 = int((lon1+180)/360*n); y0 = int(tyy(lat1)); y1 = int(tyy(lat0))
    x0 = max(0, x0); x1 = min(n-1, x1); y0 = max(0, y0); y1 = min(n-1, y1)
    M = np.zeros(((y1-y0+1)*256, (x1-x0+1)*256), np.float32)
    for x in range(x0, x1+1):
        for y in range(y0, y1+1):
            t = t7(x, y)
            if t is None: t = _fb6(x, y)
            M[(y-y0)*256:(y-y0+1)*256, (x-x0)*256:(x-x0+1)*256] = t
    return M, x0, y0
def _fb6(x, y):  # کاشی ۷ نبود: از زوم ۶ بزرگ کن
    p = f'/tmp/m3/dem6w/6_{x//2}_{y//2}.png'
    if not os.path.exists(p): return np.zeros((256, 256), np.float32)
    a = np.asarray(Image.open(p).convert('RGB')).astype(np.float32); a = a[..., 0]*256 + a[..., 1] + a[..., 2]/256 - 32768
    a = a[(y % 2)*128:(y % 2)*128+128, (x % 2)*128:(x % 2)*128+128]; return np.kron(a, np.ones((2, 2), np.float32))
PW = np.asarray(Image.open('/mnt/project-files/iran-game/v3/web/mapimg/terrain-world.webp').convert('RGB')).astype(np.float32)/255
def dem(box, ppu):
    x0, y0, x1, y1 = box; nx = int(round((x1-x0)*ppu)); ny = int(round((y1-y0)*ppu))
    X = x0+(np.arange(nx)+0.5)/ppu; Y = y0+(np.arange(ny)+0.5)/ppu
    lon = ((X/W*360-180)+540) % 360 - 180; lat = np.clip(inv_lat(Y), -84.9, 84.9); r = np.radians(lat)
    if not FINE:
        n = 2**Z*256; px = (lon+180)/360*n - TX0*256; py = (1-np.log(np.tan(r)+1/np.cos(r))/np.pi)/2*n - TY0*256
    if FINE:
        MM, mx0, my0 = mosaic7(lon.min()-0.2, lon.max()+0.2, lat.min()-0.2, lat.max()+0.2); nn = 2**7*256
        px = (lon+180)/360*nn - mx0*256; py = (1-np.log(np.tan(r)+1/np.cos(r))/np.pi)/2*nn - my0*256
        PX, PY = np.meshgrid(px, py); Hd = bil(MM, PX-0.5, PY-0.5)
    else:
        PX, PY = np.meshgrid(px, py); Hd = bil(A, PX-0.5, PY-0.5)
    if 'DOME' in globals() and lat.max() > 58: D_ = dome_at(box, ppu, nx, ny); Hd = np.where(D_ > 1, np.maximum(Hd, D_), Hd)
    return Hd, lat, lon
def moist(box, ppu, nx, ny):
    x0, y0, x1, y1 = box; X = x0+(np.arange(nx)+0.5)/ppu; Y = y0+(np.arange(ny)+0.5)/ppu
    PX, PY = np.meshgrid(X*PW.shape[1]/4000, Y*PW.shape[0]/1987)
    g = np.stack([bil(PW[..., i], PX, PY) for i in range(3)], -1)
    return g[..., 1] - (g[..., 0]*0.6 + g[..., 2]*0.4)
# یخ‌پوش گرینلند (داده‌های ارتفاع سطح یخ را ندارند): گنبد از فاصله تا ساحل
def _dome():
    lm = land_mask([0, 0, 4000, 1987], 1, 4000, 1987)
    Y = np.arange(1987)+0.5; lat = inv_lat(Y)[:, None]; lon = ((np.arange(4000)+0.5)/W*360-180)[None, :]
    gl = lm*(lat > 59.5)*(lon < -10)*(lon > -56 - np.clip(lat-66, 0, 30)*1.25)
    d = np.clip(blur(gl, 14)*1.7-0.25, 0, 1)**0.55
    return (d*3150*(gl > 0.5)*np.clip((blur(gl, 3)-0.02)*3, 0, 1)).astype(np.float32)
DOME = _dome()
def dome_at(box, ppu, nx, ny):
    x0, y0 = box[0], box[1]; X = x0+(np.arange(nx)+0.5)/ppu-0.5; Yy = y0+(np.arange(ny)+0.5)/ppu-0.5
    PX, PY = np.meshgrid(X, Yy); return bil(DOME, PX, PY)
SL = np.array([[0,5000],[30,4300],[40,3300],[50,2400],[60,1300],[70,250],[80,0],[90,0]], np.float32)
def albedo(box, ppu, M):
    H, lat, lon = dem(box, ppu); ny, nx = H.shape
    land = land_mask(box, ppu, nx, ny)
    mpp = 1000*40075/W/ppu*np.cos(np.radians(lat))[:, None]
    Hl = np.where(land > 0.5, np.maximum(H, 0), H)
    gy, gx = np.gradient(Hl); gx = gx/mpp; gy = gy/mpp
    slope = np.degrees(np.arctan(np.hypot(gx, gy)))
    az = np.radians(315); alt = np.radians(42); ex = 2.2*(4/ppu)**0.6
    nxv = -gx*ex; nyv = -gy*ex; nn = np.sqrt(nxv**2+nyv**2+1)
    lx, ly, lz = -math.cos(alt)*math.sin(az), -math.cos(alt)*math.cos(az), math.sin(alt)
    shade = np.clip(((nxv*lx + nyv*ly + lz)/nn)/math.sin(alt), 0.35, 1.35)
    s = ppu/6
    m = blur(moist(box, ppu, nx, ny), 34*s)
    wet = np.clip((m-0.02)/0.10, 0, 1)**1.1
    LAT = np.broadcast_to(np.abs(lat)[:, None], (ny, nx))
    n1 = noise(ny, nx, 40*s); n2 = noise(ny, nx, 6*s, 3); n3 = noise(ny, nx, 1.5*s, 2)
    rel = Hl - blur(Hl, 6*s); flat = blur(slope, 4*s); h = Hl
    col = mix(C['sand'], C['tan'], np.clip((h-300)/900, 0, 1) + (n1-0.5)*0.8)
    col = mix(col, C['dune'], np.clip((0.35-n1)*3, 0, 1)*np.clip((900-h)/400, 0, 1)*np.clip((1.2-flat)/1.2, 0, 1)*(1-wet))
    col = mix(col, C['steppe'], np.clip((h-900)/700, 0, 1)*0.7)
    col = mix(col, C['salt'], np.clip((0.35-flat)/0.25, 0, 1)*np.clip((h-300)/200, 0, 1)*np.clip((1100-h)/200, 0, 1)*np.clip((n2-0.45)*4, 0, 1)*(1-wet)*0.8*np.clip((-rel-8)/25, 0, 1)*np.clip((44-LAT)/4, 0, 1))
    col = mix(col, C['farm'], wet*np.clip((n2-0.3)*2, 0, 1)*np.clip((2.5-slope)/2.5, 0, 1))
    col = mix(col, C['green'], wet*0.8)
    col = mix(col, C['forest'], np.clip((wet-0.5)*2.0, 0, 1)*np.clip((2600-h)/500, 0, 1))
    # تندرا و جنگل سوزنی در عرض بالا
    tund = np.clip((LAT-55)/8, 0, 1)
    col = mix(col, mix(hexc('#7d7a5c'), hexc('#5d6b4a'), n2), tund*0.75)
    rk = np.clip((slope-3)/11, 0, 1)*np.clip((h-400)/600, 0, 1)
    col = mix(col, mix(C['rock'], C['rock2'], n2), rk*(0.85-wet*0.6))
    col = mix(col, C['grey'], np.clip((h-2600)/900, 0, 1)*0.6)
    sl = np.interp(np.abs(lat), SL[:, 0], SL[:, 1])[:, None]
    sn = np.clip((h-sl - (n2-0.5)*500)/450, 0, 1)*np.clip((38-slope)/15, 0, 1)
    sn = np.maximum(sn, np.clip((LAT-60)/4, 0, 1)*np.clip((h-700)/400, 0, 1))  # یخچال گرینلند و قطب
    col = mix(col, C['snow'], sn)
    col = col*(0.92+0.16*n3[..., None])*(1+np.clip(rel/250, -0.25, 0.2)[..., None]*0.5)
    col = col*shade[..., None]
    dep = np.clip(-H, 0, 6000)
    wc = mix(C['shallow'], C['mid'], np.clip(dep/60, 0, 1)); wc = mix(wc, C['deep'], np.clip((dep-60)/2000, 0, 1))
    ice = np.clip((LAT-70)/6, 0, 1)
    wc = mix(wc, hexc('#dfe8ee'), ice*0.85)
    wc = wc*(0.97+0.06*n3[..., None])
    coast = np.clip(blur(land, 1.2*s), 0, 1)
    wc = mix(wc, C['shallow']*1.15, np.clip(coast*2, 0, 1)*0.6)
    col = mix(wc, col, land)
    img = np.clip(col*255, 0, 255).astype(np.uint8)
    return img[M:ny-M, M:nx-M], land[M:ny-M, M:nx-M], H[M:ny-M, M:nx-M]
def enc_h(H, land):  # ارتفاع ۸بیتی با رمز ریشهٔ دوم (دقیق در ارتفاع کم)
    v = np.clip(np.where(land > 0.5, np.maximum(H, 1), 0)/8800, 0, 1)**0.5*255
    return np.stack([v.round().astype(np.uint8), (land*255).astype(np.uint8), np.zeros_like(v, np.uint8)], -1)
TU = 256; AP = 4; HP = 2; MG = 24
which = sys.argv[1] if len(sys.argv) > 1 else 'all'
if which in ('all', 'base'):
    img, land, H = albedo([0-MG, 0-MG, 4000+MG, 1987+MG], 1, MG)
    Image.fromarray(img).save(OUT+'/world-albedo.webp', quality=85, method=5)
    Image.fromarray(enc_h(H, land)).save(OUT+'/world-height.webp', lossless=True)
    print('base done')
if which in ('all', 'tiles'):
    idx = []
    tiles = [(tx, ty) for ty in range(8) for tx in range(16)]
    if len(sys.argv) > 2: k, n = map(int, sys.argv[2].split('/')); tiles = tiles[k::n]
    for tx, ty in tiles:
        b = [tx*TU, ty*TU, tx*TU+TU, ty*TU+TU]
        if b[1] >= 1987: continue
        # فقط کاشی‌هایی که خشکی دارند
        lm = land_mask(b, 0.25, 64, 64)
        if lm.max() < 0.5: continue
        img, land, _ = albedo([b[0]-MG, b[1]-MG, b[2]+MG, b[3]+MG], AP, MG*AP)
        Image.fromarray(img).save(f'{OUT}/t/a{tx}_{ty}.webp', quality=80, method=4)
        Hh, lat, lon = dem(b, HP); lh = land_mask(b, HP, Hh.shape[1], Hh.shape[0])
        Image.fromarray(enc_h(Hh, lh)).save(f'{OUT}/t/h{tx}_{ty}.webp', lossless=True)
        print('tile', tx, ty, flush=True)

if FINE:
    os.makedirs(OUT+'/f', exist_ok=True)
    FT = 128; FA = 8; FH = 4
    tiles = [(tx, ty) for ty in range(16) for tx in range(32)]
    if len(sys.argv) > 2: k, n = map(int, sys.argv[2].split('/')); tiles = tiles[k::n]
    for tx, ty in tiles:
        b = [tx*FT, ty*FT, tx*FT+FT, ty*FT+FT]
        if b[1] >= 1987 or b[0] >= 4000: continue
        if os.path.exists(f'{OUT}/f/h{tx}_{ty}.webp'): continue
        lm = land_mask(b, 0.5, 64, 64)
        if lm.max() < 0.5: continue
        img, land, _ = albedo([b[0]-MG, b[1]-MG, b[2]+MG, b[3]+MG], FA, MG*FA)
        Image.fromarray(img).save(f'{OUT}/f/a{tx}_{ty}.webp', quality=74, method=4)
        Hh, lat, lon = dem(b, FH); lh = land_mask(b, FH, Hh.shape[1], Hh.shape[0])
        Image.fromarray(enc_h(Hh, lh)).save(f'{OUT}/f/h{tx}_{ty}.webp', lossless=True)
        print('fine', tx, ty, flush=True)
