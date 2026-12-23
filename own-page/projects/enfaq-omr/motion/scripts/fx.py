# particle splatting, curl-noise smoke, bloom, tone mapping
import numpy as np, numba as nb, cv2, math
from film import *
NT=4
nb.set_num_threads(NT)
@nb.njit(parallel=True,fastmath=True,cache=True)
def _splat(x,y,x2,y2,rad,col,z,Z,w,h,sub,useZ):
    buf=np.zeros((NT,h,w,3),np.float32); n=len(x)
    for th in nb.prange(NT):
        for i in range(th,n,NT):
            r=rad[i]
            if r<=0 or z[i]<=.05: continue
            s=max(r,.62); e=min(1.0,(r/.62)**2) if r<.62 else 1.0
            L=math.hypot(x2[i]-x[i],y2[i]-y[i]); k=int(min(sub,max(1,L/(s*1.2)+1)))
            R=int(s*2.6+1.5); inv=1/(2*s*s); ek=e/k if k<=1 else e/(k**.72)   # streaks stay bright
            for q in range(k):
                f=(q+.5)/k; cx=x[i]+(x2[i]-x[i])*f; cy=y[i]+(y2[i]-y[i])*f
                if cx<-R or cy<-R or cx>w+R or cy>h+R: continue
                ix=int(cx); iy=int(cy)
                if useZ and 0<=ix<w and 0<=iy<h and Z[iy,ix]<z[i]-.06: continue
                for yy in range(max(0,iy-R),min(h,iy+R+1)):
                    dy=yy-cy
                    for xx in range(max(0,ix-R),min(w,ix+R+1)):
                        dx=xx-cx; g=math.exp(-(dx*dx+dy*dy)*inv)*ek
                        if g<.002: continue
                        buf[th,yy,xx,0]+=col[i,0]*g; buf[th,yy,xx,1]+=col[i,1]*g; buf[th,yy,xx,2]+=col[i,2]*g
    out=np.zeros((h,w,3),np.float32)
    for yy in nb.prange(h):
        for xx in range(w):
            for c in range(3): out[yy,xx,c]=buf[0,yy,xx,c]+buf[1,yy,xx,c]+buf[2,yy,xx,c]+buf[3,yy,xx,c]
    return out
def splat(img,x,y,x2,y2,rad,col,z=None,Z=None,sub=10):
    n=len(x)
    if n==0: return img
    z=np.full(n,5.,np.float32) if z is None else z.astype(np.float32); uz=Z is not None
    Z=np.zeros((1,1),np.float32) if Z is None else Z
    a=lambda q: np.ascontiguousarray(q,dtype=np.float32)
    img+=_splat(a(x),a(y),a(x2),a(y2),a(np.broadcast_to(rad,(n,))),a(np.broadcast_to(col,(n,3))),z,Z,img.shape[1],img.shape[0],sub,uz); return img
def bokeh_disc(img,x,y,r,col,al):
    """few, large, soft-edged out-of-focus discs"""
    for X,Y,R,a in zip(x,y,r,al):
        m=int(R*1.3+2); x0,y0=int(X)-m,int(Y)-m; xs=np.arange(max(0,x0),min(img.shape[1],x0+2*m)); ys=np.arange(max(0,y0),min(img.shape[0],y0+2*m))
        if len(xs)==0 or len(ys)==0: continue
        d=np.hypot(xs[None]-X,ys[:,None]-Y)/R; g=clamp((1.05-d)/.12)*(.75+.35*clamp(d)**4)*a
        img[ys[0]:ys[-1]+1,xs[0]:xs[-1]+1]+=(g[...,None]*np.array(col)).astype(np.float32)
# --- curl noise: sum of divergence-free waves -----------------
_r=np.random.default_rng(3); K=[];A_=[]
for s,a in ((.6,.7),(1.1,.7),(1.9,.62),(3.1,.5),(5.0,.38),(8.,.26),(12.5,.16),(19.,.09)):
    for _ in range(3):
        k=_r.normal(size=3); k=k/np.linalg.norm(k)*s; b=np.cross(k,_r.normal(size=3)); b=b/np.linalg.norm(b)*a; K.append(np.r_[k,_r.random()*6.28,_r.uniform(.3,1.1)*s**.5]); A_.append(b)
K=np.array(K,np.float32);A_=np.array(A_,np.float32)
@nb.njit(parallel=True,fastmath=True,cache=True)
def advect(p,age,te,rise,turb,scale,drag,v0,K,A,dt):
    """integrate each tracer from its own birth to now; stateless, so any frame can be rendered alone"""
    n=len(p); o=np.empty_like(p)
    for i in nb.prange(n):
        x,y,z=p[i]; vx,vy,vz=v0[i]; a=age[i]
        if a<=0: o[i]=p[i]; continue
        m=int(a/dt)+1; h=a/m; T=te[i]
        for s in range(m):
            t=T+s*h; ux=uy=uz=0.
            for q in range(len(K)):
                c=math.cos((K[q,0]*x+K[q,1]*y+K[q,2]*z)*scale+K[q,3]+K[q,4]*t); ux+=A[q,0]*c; uy+=A[q,1]*c; uz+=A[q,2]*c
            g=min(1.,(s*h)*2.2+.15)*turb
            d=math.exp(-drag*s*h); x+=h*(ux*g+vx*d); y+=h*(uy*g+vy*d); z+=h*(uz*g*.8+rise+vz*d)
        o[i,0]=x;o[i,1]=y;o[i,2]=z
    return o
