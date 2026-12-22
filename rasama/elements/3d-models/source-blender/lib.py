import bpy, bmesh, math, os, numpy as np
from mathutils import Vector, Matrix, noise
HERE=os.path.dirname(os.path.abspath(__file__)); TEX=os.path.join(HERE,'tex'); pi=math.pi
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); IMGS.clear()
MATS={}; IMGS={}
def img(n,data=False):
    if n not in IMGS:
        i=bpy.data.images.load(os.path.join(TEX,n)); i.colorspace_settings.name='Non-Color' if data else 'sRGB'; IMGS[n]=i
    return IMGS[n]
def mat(name,color=(.8,.8,.8),rough=.5,metal=0.,c=None,n=None,orm=None,ns=1.,rep=None,alpha=False,emit=None,emit_s=0.,coat=0,coat_r=.1,trans=0.,ior=1.5,sheen=0.,sheen_c=(1,1,1),sheen_r=.5,spec=.5,double=False,ext='REPEAT',a=1.):
    """Principled material built only from nodes glTF can carry. c/n/orm = texture files (orm: G rough, B metal)."""
    if name in MATS: return MATS[name]
    m=bpy.data.materials.new(name); MATS[name]=m
    try: m.use_nodes=True
    except Exception: pass
    N=m.node_tree.nodes; L=m.node_tree.links; b=next(x for x in N if x.type=='BSDF_PRINCIPLED'); I=b.inputs
    I['Base Color'].default_value=(*color,1); I['Roughness'].default_value=rough; I['Metallic'].default_value=metal; I['IOR'].default_value=ior; I['Specular IOR Level'].default_value=spec
    I['Coat Weight'].default_value=coat; I['Coat Roughness'].default_value=coat_r; I['Transmission Weight'].default_value=trans
    I['Sheen Weight'].default_value=1. if sheen else 0.; I['Sheen Tint'].default_value=(*[sheen*x for x in sheen_c],1)   # glTF keeps only the tint, so the weight lives in it; I['Sheen Roughness'].default_value=sheen_r
    if emit: I['Emission Color'].default_value=(*emit,1); I['Emission Strength'].default_value=emit_s
    vec=None
    if rep:
        uv=N.new('ShaderNodeUVMap'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(rep[0],rep[1],1); L.new(uv.outputs[0],mp.inputs[0]); vec=mp.outputs[0]; uv.uv_map='UVMap'
    def T(f,data):
        t=N.new('ShaderNodeTexImage'); t.image=img(f,data); t.extension=ext
        if vec: L.new(vec,t.inputs[0])
        return t
    if c:
        t=T(c,False); L.new(t.outputs[0],I['Base Color'])
        if alpha: L.new(t.outputs[1],I['Alpha'])
    if n: t=T(n,True); k=N.new('ShaderNodeNormalMap'); k.inputs[0].default_value=ns; L.new(t.outputs[0],k.inputs[1]); L.new(k.outputs[0],I['Normal'])
    if orm:
        t=T(orm,True); s=N.new('ShaderNodeSeparateColor'); L.new(t.outputs[0],s.inputs[0]); L.new(s.outputs[1],I['Roughness']); L.new(s.outputs[2],I['Metallic'])
    if a<1: I['Alpha'].default_value=a; alpha=True
    if alpha: m.surface_render_method='BLENDED'
    m.use_backface_culling=not double
    return m
# ---------- objects ----------
def link(o,parent=None):
    bpy.context.scene.collection.objects.link(o)
    if parent: o.parent=parent
    return o
def empty(name,parent=None,loc=(0,0,0)):
    o=bpy.data.objects.new(name,None); o.location=loc; o.empty_display_size=.2; return link(o,parent)
def shade(me,ang=32):
    me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.update()
    try: me.set_sharp_from_angle(angle=math.radians(ang))
    except Exception: pass
def from_bm(name,bm,m,parent=None,loc=(0,0,0),ang=32,uv='box',us=1/.9):
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    me.materials.append(m); o=bpy.data.objects.new(name,me); o.location=loc; link(o,parent); shade(me,ang)
    if uv=='box': boxuv(o,us)
    return o
def boxuv(o,s=1/.9):
    me=o.data; lay=me.uv_layers.get('UVMap') or me.uv_layers.new(name='UVMap'); co=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',co); co=co.reshape(-1,3)
    out=np.empty((len(me.loops),2))
    for p in me.polygons:
        n=p.normal; a=max(range(3),key=lambda i:abs(n[i])); u,v=((1,2),(0,2),(0,1))[a]; sg=1 if (n[a]>0)==(a!=1) else -1
        for l in p.loop_indices: c=co[me.loops[l].vertex_index]; out[l]=(sg*c[u]*s,c[v]*s)
    lay.data.foreach_set('uv',out.ravel())
def bevel(o,w,seg=2,ang=35):
    apply(o,'BEVEL',width=w,segments=seg,limit_method='ANGLE',angle_limit=math.radians(ang),harden_normals=False)
def apply(o,typ,**k):
    md=o.modifiers.new('m',typ)
    for a,v in k.items(): setattr(md,a,v)
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); old=o.data; o.modifiers.remove(md); o.data=me; me.name=old.name
    return o
