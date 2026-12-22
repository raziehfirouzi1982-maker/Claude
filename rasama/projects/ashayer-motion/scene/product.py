"""محصولات واقعی از GLB؛ نام پیوت‌ها طبق README مدل‌ها."""
import bpy, os, math
from mathutils import Vector
from world import *
CAND=[os.environ.get('RASAMA_MODELS',''),'/mnt/project-files/rasama-models','/mnt/project-files/rasama-models/glb','/home/user/w/m/rasama/elements/3d-models/glb']
def path(n):
    for d in CAND:
        if d and os.path.exists(f'{d}/{n}.glb'): return f'{d}/{n}.glb'
    raise FileNotFoundError(n)
class Prod:
    def __init__(s,name):
        before=set(bpy.data.objects); mb=set(bpy.data.materials); s.src=path(name)
        bpy.ops.import_scene.gltf(filepath=s.src); s.objs=[o for o in bpy.data.objects if o not in before]
        s.mats=[m for m in bpy.data.materials if m not in mb]
        s.piv={}
        for o in s.objs:
            o.animation_data_clear(); 
            if o.type=='EMPTY':
                o.rotation_mode='XYZ'; k=o.name.split('.')[0]; s.piv[k]=o
        s.root=empty_(name+'_root'); 
        for o in s.objs:
            if o.parent is None: o.parent=s.root
        for k in ('right_half_pivot','flap_pivot','lid_pivot'):
            if k in s.piv: s.piv[k].rotation_euler=(0,0,0)
        s.led=next((m for m in s.mats if m.name.startswith('LED_light')),None)
        if s.led:
            b=next(n for n in s.led.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); s.ledb=b
            for l in list(b.inputs['Emission Color'].links): s.led.node_tree.links.remove(l)
            b.inputs['Emission Color'].default_value=(*hexc('#FFC27A'),1); b.inputs['Emission Strength'].default_value=0
        for m in s.mats:   # سلول‌ها مثل عکس محصول تیره بمانند، نه آینهٔ آسمان
            if m.name.startswith('solar_cells'):
                b=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'); b.inputs['Specular IOR Level'].default_value=.12; b.inputs['Coat Weight'].default_value=.18; b.inputs['Coat Roughness'].default_value=.12
        s.gauge=next((m for m in s.mats if m.name.startswith('gauge_light')),None)
        if s.gauge:
            s.gb=next(n for n in s.gauge.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); s.gb.inputs['Emission Color'].default_value=(*hexc('#6BFF8E'),1); s.gb.inputs['Emission Strength'].default_value=0
        if s.led:
            bpy.context.view_layer.update(); P=[o.matrix_world@Vector(c) for o in s.objs if o.type=='MESH' and any(m.material==s.led for m in o.material_slots) for c in o.bound_box]
            s.ledbox=[(min(p[i] for p in P),max(p[i] for p in P)) for i in range(3)]; print('LED',s.ledbox)
            s.dots()
    def dots(s):
        """دانه‌های ال‌ای‌دی پشت طلق، مثل کاور"""
        nt=s.led.node_tree;N=nt.nodes;L=nt.links; g=N.new('ShaderNodeNewGeometry'); vt=N.new('ShaderNodeVectorTransform'); vt.vector_type='POINT'; vt.convert_from='WORLD'; vt.convert_to='OBJECT'; L.new(g.outputs['Position'],vt.inputs[0]); sx=N.new('ShaderNodeSeparateXYZ'); L.new(vt.outputs[0],sx.inputs[0])
        def M(op,a,b=None):
            m=N.new('ShaderNodeMath'); m.operation=op
            for i,q in enumerate((a,b)):
                if q is None: continue
                if isinstance(q,(int,float)): m.inputs[i].default_value=q
                else: L.new(q,m.inputs[i])
            return m.outputs[0]
        k=2*math.pi/.125; wv=lambda o:M('MAXIMUM',M('COSINE',M('MULTIPLY',o,k)),0.); d=M('MULTIPLY',wv(sx.outputs[0]),wv(sx.outputs[2]))
        s.lev=N.new('ShaderNodeValue'); s.lev.outputs[0].default_value=0; L.new(M('MULTIPLY',M('MULTIPLY_ADD',d,1.),s.lev.outputs[0]),s.ledb.inputs['Emission Strength'])
        for m in N:
            if m.type=='MATH' and m.operation=='MULTIPLY_ADD': m.inputs[2].default_value=.55
    def set(s,loc,rot=(0,0,0),sc=1.):
        s.root.location=loc; s.root.rotation_euler=rot; s.root.scale=sc if isinstance(sc,(tuple,list)) else (sc,)*3
    def fold(s,p): s.piv['right_half_pivot'].rotation_euler=(0,0,-math.pi*p)
    def flap(s,p):
        s.piv['flap_pivot'].rotation_euler=(-1.95*p,0,0)
        for o in s.objs:
            if o.type=='MESH' and o.data.shape_keys and 'flap_unbend' in o.data.shape_keys.key_blocks:
                k=o.data.shape_keys.key_blocks['flap_unbend']
                if abs(k.value-max(0,min(1,p)))>1e-5: k.value=max(0,min(1,p))
    def lid(s,p): s.piv['lid_pivot'].rotation_euler=(-2.0*p,0,0)
    def light(s,e): s.lev.outputs[0].default_value=e
    def show(s,v):
        for o in s.objs: o.hide_render=not v
    def all(s): return [s.root]+[o for o in s.objs if o.type=='EMPTY' and o.name.split('.')[0] in ('right_half_pivot','flap_pivot','lid_pivot')]
def empty_(n):
    o=bpy.data.objects.new(n,None); bpy.context.scene.collection.objects.link(o); return o
