# the approved mix with only 31.10–40.10 s swapped: new voice line, the field, the flag, and what creeps through the open flank
import re,subprocess,numpy as np
s=open('mix.py').read(); main=s.index("if __name__=='__main__'"); s=s[:main]
s=s.replace("f='/mnt/project-files/enfaq-omr/نریشن-انفاق-عمر.mp3'","f=VO")
add='''
def field_wind(d=8.):
    t=t_(d); g=np.interp(t,np.linspace(0,d,17),np.random.default_rng(61).uniform(.35,1,17)); a=np.stack([filt(nz(d),'bandpass',[180,900]),filt(nz(d),'bandpass',[180,900])],-1)*g[:,None]+pan(filt(nz(d),'bandpass',[900,2600])*g**3*.35); return a*(np.clip(t/1.,0,1)*np.clip((d-t)/1.2,0,1))[:,None]
def flag_flap(d=1.3):
    t=t_(d); o=np.zeros((len(t),2)); r=np.random.default_rng(62); u=.0
    while u<d-.2: x=t_(.12); put(o,pan(filt(nz(.12),'bandpass',[350,2600])*np.sin(np.pi*np.clip(x/.12,0,1))**2*r.uniform(.4,1)*(1-u/d),r.uniform(-.2,.3)),u); u+=r.uniform(.07,.13)
    return rev(o,.12)
def dirt_thud(d=.8):
    t=t_(d); return rev(pan(np.sin(2*np.pi*np.cumsum(62*(1+.9*np.exp(-t*30)))/SR)*np.exp(-t*9)+filt(nz(d),'bandpass',[200,1600])*np.exp(-t*16)*.7),.12)
def creep(d=3.):
    t=t_(d); e=np.clip(t/1.2,0,1)**1.5*np.clip((d-t)/.5,0,1); a=np.tanh(1.6*(np.sin(2*np.pi*41*t)+.6*np.sin(2*np.pi*43.3*t)+.3*np.sin(2*np.pi*61.7*t))); return np.stack([a*.6+filt(nz(d),'lowpass',260)*1.2,a*.6+filt(nz(d),'lowpass',260)*1.2],-1)*(e*(.8+.2*np.sin(2*np.pi*2.1*t)))[:,None]
SG={'field-wind':field_wind,'flag-flap':flag_flap,'dirt-thud':dirt_thud,'dark-creep':creep}
if NEWV:
    p(E,field_wind(8.4),31.45,.13); p(E,dirt_thud(),31.98,.34); p(E,flag_flap(),34.06,.20); p(E,creep(2.9),36.75,.34)
'''
i=s.index("M=rev(M,.10)[:N]")+len("M=rev(M,.10)[:N]"); s=s[:i]+add+s[i:]
s=s.replace("V*=db(-1.5)/np.abs(V).max()","MX=np.abs(V).max() if MX0 is None else MX0; V*=db(-1.5)/MX")
import sys
def run(vo,newv,mx):
    for q in ("sacred","drums_launch"): sys.modules.pop(q,None)
    g=dict(__name__='m',VO=vo,NEWV=newv,MX0=mx,__file__='mix.py'); exec(compile(s,'mix','exec'),g); return g
from scipy.io import wavfile
o=run('/mnt/project-files/enfaq-omr/نریشن-انفاق-عمر.mp3',False,None); n=run('sangar/narr-new.wav',True,o['MX']); SR=o['SR']; X0,X1=o['X'],n['X']; pk=np.abs(X0).max()*1.02
d=np.abs(X0-X1).max(1); w=np.where(d>1e-4)[0]; print('differs from',w[0]/SR,'to',w[-1]/SR,'pk',pk)
wavfile.write('/tmp/r0.wav',SR,(np.clip(X0/max(1,pk),-1,1)*32767).astype(np.int16)); wavfile.write('/tmp/r1.wav',SR,(np.clip(X1/max(1,pk),-1,1)*32767).astype(np.int16))
I=float(subprocess.run('ffmpeg -nostats -hide_banner -i /tmp/r0.wav -af ebur128 -f null - 2>&1 | grep "I:" | tail -1',shell=True,capture_output=True,text=True).stdout.split()[1]); G=round(-14.0-I,2); print('gain',G)
for k in '01': subprocess.run(f'ffmpeg -v error -y -i /tmp/r{k}.wav -af "volume={G}dB,alimiter=limit=0.80:attack=3:release=80:level=0" -ar 48000 /tmp/m{k}.wav',shell=True)
old=wavfile.read('out/mix-end.wav')[1].astype(float); m0=wavfile.read('/tmp/m0.wav')[1].astype(float); m1=wavfile.read('/tmp/m1.wav')[1].astype(float); L=min(len(m0),int(58*48000))
print('rebuild vs approved max diff',np.abs(m0[:L]-old[:L]).max())
a,b=int(31.10*48000),int(40.10*48000); f=int(.06*48000); w=np.zeros(len(old)); w[a:b]=1; w[a-f:a]=np.linspace(0,1,f); w[b:b+f]=np.linspace(1,0,f); m=np.zeros_like(old); m[:min(len(m1),len(old))]=m1[:len(old)]
r=old*(1-w[:,None])+m*w[:,None]; r=r.round().clip(-32768,32767).astype(np.int16); wavfile.write('out/mix-sangar.wav',48000,r); print('seam diffs',np.abs(m1[a-f:a]-old[a-f:a]).max(),np.abs(m1[b:b+f]-old[b:b+f]).max())
for k,fn in n['SG'].items(): x=fn(); x=x if x.ndim==2 else o['pan'](x); wavfile.write(f'out/new_{k}.wav',SR,(x/np.abs(x).max()*.8*32767).astype(np.int16))
