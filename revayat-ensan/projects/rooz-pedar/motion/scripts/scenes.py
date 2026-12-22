from eng import *
FAN=[('#0b4650','#0d6a70'),('#0c5560','#128087'),('#0e6872','#1a9a9c')]
def bgfan(c,cam,t,g=1.,open_=0.):
    """آسمان عمیق و طاق‌های تودرتو؛ دورترین اول"""
    sky(c);stars(c,cam,t,.9)
    F=fan(3,FAN,470,72,800,55,205,105,'fan')
    for i in (2,1,0):
        im,m=F[i];d=(.75,.58,.42)[i];c.save();cam.ap(c,d);k=1+open_*(.10*(i+1));c.translate(W/2,900);c.scale(k,k);c.translate(-W/2,-900)
        p=skia.Paint()
        if g<1:p.setColorFilter(cm(*(lerp(.35,1,g),)*3))
        c.drawImage(im,-m,-m,LIN,p);c.restore()
def frame(c,cam,t,p=1.,a=1.,clouds=True,v=0):
    """قاب محراب و ابرهای گوشه؛ p ورود"""
    im,m=cached('lat',lambda:lattice_frame(523,640,52,58));e=outX(p)
    c.save();cam.ap(c,1.25);k=lerp(1.5,1,e);c.translate(W/2,820);c.scale(k,k);c.translate(-W/2,-820);P=skia.Paint();P.setAlphaf(a);c.drawImage(im,-m,-m,LIN,P);c.restore()
    if clouds:
        s=1.30;w=math.sin(t*.55)*7;e2=outX(cl(p*1.15-.15))
        n1,n2=('cloudTL','cloudTR') if v==0 else ('cloudTL2','cloudTR2')
        lay(c,cam,n1,-150-(1-e2)*560+w,-6-(1-e2)*160,s*.98,1.6,a,shadow=30)
        lay(c,cam,n2,W+150-1672*s*.98+(1-e2)*560-w,-6-(1-e2)*160,s*.98,1.6,a,shadow=30)
def sun(c,cam,x,y,d,t,r=420,a=1.,star=300,ray=1500):
    c.save();cam.ap(c,d);spr(c,glow_img('gold','#eda03a',1.5),x,y,r*2.5,.36*a,mode=skia.BlendMode.kSrcOver);glow(c,x,y,r*1.25,.6*a);glow(c,x,y,r*.6,.9*a,'white')
    spr(c,rays_img(3),x,y,ray,.34*a,rot=t*3.1);spr(c,rays_img(8),x,y,ray*.85,.26*a,rot=-t*2.3)
    if star:spr(c,star_img(),x,y,star*(1+.05*math.sin(t*2.6)),a,rot=math.sin(t*.4)*4)
    c.restore()
def mist(c,cam,x,y,w,h,a,d,k='warm'):
    c.save();cam.ap(c,d);glow(c,x,y,w,a,k,sy=h/w);c.restore()
def breathe(t,x=9,y=6):return x*math.sin(t*.42),y*math.sin(t*.31+1)
# ============ ۱. نور نخستین
def s_star(c,t,D,cue={}):
    g=lambda k,d:cue.get(k,d);x0,y0=540,905;s=1.5;ox,oy=-714,508
    z=lerp(1.16,1.0,outQ(seg(t,0,4)))+.05*io(seg(t,3,D-3));bx,by=breathe(t);cam=Cam(bx,by,z,540,905)
    b=outX(seg(t,.15,1.1));gl=io(seg(t,1.2,3))
    bgfan(c,cam,t,.15+.85*gl)
    sun(c,cam,x0,y0,.5,t,lerp(120,430,gl),b,lerp(520,330,outQ(seg(t,.2,1.4)))*(1+.6*math.exp(-seg(t,.15,1)*7)),lerp(500,1650,gl))
    fl=seg(t,g('flower',.9),3.6);c.save();cam.ap(c,.5);flower(c,x0,y0,lerp(104,122,outQ(fl)),fl,.95,rot=lerp(-30,0,outQ(fl))+t*.9,lw=4.4);glow(c,x0,y0,150*b,.95*b,'white');spr(c,star_img(),x0,y0,430*b*(1+.07*math.sin(t*2.6)),b);c.restore()
    R=2900*inQ(seg(t,g('light',2.2),3.2))
    f=lambda n,d,dy=0:(lambda c_,fi:lay(c_,cam,n,ox,oy+dy,s,d,filt=fi,shadow=26))
    up=(1-outX(seg(t,.3,2.2)))
    lit(c,cam,f('star_land',.8,up*260),x0,y0+120,R,.8)
    # ستون نور
    bp=outX(seg(t,g('light',2.2)-.1,1.3));c.save();cam.ap(c,.8)
    if bp>0:
        for w_,a_ in((150,.30),(70,.5),(26,.8)):spr(c,glow_img('white','#fff3d2',3.2),x0,y0+300*bp,w_*2,a_*bp*(.9+.1*math.sin(t*5)),sy=620*bp/w_)
        glow(c,625,1650,210*bp,.8*bp,'white')
    c.restore()
    lit(c,cam,f('star_fg',1.25,up*420),x0,y0+200,R*.85,1.25)
    dust(c,t,gl,50,2);frame(c,cam,t,seg(t,.2,2))