def cut(o,cutters):
    for c in cutters:
        apply(o,'BOOLEAN',operation='DIFFERENCE',object=c,solver='EXACT'); bpy.data.objects.remove(c,do_unlink=True)
    return o
def box(name,size,loc,m,parent=None,bev=0.,seg=2,**k):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1); bmesh.ops.scale(bm,vec=size,verts=bm.verts)
    if bev: bmesh.ops.bevel(bm,geom=list(bm.edges),offset=bev,segments=seg,profile=.5,affect='EDGES')
    return from_bm(name,bm,m,parent,loc,**k)
AX={'x':Matrix.Rotation(pi/2,4,'Y'),'y':Matrix.Rotation(pi/2,4,'X'),'z':Matrix.Identity(4),'-x':Matrix.Rotation(-pi/2,4,'Y'),'-y':Matrix.Rotation(pi/2,4,'X'),'+y':Matrix.Rotation(-pi/2,4,'X')}
def lathe(name,prof,loc,m,parent=None,axis='z',seg=48,ang=32,uv='box',**k):
    """prof: [(r,h)] along the axis"""
    bm=bmesh.new(); rings=[]
    for r,h in prof:
        rings.append([bm.verts.new((0,0,h))] if r<1e-6 else [bm.verts.new((r*math.cos(2*pi*i/seg),r*math.sin(2*pi*i/seg),h)) for i in range(seg)])
    for a,b in zip(rings,rings[1:]):
        for i in range(seg):
            j=(i+1)%seg; q=[a[i%len(a)],a[j%len(a)],b[j%len(b)],b[i%len(b)]]; q=list(dict.fromkeys(q))
            if len(q)>2: bm.faces.new(q)
    for R,f in((rings[0],-1),(rings[-1],1)):
        if len(R)>1: bm.faces.new(R)
    bm.transform(AX[axis]); return from_bm(name,bm,m,parent,loc,ang=ang,uv=uv,**k)
def cyl(name,r,h,loc,m,parent=None,axis='z',seg=40,bev=.004,**k):
    b=min(bev,r*.4,h*.4); return lathe(name,[(r-b,0),(r,b),(r,h-b),(r-b,h)],loc,m,parent,axis,seg,**k)
def rr(w,h,r,n=8,cx=0,cy=0):
    """rounded rect outline ccw; r may be 4 radii (bl,br,tr,tl)"""
    R=(r,)*4 if not hasattr(r,'__len__') else r; out=[]
    for (sx,sy,a0),q in zip(((-1,-1,180),(1,-1,270),(1,1,0),(-1,1,90)),R):
        X,Y=cx+sx*(w/2-q),cy+sy*(h/2-q)
        if q<=1e-6: out.append((X,Y)); continue
        out+=[(X+q*math.cos(math.radians(a0+90*i/n)),Y+q*math.sin(math.radians(a0+90*i/n))) for i in range(n+1)]
    return out
def prism(name,outline,depth,loc,m,parent=None,plane='xz',holes=(),bev=0,seg=2,**k):
    """extrude a 2D outline. plane xz: outline (x,z), extruded towards +y"""
    bm=bmesh.new()
    def loop(o): return [bm.verts.new((x,0,z)) if plane=='xz' else bm.verts.new((x,z,0)) if plane=='xy' else bm.verts.new((0,x,z)) for x,z in o]
    ls=[loop(outline)]+[loop(h) for h in holes]; es=[]
    for l in ls: es+=[bm.edges.new((l[i],l[(i+1)%len(l)])) for i in range(len(l))]
    if holes: r=bmesh.ops.triangle_fill(bm,use_beauty=True,use_dissolve=True,edges=es); fs=[g for g in r['geom'] if isinstance(g,bmesh.types.BMFace)]
    else: fs=[bm.faces.new(ls[0])]
    r=bmesh.ops.extrude_face_region(bm,geom=fs); v=[g for g in r['geom'] if isinstance(g,bmesh.types.BMVert)]
    bmesh.ops.translate(bm,verts=v,vec={'xz':(0,depth,0),'xy':(0,0,depth),'yz':(depth,0,0)}[plane])
    o=from_bm(name,bm,m,parent,loc,**k)
    if bev: bevel(o,bev,seg); shade(o.data,k.get('ang',32)); boxuv(o)
    return o
def quad(name,p0,u,v,m,parent=None):
    """decal plane: p0 = top-left, u right, v down; uv 0..1"""
    p0,u,v=Vector(p0),Vector(u),Vector(v); me=bpy.data.meshes.new(name); me.from_pydata([p0+v,p0+v+u,p0+u,p0],[],[(0,1,2,3)]); me.uv_layers.new(name='UVMap').data.foreach_set('uv',[0,0,1,0,1,1,0,1]); me.materials.append(m)
    return link(bpy.data.objects.new(name,me),parent)
