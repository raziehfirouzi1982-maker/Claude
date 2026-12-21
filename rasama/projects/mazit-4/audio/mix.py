import json, subprocess, numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly
SR=48000; DUR=48.0
meta={s['id']:s for s in json.load(open('/root/sfxkit/sounds.json'))['sounds']}
def load(path):
    sr,a=wavfile.read(path)
    if a.dtype==np.int16: a=a.astype(np.float32)/32768.0
    elif a.dtype==np.int32: a=a.astype(np.float32)/2147483648.0
    elif a.dtype==np.uint8: a=(a.astype(np.float32)-128)/128.0
    else: a=a.astype(np.float32)
    if a.ndim==1: a=np.stack([a,a],1)
    if sr!=SR: a=resample_poly(a,SR,sr,axis=0).astype(np.float32)
    return a
bus=np.zeros((int(SR*DUR),2),np.float32)
def cue(t,sid,db=0,pan=0.0,rate=1.0,sync=True):
    s=meta[sid]; a=load('/root/sfxkit/'+s['file'])
    if rate!=1.0: a=resample_poly(a,100,int(100*rate),axis=0).astype(np.float32)
    at=(s.get('sync',{}).get('at',0) if sync else 0)/rate
    st=int((t-at)*SR)
    g=10**(db/20); L=np.cos((pan+1)*np.pi/4)*1.414; R=np.sin((pan+1)*np.pi/4)*1.414
    a=a*g; a[:,0]*=L; a[:,1]*=R
    if st<0: a=a[-st:]; st=0
    e=min(len(bus),st+len(a)); bus[st:e]+=a[:e-st]
C=[
(1.3,'whoosh-slow-soft',-8,0.2),(0.42,'impact-medium-soft',-5,0),(0.70,'impact-light-soft',-7,-0.1),(1.0,'mechanical-switch-light',-4,0.1),(1.1,'shimmer-short-soft',-9,0),
(1.04,'pop-small-in',-9,0),(5.88,'pop-medium-in',-7,0),(7.2,'whoosh-slow-medium',-6,0.2),(7.14,'appear-flip-slow',-9,0.4),
(8.05,'foley-glass-touch',-6,0),(9.0,'shimmer-medium-soft',-9,0.2),(10.46,'impact-light-firm',-7,0),(10.8,'whoosh-medium-soft',-6,-0.2),(11.22,'mechanical-latch-light',-3,0),
(12.14,'appear-materialise',-8,0),(13.05,'zip-in-soft',-8,0.1),(13.7,'appear-dissolve',-9,-0.3),(15.75,'swish-soft',-8,0),
(16.2,'whoosh-slow-soft',-6,-0.2),(16.2,'appear-flip-slow',-9,0.4),(17.0,'foley-fabric-touch',-3,-0.3),(17.22,'foley-fabric-touch',-4,0.3),
(17.12,'foley-fabric-slide',-6,-0.3),(18.0,'foley-plastic-slide',-6,-0.3),(18.75,'click-clip-medium',-5,-0.3),(18.35,'foley-fabric-slide',-6,0.3),(19.6,'impact-light-soft',-6,0.3),(19.9,'zip-in-medium',-6,0.3),
(19.64,'impact-light-soft',-8,0),(21.7,'swish-soft',-6,0),(22.48,'impact-light-soft',-7,0),
(24.6,'whoosh-slow-soft',-6,0),(24.8,'appear-flip-slow',-9,0.4),(25.8,'impact-heavy-soft',-4,0),(25.8,'boom-hit-soft',-8,0),(26.8,'shimmer-long-soft',-11,0.2),
(28.6,'appear-materialise',-8,0),(29.0,'faller-1s-soft',-8,0),(30.2,'impact-light-firm',-7,0),(30.6,'boom-drop-soft',-5,0),(30.5,'zip-out-soft',-8,0.3),
(31.8,'whoosh-slow-soft',-6,-0.3),(32.55,'impact-medium-soft',-5,0),(32.95,'shimmer-medium-sparkle',-6,0),(32.97,'impact-light-soft',-8,0),
(35.6,'whoosh-slow-medium',-6,0),(35.06,'appear-flip-slow',-9,0.4),(36.1,'impact-light-soft',-7,0),(36.4,'foley-glass-touch',-7,-0.4),(36.75,'foley-fabric-touch',-4,0.5),(36.95,'foley-fabric-touch',-5,0.2),
(37.95,'tone-step-3',-10,-0.3),(38.2,'tone-step-4',-10,0),(38.45,'tone-step-5',-10,0.3),(38.5,'whoosh-fast-soft',-7,0.2),(38.32,'impact-light-soft',-8,0),(38.9,'money-coin-stack',-10,0),(38.7,'shimmer-long-sparkle',-9,0),
(41.6,'riser-2s-soft',-7,0),(41.2,'whoosh-slow-medium',-6,0),(41.8,'swish-soft',-6,0),
(42.3,'pop-small-in',-11,-0.4),(42.45,'pop-small-in',-11,-0.2),(42.6,'pop-small-in',-11,0.0),(42.7,'pop-small-in',-11,0.4),(42.5,'shimmer-short-bright',-8,0.1),(42.6,'sting-warm-long',-3,0),
(44.16,'pop-small-bubble',-11,0.2),(44.86,'pop-small-bubble',-11,0),(45.54,'pop-small-bubble',-11,-0.2),(46.1,'shimmer-medium-soft',-10,0),
]
for c in C: cue(*c)
pk=np.abs(bus).max(); print('sfx peak',pk); bus=bus/pk*0.6
wavfile.write('/root/audio/sfx.wav',SR,bus.astype(np.float32))
