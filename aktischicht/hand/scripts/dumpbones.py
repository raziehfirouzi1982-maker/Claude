import bpy,json
bpy.ops.wm.open_mainfile(filepath="/home/claude/work/hand/hand_A.blend")
B=bpy.data.objects['HandRig_R'].data.bones
d={b.name:{'h':list(b.head_local),'t':list(b.tail_local),'x':list(b.matrix_local.col[0][:3]),'z':list(b.matrix_local.col[2][:3])} for b in B}
json.dump(d,open('/home/claude/work/hand/bones_R.json','w'),indent=0)
for n in ['finger2-1.R','finger2-2.R','finger2-3.R','finger1-1.R','finger1-2.R','finger1-3.R','metacarpal2.R','wrist.R']: print(n,[round(v,4) for v in d[n]['h']],[round(v,4) for v in d[n]['t']],[round(v,2) for v in d[n]['z']])
