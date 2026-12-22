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
def smooth(x):return x*x*(3-2*x)
def turn(v):
    """پشت‌ورو شدن کاغذی؛ بی‌پرش"""
    q=max(-1,min(1,v*4.5));return q if abs(q)>.12 else (.12 if q>=0 else -.12)
def breathe(t,x=9,y=6):return x*math.sin(t*.42),y*math.sin(t*.31+1)
def person(c,y,x,o,h,q,t,ph=0,flip=False):
    n=f'p{o}';of=OFF[n];k=h/(of[3]-of[1]);w=of[2]-of[0];st=math.sin(t*5.2+ph);I=L(n)
    spr(c,glow_img('sh','#02181d',1.6),x+3,y,w*k*1.5,.55*q,mode=skia.BlendMode.kSrcOver,sy=.32)
    c.save();c.translate(x,y-abs(st)*h*.028-(1-q)*60);c.rotate(st*1.1);c.scale(k*w/I.width()*(-1 if flip else 1),h/I.height());p=skia.Paint();p.setAlphaf(q);c.drawImage(I,-I.width()/2,-I.height(),LIN,p);c.restore()
# ============ ۱. نور نخستین
def s_star(c,t,D,cue={}):
    g=lambda k,d:cue.get(k,d);x0,y0=540,905;s=1.5;ox,oy=-714,512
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
    tp=cue.get('walk',99)
    if t>tp:
        RD=[(893,748),(868,712),(800,672),(700,636),(640,600),(655,560),(740,528),(860,512),(945,490),(955,462),(880,446),(836,438)];cum=[0]
        for a_,b_ in zip(RD[:-1],RD[1:]):cum.append(cum[-1]+math.hypot(b_[0]-a_[0],(b_[1]-a_[1])*1.6))
        Q=[]
        for i in range(11):
            u=.02+.082*i+.030*(t-tp)
            if u<.98:Q.append((np.interp(u*cum[-1],cum,[q[1] for q in RD]),np.interp(u*cum[-1],cum,[q[0] for q in RD]),i))
        c.save();cam.ap(c,.8)
        for y,x,i in sorted(Q):
            q=outX(seg(t,tp+.10*(10-i),.9));h=lerp(44,112,cl((y-438)/310));X,Y=ox+x*s,oy+y*s
            if q>0:glow(c,X,Y-h*.5,h*.9,.55*q);person(c,Y,X,[5,0,2,4,1,8,3,9,7,6,5][i],h,q,t,i*1.7)
        c.restore()
    lit(c,cam,f('star_fg',1.25,up*420),x0,y0+200,R*.85,1.25)
    dust(c,t,gl,50,2);frame(c,cam,t,seg(t,.2,2))
