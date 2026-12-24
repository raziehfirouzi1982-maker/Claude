# new narration = approved take with only 31.26–39.87 s replaced (cuts lie in silence)
import subprocess,numpy as np
from scipy.io import wavfile
SR=44100
def rd(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout,np.float32).astype(float)
b=rd('/mnt/project-files/enfaq-omr/نریشن-انفاق-عمر.mp3'); a=rd('take1.mp3')*10**(1.0/20)
def env(x,u,v): x=x[int(u*SR):int(v*SR)]; n=int(.01*SR); return 20*np.log10(np.sqrt((x[:len(x)//n*n].reshape(-1,n)**2).mean(1))+1e-7)
def quiet(u,v): e=env(b,u,v); i=e.argmin(); return round(u+.01*i+.005,3),round(e.min(),1)
print('cut points',quiet(31.15,31.40),quiet(39.75,39.98)); c0,c1=quiet(31.15,31.40)[0],quiet(39.75,39.98)[0]
o=b.copy(); i0,i1=int(c0*SR),int(c1*SR); f=int(.012*SR); o[i0:i1]=0; o[i0-f:i0]*=np.linspace(1,0,f)**2; o[i1:i1+f]*=np.linspace(0,1,f)**2
for u,v,sh in ((0.,2.50,31.33),(2.52,3.50,31.42),(3.52,8.24,31.33)):
    s=a[int(u*SR):int(v*SR)].copy(); g=int(.015*SR); s[:g]*=np.linspace(0,1,g); s[-g:]*=np.linspace(1,0,g); k=int((u+sh)*SR); m=min(len(s),len(o)-k); o[k:k+m]+=s[:m]
assert (o[:i0-f]==b[:i0-f]).all() and (o[i1+f+int(.1*SR):]==b[i1+f+int(.1*SR):]).all()
wavfile.write('narr-new.wav',SR,(np.clip(o,-1,1)*32767).astype(np.int16)); part=o[int(31.2*SR):int(39.95*SR)]; wavfile.write('part.wav',SR,(np.clip(part,-1,1)*32767).astype(np.int16))
for u in (31.0,31.2,31.4,33.8,34.0,34.8,35.0,38.2,38.5,39.5,39.8,39.9,40.0): print(u,round(env(o,u,u+.1).max(),1),end=' | ')
