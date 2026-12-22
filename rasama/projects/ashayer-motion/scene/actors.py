"""عروسک‌های نمدی و پشمی: گوسفند، بز، گاو، قاطر، مرد و زن بختیاری. مدل با SDF و مارچینگ‌کیوب."""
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
# همه رو به +X راه می‌روند؛ قد گوسفند حدود ۱، آدم ۱.۸، پشت قاطر ۱.۴
TURQ=hexc('#1592A0');PURP=hexc('#5C2A66');GOLD=hexc('#EBB040');RUST=hexc('#7C4526');MULE=hexc('#5B3A26');CREAM=P['ivory']
def eyes(x,y,z,r=.017): return [ell((x,q*y,z),(r,r,r*1.15),P['black']*.7) for q in(1,-1)]
def shag(c,r,col,amp=.011):   # پشم بلند بز: شیارهای عمودی
    g,_=ell(c,r,col)
    def f(p): x,y,z=p[...,0],p[...,1],p[...,2]; w=np.clip((.86-z)*4,0,1); return g(p)+amp*w*np.sin(x*44+3*np.sin(z*5+x*7)+np.sign(y)*1.3)*(.6+.4*np.sin(x*17+z*3))
    return f,col
def m_sheep():
    """گوسفند دنبه‌دار لری: دنبهٔ پهن، گوش آویزان، صورت قهوه‌ای یا شیری"""
    W=CREAM; D=hexc('#4A2E1E'); rng=np.random.default_rng(1)
    pr=[ell((0,0,.62),(.44,.29,.27),W)]
    for q in fib(74): pr.append(ell(tuple(q*v(.45,.30,.28)+v(0,0,.63)),(.085+.02*rng.random(),)*3,W))
    pr+=[ell((.40,0,.80),(.13,.13,.12),W),ell((-.50,.075,.56),(.10,.11,.17),W),ell((-.50,-.075,.56),(.10,.11,.17),W),ell((-.54,0,.40),(.06,.05,.09),W)]
    body=build('sheep_body2',pr,(-.75,-.5,.2),(.7,.5,1.1),100,.012)
    hd=lambda n,C:build(n,[ell((.10,0,-.03),(.18,.080,.092),C,.55),ell((.19,0,-.11),(.065,.06,.055),C*.8),ell((.0,0,.06),(.10,.10,.08),W),cap((-.01,.09,.03),(.0,.155,-.13),.036,.026,C*.85),cap((-.01,-.09,.03),(.0,-.155,-.13),.036,.026,C*.85)]+eyes(.115,.070,.035),(-.2,-.3,-.25),(.35,.3,.2),80,.010)
    leg=build('sheep_leg2',[cap((0,0,0),(0,0,-.37),.05,.036,D),ell((.01,0,-.40),(.045,.038,.03),P['black'])],(-.1,-.1,-.5),(.1,.1,.1),40,.01)
    return dict(body=body,head=[hd('sheep_head_b',D),hd('sheep_head_w',CREAM*.86),hd('sheep_head_r',RUST)],leg=leg,hp=(.50,0,.80),lp=[(.24,.13,.44),(.24,-.13,.44),(-.24,.13,.44),(-.24,-.13,.44)])
def m_goat():
    """بز سیاه موبلند زاگرس: شاخ‌های خمیده به عقب، گوش آویزان، ریش"""
    W=P['black']*1.5; H=hexc('#6E5A48')
    body=build('goat_body2',[shag((0,0,.64),(.42,.20,.25),W),shag((-.24,0,.66),(.22,.19,.24),W),shag((.24,0,.66),(.20,.18,.25),W),cap((.3,0,.76),(.52,0,1.0),.13,.085,W),cap((-.42,0,.82),(-.50,0,.95),.035,.022,W)],(-.65,-.4,.2),(.75,.4,1.2),110,.022)
    hn=lambda q:[cap((-.01,q*.045,.07),(-.09,q*.075,.22),.034,.027,H),cap((-.09,q*.075,.22),(-.23,q*.12,.29),.027,.019,H),cap((-.23,q*.12,.29),(-.36,q*.17,.24),.019,.010,H)]
    hd=lambda n,C,B:build(n,[ell((.10,0,-.02),(.165,.070,.075),C,.6),ell((.18,0,-.09),(.055,.05,.045),B)]+hn(1)+hn(-1)+[cap((-.02,.07,.02),(.0,.125,-.15),.030,.022,C),cap((-.02,-.07,.02),(.0,-.125,-.15),.030,.022,C),cap((.15,0,-.13),(.12,0,-.27),.032,.010,W)]+[ell((.10,q*.066,.03),(.015,.012,.017),GOLD*.8) for q in(1,-1)],(-.45,-.3,-.35),(.35,.3,.4),90,.010)
    leg=build('goat_leg2',[cap((0,0,0),(0,0,-.47),.055,.030,W),ell((.01,0,-.50),(.04,.034,.028),P['black']*.6)],(-.1,-.1,-.6),(.1,.1,.1),50,.01)
    return dict(body=body,head=[hd('goat_head_k',W,W),hd('goat_head_w',CREAM*.8,CREAM*.7)],leg=leg,hp=(.54,0,1.04),lp=[(.26,.10,.54),(.26,-.10,.54),(-.28,.10,.54),(-.28,-.10,.54)])
