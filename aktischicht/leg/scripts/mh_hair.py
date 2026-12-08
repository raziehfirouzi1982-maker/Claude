import bpy,bmesh,math,random,sys,numpy as np
from mathutils import Vector,Matrix,noise
args=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.open_mainfile(filepath=args[0])
sk=bpy.data.objects.get("Leg_Skin_HQ") or bpy.data.objects["Leg_Skin"]; me=sk.data
old=bpy.data.objects.get("Leg_Hair")
if old: bpy.data.objects.remove(old)
random.seed(11)
tri=bmesh.new(); tri.from_mesh(me); bmesh.ops.triangulate(tri,faces=tri.faces); tri.normal_update()
wl=tri.verts.layers.float.get("wound_t"); nl=tri.verts.layers.float.get("nail")
def density(c,n):
    # hairs per m^2
    if n.z<-0.2: return 0
    z=c.z
    if z>0.12: d=3.2e5*min(1,(z-0.12)/0.05)
    elif z>0.07: d=0.6e5
    elif c.y<-0.06: d=0.35e5 if n.z>0.4 else 0   # toes / distal dorsum
    else: d=0.25e5 if n.z>0.2 else 0
    if n.y>0.6 and z<0.2: d*=0.35      # back of ankle/achilles sparse
    if z>0.42: d*=max(0,(0.47-z)/0.05)
    return d
roots=[]
for f in tri.faces:
    c=f.calc_center_median(); n=f.normal
    if any(v[wl]<2 for v in f.verts): continue
    if nl and any(v[nl]>0.05 for v in f.verts): continue
    if c.y<-0.075 and c.z<0.03: continue
    d=density(c,n); 
    if d<=0: continue
    k=d*f.calc_area(); cnt=int(k)+(1 if random.random()<k-int(k) else 0)
    vs=[v.co for v in f.verts]
    for _ in range(cnt):
        a,b=random.random(),random.random()
        if a+b>1: a,b=1-a,1-b
        p=vs[0]+(vs[1]-vs[0])*a+(vs[2]-vs[0])*b
        roots.append((p,n.copy(),c.z,c.y))
print("hairs",len(roots))
NP=6
hc=bpy.data.hair_curves.new("LegHair")
hc.add_curves([NP]*len(roots))
pos=np.zeros((len(roots)*NP,3),np.float32); rad=np.zeros(len(roots)*NP,np.float32)
for i,(p,n,z,y) in enumerate(roots):
    down=Vector((0,0,-1)) if z>0.07 else Vector((0,-1,0))
    t=(down-n*down.dot(n)); t=t.normalized() if t.length>1e-6 else n.orthogonal().normalized()
    ang=math.radians(random.gauss(0,22)+25*noise.noise(Vector((p.x*40,p.y*40,p.z*40))))
    t=(Matrix.Rotation(ang,3,n)@t).normalized()
    if z>0.12: L=random.uniform(0.007,0.016)
    elif z>0.07: L=random.uniform(0.004,0.009)
    else: L=random.uniform(0.003,0.007)
    lift=math.radians(random.uniform(14,32)); curl=random.uniform(-0.6,0.6)
    side=n.cross(t)
    q=p-n*0.00015; d=(t*math.cos(lift)+n*math.sin(lift)).normalized()
    seg=L/(NP-1)
    for j in range(NP):
        pos[i*NP+j]=q
        rad[i*NP+j]=0.000032*(1-j/(NP-1))+0.000008
        # bend toward surface + curl
        d=(d-n*0.10+side*curl*0.12).normalized()
        q=q+d*seg
hc.position_data.foreach_set("vector",pos.ravel())
hc.attributes["radius"].data.foreach_set("value",rad) if "radius" in hc.attributes else None
if "radius" not in hc.attributes:
    a=hc.attributes.new("radius",'FLOAT','POINT'); a.data.foreach_set("value",rad)
ho=bpy.data.objects.new("Leg_Hair",hc); bpy.context.scene.collection.objects.link(ho)
hm=bpy.data.materials.new("Leg_Hair"); hm.use_nodes=True; nt=hm.node_tree
for nd in list(nt.nodes):
    if nd.type!='OUTPUT_MATERIAL': nt.nodes.remove(nd)
hb=nt.nodes.new('ShaderNodeBsdfHairPrincipled'); hb.parametrization='MELANIN'
hb.inputs['Melanin'].default_value=0.72; hb.inputs['Melanin Redness'].default_value=0.45
hb.inputs['Roughness'].default_value=0.32; hb.inputs['Radial Roughness'].default_value=0.4; hb.inputs['Coat'].default_value=0.1
ri=nt.nodes.new('ShaderNodeHairInfo'); mr=nt.nodes.new('ShaderNodeMapRange'); nt.links.new(ri.outputs['Random'],mr.inputs[0]); mr.inputs[3].default_value=0.55; mr.inputs[4].default_value=0.85
nt.links.new(mr.outputs[0],hb.inputs['Melanin'])
nt.links.new(hb.outputs[0],nt.nodes['Material Output'].inputs[0])
hc.materials.append(hm)
bpy.context.scene.cycles_curves.shape='THICK'
bpy.ops.wm.save_as_mainfile(filepath=args[1])
