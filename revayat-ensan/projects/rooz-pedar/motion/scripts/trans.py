from scenes import *
def bank():
    """انبوه ابر کاغذی کرم با لبهٔ دالبری؛ لبه سمت راست"""
    w,h=1500,2500;S_=surf(w,h);c=S_.getCanvas();r=np.random.default_rng(2)
    cols=[('#fff0d6','#f3dab2'),('#f8e2bf','#e6c493'),('#fbead0','#ecd0a2'),('#f1d6ab','#d9b47e')]
    for i in range(4):
        P=skia.Path();P.addRect(skia.Rect.MakeLTRB(-50,-50,1080-i*210,h+50));y=-60.
        while y<h+120:
            R_=r.uniform(110,215)*(1-.08*i);Q=skia.Path();Q.addCircle(1080-i*210+r.uniform(-30,45),y,R_);P=skia.Op(P,Q,skia.kUnion_PathOp);y+=R_*1.25
        paper(c,P,cols[i][0],cols[i][1],edge='#fffaf0',ew=5,ea=.95,sh=60,sa=.45,dy=16)
    return S_.makeImageSnapshot().withDefaultMipmaps()
def cloudwipe(c,p):
    """p ۰..۱: ابرها از دو سو بسته و باز می‌شوند؛ پوشش کامل نزدیک نیمه"""
    B=cached('bank',bank);k=inQ(cl(p/.5)) if p<.5 else 1-outQ(cl((p-.5)/.5))
    for sd in(1,-1):
        c.save()
        if sd<0:c.translate(W,0);c.scale(-1,1)
        x=lerp(-1560,-470,k);c.translate(x,-290+sd*60*(p-.5));c.drawImage(B,0,0,LIN);c.restore()
def archhole(c,p,cx,cy):
    e=inQ(p)*1.0;w=lerp(0,1150,e)
    if w<2:return None
    h=w*1.5;P=arch(cx,w,cy+h*.12,cy-h*.95,n=4,bot=cy+h*1.6);return P
def compose(c,kind,p,drawA,drawB,cx=540,cy=900,floor=1200):
    if kind=='cloud':
        (drawA if p<.5 else drawB)(c);cloudwipe(c,p);return
    if kind=='flash':
        if p<.5:
            q=inQ(p*2);c.save();c.translate(cx,cy);c.scale(1+1.5*q,1+1.5*q);c.translate(-cx,-cy);drawA(c);c.restore();c.drawColor(CI('#fff3d6',cl(q*1.05)),skia.BlendMode.kSrcOver)
        else:
            q=outQ(p*2-1);c.save();c.translate(W/2,H/2);k=lerp(1.22,1,q);c.scale(k,k);c.translate(-W/2,-H/2);drawB(c);c.restore();c.drawColor(CI('#fff3d6',cl(1-q)),skia.BlendMode.kSrcOver)
        return
    """درگاه: پایهٔ محراب روی زمین صحنه می‌نشیند و نور از آستانه بیرون می‌ریزد"""
    q=inQ(p);w=lerp(0,1180,q);z=1+1.9*q;fy=cy+(floor-cy)*z+w*.10
    k=lerp(.74,1,outQ(p));c.save();c.translate(cx,cy);c.scale(k,k);c.translate(-cx,-cy);drawB(c);c.restore();fo=1-smooth(cl((p-.80)/.19))
    if fo<=0:return
    c.saveLayerAlpha(None,int(255*fo));c.saveLayer();c.save();c.translate(cx,cy);c.scale(z,z);c.translate(-cx,-cy);drawA(c);c.restore()
    if w<3:c.restore();c.restore();return
    h=max(w*1.55,(fy-cy)+w*.55);P=arch(cx,w,fy-h*.52,fy-h,n=4,bot=fy)
    c.drawPath(P,skia.Paint(BlendMode=skia.BlendMode.kDstOut,AntiAlias=True));c.restore()
    al=cl(p*5)
    # فرش نور جلوی درگاه
    T=skia.Path();T.moveTo(cx-w,fy);T.lineTo(cx+w,fy);T.lineTo(cx+w*2.1,fy+w*1.5);T.lineTo(cx-w*2.1,fy+w*1.5);T.close()
    c.save();c.clipRect(skia.Rect.MakeLTRB(-50,fy-2,W+50,H+50));pt=skia.Paint(AntiAlias=True,BlendMode=skia.BlendMode.kScreen,MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle,max(6,w*.10)));pt.setShader(skia.GradientShader.MakeLinear([(0,fy),(0,fy+w*1.4)],[CI('#ffe9b4',.95*al),CI('#ffc660',0)]));c.drawPath(T,pt);c.restore()
    # قاب طلایی: فقط دو پایه و طاق، بدون خط پایین
    O=arch(cx,w,fy-h*.52,fy-h,n=4,bot=fy+400);c.save();c.clipRect(skia.Rect.MakeLTRB(-400,-2000,W+400,fy+3))
    for w_,col,a_,bl in((60,'#02181d',.55,24),(44,'#ffb84a',.5,18),(22,'#93601f',1,0),(17,'#e2ae58',1,0),(6,'#fff0c4',1,0)):
        pt=skia.Paint(Style=skia.Paint.kStroke_Style,StrokeWidth=w_*(.35+q*1.3),Color4f=C(col,a_*al),AntiAlias=True)
        if bl:pt.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle,bl))
        if bl==18:pt.setBlendMode(skia.BlendMode.kScreen)
        c.drawPath(O,pt)
    c.restore()
    # پله‌های کاغذی آستانه
    for i,(e,col,co2) in enumerate(((1.16,'#f3d9a8','#c99a55'),(1.34,'#fbe7c4','#dcb578'))):
        hh=w*.075;y=fy+i*hh-2;S_=skia.Path();S_.addRoundRect(skia.Rect.MakeLTRB(cx-w*e,y,cx+w*e,y+hh),hh*.2,hh*.2);c.saveLayerAlpha(None,int(255*al));paper(c,S_,col,co2,edge='#fff6df',ew=max(1.2,w*.008),sh=max(6,w*.08),dy=w*.02);c.restore()
    c.restore()
if __name__=='__main__':
    im=[]
    for kind,p,a,b in(('arch',.55,'star','five'),('cloud',.36,'five','family'),('cloud',.75,'five','family'),('flash',.35,'crack','tawaf')):
        Sf=surf(W,H);compose(Sf.getCanvas(),kind,p,lambda c:S[a](c,8,13.),lambda c:S[b](c,.8,13.));im.append(post(Sf.toarray(colorType=skia.kBGRA_8888_ColorType),0))
    cv2.imwrite('prev/tr.jpg',np.hstack([cv2.resize(o,None,fx=.45,fy=.45,interpolation=cv2.INTER_AREA) for o in im]))