# ============ ۲. پنج نور
def s_five(c,t,D,cue={}):
    s=1.5;ox,oy=-722,508;bx,by=breathe(t);cam=Cam(bx,by,lerp(1.13,1.0,outQ(seg(t,0,3)))+.05*io(seg(t,2,D-2)),540,1000)
    bgfan(c,cam,t,1)
    t0=cue.get('lights',1.0);st=cue.get('step',.42);on=sum(outQ(seg(t,t0+i*st,.9)) for i in range(5))/5
    sun(c,cam,540,1010,.5,t,lerp(200,520,on),lerp(.25,.8,on),0,1700)
    c.save();cam.ap(c,.5);spr(c,glow_img('gold','#eda03a',1.5),540,1090,1500,.95*on,mode=skia.BlendMode.kSrcOver,sy=.62);c.restore()
    for k,i in enumerate((2,1,3,0,4)):
        a=t0+k*st;e=outQ(seg(t,a,1.0));p=seg(t,a,1.)
        if p<=0:continue
        n=f'five_l{i}';o=OFF[n];fy=math.sin(t*1.1+i)*4;cx=ox+(o[0]+o[2])/2*s;cy=oy+o[1]*s+70
        c.save();cam.ap(c,.72);glow(c,cx,cy+fy,170,.75*e);fsh=math.sin(math.pi*seg(t,a,.75));spr(c,star_img(),cx,cy,430*fsh,fsh);c.restore()
        lay(c,cam,n,ox,oy,s,.72,e,dy=(1-back(p))*150+fy)
    lay(c,cam,'five_haze',ox,oy,s,.72,outQ(on))
    lay(c,cam,'five_land',ox,oy,s,.8,dy=(1-outX(seg(t,0,1.4)))*300)
    mist(c,cam,540,1215,760,170,.85*on,.8);mist(c,cam,540,1205,420,110,.8*on,.8,'white')
    m=outX(seg(t,.35,1.5));w=math.sin(t*1.7)
    lay(c,cam,'five_man',ox,oy,s,1.05,m,dy=(1-m)*260+math.sin(t*1.7)*2,rot=w*.35,shadow=26,sx=1+.006*math.sin(t*2.1))
    lay(c,cam,'five_fg',ox,oy,s,1.35,dy=(1-outX(seg(t,.1,1.6)))*420,shadow=30)
    dust(c,t,1,60,4,34);frame(c,cam,t,1)
# ============ ۳. خانواده
def win(w,ys,ya):
    m=120;S=surf(W+2*m,H+2*m);c=S.getCanvas();c.translate(m,m);A=arch(W/2,w,ys,ya,n=5)
    full=skia.Path().addRect(skia.Rect.MakeLTRB(-m,-m,W+m,H+m));paper(c,skia.Op(full,A,skia.kDifference_PathOp),'#0a424c','#0e6a70',box=(0,0,W,1000),edge='#f1c46c',ea=.95,ew=5,sh=40,sa=.6,dy=14)
    return S.makeImageSnapshot().withDefaultMipmaps(),m
