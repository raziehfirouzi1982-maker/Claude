# کوچک‌سازی دادهٔ نقشه: ارتفاع = وب‌پی فشرده (رنگ خاکستری) + ماسک خشکی در کانال آلفا؛ رنگ زمین در شیدر ساخته می‌شود
import numpy as np, sys, os, io, json
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
Image.MAX_IMAGE_PIXELS=None
S,D=(sys.argv+["",""])[1:3]
def blur(a,s):
    r=int(s*3)+1; k=np.exp(-np.arange(-r,r+1)**2/(2*s*s)); k/=k.sum()
    for ax in (0,1):
        p=[(0,0)]*a.ndim; p[ax]=(r,r); b=np.pad(a,p,'edge').astype(np.float32); o=np.zeros_like(a,np.float32)
        for i,w in enumerate(k):
            sl=[slice(None)]*a.ndim; sl[ax]=slice(i,i+a.shape[ax]); o+=w*b[tuple(sl)]
        a=o
    return a
def fill(v,m,s=0):   # پر کردن دریا با ادامهٔ نرم ساحل (هرم میانگین) تا فشرده‌سازی لبه نسازد
    c=v.ndim==3; M=m[...,None] if c else m
    if min(m.shape)<4 or m.min()>0.5: return v
    H,W=m.shape; h2,w2=(H+1)//2,(W+1)//2; pv=np.pad(v*M,((0,h2*2-H),(0,w2*2-W))+(((0,0),) if c else ())); pm=np.pad(m,((0,h2*2-H),(0,w2*2-W)))
    sv=(pv[::2,::2]+pv[1::2,::2]+pv[::2,1::2]+pv[1::2,1::2]); sm=pm[::2,::2]+pm[1::2,::2]+pm[::2,1::2]+pm[1::2,1::2]; ok=sm>0
    d=np.where(ok,sm,1); lo=fill((sv/(d[...,None] if c else d)).astype(np.float32),ok.astype(np.float32))
    if min(h2,w2)>=6: lo=blur(lo,0.7)
    up=lo.repeat(2,0).repeat(2,1)[:H,:W]; return np.where(M>0.5,v,up).astype(np.float32)
def save(h8,land,path,q):
    m=(land>0.5).astype(np.float32); f=fill(h8.astype(np.float32),m,2) if m.min()<1 else h8.astype(np.float32)
    g=np.clip(f,0,255).round().astype(np.uint8); A=np.stack([g,g,g,(m*255).astype(np.uint8)],-1)
    Image.fromarray(A).save(path,quality=q,method=6,alpha_quality=100); return os.path.getsize(path)
def job(n):
    a=np.asarray(Image.open(f'{S}/{n}').convert('RGB')); return n,os.path.getsize(f'{S}/{n}'),save(a[...,0],a[...,1]/255,f'{D}/{n}',{'hf':86,'ht':90,'wo':90}[n[:2]])
if __name__=='__main__':
    fs=[f for f in os.listdir(S) if f[:2] in('hf','ht') or f=='world-height.webp']
    with ProcessPoolExecutor(4) as ex:
        r=list(ex.map(job,sorted(fs,key=lambda f:-os.path.getsize(f'{S}/{f}'))))
    print('height',sum(x[1] for x in r)/1e6,'->',sum(x[2] for x in r)/1e6)
    p=np.asarray(Image.open(f'{S}/iran-height.png').convert('RGB')).astype(np.float32); H=p[...,0]*256+p[...,1]; L=p[...,2]/255
    print('iran max',H.max(), 'land thr frac',((L>0)&(L<1)).mean()); print('iran-h',save(np.sqrt(np.clip(H/5800,0,1))*255,L,f'{D}/iran-height.webp',93)/1e6)
