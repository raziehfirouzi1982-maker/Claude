import sys
from trans import *
from multiprocessing import Pool
CU=dict(star=dict(walk=7.2),family=dict(build=5.0),crack=dict(crack=4.7,open=5.75,gift=10.6),tawaf=dict(axis=3.6,axis2=7.1),father=dict(compass=5.8,done=10.2),embrace=dict(light=3.,near=6.6,hug=10.8),march=dict(world=5.2,yar=10.2))
def r(a):
    n,t=a.split(':');Sf=surf(W,H);S[n](Sf.getCanvas(),float(t),14.,CU.get(n,{}));return post(Sf.toarray(colorType=skia.kBGRA_8888_ColorType),float(t))
if __name__=='__main__':
    with Pool(4) as p:I=p.map(r,sys.argv[1:],1)
    n=4;R=[np.hstack([cv2.resize(i,(486,864),interpolation=cv2.INTER_AREA) for i in I[k:k+n]]) for k in range(0,len(I),n)];cv2.imwrite('prev/sh.jpg',np.vstack(R),[1,92])
