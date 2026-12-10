# Final assembly: skin material from texture files, bake tangent normal map, mirror to left hand,
# save .blend (Cycles, procedural-quality) and export GLB (Three.js) with pose clips.
import bpy, bmesh, json, math, os, sys, numpy as np
from mathutils import Vector, Matrix, Quaternion, Euler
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
# ---------- animated clips (eased bezier keys, staggered fingers) ----------
FPS = 30; sc.render.fps = FPS
def Q(v): return Quaternion(v)
def eul(x=0, y=0, z=0): return Euler((math.radians(x), math.radians(y), math.radians(z)), 'XYZ').to_quaternion()
BONES = [b.name for b in armR.data.bones]
def full(pose): return {b: Q(P[pose].get(b, [1, 0, 0, 0])) for b in BONES}
def finger_of(b): return int(b[6]) if b.startswith('finger') else 0
CLIPS = {}
def clip_from_track(name, events):
    # events: list of (t, bone, quat) ; returns dict bone -> [(t, q)]
    tr = {}
    for t, b, q in events: tr.setdefault(b, []).append((t, q))
    for b in tr: tr[b].sort(key=lambda x: x[0])
    CLIPS[name] = tr
def pose_events(t, pose_q, stagger=None, bones=None):
    ev = []
    for b, q in pose_q.items():
        if bones and b not in bones: continue
        dt = stagger(b) if stagger else 0.0
        ev.append((t + dt, b, q))
    return ev
OPEN, FIST_, RELAX, PT, PEEL_, HOLD_ = full('OPEN'), full('FIST'), full('RELAX'), full('PINCH_TEAR'), full('PEEL'), full('HOLD')
close_st = lambda b: {5: 0.0, 4: 0.05, 3: 0.10, 2: 0.15, 1: 0.24}.get(finger_of(b), 0.0)
open_st = lambda b: {1: 0.0, 2: 0.04, 3: 0.08, 4: 0.12, 5: 0.16}.get(finger_of(b), 0.0)
# GRASP: open -> fist -> open
ev = pose_events(0, OPEN) + pose_events(0.55, FIST_, close_st) + pose_events(1.35, FIST_) + pose_events(1.9, OPEN, open_st) + pose_events(2.6, OPEN)
clip_from_track('GRASP', ev)
# FINGER_WAVE: each finger curls in turn from RELAX
ev = pose_events(0, RELAX) + pose_events(3.0, RELAX)
for i, f in enumerate([2, 3, 4, 5, 1]):
    fb = [b for b in BONES if finger_of(b) == f]
    t0 = 0.25 + i * 0.32
    ev += pose_events(t0, RELAX, bones=fb) + pose_events(t0 + 0.3, FIST_, bones=fb) + pose_events(t0 + 0.68, RELAX, bones=fb)
clip_from_track('FINGER_WAVE', ev)
# TEAR_ACTION: approach open -> key pinch -> wrist flexes down (tearing) -> hold
wr = lambda z, y=0: eul(0, y, z)
ev = pose_events(0, OPEN) + pose_events(0.55, PT, close_st) + [(0.7, 'wrist.R', wr(-8)), (0.0, 'wrist.R', wr(0)), (1.55, 'wrist.R', wr(32, 6)), (2.2, 'wrist.R', wr(30, 6))] + pose_events(2.2, PT)
clip_from_track('TEAR_ACTION', [e for e in ev if not (e[1] == 'wrist.R' and e[2] == PT['wrist.R'] and e[0] == 2.2)])
# PEEL_ACTION: tip pinch the tab -> wrist extends up while forearm rolls (peel back)
tw = lambda y: eul(0, y, 0)
ev = pose_events(0, OPEN) + pose_events(0.6, PEEL_, close_st) + [(0.0, 'wrist.R', wr(0)), (0.75, 'wrist.R', wr(6)), (1.8, 'wrist.R', wr(-30)), (2.4, 'wrist.R', wr(-28)),
      (0.0, 'lowerarm02.R', tw(0)), (0.8, 'lowerarm02.R', tw(0)), (1.8, 'lowerarm02.R', tw(-18)), (2.4, 'lowerarm02.R', tw(-18))]
ev += [e for e in pose_events(2.4, PEEL_) if e[1] not in ('wrist.R', 'lowerarm02.R')]
clip_from_track('PEEL_ACTION', ev)
# TWIST: hold product and turn left / right (forearm pronation-supination)
ev = [e for e in pose_events(0, HOLD_) + pose_events(3.2, HOLD_) if e[1] != 'lowerarm02.R']
ev += [(0, 'lowerarm02.R', tw(0)), (0.8, 'lowerarm02.R', tw(28)), (2.4, 'lowerarm02.R', tw(-28)), (3.2, 'lowerarm02.R', tw(0))]
clip_from_track('TWIST', ev)
def write_clip(arm, side, name, tr):
    act = bpy.data.actions.new(name); act.use_fake_user = True
    arm.animation_data.action = act
    for b, keys in tr.items():
        bn = b if side == 'R' else b.replace('.R', '.L')
        pb = arm.pose.bones[bn]; prev = None
        for t, q in keys:
            q = Quaternion(q)
            if side == 'L': q = Quaternion(mirror_q(list(q)))
            if prev is not None and prev.dot(q) < 0: q = -q
            pb.rotation_quaternion = q; pb.keyframe_insert('rotation_quaternion', frame=1 + round(t * FPS)); prev = q
    tr_ = arm.animation_data.nla_tracks.new(); tr_.name = name; tr_.strips.new(name, 1, act); tr_.mute = True
    arm.animation_data.action = None
