import sys,time; sys.path.insert(0,'.'); import bpy,math,numpy as np
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
from world import *; import land
t=time.time()
make_sky(); hz=haze_group()
nt=bpy.data.worlds['sky'].node_tree; e=nt.nodes['grad'].color_ramp.elements
for el,(p,c) in zip(e,((0,'#F6C58A'),(.09,'#F3B98B'),(.27,'#B9C3CC'),(.62,'#5E8FB8'))): el.position=p; el.color=(*hexc(c),1)
hz.nodes['haze'].inputs[0].default_value=(*hexc('#F0BE92'),1)
land.build_land([(-8,8,-14,9,.085),(-20,20,-14,24,.15),(-46,46,-14,62,.3)])
print('knots',len(bpy.data.objects['land_pile'].data.vertices))
s=bpy.data.lights.new('sun','SUN'); s.energy=4.5; s.angle=math.radians(2.5); s.color=hexc('#FFD9A8'); so=bpy.data.objects.new('sun',s); bpy.context.scene.collection.objects.link(so)
so.rotation_euler=(Vector((-.75,.45,-.42))).to_track_quat('-Z','Y').to_euler()
bpy.ops.import_scene.gltf(filepath='/home/user/w/m/rasama/elements/3d-models/glb/station.glb'); bpy.data.objects['station'].rotation_mode='XYZ'; bpy.data.objects['station'].rotation_euler[2]=-.35
c=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',c); bpy.context.scene.collection.objects.link(co); bpy.context.scene.camera=co
c.lens=40; c.sensor_fit='VERTICAL'; c.sensor_height=36
co.location=(1.5,-14,3.4); co.rotation_euler=(Vector((0,0,4.2))-co.location).to_track_quat('-Z','Y').to_euler()
R=bpy.context.scene.render; S=bpy.context.scene; R.engine='CYCLES'; C=S.cycles
C.samples=int(sys.argv[1]); C.use_denoising=True; C.denoiser='OPENIMAGEDENOISE'; C.max_bounces=4; C.diffuse_bounces=2; C.glossy_bounces=2; C.transmission_bounces=3; C.adaptive_threshold=.03
C.use_fast_gi=False; R.use_persistent_data=True
S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'
R.resolution_x=1080;R.resolution_y=1920;R.resolution_percentage=int(sys.argv[2])
print('build',time.time()-t); t=time.time()
R.filepath='/home/user/w/t1.png'; bpy.ops.render.render(write_still=True); print('render1',time.time()-t); t=time.time()
co.location.x+=.05; bpy.ops.render.render(write_still=True); print('render2',time.time()-t)
