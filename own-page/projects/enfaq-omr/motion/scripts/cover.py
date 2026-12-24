import os,sys; os.environ.setdefault('PLATES','../pl_final')
from comp import *; import typo; from cover_plate_cam import cv
from PIL import Image
S2=2
def ld(p):
    C,Z=load(p); C=np.maximum(C,0); f=1-np.exp(-(np.maximum(Z-10,0)/12)**1.4); f=np.where(Z>300,1,f)[...,None]; yy=np.linspace(0,1,H)[:,None,None]; fc=np.array(FOG)[None,None]*(.55+.9*np.exp(-((yy-.45)/.22)**2)); return (C*(1-f)+fc*f).astype(np.float32),Z
A,Z=ld('../end/cover.exr'); Bg,_=ld('../end/cover_bg.exr')
m=A.max(2,keepdims=True); A=A*np.where(m>.55,(.55+.5*(1-np.exp(-(np.maximum(m,.55)-.55)/1.1)))/np.maximum(m,1e-6),1).astype(np.float32)
yy,xx=np.mgrid[0:H,0:W].astype(np.float32); cam=cv(); c,_,_=project(np.array([[0,0,1.]]),cam)[0:3]; cx=float(project(np.array([[0,0,1.]]),cam)[0][0]); cy=float(project(np.array([[0,0,1.]]),cam)[1][0]); R=abs(float(project(np.array([[0,0,2.]]),cam)[1][0])-cy); print('coin',cx,cy,R)
def noise(seed):
    r=rs(seed); o=0
    for s,a in ((90,1.),(40,.6),(18,.42),(8,.3),(3,.22)):
        n=r.normal(size=(int(H/s)+3,int(W/s)+3)).astype(np.float32); o=o+a*cv2.resize(n,(W,H),interpolation=cv2.INTER_CUBIC)
    return o/o.std()
u=((xx-cx)*.93-(yy-cy)*.37)/R            # the coin wears away toward the upper right
e=u+.17*noise(3)-.56; k=smooth(clamp(e/.06+.5))[...,None]; disk=(np.hypot(xx-cx,yy-cy)<R*1.05)
img=A*(1-k*(yy<cy+R*1.0)[...,None])+Bg*(k*(yy<cy+R*1.0)[...,None]); edge=np.exp(-(e/.045)**2)*disk; img=img+(edge[...,None]*np.array((1.,.33,.06))*2.6*(np.hypot(xx-cx,yy-cy)<R*.995)[...,None]).astype(np.float32)
# red smoke, born on the wound, blown up and right
n=60000; r=rs(5); a=r.random(n*4)*6.283; q=np.sqrt(r.random(n*4)); P=np.stack([q*np.cos(a),q*0-.1,1+q*np.sin(a)],1); px,py,_=project(P,cam); ee=e[np.clip(py.astype(int),0,H-1),np.clip(px.astype(int),0,W-1)]; s=np.where(ee>-.05)[0][:n]; src=P[s]; n=len(s); T=5.
te=T-1.55*r.random(n)**1.15; v=np.c_[1.5+1.2*r.random(n),r.normal(size=n)*.35,.15+.55*r.random(n)]; C=lambda t:cam
img=puff(img,T,C,None,src,te,1.6,v0=v,rise=.35,turb=1.2,scale=1.4,size=.085,al=.62,dark=.45)
# grains of gold flying off
n2=4200; s2=rs(6).choice(len(src),n2); ag=rs(7).random(n2)**1.5*1.5; p2=smoke(src[s2]+0,ag,np.full(n2,.7)+rs(8).normal(size=n2)*.2,.30,1.1,1.4,1.8,np.c_[2.2*rs(9).random(n2)+.6,rs(10).normal(size=n2)*.5,.75*rs(11).random(n2)]); p1=smoke(src[s2]+0,np.maximum(ag-.02,0),np.full(n2,.7)+rs(8).normal(size=n2)*.2,.30,1.1,1.4,1.8,np.c_[2.2*rs(9).random(n2)+.6,rs(10).normal(size=n2)*.5,.75*rs(11).random(n2)])
x,y,z=project(p2,cam); x1,y1,_=project(p1,cam); br=sparkle(rs(12),n2); img=splat(img,x,y,x1,y1,.9+1.5*rs(13).random(n2)**3+.8*(br>3),np.array((1.,.42,.12))[None]*(br*(1-ag/1.55)*1.25)[:,None],sub=14)
bokeh_disc(img,[90,1010,860,150],[330,1560,300,1640],[34,44,26,28],np.array(AM),[.035,.05,.05,.03])
img=bloom(img.astype(np.float32))
L=typo.Layer()
def line(ws,fn,sz,cols,yb,maxw,gl):
    sp=sz*.26; ss=[typo.sprite(w,fn,sz) for w in ws]; tot=sum(s[3] for s in ss)+sp*(len(ws)-1); f=min(1,maxw/tot); x=W/2+tot*f/2; print(ws,round(tot),round(f,2))
    for w,s,c,g in zip(ws,ss,cols,gl): x-=s[3]*f; typo.draw(L,w,fn,sz,c,x-s[3]*(1-f)/2,yb,1.,f,0,0,g); x-=sp*f
WH=typo.WHITE; X='Vazirmatn-Black'; B='Vazirmatn-ExtraBold'
line(['هر','پولی','که'],B,122,[WH]*3,528,960,[.1]*3); line(['به','فقیر','می‌دی،'],B,122,[WH]*3,672,960,[.1]*3)
line(['انفاق','نیست!'],X,206,[WH,typo.CR],1432,985,[.12,.85])
yb=np.linspace(0,1,H)[:,None,None]; img=img*(1-.45*smooth(clamp((yb-.70)/.28))).astype(np.float32)
sh=cv2.GaussianBlur(L.a,(0,0),34); img=img*(1-.86*clamp(sh*1.7))[...,None]
g=cv2.resize(cv2.GaussianBlur(L.glow,(0,0),7),(W,H))*.55+cv2.resize(cv2.GaussianBlur(L.glow,(0,0),26),(W,H))*.5; img=img+g
d=srgb(tonemap(img,1.3)).astype(np.float32); d=d*(1-L.a[...,None])+L.c; o=finish(d,7); Image.fromarray(o).save('../end/cover.png')
t=Image.fromarray(o); w=Image.new('RGB',(1500,900),(20,20,20)); w.paste(t.resize((506,900)),(0,0)); w.paste(t.crop((0,240,1080,1680)).resize((420,560)),(530,0)); w.paste(t.crop((0,420,1080,1500)).resize((420,420)),(980,0)); w.paste(t.crop((0,240,1080,1680)).resize((135,180)),(530,600)); w.paste(t.crop((0,420,1080,1500)).resize((130,130)),(700,600)); w.save('/tmp/cv.png')
