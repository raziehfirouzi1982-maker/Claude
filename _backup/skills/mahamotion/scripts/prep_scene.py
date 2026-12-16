"""Prepare one scene's PNG layers (full-canvas, transparent, same size, aligned) into the Maha palette.
usage: python3 prep_scene.py <png_dir> <scene_key> [--skip name1,name2]
 - any canvas size with ~9:16 aspect (e.g. 1536x2752, 2304x4128) -> element space 1440x2580
 - navy/blue ink -> Maha olive ink, warm gold -> Maha gold, white halos removed on ribbons/eslimi/splashes
 - writes /root/assets/lay/<key>__<file>.npy (cropped RGBA) + meta.json bbox
"""
import numpy as np, glob, os, json, sys
from PIL import Image
EW, EH = 1440, 2580
OUT = '/root/assets/lay/'
os.makedirs(OUT, exist_ok=True)


def hsv2rgb(h, s, v):
    im = np.stack([h / 360 * 255, s * 255, v * 255], -1).clip(0, 255).astype(np.uint8)
    return np.asarray(Image.fromarray(im, 'HSV').convert('RGB')).astype(np.float32) / 255


def recolor(im):
    rgb = np.asarray(im.convert('RGB')).astype(np.float32) / 255
    hsv = np.asarray(im.convert('RGB').convert('HSV')).astype(np.float32)
    h = hsv[..., 0] * 360 / 255; s = hsv[..., 1] / 255; v = hsv[..., 2] / 255
    blue = np.clip((s - 0.04) / 0.08, 0, 1) * ((h > 150) & (h < 300))
    gold = np.clip((s - 0.12) / 0.1, 0, 1) * ((h > 12) & (h < 62))
    ink = hsv2rgb(np.full_like(h, 80), np.clip(s * 0.95, 0, 1), np.clip(v ** 1.12, 0, 1))
    gcol = hsv2rgb(h * 0 + 43, np.clip(s * 1.15, 0, 1), np.clip(v * 0.98, 0, 1))
    out = rgb * (1 - blue[..., None]) + ink * blue[..., None]
    return out * (1 - gold[..., None]) + gcol * gold[..., None]


CLEAN = ('stroke', 'ribbon', 'tazhib', 'eslimi', 'vines', 'waves', 'constell', 'border', 'splash')
if __name__ == '__main__':
    src, key = sys.argv[1], sys.argv[2]
    skip = sys.argv[sys.argv.index('--skip') + 1].split(',') if '--skip' in sys.argv else []
    META = json.load(open(OUT + 'meta.json')) if os.path.exists(OUT + 'meta.json') else {}
    for f in sorted(glob.glob(os.path.join(src, '*.png'))):
        b = os.path.basename(f)[:-4]
        if b in skip or 'background' in b: continue
        im = Image.open(f).convert('RGBA').resize((EW, EH), Image.LANCZOS)
        a = np.asarray(im)[..., 3].astype(np.float32) / 255
        if a.min() > 0.98: print('SKIP opaque layer (needs alpha):', b); continue
        rgb = recolor(im)
        if any(c in b.lower() for c in CLEAN):
            lum = rgb.mean(-1); sat = rgb.max(-1) - rgb.min(-1)
            a = a * np.clip((0.95 - lum) / 0.12 + sat * 3, 0, 1)
        arr = (np.dstack([rgb, a]).clip(0, 1) * 255).astype(np.uint8)
        ys, xs = np.nonzero(arr[..., 3] > 6)
        if len(xs) == 0: print('empty', b); continue
        x0, x1, y0, y1 = max(0, xs.min() - 8), min(EW, xs.max() + 9), max(0, ys.min() - 8), min(EH, ys.max() + 9)
        name = f'{key}__{b}'
        np.save(OUT + name + '.npy', arr[y0:y1, x0:x1].copy()); META[name] = [int(x0), int(y0), int(x1), int(y1)]
        print(name, META[name])
    json.dump(META, open(OUT + 'meta.json', 'w'), indent=0)
