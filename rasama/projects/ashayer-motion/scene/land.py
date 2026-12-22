"""شکل و نقش زمین: دشت، تپه‌های راه‌راه گبه، گلیم مرکزی و رشته‌کوه‌ها."""
import numpy as np, bpy
from world import *
PATCH=6.6   # نیم‌ضلع گلیم مرکزی
NX=25.     # جای سیاه‌چادر
TER=1.7    # پلهٔ گلیم‌پوش پشت دستگاه که پنل رویش می‌ایستد
def terrace(x,y): return TER*sstep(2.3,4.3,y)*(1-sstep(10.5,16,y))*(1-sstep(6.8,10.5,np.abs(x)))
def height(x,y):
    r=np.hypot(x-np.clip(x,-36,NX+2),y); m=sstep(8.5,30,r)
    h=m*(3.4*fbm(x,y,26,3,1,2)+1.3*fbm(x,y,9,2,5,3)+1.2)
    h+=sstep(14,60,y)*7*np.clip(.55+fbm(x,y,34,3,9,4),0,2)
    h+=.10*fbm(x,y,3.5,2,3,3)*sstep(4,9,r)
    return h+terrace(x,y)
def ridge(x,y):
    """کوه‌های لایه‌لایه: سه ردیف یال با قلهٔ نرم"""
    z=height(x,y)*(1-sstep(68,92,y))
    for yc,w,H,s,o in ((105,16,13,46,3),(150,20,21,62,17),(205,26,30,84,31)):
        k=1-np.abs(fbm(x,yc*0+0*x,s,3,o,o*2)); prof=H*(.35+.65*k**3)+1.6*fbm(x,y,14,3,o,5)
        z=np.maximum(z,prof*np.exp(-((y-yc)/w)**2)*1.0+1.2*fbm(x,y,7,2,o,9)*np.exp(-((y-yc)/w)**2))
    return z
def pick(cols,idx): return np.stack(cols)[idx%len(cols)]
def kilim(u,v):
    P=PAL; pu,pv=3.3,3.3
    iu=np.floor(u/pu+.5); iv=np.floor(v/pv+.5); a=np.abs(u-iu*pu)/(pu/2); b=np.abs(v-iv*pv)/(pv/2)
    d=np.floor((a+b)*7)/7
    c=np.where((d<.28)[...,None],P['saffron'],np.where((d<.44)[...,None],P['indigo'],np.where((d<.72)[...,None],P['madder'],np.where((d<.86)[...,None],P['ivory'],np.where((d<1.15)[...,None],P['indigo'],np.where((d<1.45)[...,None],P['rust'],P['saffron']))))))
    alt=((iu+iv)%2==1)&(d<.72)
    c=np.where((alt&(d<.28))[...,None],P['ivory'],c); c=np.where((alt&(d>=.44))[...,None],P['teal'],c)
    # حاشیه
    m=np.maximum(np.abs(u),np.abs(v)); 
    zig=np.abs(((u+v)/.9)%1-.5)*2
    bd=np.where((zig<.5)[...,None],P['madder'],P['ivory']); c=np.where((m>PATCH-1.25)[...,None],bd,c)
    c=np.where((np.abs(m-(PATCH-1.3))<.14)[...,None],P['black'],c); c=np.where((m>PATCH-.22)[...,None],P['black'],c)
    return c
def land(x,y,season):
    """نوارهای گبه با ابرش؛ season=0 بهار، 1 پاییز"""
    f=fbm(x,y,30,3,4,11)*3.2+y/11+.25*fbm(x,y,6,2,7,7); band=np.floor(f).astype(int); fr=f-band
    P=PAL
    G=[P['pasture'],P['moss'],P['sage'],P['pasture']*.85+P['saffron']*.15,P['moss']*.8+P['teal']*.2]
    A=[P['ochre'],P['saffron'],P['camel'],P['rust'],P['ochre']*.7+P['ivory']*.3]
    base=pick(A if season else G,band*3+(band%2))
    # ابرش: تغییر تُن افقی مثل رنگرزی دستی
    ab=1+.22*fbm(x*.12,y,1.6,2,2,5); c=base*ab[...,None]
    # خط مرزی نوارها
    e1=(fr<.045); e2=(fr>.045)&(fr<.09)
    c=np.where(e1[...,None],P['ivory'] if not season else P['madder'],c); c=np.where(e2[...,None],P['madder'] if not season else P['indigo'],c)
    # ردیف نقش‌ها: لوزی، درختچه
    s=2.1; iu=np.floor(x/s+.5); a=np.abs(x-iu*s)/(s/2); q=np.abs(fr-.5)/.17
    di=np.floor((a*1.6+q)*5)/5; row=(band%3==1)
    c=np.where((row&(di<1))[...,None],P['saffron'] if not season else P['madder'],c); c=np.where((row&(di<.5))[...,None],P['madder'] if not season else P['ivory'],c)
    row2=(band%3==2); s=1.5; iu=np.floor(x/s+.5); a=np.abs(x-iu*s); tq=(fr-.3)/.4
    tree=row2&(tq>0)&(tq<1)&(a<.36*(1-tq)*(.45+.55*((tq*4)%1)))&((iu%2)==0)
    c=np.where(tree[...,None],P['indigo']*1.2 if not season else P['moss'],c)
    return c
def colors(x,y,season):
    c=land(x,y,season)
    for cx in (0.,NX): m=np.maximum(np.abs(x-cx),np.abs(y)); c=np.where((m<PATCH)[...,None],kilim(x-cx,y),c)
    return c
def knots(rects):
    """شبکهٔ گره‌ها با چگالی کاهشی. rects: (x0,x1,y0,y1,size)؛ هر مستطیل بیرونِ قبلی‌ها را پر می‌کند"""
    P=[];S=[];rng=np.random.default_rng(5); done=[]
    for x0,x1,y0,y1,s in rects:
        X,Y=np.meshgrid(np.arange(x0,x1,s),np.arange(y0,y1,s*.92)); X[1::2]+=s*.5; x=X.ravel();y=Y.ravel()
        k=np.ones(len(x),bool)
        for a in done: k&=~((x>=a[0])&(x<a[1])&(y>=a[2])&(y<a[3]))
        done.append((x0,x1,y0,y1)); x=x[k]+rng.normal(0,s*.07,k.sum());y=y[k]+rng.normal(0,s*.07,k.sum()); P.append(np.stack([x,y],1));S.append(np.full(len(x),s*1.02))
    return np.concatenate(P),np.concatenate(S)
def build_land(rects,front=lambda x,y:x*.55+y,cam=None):
    tufts=tuft_variants(); pm=pile_mat(); gm=ground_mat()
    p,s=knots(rects); x,y=p[:,0],p[:,1]
    if cam is not None: k=cam(x,y); p,s,x,y=p[k],s[k],x[k],y[k]
    P=np.stack([x,y,height(x,y)-.02],1)
    pile=make_pile('land_pile',P,s,colors(x,y,0),colors(x,y,1),front(x,y),pm,tufts,H=s*.85+.03)
    def grid(nm,xs,ys,hf,dz):
        X,Y=np.meshgrid(xs,ys); Z=hf(X,Y)+dz; f=lambda k:colors(X.ravel(),Y.ravel(),k)*.8
        return mesh_grid(nm,X,Y,Z,dict(colA=f(0),colB=f(1),front=front(X,Y).ravel()),gm)
    grid('ground',np.linspace(-80,90,850),np.linspace(-30,75,520),height,-.05)
    grid('mountains',np.linspace(-260,260,620),np.linspace(75,330,300),ridge,-.05)
    return pile
