# alternate ending: the source line leaves, «تو کدوم خلأ رو پُر می‌کنی؟» arrives; «خلأ» is a hollow word that a few grains of «عمر» fill.
# frames before J are untouched. usage: python3 ending.py outdir i0 i1 step
import os,sys; os.environ.setdefault('PLATES','../pl_final')
import comp, typo
from comp import *
J=1746; END=62.0; T0=J/FPS                     # first new frame / new length
a,b,l=typo.SOURCE; typo.SOURCE=(a,58.42,l)     # source line now leaves, 58.23 → 58.42
_cam=SE.camera; _plate=comp.plate
def zoom(t): return 1+.028*float(smoother(lin(t,T0,END+.35)))
def cam2(t):
    p,R,f=_cam(t); return p,R,2*math.atan(math.tan(f/2)/zoom(t))
def plate2(s,t,*k):
    im,Z=_plate(s,min(t,1787/FPS),*k); z=zoom(t)     # the 3D camera has come to rest at 59.6, so the last plate carries on
    if z>1.00001:
        M=np.float32([[z,0,W/2*(1-z)],[0,z,H/2*(1-z)]]); im=cv2.warpAffine(im,M,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT); im=np.maximum(im,0)
    return im,Z
SE.camera=cam2; comp.plate=plate2
Q=[('تو',58.44),('کدوم',58.56),('خلأ',58.72),('رو',58.90),('پُر',59.02),('می‌کنی؟',59.16)]
F='Vazirmatn-Bold'; SZ=84; Y=1326; ID='@AMIRALIGOLCHINI'; IY=1428; ISZ=54; TID=59.86
F0,F1=59.22,59.80                              # filling of the hollow word, right → left
def layout():
    ws=[typo.sprite(w,F,SZ) for w,_ in Q]; sp=SZ*.27; tot=sum(s[3] for s in ws)+sp*(len(ws)-1); x=W/2+tot/2; o=[]
    for s in ws: x-=s[3]; o.append(x); x-=sp
    return o,tot
XS,TOT=layout()
a_,ox_,oy_,wd_=typo.sprite('خلأ',F,SZ)
big=cv2.resize(a_,None,fx=4,fy=4,interpolation=cv2.INTER_CUBIC); er=cv2.erode(big,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15)))
typo._s[('خلأ','OUT',SZ)]=(cv2.resize(clamp(big-er),(a_.shape[1],a_.shape[0]),interpolation=cv2.INTER_AREA).astype(np.float32),ox_,oy_,wd_)
f_=ImageFont=typo.ImageFont.truetype(typo.D+'Vazirmatn-Medium.ttf',ISZ); x0,y0,x1,y1=f_.getbbox(ID,anchor='ls'); im=typo.Image.new('L',(x1-x0+140,y1-y0+140),0); typo.ImageDraw.Draw(im).text((70-x0,70-y0),ID,font=f_,fill=255,anchor='ls'); typo._s[(ID,'ID',ISZ)]=(np.asarray(im,np.float32)/255,70-x0,70-y0,f_.getlength(ID))
XV=XS[2]                                       # left edge of «خلأ»
ys,xs=np.where(a_>.6); r_=rs(301); NG=2400; pick=r_.integers(0,len(xs),NG); GX=XV-ox_+xs[pick]+r_.random(NG); GY=Y-oy_+ys[pick]+r_.random(NG)
order=lambda x:F0+(XV+wd_-x)/wd_*(F1-F0)
GT=order(GX)+r_.normal(size=NG)*.03; S3=np.c_[in_poly(SE.L2,NG,302),np.full(NG,.02)]; gr=r_.normal(size=(NG,3)); br=sparkle(rs(303),NG)
def grains(img,t):
    fall=.95; u=clamp((t-GT)/fall+1)
    if t<GT.min()-fall or t>GT.max()+.35: return img
    def pos(T):
        u=clamp((T-GT)/fall+1); s=smoother(u)*.35+u**2.4*.65; sx,sy,_=project(S3,cam2(T)); w=np.sin(u*math.pi); lift=-34*np.sin(clamp(u/.35)*math.pi)
        return sx+(GX-sx)*s+w*(gr[:,0]*26+60*np.sin(GT*7+u*4)),sy+(GY-sy)*s+lift+w*gr[:,1]*14
    x,y=pos(t); X1,Y1=pos(t-DT); a=np.where(t<GT,smooth(clamp(u/.16)),1-smooth(clamp((t-GT)/.30))); live=a>.003
    return splat(img,x[live],y[live],X1[live],Y1[live],(1.15+.5*(br>3))[live],AM[None]*(br*a*.95)[live][:,None],sub=16)