def m_cow():
    """گاو بومی کوچک: جدوگاه کمی برآمده، غبغب، شاخ کوتاه، منگولهٔ دم"""
    out=[]; H=CREAM*.72
    for n,W,D in (('r',RUST,RUST*.42),('k',P['black']*1.5,P['black']*.9),('p',RUST*.8,RUST*.35)):
        def pt(V,C,n=n,W=W):
            if n!='p': return np.where((V[:,2]<.72)[:,None]&(V[:,0]>-.6)[:,None],C*.82,C)
            s=np.sin(V[:,0]*6.1+1.3)+np.sin(V[:,2]*7+V[:,1]*3+V[:,0]*3)+.6*np.sin(V[:,1]*8+2); return np.where((s>.55)[:,None]&(V[:,0]>-.70)[:,None],CREAM*.92,C)
        body=build('cow_body_'+n,[ell((0,0,.93),(.62,.30,.33),W),ell((.40,0,.94),(.30,.26,.34),W),ell((-.46,0,1.0),(.29,.27,.28),W),ell((.30,0,1.20),(.19,.10,.10),W),ell((-.62,.14,1.12),(.10,.07,.08),W),ell((-.62,-.14,1.12),(.10,.07,.08),W),ell((.62,0,.84),(.15,.045,.21),W),ell((-.36,0,.60),(.14,.11,.09),hexc('#C98F78')),
            cap((-.72,0,1.12),(-.82,0,.88),.035,.024,W),cap((-.82,0,.88),(-.83,0,.52),.022,.020,W),ell((-.83,0,.43),(.045,.045,.12),D)],(-1.0,-.5,.25),(.95,.5,1.45),110,.05,pt)
        hn=lambda q:[cap((.27,q*.075,.29),(.27,q*.20,.35),.036,.028,H),cap((.27,q*.20,.35),(.33,q*.235,.46),.028,.010,H)]
        neck=build('cow_neck_'+n,[cap((-.05,0,-.02),(.30,0,.14),.215,.145,W),ell((.16,0,-.13),(.17,.04,.15),W),cap((.34,0,.20),(.57,0,-.02),.125,.088,W),ell((.61,0,-.055),(.085,.09,.075),hexc('#B9957F') if n!='k' else P['black']*2.6),
            ell((.25,.20,.20),(.045,.12,.050),W*.8),ell((.25,-.20,.20),(.045,.12,.050),W*.8)]+hn(1)+hn(-1)+eyes(.43,.108,.17,.024)+[ell((.68,q*.045,-.04),(.018,.016,.016),P['black']) for q in(1,-1)]+([ell((.42,0,.25),(.10,.055,.05),CREAM)] if n=='p' else []),(-.35,-.42,-.40),(.85,.42,.62),110,.018)
        up=build('cow_up_'+n,[cap((0,0,0),(0,0,-.36),.110,.050,W),ell((0,0,-.36),(.054,.050,.056),W*.9)],(-.2,-.2,-.5),(.2,.2,.18),60,.010)
        lo=build('cow_lo_'+n,[cap((0,0,0),(0,0,-.30),.047,.038,W*.7),ell((.02,0,-.345),(.078,.062,.045),P['black'])],(-.15,-.15,-.42),(.2,.15,.1),50,.02)
        out.append((body,neck,up,lo))
    return dict(body=[o[0] for o in out],neck=[o[1] for o in out],up=[o[2] for o in out],lo=[o[3] for o in out],kn=.36,hp=(.56,0,1.04),lp=[(.38,.14,.74),(.38,-.14,.74),(-.48,.15,.74),(-.48,-.15,.74)])
