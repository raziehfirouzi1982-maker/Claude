"""موشن عشایر — همهٔ فیلم یک تابع از زمان (ثانیهٔ ویدیو). زمان نریشن = t - N0"""
import sys,os,math,json,time,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
from scipy.interpolate import PchipInterpolator, CubicSpline
N0=1.4; END=53.6; FPS=30
bpy.ops.wm.read_factory_settings(use_empty=True)
from world import *
import land
from land import height,NX,TER
from actors import *
from props import *
from product import Prod
S=bpy.context.scene
# ---------- easing ----------
cl=lambda x:max(0.,min(1.,x))
def seg(t,a,b,e='io'):
    x=cl((t-a)/(b-a))
    if e=='io': return x*x*x*(x*(6*x-15)+10)
    if e=='out': return 1-(1-x)**4
    if e=='expo': return 1-2**(-10*x) if x<1 else 1.
    if e=='in': return x**3
    if e=='in2': return x*x*(1.6-.6*x)
    if e=='back': c=1.70158; return 1+(c+1)*(x-1)**3+c*(x-1)**2
    if e=='elastic': return 0 if x<=0 else 1 if x>=1 else 2**(-9*x)*math.sin((x*8-.75)*2*math.pi/3)+1
lerp=lambda a,b,p:a+(b-a)*p
def ground(x,y): return float(height(np.array([x]),np.array([y]))[0])
# ---------- ساخت ----------
make_sky(); hz=haze_group()
pile=land.build_land([(-8,8,-13,9,.085),(-34,-8,-5.5,5,.085),(16.5,33.5,-12,8,.10),(-36,20,-13,24,.15),(-46,46,-13,62,.3)])
L=lib()
# موج ضربه در پرز
ng=bpy.data.node_groups['Pile']
def ripple_nodes():
    N=ng.nodes;K=ng.links; ip=next(n for n in N if n.bl_idname=='GeometryNodeInstanceOnPoints'); gi=next(n for n in N if n.bl_idname=='NodeGroupInput')
    sp=N.new('GeometryNodeSetPosition'); pos=N.new('GeometryNodeInputPosition'); ln=N.new('ShaderNodeVectorMath'); ln.operation='LENGTH'
    fl=N.new('ShaderNodeVectorMath'); fl.operation='MULTIPLY'; fl.inputs[1].default_value=(1,1,0); K.new(pos.outputs[0],fl.inputs[0]); K.new(fl.outputs[0],ln.inputs[0])
    rr=N.new('ShaderNodeValue'); rr.name='rr'; ra=N.new('ShaderNodeValue'); ra.name='ra'; rr.outputs[0].default_value=0; ra.outputs[0].default_value=0
    def M(op,a,b=None):
        m=N.new('ShaderNodeMath'); m.operation=op
        for i,s in enumerate((a,b)):
            if s is None: continue
            if isinstance(s,(int,float)): m.inputs[i].default_value=s
            else: K.new(s,m.inputs[i])
        return m.outputs[0]
    d=M('DIVIDE',M('SUBTRACT',ln.outputs['Value'],rr.outputs[0]),.75); g=M('EXPONENT',M('MULTIPLY',M('MULTIPLY',d,d),-1.)); z=M('MULTIPLY',g,ra.outputs[0])
    cx=N.new('ShaderNodeCombineXYZ'); K.new(z,cx.inputs[2]); K.new(cx.outputs[0],sp.inputs['Offset']); K.new(gi.outputs[0],sp.inputs['Geometry']); K.new(sp.outputs[0],ip.inputs['Points'])
ripple_nodes()
ST=Prod('station'); PN=Prod('panel'); BB=Prod('bigbag'); SB=Prod('smallbag')
sun=bpy.data.lights.new('sun','SUN'); suno=link(bpy.data.objects.new('sun',sun)); suno.rotation_mode='QUATERNION'
cam=bpy.data.cameras.new('cam'); camo=link(bpy.data.objects.new('cam',cam)); S.camera=camo; camo.rotation_mode='QUATERNION'; cam.sensor_fit='VERTICAL'; cam.sensor_height=36; cam.lens=40; cam.dof.use_dof=True; cam.clip_end=900; cam.clip_start=.02
# خورشید بافته (حلقهٔ لوگو)
sunm=emis('sunring',hexc('#F6A62F'),2.2); sunc=emis('suncore',hexc('#FFE7B0'),3.2)
sd=empty('sundisc'); a=poly('sr',sun_ring(1.),.02,sunm); a.parent=sd; b=poly('sc',[sun_ring(1.)[1][::-1]*.93],.01,sunc); b.parent=sd
for o in (a,b): o.rotation_euler=(math.pi/2,0,0); o.visible_shadow=False; o.visible_diffuse=False; o.visible_glossy=False
CL=[]
for k in range(9):
    o=ob(cloud_mesh(k%3)); o.visible_shadow=False; CL.append(o)
