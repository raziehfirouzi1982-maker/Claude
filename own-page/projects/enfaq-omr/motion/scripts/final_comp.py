# resumable consumer: composites every frame as its plate appears, and archives each finished 60-frame block
import os,sys,time,subprocess; os.environ['PLATES']='../pl_final'
import comp; from PIL import Image; from film import *
O='../fr_final'; ARC='/mnt/project-files/enfaq-omr/render-cache'; os.makedirs(O,exist_ok=True); os.makedirs(ARC,exist_ok=True); N=round(DUR*FPS)
def sc(t): return 'A' if t<12.05 else 'B' if t<16.75 else None if t<21 else 'C' if t<40.05 else None if t<45.55 else 'D' if t<53.55 else 'E'
def ready(i):
    s=sc(i/FPS)
    if s is None: return True
    p=f'../pl_final/{s}_{i:05d}.exr'; return os.path.exists(p) and time.time()-os.path.getmtime(p)>3
def arch(b):
    f=f'{ARC}/block_{b:03d}.mp4'; n=min(60,N-b*60)
    if os.path.exists(f) or not all(os.path.exists(f'{O}/f_{i:05d}.png') for i in range(b*60,b*60+n)): return
    subprocess.run(['ffmpeg','-v','error','-y','-framerate','30','-start_number',str(b*60),'-i',f'{O}/f_%05d.png','-frames:v',str(n),'-c:v','libx264','-preset','veryfast','-crf','8','-pix_fmt','yuv444p',f'/tmp/b{b}.mp4'],check=True); subprocess.run(['cp',f'/tmp/b{b}.mp4',f],check=True); os.remove(f'/tmp/b{b}.mp4')
while True:
    todo=[i for i in range(N) if not os.path.exists(f'{O}/f_{i:05d}.png')]
    if not todo: break
    k=0
    for i in todo:
        if ready(i):
            t=i/FPS; Image.fromarray(comp.frame(t)).save(f'{O}/tmp{os.getpid()}.png',compress_level=1); os.replace(f'{O}/tmp{os.getpid()}.png',f'{O}/f_{i:05d}.png'); print(i,flush=True); k+=1; arch(i//60)
    if not k: time.sleep(5)
for b in range((N+59)//60): arch(b)
print('ALLDONE',flush=True)