def stripes(u,cols,w):   # نوارهای گلیم/خورجین
    k=np.floor(u/w).astype(int)%len(cols); return np.stack(cols)[k]
KC=[P['madder'],P['indigo'],P['madder'],CREAM,P['teal'],CREAM,P['madder'],P['saffron']]
def m_mule():
    """قاطر باربر کوچ: گوش بلند، یال کوتاه، افسار منگوله‌دار، گلیم و خورجین و قالی لوله‌شده"""
    out=[]
    for n,W in (('b',MULE),('g',hexc('#8A8178'))):
        D=P['black']*1.4; LG=CREAM*.75
        body=build('mule_body_'+n,[ell((0,0,1.10),(.64,.26,.30),W),ell((.40,0,1.13),(.29,.24,.32),W),ell((-.46,0,1.17),(.29,.255,.29),W),ell((.36,0,1.33),(.22,.09,.10),W),ell((0,0,.93),(.45,.20,.17),W*1.5),cap((-.72,0,1.28),(-.82,0,1.10),.045,.035,W),cap((-.82,0,1.10),(-.86,0,.62),.045,.050,D),ell((-.86,0,.55),(.05,.05,.12),D)],(-1.05,-.45,.35),(.85,.45,1.55),110,.05)
        def pt(V,C):
            t=(V[:,0]-.36)*.8+(.50-V[:,2])*.6; o=V[:,2]<.62; hd=(V[:,0]>.33); r=hd&(np.abs(t-.29)<.021)|hd&(np.abs(t-.03)<.021); return np.where(r[:,None],P['madder'],C)
        neck=build('mule_neck_'+n,[cap((-.06,0,-.04),(.33,0,.43),.21,.115,W),cap((.35,0,.49),(.62,0,.29),.115,.078,W),ell((.44,0,.39),(.13,.072,.11),W),ell((.675,0,.245),(.080,.068,.068),LG),
            ell((.265,.075,.745),(.032,.048,.17),W),ell((.265,-.075,.745),(.032,.048,.17),W),ell((.285,.078,.75),(.020,.026,.12),D),ell((.285,-.078,.75),(.020,.026,.12),D),cap((-.10,0,.17),(.22,0,.60),.055,.045,D),ell((.35,0,.62),(.08,.05,.045),D)]
            +eyes(.475,.088,.475,.024)+[ell((.735,q*.035,.265),(.016,.014,.016),P['black']) for q in(1,-1)]
            +[ell((.43,0,.60),(.035,.035,.035),P['madder']),ell((.46,q*.10,.36),(.032,.032,.032),P['saffron']) if False else ell((.40,.115,.40),(.035,.030,.035),P['saffron']),ell((.40,-.115,.40),(.035,.030,.035),P['saffron']),ell((.40,.12,.33),(.022,.020,.05),P['madder']),ell((.40,-.12,.33),(.022,.020,.05),P['madder'])],(-.35,-.32,-.32),(.85,.32,1.0),130,.014,pt)
        up=build('mule_up_'+n,[cap((0,0,0),(0,0,-.48),.115,.046,W),ell((0,0,-.48),(.051,.047,.056),W*.85)],(-.2,-.2,-.62),(.2,.2,.18),70,.010)
        lo=build('mule_lo_'+n,[cap((0,0,0),(0,0,-.40),.044,.035,W*.6),ell((.01,0,-.38),(.052,.048,.04),W*.5),ell((.03,0,-.455),(.075,.060,.045),P['black'])],(-.15,-.15,-.55),(.2,.15,.1),60,.02)
        out.append((body,neck,up,lo))
    def kp(V,C):   # گلیم زیر بار: نوارهای راه‌راه عمودی با زیگزاگ
        u=V[:,0]+.02*np.abs(((V[:,2]*14)%2)-1); o=stripes(u+5,KC,.062); return np.where((V[:,2]<.835)[:,None],np.where((((V[:,0]*46)%1)<.5)[:,None],CREAM,P['madder']),o)
    sad=build('mule_kilim',[ell((-.03,0,1.10),(.60,.335,.40),P['madder']),ell((-.03,0,1.34),(.42,.17,.15),P['madder'])],(-.8,-.45,.76),(.75,.45,1.6),120,.05,kp)
    return dict(body=[o[0] for o in out],neck=[o[1] for o in out],up=[o[2] for o in out],lo=[o[3] for o in out],sad=sad,kn=.48,hp=(.56,0,1.24),lp=[(.40,.13,.98),(.40,-.13,.98),(-.48,.14,.98),(-.48,-.14,.98)])
