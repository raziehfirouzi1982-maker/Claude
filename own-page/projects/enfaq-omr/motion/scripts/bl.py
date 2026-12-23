import bpy, math, sys, os, random, numpy as np
from mathutils import Matrix, Vector
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from film import *
from glyphs import text_poly
def reset(spp=24,res=1.0,bounces=3):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; c.device='CPU'
    c.samples=spp; c.use_adaptive_sampling=True; c.adaptive_threshold=0.03; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'
    c.denoising_input_passes='RGB_ALBEDO_NORMAL'; c.denoising_prefilter='FAST'
    c.max_bounces=bounces; c.diffuse_bounces=2; c.glossy_bounces=2; c.transmission_bounces=bounces; c.volume_bounces=0
    c.sample_clamp_indirect=4; c.sample_clamp_direct=0; c.caustics_reflective=False; c.caustics_refractive=False; c.blur_glossy=1; c.use_light_tree=True; c.seed=7
    s.render.resolution_x=int(W*res); s.render.resolution_y=int(H*res); s.render.resolution_percentage=100
    s.render.use_persistent_data=True; s.render.threads_mode='AUTO'
    s.view_settings.view_transform='Raw' if 'Raw' in [i.name for i in s.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Standard'
    im=s.render.image_settings; 
    try: im.media_type='MULTI_LAYER_IMAGE'
    except Exception: pass
    im.file_format='OPEN_EXR_MULTILAYER'; im.color_depth='16'; im.exr_codec='DWAA' if False else 'ZIP'
    bpy.context.view_layer.use_pass_z=True
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True
    cam=bpy.data.cameras.new('cam'); co=bpy.data.objects.new('cam',cam); s.collection.objects.link(co); s.camera=co
    cam.sensor_fit='VERTICAL'; cam.clip_end=400; cam.clip_start=0.02
    return s
def world(col,st=1.0):
    b=bpy.context.scene.world.node_tree.nodes['Background']; b.inputs[0].default_value=(*col,1); b.inputs[1].default_value=st
def setcam(cam,fstop=None,focus=None):
    pos,R,fov=cam; o=bpy.context.scene.camera
    M=Matrix.Identity(4)
    for i in range(3):
        for j in range(3): M[i][j]=R[i][j]
        M[i][3]=pos[i]
    o.matrix_world=M; o.data.angle_y=fov; o.data.lens_unit='FOV'
    if fstop: o.data.dof.use_dof=True; o.data.dof.aperture_fstop=fstop; o.data.dof.focus_distance=focus
    else: o.data.dof.use_dof=False
def mat(name,base=(.1,.1,.1),rough=.5,metal=0.,emit=None,es=0.,bump=0.,bscale=60.,rvar=0.,spec=.5,coat=0.):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree; p=n.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value=(*base,1); p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal
    p.inputs['Specular IOR Level'].default_value=spec; p.inputs['Coat Weight'].default_value=coat
    if emit: p.inputs['Emission Color'].default_value=(*emit,1); p.inputs['Emission Strength'].default_value=es
    if bump or rvar:
        tc=n.nodes.new('ShaderNodeTexCoord'); no=n.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=bscale; no.inputs['Detail'].default_value=6
        n.links.new(tc.outputs['Object'],no.inputs['Vector'])
        if bump:
            b=n.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value=bump; b.inputs['Distance'].default_value=.02
            n.links.new(no.outputs[0],b.inputs['Height']); n.links.new(b.outputs[0],p.inputs['Normal'])
        if rvar:
            n2=n.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value=bscale*.02; n2.inputs['Detail'].default_value=8
            n.links.new(tc.outputs['Object'],n2.inputs['Vector'])
            r=n.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value=.35; r.inputs[2].default_value=.65; r.inputs[3].default_value=max(.05,rough-rvar); r.inputs[4].default_value=min(1,rough+rvar)
            n.links.new(n2.outputs[0],r.inputs[0]); n.links.new(r.outputs[0],p.inputs['Roughness'])
    return m
def emission(m,col=None,st=None):
    p=m.node_tree.nodes['Principled BSDF']
    if col is not None: p.inputs['Emission Color'].default_value=(*col,1)
    if st is not None: p.inputs['Emission Strength'].default_value=st
def link(o,m=None):
    bpy.context.scene.collection.objects.link(o)
    if m: o.data.materials.append(m)
    return o
def poly_obj(name,mp,m,extrude=.2,bevel=.015,z=0.,holes_in=None,bres=2):
    """filled 2D curve from shapely multipolygon; holes_in=(w,h) makes a slab with the shape cut out. top at z"""
    cu=bpy.data.curves.new(name,'CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=extrude/2; cu.bevel_depth=bevel; cu.bevel_resolution=bres
    rings=[]
    if holes_in:
        x0,y0,x1,y1=holes_in; rings.append([(x0,y0),(x1,y0),(x1,y1),(x0,y1)])
    for g in mp.geoms:
        rings.append(list(g.exterior.coords)[:-1]); rings+= [list(i.coords)[:-1] for i in g.interiors]
    for r in rings:
        s=cu.splines.new('POLY'); s.points.add(len(r)-1); s.use_cyclic_u=True
        for p,q in zip(s.points,r): p.co=(q[0],q[1],0,1)
    o=bpy.data.objects.new(name,cu); o.location.z=z-extrude/2-bevel; return link(o,m)
def mesh(name,v,f,m=None,smooth=True):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(a) for a in v],[],f); me.update()
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    return link(bpy.data.objects.new(name,me),m)
def grid(name,x0,x1,y0,y1,nx,ny,m):
    X,Y=np.meshgrid(np.linspace(x0,x1,nx),np.linspace(y0,y1,ny)); v=np.stack([X.ravel(),Y.ravel(),0*X.ravel()],1)
    f=[(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)]
    return mesh(name,v,f,m),X.ravel(),Y.ravel()
