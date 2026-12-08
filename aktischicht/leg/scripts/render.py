import bpy,sys,math
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:]
blend,out=args[0],args[1]; res=int(args[2]) if len(args)>2 else 600; spp=int(args[3]) if len(args)>3 else 24
bpy.ops.wm.open_mainfile(filepath=blend)
sc=bpy.context.scene
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=spp
sc.cycles.use_denoising=True
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'
sc.render.resolution_x=res; sc.render.resolution_y=res
if not sc.world:
    sc.world=bpy.data.worlds.new("W")
w=sc.world; w.use_nodes=True
bg=w.node_tree.nodes.get('Background'); bg.inputs[0].default_value=(0.32,0.42,0.55,1); bg.inputs[1].default_value=0.35
def light(name,loc,energy,size=0.5):
    if name in bpy.data.objects: return
    l=bpy.data.lights.new(name,'AREA'); l.energy=energy; l.size=size
    o=bpy.data.objects.new(name,l); sc.collection.objects.link(o); o.location=loc; o.visible_camera=False
    d=(Vector((0,-0.04,0.0)) if loc[2]<0 else Vector((0,-0.1,0.2)))-Vector(loc); o.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
light("PV_Key",(0.6,-0.8,1.0),40,0.3); light("PV_Fill",(-0.8,-0.3,0.4),15); light("PV_Rim",(0,0.9,0.6),25); light("PV_Under",(0.25,-0.35,-0.35),5,0.3); light("PV_Under2",(-0.3,0.1,-0.3),2,0.4)
clay=bpy.data.materials.new('clay'); clay.use_nodes=True
clay.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(0.55,0.5,0.47,1)
clay.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=0.6
for o in sc.objects:
    if o.type=='MESH' and not o.data.materials: o.data.materials.append(clay)
cam=bpy.data.cameras.new("PVC"); cam.lens=50; cam.clip_start=0.002; co=bpy.data.objects.new("PVC",cam); sc.collection.objects.link(co); sc.camera=co
views={'side':((0.95,-0.45,0.32),(0,-0.02,0.22)),'sole':((0,0.03,-0.6),(0,0,0.01)),'wound':((-0.002,-0.025,-0.15),(-0.002,-0.045,0.0)),'woundobl':((0.08,-0.12,-0.1),(-0.002,-0.045,0.0)),'woundclose':((0.01,-0.035,-0.07),(-0.002,-0.045,0.006)),'hero_sole':((0.0,-0.02,-0.36),(-0.005,-0.03,0.0)),'hero_34':((0.55,-0.75,0.05),(0.0,-0.02,0.2)),'toes':((0.04,-0.32,0.16),(-0.01,-0.09,0.02)),'toesfront':((-0.01,-0.3,0.03),(-0.01,-0.1,0.02)),'front':((0.5,-0.8,0.4),(0,-0.03,0.2))}
for k in args[4].split(',') if len(args)>4 else views:
    loc,tgt=views[k]
    co.location=loc; co.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    if k=='hero_sole':
        from mathutils import Euler
        co.rotation_euler.rotate_axis('Z',3.14159)
    if k=='sole': co.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    sc.render.filepath=f"{out}_{k}.png"; bpy.ops.render.render(write_still=True)
