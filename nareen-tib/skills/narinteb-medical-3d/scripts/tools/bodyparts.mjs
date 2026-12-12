import { makeIO, stats, optimize } from './lib.mjs';
import { layerOf } from './classify.mjs';
import { getBounds } from '@gltf-transform/core';
import fs from 'node:fs';
const [,, src, outDir, only] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
const isBoneish = n => /vertebra|atlas|axis|sacrum|coccyx/i.test(n);
const RIB = /rib\b|sternum|xiphoid|manubrium|costal/i;
const parts = {
  body_full: { ratio: 0.2,  keep: () => true },
  head:      { ratio: 0.5,  keep: (n, c) => c[1] > 1.47 },
  spine:     { ratio: 0.55, keep: (n, c, L) => (L === 'bone' || L === 'cartilage') && (isBoneish(n) || /intervertebral/i.test(n)) },
  ribcage:   { ratio: 0.4,  keep: (n, c, L) => (L === 'bone' || L === 'cartilage') && (RIB.test(n) || /vertebra T/i.test(n)) },
  pelvis:    { ratio: 0.5,  keep: (n, c, L, mx) => /hip bone|sacrum|coccyx/i.test(n) || (c[1] > 0.78 && c[1] < 1.02 && mx[1] < 1.06 && L === 'muscle' && /gluteus|piriformis|gemellus|obturator|iliacus|psoas|coccygeus|levator ani/i.test(n)) },
  arm:       { ratio: 0.5,  keep: (n, c, L, mx, mn) => (mn[0] > 0.085 && c[1] > 0.74 && mx[1] < 1.46 && !((L === 'soft' || L === 'cartilage') && c[1] < 0.9 && c[0] < 0.2) && !(L === 'cartilage' && c[1] < 1.2)) || (c[0] > 0 && /clavicle|scapula/i.test(n)) },
  hand:      { ratio: 0.75, keep: (n, c, L, mx) => c[0] > 0.2 && c[1] > 0.70 && c[1] < 0.88 },
  leg:       { ratio: 0.4,  keep: (n, c, L, mx) => c[0] > 0.02 && c[0] < 0.17 && c[1] < 0.80 && mx[1] < 0.92 },
  foot:      { ratio: 0.8,  keep: (n, c, L, mx) => c[0] > 0.02 && c[1] < 0.10 },
};
const io = await makeIO();
for (const [key, spec] of Object.entries(parts)) {
  if (only && only !== key) continue;
  const doc = await io.read(src);
  const scene = doc.getRoot().listScenes()[0];
  const nodes = []; scene.traverse(n => { if (n.getMesh()) nodes.push(n); });
  let kept = 0; const counts = {};
  for (const n of nodes) {
    const b = getBounds(n); const c = [0,1,2].map(i => (b.min[i] + b.max[i]) / 2);
    const name = n.getName(); const L = layerOf(name);
    if (spec.keep(name, c, L, b.max, b.min)) {
      n.setExtras({ layer: L, label: name.replace(/\.\d+$/, '') }); kept++; counts[L] = (counts[L] || 0) + 1;
    } else { n.dispose(); }
  }
  await optimize(doc, { ratio: spec.ratio, error: 0.004 });
  const st = stats(doc);
  const out = `${outDir}/${key}.glb`; await io.write(out, doc);
  console.log(key.padEnd(10), 'nodes', kept, JSON.stringify(counts), 'tris', st.tris, '|', (fs.statSync(out).size / 1048576).toFixed(2), 'MB');
}
