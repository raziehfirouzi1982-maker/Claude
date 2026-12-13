# Concept 3: "two separate worlds" — warm God side / cold-crimson Iblis side split by a glowing seam
import cv2, numpy as np, json, sys, math
from common import V, FPS
from render import grade, logo, spark, hx, eOut, eIn, eIO, backOut, W, H
from render2 import sprite, quad, put, F3
import render2
render2.STY['gold']=('B','#F6CF86','#B57A35')
LW=json.load(open('/root/repo/revayat-ensan/projects/derakht-behesht/transcript/words.json'))
# word onsets from CTC forced alignment (wav2vec2 fa) — whisper starts drifted up to 1.1 s early
FA=json.load(open('/root/work/fa_words.json'))
for li,wi,w,a,b in FA:
    LW[li]['words'][wi]['start']=a-0.03; LW[li]['words'][wi]['end']=min(b,a+1.6)
DISP={3:['وَلَا','تَقْرَبَا','هَٰذِهِ','الشَّجَرَةَ'],
      6:['هَلْ','أَدُلُّكَ','عَلَىٰ','شَجَرَةِ','الْخُلْدِ','وَمُلْكٍ','لَا','يَبْلَىٰ']}
def clip01(x): return max(0.,min(1.,x))
def ss(a,b,x):
    u=np.clip((x-a)/(b-a),0,1); return u*u*(3-2*u)
TC=12.92           # the crack lands on «اما»
SEAM0=540
YY=np.arange(H,dtype=np.float32)[:,None]; XX=np.arange(W,dtype=np.float32)[None,:]
def seam_x(t):
    return SEAM0+11*np.sin(YY/250.+0.7*t)+5*np.sin(YY/83.-1.4*t)            # (H,1)
def front_y(t):    # crack front, top -> bottom
    return -60+2040*eOut(clip01((t-TC)/0.62))
_U=np.linspace(0,1,400); _E=np.array([eOut(u) for u in _U])
TPASS=(TC+0.62*np.interp(np.clip((YY+60)/2040,0,1),_E,_U)).astype(np.float32)   # time the crack front passes row y
def split_amt(t):  # whole-split strength (closes at the end)
    return 1-eIO(clip01((t-28.7)/1.1))
# ---------------- text blocks
def wrap(sps,width,gap):
    rows=[[]]; w=0
    for s in sps:
        a=s['adv']*s['_k']
        if rows[-1] and w+gap+a>width: rows.append([]); w=0
        w+=(gap if rows[-1] else 0)+a; rows[-1].append(s)
    return rows
class Block:
    def __init__(s,line,size,style,width,cx,cy,sig=None,sigk=1.3,yaw=0.0):
        L=LW[line-1]['words']; txt=DISP.get(line,[x['w'].replace('«','').replace('»','') for x in L])
        s.words=[]
        for k,(tx,x) in enumerate(zip(txt,L)):
            big=sigk if sig==k else 1.0
            sp=sprite(tx,size*big,'gold' if sig==k else style); sp['_k']=1.0; sp['t']=x['start']; sp['sig']=(sig==k)
            s.words.append(sp)
        gap=size*0.28; rows=wrap(s.words,width,gap); lh=size*1.5
        tot=len(rows)*lh
        for r,row in enumerate(rows):
            rw=sum(w['adv'] for w in row)+gap*(len(row)-1); x=rw/2
            for w in row:                       # RTL: first word at the right
                w['rx']=x-w['adv']/2; w['ry']=-tot/2+lh*(r+0.5); x-=w['adv']+gap
        s.cx,s.cy,s.yaw,s.t0,s.t1=cx,cy,yaw,L[0]['start'],L[-1]['end']
        s.style=style
def draw_block(over,add,b,t,anchor,sc,op,exit_t,yaw):
    n=len(b.words)
    for i,w in enumerate(b.words):
        u=t-(w['t']-0.06)
        if u<=0: continue
        xe=(t-(exit_t+0.035*i))/0.42; out=eIn(clip01(xe))
        if out>=1: continue
        e=eOut(clip01(u/0.55)); sy=backOut(clip01(u/0.42),1.7)
        a=min(1,u/0.22)*(1-out)*op
        X=w['rx']*sc; Y=w['ry']*sc+(26*(1-e)-18*out)*sc
        Z=X*math.sin(yaw); k=F3/(F3+Z)
        piv=np.array([anchor[0]+X*math.cos(yaw)*k, anchor[1]+Y])
        ssc=sc*(1.0+0.12*(1-e))
        src,dst=quad(w,piv,np.array([w['cx'],w['cy']]),ssc,0,yaw)
        # vertical squash/stretch for the drop-in (anticipation -> overshoot)
        c=dst.mean(0); dst=(dst-c)*np.array([1,max(0.55,sy)],np.float32)+c
        gk=1.0
        if b.style in('iblis','iverse'):
            gk=0.8+0.35*(0.5+0.5*math.sin(t*19+i*1.3))*(0.6+0.4*math.sin(t*6.3+i))
        if w['sig']:
            fl=math.exp(-((u-0.32)/0.2)**2); gk+=2.6*fl
            if fl>0.02: spark(add,piv,1.4*fl,np.array(hx('#FFE2B0')[::-1])/255,r=26)
        put(over,add,w,src.astype(np.float32),dst.astype(np.float32),a,max(0,1-u/0.3)*8+out*7,gk)
