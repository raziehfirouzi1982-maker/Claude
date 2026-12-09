# Final assembly: skin material from texture files, bake tangent normal map, mirror to left hand,
# save .blend (Cycles, procedural-quality) and export GLB (Three.js) with pose clips.
import bpy, bmesh, json, math, os, sys, numpy as np
from mathutils import Vector, Matrix, Quaternion
sys.path.insert(0, '/home/claude/work/hand')
from scene import nail_material
OUT = sys.argv[sys.argv.index('--') + 1]; os.makedirs(OUT + '/textures', exist_ok=True)
TEX = '/home/claude/work/hand/tex'
bpy.ops.wm.open_mainfile(filepath="/home/claude/work/hand/hand_C.blend")
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
skin = bpy.data.objects['Hand_R']; nails = bpy.data.objects['Nails_R']; armR = bpy.data.objects['HandRig_R']; armL = bpy.data.objects['HandRig_L']
for a in list(bpy.data.actions): bpy.data.actions.remove(a)

def load(path, noncolor=True):
    im = bpy.data.images.load(path); im.colorspace_settings.name = 'Non-Color' if noncolor else 'sRGB'; return im

# ---------- Cycles skin material (height bump, SSS) ----------
def skin_mat(normal_img=None):
    m = bpy.data.materials.new('Skin'); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links
    bs = N['Principled BSDF']; uv = N.new('ShaderNodeUVMap'); uv.uv_map = 'Bake'
    def tex(img, interp='Linear'):
        t = N.new('ShaderNodeTexImage'); t.image = img; t.interpolation = interp; L.new(uv.outputs[0], t.inputs[0]); return t
    col = tex(load(TEX + '/hand_albedo.png', False)); L.new(col.outputs[0], bs.inputs['Base Color'])
    rg = tex(load(TEX + '/hand_roughness.png')); L.new(rg.outputs[0], bs.inputs['Roughness'])
    if normal_img is None:
        h = tex(load(TEX + '/hand_height16.png'), 'Cubic')
        bump = N.new('ShaderNodeBump'); bump.inputs['Distance'].default_value = 0.001; bump.inputs['Strength'].default_value = 1.0
        L.new(h.outputs[0], bump.inputs['Height']); L.new(bump.outputs[0], bs.inputs['Normal'])
    else:
        n = tex(normal_img); nm = N.new('ShaderNodeNormalMap'); nm.uv_map = 'Bake'
        L.new(n.outputs[0], nm.inputs['Color']); L.new(nm.outputs[0], bs.inputs['Normal'])
    bs.subsurface_method = 'RANDOM_WALK_SKIN'
    bs.inputs['Subsurface Weight'].default_value = 1.0
    bs.inputs['Subsurface Radius'].default_value = (1.0, 0.36, 0.20)
    bs.inputs['Subsurface Scale'].default_value = 0.0028
    bs.inputs['IOR'].default_value = 1.4
    bs.inputs['Sheen Weight'].default_value = 0.08; bs.inputs['Sheen Roughness'].default_value = 0.4
    return m
skin.data.materials.clear(); skin.data.materials.append(skin_mat())
nails.data.materials.clear(); nails.data.materials.append(nail_material())

# ---------- bake tangent-space normal (from height bump) ----------
RB = 4096
nimg = bpy.data.images.new('hand_normal', RB, RB, alpha=False, float_buffer=False); nimg.colorspace_settings.name = 'Non-Color'
nt = skin.data.materials[0].node_tree; tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = nimg; nt.nodes.active = tn
uvn = [n for n in nt.nodes if n.bl_idname == 'ShaderNodeUVMap'][0]; nt.links.new(uvn.outputs[0], tn.inputs[0])
skin.data.uv_layers.active = skin.data.uv_layers['Bake']
skin.modifiers['Armature'].show_render = False
bpy.ops.object.select_all(action='DESELECT'); skin.select_set(True); bpy.context.view_layer.objects.active = skin
sc.cycles.samples = 4; sc.render.bake.margin = 16; sc.render.bake.normal_space = 'TANGENT'
bpy.ops.object.bake(type='NORMAL')
nimg.filepath_raw = TEX + '/hand_normal.png'; nimg.file_format = 'PNG'; nimg.save()
nt.nodes.remove(tn)
skin.modifiers['Armature'].show_render = True
print('normal baked')

# ---------- mirror to left hand ----------
def mirror_obj(src, name, arm):
    me = src.data.copy(); me.name = name
    me.transform(Matrix.Scale(-1, 4, (1, 0, 0))); me.flip_normals()
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
    for vg in src.vertex_groups: o.vertex_groups.new(name=vg.name.replace('.R', '.L'))
    # copy weights
    gi = {vg.index: vg.name.replace('.R', '.L') for vg in src.vertex_groups}
    for v in src.data.vertices:
        for g in v.groups: o.vertex_groups[gi[g.group]].add([v.index], g.weight, 'REPLACE')
    o.parent = arm; m = o.modifiers.new('Armature', 'ARMATURE'); m.object = arm
    for mt in src.data.materials: pass
    return o
skinL = mirror_obj(skin, 'Hand_L', armL); nailsL = mirror_obj(nails, 'Nails_L', armL)
# rest check
err = max((armL.data.bones[b.name.replace('.R', '.L')].head_local - Vector((-b.head_local.x, b.head_local.y, b.head_local.z))).length for b in armR.data.bones)
print('L rig mirror err mm', round(err * 1000, 3))