def s_family(c,t,D,cue={}):
    p=io(seg(t,0,D));bx,by=breathe(t);cam=Cam(lerp(-46,46,p)+bx,by,1.03+.06*p,600,1050)
    bgfan(c,cam,t,1)
    kx,ky=720,905;s=1.8;ox,oy=kx-1205*s,ky-430*s
    e=outX(seg(t,.1,1.7));lay(c,cam,'fam_tree',-392,545,1.15,.5,rot=(1-e)*-7+.6*math.sin(t*.8),piv=(120,700),dx=-(1-e)*320,shadow=26)
    im,m=cached('win',lambda:win(545,900,572));c.save();cam.ap(c,.56);c.drawImage(im,-m,-m,LIN);c.restore()
    sun(c,cam,kx,ky-60,.5,t,430,.95,0,1500)
    c.save();cam.ap(c,.5);flower(c,kx,ky-95,74,seg(t,.5,3),.8,rot=t*1.4,lw=3.2);c.restore()
    lay(c,cam,'fam_land',ox,oy,s,.62,shadow=24)
    # جاده نفس می‌کشد
    q=(t*.22)%1;c.save();cam.ap(c,.62);glow(c,kx,ky+20,150+20*math.sin(t*2),.55,'white');c.restore()
    e=outX(seg(t,.3,1.7));lay(c,cam,'fam_family',-190,617,1.35,1.15,dy=(1-e)*620+math.sin(t*1.3)*2.2,shadow=34,sx=1+.004*math.sin(t*1.5))
    b=.6+.4*math.sin(t*2.2);c.save();cam.ap(c,1.15);glow(c,745,1395,230,.42*outQ(seg(t,1.6,1.6))*(.75+.25*b));c.restore()
    e=outX(seg(t,0,1.7));lay(c,cam,'star_fg',-1350,540,1.5,1.35,dy=(1-e)*420,shadow=30);lay(c,cam,'crack_fg',-760,590,1.5,1.5,dy=(1-e)*460,shadow=34)
    dust(c,t,1,50,6);frame(c,cam,t,1,v=1)
# ============ ۴. شکافتن کعبه
CR=[(817,122),(817,175),(817,240),(811,268),(813,292),(822,322),(825,350),(826,380),(818,408),(812,436),(804,466),(806,498),(799,530),(803,566),(806,604),(815,646),(816,700),(818,760),(817,820),(818,880),(817,960)]
def crackpath(p,w0=0.,j=0):
    P=skia.Path();n=len(CR)-1;q=p*n;pts=[]
    for i,(x,y) in enumerate(CR):
        if i<=q:pts.append((x,y))
        else:
            f=q-(i-1)
            if f>0:a=CR[i-1];pts.append((lerp(a[0],x,f),lerp(a[1],y,f)))
            break
    if len(pts)<2:return P,pts
    P.addPoly([skia.Point(*a) for a in pts],False);return P,pts
def crackshape(p,w):
    """شکاف دندانه‌دار: پهنا در طول مسیر کم‌وزیاد می‌شود و نوکش تیز است"""
    r=np.random.default_rng(3);n=90;q=[];cum=[0]
    for a,b in zip(CR[:-1],CR[1:]):cum.append(cum[-1]+math.hypot(b[0]-a[0],b[1]-a[1]))
    xs=np.interp(np.linspace(0,cum[-1],n),cum,[a[0] for a in CR]);ys=np.interp(np.linspace(0,cum[-1],n),cum,[a[1] for a in CR])
    j=np.cumsum(r.normal(0,1,n));j=(j-np.linspace(j[0],j[-1],n))*.55;L0,R0=[],[]
    for i in range(n):
        u=i/(n-1)
        if u>p:break
        f=(.35+.65*math.sin(math.pi*min(1,u*1.15))**.8)*min(1,(p-u)*9+.04);wl=w*f*(.55+.9*r.random());wr=w*f*(.55+.9*r.random());L0.append((xs[i]+j[i]*.4-wl,ys[i]+r.uniform(-2,2)));R0.append((xs[i]+j[i]*.4+wr,ys[i]+r.uniform(-2,2)))
    P=skia.Path()
    if len(L0)>1:P.addPoly([skia.Point(*a) for a in L0+R0[::-1]],True)
    return P
