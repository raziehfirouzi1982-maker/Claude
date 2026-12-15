# Build named hand poses (FK + IK solve), store as quaternions per bone -> poses.json
import bpy, json, math, numpy as np
from mathutils import Vector, Euler, Matrix
bpy.ops.wm.open_mainfile(filepath="/home/claude/work/hand/hand_B.blend")
arm = bpy.data.objects['HandRig_R']; S = 'R'
bpy.context.view_layer.objects.active = arm
dg = bpy.context.evaluated_depsgraph_get
PB = arm.pose.bones
def reset():
    for pb in PB:
        pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = (1, 0, 0, 0)
def fk(d):
    for k, (x, y, z) in d.items():
        pb = PB[k + '.R']; pb.rotation_mode = 'QUATERNION'
        pb.rotation_quaternion = Euler((math.radians(x), math.radians(y), math.radians(z)), 'XYZ').to_quaternion()
    bpy.context.view_layer.update()
def tip(b):  # world tail
    return arm.matrix_world @ PB[b].tail
def head(b): return arm.matrix_world @ PB[b].head
def spread_fix(amount):
    # bring fingers 2..5 closer together by rotating MCP about Z (sign found numerically)
    mid = (tip('finger3-3.R') - head('finger3-1.R')).normalized()
    for f, a in [(2, amount), (4, amount), (5, amount * 1.3)]:
        pb = PB[f'finger{f}-1.R']; q0 = pb.rotation_quaternion.copy(); best = None
        for sgn in (1, -1):
            pb.rotation_quaternion = q0 @ Euler((0, 0, math.radians(a * sgn)), 'XYZ').to_quaternion(); bpy.context.view_layer.update()
            dist = (tip(f'finger{f}-3.R') - tip('finger3-3.R')).length
            if best is None or dist < best[0]: best = (dist, sgn)
        pb.rotation_quaternion = q0 @ Euler((0, 0, math.radians(a * best[1])), 'XYZ').to_quaternion()
    bpy.context.view_layer.update()
def ik_thumb(target, iters=1):
    # solve thumb chain with IK to place thumb pad (near tip) at target
    emp = bpy.data.objects.new('tgt', None); bpy.context.scene.collection.objects.link(emp); emp.location = target
    pb = PB['finger1-3.R']; c = pb.constraints.new('IK'); c.target = emp; c.chain_count = 3; c.use_tail = True
    for n, locks in [('finger1-3.R', (False, True, True)), ('finger1-2.R', (False, True, False)), ('finger1-1.R', (False, False, False))]:
        p = PB[n]; p.lock_ik_x, p.lock_ik_y, p.lock_ik_z = locks
    PB['finger1-2.R'].use_ik_limit_z = True; PB['finger1-2.R'].ik_min_z = math.radians(-15); PB['finger1-2.R'].ik_max_z = math.radians(15)
    bpy.context.view_layer.update()
    # bake visual transform
    names = ['finger1-1.R', 'finger1-2.R', 'finger1-3.R']
    loc = {n: arm.convert_space(pose_bone=PB[n], matrix=PB[n].matrix.copy(), from_space='POSE', to_space='LOCAL') for n in names}
    pb.constraints.remove(c); bpy.data.objects.remove(emp)
    for n in names: PB[n].rotation_quaternion = loc[n].to_quaternion()
    bpy.context.view_layer.update()
    print('thumb err mm', round((tip('finger1-3.R') - Vector(target)).length * 1000, 1))
def pad(b, off_palm=0.006, frac=0.75):
    # point on palm side of a finger segment (pad surface approx)
    h = head(b); t = tip(b); ax = (t - h).normalized()
    m = arm.matrix_world @ PB[b].matrix
    zb = Vector(m.col[2][:3]).normalized()  # +Z bone = palm side for fingers 2..5
    return h + (t - h) * frac + zb * off_palm, zb, ax
