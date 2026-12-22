import sys; sys.path.insert(0,'/home/user/claude/rasama/projects/ashayer-motion/scene')
import bpy,math
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
from world import *; from product import Prod
make_sky(); nt=bpy.data.worlds['sky'].node_tree
for el,c in zip(nt.nodes['grad'].color_ramp.elements,('#E9B27C','#D9A98A','#8FA0B8','#3E6296')): el.color=(*hexc(c),1)
nt.nodes['bglight'].inputs[1].default_value=.55
haze_group().nodes['start'].outputs[0].default_value=1e5
BB=Prod('bigbag');SB=Prod('smallbag')
BB.set((0,0,0),(0,0,-.38),.70); SB.set((-60,1.6,0),(0,0,-.3),.86); BB.flap(0);SB.lid(0)
bpy.ops.mesh.primitive_plane_add(size=80); g=bpy.context.object; g.is_shadow_catcher=True
S=bpy.context.scene
def L(k,loc,e,size,col,tgt=(0,0,1.5)):
    l=bpy.data.lights.new('l',k); l.energy=e; l.color=hexc(col); 
    if k=='AREA': l.size=size
    o=bpy.data.objects.new('l',l); S.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
L('AREA',(9,14,6),900,8,'#FFB47A'); L('AREA',(-7,-9,7),420,7,'#D5E0F2'); L('AREA',(-6,-3,2),260,2,'#FFD9A0')
c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);S.collection.objects.link(co);S.camera=co;c.sensor_fit='VERTICAL';c.sensor_height=36;c.lens=52
co.location=(-1.2,-15,3.9); co.rotation_euler=(Vector((-.3,0,1.9))-co.location).to_track_quat('-Z','Y').to_euler()
R=S.render;R.engine='CYCLES';S.cycles.samples=32;S.cycles.use_denoising=True;R.film_transparent=True;S.view_settings.view_transform='Standard'
R.resolution_x=1200;R.resolution_y=1100;R.image_settings.color_mode='RGBA';R.filepath='/home/user/w/bags.png';bpy.ops.render.render(write_still=True)
