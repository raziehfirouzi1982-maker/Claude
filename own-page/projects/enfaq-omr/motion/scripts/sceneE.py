# end title: engraved «انفاقِ عمر», full of life; one dot is still empty until the last grain falls
from bl import *
from sceneC import sandmat
import sceneE_def as E
def build(spp=16,res=1.):
    s=reset(spp,res); world((.05,.06,.09),.4)
    g=mat('ground',(.035,.036,.040),.40,bump=.33,bscale=45,rvar=.15); poly_obj('slab',E.ALL,g,extrude=E.DEPTH,bevel=.03,z=0,holes_in=(-40,-30,40,60))
    z=-E.DEPTH-.05; mesh('base',[(-8,-8,z),(8,-8,z),(8,8,z),(-8,8,z)],[(0,1,2,3)],mat('wall',(.05,.05,.055),.6))
    x0,y0,x1,y1=E.ALL.bounds; o,X,Y=grid('sand',x0-.1,x1+.1,y0-.1,y1+.1,240,260,sandmat()); o.data.color_attributes.new('em','FLOAT_COLOR','POINT')
    light('AREA',(8,9,11),1100,(1,.86,.70),5,(0,0,0)); light('AREA',(-9,10,7),900,(.45,.62,1),6,(0,0,0)); p=light('POINT',(E.DC[0],E.DC[1]-.3,1.6),0,AMBER,.2)
    return dict(o=o,X=X,Y=Y,p=p)
def pose(S,t):
    setcam(E.camera(t)); h,col=E.state(t,S['X'],S['Y']); n=len(h); co=np.empty(n*3); co[0::3]=S['X']; co[1::3]=S['Y']; co[2::3]=h
    me=S['o'].data; me.vertices.foreach_set('co',co); c4=np.ones((n,4)); c4[:,:3]=col; me.color_attributes['em'].data.foreach_set('color',c4.ravel()); me.update()
    z=1.2+6*max(0,1-((t-(E.TD-1.0))/1.0)**2) if t<E.TD else .8
    S['p'].location=(E.DC[0],E.DC[1]-.2,max(z-.8,.35)); S['p'].data.energy=(22*float(smooth(lin(t,E.TD-.9,E.TD-.1))) if t<E.TD else 90*math.exp(-3*(t-E.TD)))
if __name__=='__main__':
    out,res,spp=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]); import time
    S=build(spp,res)
    for a in sys.argv[4:]:
        t=float(a); q=time.time(); pose(S,t); render(f'{out}/E_{round(t*FPS):05d}.exr'); print('T',a,round(time.time()-q,1),flush=True)
