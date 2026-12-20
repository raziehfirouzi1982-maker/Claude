# کاشی‌های ارتفاع زوم ۷ فقط روی کاشی‌های خشکی
import math, os, json, urllib.request, concurrent.futures as cf
W=4000; RR=W/(2*math.pi); my=lambda lat:1.25*math.log(math.tan(math.pi/4+0.4*math.radians(lat))); Y0=my(84)
def inv(y): m=Y0-y/RR; return math.degrees(2.5*math.atan(math.exp(m/1.25))-5*math.pi/8)
def ty(lat,z): r=math.radians(max(-84,min(84,lat))); return int((1-math.log(math.tan(r)+1/math.cos(r))/math.pi)/2*2**z)
z=7; tiles=json.load(open('/tmp/m3/world/tiles.json')) if os.path.exists('/tmp/m3/world/tiles.json') else None
import glob
ks=[f.split('/')[-1][1:-5] for f in glob.glob('/tmp/m3/world/t/a*.webp')]
need=set()
for k in ks:
    tx,tyy=map(int,k.split('_')); x0,x1=tx*256,tx*256+256; y0,y1=tyy*256,min(1987,tyy*256+256)
    lo0=x0/W*360-180; lo1=x1/W*360-180; la1=inv(y0); la0=inv(y1)
    for x in range(int((lo0+180)/360*2**z), int((lo1+180)/360*2**z)+1):
        for y in range(ty(la1,z), ty(la0,z)+1):
            if 0<=x<2**z and 0<=y<2**z: need.add((x,y))
print(len(need))
def job(a):
    x,y=a; p=f"/tmp/m3/dem7/{z}_{x}_{y}.png"
    if os.path.exists(p): return
    u=f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"
    for t in range(4):
        try: open(p,'wb').write(urllib.request.urlopen(u,timeout=40).read()); return
        except Exception as e: err=e
    print('fail',u,err)
with cf.ThreadPoolExecutor(32) as ex: list(ex.map(job,sorted(need)))
