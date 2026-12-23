# شیت یک صحنه: python3 ps.py out.jpg scene D cols t1 t2 ... --cue k=v
import sys
from scenes import *
from multiprocessing import Pool
o,n,D,cols=sys.argv[1],sys.argv[2],float(sys.argv[3]),int(sys.argv[4]);T=[float(x) for x in sys.argv[5:] if '=' not in x];Q={x.split('=')[0]:float(x.split('=')[1]) for x in sys.argv[5:] if '=' in x}
def f(t):
    Sf=surf(W,H);c=Sf.getCanvas();c.clear(0xFF052830);S[n](c,t,D,Q);return cv2.resize(post(Sf.toarray(colorType=skia.kBGRA_8888_ColorType),t),None,fx=1944//cols/1080,fy=1944//cols/1080,interpolation=cv2.INTER_AREA)
if __name__=='__main__':
    with Pool(3) as p:I=p.map(f,T,1)
    while len(I)%cols:I.append(I[0]*0)
    cv2.imwrite(o,np.vstack([np.hstack(I[j:j+cols]) for j in range(0,len(I),cols)]),[1,92])
