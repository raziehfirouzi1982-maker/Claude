# کاشی‌های ارتفاع کل دنیا در زوم ۶ (عرض ۵۷- تا ۸۴)
import math, os, urllib.request, concurrent.futures as cf
def ty(lat,z):
    r=math.radians(lat); return int((1-math.log(math.tan(r)+1/math.cos(r))/math.pi)/2*2**z)
z=6; out='/tmp/m3/dem6w'
jobs=[(x,y) for x in range(64) for y in range(ty(84.5,z),ty(-57.5,z)+1)]
def job(a):
    x,y=a; p=f"{out}/{z}_{x}_{y}.png"
    if os.path.exists(p): return
    if os.path.exists(f"/tmp/m3/dem6/{z}_{x}_{y}.png"):
        os.link(f"/tmp/m3/dem6/{z}_{x}_{y}.png",p); return
    u=f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"
    for t in range(4):
        try: open(p,'wb').write(urllib.request.urlopen(u,timeout=40).read()); return
        except Exception as e: err=e
    print('fail',u,err)
print(len(jobs))
with cf.ThreadPoolExecutor(24) as ex: list(ex.map(job,jobs))