def grab():
    return {p.name: list(p.rotation_quaternion) for p in PB if p.rotation_quaternion != Euler().to_quaternion() or True}

POSES = {}
# 1) RELAX: natural resting cascade
reset()
fk({'finger2-1': (14, 0, 0), 'finger2-2': (20, 0, 0), 'finger2-3': (10, 0, 0),
    'finger3-1': (18, 0, 0), 'finger3-2': (26, 0, 0), 'finger3-3': (12, 0, 0),
    'finger4-1': (22, 0, 0), 'finger4-2': (32, 0, 0), 'finger4-3': (14, 0, 0),
    'finger5-1': (26, 0, 0), 'finger5-2': (36, 0, 0), 'finger5-3': (16, 0, 0),
    'finger1-1': (-8, 0, 14), 'finger1-2': (6, 0, 0), 'finger1-3': (10, 0, 0)})
spread_fix(5)
POSES['RELAX'] = grab()
# 2) OPEN: flat open hand (reaching toward pouch)
reset()
fk({'finger2-1': (4, 0, 0), 'finger2-2': (6, 0, 0), 'finger2-3': (3, 0, 0), 'finger3-1': (5, 0, 0), 'finger3-2': (8, 0, 0), 'finger3-3': (4, 0, 0),
    'finger4-1': (7, 0, 0), 'finger4-2': (10, 0, 0), 'finger4-3': (5, 0, 0), 'finger5-1': (9, 0, 0), 'finger5-2': (12, 0, 0), 'finger5-3': (6, 0, 0),
    'finger1-1': (-14, 0, 18), 'finger1-2': (0, 0, 0), 'finger1-3': (4, 0, 0)})
spread_fix(3)
POSES['OPEN'] = grab()
# 3) PINCH_TEAR: lateral (key) pinch - thumb pad presses on radial side of index middle phalanx; other fingers curled
reset()
fk({'finger2-1': (38, 0, 0), 'finger2-2': (62, 0, 0), 'finger2-3': (28, 0, 0),
    'finger3-1': (55, 0, 0), 'finger3-2': (78, 0, 0), 'finger3-3': (38, 0, 0),
    'finger4-1': (60, 0, 0), 'finger4-2': (82, 0, 0), 'finger4-3': (40, 0, 0),
    'finger5-1': (64, 0, 0), 'finger5-2': (84, 0, 0), 'finger5-3': (42, 0, 0)})
spread_fix(4)
h = head('finger2-2.R'); t = tip('finger2-2.R'); ax = (t - h).normalized()
m = arm.matrix_world @ PB['finger2-2.R'].matrix; xb = Vector(m.col[0][:3]).normalized()
# radial side = side toward thumb (choose sign pointing toward thumb base)
thumb_base = head('finger1-2.R'); side = xb if (thumb_base - h).dot(xb) > 0 else -xb
target = h + (t - h) * 0.55 + side * 0.0095
ik_thumb(target)
POSES['PINCH_TEAR'] = grab()
# 4) PEEL: tip-to-tip pinch thumb + index (lid tab), others half curled
reset()
fk({'finger2-1': (34, 0, 0), 'finger2-2': (46, 0, 0), 'finger2-3': (22, 0, 0),
    'finger3-1': (38, 0, 0), 'finger3-2': (55, 0, 0), 'finger3-3': (26, 0, 0),
    'finger4-1': (44, 0, 0), 'finger4-2': (60, 0, 0), 'finger4-3': (28, 0, 0),
    'finger5-1': (50, 0, 0), 'finger5-2': (64, 0, 0), 'finger5-3': (30, 0, 0)})
