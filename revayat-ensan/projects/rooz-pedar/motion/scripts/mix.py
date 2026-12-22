from audio import *
# خط زمان نسخهٔ ۱ به نسخهٔ ۲ (نریشن نهایی)
_O=[0,2.94,13.3,14.75,17.15,22.35,24.95,29.55,30.68,35.55,36.98,40.55,44.1,47.05,49.8,52.75,57.1,58.5,61.2,66.95,69.15,71.95,82.25,89.1,92.4,94.0,94.75,98.8]
_N=[0,2.64,12.95,14.0,15.85,19.6,21.8,28.3,29.3,34.5,35.85,39.6,44.45,48.5,51.9,56.75,61.45,62.65,65.2,70.9,73.1,75.95,85.78,94.4,99.0,101.75,102.45,105.7]
wt=lambda t:float(np.interp(t,_O,_N))
def music():
    B=np.zeros((N+4*SR,2));P=np.zeros_like(B);D=np.zeros_like(B)
    # (شروع، پایان، بم، آکورد، شدت، کر)
    CH=[(0,3.6,38,(62,69,74),.55,0),(3.6,7.2,38,(62,65,69),.7,0),(7.2,10.3,34,(58,65,70,74),.8,0),(10.3,13.2,36,(60,64,67,72),.85,.2),
    (13.2,15.6,38,(62,65,69,74),.8,.2),(15.6,18.6,41,(60,65,69,77),1.,.6),(18.6,22.3,34,(58,62,65,74),.8,.2),(22.3,25.0,36,(60,64,67,76),.95,.35),
    (25.0,28.9,33,(57,64,69),.5,0),(28.9,30.6,33,(57,61,64,69),.45,0),
    (30.68,34.7,38,(62,66,69,74,78),1.1,1.),(34.7,37.0,43,(62,67,71,79),1.,.8),
    (37.0,40.58,38,(62,65,69),.65,0),(40.58,44.16,34,(58,62,65,70),.8,.2),(44.16,47.75,41,(60,65,69,72),.95,.5),(47.75,51.33,36,(60,64,67,72),.95,.4),(51.33,54.91,38,(62,65,69,74),.9,.3),(54.91,57.1,33,(57,61,64,69),.9,.3),(57.1,59.0,38,(62,66,69,74,78),1.,.8),
    (59.0,61.3,38,(62,65,69),.4,0),(61.3,65.0,34,(58,62,65,74),.7,.25),(65.0,69.1,31,(58,62,67,70),.75,.3),(69.1,72.4,41,(60,65,69,77),1.05,.9),
    (72.4,75.8,34,(58,62,65,70,74),.95,.5),(75.8,79.2,41,(60,65,69,77),1.05,.7),(79.2,82.6,36,(60,64,67,76),1.1,.8),(82.6,86.0,38,(62,65,69,74),.9,.4),(86.0,89.1,34,(58,62,65,74,77),1.05,.7),(89.1,91.7,36,(60,64,67,72,76),1.15,1.),(91.7,94.1,33,(57,61,64,69,73),1.,.7),(94.1,98.0,38,(62,66,69,74,78,81),1.1,.9)]
    CH=[(wt(a),wt(b),r,c,v,k) for a,b,r,c,v,k in CH]
    for a,b,r,c,v,k in CH:
        put(B,strings(c,b-a+.2,900+900*v),a-.25,v);put(B,bass(r,b-a),a-.1,.8*v)
        if k:put(B,choir([n for n in c if n>=60],b-a+.1),a-.3,k*.9)
    # سنتور: آرپژ نرم
    def arp(a,b,st,pat,v):
        i=0;a,b=wt(a),wt(b);u=a
        while u<b-.05:
            c=[c for c in CH if c[0]-.01<=u<c[1]];c=c[0][3] if c else (62,66,69,74)
            ex=[n+12 for n in c]+[n+24 for n in c[:2]];n=ex[pat[i%len(pat)]%len(ex)];vv=v*(.8+.2*(i%4==0))*rng.uniform(.85,1.1);put(P,santur(n,vv,rng.uniform(-.5,.5)),u+rng.uniform(-.008,.008))
            if i%8==6:
                for q in range(3):put(P,santur(n,vv*.45,.3,1.5),u+.06*(q+1))
            i+=1;u+=st
    arp(3.6,13.2,.6,[0,2,1,3,2,4,3,1],.6);arp(13.2,25,.485,[0,1,2,3,4,3,2,1],.62);arp(31.6,36.9,.45,[0,2,4,1,3,5,2,4],.7)
    arp(37.0,58.4,.4475,[0,2,1,3,0,4,3,2],.58);arp(61.3,72.2,.62,[0,1,2,4,3,2],.6);arp(72.4,94.0,.4575,[0,2,4,1,3,5,4,2],.66)
    for i,n in enumerate((62,66,69,74,78,81,86,90,93)):put(P,santur(n,.75,(-1)**i*.4,4.),wt(94.75)+i*.085)
    # نی در نفس‌های نریشن
    for t0,m,v in((.35,[(74,0,1.1),(77,1.1,.5),(76,1.6,.4),(74,2.,1.6)],.5),(12.7,[(81,0,.8),(79,.8,.35),(77,1.15,1.1)],.55),(24.3,[(74,0,.5),(72,.5,.4),(69,.9,2.4)],.55),(36.4,[(81,0,.6),(82,.6,.3),(81,.9,1.5)],.6),(46.3,[(77,0,.45),(79,.45,.4),(81,.85,1.9)],.6),(57.6,[(78,0,.6),(76,.6,.35),(74,.95,2.4)],.65),(71.0,[(84,0,.7),(82,.7,.4),(81,1.1,2.)],.65),(81.2,[(81,0,.5),(79,.5,.35),(77,.85,.4),(76,1.25,1.3)],.6),(90.3,[(76,0,.6),(79,.6,.5),(81,1.1,1.8)],.6),(94.2,[(81,0,.8),(79,.8,.35),(78,1.15,2.6)],.7)):put(P,ney(m,v),wt(t0))
    # دف
    def groove(a,b,bt,v0,v1):
        a,b=wt(a),wt(b);u=a;i=0
        while u<b-.02:
            v=v0+(v1-v0)*(u-a)/(b-a)
            for o,k,g in((0,'d',1.),(1,'t',.45),(1.5,'t',.35),(2,'d',.65),(2.5,'t',.4),(3,'t',.6),(3.5,'t',.3)):
                if u+o*bt<b:put(D,daf(k,v*g*rng.uniform(.9,1.1)),u+o*bt+rng.uniform(-.006,.006))
            u+=4*bt;i+=1
    groove(37.0,58.4,.895,.30,.62);groove(75.8,94.0,.915,.45,.95);groove(16.0,24.9,.97,.22,.40)
    put(D,daf('d',1.3),wt(94.1));put(D,daf('d',1.2),wt(30.68))
    M=rev(B,.30)[:N]+rev(P,.42)[:N]*1.15+rev(D,.20)[:N]*.95
    e=np.ones(N);t=np.arange(N)/SR;e*=np.clip(t/.6,0,1)*np.clip((DUR-t)/2.6,0,1)**1.2;return filt(M,'highpass',32)*e[:,None]