def smooth_path(P,n,closed=False):
    """Catmull-Rom through P resampled to ~n equal steps"""
    P=[Vector(p) for p in P]; out=[]; N=len(P); seg=N if closed else N-1
    for i in range(seg):
        g=lambda j:P[j%N] if closed else P[min(max(j,0),N-1)]
        a,b,c,d=g(i-1),g(i),g(i+1),g(i+2)
        for k in range(24): t=k/24; out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    if not closed: out.append(P[-1])
    return resample(out,n,closed)
def resample(P,n,closed=False):
    P=[Vector(p) for p in P]; Q=P+[P[0]] if closed else P; L=[0]
    for a,b in zip(Q,Q[1:]): L.append(L[-1]+(b-a).length)
    out=[];j=0; m=n if closed else n-1
    for i in range(n):
        s=L[-1]*i/m
        while j<len(L)-2 and L[j+1]<s: j+=1
        t=(s-L[j])/max(1e-9,L[j+1]-L[j]); out.append(Q[j].lerp(Q[j+1],t))
    return out
def sweep(name,P,side,sec,m,parent=None,closed=False,vlen=.24,ang=50,umode='x',caps=True):
    """sweep section sec [(s,n)] along P. side: vector or function(i,p,tangent)->side vector (section s axis); n axis = tangent x side.
    uv: u across (from section s), v along / vlen"""
    n=len(P); bm=bmesh.new(); uvl=bm.loops.layers.uv.new('UVMap'); rows=[]; L=[0]
    for i in range(1,n): L.append(L[-1]+(P[i]-P[i-1]).length)
    tot=L[-1]+((P[0]-P[-1]).length if closed else 0)
    for i,p in enumerate(P):
        t=(P[(i+1)%n]-P[i-1]) if closed else (P[min(i+1,n-1)]-P[max(i-1,0)]); t.normalize()
        s=Vector(side(i,p,t) if callable(side) else side); s=(s-t*s.dot(t)).normalized(); q=t.cross(s)
        rows.append([bm.verts.new(p+s*a+q*b) for a,b in sec])
    ss=[a for a,b in sec]; lo,hi=min(ss),max(ss); U=lambda a:(a-lo)/max(1e-9,hi-lo); k=len(sec)
    if closed: vlen=tot/max(1,round(tot/vlen))
    for i in range(n if closed else n-1):
        j=(i+1)%n; v0=L[i]/vlen; v1=(L[j] if j else tot)/vlen
        for a in range(k):
            b=(a+1)%k; f=bm.faces.new((rows[i][a],rows[i][b],rows[j][b],rows[j][a]))
            for l,uv in zip(f.loops,((U(ss[a]),v0),(U(ss[b]),v0),(U(ss[b]),v1),(U(ss[a]),v1))): l[uvl].uv=uv
    if not closed and caps:
        for r in(rows[0],rows[-1]): bm.faces.new(r)
    return from_bm(name,bm,m,parent,ang=ang,uv=None)
def tape(w,t,r=None,n=3):
    """flat webbing section"""
    r=r or t*.45; return rr(w,t,r,n)
def tube(name,P,r,m,parent=None,closed=False,seg=10,**k):
    ref=lambda i,p,t: t.orthogonal() if abs(t.z)>.95 else Vector((0,0,1)).cross(t)
    return sweep(name,P,ref,[(r*math.cos(2*pi*i/seg),r*math.sin(2*pi*i/seg)) for i in range(seg)],m,parent,closed,ang=60,**k)
def join(objs,name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]; bpy.ops.object.join(); o=bpy.context.view_layer.objects.active; o.name=name; o.data.name=name; return o
def text3d(name,t,size,depth,loc,rot,m,parent=None,font='LiberationSans-Bold.ttf'):
    c=bpy.data.curves.new(name,'FONT'); c.body=t; c.size=size; c.extrude=depth; c.font=bpy.data.fonts.load(os.path.join(HERE,'fonts',font)); c.align_x='CENTER'; c.align_y='CENTER'; c.resolution_u=3
    o=bpy.data.objects.new(name,c); link(o); dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o,do_unlink=True); me.materials.clear(); me.materials.append(m)
    o=bpy.data.objects.new(name,me); o.location=loc; o.rotation_euler=rot; return link(o,parent)
def nz(p,s,seed=0): return noise.noise(Vector((p[0]*s+seed*13.7,p[1]*s-seed*7.1,p[2]*s+seed*3.3)))
def tris(objs):
    t=0
    for o in objs:
        if o.type=='MESH': t+=sum(len(p.vertices)-2 for p in o.data.polygons)
    return t
def tree(o):
    r=[o]
    for c in o.children: r+=tree(c)
    return r
