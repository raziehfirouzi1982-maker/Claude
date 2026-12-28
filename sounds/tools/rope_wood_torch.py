# ropes, wood, torches and a heavy post, all made in code. python3 rope_wood_torch.py out_dir
import numpy as np, wave, os, sys
from scipy.signal import butter,sosfilt
SR=48000; N=SR*3; OUT=sys.argv[1]+'/'; os.makedirs(OUT,exist_ok=True)
r=np.random.default_rng(7); t=np.arange(N)/SR; HIT=14/24
def bp(x,a,b,o=2): return sosfilt(butter(o,[a,b],'band',fs=SR,output='sos'),x)
def lp(x,a,o=2): return sosfilt(butter(o,a,'low',fs=SR,output='sos'),x)
def env(a,p,b,c=1.): return np.clip((t-a)/(p-a),0,1)**c*np.clip((b-t)/(b-p),0,1)**1.6
def verb(x,d=.9,w=.25,s=1):
    n=int(SR*d); q=np.random.default_rng(s); ir=q.normal(0,1,(2,n))*np.exp(-np.arange(n)/SR*6.5/d); ir=np.stack([lp(k,3200) for k in ir]); ir/=np.sqrt((ir**2).sum(1,keepdims=True))
    F=2*N; wet=np.fft.irfft(np.fft.rfft(ir,F)*np.fft.rfft(x,F),F)[:,:N]; return np.stack([x,x])+w*wet
def stick(rate,seed,fs,decay):      # stick-slip: grains that ring in the wood / the fibres
    q=np.random.default_rng(seed); x=np.zeros(N); ph=0.
    ph=np.cumsum(rate/SR*(1+.35*lp(q.normal(0,1,N),30)*20)); k=np.where(np.diff(np.floor(ph))>0)[0]; x[k]=q.uniform(.4,1,len(k))*q.choice([-1,1],len(k),p=[.25,.75])
    o=0
    for f,g in fs:
        n=int(SR*decay*5); s=np.arange(n)/SR; ir=np.sin(2*np.pi*f*s)*np.exp(-s/decay); o=o+g*np.fft.irfft(np.fft.rfft(x,2*N)*np.fft.rfft(ir,2*N),2*N)[:N]
    return o/np.abs(o).max()
S={}
# --- slow and quiet: a steady pull at night
r=np.random.default_rng(7)
slow=lambda a,b,f,p: a+b*np.sin(2*np.pi*f*t+p)
w=r.normal(0,1,(2,N)); wind=np.stack([bp(k,90,520)*slow(.75,.25,.23,1)+.35*bp(k,500,1100)*slow(.5,.4,.31,0) for k in w]); S['night-wind-low']=wind/np.abs(wind).max()*.30
rope=stick(np.maximum(9+5*np.sin(2*np.pi*.35*t+.5),2),1,[(410,1),(760,.6),(1240,.3)],.009)*slow(.7,.3,.4,0); S['rope-creak-slow']=verb(lp(rope,1800),.6,.25,2)*.20
wood=stick(np.maximum(5.5+3*np.sin(2*np.pi*.28*t),1.5),3,[(96,1),(158,.9),(263,.5),(410,.2)],.034)*slow(.75,.25,.3,1.2); S['wood-groan-slow']=verb(lp(wood,900),1.1,.35,3)*.36
fire=lp(r.normal(0,1,N),600)*(.7+.3*lp(r.normal(0,1,N),6)*40); cr=(r.random(N)<9/SR)*r.uniform(.2,1,N); cr=bp(np.convolve(cr,np.exp(-np.arange(400)/60),'same'),1200,6000)
S['torch-flames-soft']=np.stack([fire/np.abs(fire).max()*.12+cr/np.abs(cr).max()*.05]*2)
drone=(np.sin(2*np.pi*46*t)+.5*np.sin(2*np.pi*69.3*t+1)+.25*np.sin(2*np.pi*92.4*t))*slow(.8,.2,.2,0); S['dark-drone-46hz-3s']=np.stack([drone]*2)/2*.16
# --- quick: strain, rise and a heavy stop at 14/24 s
rope=stick(38+60*np.clip(t/HIT,0,1)**2,1,[(620,1),(1130,.7),(1890,.45),(2700,.25)],.006)*env(0,.42,HIT+.12,.6); S['rope-strain-quickening']=verb(rope,.5,.15,2)*.34
wood=stick(17+34*np.clip(t/HIT,0,1)**3,3,[(128,1),(211,.9),(347,.6),(560,.35)],.022)*env(.02,.50,HIT+.05,.8); S['wood-groan-quickening']=verb(wood,.8,.25,3)*.5
# men's effort: breath and chest, no words
def grunt(a,d,f0,seed,g):
    u=np.clip((t-a)/d,0,1); q=np.random.default_rng(seed); f=f0*(1+.18*np.sin(np.pi*u)-.12*u)*(1+.02*lp(q.normal(0,1,N),25)*25); p=np.cumsum(f/SR)%1; src=(1-p)**3-.25+.22*q.normal(0,1,N)
    e=np.sin(np.pi*u)**.7*(u>0)*(u<1); x=sum(k*bp(src,c*.86,c*1.16) for c,k in((480,1),(860,.55),(2300,.16))); x=x*e; return g*x/np.abs(x).max()
men=grunt(.05,.33,96,1,.6)+grunt(.24,.36,118,2,1)+grunt(.28,.33,84,3,.8)+grunt(.31,.30,137,4,.5); S['men-effort-breath']=verb(men,.7,.3,4)*.26
wh=bp(r.normal(0,1,N),140,900)*env(.26,HIT-.02,HIT+.1,2.2); S['heavy-rise-air']=verb(wh/np.abs(wh).max(),.4,.2,5)*.30
u=np.clip(t-HIT,0,None); on=t>=HIT
sub=np.sin(2*np.pi*(41*u+30*(1-np.exp(-u*26))/26))*np.exp(-u*5.2); body=np.sin(2*np.pi*(78*u+60*(1-np.exp(-u*40))/40))*np.exp(-u*12); knock=sum(g*np.sin(2*np.pi*f*u)*np.exp(-u*k) for f,g,k in((183,.5,26),(296,.35,34),(441,.2,46)))
crack=bp(r.normal(0,1,N),900,5200)*np.exp(-u*85); dirt=lp(r.normal(0,1,N),420)*np.exp(-u*15)*4
hit=on*(1.*sub+.75*body+.6*knock+.22*crack+.35*dirt); S['heavy-post-thud']=verb(hit/np.abs(hit).max(),1.4,.30,6)*.92
deb=np.zeros(N)
for k in range(44):
    a=HIT+.05+abs(r.normal(0,.20)); i=int(a*SR); n=int(SR*.03)
    if i+n<N: s=np.arange(n)/SR; deb[i:i+n]+=r.uniform(.1,1)*np.sin(2*np.pi*r.uniform(900,3400)*s)*np.exp(-s*r.uniform(150,420))
S['small-stones-scatter']=verb(deb/np.abs(deb).max(),.5,.2,8)*.15
def save(n,x):
    w=wave.open(OUT+n+'.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x,-1,1).T*32767).astype('<i2').tobytes()); w.close()
for k,x in S.items():
    f=np.minimum(1,np.minimum(t/.012,(t[-1]-t)/.35)); x=x*f; save(k,x*.66/np.abs(x).max())
