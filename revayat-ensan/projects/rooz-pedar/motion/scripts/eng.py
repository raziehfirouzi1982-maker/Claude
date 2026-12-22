import skia,numpy as np,cv2,json,math,os
from PIL import Image,ImageDraw,ImageFont
W,H=1080,1920
R=os.path.dirname(os.path.abspath(__file__))
OFF=json.load(open(R+'/lay/off.json'))
FD='/home/claude/claude-private-fonts/revayat-ensan/fonts/kahroba/Kahroba-%s.ttf'
C=lambda h,a=1.:skia.Color4f(int(h[1:3],16)/255,int(h[3:5],16)/255,int(h[5:7],16)/255,a)
CI=lambda h,a=1.:C(h,a).toColor()
LIN=skia.SamplingOptions(skia.FilterMode.kLinear,skia.MipmapMode.kLinear)
# ---------- easing
cl=lambda x,a=0.,b=1.:max(a,min(b,x))
def bez(x1,y1,x2,y2):
    def f(x):
        x=cl(x)
        if x in(0,1):return x
        lo,hi=0.,1.
        for _ in range(22):
            m=(lo+hi)/2
            if 3*(1-m)**2*m*x1+3*(1-m)*m*m*x2+m**3<x: lo=m
            else: hi=m
        return 3*(1-m)**2*m*y1+3*(1-m)*m*m*y2+m**3
    return f
outX=bez(.16,1,.3,1);outQ=bez(.22,1,.36,1);inX=bez(.7,0,.84,0);inQ=bez(.5,0,.75,0);io=bez(.65,0,.35,1);soft=bez(.4,0,.2,1)
back=bez(.34,1.4,.64,1)
seg=lambda t,a,d:cl((t-a)/d)
lerp=lambda a,b,p:a+(b-a)*p
def spring(t,f=1.6,z=.45):
    if t<=0:return 0.
    w=2*math.pi*f;wd=w*math.sqrt(1-z*z);return 1-math.exp(-z*w*t)*(math.cos(wd*t)+z*w/wd*math.sin(wd*t))
# ---------- images
_c={}
if 'logo' not in OFF:OFF['logo']=(0,0,988,988)
def np2img(a):
    a=a.astype(np.float32);al=a[...,3:4]/255.;o=np.dstack([a[...,:3]*al,a[...,3]]).round().astype(np.uint8).copy(order='C')
    return skia.Image.fromarray(o,colorType=skia.kBGRA_8888_ColorType,alphaType=skia.kPremul_AlphaType,copy=True).withDefaultMipmaps()
def L(n):
    if n not in _c:_c[n]=np2img(cv2.imread(f'{R}/lay/{n}.png',-1))
    return _c[n]
def surf(w,h):return skia.Surface.MakeRasterN32Premul(int(w),int(h))
def cached(key,fn):
    if key not in _c:_c[key]=fn()
    return _c[key]
rng0=np.random.default_rng(5)
def grain_tex():
    n=rng0.normal(0,1,(512,512)).astype(np.float32);f=np.zeros_like(n)
    for s,w in((.8,.5),(2.2,.9),(7,1.1),(20,.8)):
        b=cv2.GaussianBlur(np.tile(n,(3,3)),(0,0),s)[512:1024,512:1024];f+=w*b/b.std()
    gx=cv2.Sobel(np.tile(f,(3,3)),cv2.CV_32F,1,1,ksize=3)[512:1024,512:1024];f=f/f.std()*.75+gx/gx.std()*.22
    v=np.clip(128+f*13,0,255).astype(np.uint8);a=np.dstack([v,v,v,np.full_like(v,255)]).copy(order='C')
    return skia.Image.fromarray(a,colorType=skia.kBGRA_8888_ColorType,copy=True)
def grain_paint(st=1.):
    sh=cached('grain',grain_tex).makeShader(skia.TileMode.kRepeat,skia.TileMode.kRepeat,LIN,skia.Matrix())
    p=skia.Paint(Shader=sh,BlendMode=skia.BlendMode.kSoftLight);p.setAlphaf(st);return p
