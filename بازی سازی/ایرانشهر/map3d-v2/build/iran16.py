# ارتفاع ایران با ۱۶ نمونه در واحد (کاشی‌های زوم ۸ ارتفاع آزاد AWS) + ماسک خشکی قبلی، نرم‌شده
import math,os,sys,urllib.request,numpy as np,concurrent.futures as cf
from PIL import Image
sys.path.insert(0,os.path.dirname(__file__)); import importlib.util
W=4000; RR=W/(2*math.pi); my=lambda lat:1.25*math.log(math.tan(math.pi/4+0.4*math.radians(lat))); Y0=my(84)
box=[2483.,798.,2711.,997.]; PP=16; z=8; T='/tmp/dem8'
ys=box[1]+(np.arange(int((box[3]-box[1])*PP))+.5)/PP; xs=box[0]+(np.arange(int((box[2]-box[0])*PP))+.5)/PP
lat=np.degrees(2.5*np.arctan(np.exp((Y0-ys/RR)/1.25))-5*math.pi/8); lon=xs/W*360-180
N=2**z*256; px=(lon+180)/360*N-.5; r=np.radians(lat); py=(1-np.log(np.tan(r)+1/np.cos(r))/math.pi)/2*N-.5
x0,x1,y0,y1=int(px[0])//256,int(px[-1]+2)//256,int(py[0])//256,int(py[-1]+2)//256; print('tiles',(x1-x0+1)*(y1-y0+1))
def job(a):
    p=f'{T}/{a[0]}_{a[1]}.png'
    if not os.path.exists(p):
        for t in range(4):
            try: d=urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{a[0]}/{a[1]}.png',timeout=40).read(); open(p,'wb').write(d); break
            except Exception as e: err=e
        else: raise err
with cf.ThreadPoolExecutor(24) as ex: list(ex.map(job,[(x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]))
M=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256),np.float32)
for x in range(x0,x1+1):
    for y in range(y0,y1+1):
        t=np.asarray(Image.open(f'{T}/{x}_{y}.png').convert('RGB')).astype(np.float32); M[(y-y0)*256:(y-y0)*256+256,(x-x0)*256:(x-x0)*256+256]=t[...,0]*256+t[...,1]+t[...,2]/256-32768
px-=x0*256; py-=y0*256; i=np.floor(px).astype(int); j=np.floor(py).astype(int); fx=(px-i)[None].astype(np.float32); fy=(py-j)[:,None].astype(np.float32)
def g(a,b): return M[np.ix_(np.clip(j+a,0,M.shape[0]-1),np.clip(i+b,0,M.shape[1]-1))]
H=(g(0,0)*(1-fx)+g(0,1)*fx)*(1-fy)+(g(1,0)*(1-fx)+g(1,1)*fx)*fy
from shrink import save,blur
old=np.asarray(Image.open(sys.argv[1]).convert('RGBA'))[...,3].astype(np.float32)/255
m=np.asarray(Image.fromarray((old*255).astype(np.uint8)).resize((H.shape[1],H.shape[0]),Image.BICUBIC)).astype(np.float32)/255; m=blur(m,1.6)
print(H.shape,H.min(),H.max(),(m>.5).mean())
print('KB',save(np.sqrt(np.clip(H/5800,0,1))*255,m,sys.argv[2],int(sys.argv[3]))/1e3)
