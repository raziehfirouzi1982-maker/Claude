import bpy,bmesh,gzip,numpy as np
from mathutils import Matrix
T="/home/claude/ext/mpfb2/src/mpfb/data/targets/"
V=[];F=[];FT=[];VT=[];grp=None
for line in open("/home/claude/ext/mpfb2/src/mpfb/data/3dobjs/base.obj"):
    if line.startswith('v '): V.append([float(x) for x in line.split()[1:4]])
    elif line.startswith('vt '): VT.append([float(x) for x in line.split()[1:3]])
    elif line.startswith('g '): grp=line.split()[1]
    elif line.startswith('f ') and grp=='body':
        p=[w.split('/') for w in line.split()[1:]]
        F.append([int(a[0])-1 for a in p]); FT.append([int(a[1])-1 for a in p])
V=np.array(V)
def apply(name,w):
    for l in gzip.open(T+name).read().decode().splitlines():
        if not l or l[0]=='#': continue
        i,x,y,z=l.split(); V[int(i)]+=w*np.array([float(x),float(y),float(z)])
for n,w in [("macrodetails/caucasian-male-young.target.gz",1.0),
            ("macrodetails/universal-male-young-maxmuscle-averageweight.target.gz",0.35),
            ("legs/r-lowerleg-muscle-incr.target.gz",0.25)]:
    apply(n,w)
P=np.stack([V[:,0],-V[:,2],V[:,1]],1)*0.1
P[:,2]-=P[:,2].min()
me=bpy.data.meshes.new("MH")
me.from_pydata(P.tolist(),[],F); me.update()
uv=me.uv_layers.new(name="UVMap")
VT=np.array(VT); flat=[t for f in FT for t in f]
uv.data.foreach_set("uv",VT[flat].ravel())
ob=bpy.data.objects.new("MH",me); bpy.context.scene.collection.objects.link(ob)
bm=bmesh.new(); bm.from_mesh(me)
bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.x>0 or v.co.z>0.54],context='VERTS')
bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
bm.to_mesh(me); bm.free()
co=np.array([v.co[:] for v in me.vertices]); f=co[co[:,2]<0.03]
cx=(f[:,0].min()+f[:,0].max())/2; cy=(f[:,1].min()+f[:,1].max())/2
me.transform(Matrix.Translation((-cx,-cy,0)))
print("foot len",np.ptp(f[:,1]),"width",np.ptp(f[:,0]),"verts",len(me.vertices))
bpy.ops.wm.save_as_mainfile(filepath="/home/claude/work/mh_leg_raw.blend")
