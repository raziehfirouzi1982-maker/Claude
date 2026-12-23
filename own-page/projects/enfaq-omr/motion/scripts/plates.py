# plates.py OUT RES SPP t1 t2 … : renders the Blender plate each time needs (skips existing)
import sys,os,subprocess
from film import FPS
out,res,spp=sys.argv[1:4]; T=[round(float(a)*FPS)/FPS for a in sys.argv[4:]]
def sc(t): return 'A' if t<12.05 else 'B' if t<16.75 else None if t<21 else 'C' if t<40.05 else None if t<45.55 else 'D' if t<53.55 else 'E'
J={}
for t in T:
    s=sc(t)
    if s and not os.path.exists(f'{out}/{s}_{round(t*FPS):05d}.exr'): J.setdefault(s,[]).append(str(t))
P=int(os.environ.get('PAR','2')); q=list(J.items()); run=[]
while q or run:
    while q and len(run)<P:
        s,ts=q.pop(0); run.append(subprocess.Popen(['python3',f'scene{s}.py',out,res,spp]+ts,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True))
    p=run.pop(0); o=p.communicate()[0]
    for l in o.split('\n'):
        if l.startswith('T ') or ('rror' in l and 'CUEW' not in l) or 'line' in l: print(l,flush=True)
