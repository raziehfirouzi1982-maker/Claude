from film import *
PIV=4.9; ARM=1.62; CH=2.35; HS=.95
FOV=math.radians(44)
CAM=[(45.4,(-3.2,-14.6,3.0, .0,0,4.6)),(47.1,(-1.4,-14.8,3.2, .0,0,4.55)),(48.6,(.5,-14.6,3.3, .0,0,4.5)),(50.4,(1.6,-13.9,3.0, .12,0,4.45)),(52.2,(-1.3,-13.9,3.0, -.12,0,4.45)),(54.2,(.0,-14.4,3.2,.0,0,4.45))]
def camera(t):
    v=spline(t,CAM); d=np.array([math.sin(t*.9)*.04,0,math.cos(t*.7)*.03]); p=v[:3]+d+shake(t,47.92,.14); return (p,look(p,v[3:]),FOV)
def beam(t):
    """positive = right side (انفاق) goes down. damped springs → follow-through"""
    k=[(45.0,.0),(47.92,.0),(49.40,.20),(51.08,-.20),(52.7,.0)]
    a=0.05*math.sin(t*2.2)*math.exp(-max(0,t-45.5)*.6)
    for (t0,v0),(t1,v1) in zip(k,k[1:]):
        if t>t1: a+=(v1-v0)*float(spring(t-t1,.62,2.0))
    if t>47.92: a+=.085*math.exp(-2.3*(t-47.92))*math.sin(9*(t-47.92))
    if t>52.7: a+=.02*math.sin((t-52.7)*1.7)*math.exp(-.4*(t-52.7))
    return a
def hang(t,sx):
    a=beam(t); x=sx*ARM; return (x*math.cos(a)+.05*math.sin(a),0,PIV-x*math.sin(a)+.05*math.cos(a)-.02)
def swing(t,sx):
    da=(beam(t+.03)-beam(t-.09))/.12; return (.02*math.sin(t*1.9+sx),-.16*da*1.0+.012*math.sin(t*1.5))
def lit(t,sx):
    if sx>0: return float(smooth(lin(t,49.32,49.5))*(1-.72*smooth(lin(t,50.55,50.95)))+0*t)+.0
    return float(smooth(lin(t,51.0,51.18)))*(1-.35*float(smooth(lin(t,52.6,53.4))))
TOP=PIV+.36
def hat(t):
    T=47.92; z0=TOP-.40*0+.0
    if t<47.0: return (20,1,0,0,0)
    if t<T: u=(t-47.0)/(T-47.0); return (z0+7.0*(1-u**2.2),1+.10*u,.5*(1-u),.35*math.sin(u*5)*(1-u),2.4*(1-u))
    d=t-T; q=1-.34*math.exp(-9*d)*math.cos(24*d); hop=.32*abs(math.sin(7.5*d))*math.exp(-6*d)
    return (z0+hop,q,.10*math.exp(-4*d)*math.sin(15*d),-.16+.16*math.exp(-3*d)*math.cos(13*d)-beam(t)*.35,.25)
def orb(t):
    """the last handful of life, hovering between the pans, drawn to the side that is spoken of"""
    x=float(keys(t,[(48.4,[0.]),(49.5,[.75]),(50.5,[.65]),(51.3,[-.75]),(52.3,[-.6]),(53.2,[0.])])[0]); z=float(keys(t,[(45.5,[3.55]),(47.6,[PIV-1.35])])[0])+.10*math.sin(t*2.6)*float(lin(t,45.6,47))
    return (x,-1.35,z,.55+.45*float(smooth(lin(t,48.3,48.8))))