def lathe(name,prof,m,n=64,smooth=True):
    v=[];f=[]
    for r,z in prof:
        for k in range(n): a=2*math.pi*k/n; v.append((r*math.cos(a),r*math.sin(a),z))
    for i in range(len(prof)-1):
        for k in range(n): f.append((i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k))
    o=mesh(name,v,f,m,smooth); return o
def box(name,sx,sy,sz,loc,m,bev=.03):
    x,y=sx/2,sy/2; v=[(-x,-y,0),(x,-y,0),(x,y,0),(-x,y,0),(-x,-y,sz),(x,-y,sz),(x,y,sz),(-x,y,sz)]
    o=mesh(name,v,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],m,False); o.location=loc
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=2
    return o
def light(kind,loc,energy,col=(1,1,1),size=1.,tgt=None,**k):
    l=bpy.data.lights.new('l',kind); l.energy=energy; l.color=col
    if kind=='AREA': l.size=size
    elif kind=='SUN': l.angle=size
    else: l.shadow_soft_size=size
    for a,b in k.items(): setattr(l,a,b)
    o=bpy.data.objects.new('l',l); o.location=loc; link(o)
    if tgt is not None:
        d=Vector(tgt)-Vector(loc); o.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
    return o
def coin(name,m,r=1.,h=.17):
    prof=[(0,-h/2+.03),(r*.80,-h/2+.03),(r*.84,-h/2),(r*.97,-h/2),(r,-h/2+.03),(r,h/2-.03),(r*.97,h/2),(r*.84,h/2),(r*.80,h/2-.03),(0,h/2-.03)]
    o=lathe(name,prof,m,96)
    es=o.modifiers.new('e','EDGE_SPLIT'); es.split_angle=math.radians(35)
    mp=text_poly('پول',width=r*1.05)
    for s in (1,-1):
        t=poly_obj(name+'t',mp,m,extrude=.05*r,bevel=.008*r,z=0); t.parent=o
        if s==1: t.location=(0,0,h/2-.03+.01)
        else: t.rotation_euler=(math.pi,0,0); t.location=(0,0,-h/2+.03-.01)
    return o
def render(path):
    bpy.context.scene.render.filepath=path; bpy.ops.render.render(write_still=True)
