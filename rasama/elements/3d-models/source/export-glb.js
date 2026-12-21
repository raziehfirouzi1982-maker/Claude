// In the page (index.html): const m = await import('./export-glb.js'); await m.exportGLB(name) -> base64 GLB
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
function rotClip(name, node, axis, to, dur = 1.4, n = 24) {
  const ts = [], v = []; for (let i = 0; i <= n; i++) { const u = i / n, e = u * u * u * (u * (u * 6 - 15) + 10); ts.push(u * dur); const q = new THREE.Quaternion().setFromAxisAngle(axis, to * e); v.push(q.x, q.y, q.z, q.w); }
  return new THREE.AnimationClip(name, dur, [new THREE.QuaternionKeyframeTrack(node.uuid + '.quaternion', ts, v)]);
}
export async function exportGLB(name) {
  const o = window.S.objs[name], u = o.userData, clips = [];
  if (name === 'station') u.led.name = 'LED_light';
  if (name === 'panel') { u.right.name = 'right_half_pivot'; clips.push(rotClip('fold', u.right, Y, -Math.PI)); }
  if (name === 'bigbag') { u.flap.name = 'flap_pivot'; clips.push(rotClip('flap_open', u.flap, X, -0.55)); }
  if (name === 'smallbag') { u.lid.name = 'lid_pivot'; clips.push(rotClip('lid_open', u.lid, X, -2.0)); }
  o.userData = {}; o.visible = true; o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1);
  const swapped = [];
  // glTF has no alphaMap: bake it into the alpha channel of a colour map
  o.traverse(m => { if (!m.isMesh || !m.material.alphaMap) return; const a = m.material.alphaMap, im = a.image; const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height); for (let i = 0; i < d.data.length; i += 4) { d.data[i + 3] = d.data[i + 1]; d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; } g.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.copy(a.repeat); const mm = m.material.clone(); mm.alphaMap = null; mm.map = t; swapped.push([m, m.material]); m.material = mm; });
  const buf = await new GLTFExporter().parseAsync(o, { binary: true, animations: clips, onlyVisible: false, maxTextureSize: 2048 });
  for (const [m, mat] of swapped) m.material = mat; o.userData = u; o.visible = false;
  const b = new Uint8Array(buf); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s);
}