def paper(c,path,col,col2=None,box=None,edge='#FFE9C6',ew=2.2,sh=18,sa=.5,dy=8,ea=.75,gr=1.,inner=True):
    """یک لایهٔ کاغذ: سایه، گرادیان، بافت، لبهٔ روشن"""
    if sh: c.drawPath(path,skia.Paint(Color4f=C('#02181d',sa),MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle,sh*.5),AntiAlias=True)) if not dy else (c.save(),c.translate(0,dy),c.drawPath(path,skia.Paint(Color4f=C('#02181d',sa),MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle,sh*.5),AntiAlias=True)),c.restore())
    b=box or path.getBounds();b=skia.Rect.MakeLTRB(*b) if isinstance(b,tuple) else b
    p=skia.Paint(AntiAlias=True)
    p.setShader(skia.GradientShader.MakeLinear([(0,b.top()),(0,b.bottom())],[CI(col),CI(col2 or col)]))
    c.drawPath(path,p)
    c.save();c.clipPath(path,skia.ClipOp.kIntersect,True)
    if inner: c.drawPath(path,skia.Paint(Style=skia.Paint.kStroke_Style,StrokeWidth=26,Color4f=C('#02181d',.28),MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle,11),AntiAlias=True))
    c.drawPath(path,grain_paint(gr));c.restore()
    if ew: c.drawPath(path,skia.Paint(Style=skia.Paint.kStroke_Style,StrokeWidth=ew,Color4f=C(edge,ea),AntiAlias=True))
# ---------- lobed arch
def arch(cx,w,ys,ya,n=4,bot=2400,bulge=.60,tip=.55):
    h=ys-ya;pts=[]
    # نقاط تیزی روی منحنی پایه، از چپ تا رأس
    for i in range(n+1):
        th=math.pi-(math.pi/2)*(i/(n+.55))
        pts.append((w*math.cos(th),-h*.93*math.sin(th)))
    P=skia.Path();P.moveTo(cx-w,bot);P.lineTo(cx-w,ys)
    def side(pp,flip):
        for (a,b) in zip(pp[:-1],pp[1:]):
            r=math.hypot(b[0]-a[0],b[1]-a[1])*bulge
            P.arcTo(r,r,0,skia.Path.kSmall_ArcSize,skia.PathDirection.kCW,cx+b[0],ys+b[1])
    side(pts,0)
    a=pts[-1];P.cubicTo(cx+a[0]*.98,ys-h*.985,cx-w*.05,ys-h*.93,cx,ya)
    P.cubicTo(cx+w*.05,ys-h*.93,cx-a[0]*.98,ys-h*.985,cx-a[0],ys+a[1])
    side([(-x,y) for x,y in pts[::-1]],1)
    P.lineTo(cx+w,bot);P.close();return P
# ---------- girih (Hankin on 4.8.8)
def girih(x0,y0,x1,y1,s,ang=66):
    P=skia.Path();a=s*(1+math.sqrt(2))
    def poly(cx,cy,n,rot):
        r=s/(2*math.sin(math.pi/n));v=[(cx+r*math.cos(rot+2*math.pi*i/n),cy+r*math.sin(rot+2*math.pi*i/n)) for i in range(n)]
        E=[]
        for i in range(n):
            A,B=v[i],v[(i+1)%n];m=((A[0]+B[0])/2,(A[1]+B[1])/2);t=math.atan2(B[1]-A[1],B[0]-A[0]);E.append((m,t))
        q=math.radians(ang)
        for i in range(n):
            m1,t1=E[i];m2,t2=E[(i+1)%n]
            d1=(math.cos(t1+q),math.sin(t1+q));d2=(math.cos(t2+math.pi-q),math.sin(t2+math.pi-q))
            den=d1[0]*d2[1]-d1[1]*d2[0]
            if abs(den)<1e-6: continue
            u=((m2[0]-m1[0])*d2[1]-(m2[1]-m1[1])*d2[0])/den
            X=(m1[0]+d1[0]*u,m1[1]+d1[1]*u);P.moveTo(*m1);P.lineTo(*X);P.lineTo(*m2)
    j=0;y=y0
    while y<y1+a:
        x=x0
        while x<x1+a:
            poly(x,y,8,math.pi/8);poly(x+a/2,y+a/2,4,0);x+=a
        y+=a
    return P