# ============ ۲. پنج نور
def s_five(c,t,D,cue={}):
    s=1.5;ox,oy=-722,512;bx,by=breathe(t);cam=Cam(bx,by,lerp(1.13,1.0,outQ(seg(t,0,3)))+.05*io(seg(t,2,D-2)),540,1000)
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
    lay(c,cam,'fam_land0',ox,oy,s,.62,shadow=24)
    tb=cue.get('build',1.2);n_=6
    for i in range(n_):   # ردیف‌به‌ردیف بالا می‌آید
        q=seg(t,tb+i*.26,.55)
        if q<=0:continue
        o_=OFF['fam_kaaba'];h_=(o_[3]-o_[1])*s;yb=oy+o_[3]*s
        c.save();cam.ap(c,.62);c.clipRect(skia.Rect.MakeLTRB(-500,yb-h_*(i+1)/n_-(1-back(q))*150-(60 if i==n_-1 else 0),2000,yb-h_*i/n_-(1-back(q))*150+.6),skia.ClipOp.kIntersect,True)
        I=L('fam_kaaba');k_=s*(o_[2]-o_[0])/I.width();c.translate(ox+o_[0]*s,oy+o_[1]*s-(1-back(q))*150);c.scale(k_,k_);p_=skia.Paint();p_.setAlphaf(cl(q*3));c.drawImage(I,0,0,LIN,p_);c.restore()
        f_=math.sin(math.pi*seg(t,tb+i*.26+.12,.5));c.save();cam.ap(c,.62);glow(c,kx,yb-h_*(i+.5)/n_,150,.7*f_);c.restore()
    fl_=seg(t,tb+n_*.26+.1,1.2);c.save();cam.ap(c,.62);spr(c,star_img(),kx,ky-85,420*math.sin(math.pi*fl_),math.sin(math.pi*fl_));c.restore()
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
    s=1.5;ox,oy=540-817*s,512;tc=cue.get('crack',3.0);to=cue.get('open',tc+1.5)
    sh=14*math.exp(-max(0,t-tc)*2.2)*(t>tc)+10*math.exp(-max(0,t-to)*2.6)*(t>to)
    bx,by=breathe(t);bx+=sh*math.sin(t*61);by+=sh*math.cos(t*53)
    cam=Cam(bx,by,1.0+.05*io(seg(t,0,tc))+.09*io(seg(t,tc,3.4)),540,1080,roll=sh*.05*math.sin(t*47))
    o=outX(seg(t,to,1.6));gp=20*back(seg(t,to,1.1));cp=soft(seg(t,tc,to-tc+.15));L_=io(seg(t,tc+.3,2.4))
    bgfan(c,cam,t,lerp(.55,1,o))
    sun(c,cam,540,720,.5,t,lerp(160,560,o),lerp(.25,1,o),0,1900)
    c.save();cam.ap(c,.5);flower(c,540,745,80,seg(t,to-.2,2.6),.9*o,rot=t*1.2,lw=4,rings=2);c.restore()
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
    tg=cue.get('gift',99);u=seg(t,tg,1.35)
    if u>0:
        e_=inQ(u);x_=lerp(ox+804*s,540,io(u))-90*math.sin(math.pi*u);y_=lerp(oy+520*s,960,io(u))-70*math.sin(math.pi*u)
        for j in range(7):
            v=max(0,u-j*.03);spr(c,glow_img('white','#fff3d2',3.2),lerp(ox+804*s,540,io(v))-90*math.sin(math.pi*v),lerp(oy+520*s,960,io(v))-70*math.sin(math.pi*v),(90+520*inQ(v))*(1-j*.1),.5*(1-j/7))
        spr(c,star_img(),x_,y_,240+1500*e_,1,rot=t*50)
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
    s=1.5;ox,oy=-714,512;cy=1235;kx=540;bx,by=breathe(t)
    cam=Cam(bx,by,lerp(1.35,1.0,outX(seg(t,0,2.6)))+.06*io(seg(t,2.4,D-2.4)),540,1100)
    bgfan(c,cam,t,1)
    sun(c,cam,540,850,.5,t,500,1,300,1800)
    c.save();cam.ap(c,.5);flower(c,540,850,108,seg(t,.5,3.2),.95,rot=t*1.5,lw=4.2);spr(c,star_img(),540,850,360,.9);c.restore()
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
        I=L(n);c.save();c.translate(x,y-bob+(1-q)*-60);c.rotate(st*1.1);c.scale(k*w/I.width()*(turn(-math.sin(a)) if o%2 else 1),k*h/I.height());p=skia.Paint();p.setAlphaf(q);c.drawImage(I,-I.width()/2,-I.height(),LIN,p);c.restore()
    done=False
    def kaaba():
        e=outX(seg(t,.3,1.2));of=OFF['kaaba'];I=L('kaaba');k=1.62;w=(of[2]-of[0])*k;h=(of[3]-of[1])*k
        glow(c,kx,cy-60,330,.8);c.save();c.translate(kx,cy+62-(1-back(seg(t,.3,1.2)))*200);p=skia.Paint();p.setAlphaf(e);c.scale(w/I.width(),h/I.height());c.drawImage(I,-I.width()/2,-I.height(),LIN,p);c.restore()
        c.drawLine(kx,cy-150,kx,cy+58,skia.Paint(Color4f=C('#ffe09a',.8*e),StrokeWidth=3,AntiAlias=True,BlendMode=skia.BlendMode.kScreen));spr(c,star_img(),kx,cy-248,260,.9*e)
    ax=outX(seg(t,cue.get('axis',99),1.2));a2=outX(seg(t,cue.get('axis2',99),1.4))
    def beam():
        for w_,al_ in((150,.30),(64,.5),(20,.9)):spr(c,glow_img('white','#fff3d2',3.2),kx,cy-440,w_*2*(1+.5*a2),al_*ax*(.9+.1*math.sin(t*6)),sy=1500*ax/(w_*2*(1+.5*a2)))
    for a in A:
        if not done and a[0]>cy:beam();kaaba();done=True
        person(*a)
    if a2>0:   # نورِ محور انسانی: به همهٔ آدم‌ها می‌رسد
        for i,a in enumerate(A):
            if i%2==0:
                q_=cl(a2*2-((a[0]-900)/650));glow(c,a[1],a[0]-34*a[3],52*a[3],.75*q_)
    c.restore()
    e=outX(seg(t,.1,1.6));hp=cached('hill',hill);c.save();cam.ap(c,1.1);c.translate(0,(1-e)*400);c.drawPicture(hp);c.restore()
    e=outX(seg(t,.2,1.7));lay(c,cam,'taw_row',ox,oy+40,s,1.3,dy=(1-e)*560+2*math.sin(t*1.2),shadow=34)
    e=outX(seg(t,.35,1.7));lay(c,cam,'star_fg',-714,680,1.5,1.55,dy=(1-e)*400,shadow=30)
    dust(c,t,1,60,14,30);frame(c,cam,t,1)
