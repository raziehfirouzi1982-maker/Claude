"""کامپوزیت نهایی: کاور زنده، اصلاح رنگ، زیرنویس کلمه‌به‌کلمه با نوار گلیم، لوگو."""
import sys,os,json,math,numpy as np,cv2,skia
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../scene'))
W,H=1080,1920; N0=1.4
AS=os.environ.get('ASSETS','/home/user/w'); INP='/mnt/project-files/ashayer-motion/input'
VZ=f'{AS}/vz/package/fonts/ttf/Vazirmatn-'
AL=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../audio/narration-words.json')))
TW=[(p['a'],p['b'],[w[1] for w in p['words']]) for p in AL]
cl=lambda x:max(0.,min(1.,x))
def seg(t,a,b,e='io'):
    x=cl((t-a)/(b-a))
    if e=='io': return x*x*x*(x*(6*x-15)+10)
    if e=='out': return 1-(1-x)**4
    if e=='expo': return 1-2**(-10*x) if x<1 else 1.
    if e=='in': return x**3
    if e=='back': c=1.9; return 1+(c+1)*(x-1)**3+c*(x-1)**2
lerp=lambda a,b,p:a+(b-a)*p
# ---------- حروف‌چینی ----------
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
class SkPen(BasePen):
    def __init__(s,gs,p): super().__init__(gs); s.p=p
    def _moveTo(s,a): s.p.moveTo(*a)
    def _lineTo(s,a): s.p.lineTo(*a)
    def _curveToOne(s,a,b,c): s.p.cubicTo(*a,*b,*c)
    def _qCurveToOne(s,a,b): s.p.quadTo(*a,*b)
    def _closePath(s): s.p.close()
_F={};_C={}
def shape(txt,size,wt='ExtraBold'):
    k=(txt,size,wt)
    if k in _C: return _C[k]
    if wt not in _F: _F[wt]=(hb.Font(hb.Face(hb.Blob.from_file_path(VZ+wt+'.ttf'))),TTFont(VZ+wt+'.ttf'))
    f,tt=_F[wt]; up=f.face.upem; b=hb.Buffer(); b.add_str(txt); b.guess_segment_properties(); b.direction='ltr' if all(ch in '۰۱۲۳۴۵۶۷۸۹' for ch in txt) else 'rtl'; hb.shape(f,b); gs=tt.getGlyphSet(); od=tt.getGlyphOrder(); P=skia.Path(); x=0
    for i,p in zip(b.glyph_infos,b.glyph_positions):
        q=skia.Path(); gs[od[i.codepoint]].draw(SkPen(gs,q)); q.setFillType(skia.PathFillType.kWinding); q.transform(skia.Matrix().setTranslate(x+p.x_offset,p.y_offset)); P.addPath(q); x+=p.x_advance
    P.setFillType(skia.PathFillType.kWinding); P.transform(skia.Matrix().setScale(size/up,-size/up)); _C[k]=(P,x*size/up); return _C[k]
C4=lambda h,a=1.:skia.Color4f(int(h[1:3],16)/255,int(h[3:5],16)/255,int(h[5:7],16)/255,a)
def draw_word(cv,P,x,y,w,size,t,t0,t1,col='#FFFDF6',shadow=.6,sc='#14234A',din=.36):
    """x=لبهٔ راست، y=خط کرسی. ورود با تاری و پرش نرم، خروج سریع‌تر"""
    p=seg(t,t0-.05,t0-.05+din,'expo'); o=seg(t,t1,t1+.2,'in')
    if p<=0 or o>=1: return
    b=(1-p)*13+o*9; ov=1+.10*math.sin(math.pi*cl((t-t0)/.42))*(1-cl((t-t0)/.42)); s=(.86+.14*p)*ov
    cv.save(); cx=x-w/2; cy=y-size*.3; cv.translate(cx,cy+(1-p)*26-o*20); cv.scale(s,s); cv.translate(-w/2,size*.3)
    if shadow:
        pt=skia.Paint(AntiAlias=True,Color4f=C4(sc,shadow*p*(1-o)),MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle,size*.16)); cv.save(); cv.translate(0,size*.05); cv.drawPath(P,pt); cv.restore()
    pt=skia.Paint(AntiAlias=True,Color4f=C4(col,p*(1-o)))
    if b>.4: pt.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle,b*.6))
    cv.drawPath(P,pt); cv.restore()
