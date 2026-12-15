import bpy, json, sys, math, numpy as np
from mathutils import Matrix, Vector, Quaternion
from scipy.spatial.transform import Rotation as Rot, Slerp
args = sys.argv[sys.argv.index('--') + 1:]
OUT = args[0]; CLIPS = args[1:]
bpy.ops.wm.open_mainfile(filepath='/home/claude/work/fit3/hand_longarm.blend')
for a in ('R', 'L'):
    arm = bpy.data.objects['HandRig_' + a]
    for pb in arm.pose.bones:
        for c in list(pb.constraints): pb.constraints.remove(c)
    if arm.animation_data:
        for t in list(arm.animation_data.nla_tracks): arm.animation_data.nla_tracks.remove(t)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode='EDIT')
    for eb in list(arm.data.edit_bones):
        if eb.name.startswith('CTRL_'): arm.data.edit_bones.remove(eb)
    bpy.ops.object.mode_set(mode='OBJECT')
for a in list(bpy.data.actions): bpy.data.actions.remove(a)
def axm(ax, a):
    return Matrix.Rotation(a, 3, ax)
def fill(x, ok):
    N = len(x); idx = np.arange(N); okI = idx[ok]
    if len(okI) == 0: return x
    y = x.copy()
    for c in range(3, x.shape[1]): y[:, c] = np.interp(idx, okI, x[okI, c])
    rots = Rot.from_rotvec(x[okI, :3])
    if len(okI) > 1:
        sl = Slerp(okI, rots); t = np.clip(idx, okI[0], okI[-1]); y[:, :3] = sl(t).as_rotvec()
    else: y[:, :3] = x[okI[0], :3]
    return y
def smooth(x, sig):
    from scipy.ndimage import gaussian_filter1d
    y = x.copy(); y[:, 3:] = gaussian_filter1d(x[:, 3:], sig, axis=0)
    q = Rot.from_rotvec(x[:, :3]).as_quat()
    for i in range(1, len(q)):
        if q[i] @ q[i - 1] < 0: q[i] = -q[i]
    q = gaussian_filter1d(q, sig, axis=0); y[:, :3] = Rot.from_quat(q / np.linalg.norm(q, axis=1)[:, None]).as_rotvec()
    return y
for spec in CLIPS:
    name, path = spec.split('=')
    D = json.load(open(path)); N = D['N']; JD = D['JD']; W, H, f = D['W'], D['H'], D['f']
    vid = name[-2:]
    for S in ('R', 'L'):
        arm = bpy.data.objects['HandRig_' + S]; arm.animation_data_create()
        act = bpy.data.actions.new(name); act.use_fake_user = True; arm.animation_data.action = act
        for pb in arm.pose.bones: pb.rotation_mode = 'QUATERNION'
        arm.rotation_mode = 'QUATERNION'
        x = np.array(D[S]['x']); ok = np.array(D[S]['ok']); sc = D[S]['scale']
        if 'override' in D[S]:
            for i, xo in D[S]['override'].items(): x[int(i)] = xo; ok[int(i)] = True
        NR = D['NR']; sg = 1.0 if S == 'R' else -1.0
        B = arm.data.bones; Mla = B['lowerarm02.' + S].matrix_local.to_3x3()
        prevq = {}
        for i in range(N):
            xi = x[i]; t = Vector(xi[3:6]); Rf = Matrix(Rot.from_rotvec(xi[:3]).as_matrix().tolist())
            Rarm = Rf @ Mla.inverted()
            arm.matrix_world = Matrix.Translation(t) @ Rarm.to_4x4() @ Matrix.Diagonal((sc, sc, sc, 1))
            q = arm.matrix_world.to_quaternion()
            if 'obj' in prevq and prevq['obj'].dot(q) < 0: q.negate()
            arm.rotation_quaternion = q; prevq['obj'] = q.copy()
            arm.keyframe_insert('location', frame=1 + i); arm.keyframe_insert('rotation_quaternion', frame=1 + i); arm.keyframe_insert('scale', frame=1 + i)
            rot = {'wrist.' + S: (axm('Z', sg * xi[6]) @ axm('X', xi[7])).to_quaternion()}
            for (b, ax), a in zip(JD, xi[NR:]):
                k = b + '.' + S; rot[k] = (rot[k].to_matrix() @ axm(ax, a)).to_quaternion() if k in rot else axm(ax, a).to_quaternion()
            for bn, qq in rot.items():
                pb = arm.pose.bones[bn]
                if bn in prevq and prevq[bn].dot(qq) < 0: qq = -qq
                pb.rotation_quaternion = qq; prevq[bn] = qq.copy(); pb.keyframe_insert('rotation_quaternion', frame=1 + i)
        tr = arm.animation_data.nla_tracks.new(); tr.name = name; tr.strips.new(name, 1, act); tr.mute = True
        arm.animation_data.action = None
    print('clip', name, N)
bpy.context.scene.render.fps = 30
bpy.ops.wm.save_as_mainfile(filepath=OUT + '.blend')
for n in ('Hand_R', 'Hand_L'):
    me = bpy.data.objects[n].data
    if 'UVMap' in me.uv_layers: me.uv_layers.remove(me.uv_layers['UVMap'])
bpy.ops.object.select_all(action='DESELECT')
for n in ('Hand_R', 'Hand_L', 'Nails_R', 'Nails_L', 'HandRig_R', 'HandRig_L'): bpy.data.objects[n].select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT + '.glb', export_format='GLB', use_selection=True, export_skins=True, export_animations=True,
                          export_animation_mode='NLA_TRACKS', export_def_bones=True, export_yup=True, export_image_format='JPEG')
print('done')
