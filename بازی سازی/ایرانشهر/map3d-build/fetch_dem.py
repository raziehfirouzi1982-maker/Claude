# دریافت کاشی‌های ارتفاع (terrarium) از AWS
import math, os, sys, urllib.request, concurrent.futures as cf
def tx(lon,z): return int((lon+180)/360*2**z)
def ty(lat,z):
    r=math.radians(lat); return int((1-math.log(math.tan(r)+1/math.cos(r))/math.pi)/2*2**z)
def job(z,x,y,out):
    p=f"{out}/{z}_{x}_{y}.png"
    if os.path.exists(p): return
    u=f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"
    for t in range(4):
        try:
            d=urllib.request.urlopen(u,timeout=30).read(); open(p,'wb').write(d); return
        except Exception as e: err=e
    print('fail',u,err)
jobs=[]
z=8
for x in range(tx(38,z),tx(66,z)+1):
    for y in range(ty(42,z),ty(22,z)+1): jobs.append((z,x,y,'/tmp/m3/dem8'))
for x in range(tx(24,6),tx(80,6)+1):
    for y in range(ty(52,6),ty(8,6)+1): jobs.append((6,x,y,"/tmp/m3/dem6"))
for x in range(8):
    for y in range(8): jobs.append((3,x,y,'/tmp/m3/dem3'))
print(len(jobs))
with cf.ThreadPoolExecutor(16) as ex: list(ex.map(lambda a:job(*a),jobs))