def lattice_frame(w,ys,ya,band,s=62,m=160):
    """قاب مشبک طلایی دور دهانهٔ محراب؛ بوم بزرگ‌تر از قاب تا در زوم کم نیاید"""
    SW,SH=W+2*m,H+2*m;S=surf(SW,SH);c=S.getCanvas();c.translate(m,m)
    A=arch(W/2,w,ys,ya);O=arch(W/2,w+band,ys+20,ya-band)
    full=skia.Path().addRect(skia.Rect.MakeLTRB(-m,-m,W+m,SH-m))
    ring=skia.Op(O,A,skia.kDifference_PathOp);out=skia.Op(full,O,skia.kDifference_PathOp)
    g=girih(-m,-m,W+m,SH,s)
    c.save();c.clipPath(skia.Op(full,A,skia.kDifference_PathOp),skia.ClipOp.kIntersect,True)
    c.drawPath(skia.Op(full,A,skia.kDifference_PathOp),skia.Paint(Color4f=C('#0a4a50'),AntiAlias=True))
    for wd,col,dy,bl in((13,'#021a1f',9,7),(12.5,'#8a5a1e',2.2,0),(10.5,'#d9a24a',0,0),(5,'#f6d590',-1.6,0)):
        p=skia.Paint(Style=skia.Paint.kStroke_Style,StrokeWidth=wd,Color4f=C(col,.8 if bl else 1),AntiAlias=True,StrokeJoin=skia.Paint.kRound_Join)
        if bl:p.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle,bl))
        c.save();c.translate(0,dy);c.drawPath(g,p);c.restore()
    c.drawPaint(grain_paint(.9));c.restore()
    # لبه‌های پهن قاب
    for P,wd in((A,20),(O,12)):
        for ww,col,dy,bl in((wd+8,'#021a1f',10,9),(wd,'#93601f',2,0),(wd-4,'#e2ae58',0,0),(wd*.35,'#fff0c4',-wd*.2,0)):
            p=skia.Paint(Style=skia.Paint.kStroke_Style,StrokeWidth=ww,Color4f=C(col,.65 if bl else 1),AntiAlias=True)
            if bl:p.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle,bl))
            c.save();c.translate(0,dy);c.drawPath(P,p);c.restore()
    return S.makeImageSnapshot().withDefaultMipmaps(),m
def fan(n,cols,w0,dw,ys0,dys,ya0,dya,key,edge='#e8c27a'):
    """طاق‌های تودرتوی فیروزه‌ای، هر کدام لایهٔ جدا"""
    def mk(i):
        m=120;S=surf(W+2*m,H+2*m);c=S.getCanvas();c.translate(m,m)
        A=arch(W/2,w0-dw*i,ys0+dys*i,ya0+dya*i);full=skia.Path().addRect(skia.Rect.MakeLTRB(-m,-m,W+m,H+m))
        paper(c,skia.Op(full,A,skia.kDifference_PathOp),cols[i][0],cols[i][1],box=(0,ya0-100,W,ys0+500),edge=edge,ea=.55,ew=2.4,sh=34,sa=.55,dy=12)
        return S.makeImageSnapshot().withDefaultMipmaps(),m
    return [cached(f'{key}{i}',lambda i=i:mk(i)) for i in range(n)]
# ---------- light sprites
def glow_img(key,col,pw=2.2,n=512):
    def f():
        y,x=np.mgrid[0:n,0:n];r=np.hypot(x-n/2+.5,y-n/2+.5)/(n/2);v=np.clip(1-r,0,1)**pw
        h=[int(col[i:i+2],16) for i in(1,3,5)];return np2img(np.dstack([np.full_like(v,h[2]),np.full_like(v,h[1]),np.full_like(v,h[0]),v*255]))
    return cached('gl'+key,f)