def m_load(kind):
    """بارها روی پشت قاطر: قالی لوله‌شدهٔ دو طرف، خورجین، بقچهٔ رخت‌خواب"""
    if kind=='rolls':
        def pt(V,C): return np.where((np.abs(V[:,0])>.40)[:,None],CREAM,np.where((np.abs(((V[:,0]*4.2+9)%1)-.5)<.07)[:,None],P['black']*1.3,stripes(V[:,0]+5+.03*np.abs(((np.arctan2(V[:,2]-1.28,V[:,1])*4)%2)-1),KC,.075)))
        return build('load_rolls',[cap((-.40,.33,1.26),(.34,.33,1.26),.155,.155,P['madder']),cap((-.40,-.33,1.26),(.34,-.33,1.26),.155,.155,P['madder']),cap((-.36,0,1.50),(.30,0,1.50),.15,.15,P['indigo'])],(-.65,-.55,1.0),(.6,.55,1.75),110,.02,pt)
    if kind=='khorjin':
        def pt(V,C):
            a=np.abs(((V[:,0]*5+9)%1)-.5)+np.abs(((V[:,2]*5+9)%1)-.5); o=np.where((a<.22)[:,None],P['saffron'],np.where((a<.36)[:,None],P['indigo'],P['madder'])); e=(np.abs(np.abs(V[:,0]+.02)-.30)<.03)|(np.abs(V[:,2]-.90)<.025); o=np.where(e[:,None],CREAM,o); return np.where((V[:,2]>1.42)[:,None],C,o)
        return build('load_khorjin',[ell((-.02,.35,1.10),(.34,.15,.27),P['madder']),ell((-.02,-.35,1.10),(.34,.15,.27),P['madder']),ell((-.02,0,1.36),(.30,.36,.09),P['madder']),ell((0,0,1.56),(.34,.25,.17),TURQ),ell((.03,.05,1.73),(.23,.18,.10),P['rose'])],(-.55,-.6,.75),(.5,.6,1.95),110,.03,pt)
SK=hexc('#B4785A')
def face(z,brow=P['black'],lip=None,x=.0):
    o=[ell((x+.150,0,z-.005),(.026,.020,.034),SK*.96),ell((x+.130,.046,z+.008),(.010,.0125,.013),P['black']*.6),ell((x+.130,-.046,z+.008),(.010,.0125,.013),P['black']*.6)]+[ell((x+.134-.35*(u-.034),q*u,z+.060-2.2*(u-.044)**2),(.010,.013,.0055),brow) for q in(1,-1) for u in(.030,.046,.062)]
    return o+([ell((x+.126,0,z-.060),(.013,.022,.009),lip)] if lip is not None else [])
