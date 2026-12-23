# ground: engraved «انفاق» (a void) + embossed «خرج» (already full) + coins
from bl import *
import sceneA_def as A
def build(spp=24,res=1.):
    s=reset(spp,res)
    world((.05,.065,.10),.35)
    g=mat('ground',(.035,.036,.040),.42,bump=.35,bscale=45,rvar=.16,spec=.5)
    wall=mat('wall',(.05,.05,.055),.6)
    slab=poly_obj('slab',A.ENF,g,extrude=A.DEPTH,bevel=.035,z=0,holes_in=(-60,-30,40,60))
    base=mesh('base',[(-6,-6,-A.DEPTH-.05),(6,-6,-A.DEPTH-.05),(6,6,-A.DEPTH-.05),(-6,6,-A.DEPTH-.05)],[(0,1,2,3)],wall)
    raised=poly_obj('kharj',A.KHARJ,mat('raised',(.05,.05,.056),.38,bump=.25,bscale=45,rvar=.1),extrude=.42,bevel=.05,z=.46); raised.location.x=A.KX; raised.location.y=A.KY
    # sand
    sm=mat('sand',(.16,.14,.08),.8,emit=AMBER,es=0)
    nt=sm.node_tree; p=nt.nodes['Principled BSDF']
    at=nt.nodes.new('ShaderNodeAttribute'); at.attribute_name='em'
    tc=nt.nodes.new('ShaderNodeTexCoord'); vo=nt.nodes.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value=26; nt.links.new(tc.outputs['Object'],vo.inputs['Vector'])
    mx=nt.nodes.new('ShaderNodeMixRGB'); mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=.75
    nt.links.new(at.outputs['Color'],mx.inputs[1]); 
    sep=nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(vo.outputs['Color'],sep.inputs[0])
    pw=nt.nodes.new('ShaderNodeMath'); pw.operation='POWER'; pw.inputs[1].default_value=2.2; nt.links.new(sep.outputs[0],pw.inputs[0])
    ml=nt.nodes.new('ShaderNodeMath'); ml.operation='MULTIPLY'; ml.inputs[1].default_value=2.6; nt.links.new(pw.outputs[0],ml.inputs[0])
    nt.links.new(ml.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value=1
    b=nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.6; b.inputs['Distance'].default_value=.03; nt.links.new(vo.outputs['Distance'],b.inputs['Height']); nt.links.new(b.outputs[0],p.inputs['Normal'])
    x0,y0,x1,y1=A.ENF.bounds
    sand,X,Y=grid('sand',x0-.1,x1+.1,y0-.1,y1+.1,260,130,sm)
    sand.data.color_attributes.new('em','FLOAT_COLOR','POINT')
    gold=mat('gold',(1.0,.62,.22),.24,1.,bump=.06,bscale=30,rvar=.08)
    coins=[coin(f'c{i}',gold) for i in range(A.NC)]
    key=light('AREA',(9,10,12),1500,(1.0,.86,.70),5,(0,0,0))
    rim=light('AREA',(-20,14,8),760,(.45,.62,1.0),7,(-9,0,0))
    front=light('AREA',(1,-16,9),1250,(1,.9,.78),6,(0,0,0)); front2=light('AREA',(-15,-17,9),520,(1,.88,.76),6,(-15.5,0,0))
    fill=light('POINT',(0,0,3),0,AMBER,.5)
    return dict(s=s,sand=sand,X=X,Y=Y,coins=coins,fill=fill,key=key,rim=rim)
def pose(S,t):
    cam=A.camera(t); setcam(cam,*A.dof(t))
    h,col=A.sand_state(t,S['X'],S['Y'])
    n=len(h); co=np.empty(n*3); co[0::3]=S['X']; co[1::3]=S['Y']; co[2::3]=h
    me=S['sand'].data; me.vertices.foreach_set('co',co); c4=np.ones((n,4)); c4[:,:3]=col; me.color_attributes['em'].data.foreach_set('color',c4.ravel()); me.update()
    for i,o in enumerate(S['coins']):
        c=A.coin_state(t,i)
        if c is None: o.hide_render=True; 
        else: o.hide_render=False; o.matrix_world=Matrix.Translation(Vector(c[0]))@Matrix([list(r) for r in c[1]]).to_4x4()@Matrix.Scale(c[2],4)
        for ch in o.children: ch.hide_render=o.hide_render
    st=A.stream_light(t); S['fill'].location=st[0]; S['fill'].data.energy=st[1]; S['fill'].data.color=st[2]
    S['key'].data.energy=1500*A.key(t); S['rim'].data.energy=760*A.key(t)
if __name__=='__main__':
    out,res,spp=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]); import time
    S=build(spp,res)
    for a in sys.argv[4:]:
        t=float(a); q=time.time(); pose(S,t); render(f'{out}/A_{round(t*FPS):05d}.exr'); print('T',a,round(time.time()-q,1),flush=True)