# ============ ۶. پدر
def s_father(c,t,D,cue={}):
    s=1.5;ox,oy=540-850*s,512;bx,by=breathe(t);cam=Cam(bx,by,lerp(1.12,1,outQ(seg(t,0,3)))+.07*io(seg(t,2,D-2)),540,1080)
    bgfan(c,cam,t,1);td=cue.get('dome',1.4)
    sun(c,cam,540,1030,.5,t,560,1,0,1900)
    c.save();cam.ap(c,.5);flower(c,540,835,100,seg(t,.3,3),.9,rot=-t*1.3,lw=4);c.restore()
    lay(c,cam,'fat_land',ox,oy,s,.78,shadow=22)
    tq=cue.get('compass',99)
    if t>tq:
        q=outX(seg(t,tq,1.5));don=cue.get('done',99);cx_,cy_=546,1000;R_=372*lerp(.6,1,back(seg(t,tq,1.3)));c.save();cam.ap(c,.66);c.translate(cx_,cy_)
        c.save();c.rotate(lerp(-80,0,q)+t*1.2)
        for r_,w_ in((R_,12),(R_-46,5),(R_+22,4)):
            for ww,col,dy in((w_+3,'#02181d',4),(w_,'#a06c22',1.4),(w_*.8,'#f0c06a',0),(w_*.3,'#fff3cf',-.8)):c.drawCircle(0,dy,r_,skia.Paint(Style=skia.Paint.kStroke_Style,StrokeWidth=ww,Color4f=C(col,q*(.5 if dy==4 else 1)),AntiAlias=True))
        for i in range(72):
            if i/72>q:break
            a_=math.radians(i*5-90);r0=R_-(36 if i%18==0 else 26 if i%6==0 else 14)-4;c.drawLine(r0*math.cos(a_),r0*math.sin(a_),(R_-4)*math.cos(a_),(R_-4)*math.sin(a_),skia.Paint(Color4f=C('#ffe2a0',q),StrokeWidth=7 if i%18==0 else 4.4 if i%6==0 else 2.6,AntiAlias=True))
        c.restore()
        u=t-tq;ang=150*math.exp(-u*1.05)*math.cos(u*4.6)*(1 if u<9 else 0)
        c.save();c.rotate(ang)
        for sd,ca,cb in((-1,'#fff0c4','#e2ae58'),(1,'#d9a24a','#8a5a1e')):
            N_=skia.Path();N_.moveTo(0,-(R_-30));N_.lineTo(sd*26,-70);N_.lineTo(0,-40);N_.close();paper(c,N_,ca,cb,edge='#fff6df',ew=1.6,sh=14,dy=5)
        M_=skia.Path();M_.moveTo(0,-(R_+78));M_.lineTo(30,-(R_+26));M_.lineTo(0,-(R_+38));M_.lineTo(-30,-(R_+26));M_.close();c.saveLayerAlpha(None,int(255*q));paper(c,M_,'#fff0c4','#e2ae58',edge='#ffffff',ew=2,sh=14,dy=5);c.restore()
        c.restore();fd=seg(t,don,1.5)
        if fd>0:
            for j in range(2):
                v=cl(fd*1.3-j*.2);c.drawCircle(0,0,R_*(1+.14*outX(v)),skia.Paint(Style=skia.Paint.kStroke_Style,StrokeWidth=16*(1-v)+.5,Color4f=C('#ffe6a8',1-v),AntiAlias=True,BlendMode=skia.BlendMode.kScreen))
            spr(c,star_img(),0,-(R_-30)+20,560*math.sin(math.pi*fd),math.sin(math.pi*fd))
        c.restore()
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
# ============ آغوش رحمت
# نوارهای نور از روی تصویر مرجع کاربر (مختصات ۹۴۱×۱۶۷۲)، از پای انسان تا نوک
_RO=[(330,1312),(215,1242),(125,1160),(62,1050),(30,920),(32,800),(70,690),(160,612),(262,562),(318,508)]
_RI=[(345,1262),(285,1162),(240,1080),(203,1005),(152,915),(138,820),(160,725),(212,645),(280,580),(318,508)]
def _spl(P,u):
    """منحنی نرم کتمول‌رام"""
    P=np.array(P,float)*(1080/941.);P=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]);n=len(P)-3;x=np.clip(u,0,1)*n;i=np.minimum(x.astype(int),n-1);f=(x-i)[:,None];a,b,c_,d=P[i],P[i+1],P[i+2],P[i+3]
    return .5*(2*b+(c_-a)*f+(2*a-5*b+4*c_-d)*f**2+(3*b-a-3*c_+d)*f**3)