def ribbon(cv,cx,cy,w,h,t,t0,t1,base='#B2331F',edge='#FFB52E',stages=None):
    """نوار گلیم که از راست باز می‌شود؛ لبه‌های پله‌ای و حاشیهٔ زیگزاگ"""
    # stages: (سهم باز شدن، زمان کلمه)؛ نوار با هر کلمه به اندازهٔ همان کلمه بلند می‌شود، پس جای خالی نمی‌ماند
    p=seg(t,t0-.16,t0+.34,'expo') if not stages else sum((f-(stages[k-1][0] if k else 0))*seg(t,tk-.16,tk+.34 if not k else tk+.22,'expo') for k,(f,tk) in enumerate(stages)); o=seg(t,t1,t1+.24,'in')
    if p<=0 or o>=1: return cx+w/2
    L=cx-w/2;R=cx+w/2; x0=lerp(R,L,p); x1=lerp(R,L,o); cv.save(); tilt=(1-min(1,seg(t,t0-.16,t0+.34,'expo')))*-5; cv.rotate(tilt,R,cy)
    cv.clipRect(skia.Rect.MakeLTRB(x0-14,cy-h,x1+14,cy+h),skia.ClipOp.kIntersect,True)
    pa=skia.Path(); st=h/6; pts=[]
    zz=[0,1,2,3,2,1]
    for i in range(7): pts.append((x1+ (zz[i%6]*4-6 if i<6 else -6),cy-h/2+i*st))
    q=[]
    for i in range(6): q+=[(x1+[0,5,10,10,5,0][i],cy-h/2+i*st),(x1+[0,5,10,10,5,0][i],cy-h/2+(i+1)*st)]
    l=[]
    for i in range(6)[::-1]: l+=[(x0-[0,5,10,10,5,0][i],cy-h/2+(i+1)*st),(x0-[0,5,10,10,5,0][i],cy-h/2+i*st)]
    pa.addPoly([skia.Point(*z) for z in q+l],True)
    cv.drawPath(pa,skia.Paint(AntiAlias=True,Color4f=C4('#0E1A3A',.42),MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle,14)))
    cv.drawPath(pa,skia.Paint(AntiAlias=True,Color4f=C4(base))); cv.clipPath(pa,doAntiAlias=True)
    # تار و پود ریز
    for i in range(int(h/4)): cv.drawRect(skia.Rect.MakeXYWH(x0-20,cy-h/2+i*4,x1-x0+40,1.6),skia.Paint(Color4f=C4('#000000',.07+.05*((i*7)%3))))
    s=13
    for yy,sg in ((cy-h/2+4,1),(cy+h/2-4,-1)):
        k=0;x=R
        while x>L-30:
            tri=skia.Path(); tri.addPoly([skia.Point(x,yy),skia.Point(x-s,yy+sg*s*.8),skia.Point(x-2*s,yy)],True); cv.drawPath(tri,skia.Paint(AntiAlias=True,Color4f=C4(edge if k%2==0 else '#F3E7CC'))); x-=2*s;k+=1
    cv.restore(); return x1