def s_crack(c,t,D,cue={}):
    s=1.5;ox,oy=540-817*s,508;tc=cue.get('crack',3.0);to=cue.get('open',tc+1.5)
    sh=14*math.exp(-max(0,t-tc)*2.2)*(t>tc)+10*math.exp(-max(0,t-to)*2.6)*(t>to)
    bx,by=breathe(t);bx+=sh*math.sin(t*61);by+=sh*math.cos(t*53)
    cam=Cam(bx,by,1.0+.05*io(seg(t,0,tc))+.09*io(seg(t,tc,3.4)),540,1080,roll=sh*.05*math.sin(t*47))
    o=outX(seg(t,to,1.6));gp=20*back(seg(t,to,1.1));cp=soft(seg(t,tc,to-tc+.15));L_=io(seg(t,tc+.3,2.4))
    bgfan(c,cam,t,lerp(.55,1,o))
    sun(c,cam,540,720,.5,t,lerp(160,560,o),lerp(.25,1,o),0,1900)
    c.save();cam.ap(c,.5);flower(c,540,700,120,seg(t,to-.2,2.6),.9*o,rot=t*1.2,lw=4,rings=2);c.restore()
    def halves(c_,name,fi=None):
        for sd in(-1,1):
            c_.save();cam.ap(c_,.85);c_.translate(sd*gp,0)
            P=skia.Path();P.moveTo(ox+CR[0][0]*s,-300)
            for (x,y) in CR:P.lineTo(ox+x*s,oy+y*s)
            P.lineTo(ox+816*s,2500);P.lineTo(540+sd*2500,2500);P.lineTo(540+sd*2500,-300);P.close();c_.clipPath(P,skia.ClipOp.kIntersect,True)
            I=L(name);of=OFF[name];k=s*(of[2]-of[0])/I.width();c_.translate(ox+of[0]*s,oy+of[1]*s);c_.scale(k,k);p=skia.Paint()
            if fi is not None:p.setColorFilter(fi)
            c_.drawImage(I,0,0,LIN,p);c_.restore()
    if gp>.5:  # نور پشت شکاف
        c.save();cam.ap(c,.85);P,_=crackpath(1);c.translate(ox,oy);c.scale(s,s)
        c.drawPath(P,skia.Paint(Style=skia.Paint.kStroke_Style,StrokeWidth=2*gp/s+14,Color4f=C('#ffe9b0'),AntiAlias=True));c.drawPath(P,skia.Paint(Style=skia.Paint.kStroke_Style,StrokeWidth=2*gp/s*.7+2,Color4f=C('#fffdf0'),AntiAlias=True,MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle,3)));c.restore()
    halves(c,'crack_closed')
    if cp>0:   # گسترش نور روی دیوار
        P,pts=crackpath(cp);c.saveLayer();halves(c,'crack_back');c.save();cam.ap(c,.85);c.translate(ox,oy);c.scale(s,s)
        m=skia.Paint(BlendMode=skia.BlendMode.kDstIn)
        rec=skia.PictureRecorder();k=rec.beginRecording(skia.Rect.MakeLTRB(-600,-600,2300,1700));w=lerp(16,2300,inQ(L_))
        k.drawPath(P,skia.Paint(Style=skia.Paint.kStroke_Style,StrokeWidth=w,Color4f=C('#ffffff'),AntiAlias=True,StrokeCap=skia.Paint.kRound_Cap,StrokeJoin=skia.Paint.kRound_Join,MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle,max(4,min(w*.22,120)))))
        c.saveLayer(None,m);c.drawPicture(rec.finishRecordingAsPicture());c.restore();c.restore();c.restore()
        # خط داغ: با پیدا شدن شکاف نقاشی‌شده محو می‌شود
        k_=1-io(cl(L_*1.5));gw=lerp(3.2,7,cp)
        c.save();cam.ap(c,.85);c.translate(ox,oy);c.scale(s,s);G=crackshape(cp,gw)
        if o>0:
            PP,_=crackpath(1)
            for sw_,bl,col,a_ in((2*gp/s+26,16,'#ffb648',.75),(2*gp/s+6,5,'#fff0c0',.9)):c.drawPath(PP,skia.Paint(Style=skia.Paint.kStroke_Style,StrokeWidth=sw_,StrokeJoin=skia.Paint.kRound_Join,Color4f=C(col,a_*o),AntiAlias=True,BlendMode=skia.BlendMode.kScreen,MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle,bl)))
        if k_>0:
            c.save();c.translate(1.6,2.4);c.drawPath(crackshape(cp,gw+3),skia.Paint(Color4f=C('#01090c',.75*k_),AntiAlias=True,MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle,1.6)));c.restore()
            for bl,col,a_ in((22,'#ff9a2a',.8),(8,'#ffc35c',.85)):c.drawPath(crackshape(cp,gw+4),skia.Paint(Color4f=C(col,a_*k_),AntiAlias=True,BlendMode=skia.BlendMode.kScreen,MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle,bl)))
            c.drawPath(G,skia.Paint(Color4f=C('#fff4d2',k_),AntiAlias=True))
        c.restore()
        hx,hy=ox+pts[-1][0]*s,oy+pts[-1][1]*s;c.save();cam.ap(c,.85)
        if cp<1:spr(c,star_img(),hx,hy,380,1,rot=t*90)
        r=np.random.default_rng(7)
        for i in range(70):
            f=r.uniform(0,1);b0=tc+f*(to-tc)+r.uniform(0,.25);u=t-b0;lf=r.uniform(.7,1.6)
            vx,vy=r.normal(0,170),r.uniform(-260,40)
            if 0<u<lf:
                i_=min(int(f*(len(CR)-1)),len(CR)-1);x,y=ox+CR[i_][0]*s+vx*u,oy+CR[i_][1]*s+vy*u+330*u*u;spr(c,glow_img('warm','#ffc45e',2.4),x,y,r.uniform(10,30),(1-u/lf))
        # پرتوهای بیرون‌زده
        x,y=ox+790*s,oy+520*s;spr(c,rays_img(21,k=16),x,y,1900*o,.55*o,rot=t*2);glow(c,x,y,520*o,.55*o);glow(c,x,y,210*o,.6*o,'white');c.restore()
    e=outX(seg(t,.4,1.8));fl=lerp(.42,1,L_)
    lay(c,cam,'crack_fig',ox,oy,s,1.1,dy=(1-e)*560,dx=(1-e)*160+14*o,filt=cm(lerp(.62,1.02,L_),lerp(.74,1,L_),lerp(.82,.98,L_)),shadow=34*(1-L_),sx=1+.006*math.sin(t*1.6))
    e=outX(seg(t,.1,1.7));lay(c,cam,'crack_fg',ox,oy,s,1.4,dy=(1-e)*420,filt=cm(lerp(.55,1,L_),lerp(.68,1,L_),lerp(.78,1,L_)),shadow=30)
    dust(c,t,.4+.6*o,60,9,40+60*o);frame(c,cam,t,1,v=1)
    f=math.exp(-max(0,t-to)*3.2)*(t>=to)
    if f>.01:c.drawColor(CI('#fff0c8',.72*f),skia.BlendMode.kScreen)