sm0=lambda q:q*q*(3-2*q)
def ribbons(c,t,p,a=1.,h=0.,x0=540):
    """دو نوار نور: پردهٔ نازک، تارهای ظریف، رگه‌های داغ و جرقه. p رویش از پا تا نوک؛ h بسته شدن (آغوش)"""
    if p<=0 or a<=0:return
    N_=76;u=np.linspace(0,1,N_);O=_spl(_RO,u);I=_spl(_RI,u);hd=p*1.12
    head=np.clip((hd-u)/.12,0,1);head=head*head*(3-2*head);tip=np.clip((1-u)/.20,0,1)**1.1;foot=np.clip(u/.05,0,1)
    br=np.sin(math.pi*u)   # بیشترین حرکت در میانه
    sh=np.sin(u*4.2-t*.9)*7*br;O=O+np.stack([sh+5*np.sin(t*.7)*br,2*np.sin(t*.8+u*3)*br],1);I=I+np.stack([np.sin(u*4.8-t*1.05+1.1)*9*br,2*np.cos(t*.7+u*3)*br],1)
    def shape(X,Y,sd):
        X=X-(52*np.clip(1-u/.26,0,1)**1.6 if sd>0 else 0)*-1
        d=x0-X;g=u*u*(3-2*u);d=d*(1-h*(.17+.72*sm0(np.clip((u-.40)/.60,0,1))));Y2=Y-h*14*g
        return x0-d if sd<0 else x0+d,Y2
    def strand(s0):return I[:,0]+(O[:,0]-I[:,0])*s0,I[:,1]+(O[:,1]-I[:,1])*s0
    rr=np.random.default_rng(21);FN=[(rr.uniform(.0,1),rr.uniform(.12,.5),rr.uniform(3.2,7.5),rr.uniform(0,6.28),rr.uniform(.35,.8),rr.uniform(.5,1)) for _ in range(30)]
    sm=lambda x,a_,b_:(lambda q:q*q*(3-2*q))(np.clip((x-a_)/(b_-a_),0,1))
    w1=.03*np.sin(t*.9+u*5);w2=.03*np.sin(t*.8+2+u*4)
    CO=[(.10+.78*sm(u,.40,.60)-.36*sm(u,.66,.92)+w1,1.,np.ones(N_)),            # رگهٔ اصلی: درون، عبور به بیرون، نوک
        (.34+.60*sm(u,.12,.52)-.10*sm(u,.6,.8)+w2,.78,1-sm(u,.60,.74)),            # رگهٔ بیرونی تا میانه
        (.96-.02*np.sin(u*9)+w1*.4,.62,1-sm(u,.30,.52)),(.03+w2*.5,.34,.35+.65*np.sin(math.pi*u)**2)]
    pr=skia.BlendMode.kScreen
    for sd in(-1,1):
        # پرده
        M_=14;vv=np.linspace(0,1,M_);XX=np.stack([strand(v)[0] for v in vv],1);YY=np.stack([strand(v)[1] for v in vv],1);px=np.empty_like(XX);py=np.empty_like(YY)
        for j in range(M_):px[:,j],py[:,j]=shape(XX[:,j],YY[:,j],sd)
        f_=.09+.27*(.5+.5*np.sin(vv[None]*11+2.4*np.sin(u[:,None]*3+t*.5)-t*.6))**2;f_=f_*(head*tip*foot)[:,None]*a
        ca=(np.clip(f_,0,1)*255).astype(np.int64);ca=((ca<<24)|(255<<16)|(222<<8)|160).ravel().tolist();q=np.arange(N_*M_).reshape(N_,M_);q=np.stack([q[:-1,:-1],q[:-1,1:],q[1:,:-1],q[1:,:-1],q[:-1,1:],q[1:,1:]],-1).ravel().tolist()
        c.drawVertices(skia.Vertices(skia.Vertices.kTriangles_VertexMode,[skia.Point(x,y) for x,y in zip(px.ravel().tolist(),py.ravel().tolist())],None,ca,q),skia.Paint(AntiAlias=True),skia.BlendMode.kDst)
        def band(X,Y,w,al,col,pr=skia.BlendMode.kSrcOver):
            """نوار با پهنای متغیر و شفافیت در طول مسیر"""
            dx,dy=np.gradient(X),np.gradient(Y);L_=np.hypot(dx,dy)+1e-6;nx,ny=-dy/L_*w/2,dx/L_*w/2;A_=(np.clip(al,0,1)*255).astype(np.int64);v=((A_<<24)|(col[0]<<16)|(col[1]<<8)|col[2]);e_=((A_*0<<24)|(col[0]<<16)|(col[1]<<8)|col[2])
            Pt=np.stack([np.stack([X+nx*k,Y+ny*k],1) for k in(1,.35,-.35,-1)],1).reshape(-1,2);cc=np.stack([e_,v,v,e_],1).ravel().tolist();qq=np.arange(len(X)*4).reshape(-1,4);qq=np.stack([qq[:-1,:-1],qq[:-1,1:],qq[1:,:-1],qq[1:,:-1],qq[:-1,1:],qq[1:,1:]],-1).ravel().tolist()
            c.drawVertices(skia.Vertices(skia.Vertices.kTriangles_VertexMode,[skia.Point(*z) for z in Pt.tolist()],None,cc,qq),skia.Paint(AntiAlias=True,BlendMode=pr),skia.BlendMode.kDst)
        for s0,am,fr,ph,sp,al in FN:
            X,Y=shape(*strand(np.clip(s0+am*np.sin(u*fr+ph+t*.32*sp),-.10,1.10)),sd);band(X,Y,np.full(N_,3.2),.44*al*head*tip**.35*foot*a*(.65+.35*np.sin(u*9-t*1.6*sp+ph)),(255,222,150))
        for s_,b,m in CO:
            X,Y=shape(*strand(s_),sd);k_=head*foot*tip**.6*m*a*b*(.76+.24*np.sin(u*8-t*2.3));W_=np.clip((1-u)/.30,0,1)**.8*(.45+.55*np.sin(math.pi*np.clip(u*1.02,0,1))**.8)*(1+.22*np.sin(u*11-t*1.4))+.07
            band(X,Y,120*W_*b,.20*k_,(240,140,24),skia.BlendMode.kScreen);band(X,Y,48*W_*b,.42*k_,(240,158,44));band(X,Y,22*W_*b,.72*k_,(255,200,96));band(X,Y,12*W_*b+1.6,k_,(255,247,222))
        # جرقه‌ها و سرِ رویش
        r2=np.random.default_rng(33+sd)
        for i in range(34):
            s0,v_,ph,z=r2.uniform(-.12,1.12),r2.uniform(.035,.085),r2.uniform(0,1),r2.uniform(.4,1);q_=(ph+t*v_)%1
            if q_>hd-.04:continue
            i_=min(int(q_*(N_-1)),N_-2);X,Y=strand(s0);X,Y=shape(X,Y,sd);f=q_*(N_-1)-i_;x=lerp(X[i_],X[i_+1],f)+10*math.sin(t*.8+i);y=lerp(Y[i_],Y[i_+1],f)
            spr(c,glow_img('white','#fff3d2',3.2),x,y,(12+18*z),a*math.sin(math.pi*q_)**.5*(.55+.45*math.sin(t*2.4*z+i*1.9)))
        if p<1:
            X,Y=shape(*strand(CO[0][0]),sd);j=min(N_-1,int(hd*(N_-1)));q_=math.sin(math.pi*min(1,p))**.5
            if j<N_-1:spr(c,star_img(),X[j],Y[j],300*q_,.95*a*q_,rot=t*60)
