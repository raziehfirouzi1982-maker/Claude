"""چادر سیاه، خورشید بافته، نخ‌های نور، حروف نمدی، ابر پشمی."""
import bpy, numpy as np, math, uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from world import *
from actors import ob, empty, build, ell, cap, fib
FONT='/home/user/w/vz/package/fonts/ttf/Vazirmatn-Black.ttf'
def link(o): bpy.context.scene.collection.objects.link(o); return o
def emis(name,col,st=1,haze=False,camonly=False):
    m,nt=new_mat(name); e=nt.nodes.new('ShaderNodeEmission'); e.name='em'; e.inputs[0].default_value=(*col,1); e.inputs[1].default_value=st; finish(nt,e.outputs[0],haze); return m
def simple(name,col,rough=.8,sheen=.3,bump=None,scale=60,strength=.3,glow=0):
    m,nt=new_mat(name); b=wool(nt,col=col,rough=rough,sheen=sheen,bump=bump,scale=scale,strength=strength); b.inputs['Emission Color'].default_value=(*col,1); b.inputs['Emission Strength'].default_value=glow; finish(nt,b.outputs[0]); return m
def poly(name,pts,depth,mat,bevel=0):
    """چندضلعی(ها) → مش اکسترودشده در صفحهٔ XZ رو به -Y"""
    cu=bpy.data.curves.new(name,'CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=depth; cu.bevel_depth=bevel; cu.bevel_resolution=2
    for P in pts:
        s=cu.splines.new('POLY'); s.points.add(len(P)-1); s.points.foreach_set('co',np.concatenate([P,np.zeros((len(P),1)),np.ones((len(P),1))],1).astype(np.float32).ravel()); s.use_cyclic_u=True
    cu.materials.append(mat); o=link(bpy.data.objects.new(name,cu)); return o
def union(C):
    """یکی کردن هم‌پوشانی حروف چسبان تا درز دیده نشود"""
    from shapely.geometry import Polygon
    from shapely.ops import unary_union
    ar=lambda c:.5*np.sum(c[:,0]*np.roll(c[:,1],-1)-c[:,1]*np.roll(c[:,0],-1))
    big=max(C,key=lambda c:abs(ar(c))); sg=np.sign(ar(big)); sol=[Polygon(c).buffer(0) for c in C if np.sign(ar(c))==sg]; hol=[Polygon(c).buffer(0) for c in C if np.sign(ar(c))!=sg]
    g=unary_union([s.buffer(.004) for s in sol]); 
    if hol: g=g.difference(unary_union(hol))
    out=[]
    for q in (g.geoms if hasattr(g,'geoms') else [g]):
        out.append(np.array(q.exterior.coords)[:-1]); out+=[np.array(i.coords)[:-1] for i in q.interiors]
    return out
def text_contours(txt,size=1.,font=FONT,wght=None):
    blob=hb.Blob.from_file_path(font); f=hb.Font(hb.Face(blob)); up=f.face.upem; buf=hb.Buffer(); buf.add_str(txt); buf.guess_segment_properties(); hb.shape(f,buf,{'kern':True,'liga':True})
    tt=TTFont(font); gs=tt.getGlyphSet(); order=tt.getGlyphOrder(); x=0; C=[]
    for i,p in zip(buf.glyph_infos,buf.glyph_positions):
        pen=DecomposingRecordingPen(gs); gs[order[i.codepoint]].draw(pen); cur=[]
        for op,a in pen.value:
            if op=='moveTo': cur=[a[0]]
            elif op=='lineTo': cur.append(a[0])
            elif op=='qCurveTo':
                pts=list(a); p0=cur[-1]
                for k in range(len(pts)-1):
                    c=pts[k]; e=pts[k+1] if k==len(pts)-2 else ((pts[k][0]+pts[k+1][0])/2,(pts[k][1]+pts[k+1][1])/2)
                    for u in (.2,.4,.6,.8,1): cur.append(((1-u)**2*p0[0]+2*u*(1-u)*c[0]+u*u*e[0],(1-u)**2*p0[1]+2*u*(1-u)*c[1]+u*u*e[1]))
                    p0=e
            elif op in('closePath','endPath'):
                if len(cur)>2:
                    q=np.array(cur,float); q=q[np.r_[True,np.abs(np.diff(q,axis=0)).sum(1)>1e-6]]
                    if np.allclose(q[0],q[-1]): q=q[:-1]
                    C.append((q+[x+p.x_offset,p.y_offset])/up*size)
        x+=p.x_advance
    return union(C),x/up*size
def word3d(txt,size,mat,depth=.16):
    C,w=text_contours(txt,size); C=[c-[w/2,0] for c in C]; r=empty('w3_'+txt); o=poly('t3_'+txt,C,depth,mat,.018*size); o.parent=r; o.rotation_euler=(math.pi/2,0,0); return r,o,w
def sun_ring(R=1.):
    """حلقهٔ خورشید لوگو: ۱۲ پر با گودی دایره‌ای"""
    out=[]
    for k in range(12):
        a0=k*math.pi/6+math.pi/2; a1=a0+math.pi/6; p0=np.array([math.cos(a0),math.sin(a0)]);p1=np.array([math.cos(a1),math.sin(a1)]); m=(a0+a1)/2; c=np.array([math.cos(m),math.sin(m)])*.76
        for u in np.linspace(0,1,9)[:-1]: out.append((1-u)**2*p0+2*u*(1-u)*c*1.02+u*u*p1)
    th=np.linspace(0,2*math.pi,72,endpoint=False)[::-1]; inn=np.stack([np.cos(th),np.sin(th)],1)*.735
    return [np.array(out)*R,inn*R]
def thread(name,pts,r,mat):
    cu=bpy.data.curves.new(name,'CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=2; cu.use_fill_caps=True
    s=cu.splines.new('POLY'); s.points.add(len(pts)-1); s.points.foreach_set('co',np.concatenate([pts,np.ones((len(pts),1))],1).astype(np.float32).ravel()); cu.materials.append(mat); cu.bevel_factor_mapping_end='SPLINE'
    return link(bpy.data.objects.new(name,cu))
def cloth_mat():
    m=bpy.data.materials.get('tentcloth')
    if m: return m
    m,nt=new_mat('tentcloth'); N=nt.nodes;L=nt.links
    tc=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1.2,14,14); L.new(tc.outputs['Object'],mp.inputs[0])
    n=N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=3; n.inputs['Detail'].default_value=6; L.new(mp.outputs[0],n.inputs['Vector'])
    cr=N.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color=(*hexc('#15100D'),1); cr.color_ramp.elements[1].color=(*hexc('#4A3426'),1); cr.color_ramp.elements[0].position=.35; cr.color_ramp.elements[1].position=.75; L.new(n.outputs[0],cr.inputs[0])
    b=wool(nt,cr.outputs[0],sheen=.3); bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.6; bp.inputs['Distance'].default_value=.03; L.new(n.outputs[0],bp.inputs['Height']); L.new(bp.outputs[0],b.inputs['Normal'])
    t=N.new('ShaderNodeBsdfTranslucent'); t.inputs[0].default_value=(*hexc('#C8743A'),1); mx=N.new('ShaderNodeMixShader'); mx.inputs[0].default_value=.10; L.new(b.outputs[0],mx.inputs[1]); L.new(t.outputs[0],mx.inputs[2]); finish(nt,mx.outputs[0]); return m
def surf(name,fn,nu,nv,mat,parent=None,thick=.03):
    U,V=np.meshgrid(np.linspace(0,1,nu),np.linspace(0,1,nv)); X,Y,Z=fn(U,V); o=mesh_grid(name,X,Y,Z,{},mat); o.parent=parent
    if thick: s=o.modifiers.new('s','SOLIDIFY'); s.thickness=thick
    return o
def rod(name,a,b,r,mat,parent=None):
    o=thread(name,np.array([a,b],float),r,mat); o.parent=parent; return o
def tent(detail=True):
    """سیاه‌چادر: دهانه رو به -Y، عرض ۶.۴"""
    r=empty('tent'); m=cloth_mat(); wood=bpy.data.materials.get('wood') or simple('wood',PAL['brown'],bump=.02); rope=bpy.data.materials.get('rope') or simple('rope',PAL['tan']*.8)
    W=3.2; poles=[-2.1,0,2.1]
    def rz(x): # خط ستیغ با شکم بین تیرک‌ها
        d=np.min([np.abs(x-p) for p in poles],0); return 2.75-.42*np.clip(d/1.05,0,1.2)**.8
    def fz(x):
        pf=[-2.9,-1.0,1.0,2.9]; d=np.min([np.abs(x-p) for p in pf],0); return 1.95-.26*np.clip(d/.95,0,1.2)
    def roof(U,V):
        x=(U*2-1)*W; y=-2.1+V*4.3; k=np.where(V<.49,V/.49,1); z1=fz(x)+(rz(x)-fz(x))*k**1.25; k2=np.clip((V-.49)/.51,0,1); z=np.where(V<.49,z1,rz(x)+(.95-rz(x))*k2**.85); return x*(1+.02*np.sin(V*9)),y,z+.02*np.sin(U*40)*np.sin(V*5)
    surf('roof',roof,90,50,m,r)
    surf('back',lambda U,V:((U*2-1)*W,2.2+.10*np.sin(U*46)*(1-V)+.12*(1-V),V*.97),110,8,m,r)
    for s in (-1,1):
        def side(U,V,s=s):
            y=-2.1+U*4.3; k=np.where(U<.49,U/.49,1); x=s*W*np.ones_like(U); a=fz(x)+(rz(x)-fz(x))*k**1.25; k2=np.clip((U-.49)/.51,0,1); top=np.where(U<.49,a,rz(x)+(.95-rz(x))*k2**.85); return x+s*(.05*np.sin(U*30)*(1-V)+.10*(1-V)),y,top*V+.02
        surf('side',side,60,10,m,r)
    for p in poles: rod('pole',(p,.0,0),(p,.0,2.78),.045,wood,r)
    for p in (-2.9,-1.0,1.0,2.9):
        rod('fp',(p,-2.1,0),(p,-2.1,1.98),.035,wood,r); rod('rope',(p,-2.1,1.95),(p*1.12,-3.9,.02),.014,rope,r)
    for p in (-1,1): rod('rope',(p*W,0,2.3),(p*5.0,-.2,.02),.014,rope,r)
    return r
def cushions(parent):
    """چینهٔ رخت‌خواب: مفرش‌های گلیمی ردیف پایین، لحاف‌های تاشده و قالی لوله‌شده روی آن"""
    from actors import stripes,KC,CREAM,TURQ,PURP
    rng=np.random.default_rng(4); K=PAL['black']
    def box(c,r,col,e=.05):
        c=np.array(c,float);r=np.array(r,float)
        def f(p): q=np.abs(p-c)-r+e; return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-e
        return f,col
    def mp(cA,cB):
        def pt(V,C):
            a=np.abs(((V[:,0]*4.6+.5)%1)-.5)+np.abs(((V[:,2]*4.6+.3)%1)-.5); o=np.where((a<.17)[:,None],PAL['saffron'],np.where((a<.30)[:,None],cB,cA)); b=(np.abs(V[:,0])>.40)|(np.abs(V[:,2]-.23)>.185); return np.where(b[:,None],np.where((((V[:,0]+V[:,2])*14)%1<.5)[:,None],CREAM,PAL['madder']),o)
        return pt
    ms=[build(f'mafrash_{k}',[box((0,0,.23),(.47,.20,.23),PAL['madder'])],(-.55,-.3,-.05),(.55,.3,.55),90,.02,mp(a,b)) for k,(a,b) in enumerate(((PAL['madder'],PAL['indigo']),(PAL['indigo'],PAL['madder']),(PAL['teal'],PAL['madder'])))]
    qs=[build(f'lahaf_{k}',[box((0,0,z),(.44-.02*i,.19,.062),c,.055) for i,(z,c) in enumerate(zip((.06,.18,.30),cc))],(-.55,-.3,-.05),(.55,.3,.42),80,.012) for k,cc in enumerate(((TURQ,PAL['rose'],CREAM),(PURP,PAL['saffron'],PAL['madder']),(PAL['moss'],CREAM,TURQ)))]
    rl=build('jajim_roll',[cap((-.40,0,.15),(.40,0,.15),.14,.14,PAL['madder'])],(-.6,-.2,-.02),(.6,.2,.35),110,.02,lambda V,C:np.where((np.abs(V[:,0])>.43)[:,None],CREAM,stripes(V[:,0]+5,KC,.07)))
    for i,x in enumerate(np.linspace(-2.45,2.45,6)):
        o=ob(ms[i%3],parent,(x,1.72,0)); o.rotation_euler=(0,0,.06*(rng.random()-.5))
        u=ob(qs[(i*2+1)%3] if i%3!=2 else rl,parent,(x+.03,1.74,.455)); u.rotation_euler=(0,0,.10*(rng.random()-.5))
        if i%3==2: ob(rl,parent,(x-.02,1.76,.72))
def cloud_mesh(k):
    rng=np.random.default_rng(20+k); pr=[]
    for i in range(7): pr.append(ell(((i-3)*.42,rng.normal(0,.12),rng.normal(.0,.05)+.22*math.cos((i-3)/3*1.4)),(.42+.1*rng.random(),.34,.30+.12*rng.random()),PAL['ivory']))
    for i in range(46):
        a=rng.random()*6.28; x=rng.uniform(-1.35,1.35); h=.42*math.cos(x/1.75*1.4)+.1; pr.append(ell((x,math.cos(a)*h*.8,math.sin(a)*h*.8+.1),(.16,)*3,np.array([1,1,.97])))
    return build(f'cloud{k}',pr,(-2.2,-1,-.8),(2.2,1,1.2),90,.03)
