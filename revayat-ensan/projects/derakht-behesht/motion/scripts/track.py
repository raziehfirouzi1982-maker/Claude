import cv2, numpy as np, json
from common import *
from chunks import CHUNKS
from PIL import ImageFont
F='/root/repo/revayat-ensan/fonts/kahroba/Kahroba-B.ttf'
font=ImageFont.truetype(F,56,layout_engine=ImageFont.Layout.RAQM)
cap=cv2.VideoCapture(V); G=[]
while True:
    ok,f=cap.read()
    if not ok: break
    G.append(cv2.cvtColor(f,cv2.COLOR_BGR2GRAY))
N=len(G); print('frames',N)
ENDS={'c1':3.75,'c2':5.95,'c3':8.62,'c4':12.1,'c5':15.5,'c6':16.95,'c7':19.5,'c8':21.65,'c9':24.1,'c10':26.4,'c11':29.25,'c12':34.35,'c13':34.45}
def band_mask(pts,shape,r=16):
    m=np.zeros(shape,np.uint8); cv2.polylines(m,[pts.astype(np.int32)],False,255,2*r); return m
def step_track(pts,i,j):
    m=band_mask(pts,G[i].shape)
    p0=cv2.goodFeaturesToTrack(G[i],maxCorners=150,qualityLevel=0.005,minDistance=5,mask=m)
    if p0 is None or len(p0)<6: return pts,0
    p1,st,_=cv2.calcOpticalFlowPyrLK(G[i],G[j],p0,None,winSize=(21,21),maxLevel=3)
    pb,st2,_=cv2.calcOpticalFlowPyrLK(G[j],G[i],p1,None,winSize=(21,21),maxLevel=3)
    good=(st[:,0]==1)&(st2[:,0]==1)&(np.linalg.norm(pb-p0,axis=2)[:,0]<1.0)
    if good.sum()<6: return pts,int(good.sum())
    M,inl=cv2.estimateAffinePartial2D(p0[good],p1[good],method=cv2.RANSAC,ransacReprojThreshold=2.0)
    if M is None: return pts,0
    return (pts@M[:,:2].T+M[:,2]),int(inl.sum())
out={}
cap=cv2.VideoCapture(V)
for c in CHUNKS:
    t=' '.join(x['w'] for x in c['w']); L=font.getlength(t,direction='rtl',language='fa')/1.5+20
    f0=round(c['t0']*FPS); cap.set(cv2.CAP_PROP_POS_FRAMES,f0); ok,f=cap.read()
    pts=trace(f,c['start'],c['head'],L)
    keep=(pts[:,0]>=23)&(pts[:,0]<=653)&(pts[:,1]>=150)&(pts[:,1]<=975); idx=np.where(~keep)[0]
    pts=pts[:idx[0]] if len(idx) else pts
    a=max(0,f0-6); b=min(N-1,round(ENDS[c['id']]*FPS)+2)
    track={f0:pts}; minin=999
    cur=pts
    for i in range(f0,b):
        cur,n=step_track(cur,i,i+1); track[i+1]=cur; minin=min(minin,n)
    cur=pts
    for i in range(f0,a,-1):
        cur,n=step_track(cur,i,i-1); track[i-1]=cur
    fr=sorted(track); arr=np.stack([track[k] for k in fr])  # T x P x 2
    # temporal smoothing
    from scipy.ndimage import gaussian_filter1d
    arr=gaussian_filter1d(arr,1.5,axis=0,mode='nearest')
    out[c['id']]={'f0':fr[0],'ft':f0,'pts':arr.round(2).tolist()}
    drift=np.linalg.norm(arr[-1].mean(0)-arr[fr.index(f0)].mean(0))
    print(c['id'],'frames',fr[0],fr[-1],'min inliers',minin,'move px',round(drift))
json.dump(out,open('/root/work/tracks.json','w'))
