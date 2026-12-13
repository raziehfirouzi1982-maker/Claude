import cv2, numpy as np, json, sys, math
from PIL import Image, ImageDraw, ImageFont
from common import V, FPS
from chunks import CHUNKS
from render import grade, logo, spark, arc, hx, eOut, eIn, eIO, backOut, W, H, S, TR, FD
ENDS={'c1':3.75,'c2':5.95,'c3':8.62,'c4':12.1,'c5':15.1,'c6':16.95,'c7':19.05,'c8':21.65,'c9':24.1,'c10':26.4,'c11':27.7,'c12':34.35,'c13':34.45}
# Quranic words with full i'rab (display only)
DISP={'c3':['وَلَا','تَقْرَبَا','هَٰذِهِ','الشَّجَرَةَ'],'c7':['هَلْ','أَدُلُّكَ','عَلَىٰ','شَجَرَةِ'],'c8':['الْخُلْدِ','وَمُلْكٍ','لَا','يَبْلَىٰ']}
STY={'god':('B','#FDF4EE','#F2D1A8'),'verse':('B','#F2D1A8','#D09D70'),'iblis':('B','#FBAFA0','#B31B40'),
     'iverse':('B','#EF6869','#B31B40'),'end':('B','#FDF4EE','#E9B872'),'title':('B','#FDF4EE','#F2D1A8')}
BASE=62
PAD=50
def sprite(txt,size,style):
    wt,fill,glow=STY[style]
    f=ImageFont.truetype(FD+f'Kahroba-{wt}.ttf',int(size),layout_engine=ImageFont.Layout.RAQM)
    bb=f.getbbox(txt,direction='rtl',language='ar'); adv=f.getlength(txt,direction='rtl',language='ar')
    w=bb[2]-bb[0]; h=bb[3]-bb[1]; Wd=w+2*PAD; Hd=h+2*PAD
    m=Image.new('L',(Wd,Hd),0); ImageDraw.Draw(m).text((PAD-bb[0],PAD-bb[1]),txt,font=f,fill=255,direction='rtl',language='ar')
    a=np.asarray(m,np.float32)/255
    fc=np.array(hx(fill)[::-1],np.float32)/255; gc=np.array(hx(glow)[::-1],np.float32)/255
    sw=max(2,int(round(size*0.075)))
    st=cv2.dilate(a,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*sw+1,2*sw+1)))       # stroke
    st=cv2.GaussianBlur(st,(0,0),0.8)
    sh=cv2.GaussianBlur(np.roll(np.roll(st,int(size*0.08),0),int(size*0.04),1),(0,0),size*0.09)*0.75  # drop shadow
    halo=cv2.GaussianBlur(a,(0,0),size*0.38)*0.55                                       # soft dark halo for legibility
    under=np.clip(np.maximum(halo,sh),0,1)
    strokeC=np.array([0.03,0.04,0.07],np.float32)  # very dark warm brown (BGR)
    # build premultiplied over-layer: halo/shadow(black) -> stroke(dark) -> fill
    A=under; C=np.zeros(a.shape+(3,),np.float32)
    C=strokeC*st[...,None]+C*(1-st[...,None]); A=st+A*(1-st)
    C=fc*a[...,None]+C*(1-a[...,None]); A=a+A*(1-a)
    over=np.dstack([C,A]).astype(np.float32)
    g=np.clip(cv2.GaussianBlur(st,(0,0),size*0.22)*0.55,0,1)
    add=(gc*g[...,None]).astype(np.float32)
    return dict(over=over,add=add,adv=max(adv,w),w=w,h=h,Wd=Wd,Hd=Hd,top=PAD,cx=Wd/2,cy=PAD+h/2,size=size,gc=gc)
F3=1500.
def quad(sp,piv,pv,sc,phi,yaw):
    # sprite local coords relative to pivot point pv (in sprite px); rotate phi in plane, then yaw (3D), project
    Wd,Hd=sp['Wd'],sp['Hd']
    src=np.float32([[0,0],[Wd,0],[Wd,Hd],[0,Hd]])
    L=(src-pv)*sc
    c,s=math.cos(phi),math.sin(phi); L=L@np.array([[c,s],[-s,c]])
    X=L[:,0]*math.cos(yaw); Z=L[:,0]*math.sin(yaw); Y=L[:,1]
    k=F3/(F3+Z); dst=np.stack([X*k,Y*k],1)+piv
    return src,dst.astype(np.float32)
