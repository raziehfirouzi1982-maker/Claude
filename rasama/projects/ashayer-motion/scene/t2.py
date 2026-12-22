import sys,time; sys.path.insert(0,'.'); import bpy,math
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
from world import *; from actors import *
t=time.time(); L=lib(); print('lib',time.time()-t)
make_sky(); nt=bpy.data.worlds['sky'].node_tree
for el,c in zip(nt.nodes['grad'].color_ramp.elements,('#E8C9A0','#D8C0A0','#B9C3CC','#7E9FB8')): el.color=(*hexc(c),1)
haze_group().nodes['start'].outputs[0].default_value=1e4
g,n=new_mat('g'); b=wool(n,col=PAL['ochre']); finish(n,b.outputs[0]); bpy.ops.mesh.primitive_plane_add(size=60); bpy.context.object.data.materials.append(g)
x=-4
for k,sc,v_,tint,X,Y in (('sheep',1,0,(1,1,1),-3.6,-1),('sheep',1,1,(.35,.25,.2),-2.2,-1.4),('goat',1,2,(1,1,1),-.9,-1),('camel',1,3,(1,1,1),.2,1.6),('woman',1,0,(1,1,1),-3.3,1.2),('woman',1,1,(1,1,1),-2.2,1),('woman',1,2,(1,1,1),2.4,-.8),('man',1,3,(1,1,1),1.2,-1.2)):
    a=Actor(L,k,sc,v_,tint,v_); a.pose((X,Y,0),-.6,X*.4+.3,t=X)
s=bpy.data.lights.new('sun','SUN'); s.energy=4; s.angle=.06; s.color=hexc('#FFDFB8'); so=bpy.data.objects.new('sun',s); bpy.context.scene.collection.objects.link(so); so.rotation_euler=Vector((.6,.6,-.6)).to_track_quat('-Z','Y').to_euler()
c=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',c); bpy.context.scene.collection.objects.link(co); S=bpy.context.scene; S.camera=co; c.lens=50; co.location=(0,-12,2.6); co.rotation_euler=(Vector((-.4,0,1.1))-co.location).to_track_quat('-Z','Y').to_euler()
R=S.render;R.engine='CYCLES';S.cycles.samples=16;S.cycles.use_denoising=True;S.cycles.max_bounces=3;S.view_settings.look='AgX - Medium High Contrast'
R.resolution_x=1400;R.resolution_y=800;R.filepath='/home/user/w/t2.png';bpy.ops.render.render(write_still=True);print(time.time()-t)
