# the balance: right pan = انفاق (green), left pan = خرج (red); the hat drops on top and becomes the judge
from bl import *
import sceneD_def as D
def build(spp=16,res=1.):
    s=reset(spp,res); world((.05,.06,.09),.4)
    g=mat('ground',(.035,.036,.040),.34,bump=.3,bscale=45,rvar=.14); mesh('ground',[(-60,-40,0),(60,-40,0),(60,80,0),(-60,80,0)],[(0,1,2,3)],g)
    br=mat('brass',(.95,.60,.24),.27,1.,bump=.06,bscale=25,rvar=.09); dk=mat('dark',(.03,.03,.035),.35,.3)
    lathe('foot',[(0,.0),(1.25,0),(1.28,.08),(1.2,.17),(.75,.24),(.42,.40),(.22,.62),(.16,.9),(.13,1.0),(.21,1.08),(.21,1.16),(.12,1.24),(.10,2.6),(.17,2.68),(.17,2.78),(.10,2.86),(.085,D.PIV-.25),(.18,D.PIV-.12),(.24,D.PIV),(.18,D.PIV+.12),(.09,D.PIV+.22),(.30,D.PIV+.30),(.34,D.PIV+.36),(0,D.PIV+.37)],br,64)
    em=bpy.data.objects.new('beam',None); link(em); em.location=(0,0,D.PIV)
    pts=[];n=40                                     # curved beam, thick in the middle
    v=[];f=[]
    for i in range(n+1):
        u=-1+2*i/n; x=D.ARM*u; z=.16*math.sin(u*math.pi)*0+.13*(1-abs(u))**1.5-.05*abs(u)**2+.10*abs(u)**6; r=.055+.075*(1-abs(u))
        for k in range(12): a=2*math.pi*k/12; v.append((x,.75*r*math.cos(a),z+r*math.sin(a)))
    for i in range(n):
        for k in range(12): f.append((i*12+k,i*12+(k+1)%12,(i+1)*12+(k+1)%12,(i+1)*12+k))
    b=mesh('beamm',v,f,br); b.parent=em
    for sx in (-1,1):
        q=lathe('knob',[(0,-.12),(.09,-.08),(.12,0),(.09,.08),(0,.12)],br,24); q.parent=em; q.location=(sx*D.ARM,0,.05)
    pans=[]
    for sx,txt,col in ((1,'انفاق',(.05,.85,.14)),(-1,'خرج',(1.0,.035,.03))):
        p=bpy.data.objects.new('pan',None); link(p)
        pan=lathe('panm',[(0,-D.CH),(.55,-D.CH+.02),(.92,-D.CH+.10),(1.10,-D.CH+.24),(1.14,-D.CH+.25),(1.12,-D.CH+.20),(.94,-D.CH+.05),(.55,-D.CH-.035),(0,-D.CH-.05)],br,72); pan.parent=p
        for k in range(3):
            a=math.radians(90+120*k); e=Vector((1.09*math.cos(a),1.09*math.sin(a),-D.CH+.25)); L=e.length
            c=lathe('chain',[(.013,0),(.013,L)],br,8); c.parent=p; c.rotation_euler=e.to_track_quat('Z','Y').to_euler()
        m=mat('w'+txt,tuple(np.array(col)*.5),.35,emit=col,es=.9); t=poly_obj('t',text_poly(txt,width=1.72 if sx>0 else 1.35),m,extrude=.16,bevel=.018,z=0); t.parent=p; t.rotation_euler=(math.radians(84),0,0); t.location=(0,-.10,-D.CH+.60 if sx>0 else -D.CH+.68)
        l=light('POINT',(0,-.5,-D.CH+.5),0,col,.25); l.parent=p; pans.append((p,m,l,col))
    felt=mat('felt',(.055,.042,.036),.95,bump=.5,bscale=120,spec=.15); band=mat('band',(.42,.20,.05),.45,bump=.2,bscale=80)
    hat=bpy.data.objects.new('hat',None); link(hat); H1=[]
    prof=[(0,.70),(.18,.71),(.34,.76),(.45,.75),(.52,.66),(.56,.45),(.60,.22),(.62,.05),(.70,.015),(.95,.02),(1.10,.055),(1.15,.075),(1.16,.06),(1.11,.03),(.95,-.012),(.66,-.03),(.60,-.03)]
    h=lathe('hatm',prof,felt,96); 
    for vv in h.data.vertices:                         # fedora: pinched crown, brim up at the sides, down in front
        x,y,z=vv.co; r=math.hypot(x,y); a=math.atan2(y,x)
        if z>.3: k=(z-.3)/.46; vv.co.x*=1-.13*k; vv.co.y*=1+.02*k; vv.co.z-=.10*k*math.exp(-(x/.17)**2)
        if r>.64: k=(r-.64)/.54; vv.co.z+=.035*k*k*abs(math.cos(a))**2-.10*k*k*abs(math.sin(a))**2
    h.parent=hat; bd=lathe('band',[(.603,.05),(.612,.05),(.594,.215),(.585,.215)],band,96); bd.parent=hat
    for o in (h,bd): o.scale=(1.0,1.08,1.0)
    key=light('AREA',(6,-6,11),900,(1,.86,.70),3.5,(0,0,3)); rim=light('AREA',(-7,7,8),1200,(.45,.62,1),5,(0,0,3)); front=light('AREA',(0,-13,6),420,(1,.92,.82),6,(0,0,3)); back=light('AREA',(5,9,5),500,(1,.7,.45),4,(0,0,3))
    # soft backdrop glow so the brass has something to mirror
    amb=light('POINT',(0,-1.6,D.PIV-1.4),0,AMBER,.3)
    return dict(em=em,pans=pans,hat=hat,amb=amb,key=key)
def pose(S,t):
    cam=D.camera(t); setcam(cam,3.2,float(np.linalg.norm(cam[0]-np.array([0,0,3.]))))
    a=D.beam(t); S['em'].rotation_euler=(0,a,0)
    for (p,m,l,col),sx in zip(S['pans'],(1,-1)):
        p.location=D.hang(t,sx); sw=D.swing(t,sx); p.rotation_euler=(sw[0],sw[1],0)
        k=D.lit(t,sx); emission(m,col,.12+1.0*k); l.data.energy=4+46*k
    (z,q,rx,ry,rz)=D.hat(t); H=S['hat']; H.hide_render=z>9; H.location=(0,0,z); H.scale=(D.HS*(1+.5*(1-q)),D.HS*(1+.5*(1-q)),D.HS*q); H.rotation_euler=(rx,ry,rz)
    for c in H.children: c.hide_render=H.hide_render
    o=D.orb(t); S['amb'].location=o[:3]; S['amb'].data.energy=26*o[3]
if __name__=='__main__':
    out,res,spp=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]); import time
    S=build(spp,res)
    for a in sys.argv[4:]:
        t=float(a); q=time.time(); pose(S,t); render(f'{out}/D_{round(t*FPS):05d}.exr'); print('T',a,round(time.time()-q,1),flush=True)
