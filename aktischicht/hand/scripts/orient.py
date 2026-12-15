import bpy,numpy as np
from mathutils import Matrix,Vector
bpy.ops.wm.open_mainfile(filepath="/home/claude/work/hand/hand_raw.blend")
for S in 'RL':
    arm=bpy.data.objects['HandRig_'+S]; ob=bpy.data.objects['Hand_'+S]; B=arm.data.bones
    w=B['wrist.'+S].head_local.copy(); m=B['finger3-1.'+S].head_local
    a=B['finger2-1.'+S].head_local; b=B['finger5-1.'+S].head_local
    y=(m-w).normalized(); x=(a-b); x=-x if S=='R' else x
    x=(x-y*x.dot(y)).normalized(); z=x.cross(y)
    R=Matrix((x,y,z)).to_4x4()  # rows -> world to local
    M=R@Matrix.Translation(-w)
    arm.matrix_world=M
    bpy.ops.object.select_all(action='DESELECT'); arm.select_set(True); ob.select_set(True); bpy.context.view_layer.objects.active=arm
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    tip=B['finger3-3.'+S].tail_local; print(S,"wrist->mid tip cm",round(tip.length*100,1),"palm width cm",round((B['finger2-1.'+S].head_local-B['finger5-1.'+S].head_local).length*100,1),"thumb tip",B['finger1-3.'+S].tail_local)
    co=np.array([v.co[:] for v in ob.data.vertices]); print(" bbox",co.min(0).round(3),co.max(0).round(3))
bpy.ops.wm.save_as_mainfile(filepath="/home/claude/work/hand/hand_o.blend")
