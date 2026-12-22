"""جهانِ بافته: زمین گبه‌ای با پرز واقعی، آسمان، مه و متریال‌های پشمی."""
import bpy, numpy as np, math
from mathutils import Vector

def hexc(h):
    h=h.lstrip('#'); c=np.array([int(h[i:i+2],16)/255 for i in (0,2,4)])
    return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)

PAL={k:hexc(v) for k,v in dict(
    madder='#A8321F',rust='#C4552A',saffron='#E39A2B',ochre='#C98F3E',camel='#C7A06A',ivory='#EADFC6',
    pasture='#7C8B3A',moss='#55692F',sage='#9AA35E',indigo='#1E3556',teal='#2F6470',brown='#5B3622',black='#1B1512',rose='#C97B62').items()}

# ---------- نویز ----------
_rng=np.random.default_rng(7)
_L=_rng.random((256,256))
def vnoise(x,y,s=1.,ox=0,oy=0):
    x=np.asarray(x)/s+ox+1000; y=np.asarray(y)/s+oy+1000
    xi=np.floor(x).astype(int); yi=np.floor(y).astype(int); fx=x-xi; fy=y-yi
    fx=fx*fx*fx*(fx*(fx*6-15)+10); fy=fy*fy*fy*(fy*(fy*6-15)+10)
    g=lambda a,b:_L[a%256,b%256]
    return (g(xi,yi)*(1-fx)+g(xi+1,yi)*fx)*(1-fy)+(g(xi,yi+1)*(1-fx)+g(xi+1,yi+1)*fx)*fy
def fbm(x,y,s,o=4,ox=0,oy=0):
    v=0;a=1;n=0
    for i in range(o): v=v+a*(vnoise(x,y,s/2**i,ox+i*17.3,oy+i*9.1)-.5); n+=a; a*=.5
    return v/n*2
def sstep(a,b,x):
    t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)

# ---------- متریال ----------
def new_mat(name):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); return m,nt
def haze_group():
    """مه جوی ارزان: ترکیب با رنگ افق بر اساس فاصله از دوربین"""
    g=bpy.data.node_groups.get('Haze')
    if g: return g
    g=bpy.data.node_groups.new('Haze','ShaderNodeTree')
    g.interface.new_socket('Shader',in_out='INPUT',socket_type='NodeSocketShader')
    g.interface.new_socket('Shader',in_out='OUTPUT',socket_type='NodeSocketShader')
    N=g.nodes; L=g.links
    i=N.new('NodeGroupInput'); o=N.new('NodeGroupOutput')
    cam=N.new('ShaderNodeCameraData'); lp=N.new('ShaderNodeLightPath')
    st=N.new('ShaderNodeValue'); st.name='start'; st.outputs[0].default_value=22
    ds=N.new('ShaderNodeValue'); ds.name='dist'; ds.outputs[0].default_value=110
    s=N.new('ShaderNodeMath'); s.operation='SUBTRACT'
    m0=N.new('ShaderNodeMath'); m0.operation='MAXIMUM'; m0.inputs[1].default_value=0
    d=N.new('ShaderNodeMath'); d.operation='DIVIDE'
    n=N.new('ShaderNodeMath'); n.operation='MULTIPLY'; n.inputs[1].default_value=-1
    e=N.new('ShaderNodeMath'); e.operation='EXPONENT'
    f=N.new('ShaderNodeMath'); f.operation='SUBTRACT'; f.inputs[0].default_value=1
    c=N.new('ShaderNodeMath'); c.operation='MULTIPLY'
    em=N.new('ShaderNodeEmission'); em.name='haze'
    mx=N.new('ShaderNodeMixShader')
    L.new(cam.outputs['View Distance'],s.inputs[0]); L.new(st.outputs[0],s.inputs[1]); L.new(s.outputs[0],m0.inputs[0])
    L.new(m0.outputs[0],d.inputs[0]); L.new(ds.outputs[0],d.inputs[1]); L.new(d.outputs[0],n.inputs[0]); L.new(n.outputs[0],e.inputs[0])
    L.new(e.outputs[0],f.inputs[1]); L.new(f.outputs[0],c.inputs[0]); L.new(lp.outputs['Is Camera Ray'],c.inputs[1])
    L.new(c.outputs[0],mx.inputs[0]); L.new(i.outputs[0],mx.inputs[1]); L.new(em.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],o.inputs[0])
    return g
