import cv2,sys,numpy as np
src,rd,ts,out=sys.argv[1],sys.argv[2],[float(x) for x in sys.argv[3].split(',')],sys.argv[4]
cap=cv2.VideoCapture(src);F=[];
while True:
    ok,fr=cap.read()
    if not ok: break
    F.append(fr)
ims=[]
for t in ts:
    i=int(round(t*30)); ref=F[min(i,len(F)-1)]; me=cv2.imread(f'{rd}/f_{i:04d}.png'); me=cv2.resize(me,(ref.shape[1],ref.shape[0]))
    ov=cv2.addWeighted(ref,0.5,me,0.5,0)
    row=np.hstack([ref,me,ov]); cv2.putText(row,f'{t}s',(8,28),0,0.9,(0,0,255),2); ims.append(cv2.resize(row,(1272,239)))
cv2.imwrite(out,np.vstack(ims))
