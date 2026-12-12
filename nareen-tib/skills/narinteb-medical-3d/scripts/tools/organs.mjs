import { makeIO, stats, optimize } from './lib.mjs';
import fs from 'node:fs';
const [,, srcDir, outDir] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
const jobs = [
  ['heart.glb',   'heart.glb',   { ratio: 1.0,  texSize: 1024 }],
  ['lung.glb',    'lung.glb',    { ratio: 0.5,  texSize: 512 }],
  ['liver.glb',   'liver.glb',   { ratio: 0.45, texSize: 512 }],
  ['kidney.glb',  'kidney.glb',  { ratio: 0.12, texSize: 512, error: 0.02 }],
  ['stomach.glb', 'stomach.glb', { ratio: 1.0,  texSize: 1024 }],
];
const io = await makeIO();
for (const [src, dst, opt] of jobs) {
  const doc = await io.read(`${srcDir}/${src}`);
  const before = stats(doc);
  await optimize(doc, opt);
  const after = stats(doc);
  await io.write(`${outDir}/${dst}`, doc);
  const sz = fs.statSync(`${outDir}/${dst}`).size;
  console.log(dst.padEnd(14), 'tris', before.tris, '->', after.tris, '| tex', before.textures, '->', after.textures, '|', (sz / 1048576).toFixed(2), 'MB');
}