def star_img():
    def f():
        n=512;y,x=np.mgrid[0:n,0:n];X=(x-n/2+.5)/(n/2);Y=(y-n/2+.5)/(n/2);r=np.hypot(X,Y);v=np.clip(1-r,0,1)**5*1.2+.0
        for a,k in((0,1),(math.pi/2,1),(math.pi/4,.45),(3*math.pi/4,.45)):
            u=X*math.cos(a)+Y*math.sin(a);w=-X*math.sin(a)+Y*math.cos(a);v+=k*np.exp(-(w/(.018*(1-np.clip(abs(u),0,1))+.002))**2)*np.clip(1-abs(u)/k,0,1)**2
        v=np.clip(v,0,1)*np.clip((1-r)*6,0,1);o=np.ones_like(v)*255;return np2img(np.dstack([190*o/255,232*o/255,o,v*255]))
    return cached('star',f)
def rays_img(seed=3,n=1024,k=26):
    def f():
        r_=np.random.default_rng(seed);y,x=np.mgrid[0:n,0:n];X=(x-n/2)/(n/2);Y=(y-n/2)/(n/2);r=np.hypot(X,Y);t=np.arctan2(Y,X);v=np.zeros_like(r)
        for _ in range(k):
            a=r_.uniform(-math.pi,math.pi);w=r_.uniform(.015,.07);d=np.angle(np.exp(1j*(t-a)));v+=r_.uniform(.3,1)*np.exp(-(d/w)**2)
        v=np.clip(v,0,1.3)/1.3*np.clip(1-r,0,1)**1.3*np.clip(r*7,0,1);o=np.ones_like(v);return np2img(np.dstack([150*o,215*o,255*o,v*255]))
    return cached(f'rays{seed}',f)
def spr(c,img,x,y,sz,a=1.,rot=0.,mode=skia.BlendMode.kScreen,sy=1.):
    if a<=.002 or sz<=.5:return
    p=skia.Paint(BlendMode=mode);p.setAlphaf(cl(a));c.save();c.translate(x,y);c.rotate(rot);c.scale(sz/img.width(),sz*sy/img.height());c.drawImage(img,-img.width()/2,-img.height()/2,LIN,p);c.restore()
def glow(c,x,y,r,a=1.,k='warm',sy=1.):
    spr(c,glow_img(k,{'warm':'#ffc45e','white':'#fff3d2','teal':'#46d6cf'}[k],2.4 if k!='white' else 3.2),x,y,2*r,a,sy=sy)
# ---------- flower of life
def flower(c,x,y,r,p,a=1.,rot=0,lw=4.,rings=2,glw=True):
    """خط‌های طلایی گل حیات که کشیده می‌شوند؛ p از ۰ تا ۱"""
    if a<=0 or p<=0:return
    ctr=[(0,0,0)]
    for k in range(1,rings+1):
        for i in range(6):
            for j in range(k):
                a0=math.pi/3*i-math.pi/2;a1=a0+math.pi*2/3;ctr.append((r*(k*math.cos(a0)+j*math.cos(a1)),r*(k*math.sin(a0)+j*math.sin(a1)),k))
    c.save();c.translate(x,y);c.rotate(rot);n=len(ctr)
    for i,(cx,cy,k) in enumerate(ctr):
        q=outQ(cl((p*(1+.9)-.9*i/n)/1.))
        if q<=0:continue
        P=skia.Path();P.addArc(skia.Rect.MakeLTRB(cx-r,cy-r,cx+r,cy+r),-90+i*37,359.9*q)
        al=a*(1-.18*k)
        c.save();c.translate(0,4);c.drawPath(P,skia.Paint(Style=skia.Paint.kStroke_Style,StrokeWidth=lw*1.2,Color4f=C('#02181d',.45*al),AntiAlias=True,MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle,3)));c.restore()
        if glw:c.drawPath(P,skia.Paint(Style=skia.Paint.kStroke_Style,StrokeWidth=lw*3.4,Color4f=C('#ffb84a',.30*al),AntiAlias=True,MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle,lw*2),BlendMode=skia.BlendMode.kScreen))
        c.drawPath(P,skia.Paint(Style=skia.Paint.kStroke_Style,StrokeWidth=lw,Color4f=C('#f0bd62',al),AntiAlias=True))
        c.drawPath(P,skia.Paint(Style=skia.Paint.kStroke_Style,StrokeWidth=lw*.35,Color4f=C('#fff3cf',al),AntiAlias=True))
    c.restore()