# هر سطر: (اندازه، وزن، نوار؟، [(کلمه، زمان نریشن)])
def T(i,j): return TW[i][2][j]
CAP=[
 (2.5,3.2,[(60,'ExtraBold',0,[('عشایر،',1.36),('همواره',1.44),('در',T(1,1)),('مسیرِ',T(1,2))]),(112,'Black',1,[('کوچ‌اند',T(1,3))])]),
 (4.7,5.52,[(64,'ExtraBold',0,[('و',T(2,0)),('بخشِ',T(2,1)),('بزرگی',T(2,2)),('از',T(2,3))]),(92,'Black',0,[('زندگیِ',T(2,4)),('خود',T(2,5)),('را',T(2,6))])]),
 (7.1,8.98,[(108,'Black',1,[('همراهِ',T(3,0)),('گلّه',T(3,1))]),(64,'ExtraBold',0,[('در',T(4,0)),('دلِ',T(4,1)),('صحرا',T(4,2)),('می‌گذرانند',T(4,3))])]),
 (10.8,11.66,[(64,'ExtraBold',0,[('چنین',T(5,0)),('زندگی‌ای',T(5,1)),('به',T(5,2))]),(92,'Black',0,[('منبعِ',T(5,3)),('برقی',T(5,4))])]),
 (17,18.55,[(60,'ExtraBold',0,[('مجموعهٔ',T(7,0)),('جدیدِ',T(7,1))]),(104,'Black',1,[('برقِ',T(7,2)),('خورشیدی',T(7,3))]),(60,'ExtraBold',0,[('قابلِ',T(7,4)),('حمل',T(7,5))])]),
 (20.2,21.62,[(66,'ExtraBold',0,[('شاملِ',T(8,0)),('دستگاهِ',T(8,1)),('مرکزیِ',T(8,2))]),(124,'Black',1,[('مدلِ',T(8,3)),('۴۰',T(8,4)),('وات',T(8,5))])]),
 (23.2,24.15,[(66,'ExtraBold',0,[('و',21.91),('صفحهٔ',T(8,7)),('خورشیدیِ',T(8,8))]),(128,'Black',1,[('تاشو',T(8,9))])]),
 (25.7,26.72,[(80,'Black',0,[('صفحهٔ',T(9,0)),('خورشیدی',T(9,1))]),(80,'Black',0,[('و',25.55),('دستگاهِ',T(9,3)),('مرکزی',T(9,4))])]),
 (28.4,29.72,[(60,'ExtraBold',0,[('هر',27.14),('کدام',27.36)]),(100,'Black',1,[('کیفِ',T(9,7)),('برزنتیِ',T(9,8))]),(60,'ExtraBold',0,[('مخصوصِ',T(9,9)),('خود',T(9,10)),('را',T(9,11)),('دارند',T(9,12))])]),
 (31.5,32.0,[(66,'ExtraBold',0,[('تا',T(10,0)),('به‌آسانی',T(10,1))]),(118,'Black',1,[('حمل',T(10,2)),('شوند',T(10,3))])]),
 (33.4,34.25,[(66,'ExtraBold',0,[('و',32.16),('کمترین',32.25)]),(96,'Black',0,[('فضا',T(10,6)),('را',T(10,7))]),(66,'ExtraBold',0,[('اشغال',T(10,8)),('کنند',T(10,9))])]),
 (36,36.08,[(66,'ExtraBold',0,[('و',T(11,0)),('با',T(11,1)),('فرا',T(11,2)),('رسیدنِ',T(11,3))]),(136,'Black',1,[('شب',T(11,4))])]),
 (37.7,40.28,[(66,'ExtraBold',0,[('دستگاهِ',T(12,0)),('مرکزی،',T(12,1))]),(108,'Black',1,[('روشناییِ',37.94),('چادر',T(12,3))]),(66,'Black',0,[('را',T(12,4)),('نیز',T(12,5)),('تأمین',T(12,6)),('می‌کند',T(12,7))])]),
]
FA='۰۱۲۳۴۵۶۷۸۹'; fa=lambda n:''.join(FA[int(c)] for c in str(n))
def captions(cv,t):
    for _,n1,lines in CAP:
        t1=n1+N0; first=lines[0][3][0][1]+N0
        if t<first-.4 or t>t1+.4: continue
        y=238
        for li,(sz,wt,rb,ws) in enumerate(lines):
            lh=sz*1.42 if not rb else sz*1.72; base=y+lh*(.70 if not rb else .69); items=[]
            for w,tw in ws:
                txt=w
                if w[0]=='#': txt=fa(int(round(40*seg(t,tw+N0-.05,tw+N0+.6,'out'))))
                P,wd=shape(txt,sz,wt); 
                if w[0]=='#': wd=max(wd,shape(w[1:],sz,wt)[1])
                items.append((P,wd,tw+N0))
            gap=sz*.27; tot=sum(i[1] for i in items)+gap*(len(items)-1); x=W/2+tot/2; te=t1+.03*li
            cv.save()
            if rb:
                full=tot+sz*.95; acc=0; sg=[]
                for _,wd,tw in items: acc+=wd+gap; sg.append((min(1,(sz*.95+acc-gap)/full),tw))
                xr=ribbon(cv,W/2,base-sz*.30,full,sz*1.54,t,items[0][2],te,stages=sg); cv.clipRect(skia.Rect.MakeLTRB(0,0,xr+4,H),skia.ClipOp.kIntersect,True)
            for P,wd,tw in items: draw_word(cv,P,x,base,wd,sz,t,tw,te+(.08 if rb else 0),shadow=.0 if rb else .62); x-=wd+gap
            cv.restore()
            y+=lh+6
