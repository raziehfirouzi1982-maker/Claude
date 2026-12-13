import cv2, numpy as np, json, sys, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from common import V, FPS
from chunks import CHUNKS
W,H=1080,1920; S=1.5
FD='/root/repo/revayat-ensan/fonts/kahroba/'
TR=json.load(open('/root/work/tracks.json'))
ENDS={'c1':3.75,'c2':5.95,'c3':8.62,'c4':12.1,'c5':15.1,'c6':16.95,'c7':19.0,'c8':21.65,'c9':24.1,'c10':26.4,'c11':27.6,'c12':34.35,'c13':34.45}
SIZE={'c5':50,'c7':48}
def hx(h): h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (0,2,4))
STY={'god':('B','#FDF4EE','#F2D1A8',0.55),'verse':('SB','#F2D1A8','#D09D70',0.7),
     'iblis':('B','#FBAFA0','#B31B40',0.9),'iverse':('SB','#EF6869','#B31B40',0.95),'end':('B','#FDF4EE','#E9B872',0.75)}
# ---------- easing
def bez(x1,y1,x2,y2):
    def f(t):
        t=min(max(t,0),1); u=t
        for _ in range(8):
            bx=3*(1-u)**2*u*x1+3*(1-u)*u*u*x2+u**3
            d=3*(1-u)**2*x1+6*(1-u)*u*(x2-x1)+3*u*u*(1-x2)
            if abs(d)<1e-6: break
            u=min(max(u-(bx-t)/d,0),1)
        return 3*(1-u)**2*u*y1+3*(1-u)*u*u*y2+u**3
    return f
eOut=bez(.22,1,.36,1); eIn=bez(.55,0,.85,.35); eIO=bez(.65,0,.35,1)
def backOut(t,s=1.9):
    t=min(max(t,0),1)-1; return t*t*((s+1)*t+s)+1
# ---------- sprites
PAD=60
def word_sprite(txt,size,style,big=1.0):
    wt,fill,glow,gs=STY[style]
    f=ImageFont.truetype(FD+f'Kahroba-{wt}.ttf',int(size*big),layout_engine=ImageFont.Layout.RAQM)
    bb=f.getbbox(txt,direction='rtl',language='fa'); w=bb[2]-bb[0]; h=bb[3]-bb[1]
    asc,desc=f.getmetrics(); Wd=w+2*PAD; Hd=asc+desc+2*PAD
    m=Image.new('L',(Wd,Hd),0); ImageDraw.Draw(m).text((PAD-bb[0],PAD),txt,font=f,fill=255,direction='rtl',language='fa')
    a=np.asarray(m,np.float32)/255
    fc=np.array(hx(fill)[::-1],np.float32)/255; gc=np.array(hx(glow)[::-1],np.float32)/255
    sh=cv2.GaussianBlur(np.roll(a,3,0),(0,0),3)*0.75           # carved dark shadow
    g1=cv2.GaussianBlur(a,(0,0),size*0.18); g2=cv2.GaussianBlur(a,(0,0),size*0.45)
    glowA=np.clip(g1*0.9+g2*0.7,0,1)*gs
    # over layer premult: shadow then fill
    oa=a+sh*(1-a); orgb=fc[None,None,:]*a[...,None]   # shadow is black
    over=np.dstack([orgb,oa]).astype(np.float32)
    add=(gc[None,None,:]*glowA[...,None]).astype(np.float32)
    cy=PAD+asc*0.62   # visual centre line of glyph body
    adv=f.getlength(txt,direction='rtl',language='fa')
    return dict(over=over,add=add,w=max(w,adv),cx=Wd/2,cy=cy,size=size)
def blurred(img,r):
    return img if r<0.4 else cv2.GaussianBlur(img,(0,0),r)
# ---------- path utils
def arc(p):
    d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; return d
def at(p,d,s):
    s=np.clip(s,0,d[-1]); i=np.clip(np.searchsorted(d,s)-1,0,len(p)-2)
    u=(s-d[i])/max(d[i+1]-d[i],1e-6); pt=p[i]*(1-u)+p[i+1]*u
    j0=max(i-2,0); j1=min(i+3,len(p)-1); tg=p[j1]-p[j0]; tg/=np.linalg.norm(tg)+1e-6
    return pt,tg
# ---------- build chunk models
CH=[]
for c in CHUNKS:
    size=SIZE.get(c['id'],56); words=[]
    for k,x in enumerate(c['w']):
        big=1.22 if (c['id']=='c13' and k==0) else 1.0
        words.append(dict(sp=word_sprite(x['w'],size,c['style'],big),t=x['start'],sig=(big>1)))
    gap=size*0.32; s=0; 
    for wd in words:
        wd['s']=s+wd['sp']['w']/2; s+=wd['sp']['w']+gap
    tr=TR[c['id']]; CH.append(dict(id=c['id'],style=c['style'],words=words,f0=tr['f0'],pts=np.array(tr['pts'])*S,
        t0=c['t0'],end=ENDS[c['id']],L=s-gap))