def m_woman(name,c1,c2,mey,cap_,sit=False):
    """زن بختیاری: دامن پرچین، جومه تا زانو، لچک سکه‌دوزی، مینای بلند پشت سر"""
    dz=-.50 if sit else 0; K=P['black']; kz=.46
    if sit: skirt=[(0,.50),(.10,.52),(.22,.44),(.34,.26),(.46,.15)]
    else: skirt=[(0,.44),(.10,.43),(kz-.02,.345),(kz,.365),(.62,.30),(.86,.165),(.96,.14)]
    def pt(V,C):
        x,y,z=V.T; a=np.arctan2(y,x); zz=z-dz; isC=lambda c:(np.abs(C-c).sum(1)<.10); r=np.hypot(x,y); o=C.copy()
        sk=(z<(.50 if sit else .97))&isC(c1)
        if not sit:
            tun=sk&(z>kz-.005); o[tun]=c2; o[tun&(z<kz+.045)]=GOLD; o[tun&(z>kz+.065)&(z<kz+.082)]=GOLD
        else: tun=sk&False
        b=sk&~tun; o[b&(z<.035)]=GOLD; o[b&(z>.070)&(z<.105)]=mey; o[b&(z>.140)&(z<.158)]=GOLD
        fl=b&(z>.19)&(((np.round(a*7)-a*7)**2*r*r*.02*9+((z/.105)-np.round(z/.105))**2*.011)<.00042); o[fl]=GOLD
        m=isC(mey); e=m&(np.abs(zz-1.145)<.022)&(x>-.05); d=((np.round(y/.085+.5*(np.round(z/.085)%2))-y/.085-.5*(np.round(z/.085)%2))**2+(np.round(z/.085)-z/.085)**2)<.030; o[m&d]=GOLD; o[e]=GOLD
        o[m&(zz<.60)&(x<-.02)]=GOLD if not sit else o[m&(zz<.60)&(x<-.02)]
        l=isC(cap_); o[l&((np.abs(zz-1.632)<.010)|((np.abs(zz-1.662)<.012)&(((a*9)%1)<.5)))]=GOLD; return o
    q=lambda *p:tuple(v(*p)+v(0,0,dz)); fr=[]
    hands=[(.27,.15,1.0),(.27,-.15,1.0)] if not sit else [(.30,.10,.93),(.30,-.10,.93)]
    for i,sg in enumerate((1,-1)): h=hands[i]; fr+=[cap(q(0,sg*.17,1.27),q(.08,sg*.26,1.03),.066,.062,c2),cap(q(.08,sg*.26,1.03),q(*h),.060,.052,c2),ell(q(h[0]+.03,h[1]*.9,h[2]),(.05,.042,.042),SK)]
    veil=[(.50,1.0)] if not sit else [(.56,1.0)]
    body=build(name,[lathe(skirt,c1,1,.94,.075,17),lathe([(.84+dz,.155),(1.05+dz,.175),(1.28+dz,.175),(1.38+dz,.08)],c2,.80,1)]+fr+
        [ell(q(.035,0,1.53),(.120,.108,.140),SK)]+face(1.53+dz,P['black'],hexc('#A8443C'),.012)+
        [ell(q(.022,0,1.645),(.128,.120,.075),cap_),ell(q(.070,.094,1.52),(.028,.018,.075),K),ell(q(.070,-.094,1.52),(.028,.018,.075),K),
         ell(q(-.055,0,1.575),(.145,.155,.165),mey),lathe([(1.12+dz,.215),(1.28+dz,.215),(1.42+dz,.125),(1.46+dz,.10)],mey,.80,1,.04,11),
         ell(q(-.165,0,1.08 if not sit else 1.12),(.085,.235,.60 if not sit else .50),mey),ell(q(.06,0,1.40),(.085,.10,.035),mey)],(-.62,-.60,-.02),(.62,.60,1.80+dz),190 if not sit else 150,.009,pt)
    return body
