import bpy,bmesh,math,random
from mathutils import Vector,noise
bpy.ops.wm.open_mainfile(filepath="/home/claude/work/s2.blend")
skin=bpy.data.objects["Leg_Skin"]; nails=bpy.data.objects["Toenails_raw"]; nails.name="Toenails"
# recentre: foot bbox
vs=[v.co for v in skin.data.vertices if v.co.z<0.03]
cx=(min(v.x for v in vs)+max(v.x for v in vs))/2; cy=(min(v.y for v in vs)+max(v.y for v in vs))/2
for o in (skin,nails):
    o.data.transform(__import__('mathutils').Matrix.Translation((-cx,-cy,0)))
vs=[v.co for v in skin.data.vertices if v.co.z<0.03]
ymin=min(v.y for v in vs); ymax=max(v.y for v in vs)
print("foot y",ymin,ymax,"len",ymax-ymin)
L=ymax-ymin

# ---------- toes: smooth dorsal seam, subdivide, carve clefts
bm=bmesh.new(); bm.from_mesh(skin.data)
band=[v for v in bm.verts if -0.105<v.co.y<-0.04 and v.co.z>0.012]
for it in range(6):
    bmesh.ops.smooth_vert(bm,verts=band,factor=0.6,use_axis_x=True,use_axis_y=True,use_axis_z=True)
tf=[f for f in bm.faces if f.calc_center_median().y<-0.06]
bmesh.ops.subdivide_edges(bm,edges=list({e for f in tf for e in f.edges}),cuts=1,use_grid_fill=True)
bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4])
bm.normal_update()
clefts=[(-0.0020,-0.090,4),(-0.0177,-0.084,10),(-0.0322,-0.076,17),(-0.0440,-0.066,25)]
cut=[]
for v in bm.verts:
    if v.co.y>-0.055 or v.co.z>0.04: continue
    tot=Vector((0,0,0))
    for (xk,yw,ang) in clefts:
        a=math.radians(ang); d=Vector((-math.sin(a),-math.cos(a),0)); pp=Vector((-d.y,d.x,0))
        rel=Vector((v.co.x-xk,v.co.y-yw,0)); sd=rel.dot(d); u=rel.dot(pp)
        if sd<-0.006: continue
        k=max(0.0,min(1.0,(sd+0.006)/0.016)); k=k*k*(3-2*k)
        w=0.0019+0.0008*k
        dep=(0.0034+0.0022*max(0.0,-v.normal.z))*k*math.exp(-(u/w)**2)
        tot+=-v.normal*dep
    v.co+=tot
bm.normal_update()
bm.to_mesh(skin.data); bm.free()
# wound target: ball of foot ~ 27% of length from toe tip (toes at -y?)
toe_is_neg = True
bm=bmesh.new(); bm.from_mesh(skin.data); bm.verts.ensure_lookup_table(); bm.normal_update()
yt=ymin+0.36*L
row=[v for v in bm.verts if abs(v.co.y-yt)<0.003 and v.co.z<0.02 and v.normal.z<-0.5]
xmin=min(v.co.x for v in row); xmax=max(v.co.x for v in row)
print("width at wound row",xmax-xmin, xmin,xmax)
# medial side: big toe side. find x of big toe = lowest-y vertex x
tip=min(bm.verts,key=lambda v:v.co.y)
med_sign = 1 if tip.co.x>(xmin+xmax)/2 else -1
xc=(xmin+xmax)/2 + med_sign*(-0.03)*(xmax-xmin)
C0=Vector((xc,yt,0))
cand=[v for v in bm.verts if v.normal.z<-0.3 and (Vector((v.co.x,v.co.y))-C0.xy).length<0.004]
C=min(cand,key=lambda v:v.co.z).co.copy()
R=0.019
# average normal (downward) in wound region
reg=[v for v in bm.verts if (v.co-C).length<R*1.6 and v.normal.z<-0.2]
N=Vector((0,0,0))
for v in reg: N+=v.normal
N.normalize(); print("center",C,"normal",N, "med_sign",med_sign)
# tangent frame
T=Vector((1,0,0)); T=(T-N*T.dot(N)).normalized(); B=N.cross(T)
# subdivide region
faces=[f for f in bm.faces if (f.calc_center_median()-C).length<R*1.75 and f.normal.z<-0.2]
edges=list({e for f in faces for e in f.edges})
bmesh.ops.subdivide_edges(bm,edges=edges,cuts=3,use_grid_fill=True,smooth=0.0)
bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4])
bm.verts.ensure_lookup_table(); bm.normal_update()
random.seed(7)
ph=[random.uniform(0,6.28) for _ in range(6)]
def redge(th):
    r=1+0.10*math.sin(2*th+ph[0])+0.07*math.sin(3*th+ph[1])+0.05*math.sin(5*th+ph[2])+0.035*math.sin(9*th+ph[3])+0.02*math.sin(15*th+ph[4])
    return R*r*(1.0+0.12*math.cos(th))  # elongate along T a bit