# ---------- camera / layer
class Cam:
    def __init__(s,x=0,y=0,z=1.,px=W/2,py=1050,roll=0):s.x,s.y,s.z,s.px,s.py,s.roll=x,y,z,px,py,roll
    def ap(s,c,d):
        k=1+(s.z-1)*d;c.translate(s.px,s.py);c.rotate(s.roll*min(d,1.2));c.scale(k,k);c.translate(-s.px-s.x*d,-s.py-s.y*d)
def lay(c,cam,name,ox,oy,s,d,a=1.,filt=None,dy=0,dx=0,rot=0,piv=None,shadow=0,img=None,off=None,sx=1,mask=None,mode=None):
    """ox,oy = جای مبدأ تصویر منبع روی صفحه؛ s = بزرگ‌نمایی منبع"""
    if a<=0:return
    I=img or L(name);o=off or OFF[name];c.save();cam.ap(c,d);c.translate(ox+dx+o[0]*s,oy+dy+o[1]*s)
    if rot or sx!=1:
        pv=piv or ((o[2]-o[0])*s/2,(o[3]-o[1])*s);c.translate(*pv);c.rotate(rot);c.scale(sx,1);c.translate(-pv[0],-pv[1])
    k=s*(o[2]-o[0])/I.width();c.scale(k,k)
    p=skia.Paint();p.setAlphaf(cl(a))
    if mode is not None:p.setBlendMode(mode)
    if filt is not None:p.setColorFilter(filt)
    if shadow:p.setImageFilter(skia.ImageFilters.DropShadow(0,shadow*.45/k,shadow*.5/k,shadow*.5/k,CI('#02181d',.6)))
    c.drawImage(I,0,0,LIN,p);c.restore()
def cm(r=1,g=1,b=1,sat=1.,add=(0,0,0)):
    lr,lg,lb=.2126,.7152,.0722;m=[]
    for i,(k,ad) in enumerate(zip((r,g,b),add)):
        row=[(1-sat)*lr*k,(1-sat)*lg*k,(1-sat)*lb*k];row[i]+=sat*k;m+=row+[0,ad]
    return skia.ColorFilters.Matrix(m+[0,0,0,1,0])
def night(p):  # p=0 شب، 1 روشن
    return cm(lerp(.20,1,p),lerp(.36,1,p),lerp(.46,1,p),lerp(.55,1,p),(0,lerp(.01,0,p),lerp(.02,0,p)))
def lit(c,cam,draw,x,y,r,d,nf=0.):
    """لایه در شب است و دایرهٔ نور آن را روشن می‌کند"""
    if r>2600:draw(c,None);return
    draw(c,night(nf))
    if r<=2:return
    c.saveLayer();draw(c,None);c.save();cam.ap(c,d)
    p=skia.Paint(BlendMode=skia.BlendMode.kDstIn);p.setShader(skia.GradientShader.MakeRadial((x,y),r,[0xFFFFFFFF,0xFFFFFFFF,0x00FFFFFF],[0,.55,1]));c.drawPaint(p);c.restore();c.restore()
# ---------- sky, stars, dust
def sky(c,top='#052830',mid='#0b4a54',hor='#e8a24a',hy=1000,warm=.6):
    c.drawPaint(skia.Paint(Shader=skia.GradientShader.MakeLinear([(0,0),(0,H)],[CI(top),CI(mid),CI(mid)],[0,.5,1])));c.drawPaint(grain_paint(.8))
