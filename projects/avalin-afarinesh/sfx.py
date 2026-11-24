import numpy as np, wave
sr=44100; T=61.0; N=int(sr*T); out=np.zeros(N)
rng=np.random.default_rng(1)
def put(t,x,g):
    i=int(t*sr); x=x[:max(0,N-i)]; out[i:i+len(x)]+=x*g
def env(n,a,d):
    e=np.ones(n); A=int(a*sr); e[:A]=np.linspace(0,1,A)**2 if A>0 else 1
    e[A:]=np.exp(-np.linspace(0,1,n-A)*d); return e
def lp(x,k):  # one-pole lowpass k in (0,1)
    y=np.zeros_like(x); s=0
    for i,v in enumerate(x): s+=k*(v-s); y[i]=s
    return y
def whoosh(d=0.6,up=True):
    n=int(d*sr); x=rng.normal(0,1,n); t=np.linspace(0,1,n)
    k=(0.02+0.25*(t if up else 1-t)); y=np.zeros(n); s=0
    for i in range(n): s+=k[i]*(x[i]-s); y[i]=s
    e=np.sin(np.pi*t)**1.5; return y*e*3
def impact(d=1.2,f=55):
    n=int(d*sr); t=np.arange(n)/sr
    body=np.sin(2*np.pi*(f*t+ 40*(1-np.exp(-t*20))/20))*np.exp(-t*4)
    click=lp(rng.normal(0,1,n),0.3)*np.exp(-t*40)
    return body*0.9+click*0.6
def shimmer(d=2.0,base=880):
    n=int(d*sr); t=np.arange(n)/sr; y=np.zeros(n)
    for k,fr in enumerate([1,1.5,2,2.5,3,4]):
        y+=np.sin(2*np.pi*base*fr*t+k)*np.exp(-t*(1.5+k*0.4))*(0.5**k)*(0.6+0.4*np.sin(t*(9+k)))
    return y*np.minimum(1,t*8)*0.6
def pop(f=600):
    n=int(0.18*sr); t=np.arange(n)/sr
    return np.sin(2*np.pi*f*t*(1+2*np.exp(-t*30)))*np.exp(-t*25)
def glitch(d=0.25):
    n=int(d*sr); x=np.sign(np.sin(np.arange(n)/sr*2*np.pi*90))*rng.normal(0,1,n)*0.4
    gate=(np.floor(np.arange(n)/(sr*0.03))%2); return lp(x*gate,0.4)
def riser(d=1.0):
    n=int(d*sr); t=np.linspace(0,1,n); x=lp(rng.normal(0,1,n),0.1)*t**2*3
    return x+np.sin(2*np.pi*(200+600*t**2)*t*d)*t**3*0.3
put(0.0, shimmer(2.0,660),0.15)
put(2.6, riser(0.2),0.25); put(2.75, impact(1.2,48),0.5); put(2.75, glitch(0.25),0.18)
put(3.05, whoosh(0.7),0.35)
put(4.65, shimmer(1.0,1320),0.08)
put(5.55, pop(300),0.15)
put(8.7, impact(1.0,60),0.3)
put(12.2, riser(1.0),0.18); put(13.15, shimmer(2.5,523),0.3); put(13.15, impact(1.5,40),0.25)
put(14.65, whoosh(0.7),0.3)
put(16.1, shimmer(1.6,740),0.1)
put(18.15, whoosh(0.5,False),0.15)
put(19.9, whoosh(0.8),0.15)
put(23.9, glitch(0.25),0.2)
put(26.4, impact(1.2,45),0.4)
put(27.15, shimmer(1.6,880),0.2)
put(28.8, whoosh(0.6),0.3)
put(29.1, impact(1.0,70),0.15)
put(32.0, impact(1.0,55),0.35)
put(33.3, pop(420),0.2); put(34.0, pop(520),0.2)
for i in range(14): put(34.2+i*0.07, pop(500+i*40),0.05)
put(36.95, whoosh(0.7),0.3)
put(39.9, shimmer(1.5,990),0.15)
put(41.5, whoosh(0.6),0.25)
put(42.0, riser(1.2),0.18); put(43.2, shimmer(1.2,1046),0.15)
put(43.75, impact(1.4,42),0.45)
for i in range(6): put(45.6+i*0.25, pop(700+i*90),0.08)
put(47.55, whoosh(0.4),0.2)
put(50.85, impact(1.0,50),0.25); put(50.85, shimmer(1.5,523),0.15)
put(51.7, pop(380),0.25)
put(53.9, whoosh(1.0),0.18)
put(55.1, shimmer(1.6,784),0.2)
put(56.3, shimmer(3.0,523),0.18)
out=out/ max(1e-9,np.abs(out).max())*0.7
w=wave.open('/root/motion/public/sfx.wav','w'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
w.writeframes((out*32767).astype(np.int16).tobytes()); w.close(); print('ok')
