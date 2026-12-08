import bpy,bmesh,sys,os
args=sys.argv[sys.argv.index('--')+1:]
RES=int(args[0]); OUT=args[1]
bpy.ops.wm.open_mainfile(filepath="/home/claude/work/s4.blend")
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=4
sc.render.bake.margin=8
hp=bpy.data.objects["Leg_Skin"]; wb=bpy.data.objects["Wound_Bed"]; nails=bpy.data.objects["Toenails"]
def sel(objs,active):
    for o in bpy.data.objects: o.select_set(o in objs)
    bpy.context.view_layer.objects.active=active
# ---- low poly skin
lp=hp.copy(); lp.data=hp.data.copy(); lp.name="Leg_Skin_LP"; sc.collection.objects.link(lp)
vg=lp.vertex_groups.new(name="protect")
wt=lp.data.attributes['wound_t'].data
idx=[i for i in range(len(wt)) if wt[i].value<1.7]
vg.add(idx,1.0,'REPLACE')
sel([lp],lp)
d=lp.modifiers.new("dec","DECIMATE"); d.ratio=0.24; d.vertex_group="protect"; d.invert_vertex_group=True; d.vertex_group_factor=1.0
bpy.ops.object.modifier_apply(modifier="dec")
print("LP faces",len(lp.data.polygons))
def uv(o,margin):
    sel([o],o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=margin,area_weight=1.0)
    bpy.ops.object.mode_set(mode='OBJECT')
uv(lp,0.0015); uv(wb,0.003); uv(nails,0.01)
def img(name,res,data=False):
    im=bpy.data.images.new(name,res,res,alpha=False,float_buffer=False)
    if data: im.colorspace_settings.name='Non-Color'
    return im
def set_target(o,im):
    for m in o.data.materials:
        nt=m.node_tree
        n=nt.nodes.get("BAKE_T") or nt.nodes.new('ShaderNodeTexImage'); n.name="BAKE_T"; n.image=im
        for x in nt.nodes: x.select=False
        n.select=True; nt.nodes.active=n
def bake(o,kind,im,src=None):
    set_target(o,im)
    if src:
        sel([src,o],o); sc.render.bake.use_selected_to_active=True; sc.render.bake.cage_extrusion=0.003; sc.render.bake.max_ray_distance=0.006
    else:
        sel([o],o); sc.render.bake.use_selected_to_active=False
    if kind=='DIFFUSE':
        sc.render.bake.use_pass_direct=False; sc.render.bake.use_pass_indirect=False; sc.render.bake.use_pass_color=True
    bpy.ops.object.bake(type=kind,save_mode='INTERNAL')
    im.filepath_raw=f"{OUT}/textures/{im.name}.png"; im.file_format='PNG'; im.save()
    print("baked",im.name,flush=True)
