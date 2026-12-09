import bpy,bmesh,numpy as np,math
from mathutils import Matrix,Vector
from PIL import Image
exec(open('/home/claude/work/mh_build.py').read().split("P=np.stack")[0].replace('("legs/r-lowerleg-muscle-incr.target.gz",0.6),("legs/r-lowerleg-fat-incr.target.gz",0.15),("feet/measure-ankle-circ-incr.target.gz",0.35),("legs/r-lowerleg-scale-horiz-incr.target.gz",0.45),("legs/r-lowerleg-scale-depth-incr.target.gz",0.45)]','("legs/r-lowerleg-muscle-incr.target.gz",0.6),("legs/r-lowerleg-fat-incr.target.gz",0.15),("feet/measure-ankle-circ-incr.target.gz",0.35),("feet/r-foot-scale-incr.target.gz",0.15)]'))
P=np.stack([V[:,0],-V[:,2],V[:,1]],1)*0.1
P[:,2]-=P[:,2].min()
me=bpy.data.meshes.new("Leg_Skin"); me.from_pydata(P.tolist(),[],F); me.update()
uv=me.uv_layers.new(name="UVMap"); VT=np.array(VT); flat=[t for f in FT for t in f]; uv.data.foreach_set("uv",VT[flat].ravel())
ob=bpy.data.objects.new("Leg_Skin",me); bpy.context.scene.collection.objects.link(ob)
bm=bmesh.new(); bm.from_mesh(me)
bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.x>0 or v.co.z>0.62],context='VERTS')
bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
bm.to_mesh(me); bm.free()
for o_ in list(bpy.data.objects):
    if o_!=ob: bpy.data.objects.remove(o_)
co=np.array([v.co[:] for v in me.vertices]); me.transform(Matrix.Translation((0,0,-co[:,2].min()))); co[:,2]-=co[:,2].min(); f=co[co[:,2]<0.035]
# align foot axis: heel centre -> 2nd toe direction ~ PCA in xy
xy=f[:,:2]-f[:,:2].mean(0); w,vec=np.linalg.eigh(xy.T@xy); ax=vec[:,1]
if ax[1]>0: ax=-ax
ang=math.atan2(ax[0],-ax[1])   # angle from -Y
print("foot yaw deg",math.degrees(ang))
me.transform(Matrix.Rotation(ang*0.85,4,'Z'))     # keep slight natural toe-out
co=np.array([v.co[:] for v in me.vertices]); f=co[co[:,2]<0.035]
cx=(f[:,0].min()+f[:,0].max())/2; cy=(f[:,1].min()+f[:,1].max())/2
me.transform(Matrix.Translation((-cx,-cy,0)))
print("foot len",np.ptp(f[:,1]),"width",np.ptp(f[:,0]))
TX=[0.033,0.011,-0.006,-0.021,-0.036]
def sm(a,b,x):
    t=min(1,max(0,(x-a)/(b-a))); return t*t*(3-2*t)
for v in me.vertices:
    c=v.co
    if c.y>-0.06 or c.z>0.06: continue
    w=sm(-0.068,-0.098,c.y)
    xc=min(TX,key=lambda t:abs(t-c.x))
    c.x=xc+(c.x-xc)*(1+0.16*w)
    c.y=c.y+(c.y+0.072)*(-0.13)*w
    c.z=c.z*(1+0.10*w)

# knee cut: find edge-loop height near 0.47
bm=bmesh.new(); bm.from_mesh(me)
bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,0,0.56),plane_no=(0,0,1),clear_outer=True)
edges=[e for e in bm.edges if e.is_boundary]
res=bmesh.ops.holes_fill(bm,edges=edges,sides=200)
cap=[f for f in res['faces']]
pk=bmesh.ops.poke(bm,faces=cap)
for v in pk['verts']: v.co.z+=0.03
bm.to_mesh(me); bm.free()
bpy.context.view_layer.objects.active=ob; ob.select_set(True)
m=ob.modifiers.new("ss","SUBSURF"); m.levels=3; m.render_levels=3; m.uv_smooth='PRESERVE_BOUNDARIES'; m.quality=4
bpy.ops.object.modifier_apply(modifier="ss")
for p in me.polygons: p.use_smooth=True
# nail mask from UV
mask=np.asarray(Image.open('/home/claude/ext/mpfb2/src/mpfb/data/textures/mpfb_toenails.jpg').convert('L'),np.float32)/255.0
H,W=mask.shape
uvs=np.zeros(len(me.loops)*2); me.uv_layers[0].data.foreach_get("uv",uvs); uvs=uvs.reshape(-1,2)
lv=np.zeros(len(me.loops),int); me.loops.foreach_get("vertex_index",lv)
px=np.clip((uvs[:,0]*W).astype(int),0,W-1); py=np.clip(((1-uvs[:,1])*H).astype(int),0,H-1)
val=mask[py,px]
nv=np.zeros(len(me.vertices)); np.maximum.at(nv,lv,val)
print("nail verts",(nv>0.5).sum())
a=me.attributes.new("nail",'FLOAT','POINT'); a.data.foreach_set("value",nv)
bpy.ops.wm.save_as_mainfile(filepath="/home/claude/work/mh_s2.blend")
