import bpy,sys
args=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.open_mainfile(filepath=args[0])
def node(nt,t,loc=(0,0),**kw):
    n=nt.nodes.new(t); n.location=loc
    for k,v in kw.items(): setattr(n,k,v)
    return n
def L(nt,a,b): nt.links.new(a,b)
def attr(nt,name,loc=(0,0)):
    n=node(nt,'ShaderNodeAttribute',loc); n.attribute_name=name; return n
def mix(nt,fac,a,b,loc=(0,0)):
    m=node(nt,'ShaderNodeMix',loc); m.data_type='RGBA'
    for s,i in ((fac,0),(a,6),(b,7)):
        if isinstance(s,(int,float)): m.inputs[i].default_value=s
        elif isinstance(s,tuple): m.inputs[i].default_value=s
        else: L(nt,s,m.inputs[i])
    return m.outputs[2]
def mrange(nt,src,a,b,c=0,d=1,interp='SMOOTHSTEP'):
    m=node(nt,'ShaderNodeMapRange'); m.interpolation_type=interp
    L(nt,src,m.inputs[0]); m.inputs[1].default_value=a; m.inputs[2].default_value=b; m.inputs[3].default_value=c; m.inputs[4].default_value=d
    return m.outputs[0]
def noise(nt,vec,scale,detail=4,rough=0.55,dim='3D'):
    n=node(nt,'ShaderNodeTexNoise'); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=detail; n.inputs['Roughness'].default_value=rough
    L(nt,vec,n.inputs['Vector']); return n
def math_(nt,op,a,b=None):
    m=node(nt,'ShaderNodeMath'); m.operation=op
    for i,s in enumerate((a,b)):
        if s is None: continue
        if isinstance(s,(int,float)): m.inputs[i].default_value=s
        else: L(nt,s,m.inputs[i])
    return m.outputs[0]

# ================= SKIN (multi-layer)
skin_m=bpy.data.materials.new("Skin"); skin_m.use_nodes=True; nt=skin_m.node_tree
P=nt.nodes['Principled BSDF']
tc=node(nt,'ShaderNodeTexCoord'); vec=tc.outputs['Object']
geo=node(nt,'ShaderNodeNewGeometry')
sepN=node(nt,'ShaderNodeSeparateXYZ'); L(nt,geo.outputs['Normal'],sepN.inputs[0])
sepP=node(nt,'ShaderNodeSeparateXYZ'); L(nt,vec,sepP.inputs[0])
X,Y,Z=sepP.outputs['X'],sepP.outputs['Y'],sepP.outputs['Z']
NZ,NY=sepN.outputs['Z'],sepN.outputs['Y']
def mul(a,b): return math_(nt,'MULTIPLY',a,b)
def add(a,b): return math_(nt,'ADD',a,b)
def sub(a,b): return math_(nt,'SUBTRACT',a,b)
def mx(a,b): return math_(nt,'MAXIMUM',a,b)
def distort(v,scale,amt):
    n=noise(nt,v,scale,3,0.5); m=node(nt,'ShaderNodeVectorMath'); m.operation='SUBTRACT'
    L(nt,n.outputs['Color'],m.inputs[0]); m.inputs[1].default_value=(0.5,0.5,0.5)
    s_=node(nt,'ShaderNodeVectorMath'); s_.operation='SCALE'; L(nt,m.outputs[0],s_.inputs[0]); s_.inputs['Scale'].default_value=amt
    o=node(nt,'ShaderNodeVectorMath'); o.operation='ADD'; L(nt,v,o.inputs[0]); L(nt,s_.outputs[0],o.inputs[1]); return o.outputs[0]
def vor(v,scale,feat='F1',rand=1.0):
    n=node(nt,'ShaderNodeTexVoronoi'); n.feature=feat; n.inputs['Scale'].default_value=scale; n.inputs['Randomness'].default_value=rand
    L(nt,v,n.inputs['Vector']); return n
def wave(v,scale,dist,detail=3,direction='X',btype='BANDS'):
    n=node(nt,'ShaderNodeTexWave'); n.wave_type=btype; n.bands_direction=direction
    n.inputs['Scale'].default_value=scale; n.inputs['Distortion'].default_value=dist; n.inputs['Detail'].default_value=detail
    L(nt,v,n.inputs['Vector']); return n