for side, arm in (('R', armR), ('L', armL)):
    for name, tr in CLIPS.items(): write_clip(arm, side, name, tr)
    for pb in arm.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0)
json.dump({k: {b: [[t, list(q)] for t, q in v] for b, v in tr.items()} for k, tr in CLIPS.items()}, open(OUT + '/hand_clips_R.json', 'w'))
print('clips', list(CLIPS))

# ---------- animator controls (blend only, non-deform, not exported) ----------
wgt = bpy.data.meshes.new('WGT_ring'); import bmesh as _bm
bmw = _bm.new(); _bm.ops.create_circle(bmw, cap_ends=False, radius=1.0, segments=24); bmw.to_mesh(wgt); bmw.free()
wo = bpy.data.objects.new('WGT_ring', wgt)
wc = bpy.data.collections.new('Widgets'); sc.collection.children.link(wc); wc.objects.link(wo); wc.hide_render = True; wc.hide_viewport = True
FACT = {1: (0.55, 1.0, 1.0), 2: (0.85, 1.0, 0.6), 3: (0.85, 1.0, 0.6), 4: (0.85, 1.0, 0.6), 5: (0.85, 1.0, 0.6)}
def tcon(pb, ctrl_name, arm, src_axis, dst_axis, k, name):
    c = pb.constraints.new('TRANSFORM'); c.name = name; c.target = arm; c.subtarget = ctrl_name
    c.map_from = 'ROTATION'; c.map_to = 'ROTATION'; c.use_motion_extrapolate = True
    c.target_space = 'LOCAL'; c.owner_space = 'LOCAL'; c.mix_mode_rot = 'ADD'
    for a in 'xyz':
        setattr(c, f'from_min_{a}_rot', 0.0); setattr(c, f'from_max_{a}_rot', 0.0)
        setattr(c, f'to_min_{a}_rot', 0.0); setattr(c, f'to_max_{a}_rot', 0.0)
    setattr(c, f'from_min_{src_axis}_rot', math.radians(-90)); setattr(c, f'from_max_{src_axis}_rot', math.radians(90))
    setattr(c, f'map_to_{dst_axis}_from', src_axis.upper())
    setattr(c, f'to_min_{dst_axis}_rot', math.radians(-90 * k)); setattr(c, f'to_max_{dst_axis}_rot', math.radians(90 * k))
for side, arm in (('R', armR), ('L', armL)):
    bpy.ops.object.select_all(action='DESELECT'); arm.select_set(True); bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode='EDIT'); eb = arm.data.edit_bones
    up = Vector((0, 0, 1))
    for f in range(1, 6):
        b1 = eb[f'finger{f}-1.{side}']; d = (b1.tail - b1.head).normalized()
        c = eb.new(f'CTRL_finger{f}.{side}'); c.head = b1.head + up * 0.022; c.tail = c.head + d * 0.02; c.roll = b1.roll
        c.align_roll(b1.z_axis); c.parent = eb[f'wrist.{side}']; c.use_deform = False
    w = eb[f'wrist.{side}']
    c = eb.new(f'CTRL_fist.{side}'); c.head = w.head + Vector((0, 0.06, 0.05)); c.tail = c.head + Vector((0, 0.03, 0)); c.align_roll(eb[f'finger3-1.{side}'].z_axis); c.parent = w; c.use_deform = False
    bpy.ops.object.mode_set(mode='OBJECT')
    PBc = arm.pose.bones
    for f in range(1, 6):
        ctrl = f'CTRL_finger{f}.{side}'; PBc[ctrl].custom_shape = wo; PBc[ctrl].custom_shape_scale_xyz = (0.008, 0.008, 0.008)
        for j in (1, 2, 3):
            pb = PBc[f'finger{f}-{j}.{side}']
            tcon(pb, ctrl, arm, 'x', 'x', FACT[f][j - 1], 'curl')
            if f > 1: tcon(pb, f'CTRL_fist.{side}', arm, 'x', 'x', FACT[f][j - 1], 'fist')
        tcon(PBc[f'finger{f}-1.{side}'], ctrl, arm, 'z', 'z', 1.0, 'spread')
    PBc[f'CTRL_fist.{side}'].custom_shape = wo; PBc[f'CTRL_fist.{side}'].custom_shape_scale_xyz = (0.02, 0.02, 0.02)
    coll = arm.data.collections.new('Controls')
    for pb in PBc:
        if pb.name.startswith('CTRL_'):
            coll.assign(pb.bone); pb.rotation_mode = 'XYZ'; pb.lock_location = (True, True, True)
    arm.show_in_front = True
print('controls added')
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
                          export_skins=True, export_animations=True, export_animation_mode='NLA_TRACKS', export_def_bones=True,
                          export_image_format='AUTO', export_yup=True, export_apply=False)
print('exported')
