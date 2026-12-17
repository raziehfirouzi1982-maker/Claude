import numpy as np, cv2
from PIL import Image
rng=np.random.default_rng(7)
O='/root/motion/public/'
def fbm(h,w,octaves=5,base=8,seed=0):
    r=np.random.default_rng(seed); acc=np.zeros((h,w),np.float32); amp=1; tot=0
    for o in range(octaves):
        n=r.random((max(2,h//base*1//(2**o)+2),max(2,w//base//(2**o)+2))).astype(np.float32)
        n=cv2.resize(n,(w,h),interpolation=cv2.INTER_CUBIC); acc+=n*amp; tot+=amp; amp*=0.5
    return acc/tot
def fibers(h,w,n,seed,len_=40):
    r=np.random.default_rng(seed); m=np.zeros((h,w),np.float32)
    for _ in range(n):
        x,y=r.random()*w,r.random()*h; a=r.random()*np.pi; L=r.random()*len_+6
        cv2.line(m,(int(x),int(y)),(int(x+np.cos(a)*L),int(y+np.sin(a)*L)),float(r.random()*.8+.2),1,cv2.LINE_AA)
    return cv2.GaussianBlur(m,(0,0),0.6)
# ---- page paper 1400x920
h,w=920,1400
base=np.array([239,228,206],np.float32)
mott=fbm(h,w,6,64,1)-.5; grain=rng.normal(0,1,(h,w)).astype(np.float32); grain=cv2.GaussianBlur(grain,(0,0),0.7)
fb=fibers(h,w,2500,3,30)
img=base[None,None,:]*(1+mott[...,None]*0.03)+grain[...,None]*3.0 - fb[...,None]*np.array([10,12,16])
Image.fromarray(np.clip(img,0,255).astype(np.uint8)).save(O+'paper.jpg',quality=92)
# ---- kraft strips
def strip(W,H,seed,color,rim=(245,232,205),pad=18):
    r=np.random.default_rng(seed)
    HH,WW=H+2*pad,W+2*pad
    yy,xx=np.mgrid[0:HH,0:WW].astype(np.float32)
    # torn boundary via noise displacement of a rounded-rect SDF
    n1=fbm(HH,WW,5,6,seed)-.5; n2=fbm(HH,WW,3,40,seed+9)-.5
    dx=np.minimum(xx-pad,WW-pad-1-xx); dy=np.minimum(yy-pad,HH-pad-1-yy)
    d=np.minimum(dx,dy)+n1*14+n2*16
    a=np.clip((d+1.0)/2.0,0,1)
    rimm=np.clip((d)/7.0,0,1)  # 0 at edge -> 1 inside
    mott=fbm(HH,WW,6,24,seed+3)-.5; g=cv2.GaussianBlur(r.normal(0,1,(HH,WW)).astype(np.float32),(0,0),0.6)
    fb=fibers(HH,WW,int(W*H/90),seed+5,18)
    c=np.array(color,np.float32)[None,None,:]*(1+mott[...,None]*0.12)+g[...,None]*4-fb[...,None]*np.array([14,16,20])+fb[...,None]*0
    rimc=np.array(rim,np.float32)[None,None,:]+g[...,None]*5
    t=(1-rimm)[...,None]*0.7
    c=c*(1-t)+rimc*t
    out=np.dstack([np.clip(c,0,255),a*255]).astype(np.uint8)
    Image.fromarray(out,'RGBA').save
    return Image.fromarray(out,'RGBA')
for i in range(6):
    strip(1100,104,20+i,(220,188,138),rim=(238,218,180)).save(O+'strip%d.png'%i)
for i in range(3):
    strip(1000,260,40+i,(251,247,236),rim=(255,253,247)).save(O+'card%d.png'%i)
# ---- desk: deep navy cloth
h,w=1500,2600
mott=fbm(h,w,6,90,11)-.5
yy,xx=np.mgrid[0:h,0:w]
weave=(np.sin(xx*1.9)*np.sin(yy*1.9))*0.5
g=cv2.GaussianBlur(rng.normal(0,1,(h,w)).astype(np.float32),(0,0),0.8)
base=np.array([34,52,72],np.float32)
img=base[None,None,:]*(1+mott[...,None]*0.18+weave[...,None]*0.04)+g[...,None]*3
Image.fromarray(np.clip(img,0,255).astype(np.uint8)).save(O+'desk.jpg',quality=90)
# ---- cover cloth teal
h,w=1000,1500
mott=fbm(h,w,6,70,21)-.5; yy,xx=np.mgrid[0:h,0:w]
weave=np.sin(xx*2.3)*0.5+np.sin(yy*2.3)*0.5
g=cv2.GaussianBlur(rng.normal(0,1,(h,w)).astype(np.float32),(0,0),0.7)
base=np.array([38,98,108],np.float32)
img=base[None,None,:]*(1+mott[...,None]*0.06+weave[...,None]*0.05)+g[...,None]*4
Image.fromarray(np.clip(img,0,255).astype(np.uint8)).save(O+'cloth.jpg',quality=90)
print('ok')