# ---------- کاور ----------
COVER=None
def cover_init():
    global COVER,LAMP,COVD
    im=cv2.imread(f'{AS}/cover_fixed.png').astype(np.float32)/255; COVER=im; h,w=im.shape[:2]
    m=np.zeros((h,w),np.float32); q=(np.array([[402,1224],[708,1244],[708,1304],[402,1284]])*1.344).astype(np.int32); cv2.fillPoly(m,[q],1.); LAMP=cv2.GaussianBlur(m,(0,0),5); g1=cv2.GaussianBlur(m,(0,0),70); g2=cv2.GaussianBlur(m,(0,0),190)
    LAMP=LAMP[...,None]; COVD=np.clip(g1/g1.max()*.55+g2/g2.max()*.35,0,1)[...,None]
def cover(t):
    f=0 if t<.12 else .7 if t<.17 else .1 if t<.23 else .9 if t<.28 else .45 if t<.32 else 1.; f*=1+.22*math.exp(-max(0,t-.32)*4)*(t>.32)
    im=COVER*(1-LAMP*(1-(.16+.84*min(f,1)))) + COVD*np.array([.20,.48,.80])*(f-1*.35)*.36
    im=im*(.80+.20*min(f,1.1)); h,w=im.shape[:2]
    z=1+.055*seg(t,0,2.2,'out')+3.1*seg(t,1.72,2.75,'in'); a=seg(t,1.55,2.5); fx=lerp(w/2,w*.50,a); fy=lerp(h/2,h*.83,a); cw=w/z; ch=h/z; ax=min(max(fx-cw/2,0),w-cw); ay=min(max(fy-ch/2,0),h-ch)
    M=np.array([[W/cw,0,-ax*W/cw],[0,H/ch,-ay*H/ch]],np.float32); return np.clip(cv2.warpAffine(im,M,(W,H),flags=cv2.INTER_CUBIC if z>1 else cv2.INTER_AREA),0,1)
