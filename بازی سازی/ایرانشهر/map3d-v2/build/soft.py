# نرم کردن لبهٔ تیز نوار سبز شمال در رنگ پایهٔ ایران (جزئیات رنگ را شیدر می‌سازد)
import sys,numpy as np
from PIL import Image
from shrink import blur
a=np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32); g=a[...,1]-.5*(a[...,0]+a[...,2]); b1=blur(a,3.); b2=blur(a,11.); w=np.clip(blur((g>14).astype(np.float32),9.)*2.2,0,1)[...,None]
o=b1*(1-w)+b2*w*.6+b1*w*.4; Image.fromarray(np.clip(o,0,255).astype(np.uint8)).save(sys.argv[2],quality=86,method=6)
