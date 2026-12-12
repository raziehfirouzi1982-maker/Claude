import { makeIO, stats, optimize } from './lib.mjs'; import fs from 'node:fs';
const io = await makeIO(); const doc = await io.read(process.argv[2]);
console.log('before', JSON.stringify(stats(doc)));
for (const m of doc.getRoot().listMaterials()) console.log('material', m.getName(), m.getBaseColorFactor());
await optimize(doc, { ratio: 0.04, error: 0.01, texSize: 1024 });
console.log('after', JSON.stringify(stats(doc)));
await io.write(process.argv[3], doc); console.log((fs.statSync(process.argv[3]).size/1048576).toFixed(2),'MB');
