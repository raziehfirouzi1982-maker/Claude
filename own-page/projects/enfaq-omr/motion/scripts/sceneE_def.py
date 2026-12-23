from film import *
from glyphs import text_poly
from shapely import affinity
from shapely.geometry import MultiPolygon
DEPTH=.5
L1=affinity.translate(text_poly('انفاقِ',width=6.6),0,2.0); L2=affinity.translate(text_poly('عمر',width=5.0),0,-1.75)
ALL=MultiPolygon(list(L1.geoms)+list(L2.geoms))
DOT=min([g for g in L1.geoms if g.area<.6],key=lambda g:abs(g.centroid.x-.2)+0*g.area)   # the dot of «ف»: the very last void
DC=(DOT.centroid.x,DOT.centroid.y)
TD=56.92
FOV=math.radians(46)
CAM=[(53.3,(.0,-8.6,21.8, .0,-1.0,.0)),(55.2,(.0,-7.9,18.0, .0,-.95,.0)),(57.4,(.0,-7.8,17.4, .0,-.95,.0)),(59.6,(.0,-7.75,17.1, .0,-.95,.0))]
def camera(t):
    v=spline(t,CAM); p=v[:3]+shake(t,TD,.06); return (p,look(p,v[3:]),FOV)
def state(t,X,Y):
    dot=np.hypot(X-DC[0],Y-DC[1])<.62
    order=np.where(Y>0.05,53.55+(3.6-X)*.11,54.2+(2.6-X)*.12)
    k=smooth(clamp((t-order)/.45)); k=np.where(dot,float(smooth(lin(t,TD-.02,TD+.10))),k)
    h=-DEPTH-.12+k*(DEPTH+.04)+(np.sin(X*5+Y*3)*np.sin(Y*7-X*2)*.018)*k
    r=np.hypot(X-DC[0],Y-DC[1]); w=np.exp(-((r-7.5*(t-TD))/.7)**2)*(t>TD)*math.exp(-max(0,t-TD)*1.5)
    c=np.where((Y>0.05)[:,None],np.array((.07,.95,.16))[None],np.array(AMBER)[None]*1.2)
    hot=np.where(dot,1+4*math.exp(-max(0,t-TD)*2.5),1.)
    return h,c*(k*(1+1.6*w)*hot)[:,None]