# ============ ۵. طواف
def hill():
    r=skia.PictureRecorder();c=r.beginRecording(skia.Rect.MakeLTRB(-300,1300,1400,2300))
    for (y,a,b,ph) in((1545,'#128a8c','#0d666c',0),(1610,'#f6dfb8','#d9b27a',1.7)):
        P=skia.Path();P.moveTo(-300,2300);P.lineTo(-300,y);P.cubicTo(100,y-90-ph*20,330,y+70,560,y+20);P.cubicTo(800,y-40,1000,y-70+ph*30,1400,y+10);P.lineTo(1400,2300);P.close();paper(c,P,a,b,edge='#ffe9c0',ew=3.4,sh=30)
    return r.finishRecordingAsPicture()
RG=[(258,.40),(400,.40),(560,.40),(745,.40)]
def s_tawaf(c,t,D,cue={}):
    s=1.5;ox,oy=-714,508;cy=1235;kx=540;bx,by=breathe(t)
    cam=Cam(bx,by,lerp(1.35,1.0,outX(seg(t,0,2.6)))+.06*io(seg(t,2.4,D-2.4)),540,1100)
    bgfan(c,cam,t,1)
    sun(c,cam,540,850,.5,t,500,1,300,1800)
    c.save();cam.ap(c,.5);flower(c,540,800,128,seg(t,.5,3.2),.95,rot=t*1.5,lw=4.2);spr(c,star_img(),540,850,360,.9);c.restore()
    lay(c,cam,'taw_land',ox,oy-20,s,.7,shadow=20)
    A=[]
    c.save();cam.ap(c,.88)
    def ell(rx,k,y=cy):return skia.Path().addOval(skia.Rect.MakeLTRB(kx-rx,y-rx*k,kx+rx,y+rx*k))
    rr=np.random.default_rng(12)
    for i in(3,2,1,0):
        rx,k=RG[i];e=outX(seg(t,.15+(3-i)*.16,1.3))
        if e<=0:continue
        yy=cy+(1-e)*230
        paper(c,ell((rx+98)*e+1,k,yy+16),'#0d6e74' if i%2 else '#0b5f68','#128a8c',edge='#f1c46c',ea=.9,ew=3,sh=26)
        paper(c,ell((rx+52)*e+1,k,yy),'#ecd2a4','#fbe7cf',edge='#fff6df',ea=1,ew=2.6,sh=16)
        paper(c,ell(max(1,(rx-44)*e),k,yy),'#0f7c80','#159a98',edge='#f1c46c',ea=.9,ew=3,sh=16)
    # موج نور روی زمین
    for j in range(4):
        q=((t*.32+j/4)%1);r_=60+780*q;c.drawPath(ell(r_,.40),skia.Paint(Style=skia.Paint.kStroke_Style,StrokeWidth=5*(1-q)+1,Color4f=C('#ffd88a',.8*(1-q)*min(1,q*6)),AntiAlias=True,BlendMode=skia.BlendMode.kScreen))
    glow(c,kx,cy,430,.75,sy=.5);glow(c,kx,cy,230,.8,'white',sy=.45)
    # آدم‌ها روی حلقه‌ها
    for i,(rx,k) in enumerate(RG):
        n=(9,13,18,24)[i];spd=(.20,.155,.12,.095)[i]
        for j in range(n):
            a=2*math.pi*(j+rr.uniform(-.22,.22))/n-t*spd-i*.4;o=rr.integers(0,10);q=outX(seg(t,.6+(3-i)*.14+j*.025,1.))
            x,y=kx+rx*math.cos(a),cy+rx*k*math.sin(a);A.append((y,x,int(o),lerp(.78,1.28,(y-cy+300)/600)*(.82+.05*i),q,a))
    KB=lambda:None
    A.sort()
    def person(y,x,o,z,q,a):
        n=f'p{o}';of=OFF[n];h=(of[3]-of[1]);w=(of[2]-of[0]);k=z*78/h;st=math.sin(t*5.2+x*.05+o);bob=abs(st)*2.2
        spr(c,glow_img('sh','#02181d',1.6),x+4,y,w*k*1.5,.55*q,mode=skia.BlendMode.kSrcOver,sy=.32)
        I=L(n);c.save();c.translate(x,y-bob+(1-q)*-60);c.rotate(st*1.1);c.scale(k*w/I.width()*(-1 if math.sin(a)>0 and o%2 else 1),k*h/I.height());p=skia.Paint();p.setAlphaf(q);c.drawImage(I,-I.width()/2,-I.height(),LIN,p);c.restore()
    done=False
    def kaaba():
        e=outX(seg(t,.3,1.2));of=OFF['kaaba'];I=L('kaaba');k=1.62;w=(of[2]-of[0])*k;h=(of[3]-of[1])*k
        glow(c,kx,cy-60,330,.8);c.save();c.translate(kx,cy+62-(1-back(seg(t,.3,1.2)))*200);p=skia.Paint();p.setAlphaf(e);c.scale(w/I.width(),h/I.height());c.drawImage(I,-I.width()/2,-I.height(),LIN,p);c.restore()
        c.drawLine(kx,cy-150,kx,cy+58,skia.Paint(Color4f=C('#ffe09a',.8*e),StrokeWidth=3,AntiAlias=True,BlendMode=skia.BlendMode.kScreen));spr(c,star_img(),kx,cy-248,260,.9*e)
    for a in A:
        if not done and a[0]>cy:kaaba();done=True
        person(*a)
    c.restore()
    e=outX(seg(t,.1,1.6));hp=cached('hill',hill);c.save();cam.ap(c,1.1);c.translate(0,(1-e)*400);c.drawPicture(hp);c.restore()
    e=outX(seg(t,.2,1.7));lay(c,cam,'taw_row',ox,oy+40,s,1.3,dy=(1-e)*560+2*math.sin(t*1.2),shadow=34)
    e=outX(seg(t,.35,1.7));lay(c,cam,'star_fg',-714,680,1.5,1.55,dy=(1-e)*400,shadow=30)
    dust(c,t,1,60,14,30);frame(c,cam,t,1)
