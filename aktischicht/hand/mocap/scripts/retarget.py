import bpy, json, sys, math, numpy as np
from mathutils import Matrix, Vector, Quaternion
args = sys.argv[sys.argv.index('--') + 1:]
OUT = args[0]; CLIPS = args[1:]   # pairs name=path
bpy.ops.wm.open_mainfile(filepath='/home/claude/work/track/hand_longarm.blend')
sc = bpy.context.scene
for a in ('R', 'L'):
    arm = bpy.data.objects['HandRig_' + a]
    for pb in arm.pose.bones:
        for c in list(pb.constraints): pb.constraints.remove(c)
    if arm.animation_data:
        for t in list(arm.animation_data.nla_tracks): arm.animation_data.nla_tracks.remove(t)
for o in list(bpy.data.objects):
    if o.type == 'ARMATURE':
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.mode_set(mode='EDIT')
        for eb in list(o.data.edit_bones):
            if eb.name.startswith('CTRL_'): o.data.edit_bones.remove(eb)
        bpy.ops.object.mode_set(mode='OBJECT')
for a in list(bpy.data.actions): bpy.data.actions.remove(a)
MAP = {'finger1-1': (1, 2), 'finger1-2': (2, 3), 'finger1-3': (3, 4)}
for f, b in zip(range(2, 6), [5, 9, 13, 17]):
    MAP[f'finger{f}-1'] = (b, b + 1); MAP[f'finger{f}-2'] = (b + 1, b + 2); MAP[f'finger{f}-3'] = (b + 2, b + 3)
ENTRY = {'L': Vector((-1, 0.1, 0.3)).normalized(), 'R': Vector((0.15, -1, 0.3)).normalized()}
def solve(arm, S, wrist, shape):
    B = arm.data.bones; P = [Vector(p) for p in shape]
    y = (P[9] - P[0]).normalized(); xr = (P[17] - P[5]) if S == 'R' else (P[5] - P[17])
    x = (xr - y * xr.dot(y)).normalized(); z = x.cross(y)
    Hw = Matrix((x, y, z)).transposed()
    dF = (-y * 0.55 + ENTRY[S] * 0.45).normalized()
    if dF.angle(-y) > math.radians(55):
        dF = (-y).slerp(dF, math.radians(55) / dF.angle(-y)) if hasattr(Vector, 'slerp') else dF
    yA = -dF; zA = (z - yA * z.dot(yA)).normalized(); xA = yA.cross(zA)
    Rarm = Matrix((xA, yA, zA)).transposed()
    A = Matrix.Translation(Vector(wrist)) @ Rarm.to_4x4()
    rot = {}
    Mrest = {b.name: b.matrix_local.to_3x3() for b in B}
    wn = 'wrist.' + S
    Rw = Mrest[wn].inverted() @ Rarm.inverted() @ Hw @ Mrest[wn]
    rot[wn] = Rw.to_quaternion()
    M = {}
    Ainv = Rarm.inverted()
    def posed(bn):
        if bn in M: return M[bn]
        b = B[bn]
        if b.parent is None or bn.startswith('lowerarm'):
            M[bn] = Mrest[bn] @ rot.get(bn, Quaternion()).to_matrix(); return M[bn]
        par = posed(b.parent.name)
        rel = Mrest[b.parent.name].inverted() @ Mrest[bn]
        M0 = par @ rel
        key = bn.split('.')[0]
        if key in MAP:
            i, j = MAP[key]; t = (Ainv @ (P[j] - P[i])).normalized()
            q = M0.col[1].normalized().rotation_difference(t)
            Rb = M0.inverted() @ q.to_matrix() @ M0
            rot[bn] = Rb.to_quaternion()
        M[bn] = M0 @ rot.get(bn, Quaternion()).to_matrix(); return M[bn]
    for b in B: posed(b.name)
    if z.z > 0.25:   # dorsal view: depth-ambiguous finger flexion is over-estimated
        k = min(1.0, (z.z - 0.25) / 0.35) * 0.5
        for bn in list(rot):
            if bn.startswith(('finger2', 'finger3', 'finger4', 'finger5')) and not bn.endswith('-1.' + S):
                rot[bn] = Quaternion().slerp(rot[bn], 1 - k)
    return A, rot
