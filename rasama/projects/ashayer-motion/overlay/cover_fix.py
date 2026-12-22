"""کیف‌های کاور با رندر کیف واقعی عوض می‌شوند."""
import cv2,numpy as np,sys
im=cv2.imread('/mnt/project-files/ashayer-motion/input/cover.jpg'); b=cv2.imread(sys.argv[1],-1).astype(np.float32)
K=1.344; m=np.zeros(im.shape[:2],np.uint8)
def P(p): cv2.fillPoly(m,[(np.array(p)*K).astype(np.int32)],255)
P([(806,1118),(850,1112),(862,1090),(930,1078),(1000,1090),(1040,1118),(1108,1122),(1112,1215),(1130,1220),(1130,1455),(1000,1455),(915,1415),(915,1385),(822,1372),(812,1200)])
m=cv2.dilate(m,np.ones((9,9),np.uint8)); m[1590:, :int(818*K)]=0; m[:1590,:1084]=0
s=cv2.resize(im,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA); f=cv2.inpaint(s,cv2.resize(m,(s.shape[1],s.shape[0]),interpolation=cv2.INTER_NEAREST),9,cv2.INPAINT_TELEA)
f=cv2.resize(f,(im.shape[1],im.shape[0]),interpolation=cv2.INTER_CUBIC).astype(np.float32); f+=cv2.GaussianBlur(np.random.default_rng(0).normal(0,14,f.shape[:2]),(0,0),1.6)[...,None]*2
a=cv2.GaussianBlur(m,(0,0),2.5)[...,None]/255.; o=im*(1-a)+f*a
# بوته‌های چمن از سمت چپ برای شکستن یکنواختی
x,y,s=float(sys.argv[2]),float(sys.argv[3]),float(sys.argv[4]); M=np.array([[s,0,x],[0,s,y]],np.float32); w=cv2.warpAffine(b,M,(im.shape[1],im.shape[0]),flags=cv2.INTER_AREA); w=cv2.GaussianBlur(w,(0,0),1.1); al=w[...,3:]/255
sa=w[...,:3].max(2,keepdims=True)-w[...,:3].min(2,keepdims=True); k=np.clip(sa/90,0,1); w[...,:3]=w[...,:3]*(k+(1-k)*np.clip(w[...,:3].max(2,keepdims=True)/150,.30,1)); dev=np.ones(im.shape[:2],np.float32); dev[:, :int(816.5*K)]=0; dev[1440:1588,1085:int(816.5*K)]=1; dev=cv2.GaussianBlur(dev,(0,0),1.2)[...,None]; al=al*dev
o=o*(1-al)+w[...,:3]*np.array([.98,1.0,1.04])*1.05*al+0; cv2.imwrite('/home/user/w/cover_fixed.png',np.clip(o,0,255).astype(np.uint8))
