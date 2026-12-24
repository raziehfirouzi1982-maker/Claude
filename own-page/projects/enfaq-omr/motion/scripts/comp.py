import sys, os, numpy as np, cv2, math
from film import *
import fx, typo
from fx import *
from view import load
import sceneA_def as SA, sceneB_def as SB, sceneC_def as SC, sceneD_def as SD, sceneE_def as SE
from shapely.geometry import Point
import shapely
AM=np.array(AMBER); GR=np.array((.10,1.,.22)); RD=np.array((1.,.085,.05)); PURE=np.array((1.,.74,.36))
def rs(k): return np.random.default_rng(k)
def in_poly(mp,n,seed):
    r=rs(seed); x0,y0,x1,y1=mp.bounds; o=np.zeros((0,2))
    while len(o)<n:
        p=r.uniform((x0,y0),(x1,y1),(n*3,2)); o=np.r_[o,p[shapely.contains_xy(mp,p[:,0],p[:,1])]]
    return o[:n]
def sparkle(r,n): return .45+1.1*r.random(n)**3+3.2*(r.random(n)>.965)
K_=.85
DT=1/60.          # shutter
def splat3(img,fpos,t,cam_f,size,col,Z=None,sub=8):
    """fpos(t)->Nx3 world; motion blur from two times"""
    c0,c1=cam_f(t),cam_f(t-DT); a=project(fpos(t),c0); b=project(fpos(t-DT),c1)
    f=(H/2)/math.tan(c0[2]/2); rad=size*f/np.maximum(a[2],.2)
    return splat(img,a[0],a[1],b[0],b[1],rad,col,a[2],Z,sub)
_c={}
def once(k,f):
    if k not in _c: _c[k]=f()
    return _c[k]
# ------------------------------------------------------------------ generic pour
def pour(t,P,TL,cam,Z,img,h=7.,fall=.62,size=.020,top=(0,0),col=AM,bounce=.35,seed=1,gain=2.4,spread=.5):
    """grains fall along a twisting rope of light and land on P(x,y,z) at time TL"""
    n=len(P); r=once(('pr',seed,n),lambda:rs(seed).normal(size=(n,4))); br=once(('sp',seed,n),lambda:sparkle(rs(seed+9),n))
    def pos(t):
        u=(t-TL)/fall; v=clamp(u+1); s=v**1.9                                   # accelerating
        ang=TL*9+v*3.2; tw=.22*(1-s); q=np.empty((n,3))
        q[:,0]=(P[:,0]+top[0]+tw*np.cos(ang)+r[:,0]*.09*spread*2)*(1-s**2.2)+P[:,0]*s**2.2 if False else P[:,0]+(tw*np.cos(ang)+r[:,0]*.10*spread*2+top[0]+(TLx-P[:,0])*.86)*(1-s**1.6)
        q[:,1]=P[:,1]+(tw*np.sin(ang)+r[:,1]*.10*spread*2+top[1]+(TLy-P[:,1])*.86)*(1-s**1.6)
        d=np.maximum(t-TL,0); q[:,2]=P[:,2]+h*(1-s)+np.maximum(0,(1.7*bounce*(1+abs(r[:,2])))*d-4.9*d*d)*1.0
        q[:,0]+=r[:,0]*bounce*.6*np.minimum(d,.3); q[:,1]+=r[:,1]*bounce*.6*np.minimum(d,.3); return q
    # rope axis follows the landing front
    b=once(('ax',seed,n),lambda:_axis(P,TL)); TLx,TLy=b
    live=(t>TL-fall)&(t<TL+.42); 
    if not live.any(): return img
    a=np.where(t<TL,clamp((t-TL+fall)/.12),1-smooth(clamp((t-TL)/.42)))
    c=np.array(col)[None]*(br*a*gain)[:,None]
    sel=np.where(live)[0]; f0=pos
    return splat3(img,lambda T:f0(T)[sel],t,cam,size*(1+.5*(br[sel]>3)),c[sel],Z,26)