spread_fix(4)
p, zb, ax = pad('finger2-3.R', 0.0095, 0.62)
ik_thumb(p)
POSES['PEEL'] = grab()
# 5) HOLD: hold flat product by its edge - fingers under (straight-ish), thumb on top surface
reset()
fk({'finger2-1': (32, 0, 0), 'finger2-2': (22, 0, 0), 'finger2-3': (8, 0, 0),
    'finger3-1': (36, 0, 0), 'finger3-2': (26, 0, 0), 'finger3-3': (10, 0, 0),
    'finger4-1': (40, 0, 0), 'finger4-2': (32, 0, 0), 'finger4-3': (12, 0, 0),
    'finger5-1': (46, 0, 0), 'finger5-2': (38, 0, 0), 'finger5-3': (14, 0, 0)})
spread_fix(2)
a2, zb2, _ = pad('finger2-2.R', 0.0, 0.5); a3, zb3, _ = pad('finger3-2.R', 0.0, 0.5)
mid = (a2 + a3) / 2; zb = (zb2 + zb3).normalized()
target = mid + zb * (0.0068 + 0.0062 + 0.0075)   # finger pad + product 6mm + thumb pad
ik_thumb(target)
POSES['HOLD'] = grab()
# 6) FIST: full grip, thumb wrapped over index+middle middle phalanges
reset()
fk({'finger2-1': (72, 0, 0), 'finger2-2': (95, 0, 0), 'finger2-3': (50, 0, 0),
    'finger3-1': (76, 0, 0), 'finger3-2': (98, 0, 0), 'finger3-3': (52, 0, 0),
    'finger4-1': (80, 0, 0), 'finger4-2': (100, 0, 0), 'finger4-3': (52, 0, 0),
    'finger5-1': (84, 0, 0), 'finger5-2': (100, 0, 0), 'finger5-3': (50, 0, 0)})
spread_fix(3)
a2 = head('finger2-2.R').lerp(tip('finger2-2.R'), 0.55); a3 = head('finger3-2.R').lerp(tip('finger3-2.R'), 0.4)
m2 = arm.matrix_world @ PB['finger2-2.R'].matrix; zb = Vector(m2.col[2][:3]).normalized()
ik_thumb((a2 * 0.6 + a3 * 0.4) - zb * 0.016)
POSES['FIST'] = grab()
# axis probes (sign conventions for wrist flex and forearm twist), written for export.py
reset(); bpy.context.view_layer.update()
t0 = tip('finger3-3.R').copy()
probe = {}
for ax_i, ax in enumerate('XYZ'):
    for sg in (1, -1):
        e = [0, 0, 0]; e[ax_i] = math.radians(20 * sg)
        PB['wrist.R'].rotation_quaternion = Euler(e, 'XYZ').to_quaternion(); bpy.context.view_layer.update()
        probe[f'wrist_{ax}{sg}'] = list(tip('finger3-3.R') - t0)
PB['wrist.R'].rotation_quaternion = (1, 0, 0, 0)
for ax_i, ax in enumerate('XYZ'):
    e = [0, 0, 0]; e[ax_i] = math.radians(20)
    PB['lowerarm02.R'].rotation_quaternion = Euler(e, 'XYZ').to_quaternion(); bpy.context.view_layer.update()
    probe[f'twist_{ax}'] = list(tip('finger1-3.R') - t0)
PB['lowerarm02.R'].rotation_quaternion = (1, 0, 0, 0)
json.dump(probe, open('/home/claude/work/hand/axis_probe.json', 'w'), indent=0)
reset()
json.dump(POSES, open('/home/claude/work/hand/poses_R.json', 'w'), indent=0)
# store as actions (one action per pose, single key at frame 1)
for name, q in POSES.items():
    act = bpy.data.actions.new('Hand_' + name); act.use_fake_user = True
    arm.animation_data_create(); arm.animation_data.action = act
    for bn, quat in q.items():
        PB[bn].rotation_quaternion = quat
        PB[bn].keyframe_insert('rotation_quaternion', frame=1)
arm.animation_data.action = None; reset()
bpy.ops.wm.save_as_mainfile(filepath="/home/claude/work/hand/hand_C.blend")
print('poses', list(POSES))
