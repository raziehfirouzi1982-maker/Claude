from cut import *
import json
OFF.update(json.load(open('lay/off.json')))
I=cv2.imread('src/star.jpg');S=I.shape
save('cloudTL',I,refine(I,polymask(S,[(-20,-20),(415,-20),(395,5),(365,22),(300,45),(240,58),(222,92),(170,110),(110,150),(60,168),(20,170),(-20,190)]),6))
save('cloudTR',I,refine(I,polymask(S,[(1355,-20),(1370,12),(1400,28),(1440,32),(1480,48),(1500,75),(1510,115),(1560,140),(1590,155),(1640,160),(1690,170),(1690,-20)]),6))
I=cv2.imread('src/crack.jpg')
save('cloudTL2',I,refine(I,polymask(S,[(-20,-20),(440,-20),(420,8),(370,28),(310,58),(240,62),(205,92),(130,112),(95,150),(30,160),(-20,168)]),6))
save('cloudTR2',I,refine(I,polymask(S,[(1235,-20),(1260,12),(1320,38),(1370,50),(1440,62),(1470,90),(1530,95),(1560,130),(1610,155),(1690,165),(1690,-20)]),6))
# ترک: دیوار سالم
J=cv2.imread('src/crack_nofig.png')
rng=np.random.default_rng(4);TH,TW=1000,1000
n=np.zeros((TH,TW),np.float32)
for sg,w in((1.2,.5),(4,.8),(14,1.),(40,1.)):
    q=cv2.GaussianBlur(rng.normal(0,1,(TH,TW)).astype(np.float32),(0,0),sg);n+=w*q/q.std()
n/=n.std();T=np.full((TH,TW),52.,np.float32)+n*4.2
bev=np.zeros_like(T);ys=[0]
while ys[-1]<TH:ys.append(ys[-1]+int(rng.integers(82,104)))
for j in range(len(ys)-1):
    x=-int(rng.integers(0,120))
    while x<TW:
        w=int(rng.integers(130,230));tone=rng.normal(0,4.5)
        x0_,x1_,y0_,y1_=max(x,0),min(x+w,TW),ys[j],min(ys[j+1],TH)
        if x1_>x0_:
            T[y0_:y1_,x0_:x1_]+=tone
            pts=[(x+4,ys[j]+5),(x+w-5,ys[j]+4),(x+w-4,ys[j+1]-5),(x+5,ys[j+1]-4)]
            pts=[(int(a_+rng.normal(0,2)),int(b_+rng.normal(0,2))) for a_,b_ in pts]
            m_=np.zeros_like(T);cv2.fillPoly(m_,[np.array(pts)],1.);bev=np.maximum(bev,cv2.GaussianBlur(m_[max(0,ys[j]-12):ys[j+1]+12],(0,0),2.2) if False else m_)
        x+=w
bev=cv2.GaussianBlur(bev,(0,0),2.4);T*=.60+.40*bev;T+=np.clip(cv2.Sobel(bev,cv2.CV_32F,0,1)*-26+cv2.Sobel(bev,cv2.CV_32F,1,0)*14,-14,22)
TX=np.clip(np.dstack([T*1.10,T*.98,T*.70]),0,255)
def warp(q,sh):
    M_=cv2.getPerspectiveTransform(np.float32([(0,0),(TW,0),(TW,TH),(0,TH)]),np.float32(q));return cv2.warpPerspective(TX*sh,M_,(S[1],S[0]),flags=cv2.INTER_AREA,borderMode=cv2.BORDER_REFLECT)
def zone(p,f=9):return cv2.GaussianBlur(polymask(S,p,False).astype(np.float32)/255,(0,0),f)[...,None]
D=J.astype(np.float32)
q=[(213,484),(817,244),(817,1010),(180,950)];z=zone([(213,478),(817,238),(817,1010),(170,1010)],.8);D=D*(1-z)+warp(q,1.0)*z
q=[(817,244),(1450,467),(1490,950),(817,1010)];z=zone([(817,238),(1450,461),(1500,1010),(817,1010)],.8);D=D*(1-z)+warp(q,.80)*z
# نوار مشبک و بام، تیره‌تر از حالت نورانی
O=J.astype(np.float32);band=zone([(817,150),(1440,372),(1450,470),(817,250),(213,488),(243,385)],1.2)
gb=O.mean(2,keepdims=True);B=O*np.float32([.50,.60,.66])+gb*np.float32([.05,.03,.0]);D=D*(1-band)+B*band
sideM=1-zone([(817,110),(1430,355),(1475,590),(1475,960),(185,960),(190,600),(213,485),(243,375)],1.2)
D=D*(1-sideM)+O*np.float32([.62,.60,.50])*sideM
edge=np.zeros(S[:2],np.float32);cv2.line(edge,(817,250),(817,860),1,2);D*=1-.45*cv2.GaussianBlur(edge,(0,0),2.5)[...,None]*3
D=np.clip(D,0,255).astype(np.uint8)
a=cv2.imread('lay/crack_back.png',-1);x0,y0,x1,y1=OFF['crack_back'];M=cv2.resize(a[...,3],(x1-x0,y1-y0),interpolation=cv2.INTER_AREA);m=np.zeros(S[:2],np.uint8);m[y0:y1,x0:x1]=M
save('crack_closed',D,m);cv2.imwrite('prev/closed.jpg',D)
# کلید رنگ درخت: حذف آسمان تیره
t=cv2.imread('/tmp/tree0.png',-1);b,g_,r,al=[t[...,i].astype(np.float32) for i in range(4)]
v=np.maximum(np.maximum(b,g_),r);dark=np.clip((112-v)/34,0,1)*np.clip((g_-r)/30,0,1);dark=cv2.GaussianBlur(cv2.medianBlur((dark*255).astype(np.uint8),7).astype(np.float32)/255,(0,0),1.2)
t[...,3]=(al*(1-np.clip(dark*1.35,0,1))).astype(np.uint8);cv2.imwrite('lay/fam_tree.png',t)
json.dump(OFF,open('lay/off.json','w'))