# ---------- grade
x=np.arange(256)/255.
curve=x+0.10*np.sin(2*np.pi*(x-0.5))*0.5*(1-np.abs(2*x-1))   # gentle S
LUT=np.clip(curve*255,0,255).astype(np.uint8)
def grade(f,t):
    f=cv2.resize(f,(W,H),interpolation=cv2.INTER_LANCZOS4)
    b=cv2.GaussianBlur(f,(0,0),1.2); f=cv2.addWeighted(f,1.35,b,-0.35,0)
    lift=np.interp(t,[13,15,28,29.6],[0,1,1,0])
    if lift>0:
        g=1-0.10*lift; lut2=np.clip(255*(x**g),0,255).astype(np.uint8); f=cv2.LUT(f,lut2)
    f=cv2.LUT(f,LUT)
    hsv=cv2.cvtColor(f,cv2.COLOR_BGR2HSV).astype(np.float32); hsv[...,1]*=1.08
    return cv2.cvtColor(np.clip(hsv,0,255).astype(np.uint8),cv2.COLOR_HSV2BGR).astype(np.float32)/255
# ---------- compositing helpers
def place(canvas_over,canvas_add,sp,pt,ang,sc,sy,blur,op,glowk):
    c,s_=math.cos(ang),math.sin(ang)
    # sprite -> canvas: translate centre to origin, scale(sc, sc*sy), rotate, translate pt
    A=np.array([[c*sc,-s_*sc*sy],[s_*sc,c*sc*sy]])
    o=np.array([sp['cx'],sp['cy']]); T=pt-A@o
    M=np.hstack([A,T[:,None]]).astype(np.float32)
    ov=blurred(sp['over'],blur)*op; ad=blurred(sp['add'],blur*0.6)*op*glowk
    h,w=ov.shape[:2]
    corners=(A@np.array([[0,0],[w,0],[0,h],[w,h]]).T).T+T
    x0,y0=np.floor(corners.min(0)).astype(int)-2; x1,y1=np.ceil(corners.max(0)).astype(int)+2
    x0,y0=max(x0,0),max(y0,0); x1,y1=min(x1,W),min(y1,H)
    if x1<=x0 or y1<=y0: return
    M2=M.copy(); M2[:,2]-=[x0,y0]
    wo=cv2.warpAffine(ov,M2,(x1-x0,y1-y0),flags=cv2.INTER_LINEAR)
    wa=cv2.warpAffine(ad,M2,(x1-x0,y1-y0),flags=cv2.INTER_LINEAR)
    R=canvas_over[y0:y1,x0:x1]; R[...,:3]=wo[...,:3]+R[...,:3]*(1-wo[...,3:]); R[...,3]=wo[...,3]+R[...,3]*(1-wo[...,3])
    canvas_add[y0:y1,x0:x1]+=wa
def spark(canvas_add,pt,inten,col,r=9):
    R_=int(r*3.2*3)+2; x0,y0=int(pt[0])-R_,int(pt[1])-R_; n_=2*R_
    yy,xx=np.mgrid[0:n_,0:n_]; d2=(xx-R_)**2+(yy-R_)**2
    k=(np.exp(-d2/(2*r*r))+0.35*np.exp(-d2/(2*(r*3.2)**2)))*inten
    xs,ys=max(x0,0),max(y0,0); xe,ye=min(x0+n_,W),min(y0+n_,H)
    if xe<=xs or ye<=ys: return
    canvas_add[ys:ye,xs:xe]+=k[ys-y0:ye-y0,xs-x0:xe-x0,None]*col
# ---------- logo
LG=cv2.imread('/root/work/assets/wordmark-cream.png',cv2.IMREAD_UNCHANGED)[176:812,167:857]
lw=520; lh=int(LG.shape[0]*lw/LG.shape[1]); LG=cv2.resize(LG,(lw,lh),interpolation=cv2.INTER_AREA).astype(np.float32)/255
LGA=LG[...,3]; LGC=LG[...,:3]
LC=(540,830)
yy,xx=np.mgrid[0:H,0:W]; VIG=np.exp(-(((xx-LC[0])/560.)**2+((yy-LC[1])/520.)**2))
def logo(img,t):
    t0=34.5
    if t<t0-0.6: return img
    v=eIO((t-(t0-0.6))/1.4)*0.55
    img=img*(1-VIG[...,None]*v)
    u=eOut((t-t0)/1.1); 
    if u<=0: return img
    sc=0.92+0.08*u; bl=(1-u)*14
    w=int(lw*sc); h=int(lh*sc)
    a=cv2.resize(LGA,(w,h)); cc=cv2.resize(LGC,(w,h))
    if bl>0.4: a=cv2.GaussianBlur(a,(0,0),bl); cc=cv2.GaussianBlur(cc,(0,0),bl)
    a=a*u
    # light sweep
    sw=(t-(t0+0.7))/1.0
    if 0<sw<1:
        gy,gx=np.mgrid[0:h,0:w]; pos=-0.3+1.6*eIO(sw)
        band=np.exp(-(((gx/w-gy/h*0.35)-pos)/0.07)**2)
        cc=np.clip(cc+band[...,None]*0.6,0,1.4)
    x0=LC[0]-w//2; y0=LC[1]-h//2
    R=img[y0:y0+h,x0:x0+w]
    glow=cv2.GaussianBlur(a,(0,0),18)*0.35*u
    R+= glow[...,None]*np.array(hx('#F2D1A8')[::-1])/255
    R[:]=cc*a[...,None]+R*(1-a[...,None])
    return img
