import bpy, json
bpy.ops.wm.open_mainfile(filepath='/home/claude/work/track/hand_longarm.blend')
out = {}
for S in 'RL':
    arm = bpy.data.objects['HandRig_' + S]
    out[S] = {b.name: {'parent': b.parent.name if b.parent else None, 'M': [list(r) for r in b.matrix_local], 'len': b.length,
                       'tail': list(b.tail_local)} for b in arm.data.bones}
    out[S + '_obj'] = [list(r) for r in arm.matrix_world]
json.dump(out, open('rig.json', 'w'), indent=0)
print({k: len(v) for k, v in out.items()})
print([b for b in out['R']])
