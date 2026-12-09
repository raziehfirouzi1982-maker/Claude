import bpy,sys,math
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:]
blend,out=args[0],args[1]; res=int(args[2]); spp=int(args[3]); which=args[4].split(',')
bpy.ops.wm.open_mainfile(filepath=blend)
sc=bpy.context.scene
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=spp; sc.cycles.use_denoising=True
sc.cycles.max_bounces=12; sc.cycles.diffuse_bounces=4
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Base Contrast'; sc.view_settings.exposure=-0.35
sc.render.resolution_x=res; sc.render.resolution_y=res
# world: camera sees blue gradient (like reference), lighting sees soft neutral
w=sc.world or bpy.data.worlds.new("W"); sc.world=w; w.use_nodes=True; nt=w.node_tree; nt.nodes.clear()
o=nt.nodes.new('ShaderNodeOutputWorld'); lp=nt.nodes.new('ShaderNodeLightPath')
tc=nt.nodes.new('ShaderNodeTexCoord'); sep=nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Window'],sep.inputs[0])
ramp=nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(sep.outputs['Y'],ramp.inputs[0])
ramp.color_ramp.elements[0].color=(0.035,0.10,0.24,1); ramp.color_ramp.elements[1].color=(0.16,0.33,0.58,1)
bgc=nt.nodes.new('ShaderNodeBackground'); nt.links.new(ramp.outputs[0],bgc.inputs[0])
bgl=nt.nodes.new('ShaderNodeBackground'); bgl.inputs[0].default_value=(0.55,0.60,0.68,1); bgl.inputs[1].default_value=0.25
mx=nt.nodes.new('ShaderNodeMixShader'); nt.links.new(lp.outputs['Is Camera Ray'],mx.inputs[0]); nt.links.new(bgl.outputs[0],mx.inputs[1]); nt.links.new(bgc.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],o.inputs[0])
lights=[]
def light(name,energy,size,color=(1,1,1)):
    l=bpy.data.lights.new(name,'AREA'); l.energy=energy; l.size=size; l.color=color
    ob=bpy.data.objects.new(name,l); sc.collection.objects.link(ob); ob.visible_camera=False; lights.append(ob); return ob
key=light("Key",1,0.8,(1.0,0.96,0.92)); fill=light("Fill",1,1.2,(0.88,0.93,1.0)); rim=light("Rim",1,0.5,(1.0,0.97,0.95))
cam=bpy.data.cameras.new("C"); cam.clip_start=0.002; co=bpy.data.objects.new("C",cam); sc.collection.objects.link(co); sc.camera=co
def aim(ob,loc,tgt,roll=0):
    ob.location=loc; ob.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    if roll: ob.rotation_euler.rotate_axis('Z',roll)
def rig(tgt,camloc,dist):
    t=Vector(tgt); c=Vector(camloc); v=(c-t).normalized()
    side=v.cross(Vector((0,0,1))); 
    if side.length<1e-3: side=Vector((1,0,0))
    side.normalize(); up=side.cross(v).normalized()
    k=t+(v*0.8+side*0.9+up*0.6).normalized()*dist; f=t+(v*0.9-side*1.0-up*0.2).normalized()*dist*1.2; r=t+(-v*0.7-side*0.4+up*0.8).normalized()*dist
    aim(key,k,tgt); aim(fill,f,tgt); aim(rim,r,tgt)
    key.data.energy=38*dist*dist/0.64; fill.data.energy=10*dist*dist/0.64; rim.data.energy=35*dist*dist/0.64
W=(0.0189,-0.0546,0.0011)
views={
 'hero_sole':((0.0,-0.005,-0.40),(0.0,-0.02,0.0),math.pi,40,0.6),
 'wound_macro':((0.0,-0.02,-0.15),(0.005,-0.045,0.004),math.pi,50,0.4),'wound_close':((0.019,-0.040,-0.075),(0.019,-0.0546,0.004),math.pi,50,0.3),'wound_obl2':((0.07,-0.10,-0.07),(0.019,-0.0546,0.004),0,50,0.35),'knee':((0.30,-0.55,0.75),(0.0,0.0,0.45),0,50,0.8),
 'wound_obl':((0.08,-0.12,-0.09),W,0,50,0.4),
 'leg_34':((0.62,-0.80,0.12),(0.0,-0.02,0.21),0,45,1.0),
 'dorsum':((0.10,-0.25,0.20),(0.0,-0.05,0.04),0,55,0.5),
 'toes_macro':((0.07,-0.23,0.10),(0.0,-0.11,0.02),0,55,0.35),'leg_front':((0.25,-0.75,0.35),(0.0,-0.02,0.22),0,50,0.9),'shin_macro':((0.12,-0.20,0.28),(0.0,-0.03,0.25),0,60,0.4),
 'ankle':((0.30,-0.15,0.12),(0.02,0.02,0.07),0,55,0.5),
 'heel_sole':((0.05,0.25,-0.12),(0.0,0.06,0.01),0,55,0.45),
}
for k in which:
    loc,tgt,roll,lens,dist=views[k]
    cam.lens=lens; aim(co,loc,tgt,roll); rig(tgt,loc,dist)
    sc.render.filepath=f"{out}_{k}.png"; bpy.ops.render.render(write_still=True)