# ============ ۶. پدر
def s_father(c,t,D,cue={}):
    s=1.5;ox,oy=540-850*s,508;bx,by=breathe(t);cam=Cam(bx,by,lerp(1.12,1,outQ(seg(t,0,3)))+.07*io(seg(t,2,D-2)),540,1080)
    bgfan(c,cam,t,1);td=cue.get('dome',1.4)
    sun(c,cam,540,1030,.5,t,560,1,0,1900)
    c.save();cam.ap(c,.5);flower(c,540,800,112,seg(t,.3,3),.9,rot=-t*1.3,lw=4);c.restore()
    lay(c,cam,'fat_land',ox,oy,s,.78,shadow=22)
    of=OFF['kaaba'];k=.98;e=outX(seg(t,.4,1.5));y=815-(1-back(seg(t,.4,1.5)))*220+6*math.sin(t*.9)
    c.save();cam.ap(c,.6);glow(c,540,y,250,.8);c.restore()
    lay(c,cam,'kaaba',540-835*k,y-443*k,k,.6,e,shadow=20)
    # گنبد نور
    c.save();cam.ap(c,.85);dp=outQ(seg(t,td,2.4))
    for i in range(5):
        q=cl(dp*1.6-i*.15);rx=(600,455,310,165,40)[i];P=skia.Path();P.moveTo(540,880);P.cubicTo(540-rx*.55,900,540-rx,1010,540-rx,1290);P2=skia.Path();P2.moveTo(540,880);P2.cubicTo(540+rx*.55,900,540+rx,1010,540+rx,1290)
        if q<=0:continue
        for PP in(P,P2):
            for w_,col,a_,bl in((16,'#ffb84a',.4,8),(3.4,'#ffe6a8',.95,0)):
                p=skia.Paint(Style=skia.Paint.kStroke_Style,StrokeWidth=w_,Color4f=C(col,a_*q),AntiAlias=True,BlendMode=skia.BlendMode.kScreen,PathEffect=skia.TrimPathEffect.Make(0,max(.001,q)))
                if bl:p.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle,bl))
                c.drawPath(PP,p)
    e=outQ(seg(t,.3,1.4));glow(c,552,1040,330*e,.9*e);glow(c,552,1040,170*e,.9*e,'white')
    for r_ in(92,128):c.drawCircle(552,1040,r_*back(seg(t,.4,1.2)),skia.Paint(Style=skia.Paint.kStroke_Style,StrokeWidth=3.4,Color4f=C('#ffe6a8',.8*e),AntiAlias=True,BlendMode=skia.BlendMode.kScreen))
    c.restore()
    e=outX(seg(t,.3,1.6));lay(c,cam,'fat_fig',ox,oy,s,.98,e,dy=(1-e)*200+3*math.sin(t*1.2),sx=1+.006*math.sin(t*1.4))
    e=outX(seg(t,.15,1.8));lay(c,cam,'fat_crowd',ox,oy,s,1.35,dy=(1-e)*520+2*math.sin(t*1.1),shadow=36)
    dust(c,t,1,70,17,34);frame(c,cam,t,1)