def put(over,add,sp,src,dst,op,blur,gk):
    x0,y0=np.floor(dst.min(0)).astype(int)-3; x1,y1=np.ceil(dst.max(0)).astype(int)+3
    x0,y0=max(x0,0),max(y0,0); x1,y1=min(x1,W),min(y1,H)
    if x1<=x0 or y1<=y0 or op<=0.003: return
    Hm=cv2.getPerspectiveTransform(src,dst-np.float32([x0,y0]))
    ov=sp['over'] if blur<0.4 else cv2.GaussianBlur(sp['over'],(0,0),blur)
    wo=cv2.warpPerspective(ov,Hm,(x1-x0,y1-y0),flags=cv2.INTER_LINEAR)*op
    wa=cv2.warpPerspective(sp['add'],Hm,(x1-x0,y1-y0),flags=cv2.INTER_LINEAR)*op*gk
    R=over[y0:y1,x0:x1]; R[...,:3]=wo[...,:3]+R[...,:3]*(1-wo[...,3:]); R[...,3]=wo[...,3]+R[...,3]*(1-wo[...,3])
    add[y0:y1,x0:x1]+=wa
def thread(over,add,a,b,col,op):
    if op<=0.01: return
    m=np.zeros((H,W),np.uint8)
    cv2.line(m,tuple(np.int32(np.round(a*4))),tuple(np.int32(np.round(b*4))),255,6,cv2.LINE_AA,shift=2)
    x0,y0=int(min(a[0],b[0]))-6,int(min(a[1],b[1]))-6; x1,y1=int(max(a[0],b[0]))+7,int(max(a[1],b[1]))+7
    x0,y0=max(x0,0),max(y0,0); x1,y1=min(x1,W),min(y1,H)
    if x1<=x0 or y1<=y0: return
    al=m[y0:y1,x0:x1].astype(np.float32)/255*op*0.85
    R=over[y0:y1,x0:x1]; R[...,:3]=col*al[...,None]+R[...,:3]*(1-al[...,None]); R[...,3]=al+R[...,3]*(1-al)
    add[y0:y1,x0:x1]+=cv2.GaussianBlur(al,(0,0),2)[...,None]*col*0.5
    cv2.circle(over,tuple(np.int32(a)),0,(0,0,0,0))
def at_x(p,x):
    xs=p[:,0]; idx=np.where(xs<=x)[0]
    if len(idx)==0 or idx[0]==0:
        if len(idx) and idx[0]==0: return p[0].copy()
        d=p[-1]-p[-6]; d/=np.linalg.norm(d)+1e-6
        return p[-1]+d*((x-p[-1,0])/(d[0] if abs(d[0])>1e-3 else -1e-3))
    j=idx[0]; u=(p[j-1,0]-x)/max(p[j-1,0]-p[j,0],1e-6); return p[j-1]*(1-u)+p[j]*u
# ---------- models
CH=[]
for c in CHUNKS:
    style='title' if c['id']=='c1' else c['style']
    size=96 if c['id']=='c1' else BASE
    texts=DISP.get(c['id'],[x['w'] for x in c['w']]); words=[]
    for k,(txt,x) in enumerate(zip(texts,c['w'])):
        sig=(c['id']=='c13' and k==0)
        words.append(dict(sp=sprite(txt,size*(1.22 if sig else 1),style),t=x['start'],sig=sig,len=14+(k%3)*9))
    gap=size*0.30; o=0
    for wd in words: wd['off']=o+wd['sp']['adv']/2; o+=wd['sp']['adv']+gap
    tr=TR[c['id']]
    CH.append(dict(id=c['id'],style=style,words=words,f0=tr['f0'],pts=np.array(tr['pts'])*S,t0=c['t0'],end=ENDS[c['id']],L=o-gap))
