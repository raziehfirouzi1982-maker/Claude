import cv2, numpy as np
out=[]
for k in range(1,10):
    im0=cv2.imread('img/raw%d.png'%k); H,W=im0.shape[:2]; im=cv2.copyMakeBorder(im0,0,90,0,0,cv2.BORDER_REFLECT)
    cx,cy=W//2,H-58
    # refine center: find cream disc pixels (bright, low sat) near
    reg=im[cy-50:cy+50,cx-50:cx+50].astype(int)
    hsv=cv2.cvtColor(im[cy-50:cy+50,cx-50:cx+50],cv2.COLOR_BGR2HSV)
    m=(hsv[...,2]>200)&(hsv[...,1]<60)
    ys,xs=np.nonzero(m)
    if len(xs)>200: cx+=int(np.median(xs))-50; cy+=int(np.median(ys))-50
    R=66
    best=None
    for dx,dy in [(-110,0),(110,0),(-95,-30),(95,-30),(-130,0),(130,0)]:
        src=im[cy-R-12+dy:cy+R+12+dy, cx-R-12+dx:cx+R+12+dx]
        # border match score
        dst=im[cy-R-12:cy+R+12, cx-R-12:cx+R+12]
        ring=np.zeros(dst.shape[:2],np.uint8); cv2.circle(ring,(R+12,R+12),R+10,1,6)
        sc=np.abs(src.astype(int)-dst.astype(int))[ring>0].mean()
        if best is None or sc<best[0]: best=(sc,src.copy())
    mask=np.zeros(best[1].shape[:2],np.float32); cv2.circle(mask,(R+12,R+12),R,1,-1)
    mask=cv2.GaussianBlur(mask,(0,0),5)[...,None]
    res=im.copy(); sl=(slice(cy-R-12,cy+R+12),slice(cx-R-12,cx+R+12))
    res[sl]=(best[1]*mask+im[sl]*(1-mask)).astype(np.uint8)
    cv2.imwrite('img/p%d.png'%k,res[:H])
    out.append(np.hstack([im[cy-70:cy+60,cx-90:cx+90],res[cy-70:cy+60,cx-90:cx+90]]))
cv2.imwrite('badges_fixed.png',np.vstack([np.hstack(out[:5]),np.hstack(out[5:]+[out[0]*0])]))
