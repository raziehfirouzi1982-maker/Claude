import bpy,numpy as np,sys
R=int(sys.argv[-1])
bpy.ops.wm.open_mainfile(filepath="/home/claude/work/hand/hand_A.blend")
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=1; sc.cycles.device='CPU'
ob=bpy.data.objects['Hand_R']; bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active=ob
ob.modifiers['Armature'].show_render=False
mat=bpy.data.materials.new('bk'); mat.use_nodes=True; nt=mat.node_tree; nt.nodes.clear()
out=nt.nodes.new('ShaderNodeOutputMaterial'); em=nt.nodes.new('ShaderNodeEmission'); nt.links.new(em.outputs[0],out.inputs[0])
geo=nt.nodes.new('ShaderNodeNewGeometry'); at=nt.nodes.new('ShaderNodeAttribute'); at.attribute_name='nail'
img=bpy.data.images.new('t',R,R,float_buffer=True,alpha=True); tex=nt.nodes.new('ShaderNodeTexImage'); tex.image=img; nt.nodes.active=tex
me=ob.data; me.materials.clear(); me.materials.append(mat)
sc.render.bake.margin=6; sc.render.bake.use_clear=True
res={}
for name,sock in [('pos',geo.outputs['Position']),('nor',geo.outputs['Normal']),('nail',at.outputs['Fac'])]:
    nt.links.new(sock,em.inputs[0])
    bpy.ops.object.bake(type='EMIT')
    a=np.zeros(R*R*4,np.float32); img.pixels.foreach_get(a); a=a.reshape(R,R,4)
    res[name]=a[...,:3] if name!='nail' else a[...,0]
    if name=='pos': res['valid']=a[...,3]
# coverage mask without margin: bake again with margin 0 -> alpha
sc.render.bake.margin=0; nt.links.new(geo.outputs['Position'],em.inputs[0]); img.pixels.foreach_set(np.zeros(R*R*4,np.float32)); sc.render.bake.use_clear=True
bpy.ops.object.bake(type='EMIT'); a=np.zeros(R*R*4,np.float32); img.pixels.foreach_get(a); res['cover']=a.reshape(R,R,4)[...,3]
np.savez_compressed(f'/home/claude/work/hand/geo{R}.npz',**res)
print("cover frac",(res['cover']>0.5).mean(),"valid",(res['valid']>0.5).mean())