def m_man(sit=False):
    """مرد بختیاری: چوقای شیری با خط‌های سیاه پله‌ای، کلاه نمدی، تنبان دبیت گشاد، گیوه"""
    dz=-.60 if sit else 0; W=CREAM; K=P['black']; KT=K*1.15; NB=hexc('#141B33')
    def pt(V,C):
        x,y,z=V.T; zz=z-dz; o=C.copy(); coat=np.abs(C-W).sum(1)<.10; torso=np.hypot(x/.78,y)<.345; a=np.abs(np.arctan2(y,x)); f=np.minimum(a,math.pi-a)   # ۰ جلو/پشت، π/2 پهلو
        c=coat&torso&(zz<1.34)&(zz>.40); u=np.abs(y)
        ln=np.zeros(len(x),bool)
        for q in (.092,.122,.152): ln|=np.abs(u-q*(1+.22*np.clip((1.1-zz),0,1)))<.0075
        o[c&ln&(zz<1.02)]=NB
        st=1.02+.055*np.floor((.205-u)/.026); o[c&(u>.075)&(zz>st)]=NB               # میدان تیرهٔ پله‌ای سرشانه
        o[c&(u>.088)&(u<.100)&(zz>1.0)&(zz<1.30)]=W
        gap=.034+.050*np.clip((1.05-zz)/.6,0,1); o[coat&torso&(zz>.40)&(x>0)&(u<gap)]=KT; o[coat&torso&(zz>=1.325)]=KT
        ed=c&(x>0)&(u>=gap)&(u<gap+.012); o[ed]=NB
        s=coat&~torso; o[s&(np.abs(((zz*13)%1)-.5)<.16)]=NB; return o
    q=lambda *p:tuple(v(*p)+v(0,0,dz))
    pr=[lathe([(.44,.298),(.52,.290),(.8,.238),(1.0,.195),(1.2,.212),(1.32,.185),(1.385,.07)] if not sit else [(.10,.29),(.20,.29),(.32,.24),(.42,.200),(.60,.212),(.72,.185),(.785,.07)],W,.78,1,.02,9)]
    if not sit: pr+=[cap(q(-.01,.21,1.27),q(-.05,.29,1.07),.088,.092,W),cap(q(-.05,.29,1.07),q(.17,.325,.88),.058,.046,KT),ell(q(.205,.33,.855),(.045,.04,.045),SK),cap(q(.02,-.21,1.27),q(.08,-.30,1.09),.088,.092,W),cap(q(.08,-.30,1.09),q(.28,-.26,1.14),.058,.046,KT),ell(q(.315,-.262,1.15),(.047,.045,.052),SK),cap((.335,-.275,1.78),(.335,-.275,.04),.018,.018,P['brown']),ell((.335,-.275,1.79),(.03,.03,.03),P['brown'])]
    else: pr+=[cap(q(0,s*.21,1.27),q(.06,s*.29,1.05),.088,.090,W) for s in(1,-1)]+[cap(q(.06,s*.29,1.05),q(.28,s*.17,.88),.056,.046,KT) for s in(1,-1)]+[ell(q(.31,s*.155,.86),(.048,.042,.042),SK) for s in(1,-1)]+[cap((0,s*.18,.13),(.30,s*.36,.15),.125,.115,KT) for s in(1,-1)]+[cap((.30,s*.36,.15),(.36,-s*.04,.09),.105,.075,KT) for s in(1,-1)]
    G=hexc('#77706A')
    pr+=[cap(q(0,0,1.34),q(.02,0,1.45),.062,.06,SK),ell(q(.02,0,1.52),(.122,.112,.138),SK)]+face(1.525+dz,K*1.6)+[ell(q(.143,0,1.482),(.020,.060,.016),K*1.8),ell(q(.128,.058,1.470),(.018,.022,.014),K*1.8),ell(q(.128,-.058,1.470),(.018,.022,.014),K*1.8),
        ell(q(-.035,0,1.55),(.105,.121,.085),G*.55),lathe([(1.600+dz,.128),(1.65+dz,.131),(1.735+dz,.139),(1.768+dz,.126),(1.785+dz,.09)],K*1.1,1,.97)]
    body=build('man_body3' if not sit else 'man_sit',pr,(-.5,-.52,-.0),(.6,.52,1.88+dz),200 if not sit else 160,.008,pt)
    if sit: return body
    leg=build('man_leg2',[cap((0,0,.0),(0,0,-.50),.125,.150,KT),ell((0,0,-.55),(.13,.115,.05),KT),ell((.07,0,-.632),(.115,.055,.036),CREAM*.9)],(-.22,-.22,-.72),(.25,.22,.15),60,.018)
    return dict(body=body,leg=leg,lp=[(0,.085,.66),(0,-.085,.66)])
class Lib: pass
def lib():
    L=Lib(); L.sheep=m_sheep();L.goat=m_goat();L.cow=m_cow();L.mule=m_mule();L.man=m_man(); L.load={k:m_load(k) for k in('rolls','khorjin')}
    WC=[(P['madder']*.8,PURP,TURQ,P['madder']),(hexc('#1F5E3A'),P['madder'],P['saffron'],P['indigo']),(PURP,P['teal'],hexc('#C22B3C'),P['teal'])]
    L.women=[m_woman(f'zan_{i}',*c) for i,c in enumerate(WC)]; L.sit=dict(woman=[m_woman(f'zan_sit_{i}',*c,sit=True) for i,c in enumerate(WC)],man=m_man(True)); return L
def ob(me,parent=None,loc=(0,0,0),name=None):
    o=bpy.data.objects.new(name or me.name,me); bpy.context.scene.collection.objects.link(o); o.parent=parent; o.location=loc; return o
def empty(name,parent=None,loc=(0,0,0)):
    o=bpy.data.objects.new(name,None); bpy.context.scene.collection.objects.link(o); o.parent=parent; o.location=loc; return o