# ---- region masks
plantar=mrange(nt,NZ,-0.3,-0.75)
dorsal=mrange(nt,NZ,0.25,0.6)
footm=mrange(nt,Z,0.10,0.05)
toes=mul(mrange(nt,Y,-0.065,-0.085),mrange(nt,Z,0.05,0.035))
heel=mul(mrange(nt,Y,0.06,0.10),mrange(nt,Z,0.07,0.02))
ankle=mul(mrange(nt,Z,0.035,0.065),mrange(nt,Z,0.13,0.09))
knee=mrange(nt,Z,0.36,0.44)
ball=mul(plantar,mul(mrange(nt,Y,-0.02,-0.05),mrange(nt,Y,-0.10,-0.075)))
shin=mul(mrange(nt,NY,-0.3,-0.8),mrange(nt,Z,0.12,0.18))
# ---- colour layers (linear albedo)
nMel=noise(nt,vec,9,4,0.55); nMel2=noise(nt,vec,45,5,0.6); nHb=noise(nt,vec,22,5,0.6); nFine=noise(nt,vec,350,4,0.6)
c=mix(nt,mrange(nt,nMel.outputs['Fac'],0.3,0.7),(0.54,0.31,0.22,1),(0.62,0.38,0.28,1))
c=mix(nt,mrange(nt,nMel2.outputs['Fac'],0.35,0.75,0,0.5),c,(0.47,0.27,0.18,1))
# capillary redness (hemoglobin) blotches + regional flush
hb=mrange(nt,nHb.outputs['Fac'],0.45,0.75,0,0.45)
flush=mx(mx(mul(toes,0.75),mul(heel,0.55)),mx(mul(knee,0.45),mul(ankle,0.35)))
flush=mx(flush,mul(footm,0.25))
red=mx(hb,mul(flush,mrange(nt,nHb.outputs['Fac'],0.2,0.8,0.6,1.0)))
c=mix(nt,red,c,(0.62,0.24,0.19,1))
# plantar skin: thicker, paler, yellowish; callus on heel & ball
c=mix(nt,mul(plantar,0.7),c,(0.60,0.36,0.27,1))
callus=mul(mx(mul(heel,plantar),ball),mrange(nt,nMel2.outputs['Fac'],0.3,0.7,0.4,0.85))
c=mix(nt,callus,c,(0.63,0.45,0.31,1))
# superficial veins (dorsum, ankle, shin) bluish-green, very subtle
vv=distort(vec,30,0.02)
vn=vor(vv,9,'DISTANCE_TO_EDGE')
vein=mrange(nt,vn.outputs['Distance'],0.02,0.0)
vmask=mul(sub(1.0,plantar),mx(mul(footm,0.55),mul(mrange(nt,Z,0.04,0.20,0.35,0.0),1.0)))
vein=mul(vein,mul(vmask,mrange(nt,nMel.outputs['Fac'],0.3,0.6,0.35,0.8)))
c=mix(nt,vein,c,(0.36,0.26,0.29,1))
# freckles / small nevi
fr=vor(vec,55,'F1'); sel_=node(nt,'ShaderNodeSeparateColor'); L(nt,fr.outputs['Color'],sel_.inputs[0])
spot=mul(mrange(nt,fr.outputs['Distance'],0.16,0.08),mrange(nt,sel_.outputs[0],0.90,0.93))
spot=mul(spot,sub(1.0,plantar))
c=mix(nt,mul(spot,0.7),c,(0.33,0.18,0.12,1))
# fine mottling
c=mix(nt,mrange(nt,nFine.outputs['Fac'],0.4,0.7,0,0.12),c,(0.50,0.27,0.20,1))
# ---- micro relief
pv=distort(vec,800,0.0006)
pore=vor(pv,2600,'F1'); poreH=mrange(nt,pore.outputs['Distance'],0.05,0.42)        # 0 in pore centre
furrow=vor(distort(vec,500,0.0012),650,'DISTANCE_TO_EDGE'); furH=mrange(nt,furrow.outputs['Distance'],0.0,0.07)
furrow2=vor(distort(vec,900,0.0006),1700,'DISTANCE_TO_EDGE'); fur2H=mrange(nt,furrow2.outputs['Distance'],0.0,0.08)
# dermatoglyphic ridges on sole
rid=wave(distort(vec,120,0.004),1300,4,2,'Y'); ridH=mul(plantar,rid.outputs['Fac'])
# toe knuckle + ankle flexion wrinkles
kw=wave(distort(vec,200,0.0025),900,3,2,'Y'); kH=mul(mul(toes,dorsal),mrange(nt,kw.outputs['Fac'],0.0,0.35,1,0))
aw=wave(distort(vec,150,0.003),500,3,2,'Z'); aH=mul(mul(ankle,mrange(nt,NY,-0.2,-0.6)),mrange(nt,aw.outputs['Fac'],0.0,0.3,1,0))
crease=mul(mrange(nt,wave(vec,260,9,4,'X').outputs['Fac'],0.0,0.25,1,0),plantar)
lump=noise(nt,vec,70,3,0.5)
h=add(mul(poreH,0.30),mul(furH,0.45))
h=add(h,mul(fur2H,0.18))
h=add(h,mul(ridH,0.22))
h=sub(h,mul(kH,0.9)); h=sub(h,mul(aH,0.6)); h=sub(h,mul(crease,0.9))
h=add(h,mul(lump.outputs['Fac'],0.6))
# wound surroundings: erythema + macerated, wrinkled rim
wt=attr(nt,'wound_t'); rim=attr(nt,'rim')
ery=mul(mrange(nt,wt.outputs['Fac'],1.8,1.0,0,1),mrange(nt,nHb.outputs['Fac'],0.3,0.7,0.55,1.0))
c=mix(nt,mul(ery,0.75),c,(0.55,0.15,0.11,1))
mac=mul(mrange(nt,rim.outputs['Fac'],0.0,0.75),mrange(nt,nFine.outputs['Fac'],0.35,0.65,0.6,1.0))
c=mix(nt,mac,c,(0.78,0.68,0.58,1))
h=add(h,mul(mac,mul(nFine.outputs['Fac'],1.4)))
# pores/furrows slightly darker & redder (occlusion of pigment)
cav=add(sub(1.0,mul(poreH,mul(furH,1.0))),mul(crease,0.8))
c=mix(nt,mul(cav,0.18),c,(0.42,0.20,0.15,1))
L(nt,c,P.inputs['Base Color'])
rough=add(0.40,mul(nFine.outputs['Fac'],0.10))
rough=add(rough,mul(cav,0.12))
rough=add(rough,mul(plantar,0.14))
rough=sub(rough,mul(shin,0.06))
rough=add(rough,mul(mac,0.10))
L(nt,rough,P.inputs['Roughness'])
P.subsurface_method='RANDOM_WALK_SKIN'
P.inputs['Subsurface Weight'].default_value=0.55
P.inputs['Subsurface Radius'].default_value=(1.0,0.36,0.17)
P.inputs['Subsurface Scale'].default_value=0.0035
P.inputs['Subsurface IOR'].default_value=1.4
P.inputs['Specular IOR Level'].default_value=0.5
P.inputs['Coat Weight'].default_value=0.12
P.inputs['Coat Roughness'].default_value=0.3
P.inputs['Coat IOR'].default_value=1.45
P.inputs['Sheen Weight'].default_value=0.12
P.inputs['Sheen Roughness'].default_value=0.45
P.inputs['Sheen Tint'].default_value=(0.85,0.75,0.70,1)
bump=node(nt,'ShaderNodeBump'); bump.inputs['Strength'].default_value=0.55; bump.inputs['Distance'].default_value=0.00012
L(nt,h,bump.inputs['Height']); L(nt,bump.outputs['Normal'],P.inputs['Normal'])
L(nt,bump.outputs['Normal'],P.inputs['Coat Normal'])

