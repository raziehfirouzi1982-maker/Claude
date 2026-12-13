import cv2, numpy as np, json
V='/mnt/user-data/uploads/c995517b-final_01.mp4'
FPS=24
def load_frames():
    cap=cv2.VideoCapture(V); fr=[]
    while True:
        ok,f=cap.read()
        if not ok: break
        fr.append(f)
    return fr
def darkness(f):
    g=cv2.cvtColor(f,cv2.COLOR_BGR2GRAY).astype(np.float32)
    g=cv2.GaussianBlur(g,(0,0),3.0)
    return 255-g
def trace(f, start, heading_deg, length, step=6, search=7, max_turn=3, guide=None, dev=22):
    D=darkness(f); h,w=D.shape
    p=np.array(start,float); a=np.deg2rad(heading_deg); pts=[p.copy()]; L=0
    while L<length:
        d=np.array([np.cos(a),np.sin(a)]); n=np.array([-d[1],d[0]])
        q=p+d*step; best=None
        for o in range(-search,search+1):
            r=q+n*o; x,y=int(round(r[0])),int(round(r[1]))
            if not(0<=x<w and 0<=y<h): continue
            sc=D[y,x]-1.2*abs(o)
            if guide is not None:  # pull toward guide heading
                sc-=0.0
            if best is None or sc>best[0]: best=(sc,r)
        if best is None: break
        r=best[1]; v=r-p; na=np.arctan2(v[1],v[0])
        da=(na-a+np.pi)%(2*np.pi)-np.pi; da=np.clip(da,-np.deg2rad(max_turn),np.deg2rad(max_turn))
        a=a+da*0.6; a0=np.deg2rad(heading_deg); a=a0+np.clip((a-a0+np.pi)%(2*np.pi)-np.pi,-np.deg2rad(dev),np.deg2rad(dev)); p=p+np.array([np.cos(a),np.sin(a)])*step
        pts.append(p.copy()); L+=step
    pts=np.array(pts)
    # smooth
    k=5
    if len(pts)>k:
        ker=np.ones(k)/k
        sm=np.stack([np.convolve(np.pad(pts[:,i],(k//2,k//2),mode='edge'),ker,'valid') for i in range(2)],1)
        pts=sm
    return pts
