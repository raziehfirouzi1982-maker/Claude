import bpy,bmesh,pickle,math
from mathutils import Vector,Matrix
bpy.ops.wm.open_mainfile(filepath="/home/claude/work/s3.blend")
W=pickle.load(open("/home/claude/work/wound.pkl","rb"))
skin=bpy.data.objects["Leg_Skin"]; nails=bpy.data.objects["Toenails"]
# ---- separate wound bed
bm=bmesh.new(); bm.from_mesh(skin.data)
lt=bm.verts.layers.float.get("wound_t")
wf=[f for f in bm.faces if all(v[lt]<1.0 for v in f.verts)]
print("wound faces",len(wf))
wm=bmesh.new()
# copy via new mesh
geom=bmesh.ops.duplicate(bm,geom=wf)
newf=[g for g in geom['geom'] if isinstance(g,bmesh.types.BMFace)]
bmesh.ops.delete(bm,geom=wf,context='FACES')
# split duplicated into own mesh
tmp=bm.copy()
keepset=set(f.index for f in newf)
bm.faces.ensure_lookup_table()
bmesh.ops.delete(bm,geom=newf,context='FACES')
bm.to_mesh(skin.data); bm.free()
tmp.faces.ensure_lookup_table()
dele=[f for f in tmp.faces if f.index not in keepset]
bmesh.ops.delete(tmp,geom=dele,context='FACES')
wmesh=bpy.data.meshes.new("Wound_Bed"); tmp.to_mesh(wmesh); tmp.free()
wound=bpy.data.objects.new("Wound_Bed",wmesh); bpy.context.scene.collection.objects.link(wound)
for p in wmesh.polygons: p.use_smooth=True
# cover guide from rest positions
cg=wmesh.copy(); cg.name="Wound_Cover_Guide"
ax=cg.attributes['rest_x'].data; ay=cg.attributes['rest_y'].data; az=cg.attributes['rest_z'].data
N=Vector(W["N"])
for i,v in enumerate(cg.vertices): v.co=Vector((ax[i].value,ay[i].value,az[i].value))+N*0.0003
cgo=bpy.data.objects.new("Wound_Cover_Guide",cg); bpy.context.scene.collection.objects.link(cgo)
cgo.hide_render=True; cgo.hide_viewport=True
# anchor empty
emp=bpy.data.objects.new("Wound_Anchor",None); bpy.context.scene.collection.objects.link(emp)
emp.empty_display_type='SINGLE_ARROW'; emp.empty_display_size=0.03
emp.matrix_world=Matrix.Translation(W["C"])@N.to_track_quat('Z','Y').to_matrix().to_4x4()
pickle.dump(None,open("/dev/null","wb"))
bpy.ops.wm.save_as_mainfile(filepath="/home/claude/work/s4geo.blend")
