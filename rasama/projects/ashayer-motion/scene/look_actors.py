import sys,os,math; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
from world import *; from actors import *; from mathutils import Vector
S=bpy.context.scene; L=lib(); out,pct,spp=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); which=sys.argv[4]
W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; W.node_tree.nodes['Background'].inputs[0].default_value=(.95,.72,.50,1) if which in('cast','herd') else (.55,.62,.72,1); W.node_tree.nodes['Background'].inputs[1].default_value=1.1
sl=bpy.data.lights.new('s','SUN'); sl.energy=4; sl.angle=.1; o=bpy.data.objects.new('s',sl); S.collection.objects.link(o); o.rotation_euler=(math.radians(50),0,math.radians(-35))
bpy.ops.mesh.primitive_plane_add(size=60); g=bpy.context.object; m,nt=new_mat('gr'); b=nt.nodes.new('ShaderNodeBsdfDiffuse'); b.inputs[0].default_value=(.40,.17,.06,1) if which in('cast','herd') else (.25,.22,.16,1); nt.links.new(b.outputs[0],nt.nodes.new('ShaderNodeOutputMaterial').inputs[0]); g.data.materials.append(m)
SETS=dict(cast=[('man',0,0,0),('woman',0,0,0),('woman',1,0,0),('woman',2,0,0)],herd=[('mule',0,'rolls',0),('cow',0,0,0),('cow',2,0,0),('sheep',0,0,0),('goat',1,0,0)],people=[('man',0,0,0),('woman',0,0,0),('woman',1,0,0),('woman',2,0,0)],faces=[('man',0,0,0),('woman',0,0,0)],back=[('man',0,0,180),('woman',0,0,180),('woman',1,0,90)],
 animals=[('cow',0,0,0),('cow',1,0,0),('cow',2,0,0)],mules=[('mule',0,'rolls',0),('mule',1,'khorjin',0),('mule',0,None,0)],small=[('sheep',0,0,0),('sheep',1,0,0),('sheep',2,0,0),('goat',0,0,0),('goat',1,0,0)],sit=[('man',0,0,0),('woman',0,0,0),('woman',2,0,0)])
gap=dict(cast=.92,herd=1.72,people=.95,faces=.8,back=1.0,animals=2.05,mules=2.15,small=1.35,sit=1.1)[which]; n=len(SETS[which]); an=which in('herd','animals','mules','small')
for i,(k,v_,ld,tw) in enumerate(SETS[which]):
    a=Actor(L,k,1,i,variant=v_,sit=which=='sit',load=ld or None); a.pose(((i-(n-1)/2)*gap if which!='herd' else (-3.35,-1.15,.95,2.75,4.2)[i],0,0),math.radians((-90+25 if not an else 180+28)+tw),.31+i*.2,amp=1 if which!='sit' else .1,t=1.)
c=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',c); S.collection.objects.link(co); S.camera=co; c.lens=70
H=dict(cast=.93,herd=.95,people=.95,faces=1.5,back=.95,animals=.75,mules=.95,small=.55,sit=.6)[which]; dist=dict(cast=7.6,herd=19.0,people=8,faces=3.0,back=7,animals=13,mules=13.5,small=12.5,sit=7)[which]
co.location=(0,-dist,H+dist*.10); co.rotation_euler=(Vector((0,0,H))-co.location).to_track_quat('-Z','Y').to_euler()
R=S.render; R.engine='CYCLES'; S.cycles.samples=spp; S.cycles.use_denoising=True; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; R.resolution_x=1600; R.resolution_y=900 if which!='herd' else 560; R.resolution_percentage=pct; R.image_settings.file_format='JPEG'; R.filepath=out; bpy.ops.render.render(write_still=True)