def effects():
    X=np.zeros((N+8*SR,2));F={k:norm(f()) for k,f in SFX.items()};os.makedirs('sfx',exist_ok=True)
    for k,a in F.items():wavfile.write(f'sfx/{k}.wav',SR,(a*32767).astype(np.int16))
    E=[('star-birth',.12,.55),('shimmer-rise',1.,.28),('light-wave',2.7,.45),('arch-whoosh',12.55,.42),('paper-sweep',16.55,.55),('stone-crack',29.45,.62),('soft-riser',26.68,.42),('sacred-open',30.66,.85),('shimmer-rise',35.4,.32),('reverse-bloom',35.1,.4),('arch-whoosh',24.2,.45),('light-wave',36.95,.5),('light-ping',40.5,.40),('light-ping',44.1,.40),('arch-whoosh',46.55,.42),('compass-spin',52.75,.34),('lock-chime',57.1,.5),('paper-sweep',57.9,.55),('light-wave',61.1,.5),('star-birth',61.2,.32),('wings-embrace',58.7,.34),('wings-embrace',69.0,.62),('reverse-bloom',70.2,.42),('light-wave',71.95,.5),('shimmer-rise',77.6,.26),('paper-sweep',81.65,.55),('light-wave',89.05,.45),('shimmer-rise',91.9,.20),('arch-whoosh',93.2,.45),('sacred-open',94.7,.40),('lock-chime',94.85,.42)]
    E=[(k,wt(t),g) for k,t,g in E]
    for i in range(5):E.append(('light-ping',13.65+i*.2,.22+.03*i))
    for k,t,g in E:put(X,F[k],t,g)
    for i in range(6):put(X,norm(block_set(i)),wt(22.35)+i*.26+.12,.34+.03*i)
    return X[:N]
def lufs(a,n='/tmp/m.wav'):
    wavfile.write(n,SR,a.astype(np.float32));o=subprocess.run(['ffmpeg','-nostats','-i',n,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr;return float(o.rsplit('I:',1)[1].split()[0])
if __name__=='__main__':
    v=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','/mnt/project-files/rooz-pedar/input/narration-v2.mp3','-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2);V=np.zeros((N,2));V[:min(N,len(v))]=v[:N]
    
    if 'remix' in sys.argv:M,X=np.load('/tmp/stM.npy').astype(float),np.load('/tmp/stX.npy').astype(float)   # فقط تراز دوباره
    else:M=music();X=effects();np.save('/tmp/stM.npy',M.astype(np.float32));np.save('/tmp/stX.npy',X.astype(np.float32))
    M*=10**((-19.5-lufs(M))/20);X*=10**((-22.5-lufs(X))/20)
    wavfile.write('music.wav',SR,(norm(M)*32767).astype(np.int16))
    # داکینگ: زیر نریشن پایین، در مکث‌ها بالا
    e=np.abs(V).max(1);k=int(.03*SR);e=np.sqrt(np.maximum(fftconvolve(e**2,np.ones(k)/k,'same'),0));g=(e>.018).astype(float)
    for w in [w for l in json.load(open('words.json')) for w in l]:g[int(max(0,w[1]-.25)*SR):int((w[2]+.22)*SR)]=1
    b=int(.35*SR);g=fftconvolve(np.pad(g,(b,b)),np.ones(2*b+1)/(2*b+1),'same')[b:-b];g=np.clip(g*1.8,0,1)
    s=int(.12*SR);g=fftconvolve(g,np.hanning(s)/np.hanning(s).sum(),'same')
    V=filt(V,'highpass',70);mus=M*10**(-(12.5*g)/20)[:,None];fx=X*10**(-(11.5*g)/20)[:,None]
    O=V+mus+fx;print('voice',lufs(V),'music',lufs(mus),'sfx',lufs(fx));i=slice(int(2.7*SR),int(6.3*SR));r=lambda a:20*np.log10(np.sqrt((a[i]**2).mean()));print('speech SNR',r(V)-r(mus+fx))
    wavfile.write('mix.wav',SR,O.astype(np.float32));print('mix',lufs(O),np.abs(O).max())