D=0.0062
lay_t=bm.verts.layers.float.new("wound_t")
lay_g=bm.verts.layers.float.new("gran")
lay_r=bm.verts.layers.float.new("rim")
lx=bm.verts.layers.float.new("rest_x"); ly=bm.verts.layers.float.new("rest_y"); lz=bm.verts.layers.float.new("rest_z")
for v in bm.verts: v[lx],v[ly],v[lz]=v.co
import hashlib
_hc={}
def _pt(i,j,seed):
    k=(i,j,seed)
    if k not in _hc:
        rr=random.Random(hash(k)); _hc[k]=(i+rr.random(), j+rr.random())
    return _hc[k]
def cell(x,y,s,seed=0):
    u=x/s; v=y/s; i0=math.floor(u); j0=math.floor(v); d=[]
    for i in range(i0-1,i0+2):
        for j in range(j0-1,j0+2):
            px,py=_pt(i,j,seed); d.append(math.hypot(px-u,py-v))
    d.sort(); return d[0],d[1]
def sstep(a,b,x):
    t=max(0,min(1,(x-a)/(b-a))); return t*t*(3-2*t)
for v in bm.verts:
    p=v.co-C
    if p.length>R*1.9 or v.normal.z>-0.05 or abs(p.dot(N))>0.006: 
        v[lay_t]=9; continue
    x=p.dot(T); y=p.dot(B); r=math.hypot(x,y); th=math.atan2(y,x)
    # ragged edge noise
    re=redge(th)*(1+0.06*noise.noise(Vector((x*900,y*900,3.3))))
    t=r/re; v[lay_t]=t
    off=0.0; g=0.0; rim=0.0
    if t<1.0:
        wall=sstep(1.0,0.80,t)**0.8
        bowl=1+0.18*(1-t*t)
        q=Vector((x,y,0))*1.0
        f1,f2=cell(x*0.83+y*0.56,-x*0.56+y*0.83,0.0026,1); cob=min(1.0,(f2-f1)/0.75)**0.5*max(0,1-0.6*f1*f1)
        f1,f2=cell(x,y,0.0012,2); cob=0.7*cob+0.3*min(1.0,(f2-f1)/0.75)**0.5           # rounded granules
        sub=noise.fractal(q*1800+Vector((0,0,1.7)),0.6,2.1,3)*0.5+0.5
        g=(0.75*cob+0.25*sub)*sstep(0.98,0.70,t)
        # larger lobes
        lob=noise.fractal(q*260+Vector((5,1,2)),0.5,2.0,3)
        off=-D*wall*bowl + g*0.0030*wall + lob*0.0009*wall
        # rolled, macerated lip just inside the edge
        off+= 0.0005*math.exp(-((t-0.92)/0.07)**2)*(0.6+0.4*sub)
    else:
        k=(t-1.0)/0.45
        if k<1:
            rim=(1-k)**2
            rn=noise.fractal(Vector((x,y,0.5))*1400,0.6,2.2,3)*0.5+0.5
            off=0.00075*rim*(0.55+0.45*rn) + 0.00035*rim*noise.noise(Vector((x*3500,y*3500,7)))
    v[lay_g]=g; v[lay_r]=rim
    v.co=v.co - N*(-off) if False else v.co + (-N)*(-off)  # N points out(down); positive off = outward
bm.normal_update()
for f in bm.faces: f.smooth=True
bm.to_mesh(skin.data); bm.free()
for p in nails.data.polygons: p.use_smooth=True
# procedural nails conforming to toe tops
bpy.data.objects.remove(nails)
vs=[v.co for v in skin.data.vertices]
ytip=min(v.y for v in vs)
spec=[(0.0125,0.000,0.0080,0.0068),(-0.0099,0.0070,0.0047,0.0040),(-0.0250,0.0160,0.0042,0.0034),(-0.0380,0.0290,0.0038,0.0030),(-0.0490,0.0490,0.0033,0.0026)]
bmn=bmesh.new()
for (xc_,tipoff,hw,hl) in spec:
    cy_=ytip+tipoff+hl+0.0025
    bm2=bmesh.new(); bm2.from_mesh(skin.data); bm2.normal_update()
    keep=set()
    for f in bm2.faces:
        c=f.calc_center_median()
        if f.normal.z>0.35 and c.z>0.008 and ((c.x-xc_)/hw)**2+((c.y-cy_)/hl)**2<1.0: keep.add(f)
    # keep only highest connected island near top
    bmesh.ops.delete(bm2,geom=[f for f in bm2.faces if f not in keep],context='FACES')
    for v in bm2.verts: v.co+=v.normal*0.00045
    tmp=bpy.data.meshes.new("t"); bm2.to_mesh(tmp); bm2.free(); bmn.from_mesh(tmp); bpy.data.meshes.remove(tmp)
nm=bpy.data.meshes.new("Toenails"); bmn.to_mesh(nm); bmn.free()
nails=bpy.data.objects.new("Toenails",nm); bpy.context.scene.collection.objects.link(nails)
for p in nm.polygons: p.use_smooth=True
bpy.context.view_layer.objects.active=nails
for x in bpy.data.objects: x.select_set(x==nails)
so=nails.modifiers.new("so","SOLIDIFY"); so.thickness=0.0005; so.offset=-1; so.use_rim=True
bpy.ops.object.modifier_apply(modifier="so")
import pickle
pickle.dump({"C":tuple(C),"N":tuple(N),"T":tuple(T),"R":R},open("/home/claude/work/wound.pkl","wb"))
bpy.ops.wm.save_as_mainfile(filepath="/home/claude/work/s3.blend")
