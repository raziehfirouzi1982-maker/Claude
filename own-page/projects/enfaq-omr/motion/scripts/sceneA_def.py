from film import *
from glyphs import text_poly
from shapely import affinity
DEPTH=.55
ENF=text_poly('انفاق',width=7.6)
KHARJ=text_poly('خرج',width=5.6); KX,KY=-15.5,0.
NC=9; R0=.62
# ---- camera -------------------------------------------------
FOV=math.radians(46)
CAM=[ # t, pos, target
 (0.00,(2.7,-6.8,1.35, 2.0,0.2,1.05)),
 (1.90,(1.2,-7.6,3.6, .6,0.3,.0)),
 (3.30,(.6,-10.6,9.8, .0,1.2,.0)),
 (5.00,(.0,-10.6,14.6, .0,1.9,.0)),
 (8.05,(-.1,-10.3,14.3, -.05,1.8,.0)),
 (8.82,(-14.4,-11.6,10.6, -15.3,1.5,.0)),
 (12.2,(-15.6,-10.8,9.8, -15.5,1.6,.0)),
]
def camera(t):
    v=spline(t,CAM); v=v+0
    d=np.array([math.sin(t*.9)*.05,math.cos(t*.7)*.05,math.sin(t*1.1)*.04])
    p=v[:3]+d+shake(t,.42,.10)+shake(t,2.66,.16)+shake(t,5.98,.10); return (p,look(p,v[3:]),FOV)
def dof(t):
    v=spline(t,CAM); d=float(np.linalg.norm(v[:3]-v[3:]))
    f=float(keys(t,[(0,[1.1]),(3.0,[4.]),(5,[8.])])[0]); return (f,d)
def key(t): return float(keys(t,[(0,[1.]),(3.3,[1.]),(4.6,[.55]),(8.2,[.55]),(8.9,[1.]),(11.4,[1.]),(12.1,[.15])])[0])
# ---- sand: fills «انفاق» right → left -------------------------
T0,T1=4.55,6.05
def front(t): # x of the filling front
    return 4.3-9.4*float(smooth(lin(t,T0,T1)))
def sand_state(t,X,Y):
    k=clamp((X-front(t))/1.5); k=smooth(k)*(t>T0)
    n=np.sin(X*5.1+Y*3.3)*np.sin(Y*6.7-X*2.1)*.02+np.sin(X*13+Y*9)*.008
    h=-DEPTH-.12+k*(DEPTH+.04)+n*k
    g=float(smooth(lin(t,5.75,6.35)))                       # turns green when full («پُر کنه»)
    wave=clamp(1.2-np.abs(X-(5-14*float(lin(t,5.8,6.6))))/1.6)*(5.8<t<6.7)
    c=np.array(AMBER)[None]*(1-g)*1.25+np.array((.07,.95,.16))[None]*g*1.0
    pulse=1+.12*math.sin(t*3.2)*g
    fade=1-float(smooth(lin(t,8.6,9.4)))*.0
    return h, c*(k*pulse*fade+wave*1.4)[:,None]
def stream_light(t):
    x=front(t)+.6; e=70*float(smooth(lin(t,T0-.5,T0))*(1-smooth(lin(t,T1-.2,T1+.4))))
    if t>8.6: # red glow on «خرج»
        f=float(smooth(lin(t,9.3,9.8))*(1-smooth(lin(t,11.2,12.0)))); return ((KX,KY-1,3.2),260*f,(1,.10,.06))
    if t<3.4:
        f=float(outCubic(lin(t,2.62,2.74))*(1-smooth(lin(t,2.8,3.4)))); return ((.8,-1.9,1.),150*f,(1,.10,.06))
    return ((x,.2,2.2),e,AMBER)
# ---- coins ---------------------------------------------------
def rot(axis,a):
    x,y,z=np.array(axis,float)/np.linalg.norm(axis); c,s=math.cos(a),math.sin(a); C=1-c
    return np.array([[c+x*x*C,x*y*C-z*s,x*z*C+y*s],[y*x*C+z*s,c+y*y*C,y*z*C-x*s],[z*x*C-y*s,z*y*C+x*s,c+z*z*C]])
rng=np.random.default_rng(4)
DROP=[(9.02+.155*i+(.04*rng.random()), KX+[1.9,-1.6,.3,-2.5,2.6,-.6,1.1,-1.3][i], KY+[.6,-.4,1.1,.9,-.7,-1.2,-.2,.4][i], rng.random(6)) for i in range(8)]
def coin_state(t,i):
    if i==0:  # hero: falls, bounces, Euler-disk settle, dies on «نیست!»
        if t>2.70: return None
        T=[(-.35,3.6),(.42,0),(.98,0),(1.32,0)]
        x=2.9-2.0*float(outCubic(lin(t,-.3,1.9))); y=-1.0-.9*float(outCubic(lin(t,-.3,1.9)))
        if t<.42: z=3.4*(1-((t+.42)/.84)**2) ; z=max(z,0)
        elif t<.92: u=(t-.42)/.5; z=1.15*4*u*(1-u)*.8
        elif t<1.2: u=(t-.92)/.28; z=.22*4*u*(1-u)
        else: z=0
        tilt=math.radians(74)*(1-float(smooth(lin(t,.6,2.25))))+math.radians(3)*max(0,1-t/2.4)
        spin=3.0+t*7+ (t**2)*2.2
        M=rot((0,0,1),spin*.9)@rot((1,0,0),tilt)@rot((0,0,1),-spin*.75)
        s=1+.07*float(smooth(lin(t,2.5,2.66)))  # anticipation before bursting
        zc=z+R0*abs(math.sin(tilt))+.09*R0*abs(math.cos(tilt))
        return ((x,y,zc+.01),M,R0*s)
    td,x,y,r=DROP[i-1]
    if t<td-.45 or t>td+.42: return None
    top=.47
    side=1 if x>KX else -1; e=max(0.,(td-t)/.45)          # thrown in from the sides, below the caption
    if t<td: z=top+7.6*e*(1-e)
    else: u=(t-td)/.42; z=top+1.0*4*u*(1-u)*.9
    a=r[0]*6+(t-td)*(7+5*r[1]); ax=(r[2]-.5,r[3]-.5,.2)
    s=1-float(inCubic(lin(t,td+.18,td+.42)))
    x2=x+(r[4]-.5)*1.6*max(0,t-td)/.42; y2=y+(r[5]-.8)*1.6*max(0,t-td)/.42
    x2+=side*6.2*e; y2-=1.2*e
    return ((x2,y2,z+.3),rot(ax,a)@rot((1,0,0),.6),.62*max(s,.001))