def s_embrace(c,t,D,cue={}):
    tl=cue.get('light',2.6);th=cue.get('hug',9.);tn=cue.get('near',7.);e=io(seg(t,tl,2.2));hh=soft(seg(t,th,2.0));h=.10*io(seg(t,tn,1.6))+.90*hh
    bx,by=breathe(t);cam=Cam(bx,by,lerp(1.10,1,outQ(seg(t,0,3)))+.06*io(seg(t,tl,D-tl)),540,1130)
    s0=outX(seg(t,.3,1.4));ly=940
    bgfan(c,cam,t,lerp(.45,.84,e)-.08*hh)
    sun(c,cam,540,ly,.5,t,lerp(170,560,e)*(1+.15*hh),lerp(.35*s0,1,e),0,lerp(620,2000,e))
    c.save();cam.ap(c,.5);flower(c,540,ly,108,seg(t,.5,4.2),lerp(.62,.72,e),rot=t*1.4,lw=3);glow(c,540,ly,lerp(90*s0,210,e),1,'white');spr(c,star_img(),540,ly,lerp(260*s0,470,e)*(1+.05*math.sin(t*2.4)),max(e,.95*s0));c.restore()
    dk=cm(lerp(.74,1,e),lerp(.76,1,e),lerp(.74,1,e),lerp(.9,1,e));ld=.76-.12*hh
    lay(c,cam,'star_land',-714,625,1.5,.7,filt=cm(lerp(.64,ld+.04,e),lerp(.66,ld,e),lerp(.62,ld,e),lerp(.9,1,e)))
    pr=soft(seg(t,.55,2.1));c.save();cam.ap(c,.86);glow(c,540,1500,lerp(300,520,e)*pr,(.30+.25*e+.25*hh)*pr,sy=.55)
    if hh>0:glow(c,540,1180,520*hh,.42*hh)
    ribbons(c,t,pr,lerp(.86,1,e),h);c.restore()
    m=outX(seg(t,.3,1.6));k=1.18;lay(c,cam,'five_man',540-790*k,1590-808*k,k,1.05,m,dy=(1-m)*220+2*math.sin(t*1.7),rot=math.sin(t*1.7)*.35,filt=cm(lerp(.62,1.02,e)+.10*hh,lerp(.68,1,e)+.08*hh,lerp(.74,.98,e)+.05*hh),shadow=24*(1-.6*e),sx=1+.006*math.sin(t*2.1))
    f_=outX(seg(t,.1,1.7));lay(c,cam,'crack_fg',-714,560,1.5,1.35,dy=(1-f_)*460,filt=dk,shadow=30)
    dust(c,t,.3+.7*e,70,41,34);frame(c,cam,t,1)
