import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition, openBrowser} from '@remotion/renderer';
import path from 'path';
const times = process.argv[2].split(',').map(Number);
const out = process.argv[3];
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const browser = await openBrowser('chrome', {browserExecutable: '/usr/bin/google-chrome', chromiumOptions: {gl: 'angle'}});
const comp = await selectComposition({serveUrl, id: 'Main', puppeteerInstance: browser, chromiumOptions: {gl: 'angle'}});
for (const t of times) {
  const frame = Math.round(t * 30);
  const t0 = Date.now();
  await renderStill({composition: comp, serveUrl, frame, output: `${out}/f_${String(t).padStart(5, '0')}.png`, puppeteerInstance: browser, chromiumOptions: {gl: 'angle'}, scale: 0.5});
  console.log(t, Date.now() - t0, 'ms');
}
await browser.close({silent: true});
