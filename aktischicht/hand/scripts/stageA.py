# subdivide R hand, new UV, nail mask, mirror -> L ; bake position/normal/nail maps
import bpy,bmesh,numpy as np,math
from mathutils import Matrix,Vector
from PIL import Image
bpy.ops.wm.open_mainfile(filepath="/home/claude/work/hand/hand_o.blend")
for n in ['Hand_L']: bpy.data.objects.remove(bpy.data.objects[n])
ob=bpy.data.objects['Hand_R']; me=ob.data
bpy.context.view_layer.objects.active=ob; bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True)
m=ob.modifiers.new("ss","SUBSURF"); m.levels=2; m.render_levels=2; m.uv_smooth='PRESERVE_BOUNDARIES'; m.quality=4
bpy.ops.object.modifier_move_to_index(modifier="ss",index=0)
bpy.ops.object.modifier_apply(modifier="ss")
# nail mask from MH UV
mask=np.asarray(Image.open('/home/claude/mpfb2/src/mpfb/data/textures/mpfb_fingernails.jpg').convert('L'),np.float32)/255.0
H,W=mask.shape
uvs=np.zeros(len(me.loops)*2); me.uv_layers['UVMap'].data.foreach_get("uv",uvs); uvs=uvs.reshape(-1,2)
lv=np.zeros(len(me.loops),int); me.loops.foreach_get("vertex_index",lv)
px=np.clip((uvs[:,0]*W).astype(int),0,W-1); py=np.clip(((1-uvs[:,1])*H).astype(int),0,H-1)
nv=np.zeros(len(me.vertices)); np.maximum.at(nv,lv,mask[py,px])
print("nail verts",(nv>0.5).sum(),"verts",len(me.vertices))
a=me.attributes.new("nail",'FLOAT','POINT'); a.data.foreach_set("value",nv)
# new UV
uvb=me.uv_layers.new(name="Bake"); me.uv_layers.active=uvb
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(70),island_margin=0.006,area_weight=0.0,scale_to_bounds=False)
bpy.ops.uv.pack_islands(rotate=True,margin=0.006)
bpy.ops.object.mode_set(mode='OBJECT')
uvb.active_render=True
bpy.ops.wm.save_as_mainfile(filepath="/home/claude/work/hand/hand_A.blend")
