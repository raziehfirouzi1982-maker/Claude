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

# ================= SKIN v3 (photo-referenced)
skin_m=bpy.data.materials.new("Skin"); skin_m.use_nodes=True; nt=skin_m.node_tree
P=nt.nodes['Principled BSDF']
tc=node(nt,'ShaderNodeTexCoord'); vec=tc.outputs['Object']
geo=node(nt,'ShaderNodeNewGeometry')
sepN=node(nt,'ShaderNodeSeparateXYZ'); L(nt,geo.outputs['Normal'],sepN.inputs[0])
sepP=node(nt,'ShaderNodeSeparateXYZ'); L(nt,vec,sepP.inputs[0])
X,Y,Z=sepP.outputs['X'],sepP.outputs['Y'],sepP.outputs['Z']
NZ,NY,NX=sepN.outputs['Z'],sepN.outputs['Y'],sepN.outputs['X']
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
def wave(v,scale,dist,detail=3,direction='X'):
    n=node(nt,'ShaderNodeTexWave'); n.bands_direction=direction
    n.inputs['Scale'].default_value=scale; n.inputs['Distortion'].default_value=dist; n.inputs['Detail'].default_value=detail
    L(nt,v,n.inputs['Vector']); return n
plantar=mrange(nt,NZ,-0.25,-0.7)
dorsal=mrange(nt,NZ,0.2,0.6)
footm=mrange(nt,Z,0.10,0.05)
toes=mul(mrange(nt,Y,-0.075,-0.092),mrange(nt,Z,0.045,0.03))
heel=mul(mrange(nt,Y,0.07,0.11),mrange(nt,Z,0.06,0.015))
ankle=mul(mrange(nt,Z,0.04,0.07),mrange(nt,Z,0.12,0.09))
knee=mrange(nt,Z,0.38,0.46)
ball=mul(plantar,mul(mrange(nt,Y,-0.03,-0.055),mrange(nt,Y,-0.10,-0.08)))
edgeP=mul(mrange(nt,NZ,0.1,-0.25),mrange(nt,NZ,-0.75,-0.4))   # lateral/medial border of sole
nMel=noise(nt,vec,7,4,0.55); nMel2=noise(nt,vec,40,5,0.6); nHb=noise(nt,vec,18,5,0.6); nFine=noise(nt,vec,320,4,0.6)
# tanned leg / dorsum
c=mix(nt,mrange(nt,nMel.outputs['Fac'],0.3,0.7),(0.40,0.205,0.125,1),(0.47,0.25,0.155,1))
c=mix(nt,mrange(nt,nMel2.outputs['Fac'],0.35,0.75,0,0.45),c,(0.36,0.18,0.105,1))
# shin front slightly more tanned, calf back paler
back=mrange(nt,NY,0.2,0.8)
c=mix(nt,mul(back,mrange(nt,Z,0.12,0.2)),c,(0.50,0.29,0.19,1))
# redness: toes, knuckles, ankle, heel edge, knee
hb=mrange(nt,nHb.outputs['Fac'],0.45,0.75,0,0.35)
flush=mx(mx(mul(toes,0.85),mul(heel,0.5)),mx(mul(knee,0.35),mul(ankle,0.30)))
flush=mx(flush,mul(edgeP,0.55))
red=mx(hb,mul(flush,mrange(nt,nHb.outputs['Fac'],0.2,0.8,0.65,1.0)))
c=mix(nt,red,c,(0.50,0.15,0.10,1))
# plantar: pale pink-cream, yellowish callus on heel / ball
c=mix(nt,mul(plantar,0.92),c,(0.62,0.37,0.27,1))
callus=mul(mx(mul(heel,plantar),ball),mrange(nt,nMel2.outputs['Fac'],0.25,0.7,0.35,0.85))
c=mix(nt,callus,c,(0.62,0.43,0.27,1))
toepad=mul(mul(toes,plantar),0.7)
c=mix(nt,toepad,c,(0.62,0.30,0.24,1))
# veins (geometry attribute) bluish under tan
va=attr(nt,'vein'); ta=attr(nt,'tendon')
c=mix(nt,mul(va.outputs['Fac'],0.45),c,(0.30,0.20,0.20,1))
c=mix(nt,mul(ta.outputs['Fac'],0.25),c,(0.52,0.30,0.20,1))
# freckles / moles on leg
fr=vor(vec,48,'F1'); sel_=node(nt,'ShaderNodeSeparateColor'); L(nt,fr.outputs['Color'],sel_.inputs[0])
spot=mul(mrange(nt,fr.outputs['Distance'],0.14,0.07),mrange(nt,sel_.outputs[0],0.92,0.95))
spot=mul(spot,sub(1.0,plantar))
c=mix(nt,mul(spot,0.8),c,(0.22,0.11,0.07,1))
c=mix(nt,mrange(nt,nFine.outputs['Fac'],0.4,0.7,0,0.10),c,(0.38,0.18,0.12,1))
# ---- micro relief
pv=distort(vec,800,0.0006)
pore=vor(pv,2400,'F1'); poreH=mrange(nt,pore.outputs['Distance'],0.05,0.42)
furrow=vor(distort(vec,500,0.0012),600,'DISTANCE_TO_EDGE'); furH=mrange(nt,furrow.outputs['Distance'],0.0,0.07)
furrow2=vor(distort(vec,900,0.0006),1600,'DISTANCE_TO_EDGE'); fur2H=mrange(nt,furrow2.outputs['Distance'],0.0,0.08)
rid=wave(distort(vec,120,0.004),1400,4,2,'Y'); ridH=mul(plantar,rid.outputs['Fac'])
kw=wave(distort(vec,200,0.002),1000,2.5,2,'Y'); kH=mul(mul(toes,dorsal),mrange(nt,kw.outputs['Fac'],0.0,0.35,1,0))
aw=wave(distort(vec,150,0.003),520,3,2,'Z'); aH=mul(mul(ankle,mrange(nt,NY,-0.2,-0.6)),mrange(nt,aw.outputs['Fac'],0.0,0.3,1,0))
crease=mul(mrange(nt,wave(vec,240,9,4,'X').outputs['Fac'],0.0,0.25,1,0),plantar)
heelcrack=mul(mul(heel,edgeP),mrange(nt,vor(distort(vec,300,0.003),220,'DISTANCE_TO_EDGE').outputs['Distance'],0.0,0.03,1,0))
lump=noise(nt,vec,70,3,0.5)
h=add(mul(poreH,0.30),mul(furH,0.45)); h=add(h,mul(fur2H,0.18)); h=add(h,mul(ridH,0.22))
h=sub(h,mul(kH,1.0)); h=sub(h,mul(aH,0.6)); h=sub(h,mul(crease,0.8)); h=sub(h,mul(heelcrack,0.6))
h=add(h,mul(lump.outputs['Fac'],0.5))
# wound surroundings
wt=attr(nt,'wound_t'); rim=attr(nt,'rim')
ery=mul(mrange(nt,wt.outputs['Fac'],1.25,1.0,0,1),mrange(nt,nHb.outputs['Fac'],0.3,0.7,0.55,1.0))
c=mix(nt,mul(ery,0.8),c,(0.55,0.07,0.06,1))
mac=mul(mrange(nt,rim.outputs['Fac'],0.0,0.6),mrange(nt,nFine.outputs['Fac'],0.35,0.65,0.7,1.0))
fl=attr(nt,'flap')
mac=math_(nt,'MAXIMUM',mac,mrange(nt,fl.outputs['Fac'],0.1,0.5))
maccol=mix(nt,mrange(nt,nHb.outputs['Fac'],0.35,0.7),(0.76,0.66,0.60,1),(0.70,0.57,0.56,1))
c=mix(nt,mul(mac,0.9),c,maccol)
h=add(h,mul(mac,mul(nFine.outputs['Fac'],1.4)))
cav=add(sub(1.0,mul(poreH,furH)),mul(add(crease,kH),0.8))
c=mix(nt,mul(cav,0.22),c,(0.30,0.13,0.09,1))
# ---- toenails (attribute from geometry)
na=attr(nt,'nail'); nailw=mrange(nt,na.outputs['Fac'],0.35,0.7)
nlong=noise(nt,distort(vec,60,0.001),900,3,0.5)
ncol=mix(nt,mrange(nt,nlong.outputs['Fac'],0.35,0.65,0,0.5),(0.50,0.27,0.23,1),(0.58,0.36,0.31,1))
fold=mul(mrange(nt,na.outputs['Fac'],0.12,0.3),mrange(nt,na.outputs['Fac'],0.5,0.32))
c=mix(nt,mul(fold,0.5),c,(0.42,0.20,0.15,1))
c=mix(nt,nailw,c,ncol)
L(nt,c,P.inputs['Base Color'])
rough=add(0.42,mul(nFine.outputs['Fac'],0.10)); rough=add(rough,mul(cav,0.10)); rough=add(rough,mul(plantar,0.12))
rough=add(rough,mul(mac,0.10))
rough=mix(nt,nailw,rough,0.18) if False else math_(nt,'ADD',mul(rough,sub(1.0,nailw)),mul(nailw,0.2))
L(nt,rough,P.inputs['Roughness'])
P.subsurface_method='RANDOM_WALK_SKIN'
L(nt,math_(nt,'ADD',mul(sub(1.0,nailw),0.85),mul(nailw,0.25)),P.inputs['Subsurface Weight'])
P.inputs['Subsurface Radius'].default_value=(1.0,0.37,0.18)
P.inputs['Subsurface Scale'].default_value=0.0028
P.inputs['Subsurface IOR'].default_value=1.4
P.inputs['Specular IOR Level'].default_value=0.5
L(nt,math_(nt,'ADD',0.08,mul(nailw,0.15)),P.inputs['Coat Weight'])
P.inputs['Coat Roughness'].default_value=0.3
P.inputs['Sheen Weight'].default_value=0.18; P.inputs['Sheen Roughness'].default_value=0.4
P.inputs['Sheen Tint'].default_value=(0.9,0.8,0.72,1)
h=mix_f=math_(nt,'ADD',mul(h,sub(1.0,nailw)),mul(nlong.outputs['Fac'],mul(nailw,0.3)))
bump=node(nt,'ShaderNodeBump'); bump.inputs['Strength'].default_value=0.5; bump.inputs['Distance'].default_value=0.00012
L(nt,h,bump.inputs['Height']); L(nt,bump.outputs['Normal'],P.inputs['Normal']); L(nt,bump.outputs['Normal'],P.inputs['Coat Normal'])

