// LiFePO4 pack: 4 x IFR32140 (3.2V 15Ah), black end holders, nickel strips.
// Built in metres (real cell size: 32 x 140 mm), then scaled to the unit system of models.js.
import * as THREE from 'three';
import { mk, tex } from './tex.js';

export const UNITS_PER_METRE = 11.5; // models.js: station is 3.0 units wide (~26 cm, estimated)

function roundRectShape(x0, y0, x1, y1, r) {
  const s = new THREE.Shape(); s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1);
  s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0); return s;
}

export function buildBatteryPack() {
  const root = new THREE.Group(); root.name = 'battery'; const g = new THREE.Group(); g.name = 'pack'; g.scale.setScalar(UNITS_PER_METRE); root.add(g);
  const R = 0.0162, L = 0.14, P = 0.0335;
  const [cv, c] = mk(1024, 2048); const w = 1024, h = 2048;
  const gr = c.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#a9dd3a'); gr.addColorStop(0.5, '#b6e64a'); gr.addColorStop(1, '#a6da38'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
  c.save(); c.translate(w * 0.75, h / 2); c.rotate(Math.PI / 2); c.fillStyle = '#2c3a14'; c.textAlign = 'center';
  c.font = `500 ${w * 0.075}px Arial`; c.fillText('IFR32140-15Ah  3.2V  15Ah  48Wh', 0, -w * 0.02);
  c.font = `500 ${w * 0.06}px Arial`; c.fillText('TZJSK01D2S1226A   420927', 0, w * 0.07);
  for (let i = 0; i < 70; i++) c.fillRect(-h * 0.42 + i * 10.4, -w * 0.15, ((i * 7) % 3 + 1) * 2, w * 0.06);
  c.fillText('+', h * 0.44, -w * 0.02); c.fillText('−', -h * 0.44, -w * 0.02); c.restore();
  const wrap = tex(cv);
  const std = (name, o) => { const m = new THREE.MeshStandardMaterial(o); m.name = name; return m; };
  const holderMat = std('holder_black', { color: 0x15161a, roughness: 0.55 }), nickel = std('nickel', { color: 0xc9ccd0, metalness: 1, roughness: 0.32 });
  const fish = std('insulator_green', { color: 0x1f5a3e, roughness: 0.7 }), capM = std('cell_cap', { color: 0xd6d9dd, metalness: 1, roughness: 0.3 }), blueM = std('insulator_blue', { color: 0x1f5fd8, roughness: 0.5 });
  const cellMats = [];
  for (let i = 0; i < 4; i++) {
    const y = (i - 1.5) * P; const cg = new THREE.Group(); cg.name = `cell_${i + 1}`; cg.position.y = y; g.add(cg);
    // emissive is there for a "charging wave": raise emissiveIntensity per cell
    const m = new THREE.MeshPhysicalMaterial({ map: wrap, roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.3, emissive: 0x6cff2a, emissiveIntensity: 0 }); m.name = `cell_wrap_${i + 1}`; cellMats.push(m);
    const cell = new THREE.Mesh(new THREE.CylinderGeometry(R, R, L, 48, 1, true), m); cell.rotation.z = Math.PI / 2; cell.rotation.x = 0.9 + i * 1.3; cg.add(cell);
    for (const s of [1, -1]) {
      const rg = new THREE.Mesh(new THREE.RingGeometry(R * 0.55, R, 40), fish); rg.rotation.y = s * Math.PI / 2; rg.position.x = s * (L / 2 + 0.0002); cg.add(rg);
      const cp = new THREE.Mesh(new THREE.CircleGeometry(R * 0.56, 32), capM); cp.rotation.y = s * Math.PI / 2; cp.position.x = s * (L / 2 + 0.0004); cg.add(cp);
    }
  }
  const HW = 4 * P + 0.006, HD = 2 * R + 0.006, HT = 0.009;
  const hs = roundRectShape(-HD / 2, -HW / 2, HD / 2, HW / 2, 0.002);
  for (let i = 0; i < 4; i++) { const p = new THREE.Path(); p.absarc(0, (i - 1.5) * P, R * 0.86, 0, Math.PI * 2, true); hs.holes.push(p); }
  const hGeo = new THREE.ExtrudeGeometry(hs, { depth: HT, bevelEnabled: true, bevelThickness: 0.0006, bevelSize: 0.0006, bevelSegments: 1, curveSegments: 24 });
  for (const s of [1, -1]) {
    const e = new THREE.Mesh(hGeo, holderMat); e.name = s > 0 ? 'holder_right' : 'holder_left'; e.rotation.y = Math.PI / 2; e.position.x = s > 0 ? L / 2 - HT + 0.004 : -L / 2 - 0.004; g.add(e);
    for (let i = 0; i < 5; i++) for (const sz of [1, -1]) { const t = new THREE.Mesh(new THREE.BoxGeometry(HT, 0.006, 0.003), holderMat); t.position.set(s * (L / 2 - HT / 2 + 0.004), (i - 2) * P, sz * (HD / 2 + 0.0012)); g.add(t); }
  }
  const strip = (x, y0, y1) => { const s = new THREE.Mesh(new THREE.BoxGeometry(0.0008, Math.abs(y1 - y0) + 0.012, 0.0085), nickel); s.position.set(x, (y0 + y1) / 2, 0); g.add(s); };
  const xe = L / 2 + 0.0055;
  strip(xe, -0.5 * P, 0.5 * P); strip(-xe, -1.5 * P, -0.5 * P); strip(-xe, 0.5 * P, 1.5 * P);
  for (const yy of [-1.5 * P, 1.5 * P]) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.0008, 0.024, 0.0085), nickel); t.position.set(xe, yy - 0.006, 0); g.add(t); const b = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.004, 0.012), blueM); b.position.set(xe - 0.001, yy - 0.019, 0); g.add(b); }
  g.position.y = (HW / 2 + 0.0006) * UNITS_PER_METRE; // stands on y=0
  root.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
  root.userData = { cellMats }; return root;
}