def frame(f,n):
    t=n/FPS; img=grade(f,t)
    over=np.zeros((H,W,4),np.float32); add=np.zeros((H,W,3),np.float32)
    for ch in CH:
        if t<ch['t0']-0.2 or t>ch['end']+0.75: continue
        nW=len(ch['words'])
        def life(i,wd,dur_in):
            u=t-(wd['t']-0.08)
            xe=(t-(ch['end']+0.05*(nW-1-i)))/0.45
            out=eIn(xe) if xe>0 else 0
            return u,out
        if ch['id']=='c1':   # centred title, not on the tree
            yaw=math.radians(-9+18*eIO((t-0.6)/3.4)); cy=845
            for i,wd in enumerate(ch['words']):
                u,out=life(i,wd,0.6)
                if u<=0 or out>=1: continue
                e=eOut(u/0.65); sp=wd['sp']
                tsc=min(1.0,820/ch['L']); X=(ch['L']/2-wd['off'])*tsc           # RTL: first word on the right
                piv=np.array([540+X*math.cos(yaw), cy+28*(1-e)-8*out]); 
                piv[0]=540+X*math.cos(yaw)*F3/(F3+X*math.sin(yaw))
                src,dst=quad(sp,piv,np.array([sp['cx'],sp['cy']]),(1.15-0.15*e)*tsc,0,yaw)
                put(over,add,sp,src,dst,min(1,e*1.3)*(1-out),(1-e)*12,1+0.8*math.exp(-((u-0.15)/0.2)**2))
            continue
        k=n-ch['f0']; P=ch['pts']
        if k<0: k=0
        if k>=len(P): k=len(P)-1
        p=P[k]; kt=round(ch['t0']*FPS)-ch['f0']; dr=np.clip(arc(p)[-1]/arc(P[kt])[-1],0.85,1.25)
        # start point inside the safe zone
        ok=(p[:,0]<=1045-np.where(p[:,1]>1050,100,0))&(p[:,0]>=35)&(p[:,1]>=200)&(p[:,1]<=1400)
        ii=np.where(ok)[0]
        if len(ii)<2: continue
        xs=p[ii[0],0]; span=xs-max(35,min(p[:,0].min(),xs))
        span=max(span, 1)
        csc=min(dr,max(0.62,(xs-35)/ch['L']) if p[:,0].min()>35 else dr)
        csc=min(csc,(xs-35)/ch['L'])
        for i,wd in enumerate(ch['words']):
            u,out=life(i,wd,0.5)
            if u<=0 or out>=1: continue
            sp=wd['sp']; xc=xs-csc*wd['off']
            a=at_x(p,xc); a[1]+=4*csc
            yaw=float(np.clip(0.8*math.asin(np.clip((xc-540)/650,-1,1)),-0.62,0.62))
            # hanging drop: thread grows, word drops with overshoot, pendulum swing (follow-through)
            d=backOut(u/0.42,1.6); Ls=(wd['len']*csc)*max(d,0.05)
            sgn=1 if i%2==0 else -1
            phi=math.radians(26)*sgn*math.exp(-4.0*u)*math.cos(2*math.pi*1.55*u)+math.radians(1.6)*math.sin(2*math.pi*0.33*t+i*1.7)
            piv=a+np.array([math.sin(phi),math.cos(phi)])*Ls
            sc=csc*(0.86+0.14*eOut(u/0.35))
            if wd['sig']: sc*=1+0.08*math.exp(-((u-0.3)/0.15)**2)
            op=min(1,u/0.16)*(1-out)
            src,dst=quad(sp,piv,np.array([sp['cx'],sp['top']]),sc,phi,yaw)
            gk=1.0
            if ch['style'] in('iblis','iverse'): gk=0.75+0.25*(0.5+0.5*math.sin(t*23+i))*(0.6+0.4*math.sin(t*7.1))
            if wd['sig']:
                fl=math.exp(-((u-0.25)/0.18)**2); gk+=2.4*fl
                if fl>0.02: spark(add,piv+np.array([0,sp['h']*sc*0.5]),1.3*fl,np.array(hx('#FFE2B0')[::-1])/255,r=24)
            topc=(dst[0]+dst[1])/2
            thread(over,add,a,topc,np.float32(0.55+0.45*sp['gc']),op)
            put(over,add,sp,src,dst,op,max(0,(1-u/0.22))*5,gk)
    img=img+add*0.8
    img=over[...,:3]+img*(1-over[...,3:])
    img=logo(img,t)
    return np.clip(img*255,0,255).astype(np.uint8)
if __name__=='__main__':
    mode=sys.argv[1]; cap=cv2.VideoCapture(V)
    if mode=='prev':
        for ts in map(float,sys.argv[2:]):
            n=round(ts*FPS); cap.set(cv2.CAP_PROP_POS_FRAMES,n); ok,f=cap.read()
            cv2.imwrite(f'/root/work/prev2/p_{ts:05.2f}.jpg',frame(f,n),[cv2.IMWRITE_JPEG_QUALITY,90])
    else:
        import subprocess
        a,b=int(sys.argv[2]),int(sys.argv[3]); out=sys.argv[4]
        cap.set(cv2.CAP_PROP_POS_FRAMES,a)
        pr=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','24','-i','-',
            '-c:v','libx264','-preset','medium','-crf','14','-pix_fmt','yuv420p',out],stdin=subprocess.PIPE)
        for n in range(a,b):
            ok,f=cap.read()
            if not ok: break
            pr.stdin.write(frame(f,n).tobytes())
        pr.stdin.close(); pr.wait()