_K=None
def knots_mix(a,b,t):
    """گره‌به‌گره از عکس به جهان بافته"""
    global _K
    s=20
    if _K is None:
        gy,gx=np.mgrid[0:H//s+1,0:W//s+1]; r=np.hypot((gx*s-W/2)/W,(gy*s-H*.6)/H*1.3); _K=(r/r.max()*.72+.28*np.random.default_rng(1).random(gx.shape)).astype(np.float32)
    p=seg(t,2.12,2.72)*1.08; m=cv2.resize((_K<p).astype(np.float32),((W//s+1)*s,(H//s+1)*s),interpolation=cv2.INTER_NEAREST)[:H,:W]; e=cv2.resize(((_K<p)&(_K>p-.07)).astype(np.float32),((W//s+1)*s,(H//s+1)*s),interpolation=cv2.INTER_NEAREST)[:H,:W]
    yy,xx=np.mgrid[0:H,0:W]; bev=.82+.30*np.exp(-(((xx%s)/s-.45)**2+((yy%s)/s-.4)**2)*7); m=m[...,None]; o=a*(1-m)+b*m; return np.clip(o*(1-e[...,None])+o*e[...,None]*(bev[...,None]*1.12),0,1)
def grade(im,t):
    """اصلاح رنگ: کنتراست نرم، زنده‌تر، سایهٔ سرد و روشنای گرم، درخشش و وینیت"""
    night=seg(t,36.4,37.6)*(1-seg(t,41.9,42.6)); fin=seg(t,42.3,43.2)
    x=np.clip(im*(1.02+.10*night-.03*fin),0,1); x=x+ (x*x*(3-2*x)-x)*.36*(1-.35*night)*(1-.3*fin)
    l=x@np.array([.114,.587,.299],np.float32); l=l[...,None]; x=l+(x-l)*(1.17+.06*night)
    x=x+ (1-l)*np.array([.016,.004,-.008])*(1-.5*fin) + l*np.array([-.018,.004,.020])
    s=cv2.resize(np.clip(x-.80,0,1),(W//4,H//4),interpolation=cv2.INTER_AREA); g=cv2.resize(cv2.GaussianBlur(s,(0,0),14)+.6*cv2.GaussianBlur(s,(0,0),40),(W,H)); x=x+g*(.40+.45*night)*(1-.8*fin)
    yy,xx=np.mgrid[0:H,0:W]; v=1-.20*(1-.75*fin)*np.clip(((xx/W-.5)**2*1.5+(yy/H-.5)**2*1.35)*2.1-.25,0,1); return np.clip(x*v[...,None].astype(np.float32),0,1)
# ---------- لوگو ----------
LG=json.load(open(f'{AS}/m/rasama/logo/parts/logo.json')); LI={k:skia.Image.open(f'{AS}/m/rasama/logo/parts/{k}.png') for k in LG}
LS=.56; LX=W/2-641*LS; LY=232-329*LS
def logo(cv,t,sky=None):
    if t<42.5: return
    so=skia.SamplingOptions(skia.CubicResampler.Mitchell())
    def part(k,dx=0,dy=0,a=1,s=1,r=0):
        x,y,w,h=LG[k]; cv.save(); cv.translate(LX+(x+w/2)*LS+dx,LY+(y+h/2)*LS+dy); cv.rotate(r); cv.scale(LS*s,LS*s); cv.drawImageRect(LI[k],skia.Rect.MakeXYWH(-w/2,-h/2,w,h),so,skia.Paint(AntiAlias=True,Alphaf=cl(a))); cv.restore()
    pul=1+.06*math.exp(-((t-47.95)/.22)**2)
    # خورشید از پشت تپه‌ها بالا می‌آید
    p=seg(t,42.75,43.75,'back'); part('sun',0,(1-p)*620,cl((t-42.75)/.12),lerp(1.9,1,seg(t,42.9,43.8))*pul,(1-seg(t,42.7,44.6,'out'))*-240+4*math.sin(max(0,t-44.6)*.8)*seg(t,44.6,46))
    for i,k in enumerate(('u2','l2','u3','l3','u1','l1','u0','l0')):
        t0=43.28+.075*i; p=seg(t,t0,t0+.6,'expo'); sg=1 if k[1]=='3' else -1; an=.0; part(k,sg*(1-p)*520,(1-p)*(-70 if k[0]=='u' else 70),cl((t-t0)/.14),1)
    for k,tw in (('w_rahvar',T(13,2)),('w_samane',T(13,3)),('w_arman',T(13,4))):
        t0=tw+N0; p=seg(t,t0-.05,t0+.45,'expo'); bump=0
        for tb in ((T(15,0),T(15,1),T(15,2))[('w_rahvar','w_samane','w_arman').index(k)]+N0,): bump=.07*math.exp(-((t-tb-.12)/.13)**2)
        part(k,0,(1-p)*34,p,.9+.1*p+bump)
def ending(cv,t):
    NV='#2E2D79'; y0=LY+953*LS
    for w,tw,xo in (('ساختِ',T(13,0),0),('شرکتِ',T(13,1),1)): pass
    P1,w1=shape('ساختِ',52,'Bold');P2,w2=shape('شرکتِ',52,'Bold'); tot=w1+w2+14; 
    # سی ماه ضمانت
    te=49.62; items=[('#۳۰',T(14,1)),('ماه',T(14,2))]; sz=88; ps=[]
    if 45<t<te+.4:
        n=fa(int(round(30*seg(t,45.35,46.0,'out')))); A=shape(n,sz,'Black'); B=shape('ماه',sz,'Black'); wa=shape('۳۰',sz,'Black')[1]; Z=[shape(x,58,'ExtraBold') for x in ('ضمانتِ','معتبر')]
        rw=wa+B[1]+22; zw=Z[0][1]+Z[1][1]+15; tot=rw+70+26+zw; x=W/2+tot/2; cy=y0+84
        ribbon(cv,x-(rw+70)/2,cy,rw+70,sz*1.28,t,45.44,te); draw_word(cv,A[0],x-35,cy+sz*.30,wa,sz,t,45.44,te-.05,shadow=0); draw_word(cv,B[0],x-35-wa-22,cy+sz*.30,B[1],sz,t,T(14,2)+N0,te-.05,shadow=0)
        x-=rw+70+26
        for z,tw in zip(Z,(T(14,3),T(14,4))): draw_word(cv,z[0],x,cy+20,z[1],58,t,tw+N0,te,col=NV,shadow=0); x-=z[1]+15
    if t>49.7:
        sz=92; Q=[(shape(x,sz,'Black'),tw+N0) for x,tw in (('برق،',T(16,0)),('همیشه',T(16,1)),('همراه',T(16,2)))]; tot=sum(q[0][1] for q in Q)+24+66; x=W/2+tot/2; cy=y0+86
        for i,((P,w),tw) in enumerate(Q):
            if i==2: ribbon(cv,x-w/2,cy,w+64,sz*1.40,t,tw,99); draw_word(cv,P,x,cy+sz*.30,w,sz,t,tw,99,shadow=0)
            else: draw_word(cv,P,x,cy+sz*.30,w,sz,t,tw,99,col=NV,shadow=0)
            x-=w+(24 if i==0 else 66)
def title(cv,t):
    """تایتل کاور در آسمان"""
    te=1.74
    if t>te+.3: return
    P,w=shape('برق،',210,'Black'); draw_word(cv,P,W/2+w/2,470,w,210,t,.34,te,col='#FFFDF6',shadow=.45,din=.5)
    a,wa=shape('همراهِ',104,'ExtraBold'); b,wb=shape('کوچ',150,'Black'); tot=wa+wb+34+70; x=W/2+tot/2
    draw_word(cv,a,x,665,wa,104,t,.66,te+.04,shadow=.45,din=.45); x-=wa+34; ribbon(cv,x-(wb+70)/2,665-150*.28,wb+70,150*1.30,t,.92,te+.04); draw_word(cv,b,x-35,655,wb,150,t,.95,te,shadow=0)
def compose(t,render):
    """render: مسیر فریم سه‌بعدی یا None"""
    im=None
    if t>=2.1: r=cv2.imread(render) if isinstance(render,str) else render; r=cv2.resize(r,(W,H),interpolation=cv2.INTER_LANCZOS4).astype(np.float32)/255; im=grade(r,t)
    if t<2.75:
        if COVER is None: cover_init()
        c=cover(t); im=c if im is None else knots_mix(c,im,t)
    im=im.astype(np.float32); u=im+np.random.default_rng(int(t*1000)).normal(0,.010,(H,W,1)).astype(np.float32); a=np.dstack([np.clip(u,0,1)*255,np.full((H,W),255)]).astype(np.uint8).copy()
    sf=skia.Surface.MakeRasterDirect(skia.ImageInfo.Make(W,H,skia.kBGRA_8888_ColorType,skia.kPremul_AlphaType),a,W*4); cv=sf.getCanvas()
    title(cv,t); captions(cv,t); 
    if t>42: ending(cv,t); logo(cv,t)
    sf.flushAndSubmit() if hasattr(sf,'flushAndSubmit') else None
    return a[...,:3].copy()
if __name__=='__main__':
    d,o=sys.argv[1],sys.argv[2]; os.makedirs(o,exist_ok=True)
    for x in sys.argv[3:]: t=float(x); cv2.imwrite(f'{o}/{t:06.2f}.png',compose(t,f'{d}/{t:06.2f}.png'))
