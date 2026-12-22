"""Build glb/station, panel, bigbag, smallbag. Usage: python3 textures.py && python3 decals.py && python3 build_glb.py [names]"""
import sys, json, struct
from lib import *
import station, panel, bags
GL=os.path.join(os.path.dirname(HERE),'glb'); FPS=30
def ease(u): return u*u*u*(u*(u*6-15)+10)
def clip(o,fn,sec,path='rotation_euler',idx=None):
    for f in range(0,int(sec*FPS)+1,2):
        v=fn(ease(f/(sec*FPS)))
        if path=='rotation_euler': o.rotation_euler=v; o.keyframe_insert(path,frame=f)
        else: o.value=v; o.keyframe_insert('value',frame=f)
def flap_shape(piv):
    """one mesh for the flap and everything sewn on it + morph 'flap_unbend' that opens the 90 degree fold while it lifts"""
    bpy.context.view_layer.update(); ms=[o for o in tree(piv) if o.type=='MESH']
    for o in ms:
        w=piv.matrix_world.inverted()@o.matrix_world; o.data=o.data.copy(); o.data.transform(w); o.parent=piv; o.matrix_parent_inverse=Matrix(); o.matrix_basis=Matrix()
    for o in [x for x in tree(piv) if x.type=='EMPTY' and x is not piv]: bpy.data.objects.remove(o,do_unlink=True)
    ms.sort(key=lambda o:o.name!='flap'); f=join(ms,'flap'); f.shape_key_add(name='Basis'); k=f.shape_key_add(name='flap_unbend'); k.value=0
    TL=bags.bigbag.TL; yc=-(TL-.26); zc=.025-.26; phi=math.radians(58)
    for i,v in enumerate(f.data.vertices):
        dy,dz=v.co.y-yc,v.co.z-zc
        if dy>=0: continue
        a=math.atan2(-dy,max(1e-6,dz)) if dz>0 else pi/2; t=min(1,a/(pi/2)); w=t*t*(3-2*t)*phi
        c,s=math.cos(-w),math.sin(-w); k.data[i].co=Vector((v.co.x,yc+dy*c-dz*s,zc+dy*s+dz*c))
    return f,k
def patch(path):
    """emissive colour with strength 0, so a player only has to raise the strength"""
    b=open(path,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; J=json.loads(b[20:20+n]); rest=b[20+n:]
    E={'LED_light':[1,.93,.79],'gauge_light':[.10,.22,1],'button_ring':[.55,.70,1]}
    for m in J.get('materials',[]):
        if m['name'] in('ink_gauge','plate_print'): m['alphaMode']='MASK'; m['alphaCutoff']=.5   # sits behind the acrylic: no sorting problem in real-time players
        if m['name'] in E: m['emissiveFactor']=E[m['name']]; m.setdefault('extensions',{})['KHR_materials_emissive_strength']={'emissiveStrength':0}; J['extensionsUsed']=sorted(set(J.get('extensionsUsed',[])+['KHR_materials_emissive_strength']))
    j=json.dumps(J,separators=(',',':'),ensure_ascii=False).encode(); j+=b' '*(-len(j)%4); out=struct.pack('<4sII',b'glTF',2,12+8+len(j)+len(rest))+struct.pack('<I4s',len(j),b'JSON')+j+rest; open(path,'wb').write(out)
def export(name,anim=None):
    p=os.path.join(GL,name+'.glb'); s=bpy.context.scene; s.render.fps=FPS; s.frame_set(0)
    kw=dict(filepath=p,export_format='GLB',export_yup=True,export_apply=False,export_animations=bool(anim),export_cameras=False,export_lights=False,export_extras=False,export_image_format='AUTO',export_morph=True,export_morph_normal=False)
    if anim: s.frame_end=60; kw.update(export_animation_mode='ACTIVE_ACTIONS',export_nla_strips_merged_animation_name=anim,export_force_sampling=True,export_anim_slide_to_zero=True)
    bpy.ops.export_scene.gltf(**kw); patch(p); print('GLB',name,round(os.path.getsize(p)/1e6,2),'MB',tris(bpy.data.objects),'tris')
def merge_static(root,keep):
    """join meshes that share a parent and material set, to keep draw calls low. keep: object names left alone"""
    bpy.context.view_layer.update(); g={}
    for o in tree(root):
        if o.type!='MESH' or o.name in keep or o.data.shape_keys: continue
        g.setdefault((o.parent.name,tuple(m.name for m in o.data.materials)),[]).append(o)
    for (p,m),os_ in g.items():
        if len(os_)<2: continue
        par=os_[0].parent
        for o in os_: o.data=o.data.copy(); o.data.transform(o.matrix_local); o.matrix_parent_inverse=Matrix(); o.matrix_basis=Matrix()
        join(os_,os_[0].name.split('.')[0])
def make(n):
    reset()
    if n=='station': G=station.build(); merge_static(G,('body_sheet','body_box','acrylic_plate','led_diffuser','gauge_window')); export(n)
    if n=='panel':
        G,pv=panel.build(); merge_static(G,()); clip(pv,lambda e:(0,0,-pi*e),1.4); export(n,'fold')
    if n=='bigbag':
        G,pv=bags.bigbag()
        for c in G.children: c.location.z+=.06      # the bottom binding rests on y=0
        f,k=flap_shape(pv); merge_static(G,('flap',)); clip(pv,lambda e:(-1.95*e,0,0),1.6); clip(k,lambda e:e,1.6,'value'); export(n,'flap_open')
    if n=='smallbag':
        G,pv=bags.smallbag(); merge_static(G,()); clip(pv,lambda e:(-2.0*e,0,0),1.4); export(n,'lid_open')
for n in (sys.argv[1:] or ['station','panel','bigbag','smallbag']): make(n)
