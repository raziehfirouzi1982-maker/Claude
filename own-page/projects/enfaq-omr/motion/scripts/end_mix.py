# soundtrack with the alternate ending: the approved mix untouched + a new tail layer that starts after 58.2 s
import mix as m, numpy as np
from mix import S,SR,db,p,put,rev,wavfile
from scipy.io import wavfile
sr,o=wavfile.read('out/mix.wav'); assert sr==48000; END=62.0
o=o.astype(float)/32768; n=int(END*sr); base=np.zeros((n,2)); base[:len(o)]=o
m.N=int(END*SR); L=np.zeros((m.N,2)); E=np.zeros((m.N,2))
put(L,S.strings([38],3.1,at=.7,rl=1.0),58.3,.5)
put(L,S.strings([50,57,62,66],2.9,br=1700,at=.8,rl=1.0),58.35,.6)
put(L,S.choir([62,66,69],2.0,at=.7,rl=1.0),59.2,.30)
for t,k in ((58.44,69),(58.56,71),(58.72,74),(58.90,73),(59.02,74),(59.16,78)): put(L,S.santur(k,.8,.25 if k%2 else -.25),t,.30)
put(L,S.bass(38,2.0,rl=1.0),59.78,.6)
p(E,m.sand(1.5,1.,2200,9500,1.0),58.35,.30); p(E,m.bloom_g(),59.80,.36); p(E,m.lib('light-ping'),59.86,.15)
for t,v in ((60.80,.13),(61.30,.10),(61.80,.07)): p(E,m.tick(True),t,v)      # the clock is still running
L=rev(L,.10)[:m.N]; t=np.arange(m.N)/SR; L*=db(-19)/np.sqrt((L[int(58.5*SR):int(60.5*SR)]**2).mean()); X=L+E*.62
X=L*(np.interp(t,[0,59.4,59.9,60.6,61.4,62],[.85,.85,.72,.42,.26,.12]))[:,None]+E*.62
X*=(np.clip((t-58.2)/.05,0,1)*np.clip((END-t)/.8,0,1)**1.2)[:,None]
from scipy.signal import resample_poly
from math import gcd
g=gcd(48000,SR); X=resample_poly(X,48000//g,SR//g,axis=0)[:n] if SR!=48000 else X[:n]
X[:int(58.2*sr)]=0; Y=base+X; k=int(58.2*sr); pk=np.abs(Y[k:]).max(); print('tail peak',pk)
if pk>.80: d=np.tanh; Y[k:]=np.where(np.abs(Y[k:])>.7,np.sign(Y[k:])*(.7+.1*np.tanh((np.abs(Y[k:])-.7)/.1)),Y[k:])
a=(np.clip(Y,-1,1)*32768).round().clip(-32768,32767).astype(np.int16); assert (a[:k]==wavfile.read('out/mix.wav')[1][:k]).all(); wavfile.write('out/mix-end.wav',sr,a)
r=np.sqrt((Y**2).mean(1)); print([(round(56+i*.5,1),round(20*np.log10(np.sqrt((Y[int((56+i*.5)*sr):int((56.5+i*.5)*sr)]**2).mean())+1e-6),1)) for i in range(12)])
