import cv2,sys,numpy as np
src,rd,sd,out,lab=sys.argv[1:6]
cap=cv2.VideoCapture(src);vw=cv2.VideoWriter(out+'.avi',cv2.VideoWriter_fourcc(*'MJPG'),30,(1696,478));i=0
while True:
    ok,fr=cap.read()
    if not ok: break
    me=cv2.imread(f'{rd}/f_{i:04d}.png'); sv=cv2.imread(f'{sd}/f_{i:04d}.png')
    if me is None: break
    ov=cv2.addWeighted(fr,0.5,me,0.5,0)
    for im,t in ((ov,f'{lab} 50% overlay'),(sv,'3D side view')): cv2.putText(im,t,(10,26),0,0.7,(40,40,200),2)
    vw.write(np.hstack([ov,sv])); i+=1
vw.release()