# نخ‌های نور خورشید → پنل و پنل → دستگاه
gold=emis('gold',hexc('#FFA814'),2.2); gold2=emis('gold2',hexc('#FF9A08'),3.2)
# حروف نمدی
fw=simple('felt_madder',hexc('#BE3420'),bump=.03,scale=30,strength=.6,sheen=.4,glow=.22); fs=simple('felt_saffron',hexc('#F0A32C'),bump=.03,scale=30,strength=.6,sheen=.5,glow=.25)
W3=[word3d('سبک',2.35,fw,.17),word3d('محکم',2.35,fs,.22),word3d('قابل حمل',1.42,fw,.15)]
W40=None
# گله و کاروان
rng=np.random.default_rng(12); CAR=[];FL=[]
x=2.
GAP=dict(mule=2.45,cow=2.25,man=1.35,woman=1.35,sheep=1.25,goat=1.25)
for i,(k,sc,var,ld) in enumerate([('man',1,0,0),('mule',1,0,'rolls'),('woman',1,0,0),('cow',1,0,0),('mule',.90,1,'khorjin'),('woman',.97,1,0),('sheep',.85,0,0),('cow',1.05,2,0),('man',.97,1,0),('goat',.95,0,0),('mule',1.02,0,'khorjin'),('cow',.95,1,0),('woman',1,2,0),('cow',.62,0,0),('sheep',.8,1,0),('goat',.9,1,0),('mule',.88,1,'rolls'),('woman',.62,1,0),('cow',1,2,0)]):
    a=Actor(L,k,sc,i,(1,1,1),var,load=ld or None); g=GAP[k]*(sc if k in('mule','cow') else 1)*.5; x+=g; CAR.append((a,x,9.4+rng.normal(0,.35))); x+=g
FP=np.array([(-7.5+i*.70+rng.uniform(-.4,.4),rng.uniform(-3.6,0) if i<11 else rng.uniform(4.3,6.6)) for i in range(30)]); FK=['cow' if i in(16,21,26) else 'goat' if i%5==4 else 'sheep' for i in range(30)]
FR=np.array([1.35 if k=='cow' else .78 for k in FK])
for _ in range(300):   # هیچ دو حیوانی در هم فرو نروند: بیضی‌های دورکننده
    for a in range(30):
        for b in range(a):
            d=(FP[a]-FP[b])*[1,2.0]; r=np.hypot(*d)+1e-6; m=(FR[a]+FR[b])*.86
            if r<m: u=d/r*(m-r)*.5*[1,.5]; FP[a]+=u; FP[b]-=u
    FP[:11,1]=np.clip(FP[:11,1],-4.2,.3); FP[11:,1]=np.clip(FP[11:,1],4.2,7.4)
