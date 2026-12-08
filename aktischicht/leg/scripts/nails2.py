import bpy,bmesh,math
from mathutils import Vector
from mathutils.bvhtree import BVHTree
bpy.ops.wm.open_mainfile(filepath="/home/claude/work/s4geo.blend")
skin=bpy.data.objects["Leg_Skin"]
old=bpy.data.objects.get("Toenails")
if old: bpy.data.objects.remove(old)
bvh=BVHTree.FromObject(skin,bpy.context.evaluated_depsgraph_get())
ytip=min(v.co.y for v in skin.data.vertices)
# (x centre, tip offset from foot tip, half width, half length, yaw deg)
spec=[(0.0110,0.003,0.0068,0.0065,3),(-0.0100,0.009,0.0038,0.0035,4),(-0.0255,0.019,0.0034,0.0030,6),(-0.0400,0.033,0.0030,0.0026,10),(-0.0500,0.053,0.0026,0.0022,14)]
bm=bmesh.new(); lay=bm.verts.layers.float.new("nail_v"); lr=bm.verts.layers.float.new("nail_r")
for (xc,toff,hw,hl,yaw) in spec:
    # find toe tip y along this toe line
    cy=ytip+toff+hl
    a=math.radians(yaw)
    zc=bvh.ray_cast(Vector((xc,cy,0.06)),Vector((0,0,-1)),0.2)[0].z; print('toe',xc,cy,zc)
    rings=10; segs=40; grid=[]
    for i in range(rings+1):
        r=i/rings; row=[]
        for j in range(segs):
            t=2*math.pi*j/segs
            # squarish distal end (superellipse)
            ct=math.cos(t); st=math.sin(t); e=2.6
            px=hw*r*math.copysign(abs(ct)**(2/e),ct); py=hl*r*math.copysign(abs(st)**(2/e),st)
            # rotate by yaw (toes splay laterally)
            qx=px*math.cos(a)-py*math.sin(a); qy=px*math.sin(a)+py*math.cos(a)
            h=bvh.ray_cast(Vector((xc+qx,cy+qy,0.06)),Vector((0,0,-1)),0.2)
            f_=1.0
            while (h[0] is None or abs(h[0].z-zc)>0.0045) and f_>0.05:
                f_-=0.1; h=bvh.ray_cast(Vector((xc+qx*f_,cy+qy*f_,0.06)),Vector((0,0,-1)),0.2)
            if h[0] is None or abs(h[0].z-zc)>0.0045:
                p=Vector((xc+qx*0.3,cy+qy*0.3,zc+0.0003))
            else: p=h[0]+h[1]*0.00035
            v=bm.verts.new(p); v[lay]=0.5+ (py/hl)*-0.5 if False else 0.5-0.5*(py/hl)*-1
            v[lay]=0.5*(1-py/hl)   # 0 distal(free edge, -y) ... 1 proximal
            v[lr]=r
            row.append(v)
        grid.append(row)
    c=bm.verts.new(sum((v.co for v in grid[0]),Vector())/segs); c[lay]=0.5; c[lr]=0
    for j in range(segs):
        bm.faces.new((grid[1][j],grid[1][(j+1)%segs],c)) if False else None
    for i in range(1,rings):
        for j in range(segs):
            bm.faces.new((grid[i][j],grid[i][(j+1)%segs],grid[i+1][(j+1)%segs],grid[i+1][j]))
    for j in range(segs):
        bm.faces.new((c,grid[1][j],grid[1][(j+1)%segs])) if False else bm.faces.new((grid[1][(j+1)%segs],grid[1][j],c))
bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=0.00015)
bmesh.ops.dissolve_degenerate(bm,edges=bm.edges,dist=0.00005)
bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
# ensure normals point up
if sum(f.normal.z for f in bm.faces)<0: bmesh.ops.reverse_faces(bm,faces=bm.faces)
me=bpy.data.meshes.new("Toenails"); bm.to_mesh(me); bm.free()
for p in me.polygons: p.use_smooth=True
ob=bpy.data.objects.new("Toenails",me); bpy.context.scene.collection.objects.link(ob)
bpy.context.view_layer.objects.active=ob
for x in bpy.data.objects: x.select_set(x==ob)
so=ob.modifiers.new("so","SOLIDIFY"); so.thickness=0.0007; so.offset=-1; so.use_rim=True; so.use_even_offset=False
bpy.ops.object.modifier_apply(modifier="so")
sm=ob.modifiers.new("sm","CORRECTIVE_SMOOTH"); sm.iterations=3
bpy.ops.object.modifier_apply(modifier="sm")
bpy.ops.wm.save_as_mainfile(filepath="/home/claude/work/s4geo.blend")
print("nails",len(me.vertices))