def smoke(p,age,te,rise=1.1,turb=1.,scale=1.,drag=3.,v0=None,dt=1/24):
    v0=np.zeros_like(p) if v0 is None else v0
    return advect(p.astype(np.float32),age.astype(np.float32),te.astype(np.float32),rise,turb,scale,drag,v0.astype(np.float32),K,A_,dt)
@nb.njit(parallel=True,fastmath=True,cache=True)
def _dens(x,y,r,a,z,Z,w,h,useZ):
    buf=np.zeros((NT,h,w),np.float32); n=len(x)
    for th in nb.prange(NT):
        for i in range(th,n,NT):
            s=r[i]
            if a[i]<=.0005 or z[i]<.05: continue
            R=int(s*2.4+1); ix=int(x[i]); iy=int(y[i]); inv=1/(2*s*s)
            if ix<-R or iy<-R or ix>w+R or iy>h+R: continue
            if useZ and 0<=ix<w and 0<=iy<h and Z[iy,ix]<z[i]-.15: continue
            e=a[i]/(s*s)
            for yy in range(max(0,iy-R),min(h,iy+R+1)):
                dy=yy-y[i]
                for xx in range(max(0,ix-R),min(w,ix+R+1)):
                    dx=xx-x[i]; buf[th,yy,xx]+=e*math.exp(-(dx*dx+dy*dy)*inv)
    return buf[0]+buf[1]+buf[2]+buf[3]
def smoke_layer(img,x,y,r,a,col,z=None,Z=None,dark=.55,gain=1.):
    """tracer density → silky red smoke: thin parts glow, thick parts absorb what is behind"""
    h,w=img.shape[:2]; n=len(x); z=np.full(n,5.,np.float32) if z is None else z
    Z2=None if Z is None else Z[::2,::2]; f=np.float32
    d=_dens(f(x/2),f(y/2),f(np.maximum(np.broadcast_to(r,(n,))/2,.8)),f(np.broadcast_to(a,(n,))),f(z),np.zeros((1,1),f) if Z2 is None else np.ascontiguousarray(Z2),w//2,h//2,Z is not None)
    d=cv2.resize(d,(w,h),interpolation=cv2.INTER_CUBIC); d=np.maximum(d,0)
    sh=cv2.GaussianBlur(d,(0,0),12); hp=d/(sh+.12)                       # local filaments
    e=np.maximum(np.roll(sh,-16,0)-np.roll(sh,16,0),-9); lit=clamp(.62+.55*e,.18,1.35)     # lit from below by the embers
    al=1-np.exp(-d*dark*1.5); g=(1-np.exp(-d*.55))*clamp(.35+.65*hp,.2,2.2)*lit
    c=np.array(col,np.float32); deep=c*np.array((.62,.35,.45),np.float32); m=clamp(g*1.5)[...,None]
    img*=(1-al*.80)[...,None]; img+=(g*gain*.95)[...,None]*(deep*(1-m)+c*m); return img
def bloom(img,st=.12,th=.8):
    b=np.maximum(img-th,0); b=np.minimum(b,14); out=np.zeros_like(img); c=cv2.resize(b,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA)
    for i,wg in enumerate((.30,.26,.20,.15,.12,.10)):
        c2=cv2.GaussianBlur(c,(0,0),3.2); out+=wg*cv2.resize(c2,(img.shape[1],img.shape[0]),interpolation=cv2.INTER_LINEAR); c=cv2.resize(c2,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA)
    return img+out*st*6
def tonemap(x,exp=1.0):
    """hue-keeping filmic curve: colours stay green/red/amber when they get bright"""
    x=np.maximum(x*exp,0); m=x.max(2,keepdims=True)+1e-6
    f=lambda v:(v*(2.51*v+.03))/(v*(2.43*v+.59)+.14)
    t=f(m); r=x/m; per=f(x); w=clamp((m-2.)/9)*.42; r=r+(1-r)*w
    return clamp(.82*r*t+.18*per).astype(np.float32)
def srgb(x): return np.power(clamp(x),1/2.2)
_g=None
def finish(d,fi,vig=.42):
    """display-referred: grade, vignette, animated grain"""
    global _g
    h,w=d.shape[:2]
    if _g is None:
        yy,xx=np.mgrid[0:h,0:w].astype(np.float32); r=np.hypot((xx-w/2)/(w*.78),(yy-h*.47)/(h*.66)); _g=(1-vig*smooth(clamp((r-.45)/.75)))[...,None].astype(np.float32)
    d=d*_g; l=d.mean(2,keepdims=True); d=l+(d-l)*1.08; d=d+(np.array((.012,.010,.018),np.float32))*(1-l)**3   # lifted cool blacks
    rg=np.random.default_rng(fi); n=rg.normal(size=(h//2+1,w//2+1)).astype(np.float32); n=cv2.resize(n,(w,h),interpolation=cv2.INTER_LINEAR)*.7+rg.normal(size=(h,w)).astype(np.float32)*.5
    return (clamp(d+n[...,None]*.011*(1-.6*l))*255+.5).astype(np.uint8)
