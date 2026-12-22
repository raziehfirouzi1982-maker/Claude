"""عروسک‌های نمدی و پشمی: گوسفند، بز، شتر، مرد و زن عشایر. مدل با SDF و مارچینگ‌کیوب."""
import numpy as np, bpy, os, math
from skimage.measure import marching_cubes
from world import *
CACHE=os.environ.get('ACT_CACHE','/home/user/w/actcache'); os.makedirs(CACHE,exist_ok=True)
v=lambda *a:np.array(a,float)
def ell(c,r,col,rot=0):   # بیضی‌گون، rot حول y
    c=v(*c);r=v(*r)
    def f(p):
        q=p-c
        if rot: s,k=math.sin(rot),math.cos(rot); q=np.stack([q[...,0]*k-q[...,2]*s,q[...,1],q[...,0]*s+q[...,2]*k],-1)
        k0=np.linalg.norm(q/r,axis=-1); k1=np.linalg.norm(q/(r*r),axis=-1)+1e-9; return k0*(k0-1)/k1
    return f,col
def cap(a,b,r1,r2,col):   # کپسول مخروطی
    a=v(*a);b=v(*b);ab=b-a;L=ab@ab
    def f(p):
        t=np.clip(((p-a)@ab)/L,0,1); return np.linalg.norm(p-a-t[...,None]*ab,axis=-1)-(r1+(r2-r1)*t)
    return f,col
def lathe(prof,col,sx=1,sy=1,fold=0,nf=14):   # دامن و کلاه: پروفایل [(z,r)]
    zs=np.array([q[0] for q in prof]);rs=np.array([q[1] for q in prof])
    def f(p):
        a=np.arctan2(p[...,1]/sy,p[...,0]/sx); r=np.hypot(p[...,0]/sx,p[...,1]/sy)
        t=np.clip((p[...,2]-zs[0])/(zs[-1]-zs[0]),0,1)
        R=np.interp(p[...,2],zs,rs)*(1+fold*(1-t)*np.sin(a*nf)); d=(r-R)*.8
        return np.maximum(d,np.maximum(zs[0]-p[...,2],p[...,2]-zs[-1]))
    return f,col
