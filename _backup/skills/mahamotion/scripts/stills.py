import sys, time; sys.path.insert(0,'/root/scripts')
import compose, cv2, numpy as np
ts=[float(x) for x in sys.argv[1].split(',')]
for t in ts:
    t0=time.time(); img=compose.render(int(round(t*30)))
    cv2.imwrite(f'/root/prev/t{t:05.2f}.jpg',(img[...,::-1]*255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,88]); print(t, round(time.time()-t0,2), flush=True)