_r=np.random.default_rng(11);ST=[(_r.uniform(-60,W+60),_r.uniform(-60,1150),_r.uniform(.4,1)**2.2,_r.uniform(0,6.28),_r.uniform(.6,1.7)) for _ in range(120)]
def stars(c,cam,t,a=1.,d=.25,big=True):
    c.save();cam.ap(c,d);I=star_img()
    for i,(x,y,s,ph,sp) in enumerate(ST):
        tw=.62+.38*math.sin(t*sp*2.1+ph);spr(c,I,x,y,(14+(62*s if big and i%7==0 else 20*s)),a*tw*(.35+.6*s))
    c.restore()
def dust(c,t,a=1.,n=46,seed=1,up=26,area=(0,350,W,H),sz=1.):
    r=np.random.default_rng(seed);x0,y0,x1,y1=area;g=glow_img('warm','#ffc45e',2.4)
    for _ in range(n):
        x,y,s,ph,v,dp=r.uniform(x0,x1),r.uniform(y0,y1),r.uniform(.3,1),r.uniform(0,6.28),r.uniform(.5,1.4),r.uniform(0,1)
        yy=y0+(y-y0-t*up*v)%(y1-y0);xx=x+math.sin(t*.7*v+ph)*26;f=math.sin(math.pi*(yy-y0)/(y1-y0))
        q=(5+9*s) if dp<.88 else 26+46*s
        spr(c,g,xx,yy,q*sz*1.6,a*f*(.95 if dp<.88 else .22)*(.6+.4*math.sin(t*2.3*v+ph)))
# ---------- text
def word_img(w,wt,sz,cols=('#FFF6E4','#F6DDB4'),glowc=None,sh=True):
    def f():
        ft=ImageFont.truetype(FD%wt,sz,layout_engine=ImageFont.Layout.RAQM);b=ft.getbbox(w,direction='rtl',language='fa');adv=ft.getlength(w,direction='rtl',language='fa')
        pd=44;asc,desc=ft.getmetrics();iw=int(max(adv,b[2]-min(b[0],0)))+2*pd;ih=asc+desc+2*pd
        m=Image.new('L',(iw,ih),0);ImageDraw.Draw(m).text((pd-min(b[0],0)*0,pd),w,font=ft,fill=255,direction='rtl',language='fa');m=np.asarray(m).astype(np.float32)/255
        h=lambda c:np.array([int(c[i:i+2],16) for i in(5,3,1)],np.float32);g=np.clip((np.arange(ih)-pd-asc*.25)/(asc*.85),0,1)[:,None,None]
        col=np.broadcast_to(h(cols[0])*(1-g)+h(cols[1])*g,(ih,iw,3)).copy()
        hi=np.clip(m-np.roll(m,2,0),0,1);col+=(255-col)*hi[...,None]*.8
        out=np.zeros((ih,iw,4),np.float32)
        def over(c_,a):
            a=a[...,None];pa=out[...,3:4];na=a+pa*(1-a);out[...,:3]=np.where(na>0,(c_*a+out[...,:3]*pa*(1-a))/np.maximum(na,1e-6),0);out[...,3:4]=na
        s1=cv2.GaussianBlur(np.roll(m,5,0),(0,0),7);s2=cv2.GaussianBlur(np.roll(m,2,0),(0,0),2.2)
        over(h('#01161b'),np.clip(s1*1.05,0,.8));over(h('#01161b'),np.clip(s2*.8,0,.7))
        if glowc:over(h(glowc),np.clip(cv2.GaussianBlur(m,(0,0),14)*.75,0,.6))
        over(col,m);out[...,3]*=255
        return np2img(out),adv,pd,asc
    return cached(f'w{w}|{wt}|{sz}|{cols}|{glowc}',f)
