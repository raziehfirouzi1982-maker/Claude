import bpy,sys,json,math
sys.path.insert(0,'/home/claude/work/hand')
from scene import studio,camera
from mathutils import Vector,Euler
a=sys.argv[sys.argv.index('--')+1:]; pose=a[0]; view=a[1]; out=a[2]; spp=int(a[3]); res=int(a[4])
bpy.ops.wm.open_mainfile(filepath="/home/claude/work/out/hand_rigged.blend")
sc=bpy.context.scene
P=json.load(open('/home/claude/work/out/hand_poses.json'))
R=bpy.data.objects['HandRig_R']; L=bpy.data.objects['HandRig_L']
for arm,side in ((R,'R'),(L,'L')):
    arm.location=(0,0,0)
    if arm.animation_data:
        for t in arm.animation_data.nla_tracks: t.mute=True
    for bn,q in P[side][pose].items(): arm.pose.bones[bn].rotation_mode='QUATERNION'; arm.pose.bones[bn].rotation_quaternion=q
for o in ('Hand_L','Nails_L'): bpy.data.objects[o].hide_render=True
bs=bpy.data.objects['Hand_R'].data.materials[0].node_tree.nodes['Principled BSDF']; bs.inputs['Sheen Weight'].default_value=0.0
studio(sc)
sc.cycles.samples=spp; sc.cycles.use_denoising=True; sc.render.resolution_x=res; sc.render.resolution_y=int(res*2/3)
V={'q34':((0,0.09,-0.01),(-0.75,-0.35,0.55),0.42,85),
   'q34b':((0,0.09,-0.01),(-0.9,0.45,-0.1),0.42,85),
   'dorsal':((0,0.08,0),(-0.3,-0.6,0.75),0.46,85),
   'palm':((0.0,0.08,-0.02),(-0.25,-0.2,-1),0.42,85),
   'pinch':((-0.03,0.13,-0.03),(-0.8,0.2,0.4),0.24,100),
   'macro':((0,0,0),(-0.45,-0.1,0.9),0.13,100)}
t,d,dist,lens=V[view]
import numpy as np
bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get()
e=bpy.data.objects['Hand_R'].evaluated_get(dg); co=np.array([v.co[:] for v in e.data.vertices])
co=co[co[:,1]>(-0.03 if view!='macro' else 0.12)]
if view=='macro':
    co=co[co[:,1]>np.percentile(co[:,1],40)]
c=(co.min(0)+co.max(0))/2; rad=np.linalg.norm(co-c,axis=1).max()
fov=2*math.atan(18/lens)  # vertical (36x24 sensor, sensor fit auto -> width 36)
dist=rad/math.sin(fov/2)*(0.85 if view!='macro' else 0.75)
camera(sc,c.tolist(),d,dist,lens,fstop=(11 if lens>=100 else 7.1))
sc.render.filepath=out; bpy.ops.render.render(write_still=True)