# ============ ۷. جهان
def s_world(c,t,D,cue={}):
    s=1.5;ox,oy=540-955*s,512;bx,by=breathe(t);cam=Cam(bx,by,lerp(1.22,1,outQ(seg(t,0,3.4)))+.05*io(seg(t,3,D-3)),560,1150)
    bgfan(c,cam,t,1)
    e=outQ(seg(t,.4,2.4));sun(c,cam,560,1060,.5,t,620,1,0,2000)
    lay(c,cam,'wor_map',ox,oy,s,.72,e,dy=(1-e)*60)
    lay(c,cam,'wor_land',ox,oy,s,.8)
    mist(c,cam,330,1090,330,60,.8*e,.8);mist(c,cam,960,1090,330,60,.8*e,.8)
    c.save();cam.ap(c,.8);b=.8+.2*math.sin(t*2);glow(c,540-(955-926)*s,oy+455*s,200,.8*b,'white');glow(c,540-(955-926)*s,oy+455*s,340,.6*b)
    for j in range(3):
        q=(t*.3+j/3)%1;c.drawOval(skia.Rect.MakeXYWH(560-120-640*q,1400-30-200*q,240+1280*q,60+400*q),skia.Paint(Style=skia.Paint.kStroke_Style,StrokeWidth=5*(1-q)+1,Color4f=C('#ffe6a8',.6*(1-q)*min(1,q*5)),AntiAlias=True,BlendMode=skia.BlendMode.kScreen))
    c.restore()
    e=outX(seg(t,.15,1.8));lay(c,cam,'wor_crowd',ox,oy+20,s,1.35,dy=(1-e)*560+2*math.sin(t*1.1),shadow=24)
    dust(c,t,1,80,21,40);frame(c,cam,t,1,v=1)
