import cv2,numpy as np,sys
def cr(pts,closed=True,n=12):
    P=np.array(pts,float);N=len(P);out=[]
    for i in range(N if closed else N-1):
        g=lambda k:P[k%N] if closed else P[min(max(k,0),N-1)]
        p0,p1,p2,p3=g(i-1),g(i),g(i+1),g(i+2)
        for t in np.linspace(0,1,n,endpoint=False):
            out.append(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3))
    return np.array(out)
def polymask(shape,pts,smooth=True):
    P=cr(pts) if smooth else np.array(pts,float)
    m=np.zeros((shape[0]*2,shape[1]*2),np.uint8);cv2.fillPoly(m,[np.round(P*2).astype(np.int32)],255)
    return cv2.resize(m,(shape[1],shape[0]),interpolation=cv2.INTER_AREA)
def refine(img,m,band=7,it=4):
    k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*band+1,)*2)
    b=(m>127).astype(np.uint8);e=cv2.erode(b,k,borderValue=1);d=cv2.dilate(b,k)
    g=np.full(b.shape,cv2.GC_BGD,np.uint8);g[d>0]=cv2.GC_PR_BGD;g[b>0]=cv2.GC_PR_FGD;g[e>0]=cv2.GC_FGD
    ys,xs=np.where(d>0);y0,y1,x0,x1=max(ys.min()-30,0),ys.max()+30,max(xs.min()-30,0),xs.max()+30
    sub=img[y0:y1,x0:x1].copy();gs=g[y0:y1,x0:x1].copy()
    cv2.grabCut(sub,gs,None,np.zeros((1,65)),np.zeros((1,65)),it,cv2.GC_INIT_WITH_MASK)
    r=np.zeros_like(b);r[y0:y1,x0:x1]=np.isin(gs,(1,3))
    r=cv2.medianBlur(r*255,5)
    # keep big comps
    n,l,st,_=cv2.connectedComponentsWithStats((r>127).astype(np.uint8));keep=np.zeros_like(r)
    for i in range(1,n):
        if st[i,4]>200: keep[l==i]=255
    return cv2.GaussianBlur(keep,(0,0),.9)
def up(img,s=2):
    u=cv2.resize(img,None,fx=s,fy=s,interpolation=cv2.INTER_CUBIC)
    b=cv2.GaussianBlur(u,(0,0),1.6);return cv2.addWeighted(u,1.55,b,-.55,0)
def save(name,img,m,s=2):
    ys,xs=np.where(m>4);y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
    I=up(img[y0:y1,x0:x1],s);M=cv2.resize(m[y0:y1,x0:x1],None,fx=s,fy=s,interpolation=cv2.INTER_CUBIC)
    cv2.imwrite(f'lay/{name}.png',np.dstack([I,M]));OFF[name]=(int(x0),int(y0),int(x1),int(y1))
OFF={}
def inpaint(img,m,r=9,grow=7):
    k=np.ones((2*grow+1,)*2,np.uint8);d=cv2.dilate((m>30).astype(np.uint8),k)
    sm=cv2.resize(img,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA);ms=cv2.resize(d,(sm.shape[1],sm.shape[0]),interpolation=cv2.INTER_NEAREST)
    f=cv2.inpaint(sm,ms,r,cv2.INPAINT_TELEA);f=cv2.resize(f,(img.shape[1],img.shape[0]),interpolation=cv2.INTER_CUBIC)
    rng=np.random.default_rng(1);n=cv2.GaussianBlur(rng.normal(0,1,img.shape[:2]).astype(np.float32),(0,0),1.1)*14
    f=np.clip(f.astype(np.float32)+n[...,None],0,255)
    a=cv2.GaussianBlur(d.astype(np.float32),(0,0),2)[...,None]
    return np.clip(img*(1-a)+f*a,0,255).astype(np.uint8)
