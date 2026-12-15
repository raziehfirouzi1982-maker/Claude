// usage: node still.js out_prefix t1 t2 ...
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('console', m => { const s = m.text(); if (!s.includes('GPU stall') && !s.includes('GL Driver')) console.log('C:', s.slice(0, 500)); });
  p.on('pageerror', e => console.log('E:', e.message));
  await p.goto('file://' + path.resolve(__dirname, 'web/index.html'));
  await p.waitForFunction('window.ready', null, { timeout: 240000 });
  const pre = process.argv[2];
  for (const ts of process.argv.slice(3)) {
    const t = parseFloat(ts); const t0 = Date.now();
    const d = await p.evaluate(t => window.frame(t, 0.85), t);
    fs.writeFileSync(`${pre}_${ts}.jpg`, Buffer.from(d.split(',')[1], 'base64'));
    console.log(ts, Date.now() - t0, 'ms');
  }
  await b.close();
})();