GOLD=('#FFE7A8','#EBA93F')
def layout(words,y0,size=78,maxw=900,lh=1.42,cx=W/2,hot=()):
    """words:[(متن, زمان)]؛ کلمه‌های hot طلایی و سنگین"""
    sp=size*.27;items=[]
    for i,(w,t) in enumerate(words):
        h=i in hot;im=word_img(w,'BL' if h else 'SB',int(size*(1.22 if h else 1)),GOLD if h else ('#FFF6E4','#F6DDB4'),'#ff9a2a' if h else None);items.append((im,t,h))
    lines=[[]];cw=0
    for it in items:
        a=it[0][1]
        if lines[-1] and cw+sp+a>maxw:lines.append([]);cw=0
        cw+=a+(sp if lines[-1] else 0);lines[-1].append(it)
    if len(lines)>2:return layout(words,y0,size-3,maxw,lh,cx,hot)
    # توازن دو خط
    if len(lines)==2:
        best=None;flat=[i for l in lines for i in l];ws=[i[0][1] for i in flat]
        for k in range(1,len(flat)):
            a=sum(ws[:k])+sp*(k-1);b=sum(ws[k:])+sp*(len(flat)-k-1)
            if max(a,b)<=maxw and (best is None or max(a,b)<best[0]):best=(max(a,b),k)
        if best:lines=[flat[:best[1]],flat[best[1]:]]
    out=[]
    H_=len(lines)*size*lh;y=y0-H_/2+size
    for l in lines:
        tw=sum(i[0][1] for i in l)+sp*(len(l)-1);x=cx+tw/2
        for (im,adv,pd,asc),t,h in l:
            x-=adv;out.append((im,x-pd,y-asc-pd,t,adv,h));x-=sp
        y+=size*lh
    return out
def text(c,lay_,t,tout,dur=.42):
    q=inQ(seg(t,tout,.2))
    if q>=1:return
    for im,x,y,tw,adv,h in lay_:
        p=seg(t,tw-.06,dur+(.14 if h else 0))
        if p<=0:continue
        e=outX(p);b=(1-e)*16+q*12;a=cl(p*2.6)*(1-q)
        P=skia.Paint();P.setAlphaf(a)
        if b>.4:P.setImageFilter(skia.ImageFilters.Blur(b,b*.7))
        c.save();cx,cy=x+im.width()/2,y+im.height()/2
        k=lerp(.86,1,back(p)) if h else lerp(.95,1,e)
        c.translate(cx+(1-e)*26,cy+(1-e)*20-q*16);c.scale(k,k);c.translate(-im.width()/2,-im.height()/2);c.drawImage(im,0,0,LIN,P);c.restore()
        if h:
            s=seg(t,tw+.05,.7)
            if 0<s<1:spr(c,star_img(),x+44+adv*(1-soft(s)),cy-14,150*math.sin(math.pi*s),.9*math.sin(math.pi*s),rot=s*50)
# ---------- post
VG=None
def post(a,t,bloom=.42,grade=True):
    global VG
    f=a[...,:3].astype(np.float32)
    s=cv2.resize(f,(W//4,H//4),interpolation=cv2.INTER_AREA);l=s.max(2,keepdims=True);s=s*np.clip((l-190)/65,0,1)
    b=cv2.GaussianBlur(s,(0,0),7)*.55+cv2.GaussianBlur(s,(0,0),26)*.6;b=cv2.resize(b,(W,H),interpolation=cv2.INTER_LINEAR)
    f=255-(255-f)*(255-b*bloom)/255
    if VG is None:
        y,x=np.mgrid[0:H,0:W].astype(np.float32);r=np.hypot((x-W/2)/(W*.78),(y-H/2)/(H*.62));VG=np.clip(1-.42*np.clip(r-.55,0,1)**1.6,0,1)[...,None]
    f*=VG
    x=np.clip(f/255,0,1);x=x+.055*np.sin((x-.5)*2*math.pi)*(-1)*(-1)*(x*(1-x)*4)  # کنتراست ملایم
    x[...,0]*=.985;return np.clip(x*255,0,255).astype(np.uint8)
