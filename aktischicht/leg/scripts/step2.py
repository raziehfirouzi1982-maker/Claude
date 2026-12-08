import bpy,bmesh,numpy as np
from scipy import ndimage
from skimage import measure
bpy.ops.wm.open_mainfile(filepath="/home/claude/work/raw.blend")
o=bpy.data.objects["Leg_Skin_raw"]
bm=bmesh.new(); bm.from_mesh(o.data)
bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=0.0001)
bmesh.ops.holes_fill(bm,edges=bm.edges,sides=400)
bmesh.ops.triangulate(bm,faces=bm.faces)
tri=np.array([[v.co[:] for v in f.verts] for f in bm.faces]); bm.free()
h=0.0007; ZTOP=0.47
lo=tri.reshape(-1,3).min(0)-4*h; hi=tri.reshape(-1,3).max(0)+4*h; hi[2]=ZTOP
shape=np.ceil((hi-lo)/h).astype(int)+1
occ=np.zeros(shape,bool)
# rasterize triangles by barycentric sampling
a,b,c=tri[:,0],tri[:,1],tri[:,2]
ln=np.maximum(np.linalg.norm(b-a,axis=1),np.maximum(np.linalg.norm(c-a,axis=1),np.linalg.norm(c-b,axis=1)))
n=np.ceil(ln/(h*0.4)).astype(int)+1
for k in np.unique(n):
    idx=np.where(n==k)[0]
    u,v=np.meshgrid(np.linspace(0,1,k),np.linspace(0,1,k)); m=(u+v)<=1; u=u[m]; v=v[m]
    P=a[idx,None,:]+(b-a)[idx,None,:]*u[None,:,None]+(c-a)[idx,None,:]*v[None,:,None]
    P=P.reshape(-1,3); P=P[P[:,2]<ZTOP]
    g=np.floor((P-lo)/h).astype(int); g=np.clip(g,0,shape-1)
    occ[g[:,0],g[:,1],g[:,2]]=True
print("grid",shape,occ.sum())
occ=ndimage.binary_dilation(occ,iterations=1)
solid=occ.copy()
for ax in range(3):
    f=np.zeros_like(occ)
    for i in range(occ.shape[ax]):
        sl=[slice(None)]*3; sl[ax]=i; sl=tuple(sl)
        f[sl]=ndimage.binary_fill_holes(occ[sl])
    solid|=f
    print("axis",ax,f.sum())
solid=ndimage.binary_erosion(solid,iterations=1,border_value=1)
solid[:,:,-1]=solid[:,:,-2]
solid=solid.astype(np.float32)
solid=ndimage.gaussian_filter(solid,1.7)
pad=np.zeros((shape[0]+2,shape[1]+2,shape[2]+2),np.float32); pad[1:-1,1:-1,1:-1]=solid
verts,faces,_,_=measure.marching_cubes(pad,0.5)
verts=(verts-1)*h+lo+h/2
me=bpy.data.meshes.new("Leg_Skin"); me.from_pydata(verts.tolist(),[],faces.tolist()); me.update()
leg=bpy.data.objects.new("Leg_Skin",me); bpy.context.scene.collection.objects.link(leg)
bpy.data.objects.remove(o)
bpy.context.view_layer.objects.active=leg; leg.select_set(True)
# clean + quad remesh for even topology
leg.data.remesh_voxel_size=0.0010; leg.data.remesh_voxel_adaptivity=0
bpy.ops.object.voxel_remesh()
m=leg.modifiers.new("cs","CORRECTIVE_SMOOTH"); m.iterations=10; m.use_only_smooth=True; m.smooth_type='LENGTH_WEIGHTED'
bpy.ops.object.modifier_apply(modifier="cs")
print(len(leg.data.vertices))
bpy.ops.wm.save_as_mainfile(filepath="/home/claude/work/s2.blend")
