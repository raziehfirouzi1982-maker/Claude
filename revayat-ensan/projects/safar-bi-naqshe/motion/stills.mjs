import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition, openBrowser} from '@remotion/renderer';
import path from 'path';
const frames = process.argv.slice(3).map(Number);
const out = process.argv[2];
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const browser = await openBrowser('chrome', {browserExecutable: '/root/chrome/chromium', chromiumOptions: {gl: 'swangle'}});
const composition = await selectComposition({serveUrl, id: 'Story', puppeteerInstance: browser});
for (const f of frames) {
  await renderStill({composition, serveUrl, frame: f, output: `${out}/s${String(f).padStart(4,'0')}.jpg`, imageFormat: 'jpeg', jpegQuality: 85, puppeteerInstance: browser});
  console.log('done', f);
}
await browser.close({silent: true});
