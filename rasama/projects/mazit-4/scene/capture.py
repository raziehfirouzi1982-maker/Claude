# cap.py outdir f0 f1  (frame range, 30fps)   or  cap.py outdir -l f1,f2,...
import sys, asyncio, os, time
from playwright.async_api import async_playwright
out=sys.argv[1]
if sys.argv[2]=='-l': frames=[int(x) for x in sys.argv[3].split(',')]
else: frames=list(range(int(sys.argv[2]),int(sys.argv[3])))
async def main():
    os.makedirs(out,exist_ok=True)
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':1080,'height':1920})
        pg.on('pageerror',lambda e:print('ERR',str(e)[:400]))
        await pg.goto('http://localhost:8765/elements/3d-models/source/index.html?timeline=/projects/mazit-4/scene/timeline.js'); await pg.wait_for_function('window.READY===true||window.ERR',timeout=180000)
        t0=time.time()
        for i,f in enumerate(frames):
            fn=f'{out}/f_{f:04d}.jpg'
            if os.path.exists(fn) and '-f' not in sys.argv: continue
            await pg.evaluate(f'renderAt({f/30})')
            await pg.screenshot(path=fn,type='jpeg',quality=94)
            if i%50==0: print(f, round(time.time()-t0,1), flush=True)
        await b.close()
asyncio.run(main())