def words(t,Ly):
    fit=1+.014*float(smooth(lin(t,58.4,62.4)))
    def put(w,fn,sz,col,x,wd,y,ts,gl=0,al=1.,sh=1.):
        d=t-ts
        if d<0: return
        e=float(outExpo(lin(d,0,.46))); a=float(outCubic(lin(d,0,.22)))*al
        draw(Ly,w,fn,sz,col,W/2+(x+wd/2-W/2)*fit-wd/2,y+26*(1-e),a,(.94+.06*e)*fit*sh,9*(1-e),0,gl*a)
    draw=typo.draw; pulse=math.exp(-max(0,t-F1)*3.2)*(t>F1)
    for (w,ts),x,s in zip(Q,XS,[typo.sprite(w,F,SZ)[3] for w,_ in Q]):
        if w!='خلأ': put(w,F,SZ,typo.WHITE,x,s,Y,ts); continue
        sh=1+.05*pulse
        put(w,'OUT',SZ,typo.WHITE,x,s,Y,ts,sh=sh,al=1-float(smooth(lin(t,F1-.1,F1+.35)))*.999)
        if t>F0-.05:
            X=x-ox_+np.arange(a_.shape[1]); k=smooth(clamp((t-order(X))/.16)); gk=smooth(clamp((t-order(X)-.16)/.34)); m=(a_*k[None]).astype(np.float32)
            typo._s[(w,'FA',SZ)]=(m*(1-gk[None]).astype(np.float32),ox_,oy_,wd_); typo._s[(w,'FG',SZ)]=(m*gk[None].astype(np.float32),ox_,oy_,wd_)
            put(w,'FA',SZ,typo.CA,x,s,Y,ts,gl=.55,sh=sh); put(w,'FG',SZ,typo.CG,x,s,Y,ts,gl=.34+1.1*pulse,sh=sh)
    put(ID,'ID',ISZ,typo.GOLD,W/2-f_.getlength(ID)/2,f_.getlength(ID),IY,TID,gl=.12)
def frame(t):
    if t<T0-1e-6: return comp.frame(t)
    comp._T[0]=t; img=scene_E(t)*(1-.20*float(smooth(lin(t,58.35,59.1)))); img=grains(img,t); img=bloom(img.astype(np.float32))
    Ly=typo.Layer(); typo.captions(t,Ly); words(t,Ly); img=text_shade(img,Ly,t)
    g=np.zeros((H,W,3),np.float32); g=grains(g,t)*.8; img=img+g          # the grains stay bright over the shaded text band
    img=img+cv2.resize(cv2.GaussianBlur(Ly.glow,(0,0),7),(W,H),interpolation=cv2.INTER_LINEAR)*.55+cv2.resize(cv2.GaussianBlur(Ly.glow,(0,0),26),(W,H),interpolation=cv2.INTER_LINEAR)*.5
    d=srgb(tonemap(img,1.25)).astype(np.float32); d=d*(1-Ly.a[...,None])+Ly.c; return finish(d,round(t*FPS))
if __name__=='__main__':
    from PIL import Image; o=sys.argv[1]; os.makedirs(o,exist_ok=True)
    for i in range(*map(int,sys.argv[2:5])): Image.fromarray(frame(i/FPS)).save(f'{o}/f_{i:05d}.png',compress_level=1)