# ================= WOUND (raw red rim + yellow slough crater)
wm_=bpy.data.materials.new("Wound_Granulation"); wm_.use_nodes=True; nt=wm_.node_tree
P=nt.nodes['Principled BSDF']
tc=node(nt,'ShaderNodeTexCoord'); vec=tc.outputs['Object']
g=attr(nt,'gran'); wt=attr(nt,'wound_t'); sl=attr(nt,'slough'); dp=attr(nt,'depth')
nA=noise(nt,vec,420,6,0.6); nB=noise(nt,vec,90,4,0.55); nC=noise(nt,vec,1500,3,0.5)
ramp=node(nt,'ShaderNodeValToRGB'); cr=ramp.color_ramp
cr.elements[0].position=0.0; cr.elements[0].color=(0.08,0.002,0.004,1)
cr.elements[1].position=1.0; cr.elements[1].color=(0.62,0.05,0.05,1)
e=cr.elements.new(0.40); e.color=(0.30,0.006,0.010,1)
e=cr.elements.new(0.72); e.color=(0.48,0.018,0.022,1)
gv=math_(nt,'ADD',math_(nt,'MULTIPLY',g.outputs['Fac'],0.7),math_(nt,'MULTIPLY',nA.outputs['Fac'],0.45))
# deeper = darker
gv=math_(nt,'SUBTRACT',gv,mrange(nt,dp.outputs['Fac'],0.0025,0.0075,0,0.55))
nV=noise(nt,vec,140,3,0.5)
gv=math_(nt,'ADD',gv,math_(nt,'MULTIPLY',math_(nt,'SUBTRACT',nV.outputs['Fac'],0.5),0.35))
L(nt,gv,ramp.inputs[0]); c=ramp.outputs[0]
bl=attr(nt,'blood')
c=mix(nt,math_(nt,'MULTIPLY',bl.outputs['Fac'],0.75),c,(0.13,0.004,0.006,1))
pinkish=mrange(nt,nV.outputs['Fac'],0.62,0.75,0,0.35)
c=mix(nt,pinkish,c,(0.72,0.22,0.20,1))
# slough / fibrin: creamy yellow-white chunks with brownish edges
slf=mrange(nt,sl.outputs['Fac'],0.15,0.55)
scol=mix(nt,mrange(nt,nB.outputs['Fac'],0.35,0.7),(0.62,0.50,0.26,1),(0.80,0.72,0.50,1))
scol=mix(nt,mrange(nt,nC.outputs['Fac'],0.55,0.75,0,0.5),scol,(0.45,0.25,0.10,1))
edge=math_(nt,'MULTIPLY',mrange(nt,sl.outputs['Fac'],0.05,0.2),mrange(nt,sl.outputs['Fac'],0.45,0.25))
c=mix(nt,math_(nt,'MULTIPLY',edge,0.6),c,(0.40,0.12,0.05,1))
scol=mix(nt,mrange(nt,dp.outputs['Fac'],0.004,0.008,0,0.55),scol,(0.30,0.18,0.08,1))
c=mix(nt,slf,c,scol)
# punched wall: lighter pink-white at very edge (cut epidermis)
wall=mrange(nt,wt.outputs['Fac'],0.92,1.0)
c=mix(nt,math_(nt,'MULTIPLY',wall,0.8),c,(0.70,0.45,0.40,1))
L(nt,c,P.inputs['Base Color'])
L(nt,math_(nt,'ADD',0.08,math_(nt,'MULTIPLY',slf,0.45)),P.inputs['Roughness'])
P.inputs['Subsurface Weight'].default_value=0.4
P.inputs['Subsurface Radius'].default_value=(1.0,0.2,0.12)
P.inputs['Subsurface Scale'].default_value=0.002
L(nt,math_(nt,'MULTIPLY',math_(nt,'SUBTRACT',1.0,slf),0.55),P.inputs['Coat Weight'])
P.inputs['Coat Roughness'].default_value=0.14
P.inputs['Specular IOR Level'].default_value=0.6
bump=node(nt,'ShaderNodeBump'); bump.inputs['Strength'].default_value=0.7; bump.inputs['Distance'].default_value=0.0004
L(nt,math_(nt,'ADD',nA.outputs['Fac'],math_(nt,'MULTIPLY',nC.outputs['Fac'],0.6)),bump.inputs['Height']); L(nt,bump.outputs['Normal'],P.inputs['Normal'])

# ================= cover guide
gm=bpy.data.materials.new("Guide"); gm.use_nodes=True
gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(0.2,0.6,1,1)
for o,m in (("Leg_Skin",skin_m),("Wound_Bed",wm_),("Wound_Cover_Guide",gm)):
    ob=bpy.data.objects[o]; ob.data.materials.clear(); ob.data.materials.append(m)
bpy.ops.wm.save_as_mainfile(filepath=args[1])
