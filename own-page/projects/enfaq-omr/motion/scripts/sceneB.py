# one coin on its edge: «باارزش‌تر از پول چی داری؟» — shatters into life at «عمرت!»
from bl import *
import sceneB_def as B
def build(spp=16,res=1.):
    s=reset(spp,res); world((.045,.055,.085),.35)
    g=mat('ground',(.03,.031,.034),.30,bump=.3,bscale=45,rvar=.14); mesh('ground',[(-60,-40,0),(60,-40,0),(60,80,0),(-60,80,0)],[(0,1,2,3)],g)
    c=coin('hero',mat('gold',(1.0,.62,.22),.22,1.,bump=.05,bscale=30,rvar=.08),1.0,.17)
    light('AREA',(4,-5,6),420,(1,.84,.64),2.2,(0,0,1)); light('AREA',(-5,3,5),520,(.45,.62,1),3,(0,0,1)); f=light('AREA',(-2.5,-7,2.5),160,(1,.9,.8),2.5,(0,0,1))
    glow=light('POINT',(0,-1.4,1.1),0,AMBER,.4)
    return dict(c=c,glow=glow)
def pose(S,t):
    cam=B.camera(t); setcam(cam,1.8,float(np.linalg.norm(cam[0]-np.array([0,-.2,1.]))))
    M,s=B.coin(t); c=S['c']; hid=t>15.39; c.hide_render=hid
    for o in c.children: o.hide_render=hid
    c.matrix_world=Matrix.Translation((0,0,1.0+.0))@Matrix([list(r) for r in M]).to_4x4()@Matrix.Scale(s,4)
    S['glow'].data.energy=(0 if t<15.42 else 60*(1-float(smooth(lin(t,15.6,16.8))))+90*math.exp(-abs(t-15.42)*9))
if __name__=='__main__':
    out,res,spp=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]); import time
    S=build(spp,res)
    for a in sys.argv[4:]:
        t=float(a); q=time.time(); pose(S,t); render(f'{out}/B_{round(t*FPS):05d}.exr'); print('T',a,round(time.time()-q,1),flush=True)