# ---------- frame
def frame(f,n):
    t=n/FPS; img=grade(f,t)
    over=np.zeros((H,W,4),np.float32); add=np.zeros((H,W,3),np.float32)
    for ch in CH:
        k=n-ch['f0']; P=ch['pts']
        if k<0 or k>=len(P): continue
        if t<ch['t0']-0.25 or t>ch['end']+0.5: continue
        p=P[k]; d=arc(p)
        kt=round(ch['t0']*FPS)-ch['f0']; L0=arc(P[kt])[-1]
        ins=(p[:,0]>=35)&(p[:,0]<=1045)&(p[:,1]>=220)&(p[:,1]<=1470)
        ii=np.where(ins)[0]
        if len(ii)<2: continue
        a_=ii[0]; b_=a_
        while b_+1<len(p) and ins[b_+1]: b_+=1
        sa,sb=d[a_],d[b_]
        csc=min(np.clip(d[-1]/L0,0.6,1.3),(sb-sa)/ch['L'])
        gc=np.array(hx(STY[ch['style']][2])[::-1])/255
        flick=1.0
        if ch['style'] in('iblis','iverse'): flick=0.78+0.22*(0.5+0.5*math.sin(t*23.0+ch['f0']))*(0.6+0.4*math.sin(t*7.1))
        nW=len(ch['words'])
        for i,wd in enumerate(ch['words']):
            rs=wd['t']-0.06; u=(t-rs)/(0.62 if wd['sig'] else 0.5)
            if u<=0: continue
            e=eOut(u)
            xe=(t-(ch['end']+0.04*(nW-1-i)))/0.35; x_=eIn(xe) if xe>0 else 0
            if x_>=1: continue
            op=min(1,e*1.15)*(1-x_); blur=(1-e)*10+x_*6; sc=1.25-0.25*e
            pt,tg=at(p,d,sa+wd['s']*csc); nrm=np.array([tg[1],-tg[0]])
            if nrm[1]>0: nrm=-nrm
            ang=math.atan2(-tg[1],-tg[0])
            off=(1-e)*14*-1 + x_*10   # rise out of branch (from below), drift up on exit
            pos=pt+nrm*off
            sy=1.0; gk=flick
            if wd['sig']:
                th=backOut(u,2.2); sy=max(0.02,math.sin(th*math.pi/2)) if th<1 else 1-(th-1)*0.6
                flash=math.exp(-((t-(rs+0.22))/0.18)**2)
                gk=1+2.6*flash
                if flash>0.02: spark(add,pos,1.4*flash,np.array(hx('#FFE2B0')[::-1])/255,r=26)
            place(over,add,wd['sp'],pos,ang,sc*csc,sy,blur,op,gk)
        # spark leading the words
        ts=[w_['t']-0.06 for w_ in ch['words']]; ss=[w_['s']-w_['sp']['w']/2 for w_ in ch['words']]
        ts=[ts[0]-0.3]+ts+[ts[-1]+0.45]; ss=[-10]+ss+[ch['L']]
        if ts[0]<=t<=ts[-1]:
            s_=np.interp(t,ts,ss); pt,_=at(p,d,sa+s_*csc)
            fade=min(1,(t-ts[0])/0.15)*min(1,(ts[-1]-t)/0.2)
            spark(add,pt,0.9*fade,gc*0.6+0.4)
    img=img+add*0.85
    img=over[...,:3]+img*(1-over[...,3:])
    img=logo(img,t)
    return np.clip(img*255,0,255).astype(np.uint8)
if __name__=='__main__':
    mode=sys.argv[1]
    cap=cv2.VideoCapture(V)
    if mode=='prev':
        for ts in map(float,sys.argv[2:]):
            n=round(ts*FPS); cap.set(cv2.CAP_PROP_POS_FRAMES,n); ok,f=cap.read()
            cv2.imwrite(f'/root/work/prev/p_{ts:05.2f}.jpg',frame(f,n),[cv2.IMWRITE_JPEG_QUALITY,90])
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