def _axis(P,TL):
    o=np.argsort(TL); k=max(9,len(P)//40)|1; ker=np.ones(k)/k; pad=k//2
    sm=lambda v:np.convolve(np.pad(v[o],pad,mode='edge'),ker,'valid')
    x=np.empty(len(P)); y=np.empty(len(P)); x[o]=sm(P[:,0]); y[o]=sm(P[:,1]); return x,y
def motes(img,t,cam,Z,box,n,col,seed,rise=.35,size=.018,gain=1.5):
    """slow dust of light around the subject"""
    r=once(('mo',seed,n),lambda:rs(seed).random((n,6))); x0,x1,y0,y1,z0,z1=box
    def pos(T):
        q=np.empty((n,3)); q[:,0]=x0+(x1-x0)*r[:,0]+.25*np.sin(T*(.4+r[:,3])+r[:,4]*6.28); q[:,1]=y0+(y1-y0)*r[:,1]+.25*np.cos(T*(.4+r[:,4])+r[:,3]*6.28); q[:,2]=z0+((r[:,2]+T*rise*(.4+r[:,5])/(z1-z0))%1)*(z1-z0); return q
    p=pos(t); u=(p[:,2]-z0)/(z1-z0); a=np.sin(math.pi*clamp(u))*(.5+.5*np.sin(t*(2+4*r[:,4])+r[:,5]*6.28))
    return splat3(img,pos,t,cam,size*(.6+r[:,3]),np.array(col)[None]*(a*gain)[:,None],Z)
def puff(img,t,cam,Z,src,te,life=1.5,n=None,rise=1.2,turb=1.1,scale=1.,v0=None,size=.075,al=.9,col=RD,gain=1.,drag=3.2,dark=.5,seed=5):
    """smoke tracers born at src (Nx3) at te (N)"""
    age=t-te; u=age/life; s=(u>0)&(u<1)
    if not s.any(): return img
    p=smoke(src[s],age[s],te[s],rise,turb,scale,drag,None if v0 is None else v0[s]); x,y,z=project(p,cam(t)); f=(H/2)/math.tan(cam(t)[2]/2)
    us=u[s]; zz=np.maximum(z,.3); a=al*np.minimum(us/.08,1)*(1-us)**1.5; r=size*(.22+.95*us**.8)*f/zz
    return smoke_layer(img,x,y,r,a*(1.15*f/zz)**2/len(src)*K_,col,z,Z,dark,gain)
def embers(img,t,cam,Z,c,t0,n,seed,v=3.2,up=2.8,life=.95,col=(1.,.32,.10),size=.022,gz=6.,floor=0.02):
    d=t-t0
    if d<0 or d>life: return img
    r=once(('em',seed,n),lambda:rs(seed).normal(size=(n,5)))
    def pos(T):
        d=np.maximum(T-t0,0); e=(1-np.exp(-3*d))/3; q=np.empty((n,3)); q[:,0]=c[0]+r[:,0]*v*e; q[:,1]=c[1]+r[:,1]*v*e; q[:,2]=np.maximum(c[2]+(abs(r[:,2])*up+.6)*e*1.3-.5*gz*d*d*.55,floor); return q
    a=(1-d/life)**1.5*(.5+abs(r[:,3])); return splat3(img,pos,t,cam,size*(.6+.5*abs(r[:,4])),np.array(col)[None]*(3*a)[:,None],Z)
def disc(c,rad,n,seed,h=.1):
    r=rs(seed); a=r.random(n)*6.283; q=np.sqrt(r.random(n))*rad; return np.stack([c[0]+q*np.cos(a),c[1]+q*np.sin(a),c[2]+r.random(n)*h],1)
# ------------------------------------------------------------------ base plates
PL=os.environ.get('PLATES','../out')
def plate(s,t,cam_t,fogc,fz,fs):
    p=f'{PL}/{s}_{round(t*FPS):05d}.exr'; C,Z=load(p)
    if C.shape[0]!=H: C=np.expm1(cv2.resize(np.log1p(np.maximum(C,0)*4),(W,H),interpolation=cv2.INTER_CUBIC))/4; Z=cv2.resize(Z,(W,H),interpolation=cv2.INTER_NEAREST)
    C=np.maximum(C,0); f=1-np.exp(-(np.maximum(Z-fz,0)/fs)**1.4); f=np.where(Z>300,1,f)[...,None]
    yy=np.linspace(0,1,H)[:,None,None]; fc=np.array(fogc)[None,None]*(.55+.9*np.exp(-((yy-.42)/.22)**2))
    return (C*(1-f)+fc*f).astype(np.float32),Z
FOG=(.011,.0135,.022)
def scene_A(t):
    img,Z=plate('A',t,None,FOG,16,16); cam=SA.camera
    if t<4 or 8.6<t<10.6: m=img.max(2,keepdims=True); img=img*np.where(m>.65,(.65+.45*(1-np.exp(-(np.maximum(m,.65)-.65)/.9)))/np.maximum(m,1e-6),1).astype(np.float32)   # tame one-frame mirror flashes on the coins
    # hero coin dies in red smoke on «نیست!»
    T=2.69; M=SA.coin_state(T,0); c=np.array(M[0]) if M else np.array([.85,-1.9,.1])
    if 2.6<t<4.6:
        n=26000; src=once('a0s',lambda:disc(c,.62,n,2,.12)); te=once('a0t',lambda:T+rs(3).random(n)**2*.5); v=once('a0v',lambda:np.c_[(src[:,:2]-c[:2])*5.2,rs(4).random(n)*2.2]); 
        img=puff(img,t,cam,Z,src,te,1.6,v0=v,rise=1.5,turb=1.5,scale=1.25,size=.07,al=.8); img=embers(img,t,cam,Z,c,T,420,6,size=.013)
    if .40<t<1.3: img=embers(img,t,cam,Z,(1.55,-1.25,.02),.42,70,7,2.6,1.2,.45,(.5,.30,.12),.009)
    # signature: life pours into the engraved word, right → left
    n=52000; P2=once('ap',lambda:in_poly(SA.ENF,n,1)); 
    def tl():
        ts=np.linspace(SA.T0-.2,SA.T1+.2,400); fr=np.array([SA.front(q) for q in ts]); return np.interp(-(P2[:,0]-.95),-fr,ts)+rs(5).normal(size=n)*.045
    TL=once('atl',tl)
    if SA.T0-1<t<SA.T1+1: img=pour(t,np.c_[P2,np.full(n,-.04)],TL,cam,None,img,h=5.2,fall=.70,size=.0155,top=(-8.5,1.2),seed=1,gain=.55)
    if t>5.8: 
        k=float(smooth(lin(t,5.9,6.6))*(1-smooth(lin(t,8.3,8.8)))); img=motes(img,t,cam,None,(-3.9,3.9,-1.9,1.9,-.05,3.4),1700,GR*k,11,rise=1.1,size=.014,gain=1.8)
    # coins thrown on an already-full word → smoke
    for i,(td,x,y,_) in enumerate(SA.DROP):
        if td<t<td+1.7:
            m=6500; s0=once(('d',i),lambda:disc((x,y,.5),.42,m,20+i,.15)); te=once(('dt',i),lambda:td+.10+rs(40+i).random(m)**1.3*.55); vv=once(('dv',i),lambda:np.c_[(s0[:,:2]-(x,y))*3.6,1.4*rs(60+i).random(m)])
            img=puff(img,t,cam,Z,s0,te,1.35,v0=vv,rise=1.5,turb=1.25,scale=1.2,size=.065,al=.42,dark=.4); img=embers(img,t,cam,Z,(x,y,.5),td,60,80+i,2.2,1.4,.5,size=.012)
    # …and the smoke flatters you: a heart that cannot hold its shape
    if 10.1<t<12.4:
        n=30000; q=once('hq',lambda:rs(7).random((n,4))); th=q[:,0]*2*math.pi
        hx=16*np.sin(th)**3/16; hy=(13*np.cos(th)-5*np.cos(2*th)-2*np.cos(3*th)-np.cos(4*th))/16; R_=cam(t)[1]
        fill=np.where(q[:,1]<.7,1-.10*q[:,2]**2,1.); hin=once('hin',lambda:heart_in(n)); ins=q[:,1]>=.7; hx=np.where(ins,hin[:,0],hx); hy=np.where(ins,hin[:,1],hy); C0=np.array([SA.KX,SA.KY+.2,1.75]); s=1.5*(1+.045*math.sin((t-10.6)*7.5)*float(lin(t,10.7,11.2)))
        tgt=C0+(hx*fill*s)[:,None]*R_[:,0]+(hy*fill*s)[:,None]*R_[:,1]
        src=once('hs',lambda:np.c_[SA.KX+(q[:,3]-.5)*5,SA.KY+(q[:,2]-.5)*2.4,np.full(n,.5)])
        w=smoother(clamp((t-10.15-q[:,3]*.35)/.75)); dis=np.maximum(t-11.50-.12*q[:,1],0)
        p=src*(1-w)[:,None]+tgt*w[:,None]; kd=float(lin(t,11.45,11.9)); p=smoke(p,.16+.35*(1-w)+dis*1.5,np.full(n,t*.55)+(q[:,3]-.5)*3.2*kd,rise=.25+1.3*kd,turb=.55+1.5*kd,scale=1.5+2.2*kd,drag=3)
        x,y,z=project(p,cam(t)); f=(H/2)/math.tan(SA.FOV/2); a=.55*float(lin(t,10.15,10.5))*(1-float(smooth(lin(t,11.52,11.98)))); img=smoke_layer(img,x,y,np.full(n,.022)*f/z*(1+3*dis),a*(1.15*f/z)**2/n*2.6,(1.,.13,.09),z,None,.35,1.1)
    return img
def heart_in(n):
    a=np.linspace(0,2*math.pi,200); from shapely.geometry import Polygon,MultiPolygon
    return in_poly(MultiPolygon([Polygon(np.c_[np.sin(a)**3,(13*np.cos(a)-5*np.cos(2*a)-2*np.cos(3*a)-np.cos(4*a))/16]).buffer(0)]),n,77)
def glyph_px(txt,width,cx,cy,n,seed,font='Vazirmatn-Black.ttf'):
    mp=SA.text_poly(txt,font=font,width=width); p=in_poly(mp,n,seed); return np.stack([cx+p[:,0],cy-p[:,1]],1),mp
NB=80000
HG=dict(x=540.,y=1130.,w=150.,h=255.)            # hourglass centre / half size (px)
def hg_r(v):   # inner radius at v∈[-1,1] (−1 top … 1 bottom)
    a=np.abs(v); return HG['w']*(.035+.965*np.sin(np.minimum(a*1.18,1)*math.pi/2)**1.55*np.where(a>.86,np.sqrt(np.maximum(0,1-((a-.86)/.14)**2*.35)),1))
_v=np.linspace(0,1,400); _vol=np.cumsum(hg_r(_v)**2); _vol=_vol/_vol[-1]
FILL0=.80
def hg_state(t): return .10+.62*float(smooth(lin(t,16.9,20.9)))   # share of life already gone
def life(t):
    """80k grains: coin → «عمرت!» → hourglass. returns px pos, size, colour weight"""
    r=once('lr',lambda:rs(21).random((NB,8))); g=once('lg',lambda:rs(22).normal(size=(NB,4)))
    c0=SB.camera(15.40); a=r[:,0]*6.283; q=np.sqrt(r[:,1])*.98; P0=np.stack([q*np.cos(a),(r[:,2]-.5)*.17,1+q*np.sin(a)],1); x0,y0,_=project(P0,c0)
    G=once('gw',lambda:glyph_px('عمرت!',900,540,880,NB,23)[0])
    T=15.40; d=max(t-T,0.); e=1-math.exp(-5.2*d)
    dx,dy=x0-W/2,y0-925; m=385.; bl=(240+430*r[:,3]**2)*(.6+.8*r[:,4])
    ex=x0+dx/m*bl*e+g[:,0]*70*e; ey=y0+dy/m*bl*e*1.05+g[:,1]*70*e+60*d*d
    w=smoother(clamp((t-T-.10-.16*r[:,4])/.42)); os=np.sin(w*math.pi)*28*g[:,2]
    x=ex*(1-w)+G[:,0]*w+os; y=ey*(1-w)+G[:,1]*w+os*.6
    j=1.1; x=x+j*np.sin(t*5+r[:,5]*50); y=y+j*np.cos(t*4+r[:,6]*50)
    # → hourglass. rank by height so the sand has a real level
    k0=16.40+.42*r[:,6]; u=clamp((t-k0)/.75); s=smoother(u); f=hg_state(max(t,16.9))
    rank=r[:,7]; gone=r[:,5]<f
    mass=(1-f)*FILL0; v=np.interp(rank*mass,_vol,_v); rad=hg_r(v)*.93; tht=r[:,0]*6.283; rr=np.sqrt(r[:,1]); funnel=.10*(1-rr)*np.exp(-((rank-1)/.12)**2)
    xu=HG['x']+rad*rr*np.cos(tht); yu=HG['y']-(v-funnel)*HG['h']+rad*rr*np.sin(tht)*.13
    ml=f*FILL0; v2=1-np.interp(1-ml*(1-rank)-0,_vol,_v)*0-0
    vb=np.interp(1-ml+ml*(1-rank)*1.0,_vol,_v); hill=.16*(1-rr**1.0)*np.exp(-((rank-1)/.25)**2)*min(1,f*3); rb=hg_r(vb)*.93
    xl=HG['x']+rb*rr*np.cos(tht); yl=HG['y']+(vb-hill)*HG['h']+rb*rr*np.sin(tht)*.13
    hx=np.where(gone,xl,xu); hy=np.where(gone,yl,yu)
    arc=np.sin(s*math.pi)*(g[:,3]*60); x=x*(1-s)+hx*s+arc; y=y*(1-s)+hy*s
    return x,y,s,r,w
def stage(t,glow=(540,1130),col=AM,k=1.,flo=.0):
    """quiet studio void"""
    yy,xx=once('gr',lambda:np.mgrid[0:H,0:W].astype(np.float32)); r=np.hypot((xx-glow[0])/620,(yy-glow[1])/760)
    im=np.array(FOG,np.float32)[None,None]*(.7+.9*np.exp(-r**2*1.4))[...,None]+np.array(col,np.float32)*(.020*k*np.exp(-r**2*3.2))[...,None]; return im.astype(np.float32)
def dust2(img,t,n,col,seed,gain=1.,big=9):
    r=rs(seed).random((n,6)); x=(r[:,0]*1.2-.1)*W+40*np.sin(t*(.2+.5*r[:,3])+r[:,4]*6); y=((r[:,1]-t*.018*(.4+r[:,5]))%1.1-.05)*H; a=(.35+.65*np.sin(t*(1+2*r[:,4])+r[:,2]*6.28)**2)*gain
    splat(img,x,y,x,y,.9+1.6*r[:,2]**3,np.array(col)[None]*a[:,None]); k=slice(0,big); bokeh_disc(img,x[k]*1.0,y[k],22+38*r[k,2],col,a[k]*.045); return img
def glass(img,t,al,zoom=1.,cx=540.,cy=1130.):
    """hourglass drawn from its silhouette: bright rims, two highlights, brass caps"""
    if al<=0: return img
    yy,xx=once('gr',lambda:np.mgrid[0:H,0:W].astype(np.float32)); X=(xx-cx)/zoom; Y=(yy-cy)/zoom; v=Y/HG['h']; R=hg_r(v)*1.05+3; nx=clamp(np.abs(X)/R,0,1); ins=clamp((R-np.abs(X))*zoom/1.6)*(np.abs(v)<1)
    rim=ins*(.05+1.15*nx**9); hl=ins*np.exp(-(((X/R)+.62)/.06)**2)*.38*(np.abs(v)>.22)+ins*np.exp(-(((X/R)-.74)/.035)**2)*.25*(np.abs(v)>.3)
    img+=((rim*.55+hl)*al)[...,None]*np.array((.62,.78,1.0),np.float32)
    for s in (-1,1):
        cw=HG['w']*1.18; d=Y-s*(HG['h']+11); m=clamp((13-np.abs(d))*zoom/1.5)*clamp((cw-np.abs(X))*zoom/1.5); sh=(.25+.9*np.exp(-((X/cw+.35)/.22)**2)+.5*np.exp(-((X/cw-.6)/.12)**2))*(1-.5*clamp(d/13))
        img=img*(1-m*al)[...,None]+(m*al*sh)[...,None]*np.array((.62,.36,.12),np.float32)*.7
    return img
def scene_B(t):
    pl,Z=plate('B',min(t,16.75),None,FOG,9,14)
    k=float(smooth(lin(t,16.2,16.75))); img=pl if k<=0 else pl*(1-k)+stage(t)*k
    if t>15.40: img=draw_life(img.astype(np.float32),t)
    elif t>14.6:                                   # light leaks from the rim before it breaks
        q=float(inCubic(lin(t,14.6,15.40))); x,y,_=project(np.array([[0,0,1.]]),SB.camera(t)); yy,xx=once('gr',lambda:np.mgrid[0:H,0:W].astype(np.float32)); d=np.hypot(xx-x[0],yy-y[0]); img=img+(np.exp(-((d-385)/60)**2)*.9*q)[...,None]*AM.astype(np.float32)
    f=t-15.40
    if 0<=f<.35: img=img+np.float32(.8*math.exp(-f*17))*np.array((1.,.72,.38),np.float32)*np.exp(-((np.linspace(0,1,H)-.48)/.33)**2)[:,None,None].astype(np.float32)
    return img.astype(np.float32)
def draw_life(img,t):
    x,y,s,r,w=life(t); x1,y1,_,_,_=life(t-DT); br=once('lb',lambda:sparkle(rs(24),NB)); ks=.5+.5*w
    dense=1-.62*s; flash=1+4*math.exp(-max(0,t-15.4)*5); pul=1+.35*math.exp(-max(0,t-15.92)*5)*(t>15.92)
    c=AM[None]*(br*dense*flash*pul*.27*(.75+.25*np.sin(t*6+r[:,5]*40)))[:,None]; z=max(1.,dive(t)); X,Y,X1,Y1=[(HG['x']+(q-HG['x'])*k) if i%2==0 else (HG['y']+(q-HG['y'])*k) for i,(q,k) in enumerate(((x,z),(y,z),(x1,max(1.,dive(t-DT))),(y1,max(1.,dive(t-DT)))))]
    return splat(img,X,Y,X1,Y1,(1.05+.55*(br>3)+1.2*(1-w)*r[:,3])*z**.8,c/(z**.35),sub=12)
def dive(t):
    a=float(lin(t,20.56,21.05)); return 1-.06*math.sin(min(a*2.4,1)*math.pi)*(a<.42)+22*float(a**3.4)      # small pull-back, then through the neck
def thread(img,t,z=1.):
    n=2600; r=once('th',lambda:rs(31).random((n,4))); v0=.0; per=.55; u=((t/per+r[:,0])%1); y=HG['y']+(-.02+u**1.7*(.93-hg_state(t)*.45))*HG['h']; y1=HG['y']+(-.02+np.maximum(u-DT/per,0)**1.7*(.93-hg_state(t)*.45))*HG['h']
    x=HG['x']+(r[:,1]-.5)*7*(1+u*.8); k=float(smooth(lin(t,17.0,17.3))); X=lambda q:HG['x']+(q-HG['x'])*z; Y=lambda q:HG['y']+(q-HG['y'])*z
    return splat(img,X(x),Y(y),X(x),Y(y1),1.0*z**.8,AM[None]*(.55*k*(.5+r[:,2])/(z**.3))[:,None],sub=12)
def scene_S(t):
    """the ayah: stillness, and life running out below it"""
    z=dive(t); img=stage(t,k=1.6*float(smooth(lin(t,16.6,17.6)))); img=dust2(img,t,170,PURE,41,.30*float(smooth(lin(t,16.7,17.6))))
    img=draw_life(img,t); img=thread(img,t,z); img=glass(img,t,.9*float(smooth(lin(t,16.75,17.5)))*(1-float(smooth(lin(t,20.85,21.0)))),z)
    a=float(smooth(lin(t,20.72,21.0))); 
    return (img*(1-.0*a)+a**1.5*np.array((1.3,.62,.16),np.float32)*.5).astype(np.float32)
def scene_C(t):
    img,Z=plate('C',t,None,FOG,14.5+13*float(smooth(lin(t,34.9,36.6))),9); cam=SC.camera; yy=np.linspace(0,1,H,dtype=np.float32)[:,None,None]; img=img*(.17+.83*smooth(clamp((yy-.30)/.16))); _m=1-smooth(clamp((yy-.33)/.08)); img=img/(1+7*_m*img.max(2,keepdims=True))
    if t>31.8: pass
    # life keeps raining into the first void
    n=36000; P=once('c1',lambda:in_poly(SC.SHIELD,n,51)); r=np.hypot(P[:,0],P[:,1]); TL=once('c1t',lambda:21.35+1.95*rs(52).random(n)**.55*0+np.where(rs(53).random(n)<.22,rs(54).random(n)*2.0,1.9+1.55*(r/r.max()*.75+.25*rs(55).random(n))))
    if t<25.4: img=pour(t,np.c_[P,np.full(n,-.05)],TL,cam,None,img,h=5.2,fall=.74,size=.015,top=(8.5,1.0),seed=51,gain=.62)
    if 24.8<t<27.6: 
        k=float(smooth(lin(t,24.9,25.3))*(1-smooth(lin(t,26.8,27.5)))); img=motes(img,t,cam,None,(-1.9,1.9,-1.7,1.3,0,2.3),700,GR*k,56,.8,.011,1.6)
        d=t-24.93; 
        if 0<d<.9: img=ring3(img,cam,(0,0,.05),1.2+7.5*float(outCubic(lin(d,0,.9))),GR*.9*(1-d/.9)**3,.08)
    # second place: full already → life slides off and burns
    if 27.9<t<31.8:
        n=30000; P=once('c2',lambda:in_poly(SC.SHIELD,n,61)*.8); TL=once('c2t',lambda:28.55+1.75*rs(62).random(n)); P3=np.c_[P+np.array(SC.P2),np.full(n,.42)]
        img=pour(t,P3,TL,cam,None,img,h=5.2,fall=.74,size=.015,top=(8.5,1.0),seed=61,gain=.34,bounce=0.); img=slide(img,t,cam,Z,P3,TL,SC.P2,63)
    if 32.0<t<34.6:
        n=34000; P=once('c3',lambda:in_poly(SC.TENT,n,71)); r=np.hypot(P[:,0],P[:,1]); TL=once('c3t',lambda:32.62+1.25*(r/r.max()*.75+.25*rs(72).random(n))); img=pour(t,np.c_[P+np.array(SC.P3),np.full(n,-.05)],TL,cam,None,img,h=5.2,fall=.74,size=.015,top=(8.5,1.0),seed=71,gain=.62)
    if 34.0<t<36.6:
        k=float(smooth(lin(t,34.05,34.35))*(1-smooth(lin(t,35.6,36.5)))); p=SC.P3; img=motes(img,t,cam,None,(p[0]-2.4,p[0]+2.4,p[1]-1.7,p[1]+1.3,0,2.8),450,GR*k,76,.9,.011,1.6)
        d=t-34.06
        if 0<d<.9: img=ring3(img,cam,(p[0],p[1],.05),1.2+7.5*float(outCubic(lin(d,0,.9))),GR*.9*(1-d/.9)**3,.08)
    if 36.3<t<40.6:                                        # one more, where there is no empty plot left
        c=(SC.P3[0]+SC.G/2,SC.P3[1]-SC.G*.98); n=30000; P=once('c4',lambda:disc((c[0],c[1],.05),.85,n,81,.02)); TL=once('c4t',lambda:37.0+2.0*rs(82).random(n)); img=pour(t,P,TL,cam,None,img,h=10,fall=.9,size=.022,top=(13,1.),seed=81,gain=.8,bounce=0.); img=slide(img,t,cam,None,P,TL,c,83,1.5,.030,40.6)
    # red smoke swallows the frame → next thought
    k=float(inCubic(lin(t,39.45,40.05)))
    if k>0: img=veil(img,t,k)
    k=1-float(lin(t,20.85,21.35))
    if k>0: img=img+np.float32(.6*k*k)*np.array((1.3,.62,.16),np.float32)
    return img.astype(np.float32)
def veil(img,t,k):
    yy,xx=once('gr',lambda:np.mgrid[0:H,0:W].astype(np.float32)); n=sum(np.sin(xx*a+yy*b+t*c+p)*w for a,b,c,p,w in ((.006,.004,1.3,0,.5),(-.011,.007,1.9,2,.3),(.017,.015,2.6,4,.18),(.03,-.02,3.1,1,.08))); a=clamp(k*2.6-1.0*(1-yy/H)-.35+n*.45); a=smooth(a)
    return img*(1-a)[...,None]+a[...,None]*np.array((.16,.016,.012),np.float32)*(1+.6*n)[...,None]
def slide(img,t,cam,Z,P,TL,c,seed,sc=1.,size=.018,tend=99):
    """no void to land in: grains skid away, redden, and leave as smoke"""
    n=len(P); r=once(('sl',seed),lambda:rs(seed).normal(size=(n,3))); d0=P[:,:2]-np.array(c); a=np.arctan2(d0[:,1],d0[:,0])+r[:,0]*.35; sp=(1.5+.8*abs(r[:,1]))*sc
    def pos(T):
        d=np.maximum(T-TL,0); e=(1-np.exp(-1.6*d))/1.6; q=np.empty((n,3)); q[:,0]=P[:,0]+np.cos(a)*sp*e; q[:,1]=P[:,1]+np.sin(a)*sp*e; q[:,2]=np.maximum(P[:,2]+(1.3+.9*abs(r[:,2]))*sc*d-4.2*d*d,.03); return q
    d=t-TL; s=np.where((d>0)&(d<.85))[0]; br=once(('sb',seed),lambda:sparkle(rs(seed+1),n))
    if len(s):
        k=smooth(clamp(d[s]/.35))[:,None]; col=(AM*(1-k)*.6+RD*1.0*k)*(br[s]*1.0*(1-d[s]/.85)**1.1)[:,None]; img=splat3(img,lambda T:pos(T)[s],t,cam,size,col,None)
    te=TL+.28; src=np.empty((n,3)); q=pos(TL+.3) ; q[:,2]=np.maximum(q[:,2],.1)
    return puff(img,t,cam,Z,q,te,1.7,rise=1.7*sc,turb=1.5*sc,scale=.9/sc,size=.085*sc,al=2.6*sc,col=RD,dark=.38,gain=1.05)
def ring3(img,cam,c,r,col,wd):
    a=np.linspace(0,6.2832,2400,endpoint=False); P=np.stack([c[0]+r*np.cos(a),c[1]+r*np.sin(a),np.full(len(a),c[2])],1); x,y,z=project(P,cam_now(cam)); f=(H/2)/math.tan(cam_now(cam)[2]/2); return splat(img,x,y,x,y,wd*f/z*.4,np.array(col)*.16)
_T=[0.]
def cam_now(cam): return cam(_T[0])
NS=21000
def scene_P(t):
    """intention: a flawless sphere of light… that is quietly leaking"""
    img=stage(t,(540,1010),PURE if t<42.1 else AM,1.5); k0=1-float(smooth(lin(t,39.95,40.5)))
    if k0>0: img=img*(1-k0)+k0*np.array((.16,.016,.012),np.float32)*(1-.4*np.linspace(0,1,H)[:,None,None]**2).astype(np.float32)
    img=dust2(img.astype(np.float32),t,150,PURE,91,.30)
    r=once('sr',lambda:rs(92).random((NS,6))); g=once('sg',lambda:rs(93).normal(size=(NS,3)))
    i=np.arange(NS)+.5; ph=np.arccos(1-2*i/NS); th=math.pi*(1+5**.5)*i; sh=np.where(r[:,0]<.80,1.,np.where(r[:,0]<.93,.72,.45)); R0=262.
    leave=42.75+2.9*r[:,3]**.85
    def pos(T):
        ro=T*.55; S=float(spring(T-40.0,1.1,5.0)); e=1+.035*math.exp(-max(0,T-41.76)*5)*math.sin(max(0,T-41.76)*22)*(T>41.76); shr=(1-.42*float(smooth(lin(T,42.9,45.4))))*(1-.86*float(inCubic(lin(T,45.12,45.55))))
        n=np.stack([np.sin(ph)*np.cos(th+ro),np.cos(ph),np.sin(ph)*np.sin(th+ro)],1); rad=R0*sh*S*e*shr*(1+.004*np.sin(6*n[:,0]+T*2)*np.sin(5*n[:,1]-T*1.6))
        x=540+n[:,0]*rad; y=1010+n[:,1]*rad; z=n[:,2]*rad
        d=np.maximum(T-leave,0); u=smooth(clamp(d/.45))                                     # slips to the bottom of the sphere, then falls away
        bx=540+g[:,0]*5; by=1010+262*S*shr; dd=np.maximum(d-.35,0)
        sw=46*np.sin(dd*3.1+T*.9)*np.minimum(dd*1.5,1)
        x=x*(1-u)+(bx+sw+g[:,1]*26*dd)*u; y=y*(1-u)+(by+90*dd+760*dd*dd)*u; return x,y,z*(1-u),d
    x,y,z,d=pos(t); x1,y1,_,_=pos(t-DT); br=once('sb',lambda:sparkle(rs(94),NS)); red=smooth(clamp((d-.55)/.55))[:,None]; fr=.10+.95*clamp((z/R0+1)/2)**2.2*(.55+.6*clamp(.5-(y-1010)/(2.4*R0)+(x-540)/(4*R0)))
    gone=1-smooth(clamp((d-.8)/.5)); warm=float(smooth(lin(t,42.1,43.2))); base=PURE*(1-warm)+AM*warm
    c=(base*(1-red)+RD*1.4*red)*(br*fr*1.0*gone*float(lin(t,40.,40.4)))[:,None]; img=splat(img,x,y,x1,y1,1.0+.5*(br>3)+.55*clamp(z/R0)**2,c,sub=12)
    yy,xx=once('gr',lambda:np.mgrid[0:H,0:W].astype(np.float32)); dc=np.hypot(xx-540,yy-1010); sh_=1-.75*float(smooth(lin(t,42.9,45.4))); img+=((.62*np.exp(-(dc/70)**2)+.10*np.exp(-(dc/210)**2))*sh_*float(lin(t,40.1,40.7)))[...,None]*base.astype(np.float32)
    # «قبول!»: a green ring closes around it
    q=float(outExpo(lin(t,41.62,42.05))); o=float(smooth(lin(t,42.6,43.2)))
    if q>0 and o<1:
        m=2600; a=-math.pi/2-np.linspace(0,6.2832*q,m); R=318*(1+.05*math.exp(-max(0,t-41.95)*6)*math.sin(max(0,t-41.95)*25)+.10*o); splat(img,540+R*np.cos(a),1010+R*np.sin(a),540+R*np.cos(a),1010+R*np.sin(a),2.6,GR*(.42*(1-o)*(1+2.2*math.exp(-max(0,t-42.0)*5))))
    # lost life → red mist below
    if t>43.4:
        n=16000; qh=once('ph',lambda:rs(95).random((n,4))); te=43.35+2.4*qh[:,0]; age=t-te; s=(age>0)&(age<1.6)
        if s.any():
            qn=once('pn',lambda:rs(96).normal(size=(n,3))); p=qn[s]*np.array((.62,.3,.30)); p=smoke(p,age[s],te[s],rise=.25,turb=1.0,scale=1.3,drag=3); u=age[s]/1.6; img=smoke_layer(img,540+p[:,0]*200,1600-p[:,2]*200,10+34*u,np.minimum(u/.15,1)*(1-u)**1.5*(230.**2)/n*.55,RD,None,None,.35,.8)
    return img
def scene_D(t):
    img,Z=plate('D',t,None,FOG,15,14); cam=SD.camera
    # the last handful of life, undecided between the two pans
    n=5200; r=once('or',lambda:rs(101).normal(size=(n,5))); u=once('ou',lambda:rs(102).random((n,4)))
    def pos(T):
        lag=u[:,0]**1.5*.42; q=np.empty((n,3)); X=np.array([SD.orb(a)[:3] for a in np.linspace(T-.42,T,15)]); ts=np.linspace(-.42,0,15)
        for k in range(3): q[:,k]=np.interp(-lag,ts,X[:,k])
        a=u[:,1]*6.283+T*(2.2+2.4*u[:,2]); R=.17*(.35+.65*u[:,3])*(1+lag*1.2); inc=r[:,0]*.8; q[:,0]+=R*np.cos(a); q[:,2]+=R*np.sin(a)*np.cos(inc); q[:,1]+=R*np.sin(a)*np.sin(inc); return q
    on=SD.orb(t)[3]
    if on>0: 
        br=once('ob',lambda:sparkle(rs(103),n)); img=splat3(img,pos,t,cam,.010*(1+.6*(br>3)),AM[None]*(br*on*.95*(1-u[:,0]*.75))[:,None],Z)
    if 49.2<t<51.6:                                      # green sparks rise from the right pan
        h=SD.hang(t,1); k=float(smooth(lin(t,49.35,49.6))*(1-smooth(lin(t,50.7,51.4)))); img=motes(img,t,cam,None,(h[0]-.9,h[0]+.9,-.7,.5,h[2]-SD.CH+.1,h[2]-.3),1300,GR*k,111,1.1,.009,1.9)
    if 50.9<t<54.2:                                      # red smoke leaves the left pan
        m=26000; q=once('dq',lambda:rs(121).random((m,4))); te=51.02+q[:,0]*2.1; h=np.array([SD.hang(a,-1) for a in np.linspace(50.9,53.3,40)]); hx=np.interp(te,np.linspace(50.9,53.3,40),h[:,0]); hz=np.interp(te,np.linspace(50.9,53.3,40),h[:,2])
        src=np.c_[hx+(q[:,1]-.5)*1.5,+.45+(q[:,2]-.5)*.6,hz-SD.CH+.45+q[:,3]*.35]; img=puff(img,t,cam,Z,src,te,1.5,rise=1.0,turb=.75,scale=1.9,size=.045,al=.55,dark=.35,gain=1.)
    k=float(inCubic(lin(t,53.05,53.55)))
    if k>0:                                              # through the last light
        o=SD.orb(t); x,y,_=project(np.array([o[:3]]),cam(t)); yy,xx=once('gr',lambda:np.mgrid[0:H,0:W].astype(np.float32)); d=np.hypot(xx-x[0],yy-y[0]); R=30+1700*k; img=img+(clamp(1.25-d/R)**1.6*3.2*min(1,k*4))[...,None]*np.array((1.,.66,.28),np.float32)
    k=1-float(smooth(lin(t,45.5,45.95)))
    if k>0: img=img*(1-k)+k*stage(t,(540,1010),AM,.6)
    return img.astype(np.float32)
def scene_E(t):
    img,Z=plate('E',t,None,FOG,24,18); cam=SE.camera; k=1-float(outCubic(lin(t,53.52,54.1)))
    n=30000; P=once('ep',lambda:in_poly(SE.ALL,n,131)); up=P[:,1]>.05; TL=once('et',lambda:np.where(up,53.75+(3.6-P[:,0])*.11,54.4+(2.6-P[:,0])*.12)+rs(132).random(n)*.12); dot=np.hypot(P[:,0]-SE.DC[0],P[:,1]-SE.DC[1])<.62
    if t<56.6: img=pour(t,np.c_[P,np.full(n,-.04)][~dot],TL[~dot],cam,None,img,h=8,fall=.6,size=.018,top=(.4,1.0),seed=133,gain=.7)
    if t>54.6: img=motes(img,t,cam,None,(-3.6,3.6,-3.4,3.4,0,3.4),900,(GR*.5+AM*.5)*float(smooth(lin(t,54.6,55.8))),134,.5,.012,1.2)
    T=SE.TD                                              # the last grain falls into the last void
    if T-1.15<t<T+1.0:
        m=1500; g=once('lgr',lambda:rs(135).normal(size=(m,3))); la=once('lgl',lambda:rs(136).random(m)**2*.22)
        def pos(S):
            u=clamp((S-la-(T-1.15))/1.15); q=np.empty((m,3)); q[:,0]=SE.DC[0]+.9*(1-u)**1.5*np.sin(u*5)+g[:,0]*.035*(1+3*la); q[:,1]=SE.DC[1]+.7*(1-u)+g[:,1]*.035*(1+3*la); q[:,2]=9*(1-u**1.8)+.02+g[:,2]*.035; return q
        a=float(lin(t,T-1.15,T-.95))*(1-float(smooth(lin(t,T,T+.35)))); img=splat3(img,pos,t,cam,.020,AM[None]*(1.6*a*(1-la*3.2))[:,None],None)
        img=embers(img,t,cam,None,(SE.DC[0],SE.DC[1],.02),T,420,137,1.7,1.8,.9,(1.,.62,.25),.016)
        d=t-T
        if 0<d<1.: img=ring3(img,cam,(SE.DC[0],SE.DC[1],.03),.4+6.5*float(outCubic(d)),AM*.6*(1-d)**3,.05)
    if k>0: img=img+np.float32(2.6*k**1.6)*np.array((1.,.66,.28),np.float32)
    return img.astype(np.float32)
def text_shade(d,Ly,t):
    a=cv2.GaussianBlur(cv2.resize(Ly.a,(W//4,H//4),interpolation=cv2.INTER_AREA),(0,0),20); a=cv2.resize(a,(W,H),interpolation=cv2.INTER_LINEAR); return d*(1-.74*clamp(a*2.4))[...,None]
def frame(t):
    _T[0]=t
    if t<12.05: img=scene_A(t); ex=1.25
    elif t<16.75: img=scene_B(t); ex=1.2
    elif t<21.0: img=scene_S(t); ex=1.2
    elif t<40.05: img=scene_C(t); ex=1.45
    elif t<45.55: img=scene_P(t); ex=1.2
    elif t<53.55: img=scene_D(t); ex=1.25
    else: img=scene_E(t); ex=1.25
    for a,b in ((12.05,.30),):                           # dip through dark, coin light finds the next scene
        if abs(t-a)<b: img=img*float(smooth(abs(t-a)/b))
    img=bloom(img.astype(np.float32))
    Ly=typo.Layer(); typo.captions(t,Ly); typo.verse(t,Ly)
    if Ly.a.max()>.01: img=text_shade(img,Ly,t)
    img=img+cv2.resize(cv2.GaussianBlur(Ly.glow,(0,0),7),(W,H),interpolation=cv2.INTER_LINEAR)*.55+cv2.resize(cv2.GaussianBlur(Ly.glow,(0,0),26),(W,H),interpolation=cv2.INTER_LINEAR)*.5
    d=srgb(tonemap(img,ex)).astype(np.float32); d=d*(1-Ly.a[...,None])+Ly.c*Ly.a[...,None] if False else d*(1-Ly.a[...,None])+Ly.c
    return finish(d,round(t*FPS))
if __name__=='__main__':
    out=sys.argv[1]; import time
    from PIL import Image
    for a in sys.argv[2:]:
        t=round(float(a)*FPS)/FPS; q=time.time(); Image.fromarray(frame(t)).save(f'{out}/f_{round(t*FPS):05d}.png'); print(a,round(time.time()-q,2),flush=True)
