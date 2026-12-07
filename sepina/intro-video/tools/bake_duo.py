"""Bake cobalt/crimson duotone variants of the halftone cut-outs (replaces live SVG filters)."""
import sys, os, numpy as np
from PIL import Image
root = sys.argv[1]
TABLES = {
  'cobalt':  ([0.05,0.07,0.56,0.96],[0.08,0.08,0.64,0.92],[0.26,0.51,0.74,0.84]),
  'crimson': ([0.3,0.72,0.92,0.96],[0.02,0.06,0.5,0.92],[0.06,0.14,0.5,0.84]),
}
files = sys.argv[2:]
xs = np.linspace(0,1,4)
for rel in files:
    im = np.asarray(Image.open(os.path.join(root, rel)).convert('RGBA')).astype(np.float32)/255
    lum = im[...,0]*.3 + im[...,1]*.59 + im[...,2]*.11
    for name,(r,g,b) in TABLES.items():
        out = np.dstack([np.interp(lum,xs,r),np.interp(lum,xs,g),np.interp(lum,xs,b),im[...,3]])
        dst = os.path.join(root,'_duo',rel.replace('.png',f'_{name}.png'))
        os.makedirs(os.path.dirname(dst),exist_ok=True)
        Image.fromarray((out*255).round().astype(np.uint8)).save(dst, optimize=True)
    print('baked', rel)