# LP needs a material slot to hold target image
bakemat=bpy.data.materials.new("Skin_Baked"); bakemat.use_nodes=True
lp.data.materials.clear(); lp.data.materials.append(bakemat)
sk_c=img("leg_skin_basecolor",RES); sk_r=img("leg_skin_roughness",RES//2,True); sk_n=img("leg_skin_normal",RES,True)
bake(lp,'DIFFUSE',sk_c,hp); bake(lp,'ROUGHNESS',sk_r,hp); bake(lp,'NORMAL',sk_n,hp)
# wound: bake procedural onto itself, then swap material
wmat=wb.data.materials[0]
w_c=img("wound_basecolor",RES//2); w_r=img("wound_roughness",RES//4,True); w_n=img("wound_normal",RES//2,True)
bake(wb,'DIFFUSE',w_c); bake(wb,'ROUGHNESS',w_r); bake(wb,'NORMAL',w_n)
n_c=img('toenail_basecolor',1024); bake(nails,'DIFFUSE',n_c)
# ---- build glTF-friendly materials
def gmat(name,c,r,n,coat=0.0):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; P=nt.nodes['Principled BSDF']
    tc=nt.nodes.new('ShaderNodeTexImage'); tc.image=c; nt.links.new(tc.outputs[0],P.inputs['Base Color'])
    tr=nt.nodes.new('ShaderNodeTexImage'); tr.image=r; nt.links.new(tr.outputs[0],P.inputs['Roughness'])
    tn=nt.nodes.new('ShaderNodeTexImage'); tn.image=n; nm=nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tn.outputs[0],nm.inputs['Color']); nt.links.new(nm.outputs[0],P.inputs['Normal'])
    if coat: P.inputs['Coat Weight'].default_value=coat; P.inputs['Coat Roughness'].default_value=0.06
    return m
gskin=gmat("Skin",sk_c,sk_r,sk_n); gw=gmat("Wound_Granulation",w_c,w_r,w_n,0.6)
nm_=bpy.data.materials.new("Toenail"); nm_.use_nodes=True; P=nm_.node_tree.nodes['Principled BSDF']
tn_=nm_.node_tree.nodes.new('ShaderNodeTexImage'); tn_.image=n_c; nm_.node_tree.links.new(tn_.outputs[0],P.inputs['Base Color']); P.inputs['Roughness'].default_value=0.22
# export copies
lpe=lp.copy(); lpe.data=lp.data.copy(); lpe.name="Leg_Skin"; 
hp.name="Leg_Skin_HP"; lpe.name="Leg_Skin"; sc.collection.objects.link(lpe)
lpe.data.materials.clear(); lpe.data.materials.append(gskin)
wbe=wb.copy(); wbe.data=wb.data.copy(); sc.collection.objects.link(wbe)
wb.name="Wound_Bed_proc"; wbe.name="Wound_Bed"; wbe.data.materials.clear(); wbe.data.materials.append(gw)
nle=nails.copy(); nle.data=nails.data.copy(); sc.collection.objects.link(nle); nails.name="Toenails_proc"; nle.name="Toenails"
nle.data.materials.clear(); nle.data.materials.append(nm_)
for o in (lpe,wbe,nle):
    for a in list(o.data.attributes):
        if a.name in ('wound_t','gran','rim','rest_x','rest_y','rest_z','nail_v','nail_r'): o.data.attributes.remove(o.data.attributes[a.name])
anchor=bpy.data.objects["Wound_Anchor"]
sel([lpe,wbe,nle,anchor],lpe)
bpy.ops.export_scene.gltf(filepath=f"{OUT}/leg_foot_ulcer.glb",use_selection=True,export_format='GLB',export_image_format='JPEG',export_jpeg_quality=90,export_apply=True,export_attributes=False)
cg=bpy.data.objects["Wound_Cover_Guide"]; cg.hide_viewport=False
for a in list(cg.data.attributes):
    if a.name in ('wound_t','gran','rim','rest_x','rest_y','rest_z'): cg.data.attributes.remove(cg.data.attributes[a.name])
sel([cg,anchor],cg)
bpy.ops.export_scene.gltf(filepath=f"{OUT}/wound_cover_guide.glb",use_selection=True,export_format='GLB',export_materials='NONE')
# save final blend: keep HP procedural (render quality) + export objects in a collection
for im in bpy.data.images:
    if im.filepath_raw.startswith(OUT): im.filepath=bpy.path.relpath(im.filepath_raw,start=OUT) if False else "//textures/"+os.path.basename(im.filepath_raw)
bpy.data.objects.remove(lp)
col_rt=bpy.data.collections.new("RealTime_glTF"); sc.collection.children.link(col_rt)
for o in (lpe,wbe,nle):
    sc.collection.objects.unlink(o); col_rt.objects.link(o)
col_rt.hide_render=True
bpy.context.view_layer.layer_collection.children["RealTime_glTF"].hide_viewport=True
hp.name="Leg_Skin"; wb.name="Wound_Bed_HQ"; nails.name="Toenails_HQ"
lpe.name="Leg_Skin_RT"; wbe.name="Wound_Bed_RT"; nle.name="Toenails_RT"; hp.name="Leg_Skin_HQ"
cg.hide_viewport=True
bpy.ops.wm.save_as_mainfile(filepath=f"{OUT}/leg_foot_ulcer.blend",compress=True)