POSES = json.load(open('/home/claude/work/out2/hand_poses.json'))
def solve_ov(arm, S, o):
    yaw, pit, rol = map(math.radians, (o['yaw'], o['pitch'], o['roll']))
    y = Vector((math.cos(yaw) * math.cos(pit), math.sin(yaw) * math.cos(pit), math.sin(pit)))
    up = Vector((0, 0, 1)); x = y.cross(up).normalized()
    z = x.cross(y).normalized()
    Hw = Matrix((x, y, z)).transposed() @ Matrix.Rotation(rol, 3, 'Y')
    if S == 'L':
        pass
    dF = (-y * 0.55 + ENTRY[S] * 0.45).normalized(); yA = -dF; zA = (Hw.col[2] - yA * Hw.col[2].dot(yA)).normalized(); xA = yA.cross(zA)
    Rarm = Matrix((xA, yA, zA)).transposed()
    A = Matrix.Translation(Vector(o['wrist'])) @ Rarm.to_4x4()
    B = arm.data.bones; wn = 'wrist.' + S; Mr = B[wn].matrix_local.to_3x3()
    rot = {bn: Quaternion(q) for bn, q in POSES[S][o['pose']].items() if not bn.startswith(('wrist', 'lowerarm'))}
    rot[wn] = (Mr.inverted() @ Rarm.inverted() @ Hw @ Mr).to_quaternion()
    return A, rot
def blend(sa, sb, w):
    A1, r1 = sa; A2, r2 = sb
    l1, q1, _ = A1.decompose(); l2, q2, _ = A2.decompose()
    A = Matrix.Translation(l1.lerp(l2, w)) @ q1.slerp(q2, w).to_matrix().to_4x4()
    r = {}
    for k in set(r1) | set(r2):
        a = r1.get(k, Quaternion()); b = r2.get(k, Quaternion())
        if a.dot(b) < 0: b = -b
        r[k] = a.slerp(b, w)
    return A, r
FLAT = {('REF03', 'L'): (0.7, 28)}
for spec in CLIPS:
    name, path = spec.split('=')
    D = json.load(open(path)); N = D['N']; fps = D['fps']
    for S in ('R', 'L'):
        arm = bpy.data.objects['HandRig_' + S]; arm.animation_data_create()
        act = bpy.data.actions.new(name); act.use_fake_user = True; arm.animation_data.action = act
        for pb in arm.pose.bones: pb.rotation_mode = 'QUATERNION'
        arm.rotation_mode = 'QUATERNION'
        prevq = {}
        for i in range(N):
            A, rot = solve(arm, S, D[S]['wrist'][i], D[S]['shape'][i])
            w = D[S]['w'][i]
            if w > 0 and D[S]['ov'][i]: A, rot = blend((A, rot), solve_ov(arm, S, D[S]['ov'][i]), w)
            if (name, S) in FLAT:
                kf, wmax = FLAT[(name, S)]
                for bn in list(rot):
                    if bn.startswith(('finger2', 'finger3', 'finger4', 'finger5')):
                        rot[bn] = Quaternion().slerp(rot[bn], 1 - kf * (0.5 if '-1.' in bn else 1.0))
                wn = 'wrist.' + S
                ang = rot[wn].angle
                if ang > math.radians(wmax):
                    rot[wn] = Quaternion().slerp(rot[wn], math.radians(wmax) / ang)
            fr = 1 + i
            arm.matrix_world = A
            q = arm.rotation_quaternion.copy()
            if 'obj' in prevq and prevq['obj'].dot(q) < 0: q.negate()
            arm.rotation_quaternion = q; prevq['obj'] = q.copy()
            arm.keyframe_insert('location', frame=fr); arm.keyframe_insert('rotation_quaternion', frame=fr)
            for bn, qq in rot.items():
                pb = arm.pose.bones[bn]
                if bn in prevq and prevq[bn].dot(qq) < 0: qq = -qq
                pb.rotation_quaternion = qq; prevq[bn] = qq.copy()
                pb.keyframe_insert('rotation_quaternion', frame=fr)
        tr = arm.animation_data.nla_tracks.new(); tr.name = name; tr.strips.new(name, 1, act); tr.mute = True
        arm.animation_data.action = None
    print('clip', name, N)
sc.render.fps = 30
bpy.ops.wm.save_as_mainfile(filepath=OUT + '.blend')
# GLB (game materials are not in this blend: reuse previous GLB materials by exporting with current Cycles mats is fine for preview)
for n in ('Hand_R', 'Hand_L'):
    me = bpy.data.objects[n].data
    if 'UVMap' in me.uv_layers: me.uv_layers.remove(me.uv_layers['UVMap'])
bpy.ops.object.select_all(action='DESELECT')
for n in ('Hand_R', 'Hand_L', 'Nails_R', 'Nails_L', 'HandRig_R', 'HandRig_L'): bpy.data.objects[n].select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT + '.glb', export_format='GLB', use_selection=True, export_skins=True, export_animations=True,
                          export_animation_mode='NLA_TRACKS', export_def_bones=True, export_yup=True, export_image_format='JPEG')
print('done')
