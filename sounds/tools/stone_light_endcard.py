# stone carving + rising light end card, all made in code. python3 stone_light_endcard.py out_dir
import numpy as np,wave,sys,os
SR=48000;DUR=9.6;n=int(SR*DUR);t=np.arange(n)/SR;R=np.random.default_rng(3);O=sys.argv[1];os.makedirs(O,exist_ok=True)
def band(x,lo,hi):
    f=np.fft.rfft(x);q=np.fft.rfftfreq(len(x),1/SR);f*=1/(1+(q/hi)**6)*(1-1/(1+(q/max(lo,1))**6));return np.fft.irfft(f,len(x))
env=lambda a,b,c,d:np.interp(t,[a,b,c,d],[0,1,1,0])**1.6
nz=lambda:R.standard_normal(n)
def rev(x,T=2.6,w=.35):
    m=int(SR*T);out=[]
    for k in range(2):
        ir=np.random.default_rng(k).standard_normal(m)*np.exp(-np.arange(m)/SR*6.9/T);ir=band(ir,120,4200);ir/=np.sqrt((ir**2).sum());N=n+m
        out.append(x*(1-w)+w*np.fft.irfft(np.fft.rfft(x,N)*np.fft.rfft(ir,N),N)[:n])
    return np.stack(out,1)
# 1 stone being carved as the light passes 2 light growing up the cedar 3 deep bloom 4 word touches
g=np.zeros(n);pen=np.zeros(n)
for a,d,k in[(1+(a-1.15)*.5,d*.5,k) for a,d,k in((1.15,1.05,5),(2.12,1.25,9),(3.32,.26,1),(3.50,1.45,14),(4.72,1.45,11))]:   # start, length, strokes of each word
    for q in range(k):                                       # one breath of the chisel per stroke
        c=a+d*(q+.5)/k;w_=d/k*.75;pen+=np.exp(-((t-c)/(w_*.5+.02))**2)*R.uniform(.6,1)
    for b in a+d*R.random(int(d*110)):
        i=int(b*SR);l=int(SR*R.uniform(.006,.03));g[i:i+l]+=R.standard_normal(l)*np.exp(-np.arange(l)/l*5)*R.uniform(.2,1)
stone=rev(band(g,900,6500)*.45+band(nz(),700,3600)*pen*.16+band(nz(),70,300)*pen*.5,1.2,.28)*.34
sh=np.zeros(n)
for f,a in((440,1),(660,.7),(880,.55),(1320,.35),(1760,.2)):sh+=a*np.sin(2*np.pi*f*t+2*np.sin(2*np.pi*.7*t+f))*env(3.7+(f-440)/1400,5.35,5.6,7.4)
rise=rev(sh*.10+band(nz(),1800,7000)*env(3.7,5.25,5.35,6.2)*.10,3,.6)*.55
b=np.maximum(t-5.32,0);boom=np.where(t>5.32,np.sin(2*np.pi*(46*b+9*(1-np.exp(-b*7))))*np.exp(-b*1.7)*(1-np.exp(-b*60)),0);bloom=rev(boom*.8+band(nz(),40,160)*np.where(t>5.32,np.exp(-b*2.2),0)*.6,3,.35)*.62
w=np.zeros(n)
for a,f in((3.75,440),(4.12,587.3),(4.64,659.3),(5.11,880)):
    q=np.maximum(t-a,0);w+=np.where(t>a,sum(np.sin(2*np.pi*f*k*q)*np.exp(-q*(3+2*k))/k for k in(1,2,3))*(1-np.exp(-q*300)),0)
words=rev(w*.16,3,.6)*.6
pad=np.zeros(n)
for f in(73.4,110,146.8,220,293.7):
    for d in(-.3,.25):pad+=np.sin(2*np.pi*(f+d)*t+f)*(110/f)**.4
drone=rev(pad*.045*env(.0,5.9,8.0,9.6)*(.35+.65*np.interp(t,[0,4.3,5.9],[0,.3,1])),3,.4)
M=0
for nme,x in(('kandan-sang-az-rast',stone),('noor-bala-raftan-sarv',rise),('zarbe-am-noor',bloom),('neshastan-kalame-ha',words),('bastar-am-payan',drone)):
    M=M+x;y=x/abs(x).max()*.7;q=wave.open(f'{O}/{nme}.wav','wb');q.setnchannels(2);q.setsampwidth(2);q.setframerate(SR);q.writeframes((y*32767).astype('<i2').tobytes());q.close()
M*=np.interp(t,[0,.05,8.4,9.6],[0,1,1,0])[:,None];M=np.tanh(M*1.15/abs(M).max()*1.1)*.72
q=wave.open(f'{O}/mix.wav','wb');q.setnchannels(2);q.setsampwidth(2);q.setframerate(SR);q.writeframes((M*32767).astype('<i2').tobytes());q.close()
