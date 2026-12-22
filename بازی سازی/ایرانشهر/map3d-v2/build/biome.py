# رنگ پایهٔ زمین بدون سایه + عمق دریا از لایهٔ جهانی قدیمی
import numpy as np, sys, os
from PIL import Image
from shrink import blur, fill
Image.MAX_IMAGE_PIXELS=None
S,D=sys.argv[1],sys.argv[2]
def biome(alb,land,s,out,size,q):
    m=(land>0.5).astype(np.float32); a=blur(alb*m[...,None],s)/np.maximum(blur(m,s),1e-3)[...,None]; a=fill(a.astype(np.float32),(blur(m,s)>0.05).astype(np.float32))
    im=Image.fromarray(np.clip(a,0,255).astype(np.uint8)).resize(size,Image.LANCZOS); im.save(out,quality=q,method=6); print(out,im.size,os.path.getsize(out))
A=np.asarray(Image.open(f'{S}/world-albedo.webp').convert('RGB')).astype(np.float32); L=np.asarray(Image.open(f'{S}/world-height.webp').convert('RGB'))[...,1]/255.
biome(A,L,1.6,f'{D}/biome.webp',(2000,994),82)
# عمق: روشنایی آب از کم‌عمق تا ژرف
hexc=lambda h:np.array([int(h[i:i+2],16) for i in (1,3,5)],np.float32)
w=1-L; print('water colours', [A[(L<.5)][i].tolist() for i in range(0,3000000,400000)])
lum=A@np.array([.3,.6,.1],np.float32); lo,hi=np.percentile(lum[L<.5],[2,97]); print(lo,hi)
d=np.clip((lum-lo)/(hi-lo),0,1)*255; d=fill(d,(blur(L.astype(np.float32),1)<0.2).astype(np.float32)); d=blur(d,1.2)
Image.fromarray(d.astype(np.uint8)).convert('RGB').resize((2000,994),Image.LANCZOS).save(f'{D}/sea.webp',quality=80,method=6); print('sea',os.path.getsize(f'{D}/sea.webp'))
A=np.asarray(Image.open(f'{S}/iran-albedo.webp').convert('RGB').resize((912,796),Image.BOX)).astype(np.float32); p=Image.open(f'{S}/iran-height.png').convert('RGB').resize((912,796),Image.BOX); L=np.asarray(p)[...,2]/255.
biome(A,L,1.8,f'{D}/iran-biome.webp',(912,796),84)
