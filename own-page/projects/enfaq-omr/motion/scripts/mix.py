"""«انفاق عمر» soundtrack: narration + score + effects, all synthesized (numpy/scipy) on top of the repo's sound tools."""
import sys,subprocess,numpy as np,os
from scipy.io import wavfile
from scipy.ndimage import maximum_filter1d,uniform_filter1d
T=os.environ.get('SOUNDS','/home/user/claude/sounds'); sys.path.insert(0,T+'/tools')
import sacred as S, drums_launch as Q
from sacred import SR,t_,nz,filt,pan,put,rev,norm,hz,whoosh
rng=np.random.default_rng(5); DUR=59.6; N=int(DUR*SR)
def lib(n):
    p=subprocess.run(['ffmpeg','-v','error','-i',f'{T}/sfx/{n}.mp3','-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout; return np.frombuffer(p,np.float32).reshape(-1,2).astype(float)
bus=lambda:np.zeros((N,2)); M,F,A=bus(),bus(),bus()      # music, effects, ambience
db=lambda x:10**(x/20)
def p(b,a,t,g=1.,pk=1.):  # peak-normalised placement
    a=a if a.ndim==2 else pan(a); put(b,a/max(1e-9,np.abs(a).max())*pk,t,g)
# ---------- new effects for this film
def coin(d=1.5,f=2900,k=1.):
    t=t_(d); return pan(sum(np.sin(2*np.pi*f*r*t+r)*np.exp(-t*q)*g for r,q,g in((1,5,.7),(1.47,7,.6),(2.09,9,.5),(2.56,12,.35),(3.42,18,.25),(4.1,26,.2)))*k+filt(nz(d),'highpass',5000)*np.exp(-t*220)*.8)
def coin_settle(d=1.55):        # Euler's disk: the ring speeds up as it lies down
    t=t_(d); r=5.5/np.maximum(1.02-t/d,.05)**.62; ph=np.cumsum(r)/SR; w=np.maximum(0,np.cos(2*np.pi*ph))**9
    b=sum(np.sin(2*np.pi*f*t+f)*g for f,g in((2700,.5),(3960,.4),(5650,.3),(7400,.16))); return pan((b*.7+filt(nz(d),'bandpass',[2500,9000])*.5)*w*(1-.55*t/d))
def sand(d=2.,dens=1.,lo=2200,hi=9500,up=0.):
    t=t_(d)/d; g=np.abs(filt(nz(d),'lowpass',240)); g=g/g.max(); a=filt(nz(d),'bandpass',[lo,hi])*(.35+1.2*g); e=np.clip(t/.12,0,1)**1.5*np.clip((1-t)/.15,0,1)
    b=filt(nz(d),'bandpass',[500,1700])*.35; s=np.stack([a+b,np.roll(a,911)+np.roll(b,500)],-1)*e[:,None]*dens*.3
    if up: x=np.cumsum(420*2**(up*t))/SR; s+=pan(np.sin(2*np.pi*x)*t*.05*e)
    return s
def smoke(d=1.5,dark=0):
    t=t_(d); e=np.clip(t/.02,0,1)*np.exp(-t*3.0/d*1.2); return rev(np.stack([filt(nz(d),'bandpass',[500-200*dark,4200-1800*dark]),filt(nz(d),'bandpass',[500-200*dark,4200-1800*dark])],-1)*e[:,None]*.5,.35)
def tick(hi=True,v=1.):
    t=t_(.10); f=2250 if hi else 1720; return pan((np.sin(2*np.pi*f*t)*np.exp(-t*90)+.5*np.sin(2*np.pi*f*1.63*t)*np.exp(-t*130)+filt(nz(.10),'highpass',4500)*np.exp(-t*400)*.5)*v,.0)
def shatter():
    d=3.4;t=t_(d); o=rev(pan(np.tanh(1.8*np.sin(2*np.pi*np.cumsum(43*(1+1.6*np.exp(-t*14)))/SR)*np.exp(-t*1.7))),.25)
    for _ in range(170):
        s=rng.power(.45)*0+rng.exponential(.34); 
        if s<d-.4: n=rng.choice([74,78,81,86,90,93,98]); x=t_(.5); put(o,pan(np.sin(2*np.pi*hz(n)*x)*np.exp(-x*rng.uniform(9,22))*.10,rng.uniform(-.9,.9)),s)
    put(o,pan(filt(nz(1.2),'highpass',1800)*np.exp(-t_(1.2)*6)*.45),0); return o
def hatdrop():
    t=t_(.7); return rev(pan(np.sin(2*np.pi*np.cumsum(105*(1+.7*np.exp(-t*40)))/SR)*np.exp(-t*16)+filt(nz(.7),'bandpass',[250,1500])*np.exp(-t*34)*.9),.15)
def gavel():
    t=t_(.6); return rev(pan(sum(np.sin(2*np.pi*f*t)*np.exp(-t*q)*g for f,q,g in((310,26,1),(545,34,.6),(890,46,.4)))+filt(nz(.6),'bandpass',[700,4200])*np.exp(-t*90)*.9),.35)
def chainswing(d=1.1):
    t=t_(d); o=np.zeros((len(t),2))
    for _ in range(16): put(o,coin(.25,rng.uniform(4200,7800),.3)*rng.uniform(.2,.6),rng.uniform(0,d-.3))
    cr=np.sin(2*np.pi*np.cumsum(330+60*np.sin(2*np.pi*1.1*t)+rng.normal(size=len(t)).cumsum()*.02)/SR); put(o,pan(filt(np.sign(cr)*np.exp(-t*3),'bandpass',[700,2600])*.04),0); return rev(o,.2)
def bloom_g():      # "the void is filled": open major sparkle
    o=np.zeros((int(3.*SR),2)); 
    for i,n in enumerate((62,69,74,78,81,86,90)): x=t_(2.6); put(o,pan(sum(np.sin(2*np.pi*hz(n)*h*x)*np.exp(-x*(1.3+h*.9))/h**1.5 for h in(1,2,3)),(-1)**i*.5),i*.028,.3)
    return rev(o,.5)
def wrong():        # "loss": a falling, sour drop
    d=1.8;t=t_(d); f=np.cumsum(98*2**(-t*.55))/SR; a=np.tanh(2.2*np.sin(2*np.pi*f)+.8*np.sin(2*np.pi*f*1.06))*np.exp(-t*2.3); return rev(pan(a)+pan(filt(nz(d),'bandpass',[200,1200])*np.exp(-t*7)*.6),.25)
NEW={'coin-land':lambda:coin(),'coin-settle-spin':coin_settle,'sand-pour':lambda:sand(2.2),'smoke-puff':smoke,'clock-tick':tick,'life-shatter':shatter,'hat-drop':hatdrop,'judge-gavel':gavel,'scale-chains':chainswing,'void-filled-bloom':bloom_g,'loss-drop':wrong}
# ---------- effects, tied to the picture
E=F
p(E,whoosh(.6,.8,300,3000,-.5,.2),-.12,.30); p(E,coin(),.42,.42); p(E,lib('impact-deep'),.42,.35); p(E,coin(1.,3100),.98,.20); p(E,coin_settle(),1.15,.20)
p(E,lib('impact-soft'),2.62,.45); p(E,wrong(),2.66,.50); p(E,smoke(1.6),2.68,.42)
p(E,whoosh(1.5,.35,160,1800,.4,-.2),3.05,.24); p(E,sand(1.95,1.,2200,9500,1.4),4.25,.40); p(E,lib('soft-riser'),3.1,.16); p(E,bloom_g(),5.92,.42); p(E,lib('light-wave'),5.85,.22); p(E,lib('clean-sub-impact') if os.path.exists(T+'/sfx/clean-sub-impact.mp3') else wrong(),5.95,.40)
p(E,lib('whoosh-fast-pan'),8.12,.40)
for i in range(8):
    td=9.02+.155*i; p(E,coin(.7,rng.uniform(2500,3900)),td,.20); p(E,smoke(.8),td+.06,.15)
p(E,smoke(1.4,1),10.2,.16)
for u in (10.72,11.12,11.52): p(E,hatdrop(),u,.16); p(E,hatdrop(),u+.15,.09)     # the self-soothing heart
p(E,smoke(1.),11.45,.16)
for i in range(16):     # coin spinning on its edge, slowing to face us
    u=12.0+2.35*(1-(1-i/15)**1.9)**1.0; p(E,coin(.35,3300+40*i),u,.055+.004*i)
p(E,lib('metal-shing') if os.path.exists(T+'/sfx/metal-shing.mp3') else coin(),14.35,.12); p(E,lib('reverse-bloom'),15.40-3.15,.20); p(E,lib('cymbal-reverse-to-cut'),15.40-1.48,.20)
p(E,shatter(),15.40,.80); p(E,lib('boom-sub-crack'),15.40,.42)
p(A,sand(4.6,.6,1800,7000),16.55,.085)                                          # ayah: only the hourglass
p(E,whoosh(1.0,.72,140,2600,0,0),20.35,.42); p(E,lib('dive-into-wool'),20.75,.18)
p(E,sand(2.1,.8),21.1,.13); p(E,sand(2.0,1.,2200,9500,1.1),23.15,.32); p(E,whoosh(1.7,.5,120,1200,-.6,.6),23.1,.14)
p(E,bloom_g(),24.93,.42); p(E,lib('light-wave'),24.85,.20); p(E,lib('relay-click'),24.98,.16); p(E,lib('relay-click'),25.12,.10)
p(E,lib('whoosh-fast-pan'),27.12,.34); p(E,sand(1.9,1.),28.3,.24); p(E,smoke(2.4,1),28.85,.22); p(E,wrong(),30.00,.60); p(E,lib('impact-soft'),30.0,.35)
p(E,lib('whoosh-soft'),31.1,.24); p(E,sand(1.6,1.,2200,9500,1.1),32.45,.30); p(E,bloom_g(),34.08,.42); p(E,lib('bag-pop'),34.05,.28); p(E,whoosh(.7,.3,200,1800),33.95,.22)
p(E,whoosh(1.9,.45,140,1500,.3,-.3),34.8,.22)
for i,u in enumerate(np.linspace(35.4,37.0,22)): p(E,lib('bag-pop') if i%2 else lib('pop-ui'),u+rng.uniform(-.02,.02),.09+.003*i)
p(E,sand(2.2,1.),36.9,.24); p(E,smoke(2.,1),37.4,.20); p(E,wrong(),38.95,.68); p(E,lib('boom-sub-crack'),38.97,.32); p(E,smoke(2.,1),39.2,.40)
p(E,lib('light-ping'),39.9,.12); p(E,lib('shimmer-rise'),41.55,.10); p(E,bloom_g(),41.80,.32); p(E,lib('glass-bloom'),41.76,.16)
p(E,sand(3.0,.8,1600,6500),42.7,.16); p(E,smoke(2.2,1),43.6,.13)
p(E,whoosh(1.0,.85,250,2400,.2,0),47.0,.26); p(E,hatdrop(),47.92,.55); p(E,gavel(),47.94,.42); p(E,hatdrop(),48.20,.16); p(E,chainswing(),48.0,.11)
p(E,chainswing(),49.4,.13); p(E,bloom_g(),49.40,.34); p(E,chainswing(),51.1,.13); p(E,wrong(),51.04,.40); p(E,smoke(2.,1),51.1,.24)
p(E,lib('reverse-bloom'),53.55-3.15,.16); p(E,whoosh(.9,.8,200,3000,0,0),52.95,.30); p(E,lib('sacred-open') if False else bloom_g(),53.55,.30); p(E,sand(1.7,.9),53.6,.22)
p(E,whoosh(1.1,.9,900,5200,.3,0),55.85,.13); p(E,lib('light-ping'),56.90,.34); p(E,bloom_g(),56.94,.32); p(E,lib('impact-soft'),56.93,.22)
# ---------- score (D minor → D major). 116 bpm from 20.80 so bars land on the green hit (24.94)
b=60/116; B0=20.80
strg=lambda n,d,t,g,**k: put(M,S.strings(n,d,**k),t,g)
for i in range(6): put(M,tick(i%2==0),.1+i*.5+0,.10)                                    # a clock is running from the first frame
strg([38,45,50],2.4,.0,.55,at=.6); put(M,S.bass(38,2.2),.42,.5)
strg([50,57,62,65],2.3,3.45,.55,br=1500,at=1.6)
for i,n in enumerate((62,65,69,74,77,81,86,89)): put(M,S.santur(n,1.,(-1)**i*.4),4.35+i*.2,.42)
strg([50,57,62,66,69],1.9,5.95,.80,br=2100,at=.12); put(M,S.choir([62,66,69],1.5,at=.15),5.95,.42); put(M,S.bass(38,1.8),5.95,.7)
for i,n in enumerate((74,78,81,78,74)): put(M,S.santur(n,.8,(-1)**i*.4),6.55+i*.31,.30)
strg([46,53,58,61],2.6,8.3,.42,at=.35); put(M,S.bass(34,2.8),8.35,.40)
for i in range(8): put(M,Q.pluck(hz([58,61,65,61][i%4]),.6),8.40+i*.31,.10)
strg([45,52,57,60],1.4,10.4,.42,at=.7)
for i in range(7): put(M,tick(i%2==0),12.1+i*.5,.15)                                     # nothing left but the clock
strg([50,57],2.9,12.3,.30,br=800,at=2.2); 
strg([50,57,62,66,69,74],1.2,15.42,1.0,br=2600,at=.05,rl=1.3); put(M,S.choir([62,69,74],1.0,at=.06,rl=1.4),15.42,.65); put(M,S.bass(38,1.0),15.42,.9)
def drive(t0,t1,g=1.,k=True):
    i0=int(np.ceil((t0-B0)/(b/2)-1e-6)); i=i0
    while B0+i*b/2<t1-.05:
        t=B0+i*b/2; s=i%8
        if s in(0,3,5): put(M,Q.daf('dum',.9),t,.20*g)
        elif s in(2,6): put(M,Q.daf('tak',.9),t,.17*g)
        else: put(M,Q.daf('ghost',.8),t,.11*g)
        if k and s in(0,5): put(M,Q.kick(),t,.17*g)
        i+=1
def ost(t0,t1,seq,g=.10):
    i=0
    while t0+i*b/2<t1-.08: put(M,Q.stab([hz(seq[i%len(seq)]),hz(seq[i%len(seq)]+12)],.17,2300),t0+i*b/2,g*(1.15 if i%4==0 else .8)); i+=1
put(M,Q.taiko(),B0,.42); drive(B0,24.90,.9); ost(B0,24.90,[50,50,53,50,57,50,53,52],.075); put(M,S.bass(38,4.),B0,.55); strg([50,57,62],3.9,B0,.40,at=.8)
put(M,Q.taiko(),24.94,.50); drive(24.94,27.25,1.); ost(24.94,27.2,[50,54,57,62,57,54],.075); strg([50,57,62,66,69],2.2,24.94,.75,br=2300,at=.08); put(M,S.choir([62,66,69],1.9,at=.1),24.94,.35); put(M,S.bass(38,2.2),24.94,.7)
drive(27.4,30.0,.55,False); strg([49,55,58,61],2.6,27.45,.34,at=1.1); put(M,S.bass(37,2.6),27.35,.34)
put(M,Q.braam(34.6,2.2),30.0,.22); 
B1=31.14; drive(B1,34.0,.9); ost(B1,34.0,[50,50,53,50,57,50,53,52],.075); put(M,S.bass(38,2.9),B1,.55); strg([50,57,62],2.7,B1,.40,at=.6)
put(M,Q.taiko(),34.08,.45); strg([50,57,62,66,69],.9,34.08,.75,br=2300,at=.06); put(M,S.bass(38,1.0),34.08,.7); drive(34.2,38.9,1.05)
for i,ns in enumerate(([46,53,58,62],[48,55,60,64],[49,55,58,64])): strg(ns,1.25,34.95+i*1.32,.50+.1*i,br=1600+300*i,at=.2); put(M,S.bass(ns[0]-12,1.25),34.95+i*1.32,.6)
ost(34.95,38.85,[58,62,65,62,60,64,67,64],.085)
put(M,Q.braam(32.7,2.6),38.98,.34); put(M,Q.taiko(50,2.),38.98,.5)
strg([50,57,62,66],2.9,40.0,.42,at=1.2); put(M,S.choir([62,69],2.2,at=.9),40.0,.26)
for i,n in enumerate((74,81,86)): put(M,S.santur(n,.8,(-1)**i*.4),41.80+i*.10,.34)
strg([50,57,61,65],3.2,42.5,.42,at=1.0); strg([46,53,58,61],1.6,44.3,.42,at=.6)
u=42.9; st=.52
while u<45.5: put(M,tick(True),u,.13); u+=st; st*=.90
for i in range(5): put(M,Q.taiko(52,1.2),45.66+i*b,.20+.035*i)
strg([45,52,57],2.0,45.7,.38,at=1.4)
strg([50,57,62,66,69],1.6,49.38,.62,br=2000,at=.12); put(M,S.bass(38,1.5),49.38,.6); put(M,S.choir([62,66],1.1,at=.12),49.38,.26)
strg([49,55,58,61],2.1,51.02,.34,at=.12); put(M,S.bass(37,2.2),51.02,.34)
for i in range(7): put(M,tick(i%2==0),51.75+i*.26,.10+.01*i)
strg([50,57,62,66,69],4.6,53.6,.62,br=2200,at=.35,rl=1.4); put(M,S.choir([62,66,69,74],3.2,at=.8,rl=1.8),53.7,.36); put(M,S.bass(38,3.3),53.6,.45); put(M,S.bass(38,1.6,rl=1.0),56.93,.42)
for i,n in enumerate((62,66,69,74,78,81,86,81,78,74)): put(M,S.santur(n,.8,(-1)**i*.45),53.75+i*.31,.34)
for i,n in enumerate((86,81,74)): put(M,S.santur(n,.9,(-1)**i*.3),56.96+i*.42,.32)
M=rev(M,.10)[:N]
# the ayah stands alone: no instruments at all between these times
t=np.arange(N)/SR; quiet=1-np.clip((t-16.0)/.55,0,1)*np.clip((20.72-t)/.12,0,1); M*=quiet[:,None]; F*=(1-.75*np.clip((t-16.45)/.4,0,1)*np.clip((20.36-t)/.1,0,1))[:,None]
# ---------- voice + sidechain
def voice():
    f='/mnt/project-files/enfaq-omr/نریشن-انفاق-عمر.mp3'
    r=subprocess.run(['ffmpeg','-v','error','-i',f,'-af','highpass=f=75,equalizer=f=240:t=q:w=1:g=-1.5,equalizer=f=3600:t=q:w=1.1:g=2,acompressor=threshold=-22dB:ratio=2.6:attack=8:release=140:makeup=4,deesser=i=.25','-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout; return np.frombuffer(r,np.float32).astype(float)
v=voice(); V=np.zeros(N); V[:min(N,len(v))]=v[:N]; V*=db(-1.5)/np.abs(V).max()
env=uniform_filter1d(maximum_filter1d(np.abs(V),int(.12*SR)),int(.16*SR)); duck=np.clip(env/.16,0,1)
rms=lambda x:np.sqrt((x**2).mean()); M*=db(-23.0)/rms(M); F*=.74; 
gm=1-(1-db(-7.0))*duck; gf=1-(1-db(-4.0))*duck
X=np.stack([V,V],-1)*.86+M*gm[:,None]*1.0+F*gf[:,None]+A
X*=np.clip((DUR-t)/.9,0,1)[:,None]**1.2
if __name__=='__main__':
    os.makedirs('out',exist_ok=True)
    def wr(n,a): wavfile.write(f'out/{n}.wav',SR,(np.clip(a,-1,1)*32767).astype(np.int16))
    pk=np.abs(X).max(); wr('mix_raw',X/max(1,pk*1.02)); wr('music',M/np.abs(M).max()*.8); wr('fx',F/np.abs(F).max()*.8)
    I=float(subprocess.run('ffmpeg -nostats -hide_banner -i out/mix_raw.wav -af ebur128 -f null - 2>&1 | grep "I:" | tail -1',shell=True,capture_output=True,text=True).stdout.split()[1]); G=round(-14.0-I,2); print('gain',G)
    subprocess.run(f'ffmpeg -v error -y -i out/mix_raw.wav -af "volume={G}dB,alimiter=limit=0.80:attack=3:release=80:level=0" -ar 48000 out/mix.wav',shell=True)
    for w in ('mix',): print(subprocess.run(f'ffmpeg -nostats -hide_banner -i out/{w}.wav -af ebur128=peak=true -f null - 2>&1 | tail -12 | grep -E "I:|Peak|LRA:"',shell=True,capture_output=True,text=True).stdout)
    a=np.sqrt(uniform_filter1d((M*gm[:,None]).mean(1)**2,SR//4).clip(0))[::SR]; c=np.sqrt(uniform_filter1d(V**2,SR//4).clip(0))[::SR]; d=np.sqrt(uniform_filter1d((F*gf[:,None]).mean(1)**2,SR//4).clip(0))[::SR]
    print('sec voice music fx dB'); print(' '.join(f'{i}:{20*np.log10(x+1e-5):.0f}/{20*np.log10(y+1e-5):.0f}/{20*np.log10(z+1e-5):.0f}' for i,(x,y,z) in enumerate(zip(c,a,d))))
    if '--new' in sys.argv:
        for k,f in NEW.items(): wr('new_'+k,norm(f()))
