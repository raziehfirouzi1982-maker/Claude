"""export single v4 sounds from audio4.py (code-made) to /tmp/snd as wav"""
import sys;sys.argv=['sevom_khordad_v4.py','/tmp/snd/_mix.wav']
import numpy as np,scipy.io.wavfile as wf
import sevom_khordad_v4 as A
def st(a):return A.pan(a) if a.ndim==1 else a
def save(n,a,tail=.0):
    a=st(a);a=np.concatenate([a,np.zeros((int(tail*A.SR),2))]);a=a/np.abs(a).max()*.89;wf.write(f'/tmp/snd/{n}.wav',A.SR,(a*32767).astype(np.int16))
save('spin-plunge-whoosh',A.reverb(A.whoosh(1.55,180,2600,.92,-.9,.9,.5),1.6,.16))
save('cut-whoosh-fast',A.reverb(A.whoosh(.5,500,5200,.8,.7,-.8,.4),1.6,.16),.3)
save('turret-servo-slew',A.reverb(st(A.servo(1.55,140,95)),1.6,.16),.3)
save('hydraulic-elevate-servo',A.reverb(st(A.servo(1.85,85,210,.5)),1.6,.16),.3)
save('steel-clank-heavy',A.reverb(st(A.clank(1.6,74,.8)),2.2,.2))
save('deep-thud',A.reverb(st(A.thud(64,28,2.)),2.2,.2))
save('boom-hit-wide',A.reverb(st(A.boom(84,24,2.8,.9)),2.2,.2))
r=np.zeros(int(2.4*A.SR));f=0;g=6.;
while f<26:i=int(f/24*A.SR);b=A.beep(1650 if f<20 else 1980,.05);r[i:i+len(b)]+=b;f+=g;g=max(1.6,g*.84)
save('lockon-beeps-accel',A.reverb(st(r),1.6,.16))
save('rocket-ignition-roar',A.reverb(A.widen(A.roar(3.4))+np.pad(st(A.boom(84,24,2.8,.9)),((0,int(.6*A.SR)),(0,0)))*.8,2.2,.2))
save('missile-flyby-away',A.reverb(A.flyby(2.6,-.1,.8),1.6,.16))
x=st(A.clank(2.6,62,1.2))+st(A.boom(56,26,2.6,.3))*.9+np.pad(st(A.thud(54,28,1.8)),((0,int(.8*A.SR)),(0,0)))*.9;save('title-stamp-steel',A.reverb(x,2.2,.2))
save('taiko-hit-low',A.reverb(st(A.taiko(64,1.6,1.3)),2.8,.28))
save('desert-wind-loop',A.wind(8.))
