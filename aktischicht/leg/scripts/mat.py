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

# ================= SKIN
skin_m=bpy.data.materials.new("Skin"); skin_m.use_nodes=True; nt=skin_m.node_tree
P=nt.nodes['Principled BSDF']; out=nt.nodes['Material Output']
tc=node(nt,'ShaderNodeTexCoord'); vec=tc.outputs['Object']
geo=node(nt,'ShaderNodeNewGeometry')
sep=node(nt,'ShaderNodeSeparateXYZ'); L(nt,geo.outputs['Normal'],sep.inputs[0])
plantar=mrange(nt,sep.outputs['Z'],-0.25,-0.75)        # 1 on sole
sepP=node(nt,'ShaderNodeSeparateXYZ'); L(nt,vec,sepP.inputs[0])
lowfoot=mrange(nt,sepP.outputs['Z'],0.09,0.03)            # foot region
n1=noise(nt,vec,28,5,0.6); n2=noise(nt,vec,180,6,0.55); n3=noise(nt,vec,900,3,0.5)
base=(0.50,0.29,0.21,1)
c=mix(nt,mrange(nt,n1.outputs['Fac'],0.35,0.7),base,(0.56,0.33,0.24,1))
c=mix(nt,mrange(nt,n2.outputs['Fac'],0.45,0.75,0,0.35),c,(0.50,0.20,0.15,1))    # blotchy redness
c=mix(nt,mrange(nt,n3.outputs['Fac'],0.5,0.8,0,0.15),c,(0.36,0.20,0.13,1))      # fine pigment
# plantar paler, yellowish-pink
c=mix(nt,math_(nt,'MULTIPLY',plantar,0.85),c,(0.64,0.43,0.33,1))
# toe tips / heel / ankle flush: low foot slightly pinker on top
c=mix(nt,math_(nt,'MULTIPLY',lowfoot,0.25),c,(0.58,0.25,0.20,1))
# around wound: erythema and macerated whitish rim
wt=attr(nt,'wound_t'); rim=attr(nt,'rim')
ery=mrange(nt,wt.outputs["Fac"],1.8,1.0,0,1)
ery=math_(nt,'MULTIPLY',ery,mrange(nt,n2.outputs['Fac'],0.3,0.7,0.55,1.0))
c=mix(nt,math_(nt,'MULTIPLY',ery,0.75),c,(0.52,0.13,0.10,1))
mac=math_(nt,'MULTIPLY',mrange(nt,rim.outputs['Fac'],0.0,0.75),mrange(nt,n3.outputs['Fac'],0.35,0.65,0.6,1.0))
c=mix(nt,mac,c,(0.78,0.66,0.56,1))
L(nt,c,P.inputs['Base Color'])
rough=math_(nt,'ADD',0.42,math_(nt,'MULTIPLY',n2.outputs['Fac'],0.18))
rough=math_(nt,'ADD',rough,math_(nt,'MULTIPLY',plantar,0.12))
rough=math_(nt,'ADD',rough,math_(nt,'MULTIPLY',mac,0.12))
L(nt,rough,P.inputs['Roughness'])
P.inputs['Subsurface Weight'].default_value=0.22
P.inputs['Subsurface Radius'].default_value=(1.0,0.38,0.22)
P.inputs['Subsurface Scale'].default_value=0.004
P.inputs['Specular IOR Level'].default_value=0.45
# micro relief: pores + wrinkles + plantar creases + rim crackle
vor=node(nt,'ShaderNodeTexVoronoi'); vor.inputs['Scale'].default_value=2600; L(nt,vec,vor.inputs['Vector'])
pores=mrange(nt,vor.outputs['Distance'],0.0,0.35,0,1)
wr_vec=node(nt,'ShaderNodeMapping'); wr_vec.inputs['Scale'].default_value=(1,1,0.12); L(nt,vec,wr_vec.inputs['Vector'])
wr=noise(nt,wr_vec.outputs['Vector'],700,8,0.7)
wave=node(nt,'ShaderNodeTexWave'); wave.inputs['Scale'].default_value=260; wave.inputs['Distortion'].default_value=9; wave.inputs['Detail'].default_value=4; L(nt,vec,wave.inputs['Vector'])
crease=math_(nt,'MULTIPLY',mrange(nt,wave.outputs['Fac'],0.0,0.25,1,0),plantar)
hgt=math_(nt,'ADD',math_(nt,'MULTIPLY',pores,0.5),math_(nt,'MULTIPLY',wr.outputs['Fac'],0.6))
hgt=math_(nt,'SUBTRACT',hgt,math_(nt,'MULTIPLY',crease,0.5))
hgt=math_(nt,'ADD',hgt,math_(nt,'MULTIPLY',mac,math_(nt,'MULTIPLY',n3.outputs['Fac'],1.2)))
bump=node(nt,'ShaderNodeBump'); bump.inputs['Strength'].default_value=0.35; bump.inputs['Distance'].default_value=0.00025
L(nt,hgt,bump.inputs['Height']); L(nt,bump.outputs['Normal'],P.inputs['Normal'])

# ================= WOUND
wm_=bpy.data.materials.new("Wound_Granulation"); wm_.use_nodes=True; nt=wm_.node_tree
P=nt.nodes['Principled BSDF']
tc=node(nt,'ShaderNodeTexCoord'); vec=tc.outputs['Object']
g=attr(nt,'gran'); wt=attr(nt,'wound_t')
nA=noise(nt,vec,350,6,0.6); nB=noise(nt,vec,60,4,0.5); nC=noise(nt,vec,1500,3,0.5)
ramp=node(nt,'ShaderNodeValToRGB'); cr=ramp.color_ramp
cr.elements[0].position=0.0; cr.elements[0].color=(0.06,0.002,0.003,1)
cr.elements[1].position=1.0; cr.elements[1].color=(0.80,0.20,0.15,1)
e=cr.elements.new(0.35); e.color=(0.22,0.008,0.010,1)
e=cr.elements.new(0.7); e.color=(0.55,0.05,0.04,1)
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
nm=bpy.data.materials.new("Toenail"); nm.use_nodes=True; P=nm.node_tree.nodes['Principled BSDF']
P.inputs['Base Color'].default_value=(0.70,0.50,0.43,1); P.inputs['Roughness'].default_value=0.28
P.inputs['Subsurface Weight'].default_value=0.15; P.inputs['Coat Weight'].default_value=0.4; P.inputs['Coat Roughness'].default_value=0.15
# ================= cover guide
gm=bpy.data.materials.new("Guide"); gm.use_nodes=True
gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(0.2,0.6,1,1)
for o,m in (("Leg_Skin",skin_m),("Wound_Bed",wm_),("Toenails",nm),("Wound_Cover_Guide",gm)):
    ob=bpy.data.objects[o]; ob.data.materials.clear(); ob.data.materials.append(m)
bpy.ops.wm.save_as_mainfile(filepath=args[1])