GAIT=dict(sheep=(.46,.44),goat=(.44,.54),man=(.48,.66),cow=(.38,.74),mule=(.34,.98))   # دامنهٔ زاویه، طول پا
DUTY=.6
def gait(ph):
    """۶۰٪ چرخه پا روی زمین با سرعت ثابتِ بدن عقب می‌رود (بدون سُر)، ۴۰٪ در هوا نرم جلو می‌آید"""
    c=(ph/(2*math.pi))%1
    if c<DUTY: return -1+2*c/DUTY,0.
    s=(c-DUTY)/(1-DUTY); return 1-2*(s*s*(3-2*s)),math.sin(math.pi*s)
def stride_of(k): A,Lg=GAIT[k]; return 2*Lg*math.sin(A)/DUTY
class Actor:
    """راه رفتن: phase بر حسب چرخهٔ گام"""
    def __init__(s,L,kind,scale=1,seed=0,tint=(1,1,1),variant=0,sit=False,load=None):
        s.kind=kind;s.scale=scale;s.seed=seed;s.sit=sit; s.root=empty(kind); s.legs=[];s.low=[];s.head=None;s.sad=None
        q=getattr(L,kind,None); pick=lambda m:m[variant%len(m)] if isinstance(m,list) else m
        if sit: s.body=ob(pick(L.sit[kind]),s.root); s.stride=1
        elif kind=='woman': s.body=ob(L.women[variant%3],s.root); s.stride=.9
        else:
            s.body=ob(pick(q['body']),s.root); s.stride=stride_of(kind)
            if 'neck' in q:
                s.head=ob(pick(q['neck']),s.body,q['hp'])
                if 'sad' in q: s.sad=ob(q['sad'],s.body)
                for p in q['lp']: u=ob(pick(q['up']),s.root,p); s.legs.append(u); s.low.append(ob(pick(q['lo']),u,(0,0,-q['kn'])))
                if load: ob(L.load[load],s.body)
            else:
                if 'head' in q: s.head=ob(pick(q['head']),s.body,q['hp'])
                for p in q['lp']: s.legs.append(ob(q['leg'],s.root,p))
        for o in [s.body,s.head]+s.legs+s.low:
            if o: o.color=(*tint,1)
        s.lp=[tuple(l.location) for l in s.legs]
    def objs(s): return [s.root,s.body]+([s.head] if s.head else [])+s.legs+s.low
    def pose(s,loc,yaw,dist,amp=1,graze=0,t=0,pitch=0):
        s.root.location=loc; s.root.rotation_euler=(0,pitch,yaw); s.root.scale=(s.scale,)*3
        ph=(dist/(s.stride*s.scale)+s.seed*.37)*2*math.pi; sn=math.sin;cs=math.cos
        if s.sit: s.body.rotation_euler=(.02*sn(t*1.1+s.seed),.03*sn(t*.8+s.seed*2),.10*sn(t*.6+s.seed)); return
        if s.kind=='woman':
            s.body.location=(0,0,.035*abs(sn(ph))*amp); s.body.rotation_euler=(.05*sn(ph)*amp,.03*amp+.02*sn(2*ph)*amp,.07*sn(ph)*amp); return
        if s.kind=='man':
            for i,l in enumerate(s.legs): l.rotation_euler=(0,math.asin(math.sin(GAIT['man'][0])*gait(ph+math.pi*i)[0])*amp,0)
            s.body.location=(0,0,.03*abs(cs(ph))*amp); s.body.rotation_euler=(.03*sn(ph)*amp,.05*amp,.07*sn(ph)*amp); return
        off=[0,math.pi,.5*math.pi,1.5*math.pi]; big=bool(s.low)
        for i,l in enumerate(s.legs):
            a,sw=gait(ph+off[i]); l.rotation_euler=(0,(math.asin(math.sin(GAIT[s.kind][0])*a)-(.30*sw if big else 0))*amp,0)
            if big: s.low[i].rotation_euler=(0,.85*sw*amp,0)
        s.body.location=(0,0,(.03 if big else .022)*sn(2*ph)*amp); s.body.rotation_euler=((.026 if big else .02)*sn(ph)*amp,.018*sn(2*ph+1)*amp,0)
        if s.head: s.head.rotation_euler=(0,(.07 if big else .10)*sn(2*ph+.8)*amp+graze*(1.1 if not big else .95)+.03*sn(t*1.7+s.seed*2),.12*sn(t*.9+s.seed*3)*(1-graze))