def build(name,prims,lo,hi,n=70,k=.05,paint=None):
    fn=f'{CACHE}/{name}.npz'
    if not os.path.exists(fn):
        lo=v(*lo);hi=v(*hi);st=(hi-lo).max()/n; ax=[np.arange(lo[i],hi[i]+st,st) for i in range(3)]
        G=np.stack(np.meshgrid(*ax,indexing='ij'),-1).astype(np.float32)
        def ev(p):
            D=np.stack([f(p) for f,_ in prims]); 
            m=D.min(0); W=np.exp(-(D-m)/k); d=m-k*np.log(W.sum(0)); return d,D
        d,_=ev(G); V,F,_,_=marching_cubes(d.astype(np.float32),0,spacing=(st,)*3); V=V+lo
        _,D=ev(V); W=np.exp(-(D-D.min(0))/(k*.25)); W/=W.sum(0); C=np.einsum('iv,ic->vc',W,np.stack([c for _,c in prims]))
        if paint is not None: C=paint(V,C)
        np.savez(fn,V=V.astype(np.float32),F=F[:,::-1].astype(np.int32),C=C.astype(np.float32))
    z=np.load(fn); me=bpy.data.meshes.new(name); me.from_pydata(z['V'],[],z['F']); me.polygons.foreach_set('use_smooth',np.ones(len(z['F']),bool))
    a=me.attributes.new('col','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.concatenate([z['C'],np.ones((len(z['C']),1))],1).astype(np.float32).ravel())
    me.materials.append(felt()); me.update(); return me
def felt():
    m=bpy.data.materials.get('felt')
    if m: return m
    m,nt=new_mat('felt'); a=nt.nodes.new('ShaderNodeAttribute'); a.attribute_name='col'
    oi=nt.nodes.new('ShaderNodeObjectInfo'); mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs['Factor'].default_value=1
    nt.links.new(a.outputs['Color'],mx.inputs[6]); nt.links.new(oi.outputs['Color'],mx.inputs[7])
    b=wool(nt,mx.outputs[2],sheen=.5,bump=.04,scale=26,strength=.55); finish(nt,b.outputs[0]); return m
P=PAL
def fib(n):
    i=np.arange(n)+.5; ph=np.arccos(1-2*i/n); th=math.pi*(1+5**.5)*i; return np.stack([np.cos(th)*np.sin(ph),np.sin(th)*np.sin(ph),np.cos(ph)],1)
# همه رو به +X راه می‌روند؛ قد گوسفند حدود ۱
def m_sheep():
    W=P['ivory']; D=P['black']*1.6; rng=np.random.default_rng(1)
    pr=[ell((0,0,.62),(.44,.29,.27),W)]
    for q in fib(74): pr.append(ell(tuple(q*v(.45,.30,.28)+v(0,0,.63)),(.085+.02*rng.random(),)*3,W))
    pr+=[ell((.40,0,.80),(.13,.13,.12),W)]
    body=build('sheep_body',pr,(-.65,-.5,.2),(.7,.5,1.1),90,.012)
    hd=build('sheep_head',[ell((.10,0,-.02),(.17,.085,.095),D,.5),ell((.0,0,.06),(.10,.10,.08),W),ell((.0,.13,.01),(.035,.09,.03),D),ell((.0,-.13,.01),(.035,.09,.03),D)],(-.2,-.3,-.25),(.35,.3,.2),60,.012)
    leg=build('sheep_leg',[cap((0,0,0),(0,0,-.40),.05,.036,D)],(-.1,-.1,-.5),(.1,.1,.1),40,.01)
    return dict(body=body,head=hd,leg=leg,hp=(.50,0,.80),lp=[(.24,.13,.44),(.24,-.13,.44),(-.24,.13,.44),(-.24,-.13,.44)])
def m_goat():
    W=P['brown']*.45; D=P['black']
    body=build('goat_body',[ell((0,0,.68),(.42,.19,.21),W),ell((-.25,0,.70),(.2,.18,.2),W),cap((.3,0,.75),(.52,0,1.0),.13,.09,W),cap((-.42,0,.8),(-.5,0,.92),.03,.02,D)],(-.65,-.4,.2),(.75,.4,1.2),70,.03)
    hd=build('goat_head',[ell((.10,0,-.02),(.16,.07,.075),W,.6),cap((-.02,.05,.07),(-.13,.09,.30),.03,.012,P['camel']),cap((-.02,-.05,.07),(-.13,-.09,.30),.03,.012,P['camel']),ell((-.03,.11,.0),(.03,.08,.03),D),ell((-.03,-.11,.0),(.03,.08,.03),D),cap((.17,0,-.12),(.15,0,-.24),.03,.01,D)],(-.25,-.3,-.35),(.35,.3,.4),60,.012)
    leg=build('goat_leg',[cap((0,0,0),(0,0,-.50),.05,.03,W*.6)],(-.1,-.1,-.6),(.1,.1,.1),40,.01)
    return dict(body=body,head=hd,leg=leg,hp=(.54,0,1.04),lp=[(.26,.10,.54),(.26,-.10,.54),(-.28,.10,.54),(-.28,-.10,.54)])
def m_camel():
    """قد کوهان حدود ۲.۳"""
    W=P['camel']*.85; D=W*.55
    body=build('camel_body',[ell((0,0,1.50),(.74,.33,.37),W),ell((.42,0,1.48),(.36,.29,.36),W),ell((-.48,0,1.52),(.34,.28,.33),W),ell((-.02,0,1.95),(.30,.20,.32),W*.92),cap((-.80,0,1.55),(-.90,0,1.05),.035,.05,D)],(-1.05,-.5,.95),(1.0,.5,2.45),90,.07)
    neck=build('camel_neck',[cap((0,0,0),(.30,0,-.10),.21,.17,W),cap((.30,0,-.10),(.58,0,.18),.17,.13,W),cap((.58,0,.18),(.70,0,.62),.13,.10,W),cap((.70,0,.62),(.74,0,.80),.10,.10,W),
        ell((.88,0,.84),(.22,.09,.10),W,.25),ell((1.04,0,.78),(.09,.075,.075),W*.9),cap((.72,.07,.92),(.68,.10,1.0),.035,.02,D),cap((.72,-.07,.92),(.68,-.10,1.0),.035,.02,D),ell((.90,.085,.885),(.022,.015,.022),P['black']),ell((.90,-.085,.885),(.022,.015,.022),P['black']),ell((.70,0,.94),(.10,.07,.06),D)],(-.3,-.35,-.4),(1.25,.35,1.12),100,.035)
    up=build('camel_up',[cap((0,0,0),(0,0,-.62),.14,.075,W),ell((0,0,-.62),(.085,.08,.085),W*.8)],(-.25,-.25,-.8),(.25,.25,.2),50,.03)
    lo=build('camel_lo',[cap((0,0,0),(0,0,-.62),.068,.05,W),ell((.04,0,-.68),(.13,.10,.06),D)],(-.2,-.2,-.8),(.25,.2,.1),50,.03)
    def blanket(V,C):
        s=((V[:,0]*5+np.abs(V[:,2]*5)%1.)%1.); out=np.where((s<.5)[:,None],P['madder'],P['saffron']); out=np.where(((V[:,0]*5)%1<.14)[:,None],P['indigo'],out); return np.where((np.abs(V[:,0])>.43)[:,None],P['ivory'],out)
    sad=build('camel_saddle',[ell((0,0,1.60),(.50,.40,.46),P['madder']),ell((0,0,2.0),(.36,.25,.32),P['madder'])],(-.6,-.5,1.35),(.6,.5,2.4),70,.05,blanket)
    return dict(body=body,neck=neck,up=up,lo=lo,sad=sad,hp=(.62,0,1.55),lp=[(.45,.20,1.33),(.45,-.20,1.33),(-.52,.20,1.33),(-.52,-.20,1.33)])
SK=hexc('#B98363')
def m_woman(name,c1,c2,scarf):
    def pt(V,C):
        z=V[:,2]; t=(z%.155)/.155; sk=(z<.86); C=np.where((sk&(t<.18))[:,None],P['saffron'],C); return np.where((sk&(z%.31<.155)&(t>=.18))[:,None],c2,C)
    body=build(name,[lathe([(0,.46),(.12,.43),(.5,.30),(.86,.15),(.95,.13)],c1,1,.9,.09,13),lathe([(.84,.15),(1.05,.17),(1.28,.17),(1.36,.09)],c2,.8,1),
        cap((0,.17,1.27),(.10,.27,1.02),.062,.055,c2),cap((.10,.27,1.02),(.27,.15,1.0),.055,.045,c2),cap((0,-.17,1.27),(.10,-.27,1.02),.062,.055,c2),cap((.10,-.27,1.02),(.27,-.15,1.0),.055,.045,c2),ell((.30,.13,1.0),(.05,.045,.045),SK),ell((.30,-.13,1.0),(.05,.045,.045),SK),
        ell((.035,0,1.52),(.125,.115,.14),SK),ell((-.03,0,1.55),(.155,.15,.165),scarf),lathe([(1.05,.24),(1.3,.21),(1.46,.12)],scarf,.8,1,.05,9)],(-.6,-.55,-.02),(.6,.55,1.78),120,.012,pt)
    return body
def m_man():
    W=P['ivory'];K=P['black']
    def pt(V,C):
        x,y,z=V.T; ch=(z>.62)&(z<1.33)&(np.abs(y)<.2); s=(np.arctan2(y,x)*3.2)%1; return np.where((ch&(s<.45)&(z<1.18))[:,None],K,C)
    body=build('man_body',[lathe([(.60,.24),(.7,.22),(1.0,.17),(1.2,.20),(1.33,.17),(1.38,.07)],W,.78,1),
        cap((0,.20,1.28),(-.05,.27,1.0),.065,.055,W),cap((-.05,.27,1.0),(.14,.25,.84),.055,.045,W),ell((.17,.25,.82),(.045,.04,.045),SK),
        cap((0,-.20,1.28),(.10,-.28,1.05),.065,.055,W),cap((.10,-.28,1.05),(.28,-.25,1.12),.055,.045,W),ell((.31,-.25,1.13),(.045,.045,.05),SK),
        ell((.02,0,1.50),(.115,.105,.13),SK),ell((.05,0,1.44),(.09,.07,.05),K*2),lathe([(1.55,.135),(1.60,.13),(1.76,.115),(1.80,.09)],K,1,1),cap((.33,-.27,1.75),(.33,-.27,.05),.018,.018,P['brown'])],(-.5,-.5,-.0),(.6,.5,1.85),120,.012,pt)
    leg=build('man_leg',[cap((0,0,0),(0,0,-.55),.125,.10,K*1.3),ell((.05,0,-.62),(.11,.06,.045),P['brown'])],(-.2,-.2,-.72),(.25,.2,.15),50,.02)
    return dict(body=body,leg=leg,lp=[(0,.09,.66),(0,-.09,.66)])
class Lib: pass
def lib():
    L=Lib(); L.sheep=m_sheep();L.goat=m_goat();L.camel=m_camel();L.man=m_man()
    L.women=[m_woman('woman_a',P['madder'],P['teal'],P['ivory']),m_woman('woman_b',P['indigo']*1.4,P['rose'],P['saffron']),m_woman('woman_c',P['moss'],P['madder'],P['rose'])]; return L
def ob(me,parent=None,loc=(0,0,0),name=None):
    o=bpy.data.objects.new(name or me.name,me); bpy.context.scene.collection.objects.link(o); o.parent=parent; o.location=loc; return o
def empty(name,parent=None,loc=(0,0,0)):
    o=bpy.data.objects.new(name,None); bpy.context.scene.collection.objects.link(o); o.parent=parent; o.location=loc; return o
GAIT=dict(sheep=(.46,.44),goat=(.44,.54),man=(.48,.66),camel=(.36,1.24))   # دامنهٔ زاویه، طول پا
DUTY=.6
def gait(ph):
    """۶۰٪ چرخه پا روی زمین با سرعت ثابتِ بدن عقب می‌رود (بدون سُر)، ۴۰٪ در هوا نرم جلو می‌آید"""
    c=(ph/(2*math.pi))%1
    if c<DUTY: return -1+2*c/DUTY,0.
    s=(c-DUTY)/(1-DUTY); return 1-2*(s*s*(3-2*s)),math.sin(math.pi*s)
def stride_of(k): A,Lg=GAIT[k]; return 2*Lg*math.sin(A)/DUTY
class Actor:
    """راه رفتن: phase بر حسب چرخهٔ گام"""
    def __init__(s,L,kind,scale=1,seed=0,tint=(1,1,1),variant=0):
        s.kind=kind;s.scale=scale;s.seed=seed; s.root=empty(kind); s.legs=[];s.low=[];s.head=None
        q=getattr(L,kind,None)
        if kind=='woman':
            s.body=ob(L.women[variant%3],s.root); s.stride=.9
        else:
            s.body=ob(q['body'],s.root)
            if kind=='camel':
                s.head=ob(q['neck'],s.body,q['hp']); s.sad=ob(q['sad'],s.body)
                for p in q['lp']: u=ob(q['up'],s.root,p); s.legs.append(u); s.low.append(ob(q['lo'],u,(0,0,-.62)))
                s.stride=stride_of('camel')
            else:
                if 'head' in q: s.head=ob(q['head'],s.body,q['hp'])
                for p in q['lp']: s.legs.append(ob(q['leg'],s.root,p))
                s.stride=stride_of(kind)
        for o in [s.body,s.head]+s.legs+s.low:
            if o: o.color=(*tint,1)
        s.lp=[tuple(l.location) for l in s.legs]
    def objs(s): return [s.root,s.body]+([s.head] if s.head else [])+s.legs+s.low
    def pose(s,loc,yaw,dist,amp=1,graze=0,t=0,pitch=0):
        s.root.location=loc; s.root.rotation_euler=(0,pitch,yaw); s.root.scale=(s.scale,)*3
        ph=(dist/(s.stride*s.scale)+s.seed*.37)*2*math.pi; sn=math.sin;cs=math.cos
        if s.kind=='woman':
            s.body.location=(0,0,.035*abs(sn(ph))*amp); s.body.rotation_euler=(.05*sn(ph)*amp,.03*amp+.02*sn(2*ph)*amp,.07*sn(ph)*amp); return
        if s.kind=='man':
            for i,l in enumerate(s.legs): l.rotation_euler=(0,math.asin(math.sin(GAIT['man'][0])*gait(ph+math.pi*i)[0])*amp,0)
            s.body.location=(0,0,.03*abs(cs(ph))*amp); s.body.rotation_euler=(.03*sn(ph)*amp,.05*amp,.07*sn(ph)*amp); return
        off=[0,math.pi,.5*math.pi,1.5*math.pi] if s.kind!='camel' else [0,math.pi,.35,math.pi+.35]  # شتر: گام هم‌سو
        for i,l in enumerate(s.legs):
            a,sw=gait(ph+off[i]); l.rotation_euler=(0,(math.asin(math.sin(GAIT[s.kind][0])*a)-(.30*sw if s.low else 0))*amp,0)
            if s.low: s.low[i].rotation_euler=(0,.85*sw*amp,0)
        s.body.location=(0,0,(.022 if s.kind!='camel' else .045)*sn(2*ph)*amp); s.body.rotation_euler=((.03 if s.kind=='camel' else .02)*sn(ph)*amp,.018*sn(2*ph+1)*amp,0)
        if s.head: s.head.rotation_euler=(0,(.10 if s.kind!='camel' else .06)*sn(2*ph+.8)*amp+graze*1.1+.03*sn(t*1.7+s.seed*2),.12*sn(t*.9+s.seed*3)*(1-graze))
