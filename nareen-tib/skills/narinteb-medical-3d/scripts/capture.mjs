#!/usr/bin/env node
/**
 * Optional QA / video helper for narinteb-medical-3d (needs Node + Playwright; video also needs ffmpeg).
 *
 *   node scripts/capture.mjs out.html --frames 3,9,15 --out ./qa               # PNG stills (full UI)
 *   node scripts/capture.mjs out.html --video out.mp4 --fps 30 --size 1080x1920 --bitrate 5000k
 *
 * Frames are rendered deterministically through window.NT.seek(t), so the result is identical on any machine.
 * Video: HUD (steps + subtitles) is kept, player controls are hidden (?video=1). A mild colour correction is applied by default.
 */
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')); } catch { console.error('Playwright is not installed (npm i playwright). Aborting.'); process.exit(2); }

const args = process.argv.slice(2); const file = args.find((a) => !a.startsWith('--'));
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : d; };
if (!file) { console.error('usage: capture.mjs file.html [--frames 1,2,3] [--out dir] [--size WxH] [--video out.mp4 --fps 30 --bitrate 5000k --from s --to s --no-grade]'); process.exit(1); }
const [W, H] = opt('size', '1280x720').split('x').map(Number);
const outDir = opt('out', './narinteb-qa'); const video = opt('video', null);
const url = 'file://' + path.resolve(file) + (video ? '?video=1&autoplay=0' : '?autoplay=0');

const browser = await chromium.launch({ args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
const errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(url);
await page.waitForFunction(() => window.NT && window.NT.ready, null, { timeout: 180000 });
const dur = await page.evaluate(() => window.NT.duration);
console.log(`ready — duration ${dur.toFixed(1)} s`);

if (video) {
  const fps = +opt('fps', 30), from = +opt('from', 0), to = Math.min(+opt('to', dur), dur), br = opt('bitrate', '5000k');
  const grade = args.includes('--no-grade') ? [] : ['-vf', 'eq=contrast=1.04:saturation=1.08:gamma=0.98'];
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-', ...grade, '-c:v', 'libx264', '-preset', 'medium', '-pix_fmt', 'yuv420p',
    '-b:v', br, '-maxrate', String(parseInt(br) * 1.2) + 'k', '-bufsize', String(parseInt(br) * 2) + 'k', '-movflags', '+faststart', video], { stdio: ['pipe', 'inherit', 'inherit'] });
  const total = Math.round((to - from) * fps);
  for (let i = 0; i < total; i++) {
    const t = from + i / fps; await page.evaluate((t) => window.NT.seek(t), t);
    const buf = await page.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % fps === 0) process.stdout.write(`\r${(t).toFixed(0)}/${dur.toFixed(0)} s`);
  }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r)); console.log(`\n✔ ${video}`);
} else {
  fs.mkdirSync(outDir, { recursive: true });
  const frames = opt('frames', '0,' + [0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 0.999].map((f) => (f * dur).toFixed(1)).join(',')).split(',').map(Number);
  for (const t of frames) { await page.evaluate((t) => window.NT.seek(t), t); await page.waitForTimeout(150); const f = path.join(outDir, `t${String(t).replace('.', '_')}.png`); await page.screenshot({ path: f }); console.log('✔', f); }
}
if (errors.length) { console.log('⚠ console errors:\n' + [...new Set(errors)].slice(0, 8).join('\n')); } else console.log('no console errors');
await browser.close();