# ============ رو به کعبه
def road():
    """جادهٔ کاغذی با گره‌چینی، پرسپکتیو"""
    S_=surf(1000,1600);c=S_.getCanvas();P=skia.Path().addRect(skia.Rect.MakeWH(1000,1600));paper(c,P,'#fff0cf','#f1cd8c',edge='#fff',ew=0,sh=0,inner=False)
    g=girih(-60,-60,1060,1660,118);
    for wd,col,dy in((15,'#9a6420',4),(11,'#e9bb66',0),(4,'#fff3d0',-2)):
        c.save();c.translate(0,dy);c.drawPath(g,skia.Paint(Style=skia.Paint.kStroke_Style,StrokeWidth=wd,Color4f=C(col,1),AntiAlias=True));c.restore()
    for x in(0,1000):c.drawLine(x,0,x,1600,skia.Paint(Color4f=C('#d9a24a'),StrokeWidth=60,AntiAlias=True))
    return S_.makeImageSnapshot().withDefaultMipmaps()
def s_march(c,t,D,cue={}):
    bx,by=breathe(t);cam=Cam(bx,by,1+.13*io(seg(t,0,D)),540,1040);bgfan(c,cam,t,1);tw=cue.get('world',4.5);e=outQ(seg(t,.1,1.8));gl=outX(seg(t,tw,2.4));hy=1075
    sun(c,cam,540,hy-60,.5,t,560+260*gl,1,0,2100);c.save();cam.ap(c,.5);flower(c,540,hy-90,128,seg(t,.3,3),.9,rot=t*1.3,lw=4.2,rings=2);glow(c,540,hy-60,260,.9,'white');c.restore()
    lay(c,cam,'taw_land',-714,520,1.5,.62,shadow=18)
    c.save();cam.ap(c,.8)
    G=skia.Path();G.moveTo(-500,hy+30);G.quadTo(540,hy-26,1580,hy+30);G.lineTo(1580,2500);G.lineTo(-500,2500);G.close();paper(c,G,'#f3d6a0','#c99252',edge='#fff0cc',ew=4,sh=26)
    glow(c,540,hy+20,620,.9,sy=.35)
    # جاده
    M=skia.Matrix();M.setPolyToPoly([skia.Point(0,0),skia.Point(1000,0),skia.Point(1000,1600),skia.Point(0,1600)],[skia.Point(540-36,hy+2),skia.Point(540+36,hy+2),skia.Point(540+620,2300),skia.Point(540-620,2300)]);c.save();c.concat(M);c.drawImage(cached('road',road),0,0,LIN);c.restore()
    for w_,a_ in((60,.22),(18,.45)):
        T=skia.Path();T.moveTo(540-4,hy);T.lineTo(540+4,hy);T.lineTo(540+w_*5,2300);T.lineTo(540-w_*5,2300);T.close();c.drawPath(T,skia.Paint(Color4f=C('#fff3cf',a_*(.8+.2*math.sin(t*2))),AntiAlias=True,BlendMode=skia.BlendMode.kScreen,MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle,w_*.5)))
    # موج نور تا سراسر زمین
    c.save();c.clipPath(G,skia.ClipOp.kIntersect,True)
    for j in range(3):
        v=seg(t,tw+j*.45,2.6)
        if 0<v<1:
            r_=1500*outQ(v);c.drawOval(skia.Rect.MakeLTRB(540-r_,hy+20-r_*.34,540+r_,hy+20+r_*.6),skia.Paint(Style=skia.Paint.kStroke_Style,StrokeWidth=26*(1-v)+2,Color4f=C('#ffe6a8',.9*(1-v)),AntiAlias=True,BlendMode=skia.BlendMode.kScreen,MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle,4)))
    c.restore()
    k=1.05;o=OFF['kaaba'];I=L('kaaba');b=back(seg(t,.2,1.3));c.save();c.translate(540,hy+34);c.scale(k*(o[2]-o[0])/I.width()*b,k*(o[3]-o[1])/I.height()*b);p=skia.Paint();c.drawImage(I,-I.width()/2,-I.height(),LIN,p);c.restore();spr(c,star_img(),540,hy-185,300,.9*e)
    # صف‌های مردم؛ آرام به سوی کعبه
    ya=cue.get('yar',99);yq=outX(seg(t,ya,1.6));v_=t*.16
    for rid in range(int(v_),int(v_)+15):        # دورترین اول
        z=(rid+1-v_)/13.
        if z<=.02 or z>=1:continue
        yy=hy+44+(z**2.1)*760;h=30+250*z**1.75;hw=36+584*(yy-hy)/(2300-hy);P_=[]
        for sd in(-1,1):
            for i in range(15):
                rr=np.random.default_rng((rid,i,sd+1,77));j1,j2,j3,ph=rr.uniform(-.1,.1),rr.uniform(-.05,.05),rr.uniform(.94,1.06),rr.uniform(0,6);oo=int(rr.integers(0,10))
                x=540+sd*(hw+h*.42+i*h*.66+j1*h)
                if -200<x<1280:P_.append((j2,i,sd,yy+j2*h,x,oo,h*j3,ph))
        q0=smooth(cl(z*9))*smooth(cl((1.0-z)*7))*outX(seg(t,.1+.6*cl((yy-hy)/700),1.1))
        for j2,i,sd,y,x,oo,h_,ph in sorted(P_):
            if yq>0:glow(c,x,y-h_*.8,h_*.55,.6*yq*q0)
            person(c,y,x,oo,h_,q0,t,ph,x<540)
    c.restore()
    f_=outX(seg(t,.2,1.8));lay(c,cam,'taw_row',-714,590,1.5,1.35,dy=(1-f_)*560+3*math.sin(t*2.2),shadow=36)
    dust(c,t,1,90,51,44);frame(c,cam,t,1,v=1)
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
S=dict(end=s_end,embrace=s_embrace,march=s_march,star=s_star,five=s_five,family=s_family,crack=s_crack,tawaf=s_tawaf,father=s_father,world=s_world)
if __name__=='__main__':
    import sys,time
    out=[]
    for a in sys.argv[1:]:
        n,t=a.split(':');Sf=surf(W,H);t0=time.time();S[n](Sf.getCanvas(),float(t),13.);t1=time.time();im=post(Sf.toarray(colorType=skia.kBGRA_8888_ColorType),float(t));print(a,round(t1-t0,2),round(time.time()-t1,2));cv2.imwrite(f'prev/{n}_{t}.jpg',im);out.append(im)
    k=.5;cv2.imwrite('prev/sheet.jpg',np.hstack([cv2.resize(o,None,fx=k,fy=k,interpolation=cv2.INTER_AREA) for o in out]))