# ================= WOUND
wm_=bpy.data.materials.new("Wound_Granulation"); wm_.use_nodes=True; nt=wm_.node_tree
P=nt.nodes['Principled BSDF']
tc=node(nt,'ShaderNodeTexCoord'); vec=tc.outputs['Object']
g=attr(nt,'gran'); wt=attr(nt,'wound_t')
nA=noise(nt,vec,350,6,0.6); nB=noise(nt,vec,60,4,0.5); nC=noise(nt,vec,1500,3,0.5)
ramp=node(nt,'ShaderNodeValToRGB'); cr=ramp.color_ramp
cr.elements[0].position=0.0; cr.elements[0].color=(0.06,0.002,0.003,1)
cr.elements[1].position=1.0; cr.elements[1].color=(0.70,0.13,0.10,1)
e=cr.elements.new(0.35); e.color=(0.22,0.008,0.010,1)
e=cr.elements.new(0.7); e.color=(0.45,0.03,0.03,1)
gv=math_(nt,'ADD',math_(nt,'MULTIPLY',g.outputs['Fac'],0.8),math_(nt,'MULTIPLY',nA.outputs['Fac'],0.35))
gv=math_(nt,'SUBTRACT',gv,0.08)
L(nt,gv,ramp.inputs[0])
c=ramp.outputs[0]
# yellow fibrin/slough patches
slough=math_(nt,'MULTIPLY',mrange(nt,nB.outputs['Fac'],0.62,0.72),mrange(nt,g.outputs['Fac'],0.5,0.2))
c=mix(nt,math_(nt,'MULTIPLY',slough,0.8),c,(0.62,0.40,0.13,1))
# wall near edge: pale pink, macerated
wall=mrange(nt,wt.outputs['Fac'],0.80,0.98)
c=mix(nt,math_(nt,'MULTIPLY',wall,mrange(nt,nC.outputs['Fac'],0.3,0.7,0.5,0.95)),c,(0.68,0.33,0.27,1))
L(nt,c,P.inputs['Base Color'])
L(nt,math_(nt,'ADD',0.12,math_(nt,'MULTIPLY',slough,0.35)),P.inputs['Roughness'])
P.inputs['Subsurface Weight'].default_value=0.35
P.inputs['Subsurface Radius'].default_value=(1.0,0.2,0.12)
P.inputs['Subsurface Scale'].default_value=0.002
P.inputs['Coat Weight'].default_value=0.7
P.inputs['Coat Roughness'].default_value=0.06
P.inputs['Specular IOR Level'].default_value=0.6
bump=node(nt,'ShaderNodeBump'); bump.inputs['Strength'].default_value=0.5; bump.inputs['Distance'].default_value=0.0003
L(nt,math_(nt,'ADD',nA.outputs['Fac'],math_(nt,'MULTIPLY',nC.outputs['Fac'],0.5)),bump.inputs['Height']); L(nt,bump.outputs['Normal'],P.inputs['Normal'])