def finish(nt,shader_out,haze=True):
    o=nt.nodes.new('ShaderNodeOutputMaterial')
    if haze:
        h=nt.nodes.new('ShaderNodeGroup'); h.node_tree=haze_group()
        nt.links.new(shader_out,h.inputs[0]); nt.links.new(h.outputs[0],o.inputs[0])
    else: nt.links.new(shader_out,o.inputs[0])
def wool(nt,col_socket=None,col=(1,1,1),rough=.95,sheen=.35,bump=None,scale=60,strength=.25):
    b=nt.nodes.new('ShaderNodeBsdfPrincipled'); b.inputs['Roughness'].default_value=rough
    b.inputs['Specular IOR Level'].default_value=.15
    b.inputs['Sheen Weight'].default_value=sheen; b.inputs['Sheen Roughness'].default_value=.5
    if col_socket is not None: nt.links.new(col_socket,b.inputs['Base Color'])
    else: b.inputs['Base Color'].default_value=(*col,1)
    if bump:
        n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=4
        bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=strength; bp.inputs['Distance'].default_value=bump
        tc=nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'],n.inputs['Vector'])
        nt.links.new(n.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal'])
    return b
def weave_front(nt,ca,cb):
    """ترکیب دو طرح رنگی زمین با جبههٔ بافت که روی زمین حرکت می‌کند (فصل عوض می‌شود)"""
    N=nt.nodes;L=nt.links
    v=N.new('ShaderNodeValue'); v.name='season'; v.outputs[0].default_value=-1e3
    fr=N.new('ShaderNodeAttribute'); fr.attribute_name='front'; fr.attribute_type=ca[1]
    m=N.new('ShaderNodeMath'); m.operation='LESS_THAN'
    L.new(fr.outputs['Fac'],m.inputs[0]); L.new(v.outputs[0],m.inputs[1])
    a=N.new('ShaderNodeAttribute'); a.attribute_name=ca[0]; a.attribute_type=ca[1]
    b=N.new('ShaderNodeAttribute'); b.attribute_name=cb[0]; b.attribute_type=cb[1]
    x=N.new('ShaderNodeMix'); x.data_type='RGBA'
    L.new(m.outputs[0],x.inputs['Factor']); L.new(a.outputs['Color'],x.inputs[6]); L.new(b.outputs['Color'],x.inputs[7])
    return x.outputs[2]

# ---------- پرز ----------
def tuft_variants(n=6,blades=11):
    col=bpy.data.collections.new('tufts'); rng=np.random.default_rng(3)
    for k in range(n):
        V=[];F=[]
        for b in range(blades):
            r=.42*math.sqrt(rng.random()); a=rng.random()*6.283; bx,by=r*math.cos(a),r*math.sin(a)
            la=rng.random()*6.283; lean=.12+.3*rng.random(); H=.8+.45*rng.random(); w=.15+.05*rng.random(); ta=rng.random()*6.283
            i0=len(V)
            for j,(z,ww) in enumerate(((0,1),(.55,.95),(1,.55))):
                cx=bx+lean*z*z*math.cos(la); cy=by+lean*z*z*math.sin(la)
                for q in range(3):
                    aa=ta+q*2.0944; V.append((cx+w*ww*.62*math.cos(aa),cy+w*ww*.62*math.sin(aa),z*H))
            for j in range(2):
                for q in range(3):
                    a0=i0+j*3+q;a1=i0+j*3+(q+1)%3;F.append((a0,a1,a1+3,a0+3))
            F.append((i0+6,i0+7,i0+8))
        me=bpy.data.meshes.new(f'tuft{k}'); me.from_pydata(V,[],F); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.update()
        o=bpy.data.objects.new(f'tuft{k}',me); col.objects.link(o)
    return col
def pile_nodes(col,mat):
    ng=bpy.data.node_groups.get('Pile')
    if ng: return ng
    ng=bpy.data.node_groups.new('Pile','GeometryNodeTree')
    ng.interface.new_socket('Geometry',in_out='INPUT',socket_type='NodeSocketGeometry')
    ng.interface.new_socket('Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry')
    N=ng.nodes;L=ng.links
    i=N.new('NodeGroupInput');o=N.new('NodeGroupOutput')
    ci=N.new('GeometryNodeCollectionInfo'); ci.inputs['Collection'].default_value=col; ci.inputs['Separate Children'].default_value=True; ci.inputs['Reset Children'].default_value=True
    ip=N.new('GeometryNodeInstanceOnPoints'); ip.inputs['Pick Instance'].default_value=True
    def attr(n,t):
        a=N.new('GeometryNodeInputNamedAttribute'); a.data_type=t; a.inputs['Name'].default_value=n; return next(s for s in a.outputs if s.enabled and s.name=='Attribute')
    L.new(i.outputs[0],ip.inputs['Points']); L.new(ci.outputs[0],ip.inputs['Instance'])
    L.new(attr('sc','FLOAT_VECTOR'),ip.inputs['Scale'])
    e=N.new('FunctionNodeEulerToRotation'); L.new(attr('rot','FLOAT_VECTOR'),e.inputs[0]); L.new(e.outputs[0],ip.inputs['Rotation'])
    L.new(attr('vi','INT'),ip.inputs['Instance Index'])
    L.new(ip.outputs[0],o.inputs[0])
    return ng
def make_pile(name,P,S,cA,cB,front,mat,tufts,lift=0.,H=None,seed=1):
    """P نقاط، S اندازهٔ گره، cA/cB رنگ دو فصل"""
    n=len(P); rng=np.random.default_rng(seed)
    me=bpy.data.meshes.new(name); me.vertices.add(n); me.vertices.foreach_set('co',P.astype(np.float32).ravel())
    def fa(k,t,d,f='value'):
        a=me.attributes.new(k,t,'POINT'); a.data.foreach_set(f,np.asarray(d).ravel())
    H=S if H is None else H
    sc=np.stack([S,S,H*(.85+.35*rng.random(n))],1).astype(np.float32)
    rot=np.stack([rng.normal(0,.1,n),rng.normal(0,.1,n),rng.random(n)*6.283],1).astype(np.float32)
    fa('sc','FLOAT_VECTOR',sc,'vector'); fa('rot','FLOAT_VECTOR',rot,'vector'); fa('vi','INT',rng.integers(0,6,n).astype(np.int32))
    j=rng.normal(1,.09,(n,1)); 
    for k,c in (('colA',cA),('colB',cB)):
        cc=np.clip(np.concatenate([c*j,np.ones((n,1))],1),0,1).astype(np.float32); fa(k,'FLOAT_COLOR',cc,'color')
    fa('front','FLOAT',(front+rng.normal(0,.5,n)).astype(np.float32))
    ob=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(ob)
    for o in tufts.objects:
        if not o.data.materials: o.data.materials.append(mat)
    md=ob.modifiers.new('pile','NODES'); md.node_group=pile_nodes(tufts,mat)
    return ob
def pile_mat():
    m,nt=new_mat('pile'); c=weave_front(nt,('colA','INSTANCER'),('colB','INSTANCER'))
    # ریشهٔ پرز تیره‌تر
    N=nt.nodes;L=nt.links
    tc=N.new('ShaderNodeTexCoord'); sx=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'],sx.inputs[0])
    r=N.new('ShaderNodeMapRange'); r.inputs[1].default_value=0; r.inputs[2].default_value=.9; r.inputs[3].default_value=.45; r.inputs[4].default_value=1.12
    L.new(sx.outputs[2],r.inputs[0]); mu=N.new('ShaderNodeVectorMath'); mu.operation='SCALE'; L.new(c,mu.inputs[0]); L.new(r.outputs[0],mu.inputs[3])
    b=wool(nt,mu.outputs[0],sheen=.25); finish(nt,b.outputs[0]); return m
def ground_mat():
    m,nt=new_mat('ground'); c=weave_front(nt,('colA','GEOMETRY'),('colB','GEOMETRY'))
    b=wool(nt,c,sheen=.25,bump=.12,scale=9,strength=.5); finish(nt,b.outputs[0]); return m

# ---------- آسمان ----------
def make_sky():
    w=bpy.data.worlds.new('sky'); bpy.context.scene.world=w; w.use_nodes=True; nt=w.node_tree; N=nt.nodes;L=nt.links; N.clear()
    tc=N.new('ShaderNodeTexCoord'); sx=N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'],sx.inputs[0])
    # راه‌راهِ خیلی کم‌رنگِ پشم در آسمان
    ns=N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=3; mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,1,14)
    L.new(tc.outputs['Generated'],mp.inputs[0]); L.new(mp.outputs[0],ns.inputs['Vector'])
    a=N.new('ShaderNodeMath'); a.operation='MULTIPLY_ADD'; a.inputs[1].default_value=.05; a.inputs[2].default_value=-.025; L.new(ns.outputs[0],a.inputs[0])
    b=N.new('ShaderNodeMath'); b.operation='ADD'; L.new(sx.outputs[2],b.inputs[0]); L.new(a.outputs[0],b.inputs[1])
    cr=N.new('ShaderNodeValToRGB'); cr.name='grad'; cr.color_ramp.interpolation='EASE'
    e=cr.color_ramp.elements; e[0].position=0.0; e[1].position=.62; e.new(.09); e.new(.27)
    L.new(b.outputs[0],cr.inputs[0])
    # ستاره‌ها
    vo=N.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value=95; L.new(tc.outputs['Generated'],vo.inputs['Vector'])
    lt=N.new('ShaderNodeMapRange'); lt.inputs[1].default_value=.05; lt.inputs[2].default_value=.11; lt.inputs[3].default_value=1; lt.inputs[4].default_value=0; L.new(vo.outputs['Distance'],lt.inputs[0])
    wn=N.new('ShaderNodeSeparateColor'); L.new(vo.outputs['Color'],wn.inputs[0]); pw=N.new('ShaderNodeMath'); pw.operation='POWER'; pw.inputs[1].default_value=5; L.new(wn.outputs[0],pw.inputs[0])
    sm=N.new('ShaderNodeMath'); sm.operation='MULTIPLY'; L.new(lt.outputs[0],sm.inputs[0]); L.new(pw.outputs[0],sm.inputs[1])
    sv=N.new('ShaderNodeValue'); sv.name='stars'; sv.outputs[0].default_value=0
    s2=N.new('ShaderNodeMath'); s2.operation='MULTIPLY'; L.new(sm.outputs[0],s2.inputs[0]); L.new(sv.outputs[0],s2.inputs[1])
    ad=N.new('ShaderNodeMix'); ad.data_type='RGBA'; ad.blend_type='ADD'; ad.inputs['Factor'].default_value=1; L.new(cr.outputs[0],ad.inputs[6]); L.new(s2.outputs[0],ad.inputs[7])
    bg=N.new('ShaderNodeBackground'); bg.name='bgcam'; L.new(ad.outputs[2],bg.inputs[0])
    bl=N.new('ShaderNodeBackground'); bl.name='bglight'; L.new(cr.outputs[0],bl.inputs[0])
    lp=N.new('ShaderNodeLightPath'); mx=N.new('ShaderNodeMixShader'); L.new(lp.outputs['Is Camera Ray'],mx.inputs[0]); L.new(bl.outputs[0],mx.inputs[1]); L.new(bg.outputs[0],mx.inputs[2])
    o=N.new('ShaderNodeOutputWorld'); L.new(mx.outputs[0],o.inputs[0]); return w

def mesh_grid(name,X,Y,Z,colors,mat):
    ny,nx=X.shape; V=np.stack([X,Y,Z],-1).reshape(-1,3).astype(np.float32)
    i=np.arange(ny*nx).reshape(ny,nx); F=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)
    me=bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co',V.ravel())
    me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.ravel().astype(np.int32)); me.polygons.add(len(F))
    me.polygons.foreach_set('loop_start',np.arange(0,F.size,4,dtype=np.int32)); me.update(calc_edges=True)
    me.polygons.foreach_set('use_smooth',np.ones(len(F),bool))
    for k,c in colors.items():
        if c.ndim==1: a=me.attributes.new(k,'FLOAT','POINT'); a.data.foreach_set('value',c.astype(np.float32))
        else: a=me.attributes.new(k,'FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.concatenate([c,np.ones((len(c),1))],1).astype(np.float32).ravel())
    me.materials.append(mat); o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); return o
