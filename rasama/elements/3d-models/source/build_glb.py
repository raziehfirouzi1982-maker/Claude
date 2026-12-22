import asyncio, base64, sys
from playwright.async_api import async_playwright
import os; G=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'  # serve 3d-models/ on :8790 first
N=['battery','carton']  # چهار مدل دیگر از source-blender ساخته می‌شوند؛ اینجا نسازشان وگرنه نسخهٔ قدیمی رویشان می‌نشیند
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':1080,'height':1920}); pg.on('pageerror',lambda e:print('ERR',str(e)[:300])); pg.on('console',lambda m:print('CON',m.text[:200]) if m.type in('error','warning') and 'GL Driver' not in m.text else None)
        await pg.goto('http://127.0.0.1:8790/source/index.html'); await pg.wait_for_function('window.READY||window.ERR',timeout=180000); print(await pg.evaluate('window.ERR||"ready"'))
        for n in N:
            d=await pg.evaluate("async n=>(await import('./export-glb.js')).exportGLB(n)",n) ; raw=base64.b64decode(d); open(G+f'glb/{n}.glb','wb').write(raw); print(n,round(len(raw)/1e6,2),'MB')
        await b.close()
asyncio.run(main())