# layout: left column (God) 35..500 ; right column (Iblis) 580..945
B1=Block(1,82,'title',1000,540,900)
B2=Block(2,68,'god',900,540,900)
B3=Block(3,80,'verse',900,540,900)
B4=Block(4,72,'god',420,540,900)
B5=Block(5,60,'iblis',360,762,1010)
B6=Block(6,66,'iverse',360,762,1010)
B7=Block(7,60,'iblis',360,762,1030)
B8a=Block(8,80,'end',900,540,0)
B8a.words=B8a.words[:4]
B8b=Block(8,80,'end',900,540,0,sig=4,sigk=1.32)
B8b.words=B8b.words[4:]
for b in (B8a,B8b):    # re-centre each half as its own row
    gap=80*0.28; rw=sum(w['adv'] for w in b.words)+gap*(len(b.words)-1); x=rw/2
    for w in b.words: w['rx']=x-w['adv']/2; w['ry']=0; x-=w['adv']+gap
WARM=np.array(hx('#F2D1A8')[::-1],np.float32)/255; GOLD=np.array(hx('#FFE2B0')[::-1],np.float32)/255
CRIM=np.array(hx('#EF6869')[::-1],np.float32)/255
rng=np.random.default_rng(7)
MOTES=[(rng.uniform(40,500),rng.uniform(0,1),rng.uniform(0.02,0.05),rng.uniform(0,6.3),rng.uniform(1.5,3.2)) for _ in range(26)]
EMBERS=[(rng.uniform(580,1040),rng.uniform(0,1),rng.uniform(0.05,0.11),rng.uniform(0,6.3),rng.uniform(1.6,3.6)) for _ in range(30)]
from scipy.ndimage import gaussian_filter1d
_C=np.load('/root/work/camdx.npy'); _px=np.cumsum(_C[0]); _py=np.cumsum(_C[1])
CORX=(gaussian_filter1d(_px,16,mode='nearest')-_px)/1.5; CORY=(gaussian_filter1d(_py,16,mode='nearest')-_py)/1.5
ZOOM=1.035
def stab(f,n):
    h,w=f.shape[:2]; M=np.float32([[ZOOM,0,(1-ZOOM)*w/2+CORX[n]],[0,ZOOM,(1-ZOOM)*h/2+CORY[n]]])
    return cv2.warpAffine(f,M,(w,h),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
def frame(f,n):
    t=n/FPS; img=grade(stab(f,n),t)
    # ---- two worlds
    warm=np.clip(img*np.array([0.86,1.01,1.14],np.float32)*1.08+0.02,0,1)
    g=img.mean(2,keepdims=True)
    cold=np.clip((g*0.6+img*0.4)*np.array([0.86,0.78,1.12],np.float32)*0.74,0,1)
    wk=1-0.5*eIO(clip01((t-29.3)/1.0))                       # warm grade eases off on the bright final tree
    img=img*(1-wk)+warm*wk
    sx=seam_x(t); fy=front_y(t); sa=split_amt(t)
    if t>TC-0.05 and sa>0.001:
        d=XX-sx                                               # (H,W)
        grow=np.clip((t-TPASS)*2200-d,0,None)/140             # cold floods from the seam outward
        m=1/(1+np.exp(-d/16.))*np.clip(grow,0,1)*(YY<fy)*sa
        # shock: right half nudged outward right after the crack
        img=img*(1-m[...,None])+cold*m[...,None]
    over=np.zeros((H,W,4),np.float32); add=np.zeros((H,W,3),np.float32)
    # ---- seam light
    if TC-0.45<t<30.2:
        if t<TC:                                              # anticipation: faint flicker of the coming line
            ft=(t-(TC-0.45))/0.45; inten=0.18*ft*(0.5+0.5*math.sin(t*61))
            ymask=np.ones((H,1),np.float32)
        else:
            inten=1.0 if t<28.7 else 1-eIO(clip01((t-28.7)/1.1))
            inten*= 0.9+0.1*math.sin(t*5.3)
            ymask=np.clip((fy-YY)/40,0,1)
        if t>29.2: inten+=1.6*math.exp(-((t-29.62)/0.16)**2)     # closing flash with the dissolve
        d=XX-sx
        core=np.exp(-(d/1.6)**2); bl1=np.exp(-(d/9.)**2); bl2=np.exp(-(d/40.)**2)
        L=(core*0.9+bl1*0.35+bl2*0.16)*ymask*inten
        add+=L[...,None]*(0.55*np.ones(3,np.float32)+0.45*GOLD)
        if TC<=t<TC+0.75:                                     # crack head spark
            k=int(np.clip(fy,0,H-1)); spark(add,np.array([float(sx[k,0]),fy]),1.8*(1-eIn(clip01((t-TC)/0.75))),GOLD,r=20)
        if TC<=t<TC+0.5:                                      # shock flash
            add+=0.09*math.exp(-((t-TC-0.06)/0.16)**2)
    # ---- particles: golden motes drift down on the left, crimson embers rise on the right
    if 3.6<t<29.6:
        fade=clip01((t-3.6)/1.2)*(1-clip01((t-28.6)/1.0))
        for (x,p,v,ph,r) in MOTES:
            y=220+((p+v*t)%1)*1250; xx=x+14*math.sin(t*0.7+ph)
            q=(p+v*t)%1; spark(add,np.array([xx,y]),0.10*fade*(0.6+0.4*math.sin(t*2+ph))*math.sin(math.pi*q),GOLD,r=r)
        if t>TC:
            ef=fade*clip01((t-TC-0.2)/0.8)
            for (x,p,v,ph,r) in EMBERS:
                y=1470-((p+v*t)%1)*1250; xx=x+20*math.sin(t*1.3+ph)
                if xx>945 and y>1050: continue
                q=(p+v*t)%1; spark(add,np.array([xx,y]),0.14*ef*(0.5+0.5*math.sin(t*9+ph))*math.sin(math.pi*q),CRIM,r=r)
    # ---- text
    E=lambda b,extra=0.35: b.t1+extra
    draw_block(over,add,B1,t,(540,900),1.0,1.0,3.7,math.radians(-6+12*eIO((t-0.6)/3.0)))
    draw_block(over,add,B2,t,(540,900),1.0,1.0,5.98,0.0)
    # verse: centre, then lifts to an "echo" at the top; at the crack it slides into God's half
    up=eIO(clip01((t-8.66)/0.8)); sl=eIO(clip01((t-(TC+0.05))/0.8))
    vx=540+(272-540)*sl; vy=900+(400-900)*up; vsc=1-0.30*up-0.12*sl; vop=1-0.38*up
    draw_block(over,add,B3,t,(vx,vy),vsc,vop,28.55,math.radians(8)*sl)
    s4=eIO(clip01((t-(TC-0.3))/0.9))     # God's warning slides into God's half and stays, facing Iblis
    draw_block(over,add,B4,t,(540+(272-540)*s4,1035+(985-1035)*s4),1-0.14*s4,1-0.1*s4,28.4,math.radians(8)*s4)
    # Iblis half
    draw_block(over,add,B5,t,(762,1000),1.0,1.0,16.85,math.radians(-9))
    up6=eIO(clip01((t-21.9)/0.75))
    draw_block(over,add,B6,t,(762,1000+(410-1000)*up6),1-0.3*up6,1-0.38*up6,28.55,math.radians(-9))
    draw_block(over,add,B7,t,(762,1040),1.0,1.0,28.25,math.radians(-9))
    # ending, unified world
    draw_block(over,add,B8a,t,(540,790),1.0,1.0,34.16,0.0)
    draw_block(over,add,B8b,t,(540,925),1.0,1.0,34.26,0.0)
    img=img+add*0.8
    img=over[...,:3]+img*(1-over[...,3:])
    img=logo(img,t)
    return np.clip(img*255,0,255).astype(np.uint8)
if __name__=='__main__':
    mode=sys.argv[1]; cap=cv2.VideoCapture(V)
    if mode=='prev':
        for ts in map(float,sys.argv[2:]):
            n=round(ts*FPS); cap.set(cv2.CAP_PROP_POS_FRAMES,n); ok,f=cap.read()
            cv2.imwrite(f'/root/work/prev3/{ts:05.2f}.jpg',frame(f,n),[cv2.IMWRITE_JPEG_QUALITY,90])
    else:
        a,b,out=int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
        cap.set(cv2.CAP_PROP_POS_FRAMES,a)
        wr=cv2.VideoWriter(out,cv2.VideoWriter_fourcc(*'mp4v'),FPS,(W,H))
        for n in range(a,b):
            ok,f=cap.read()
            if not ok: break
            wr.write(frame(f,n))
        wr.release()