for i,k in enumerate(FK):
    tint=tuple(np.array([.46,.33,.25])*rng.uniform(.8,1.3)) if k=='sheep' and rng.random()>.72 else (1,1,1); FL.append((Actor(L,k,rng.uniform(.88,1.06) if k!='cow' else 1.02,40+i,tint,i//5 if k=='cow' else i),*FP[i],1.12))
# چیدمان نهایی گله در سه ردیف: جلوی گلیم، روی پله، پشت کاروان. هیچ تنی در تن دیگر نمی‌رود و پای پنل قبل از فرود خالی است
HL=dict(sheep=.80,goat=.80,cow=1.20,mule=1.28,man=.52,woman=.52); HW=dict(sheep=.50,goat=.38,cow=.44,mule=.62,man=.50,woman=.52)
def herd():
    r=np.random.default_rng(5); far_=list(range(17,30)); near=list(range(11,17)); front=list(range(11)); P={}
    for n,i in enumerate(front): P[i]=[FP[i][0],FP[i][1]]
    for n,i in enumerate(near): P[i]=[-.6+n*.95,(4.9,6.6)[n%2]]
    for n,i in enumerate(far_): P[i]=[7.5+n*1.06,(11.6,12.9)[n%2]+.5*sstep(11,13,7.5+n*1.06)]
    def relax(G,yl,xl,fix=()):
        for _ in range(1500):
            w=0
            for i in G:
                for q,(px,py),mv in [(FK[j],P[j],1) for j in G if j<i]+[(k,c,0) for k,c in fix]:
                    a=HL[FK[i]]+HL[q]; b=HW[FK[i]]+HW[q]; d=np.array([(P[i][0]-px)/a,(P[i][1]-py)/b]); s=np.hypot(*d)+1e-6
                    if s<1.22:
                        w=1; u=d/s*(1.22-s)*(.25 if mv else .5); P[i][0]+=u[0]*a; P[i][1]+=u[1]*b
                        if mv: j=next(j for j in G if P[j][0]==px and P[j][1]==py); P[j][0]-=u[0]*a; P[j][1]-=u[1]*b
                P[i][1]=min(max(P[i][1],yl[0]),yl[1]); P[i][0]=min(max(P[i][0],xl[0]),xl[1])
            if not w: break
        print('گله',G[0],'آزاد' if not w else 'هنوز فشرده')
    relax(front,(-4.4,.5),(-9,.2)); relax(near,(4.6,6.9),(-1.2,4.2)); relax(far_,(11.4,14.2),(6.5,20.5),[(a.kind,(X,Y)) for a,X,Y in CAR])
    return P
for a,*_ in CAR[11:]:
    for o in [a.root,*a.root.children_recursive]: o.hide_render=True
CAR=[(a,X,Y+(1.15 if i>=7 else 0)) for i,(a,X,Y) in enumerate(CAR[:11])]
HP=herd(); FARH=[(FL[i][0],*HP[i]) for i in range(17,30)]; FL=[(FL[i][0],*HP[i],1.12) for i in range(17)]
# چند گوسفند که دور دستگاه می‌مانند
STAY=[(Actor(L,'sheep',1.0,90),-5.25,1.2,.35),(Actor(L,'sheep',.9,91,(.42,.3,.24)),4.7,1.9,2.6),(Actor(L,'goat',.95,92,(1,1,1),1),6.15,.6,2.9),(Actor(L,'sheep',.8,93),-6.5,2.7,-.4)]
WIPE=Actor(L,'sheep',3.2,120)
# قاطر باربر (نمای نزدیک)
HC=[Actor(L,'mule',1,201),Actor(L,'mule',.92,203,(1,1,1),1,load='khorjin'),Actor(L,'woman',1,204,variant=1),Actor(L,'man',1,205),Actor(L,'cow',1,206,variant=2),Actor(L,'woman',1,207,variant=0),Actor(L,'cow',1,208,variant=0)]
HD=((0,0,1),(3.75,.35,.92),(1.28,1.25,1),(-1.66,.85,1),(5.9,.9,1),(5.2,-.2,.95),(-3.9,1.6,1.02))     # جلو/عقب، عمق، مقیاس
ob(build('hero_roll',[cap((-.42,0,1.53),(.36,0,1.53),.145,.145,PAL['madder'])],(-.65,-.2,1.3),(.6,.2,1.75),110,.02,lambda V,C:np.where((np.abs(V[:,0]+.03)>.40)[:,None],CREAM,stripes(V[:,0]+5+.03*np.abs(((np.arctan2(V[:,2]-1.53,V[:,1])*4)%2)-1),KC,.075))),HC[0].body)
strap=simple('strap',hexc('#8A3A22'),sheen=.3)
BAGS=((.185,.42,.775,.128),(-.525,.42,.80,.128))   # x، پهلو، کف کیف، مقیاس — کیف پنل و کیف دستگاه روی پهلوی قاطر
for sx,K_ in [(x,[(.405,1.22),(.36,1.42),(.17,1.60),(0,1.675)]) for x in(.02,.36)]+[(x,[(.40,1.20),(.27,1.345),(.12,1.425),(0,1.44)]) for x in(-.60,-.42)]:   # تسمه‌ها از روی قالی و کپل رد می‌شوند
    K_=np.array(K_+[(-a,b) for a,b in K_[-2::-1]]); f_=CubicSpline(np.linspace(0,1,len(K_)),K_); Y=f_(np.linspace(0,1,48)); q=thread('strap',np.column_stack([np.full(48,sx),Y]),.014,strap); q.parent=HC[0].body
# چادر
TX,TY=0.,0.
TT=tent(); cushions(TT); TT.scale=(1.45,)*3; TT.location=(NX,1.2,0)
SIT=[Actor(L,'woman',1.32,301,variant=0,sit=True),Actor(L,'man',1.32,302,sit=True),Actor(L,'woman',.95,303,variant=2,sit=True)]
far=[]
fm=emis('farglow',hexc('#FF9E3D'),3.2); dark=cloth_mat()
for i,(fx,fy,sc) in enumerate([(-7.5,13,1.0),(6.5,15,1.0),(-2.5,21,1),(9.5,24,1.1),(-10.5,25,1.1),(3.5,28,1),(-6,33,1.2),(13,35,1.2),(-13.5,19,1.0),(12.5,18,1.0),(-15,33,1.2),(1,37,1.1),(-9.5,38,1.1),(8,30,1.0)]):
    r=empty('ft'); fx+=NX; gz=ground(fx,fy)
    def rf(U,V): y=(V*2-1)*1.3; return (U*2-1)*1.7,y,1.75-.16*np.cos(U*12.5)*(1-np.abs(y)/1.3)-np.where(y<0,.62,1.6)*(np.abs(y)/1.3)**1.2
    surf('ftr',rf,20,14,dark,r); g=poly('ftg',[np.array([(-1.05,0),(1.05,0),(1.0,.62),(.55,.88),(0,.95),(-.55,.88),(-1.0,.62)],float)],.01,fm); g.parent=r; g.rotation_euler=(math.pi/2,0,0); g.location=(0,-1.28,0)
    r.location=(fx,fy,gz); r.scale=(sc,)*3; r.rotation_euler=(0,0,rng.uniform(-.4,.4)); 
    lg=bpy.data.lights.new('fl','POINT'); lg.color=hexc('#FFB45A'); lg.shadow_soft_size=.4; lo=link(bpy.data.objects.new('fl',lg)); lo.parent=r; lo.location=(0,-1.9,.7); far.append((r,g,lg,lo))
# نور دستگاه
kl=bpy.data.lights.new('lamp','AREA'); kl.shape='RECTANGLE'; LB=ST.ledbox; kl.size=LB[0][1]-LB[0][0]; kl.size_y=LB[2][1]-LB[2][0]; kl.color=hexc('#FFCF94'); klo=link(bpy.data.objects.new('lamp',kl)); klo.parent=ST.root; klo.location=((LB[0][0]+LB[0][1])/2,LB[1][0]-.16,(LB[2][0]+LB[2][1])/2); klo.rotation_euler=(-math.pi/2,0,0); klo.visible_camera=False
tl=bpy.data.lights.new('tentl','POINT'); tl.color=hexc('#FFBE7A'); tl.shadow_soft_size=.6; tlo=link(bpy.data.objects.new('tentl',tl)); tlo.location=(NX,.9,2.3)
fill=bpy.data.lights.new('fill','AREA'); fill.size=9; fill.color=hexc('#FFE9CF'); fillo=link(bpy.data.objects.new('fill',fill)); fillo.rotation_mode='QUATERNION'
rim=bpy.data.lights.new('rim','AREA'); rim.size=5; rimo=link(bpy.data.objects.new('rim',rim)); rimo.rotation_mode='QUATERNION'
GA=[]
# ---------- زمان روز ----------
#      t, آفتاب(جهت به سمت خورشید), انرژی, رنگ, آسمان×4, مه, start,dist, نور آسمان
TOD=[
 (0.0,(.45,.70,.34),4.6,'#FFC184',('#FFCF85','#FFAF70','#C9A6B8','#5B7DB4'),'#F9BE88',26,95,1.05,0),
 (5.2,(.35,.75,.38),6.0,'#FFC88C',('#FFD793','#FFB97C','#C4B0C4','#5F88C0'),'#FBC893',26,100,1.05,0),
 (10.4,(-.62,.40,.55),5.4,'#FFE0B4',('#F7DDB2','#E9D3B4','#A9C0CF','#4F88BC'),'#E9D0AE',22,85,.85,0),
 (17,(-.62,-.30,.72),4.4,'#FFF0D8',('#F3E2C0','#D5DCD6','#8FB9D3','#3E80BD'),'#DCD8C4',26,100,.85,0),
 (26,(-.45,-.62,.64),4.4,'#FFEFD2',('#F5E0B8','#DAD9CB','#90B7D0','#3E7FBA'),'#E0D6BC',26,100,.85,0),
 (31.4,(.66,-.42,.42),4.4,'#FFD9A4',('#FBD79A','#F0C795','#A9B4C0','#4C7DAF'),'#EFCB98',22,90,.8,0),
 (34.5,(.72,.30,.20),4.0,'#FFB26A',('#FFBE72','#F29A68','#9A8FA8','#3D5F92'),'#EDA674',16,60,.7,0),
 (36.6,(.62,.62,.05),1.2,'#FF8A50',('#F08A5A','#A8688A','#4A4F86','#1A2A58'),'#7A5A80',12,45,.55,.25),
 (37.6,(-.62,-.12,.6),1.5,'#8FB0FF',('#3B4A86','#28376E','#142350','#070F2C'),'#1C2A58',12,55,.55,1),
 (41.4,(-.62,-.12,.6),1.1,'#8FB0FF',('#3B4A86','#28376E','#142350','#070F2C'),'#1C2A58',12,55,.55,1),
 (42.3,(.1,.8,.15),1.5,'#FFC48A',('#FFD9A0','#F7C79A','#9FA8C8','#4A6298'),'#F0C49A',16,60,.8,.2),
 (43.2,(-.55,-.45,.55),4.6,'#FFE6C2',('#FFDDA6','#FFE6BE','#FFF0D8','#FFF6EA'),'#FFDDA8',22,75,1.0,0),
 (60,(-.50,-.50,.60),4.8,'#FFEBD0',('#FFDFAA','#FFE8C4','#FFF2DE','#FFF8EE'),'#FFE0B0',22,75,1.0,0)]
def tod(t):
    i=max(0,min(len(TOD)-2,next((k for k in range(len(TOD)-1) if t<TOD[k+1][0]),len(TOD)-2))); A,B=TOD[i],TOD[i+1]; p=cl((t-A[0])/(B[0]-A[0])); p=p*p*(3-2*p)
    mix=lambda a,b:lerp(hexc(a),hexc(b),p); d=Vector(A[1]).normalized().lerp(Vector(B[1]).normalized(),p).normalized()
    return d,lerp(A[2],B[2],p),mix(A[3],B[3]),[mix(a,b) for a,b in zip(A[4],B[4])],mix(A[5],B[5]),lerp(A[6],B[6],p),lerp(A[7],B[7],p),lerp(A[8],B[8],p),lerp(A[9],B[9],p)
# ---------- دوربین: قطعه‌های پیوسته، برش‌ها پشت پشم/پارچه/آسمان پنهان ----------
TH=.22; PY=8.2; BX,SX=1.95,-2.95   # نیم‌زاویهٔ کتابی پنل؛ جای دو کیف
CUT1,CUT2,CUT3=31.52,37.50,42.25
CAM=[
 [(2.1,(0,-4.2,5.2),(0,-.7,0),40),(2.75,(0,-5.6,5.4),(0,.4,.3),40),(4.4,(-.6,-11.5,5.0),(0,9,4.6),38),(6.4,(.2,-9.8,3.3),(-.4,8,3.9),38),(8.6,(1.0,-9.6,2.2),(0,5,2.7),38),(10.8,(.9,-12.0,2.9),(0,0,3.2),40),
  (13.4,(.4,-12.2,2.8),(0,0,2.9),40),(16.4,(-1.2,-11.8,2.7),(0,0,2.75),40),(18.4,(-1.7,-15.6,5.6),(.0,1.5,3.1),40),(20.6,(-.9,-12.9,2.3),(0,0,2.95),40),(22.6,(-.6,-12.4,2.2),(0,0,2.85),40),
  (24.4,(-.5,-15.4,6.6),(0,2,3.35),40),(26.7,(.7,-15.8,6.9),(0,2,3.35),40),(28.6,(.4,-21.6,5.4),(.1,0,4.5),40),(30.6,(.1,-21.0,4.6),(.1,0,4.2),40),(31.6,(-.1,-20.2,4.2),(.1,0,4.0),40)],
 None,None,None]
def spline(K,t):
    T=[k[0] for k in K]; Y=np.array([[*k[1],*k[2],k[3]] for k in K]); f=CubicSpline(T,Y,bc_type='clamped') if len(K)>2 else PchipInterpolator(T,Y); v=f(min(max(t,T[0]),T[-1])); return v[:3],v[3:6],v[6]
HV=1.22
HX=lambda t:-20.5-(t-31.5)*HV     # مسیر قاطر باربر
HY=-1.0
GC=ground(-24,-1)
def set_cam(p,q,lens,focus=None,fst=.5,roll=0):
    p=Vector(p);q=Vector(q); camo.location=p; camo.rotation_quaternion=(q-p).to_track_quat('-Z','Y'); cam.lens=lens; cam.dof.focus_distance=focus or (q-p).length; cam.dof.aperture_fstop=fst
def camera(t):
    if t<CUT1:
        p,q,l=spline(CAM[0],t); f=lerp(np.linalg.norm(p)+max(0,min(7,(t-2.6)*6)),np.linalg.norm(p-np.array([0,0,1.7])),seg(t,9.2,10.8)); 
        k=math.exp(-(t-14.23)*7)*math.sin((t-14.23)*55)*.10 if t>14.23 else 0   # لرزش برخورد
        set_cam(p+[0,0,k],q+[0,0,k*.6],l,f,lerp(.9,.55,seg(t,3.2,4.8)))   # فوکوس و دیافراگم پیوسته، بدون پرش
    elif t<CUT2:
        x=HX(t); a=seg(t,31.4,33.6); b=seg(t,33.4,36.2); c=seg(t,35.4,37.5,'in')
        p=np.array([x+lerp(-1.6,.55,a)-.30*c,HY-lerp(5.6,6.8,a)-.4*b+.8*c,1.00+.30*a+GC]); q=np.array([x-.42+.08*a-.55*c,HY,1.20+.42*a+.25*b+GC]); set_cam(p,q,40,HY-p[1]-.3,.35)
    elif t<CUT3:
        a=seg(t,37.5,41.9); u=seg(t,39.6,41.9); w=seg(t,41.3,42.3,'in')
        p=np.array([NX+lerp(1.1,-.6,a),lerp(-7.2,-16.6,u),lerp(1.35,8.4,u)]); q=np.array([NX,lerp(-1.4,3.0,u),lerp(1.35,4.0,u)+w*20]); set_cam(p,q,40,lerp(5.0,14.0,u),.45)
    else:
        a=seg(t,42.25,43.7,'out'); b=(t-43.5)/10; b=cl(b); p=np.array([0,-21.5+1.7*b*(2-b),7.2]); q=np.array([0,2.,4.25+(1-a)*18]); set_cam(p,q,40,22,1.0)
# پردهٔ سیاه‌چادر: از جلوی دوربین رد می‌شود و برش به شب را می‌پوشاند
def _cur(U,V): return (U-.5)*1.75+.10*np.sin(V*9)*(np.abs(U-.5)*2)**4,(V-.5)*3.2,.05*np.sin(U*34+V*2)
CUR=surf('curtain',_cur,120,30,cloth_mat(),None,0); CUR.rotation_mode='QUATERNION'; CUR.visible_shadow=False
# ---------- صحنه ----------
VIS=[]
def show(objs,v):
    for o in objs:
        if o and o.hide_render==bool(v): o.hide_render=not v
def sv(sock,val):
    if abs(sock.default_value-val)>1e-6: sock.default_value=val   # تا پرزها بی‌دلیل دوباره محاسبه نشوند
def tree(r): 
    out=[r];st=[r]
    while st:
        for c in st.pop().children: out.append(c);st.append(c)
    return out
PIN=lambda t:14.23
def pose(t):
    d,e,col,sk,hzc,h0,h1,amb,stars=tod(t); n=bpy.data.worlds['sky'].node_tree.nodes
    suno.rotation_quaternion=(-d).to_track_quat('-Z','Y'); sun.energy=e; sun.color=col; sun.angle=.045
    for el,c,pz in zip(n['grad'].color_ramp.elements,sk,(0,.09,.27,.62)): el.color=(*c,1)
    n['bglight'].inputs[1].default_value=amb; fb=1+1.15*seg(t,42.3,43.2); n['bgcam'].inputs[1].default_value=fb; hz.nodes['haze'].inputs[1].default_value=1+.9*seg(t,42.3,43.2); n['stars'].outputs[0].default_value=stars*2.2
    H=hz.nodes; H['haze'].inputs[0].default_value=(*hzc,1); H['start'].outputs[0].default_value=h0; H['dist'].outputs[0].default_value=h1
    sea=-40+150*seg(t,26.9,30.6) if t<CUT1 else (1e3 if t<CUT3 else -1e3)
    for m in ('pile','ground'): sv(bpy.data.materials[m].node_tree.nodes['season'].outputs[0],sea)
    camera(t); A=t<CUT1; C=CUT1<=t<CUT2; N=CUT2<=t<CUT3; F=t>=CUT3
    vis=37.05<t<37.95; show([CUR],vis)
    if vis:
        q=camo.rotation_quaternion; k=(t-37.50)/.40; k=k*(.72+.28*k*k); CUR.location=camo.location+q@Vector((-k*2.05,0,-1.25)); CUR.rotation_quaternion=q
    # موج ضربه
    tau=t-14.23; on=0<=tau<1.6; sv(ng.nodes['rr'].outputs[0],.8+9*seg(t,14.23,15.8,'out') if on else 0); sv(ng.nodes['ra'].outputs[0],.55*math.exp(-2.6*tau)*cl(tau*12) if on else 0)
    # خورشید
    vis=A and t<12 or C; show(tree(sd),vis)
    if A: r=seg(t,3.0,8.2); go=seg(t,9.9,11.9); sd.location=(lerp(7,-6,seg(t,3,11))-88*go,215,lerp(6,44,r)+20*math.sin(math.pi*.5*go)); sd.rotation_euler=(0,t*.10,0); sd.scale=(15,15,15)
    if C: sd.location=(HX(t)+lerp(34,30,seg(t,32,37)),215,lerp(52,6,seg(t,32,37.2))); sd.scale=(15,15,15); sd.rotation_euler=(0,t*.10,0)
    for i,o in enumerate(CL):
        x0=[-44,30,-8,58,-70,12,80,-28,44][i]; o.location=(x0-(t*.55 if not F else 20+t*.2)+(HX(t)*.9 if C else 0),95+9*(i%4),34+5.5*((i*5)%7)); s_=5.5+1.1*(i%3); o.scale=(s_,s_,s_*.8); o.rotation_euler=(0,0,.3*math.sin(i)); o.hide_render=N or (F)
    # کاروان
    for a,x0,y0 in CAR+FARH:   # همه تا بیرون قاب راه می‌روند؛ هیچ‌کس وسط قاب ظاهر یا غیب نمی‌شود
        v=1.3; x=x0-3.2-(t-3.5)*v; y=y0+.9*math.sin(x*.16); vis=A and t<26 and -13<x<28; show(tree(a.root),vis)
        if vis: a.pose((x,y,ground(x,y)+.04),math.pi+.144*math.cos(x*.16),(t-2)*v,t=t)
    for a,x0,y0,v in FL:
        x=x0-(t-8.4)*v; y=y0+.3*math.sin(x*.4); vis=A and t<20 and -13<x<16
        show(tree(a.root),vis)
        if vis: a.pose((x,y,ground(x,y)+.04),math.pi+.12*math.cos(x*.4),(t-3)*v,t=t)
    for i,(a,x,y,yw) in enumerate(STAY):
        vis=(A and t>(4.4 if i==0 else 13)) or F; show(tree(a.root),vis)   # اولی از راست قدم‌زنان می‌آید، بقیه بیرون قاب‌اند تا دوربین عقب برود
        if vis:
            j=t-14.30-.05*i; hop=.75*math.sin(math.pi*cl(j/.42)) if 0<j<.42 else 0
            w_=t-4.4; T_=1.3; D_=1.12*w_ if w_<8.1 else 1.12*(8.1+T_*(lambda k:k-k*k/2)(min(1,(w_-8.1)/T_))); left=(1.12*(8.1+T_/2)-D_) if i==0 and not F else 0; ap=1-min(1,left/.6); xx=x+left; g=.0 if j>-.3 and j<1.6 else .8*seg(math.sin(t*.7+i*2),-.2,.6)
            if F: xx,y=[(-5.6,3.9),(5.7,4.9),(5.9,2.4),(-4.4,7.6)][i]
            a.pose((xx,y,ground(xx,y)+.04+hop),lerp(math.pi,yw,sstep(0,1,ap)),-left,amp=1-sstep(.55,1,ap),graze=g*sstep(.6,1,ap),t=t)
            if hop: a.legs and [setattr(l,'rotation_euler',(0,(.5 if k<2 else -.5)*hop,0)) for k,l in enumerate(a.legs)]
    # گوسفندِ پردهٔ پشمی: کل قاب را می‌پوشاند
    vis=30.75<t<32.3; show(tree(WIPE.root),vis)
    if vis:
        P_=camo.matrix_world if False else None; q=camo.rotation_quaternion; f=q@Vector((0,0,-1)); r=q@Vector((1,0,0)); u=q@Vector((0,1,0)); k=(t-31.52)/.62; k=k*(1+.25*k*k); c=camo.location+f*2.45-r*(k*4.6)-u*2.05; WIPE.pose(c,math.atan2(-r.y,-r.x),t*6,t=t)
    # دستگاه
    st=(t>11.4 and A) or C*0 or N or F; ST.show(st); show(GA+[klo],st)
    light=0
    if A and st:
        # پایین آمدن مثل پر، بعد فرود محکم
        p=seg(t,11.4,13.75,'out'); zf=lerp(13.5,1.35,p)+.16*math.sin((t-11.4)*2.6); sway=(1-seg(t,13.8,14.2))*math.sin((t-11.4)*2.2)
        dr=seg(t,13.92,14.23,'in'); an=.35*math.sin(math.pi*seg(t,13.7,13.98)); z=(zf+an)*(1-dr); rx,ry=.10*sway,.16*sway; x=.55*sway; q=1.
        if t>=14.23:
            s=t-14.23; z=0; q=1-.10*math.exp(-9*s)*math.cos(s*26); x=0; rx=ry=0
        rz=lerp(-1.6,-.30,seg(t,11.4,14.0,'out')) if t<14.23 else -.30; rz=lerp(rz,.10,seg(t,16.6,18.4)); rz=lerp(rz,-.30,seg(t,20.0,22.4)); rz=lerp(rz,0.0,seg(t,23.0,24.8))
        X=Y=0.; sc=1.
        h=seg(t,27.72,28.80); X=lerp(0,SX+.05,h); Y=-1.75*seg(t,27.85,28.85)*(1-seg(t,29.38,29.72))
        if t>27.72:  # پرش به کیف
            up=seg(t,27.72,29.35); z=3.62*math.sin(math.pi*.5*cl((t-27.72)/.98))**.8 if t<28.70 else 3.62+.06*math.sin((t-28.70)*4); 
            z=lerp(z,.08,seg(t,29.45,30.05,'in')); rz=lerp(rz,0,up); q=1+(-.08*math.sin(math.pi*seg(t,27.47,27.77)))
        ST.set((X+x,Y,z+.11),(rx,ry,rz),(1/math.sqrt(q),1/math.sqrt(q),q)); 
        light=1.9*seg(t,25.6,25.95,'back')*(1-seg(t,28.6,29.2))
    if N:
        f=0 if t<39.30 else (.35 if t<39.36 else 0 if t<39.42 else .8 if t<39.47 else .25 if t<39.52 else 1); f*=1 if t<39.52 else 1+.35*math.exp(-(t-39.52)*4)
        ST.set((NX,-1.35,.06),(0,0,-.28),.46); light=3.6*f
        kl.energy=170*f; tl.energy=640*f*seg(t,39.4,40.1)
    else: kl.energy=(18*light/1.9 if not F else 0); tl.energy=0
    show([tlo],N)
    if F: ST.set((-.62,-2.0,.11),(0,0,-.10)); light=1.5*seg(t,46.0,46.5)
    ST.light(light)
    if ST.gauge: ST.gb.inputs['Emission Strength'].default_value=(3.*seg(t,25.55,26.05) if A else 2.)
    # پنل
    pv=(A and t>16.7) or F; PN.show(pv)
    if A and pv:
        # نیمه‌باز مثل کتاب از بالا می‌آید و روی پله می‌ایستد؛ با «تاشو» کامل باز می‌شود
        dn0=seg(t,16.75,18.05,'in2'); s=t-18.05; PZ=TER+1.91+.05; op=seg(t,23.85,24.75,'back'); psi=lerp(.80,TH,op); bounce=.10*abs(math.sin(s*9))*math.exp(-5*s) if s>0 else 0
        x,y,z=0.,PY,lerp(15.,PZ,dn0)+bounce; yaw=psi+lerp(1.5,0,seg(t,16.75,18.0,'out')); fold=2*psi/math.pi; tilt=-.05
        c=seg(t,26.95,28.55); arc=math.sin(math.pi*c)*.35; fd=seg(t,26.85,27.75)   # اول تا می‌شود، بعد کنار می‌رود تا از قاب بیرون نزند
        x=lerp(x,BX+2.5,c); y=lerp(lerp(y,-1.6,seg(t,27.5,29.05)),.05,seg(t,29.12,29.46)); z=lerp(z,6.6,c)+arc+.05*math.sin(t*3)*c*(t<29.1); yaw=lerp(yaw,.06,fd); fold=lerp(fold,.60,fd); tilt=lerp(tilt,0,c)
        cs=seg(t,29.05,29.42); fold=lerp(fold,1,cs); yaw=lerp(yaw,0,cs); z=lerp(z,2.16,seg(t,29.38,29.95,'in'))
        PN.fold(fold); PN.set((x,y,z),(tilt,0,yaw))   # تا در کیف باز شود جلوی کیف می‌ماند، بعد بالای دهانه می‌رود
    if F: PN.fold(2*.17/math.pi); PN.set((0,PY-.3,TER+1.91+.05),(-.05,0,.17),1)
    # نخ نور
    for i,(o,k) in enumerate(SUNT):
        g=seg(t,24.45+.03*k,25.05+.03*k); o.hide_render=not(A and 24.4<t<26.5); o.data.bevel_factor_end=g; o.data.bevel_factor_start=seg(t,25.45+.03*k,25.95+.03*k,'in')
    PWR.hide_render=not(A and 24.95<t<27.0); PWR.data.bevel_factor_end=seg(t,25.0,25.65); PWR.data.bevel_factor_start=seg(t,26.2,26.9,'in')
    # کیف‌ها
    bv=(A and t>28.45) or C or F; BB.show(bv); SB.show(bv and not(A and t<=28.75))
    if A and bv:
        for P,x,t0,dv,setp in ((BB,BX,28.45,29.93,'flap'),(SB,SX,28.75,30.05,'lid')):
            e_=seg(t,t0,t0+.34,'out'); g=e_+(seg(t,t0,t0+.7,'elastic')-e_)*.30; s=t-dv; sq=1+(-.09*math.exp(-8*s)*math.cos(s*24) if s>0 else 0); g=max(g,.001); P.set((x,0,0),(0,0,(-.10 if P is SB else .10)*0),(lerp(.6,1,g)/math.sqrt(sq),lerp(.6,1,g)/math.sqrt(sq),g*sq))
            o_=seg(t,t0+.25,t0+.75,'back')*(1-seg(t,dv+.12,dv+.62,'back')); o_=o_ if o_>=0 else -.6*o_; getattr(P,setp)(o_)   # در به تن کیف می‌خورد و کمی برمی‌گردد، داخلش نمی‌رود
    if F:
        BB.set((2.02,.55,.04),(0,0,-.10),.95); BB.flap(0); SB.set((-3.05,.3,0),(0,0,.20),.95); SB.lid(0)
    for a,(dx,dy,sc) in zip(HC,HD):
        show(tree(a.root),C)
        if C: x=HX(t)+dx; y=HY+dy; a.pose((x,y,ground(x,y)+.04),math.pi,(t-31)*HV+dx,t=t)
    if C:
        bpy.context.view_layer.update(); M=HC[0].body.matrix_world
        for P,l,r,sc in [(P,b[:3],(0,0,math.pi),b[3]) for P,b in zip((BB,SB),BAGS)]:
            sw=.05*math.sin((t-31)*HV/HC[0].stride*4*math.pi+1); P.root.matrix_world=M@__import__('mathutils').Matrix.LocRotScale(Vector(l),__import__('mathutils').Euler((r[0]+sw,0,r[2])),Vector((sc,)*3))
        BB.flap(0);SB.lid(0)
    # کلمه‌های نمدی سه‌بعدی
    for i,((r,o,w),a,b) in enumerate(zip(W3,(13.20,14.17,15.02),(13.97,14.80,16.55))):
        v=A and a+(.012 if i==2 else -.1 if i==1 else .012)<t<b+.205; show([o],v)
        if v:
            q=1-seg(t,b,b+.22,'in')
            if i==0: g=seg(t,a,a+.55,'back'); r.location=(0,1.7,5.95+.10*math.sin(t*3)-(1-g)*1.2); r.scale=(max(.001,g*q),)*3; r.rotation_euler=(0,.05*math.sin(t*2.6),0)
            if i==1: g=seg(t,a-.05,a+.10,'in'); s=t-a-.10; r.location=(0,1.7,5.7+(1-g)*5); k=1-.16*math.exp(-9*max(s,0))*math.cos(max(s,0)*28) if s>0 else 1; r.scale=(max(.001,q/k**.5),q or .001,max(.001,k*q)); r.rotation_euler=(0,0,0)
            if i==2:   # جهش کم، تا «حمل» از لبهٔ چپ بیرون نزند؛ دنباله‌روی فقط در چرخش
                g=seg(t,a,a+.6,'back'); e=seg(t,a,a+.6,'out'); g2=e+(g-e)*.22; r.location=((1-g2)*3.2,1.7,5.85); r.scale=(max(.001,g2*q),)*3; r.rotation_euler=(0,0,(1-g)*-.9)
    # شب
    show(tree(TT),N); 
    for i,(a,p,yw) in enumerate(zip(SIT,((-1.80,1.15,.03),(1.62,1.75,.03),(-.88,2.75,.03)),(-.75,math.pi+.95,-1.2))):
        show(tree(a.root),N); a.pose((p[0]+NX,p[1],p[2]),yw,.25,amp=.15,t=t) 
    for i,(r,g,lg,lo) in enumerate(far):
        k=seg(t,40.0+.10*i,40.35+.10*i,'back') if N else 0; show(tree(r),N); g.hide_render=not(N and k>.02); lg.energy=95*k; g.scale=(1,1,1)
    # نور پرکننده برای محصول
    fe=0; 
    if A and t>11: fillo.location=(5,-11,8); fe=260*seg(t,11,13); tgt=(0,0,2)
    if C: fillo.location=(HX(t)-2.5,HY-6,3.5); fe=170*(1-.45*seg(t,35.2,37.2)); tgt=(HX(t),HY,1.4)
    if N: fillo.location=(NX-5,-9,6); fe=70+260*(1-seg(t,39.25,39.6)); tgt=(NX,0,1)
    if F: fillo.location=(6,-17,10); fe=700; tgt=(0,0,2)
    if A and t<=13: k=seg(t,9.5,13); tgt=(0,2*(1-k),2*k); fillo.location=(7-2*k,-12+k,10-2*k); fe=lerp(420,260,seg(t,5,11))   # پیوسته، بدون پرش نور
    fill.energy=fe; fill.size=9 if not C else 4; fill.color=hexc('#FFE9CF') if not N else hexc('#7F9BE8'); fillo.rotation_quaternion=(Vector(tgt)-fillo.location).to_track_quat('-Z','Y')
    rim.energy=0; 
    if A and t>11: rimo.location=(-5,6,8); rim.energy=300*seg(t,11,13); rimo.rotation_quaternion=(Vector((0,0,1.6))-rimo.location).to_track_quat('-Z','Y'); rim.color=hexc('#FFD6A0')
# نخ‌ها: از بالا-چپ-جلو به سلول‌های پنل
SUNT=[]
for k in range(16):
    i=k%8; j=k//8; q=-4.25+i*1.214; tz=TER+1.96+(.8 if j else -.8); tx=q*math.cos(TH); a=np.array([tx*.55-6.,-3.,24.]); b=np.array([tx,PY-abs(q)*math.sin(TH)-.12,tz]); u=np.linspace(0,1,40)[:,None]; SUNT.append((thread(f'sun{k}',a+(b-a)*u,.020,gold),(k*5)%16))
def pw():
    # نخ برق روی زمین می‌خوابد: زیگزاگ مثل نقش گلیم، از پای پنل تا درگاه دستگاه
    K=np.array([[.0,PY-.25],[.9,6.2],[2.6,4.4],[3.1,2.4],[2.7,.8],[1.95,.05]]); f=CubicSpline(np.linspace(0,1,len(K)),K); pts=[]
    for v in np.linspace(0,1,150):
        x,y=f(v); w=min(1,8*v,8*(1-v)); zz=(abs(((v*13)%1)-.5)*4-1)*.16*w; pts.append((x+zz,y+zz*.4,ground(x+zz,y+zz*.4)+.17))
    e=np.array(pts[-1]); P=np.array([1.5,-.05,.62])
    for v in np.linspace(0,1,14)[1:]: pts.append(e+(P-e)*v+np.array([0,0,.12*math.sin(math.pi*v)]))
    return np.array(pts)
PWR=thread('pwr',pw(),.055,gold2)
def setup_render(pct=60,spp=16):
    R=S.render; R.engine='CYCLES'; C=S.cycles; C.samples=spp; C.use_adaptive_sampling=True; C.adaptive_threshold=.05; C.use_denoising=True; C.denoiser='OPENIMAGEDENOISE'
    C.max_bounces=3; C.diffuse_bounces=2; C.glossy_bounces=2; C.transmission_bounces=2; C.transparent_max_bounces=4; C.caustics_reflective=False; C.caustics_refractive=False; C.sample_clamp_indirect=4
    n=int(os.environ.get('THREADS','0')); R.threads_mode='FIXED' if n else 'AUTO'; R.threads=max(1,n)
    R.use_persistent_data=True; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; R.resolution_x=1080; R.resolution_y=1920; R.resolution_percentage=pct; R.image_settings.file_format='PNG'; R.image_settings.compression=30
if __name__=='__main__':
    # film.py still <درصد> <سمپل> <خروجی> t1 t2 ...
    pct,spp,out=int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; setup_render(pct,spp); os.makedirs(out,exist_ok=True)
    for a in sys.argv[5:]:
        t=float(a); t0=time.time(); pose(t); S.render.filepath=f'{out}/{t:06.2f}.png'; bpy.ops.render.render(write_still=True); print('FRAME',t,round(time.time()-t0,1),flush=True)