# ---------- poses: R quats, L mirrored ----------
P = json.load(open('/home/claude/work/hand/poses_R.json'))
def mirror_q(q): return [q[0], q[1], -q[2], -q[3]]
POSES = {'R': P, 'L': {k: {b.replace('.R', '.L'): mirror_q(q) for b, q in v.items()} for k, v in P.items()}}
for side, arm in (('R', armR), ('L', armL)):
    arm.animation_data_create()
    for pb in arm.pose.bones: pb.rotation_mode = 'QUATERNION'
    for name, q in POSES[side].items():
        act = bpy.data.actions.new(f'{name}'); act.use_fake_user = True
        arm.animation_data.action = act
        for bn, quat in q.items():
            pb = arm.pose.bones[bn]; pb.rotation_quaternion = quat
            pb.keyframe_insert('rotation_quaternion', frame=1); pb.keyframe_insert('rotation_quaternion', frame=2)
        tr = arm.animation_data.nla_tracks.new(); tr.name = name; tr.strips.new(name, 1, act); tr.mute = True
    arm.animation_data.action = None
    for pb in arm.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0)
# place hands side by side for the file (L at -X)
armL.location.x = -0.12; armR.location.x = 0.12
json.dump(POSES, open(OUT + '/hand_poses.json', 'w'))
bpy.ops.file.pack_all() if False else None
for im in bpy.data.images:
    if im.filepath and im.filepath.startswith(TEX):
        im.filepath = '//textures/' + os.path.basename(im.filepath)
os.system(f'cp {TEX}/*.png {OUT}/textures/')
bpy.ops.wm.save_as_mainfile(filepath=OUT + '/hand_rigged.blend', relative_remap=False)

# ---------- GLB (game material: albedo + baked normal + ORM) ----------
armL.location.x = 0; armR.location.x = 0
gm = bpy.data.materials.new('Skin_GLB'); gm.use_nodes = True; N = gm.node_tree.nodes; L = gm.node_tree.links; bs = N['Principled BSDF']
from PIL import Image
for src, dst, mode in [('hand_albedo.png', 'glb_albedo.jpg', 'RGB'), ('hand_normal.png', 'glb_normal.png', 'RGB')]:
    Image.open(f'{TEX}/{src}').convert(mode).resize((2048, 2048), Image.LANCZOS).save(f'{TEX}/{dst}', quality=93)
r = np.asarray(Image.open(f'{TEX}/hand_roughness.png').resize((2048, 2048), Image.LANCZOS))
orm = np.stack([np.full_like(r, 255), r, np.zeros_like(r)], 2); Image.fromarray(orm).save(f'{TEX}/glb_orm.png')
uv = N.new('ShaderNodeUVMap'); uv.uv_map = 'Bake'
def t(f, nc):
    n = N.new('ShaderNodeTexImage'); n.image = load(f'{TEX}/{f}', nc); L.new(uv.outputs[0], n.inputs[0]); return n
a = t('glb_albedo.jpg', False); L.new(a.outputs[0], bs.inputs['Base Color'])
o = t('glb_orm.png', True); sp = N.new('ShaderNodeSeparateColor'); L.new(o.outputs[0], sp.inputs[0]); L.new(sp.outputs['Green'], bs.inputs['Roughness']); L.new(sp.outputs['Blue'], bs.inputs['Metallic'])
n = t('glb_normal.png', True); nm = N.new('ShaderNodeNormalMap'); nm.uv_map = 'Bake'; L.new(n.outputs[0], nm.inputs['Color']); L.new(nm.outputs[0], bs.inputs['Normal'])
# nail game material: small gradient texture along nail U
g = np.zeros((8, 256, 3), np.float32); s_ = np.linspace(0, 1.2, 256)
def lerp(a, b, t): return a + (b - a) * np.clip(t, 0, 1)
lun, bed, edge = np.array([0.66, 0.42, 0.36]), np.array([0.52, 0.21, 0.17]), np.array([0.82, 0.76, 0.68])
for i, sv in enumerate(s_):
    c = lerp(lun, bed, sv / 0.16) if sv < 0.16 else (bed if sv < 0.97 else lerp(bed, edge, (sv - 0.97) / 0.06))
    g[:, i] = c
gs = np.where(g <= 0.0031308, g * 12.92, 1.055 * g ** (1 / 2.4) - 0.055)
Image.fromarray((gs * 255).astype(np.uint8)).save(f'{TEX}/glb_nail.png')
nmG = bpy.data.materials.new('Nail_GLB'); nmG.use_nodes = True; NN = nmG.node_tree.nodes; bsn = NN['Principled BSDF']
nt_ = NN.new('ShaderNodeTexImage'); nt_.image = load(f'{TEX}/glb_nail.png', False); nmG.node_tree.links.new(nt_.outputs[0], bsn.inputs['Base Color'])
uvn2 = NN.new('ShaderNodeUVMap'); uvn2.uv_map = 'UVMap'; nmG.node_tree.links.new(uvn2.outputs[0], nt_.inputs[0])
bsn.inputs['Roughness'].default_value = 0.28
for o_ in (skin, skinL): o_.data.materials.clear(); o_.data.materials.append(gm)
for o_ in (nails, nailsL): o_.data.materials.clear(); o_.data.materials.append(nmG)
# GLB: drop the MH uv layer from skin (keep Bake as the only UV)
for o_ in (skin, skinL):
    if 'UVMap' in o_.data.uv_layers: o_.data.uv_layers.remove(o_.data.uv_layers['UVMap'])
bpy.ops.object.select_all(action='DESELECT')
for o_ in (skin, skinL, nails, nailsL, armR, armL): o_.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT + '/hand_rigged.glb', export_format='GLB', use_selection=True,
                          export_skins=True, export_animations=True, export_animation_mode='NLA_TRACKS',
                          export_image_format='AUTO', export_yup=True, export_apply=False)
print('exported')
