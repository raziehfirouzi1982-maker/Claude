// usage: node render.js startFrame endFrame(excl) [step]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const FPS = 30, OUT = '/tmp/frames';
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const [a, b, st] = process.argv.slice(2).map(Number); const step = st || 1;
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const p = await br.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('pageerror', e => console.log('E:', e.message));
  await p.goto('file://' + path.resolve(__dirname, 'web/index.html'));
  await p.waitForFunction('window.ready', null, { timeout: 300000 });
  if (process.env.WARM) await p.evaluate(t => window.frame(t, 0.5), Number(process.env.WARM) / FPS);
  const t0 = Date.now(); let n = 0;
  for (let f = a; f < b; f += step) {
    const fn = `${OUT}/f${String(f).padStart(5, '0')}.jpg`;
    if (fs.existsSync(fn)) continue;
    const d = await p.evaluate(t => window.frame(t, 0.93), f / FPS);
    fs.writeFileSync(fn, Buffer.from(d.split(',')[1], 'base64')); n++;
    if (n % 100 === 0) console.log(`[${a}-${b}] ${f} ${((Date.now() - t0) / n).toFixed(0)}ms/f`);
  }
  console.log('done', a, b);
  await br.close();
})();
