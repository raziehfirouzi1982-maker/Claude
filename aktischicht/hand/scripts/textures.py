import numpy as np,sys,os
from PIL import Image
R=int(sys.argv[1]); out=sys.argv[2]; os.makedirs(out,exist_ok=True)
D=np.load(f'/home/claude/work/hand/detail{R}.npz')
def l2s(c): c=np.clip(c,0,1); return np.where(c<=0.0031308,c*12.92,1.055*c**(1/2.4)-0.055)
flip=lambda a:a[::-1]   # blender pixel rows bottom-up -> image top-down
Image.fromarray((flip(l2s(D['col']))*255+0.5).astype(np.uint8)).save(f'{out}/hand_albedo.png')
Image.fromarray((flip(np.clip(D['rough'],0,1))*255+0.5).astype(np.uint8)).save(f'{out}/hand_roughness.png')
h=D['H']; h16=np.clip((h+0.5)/1.0,0,1)   # mm -> [-0.5,0.5] mapped to 0..1
Image.fromarray((flip(h16)*65535+0.5).astype(np.uint16)).save(f'{out}/hand_height16.png')
Image.fromarray((flip(np.clip(D['nail'],0,1))*255).astype(np.uint8)).save(f'{out}/hand_nailmask.png')
print('ok')
