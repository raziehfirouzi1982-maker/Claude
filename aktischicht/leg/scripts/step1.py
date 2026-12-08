import bpy,bmesh,sys
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath="/home/claude/lluisv/z-anatomy/Resources/Models/FBX/Regions of human body100.fbx")
keep=[]
for o in list(bpy.data.objects):
    if o.type=='MESH' and o.name.endswith('.r'):
        vs=[o.matrix_world@Vector(c) for c in o.bound_box]
        if min(v.z for v in vs)<0.45: keep.append(o)
for o in keep:
    mw=o.matrix_world.copy(); o.parent=None; o.matrix_world=mw
for o in list(bpy.data.objects):
    if o not in keep: bpy.data.objects.remove(o)
print([o.name for o in keep])
nails=[o for o in keep if 'Nail plate' in o.name]
for o in [o for o in keep if 'Perionyx' in o.name]: keep.remove(o); bpy.data.objects.remove(o)
skin=[o for o in keep if o not in nails]
for o in skin:
    if 'Dorsal surfaces of digits' in o.name:
        bpy.context.view_layer.objects.active=o
        md=o.modifiers.new('sol','SOLIDIFY'); md.thickness=0.004; md.offset=0; md.use_rim=True
        bpy.ops.object.make_single_user(object=True,obdata=True)
        bpy.ops.object.modifier_apply(modifier='sol')
bpy.ops.object.select_all(action='DESELECT')
for o in skin: o.select_set(True)
bpy.context.view_layer.objects.active=skin[0]
bpy.ops.object.make_single_user(object=True,obdata=True)
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
bpy.ops.object.join()
leg=bpy.context.active_object; leg.name="Leg_Skin_raw"
for o in nails:
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    o.name="Toenails_raw"
print(len(leg.data.vertices), [round(x,3) for x in leg.dimensions])
bpy.ops.wm.save_as_mainfile(filepath="/home/claude/work/raw.blend")
