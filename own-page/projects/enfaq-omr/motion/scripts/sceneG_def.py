# «سنگر»: the edge of town gives way to a line of trenches. shares the city, camera and fills of sceneC up to P2
from sceneC_def import *
import sceneC_def as C0
from shapely.geometry import LineString
TH=math.radians(24); U=np.array((math.cos(TH),math.sin(TH))); V=np.array((-U[1],U[0]))     # U along the line, V towards the front
STEP=4.7; NP_=7; K0=3                                                                        # trench 3 is the hero
def loc(k): return U*(k-K0)*STEP+V*(.55 if (k-K0)%2 else 0.)
def w2(p): return np.asarray(p)@np.stack([U,V])                                             # line coords -> world offset
def crescent(r=.66,bend=.62,half=1.55,n=26):
    x=np.linspace(-half,half,n); y=.30-bend*(x/half)**2; return LineString(np.c_[x,y]).buffer(r,join_style=1)
PIT0=crescent(); ROT=lambda g:affinity.rotate(g,math.degrees(TH),origin=(0,0))
PIT=ROT(PIT0)                                                                                # hero pit, offsets from P3
def comm(a,b):      # the shallow zigzag that ties the line together
    pa,pb=loc(a),loc(b); d=pb-pa; m=[pa+d*.33+V*-.75,pa+d*.5+V*.10-V*.0,pa+d*.67-V*.75]
    return LineString([pa+U*1.4-V*.15,*m,pb-U*1.4-V*.15]).buffer(.24,join_style=2)
LINE=unary_union([affinity.translate(PIT,*loc(k)) for k in range(NP_)]+[comm(k,k+1) for k in range(NP_-1)]).buffer(.02).buffer(-.02)
PITS=MultiPolygon([PIT]) 
DG=.62
XE=-24.0                                                                                     # town ends here
CELLS=[c for c in C0.CELLS if c[0]>XE]
def bags(k,rg):
    """three courses of sandbags hugging the front lip and the shoulders"""
    out=[]; ring=np.array(PIT0.buffer(.27).exterior.coords); s=np.r_[0,np.cumsum(np.hypot(*np.diff(ring,axis=0).T))]; L=s[-1]
    for h in range(3):
        n=int(L/.60); 
        for i in range(n):
            q=((i+.5*(h%2))/n*L+rg.uniform(-.03,.03))%L; x=np.interp(q,s,ring[:,0]); y=np.interp(q,s,ring[:,1]); x2=np.interp((q+.05)%L,s,ring[:,0]); y2=np.interp((q+.05)%L,s,ring[:,1])
            lim=-.05+.30*h+.10*rg.random()                                                   # lower at the back so the pit stays open to us
            if y<lim-.35: continue
            a=math.atan2(y2-y,x2-x)+rg.normal()*.07; p=w2((x*(1-.035*h),y-.05*h))+loc(k); out.append((p[0],p[1],.02+.205*h,a+TH,rg.normal()*.05,1+rg.normal()*.06))
    return out
r_=np.random.default_rng(77); BAGS=[b for k in range(NP_) for b in bags(k,r_)]
def crowd():
    r=np.random.default_rng(31); o=[]; A=PIT0.buffer(-.14); x0,y0,x1,y1=A.bounds; d=.47
    while len(o)<14 and d>.2:
        for _ in range(600):
            p=r.uniform((x0,y0),(x1,y1))
            if len(o)<14 and A.contains(Point(p)) and all(np.hypot(*(p-q))>d for q in o+[np.array((0,.30))]): o.append(p)
        d-=.02
    return o
_in=crowd(); _out=[np.array((x,-1.05-.18*abs(math.sin(x*3)))) for x in np.linspace(-1.75,1.75,7)]+[np.array((-2.3,-.35))]        # no room left: they queue behind it
_all=_in+_out; TP=[35.4+1.6*i/21 for i in range(22)]
CROWD=[(np.array(P3)+w2(p),TP[i],(-DG+.50 if i<14 else 0.)) for i,p in enumerate(_all[:22])]
HERO=np.array(P3)+w2((0,.30)); TG=34.05
F3=(32.75,33.95)
_c=dict((k[0],k[1]) for k in C0.CAM); p=P3
CAM=C0.CAM[:7]+[
 (34.75,(p[0]-.5,p[1]-9.4,8.9, p[0],p[1]+1.45,.4)),
 (36.60,(p[0]-1.1,p[1]-15.2,18.4, p[0]-1.0,p[1]+3.2,.0)),
 (38.70,(p[0]-3.6,p[1]-15.6,18.2, p[0]-2.75,p[1]+2.6,.0)),
 (40.40,(p[0]-3.8,p[1]-15.8,18.6, p[0]-2.9,p[1]+2.6,.0)),
]
def camera(t):
    v=spline(t,CAM); d=np.array([math.sin(t*.9)*.05,math.cos(t*.7)*.05,math.sin(t*1.1)*.04])
    q=v[:3]+d+shake(t,24.92,.12)+shake(t,30.02,.16)+shake(t,34.08,.12)+shake(t,38.95,.22); return (q,look(q,v[3:]),FOV)
