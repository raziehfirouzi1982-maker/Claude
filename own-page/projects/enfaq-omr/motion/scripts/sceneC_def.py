from film import *
from glyphs import text_poly
from shapely.geometry import Polygon, MultiPolygon, Point, box as sbox
from shapely import affinity
from shapely.ops import unary_union
G=3.6; N=11           # city pitch / half-extent
P1=(0.,0.); P2=(-4*G,1*G); P3=(-9*G,-1*G)
DEPTH=.42
def arc(cx,cy,r,a0,a1,n=24): return [(cx+r*math.cos(math.radians(a0+(a1-a0)*i/n)),cy+r*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
def shield(s=1.):
    L=[]                                        # classic guard shield with a small peak
    top=[(0,1.18),(.35,1.02),(.95,.92)]; right=[(.98,.3),(.86,-.25),(.55,-.75),(0,-1.18)]
    pts=top+right+[(-x,y) for x,y in reversed(right[:-1])]+[(-x,y) for x,y in reversed(top[1:])]
    p=Polygon(pts).buffer(.12,join_style=1).buffer(-.12,join_style=1).buffer(-.05).buffer(.05)
    star=[]
    return affinity.scale(p,s,s,origin=(0,0))
SHIELD=MultiPolygon([shield(1.5)])
def tent(s=1.):      # خیمه: two swept slopes, a door, and a pennant on top
    L=[(0,1.0),(.10,.80),(.30,.45),(.62,.10),(1.10,-.18),(1.10,-.85),(.26,-.85),(.26,-.42),(0,-.12)]
    p=Polygon(L+[(-x,y) for x,y in reversed(L[1:-1])]).buffer(.03).buffer(-.03)
    pole=sbox(-.035,.9,.035,1.55); flag=Polygon([(.03,1.55),(.55,1.38),(.03,1.18)])
    return affinity.translate(affinity.scale(unary_union([p,pole,flag]),s,s,origin=(0,0)),0,-.25*s)
_t=tent(1.55); TENT=_t if _t.geom_type=='MultiPolygon' else MultiPolygon([_t])
rng=np.random.default_rng(12)
CELLS=[]   # x,y,h,var,seed
for i in range(-N-3,N-3):
    for j in range(-7,10):
        x,y=i*G,j*G
        if any(abs(x-p[0])<.1 and abs(y-p[1])<.1 for p in (P1,P2,P3)): continue
        if any(abs(x-p[0])<.1 and abs(y-p[1]+G)<.1 for p in (P1,P2,P3)): continue   # open street in front of each plaza
        near=min(max(abs(x-p[0]),abs(y-p[1])) for p in (P1,P2,P3))/G
        front=any(abs(x-p[0])<G*1.2 and -G*1.5<y-p[1]<0 for p in (P1,P2,P3))
        h=float(rng.choice([1.1,1.6,2.1,2.7,3.2]))*(.55 if near<1.5 else 1)*(.55 if front else 1)
        CELLS.append((x,y,h,int(rng.integers(0,5)),float(rng.random())))
# plots that turn into tents when «شهر پُرِ هیئته»
TENTS=[(k,c) for k,c in enumerate(CELLS) if ((round(c[0]/G)*3+round(c[1]/G)*5)%4!=1) and abs(c[0]-P3[0])<5.3*G and -4.2*G<c[1]-P3[1]<7.2*G and max(abs(c[0]-P3[0]),abs(c[1]-P3[1]))>.5*G]
def tent_t(c): return 35.35+.052*math.hypot(c[0]-P3[0],c[1]-P3[1])+.12*c[4]
FOV=math.radians(44)
CAM=[
 (20.60,(0.2,-1.2,30., .0,.4,0.)),
 (21.80,(3.2,-9.8,12.2, .0,1.2,.0)),
 (24.90,(.6,-10.2,10.2, .0,1.2,.0)),
 (27.05,(-1.2,-10.2,11.0, -.2,1.2,.0)),
 (28.05,(P2[0]+1.6,P2[1]-9.9,10.4, P2[0],P2[1]+1.3,.0)),
 (31.05,(P2[0]-.8,P2[1]-9.3,9.6, P2[0],P2[1]+1.3,.0)),
 (32.05,(P3[0]+1.4,P3[1]-10.2,11.2, P3[0],P3[1]+1.4,.2)),
 (34.75,(P3[0]-.6,P3[1]-9.6,9.2, P3[0],P3[1]+1.5,.5)),
 (36.60,(P3[0]-.4,P3[1]-17.5,22.5, P3[0],P3[1]+4.2,.0)),
 (40.40,(P3[0]+.6,P3[1]-18.0,24.0, P3[0],P3[1]+4.0,.0)),
]
def camera(t):
    v=spline(t,CAM); d=np.array([math.sin(t*.9)*.05,math.cos(t*.7)*.05,math.sin(t*1.1)*.04])
    p=v[:3]+d+shake(t,24.92,.12)+shake(t,30.02,.16)+shake(t,34.15,.12)+shake(t,38.98,.22); return (p,look(p,v[3:]),FOV)
# fills
def bump(t,a,b,c,d): return float(smooth(lin(t,a,b))*(1-smooth(lin(t,c,d))))
F1=(23.3,24.85); F3=(32.6,33.95)
def fill(t,F): return float(smooth(lin(t,*F)))
def windows(t,x,y,s):
    """0..1 warm window light of one building: dark, unsafe → wave of light → always lit around P2/P3"""
    d1=math.hypot(x-P1[0],y-P1[1]); w=float(smooth(lin(t,24.9+d1*.045,25.35+d1*.045)))
    fl=.10*(s>.78)*(1 if math.sin(t*23+s*40)>-.2 else .2)
    safe=float(smooth(lin(t,26.6,27.6)))
    return max(fl*(1-w),w,safe)
