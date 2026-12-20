# بسته‌بندی کاشی‌ها در اطلس‌های webp (۴×۴ کاشی در هر تصویر)
import os, json, sys
from PIL import Image
SRC = '/tmp/m3/world'; D = sys.argv[1]; idx = {}
for d, AP, HP, TU in (('t', 4, 2, 256), ('f', 8, 4, 128)):
    keys = sorted({f[1:-5] for f in os.listdir(f'{SRC}/{d}') if f[0] == 'a'})
    groups = {}
    for k in keys: tx, ty = map(int, k.split('_')); groups.setdefault((tx//4, ty//4), []).append(k)
    idx[d] = {}
    for (gx, gy), ks in sorted(groups.items()):
        A = Image.new('RGB', (4*TU*AP, 4*TU*AP)); Hh = Image.new('RGB', (4*TU*HP, 4*TU*HP))
        for k in ks:
            tx, ty = map(int, k.split('_')); c, r = tx % 4, ty % 4
            A.paste(Image.open(f'{SRC}/{d}/a{k}.webp').convert('RGB'), (c*TU*AP, r*TU*AP)); Hh.paste(Image.open(f'{SRC}/{d}/h{k}.webp').convert('RGB'), (c*TU*HP, r*TU*HP))
            idx[d][k] = [f'{d}{gx}_{gy}', c, r]
        A.save(f'{D}/a{d}{gx}_{gy}.webp', quality=80, method=4); Hh.save(f'{D}/h{d}{gx}_{gy}.webp', lossless=True)
json.dump(idx, open(f'{D}/tiles.json', 'w'), separators=(',', ':'))
print({d: len(v) for d, v in idx.items()})