# ============ پایان
def s_end(c,t,D,cue={}):
    bx,by=breathe(t,6,4);cam=Cam(bx,by,lerp(1.14,1,outQ(seg(t,0,3)))+.03*io(seg(t,2.5,D-2.5)),540,960)
    bgfan(c,cam,t,1,open_=.5*outQ(seg(t,0,2.5)));sun(c,cam,540,990,.5,t,560,1,0,2000)
    c.save();cam.ap(c,.6);flower(c,540,990,136,lerp(.35,1,seg(t,.1,2.6)),.62,rot=t*1.6,lw=3.6);c.restore()
    e=outX(seg(t,0,1.8))
    lay(c,cam,'star_fg',-714,512,1.5,1.2,dy=(1-e)*500,shadow=30);lay(c,cam,'crack_fg',-760,590,1.5,1.45,dy=(1-e)*600,shadow=34)
    a=cue.get('logo',.9);p=seg(t,a,1.5);q=outX(p)
    if p>0:
        c.save();cam.ap(c,.9);glow(c,540,1010,420,.55*q);c.restore()
        k=.70*lerp(.72,1,back(p));I=L('logo');c.save();cam.ap(c,.9);c.translate(540,1010);c.scale(k,k);P=skia.Paint();P.setAlphaf(cl(p*2.2));b=(1-q)*22
        f=skia.ImageFilters.DropShadow(0,12,14,14,CI('#02181d',.75));P.setImageFilter(skia.ImageFilters.Blur(b,b,skia.TileMode.kDecal,f) if b>.4 else f)
        c.saveLayer(None,P);c.drawImage(I,-494,-494,LIN)
        g=seg(t,a+.75,1.3)
        if 0<g<1:
            x=lerp(700,-700,io(g));m=skia.Paint(BlendMode=skia.BlendMode.kSrcATop);m.setShader(skia.GradientShader.MakeLinear([(x-130,-60),(x+130,60)],[CI('#ffc65a',0),CI('#ffc65a',.95),CI('#ffc65a',0)]));c.drawPaint(m)
        c.restore();c.restore()
    dust(c,t,1,80,31,34);frame(c,cam,t,1)
S=dict(end=s_end,star=s_star,five=s_five,family=s_family,crack=s_crack,tawaf=s_tawaf,father=s_father,world=s_world)
if __name__=='__main__':
    import sys,time
    out=[]
    for a in sys.argv[1:]:
        n,t=a.split(':');Sf=surf(W,H);t0=time.time();S[n](Sf.getCanvas(),float(t),13.);t1=time.time();im=post(Sf.toarray(colorType=skia.kBGRA_8888_ColorType),float(t));print(a,round(t1-t0,2),round(time.time()-t1,2));cv2.imwrite(f'prev/{n}_{t}.jpg',im);out.append(im)
    k=.5;cv2.imwrite('prev/sheet.jpg',np.hstack([cv2.resize(o,None,fx=k,fy=k,interpolation=cv2.INTER_AREA) for o in out]))
