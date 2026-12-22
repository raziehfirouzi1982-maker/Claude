"""تاری حرکت از روی بردار حرکت دو فریم همسایه (شاتر ۱۸۰ درجه): حرکت تند، نرم و بی‌پرش دیده می‌شود."""
import cv2,os,numpy as np
def mblur(d,f,sh=.5,cap=26):
    g=lambda k:cv2.imread(f'{d}/{k:04d}.png'); c=g(f); p,n=(g(k) if os.path.exists(f'{d}/{k:04d}.png') else None for k in (f-1,f+1))
    dis=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_FAST); G=lambda i:cv2.cvtColor(i,cv2.COLOR_BGR2GRAY); gc=G(c); fl=[]
    for q,s in ((p,-1.),(n,1.)):
        if q is None: continue
        if cv2.absdiff(q,c).mean()>28: continue   # برش یا جابه‌جایی کامل صحنه
        fl.append(s*dis.calc(gc,G(q),None))
    if not fl: return c
    v=sum(fl)/len(fl); m=np.hypot(v[...,0],v[...,1])
    if len(fl)==2: v*=np.exp(-(np.hypot(*(fl[0]-fl[1]).transpose(2,0,1))/(4+.6*m))**2)[...,None]   # جایی که دو بردار هم‌خوان نیستند تار نکن
    v=cv2.GaussianBlur(v,(0,0),2.5); m=np.hypot(v[...,0],v[...,1])
    if m.max()<1.2: return c
    k=9; vn=(cv2.blur(v*(m**4)[...,None],(k,k))/(cv2.blur(m**4,(k,k))+1e-6)[...,None]).astype(np.float32)   # سرعت لبهٔ جسم کمی بیرون از خودش هم پخش شود
    L=np.hypot(vn[...,0],vn[...,1]); vn*=(np.minimum(L,cap)/(L+1e-6))[...,None]; h,W_=gc.shape; gx,gy=np.meshgrid(np.arange(W_,dtype=np.float32),np.arange(h,dtype=np.float32)); acc=np.zeros(c.shape,np.float32); N=9
    for s in map(float,np.linspace(-sh/2,sh/2,N)): acc+=cv2.remap(c,(gx+vn[...,0]*s).astype(np.float32),(gy+vn[...,1]*s).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    return np.clip(acc/N+.5,0,255).astype(np.uint8)