# ================= NAILS
nm=bpy.data.materials.new("Toenail"); nm.use_nodes=True; nt=nm.node_tree; P=nt.nodes['Principled BSDF']
nv=attr(nt,'nail_v'); nr=attr(nt,'nail_r')
tc=node(nt,'ShaderNodeTexCoord'); vec=tc.outputs['Object']
str_=node(nt,'ShaderNodeMapping'); str_.inputs['Scale'].default_value=(1,0.08,1); L(nt,vec,str_.inputs['Vector'])
nlong=noise(nt,str_.outputs['Vector'],900,3,0.5)
c=mix(nt,mrange(nt,nlong.outputs['Fac'],0.35,0.65,0,0.4),(0.50,0.27,0.24,1),(0.58,0.34,0.30,1))     # nail bed pink
c=mix(nt,mrange(nt,nv.outputs['Fac'],0.80,0.92),c,(0.72,0.62,0.52,1))                                # free edge
c=mix(nt,mul_:=None,c,c) if False else c
lun=node(nt,'ShaderNodeMath'); lun.operation='MULTIPLY'
L(nt,mrange(nt,nv.outputs['Fac'],0.22,0.08),lun.inputs[0]); L(nt,mrange(nt,nr.outputs['Fac'],0.95,0.6),lun.inputs[1])
c=mix(nt,mul_l:=lun.outputs[0],c,(0.66,0.50,0.46,1))                                                      # lunula
c=mix(nt,mrange(nt,nr.outputs['Fac'],0.86,1.0,0,0.6),c,(0.60,0.36,0.30,1))                           # cuticle fold
L(nt,c,P.inputs['Base Color'])
P.inputs['Roughness'].default_value=0.22
P.inputs['Subsurface Weight'].default_value=0.0; P.inputs['Subsurface Radius'].default_value=(1.0,0.5,0.35); P.inputs['Subsurface Scale'].default_value=0.001
P.inputs['Coat Weight'].default_value=0.3; P.inputs['Coat Roughness'].default_value=0.15
bump=node(nt,'ShaderNodeBump'); bump.inputs['Strength'].default_value=0.25; bump.inputs['Distance'].default_value=0.0001
L(nt,nlong.outputs['Fac'],bump.inputs['Height']); L(nt,bump.outputs['Normal'],P.inputs['Normal'])
# ================= cover guide
gm=bpy.data.materials.new("Guide"); gm.use_nodes=True
gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(0.2,0.6,1,1)
for o,m in (("Leg_Skin",skin_m),("Wound_Bed",wm_),("Toenails",nm),("Wound_Cover_Guide",gm)):
    ob=bpy.data.objects[o]; ob.data.materials.clear(); ob.data.materials.append(m)
bpy.ops.wm.save_as_mainfile(filepath=args[1])
