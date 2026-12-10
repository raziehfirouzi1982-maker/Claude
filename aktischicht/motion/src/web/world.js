// NanoEx motion — 3D world: renderer, studio, assets, helpers
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { W, H, rnd } from './core.js';

export const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 0.82; // toned-down per user feedback
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(30, W / H, 0.005, 20);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.42;

// studio backdrop gradient sphere
const bgMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
  uniforms: { top: { value: new THREE.Color('#eceef0') }, bot: { value: new THREE.Color('#c3c7cc') }, dark: { value: 0 } },
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 bot; uniform float dark; varying vec3 vP; void main(){ float k = smoothstep(-0.6,0.7,vP.y); vec3 c = mix(bot, top, k); c = mix(c, vec3(0.06,0.065,0.07), dark); gl_FragColor = vec4(c,1.);\n#include <colorspace_fragment>\n}',
});
export const bg = new THREE.Mesh(new THREE.SphereGeometry(8, 48, 24), bgMat);
bg.renderOrder = -10;
scene.add(bg);
export const bgU = bgMat.uniforms;

// lights (soft, moderate — no blown highlights)
export const hemi = new THREE.HemisphereLight('#ffffff', '#b8bcc2', 0.35);
scene.add(hemi);
export const key = new THREE.DirectionalLight('#fff7ef', 1.35);
key.position.set(0.6, 1.2, 0.8);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = key.shadow.camera.bottom = -0.3;
key.shadow.camera.right = key.shadow.camera.top = 0.3;
key.shadow.camera.near = 0.1; key.shadow.camera.far = 4;
key.shadow.bias = -0.0004; key.shadow.normalBias = 0.002; key.shadow.radius = 6;
scene.add(key); scene.add(key.target);
export const rim = new THREE.DirectionalLight('#eef3ff', 0.7);
rim.position.set(-0.9, 0.6, -1.0);
scene.add(rim);

export const fill = new THREE.DirectionalLight('#fff4ec', 0);
fill.position.set(-0.3, -0.2, 1.0);
scene.add(fill);

export const shadowCatcher = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.ShadowMaterial({ opacity: 0.16 }));
shadowCatcher.rotation.x = -Math.PI / 2;
shadowCatcher.receiveShadow = true;
scene.add(shadowCatcher);

export function setShift(px) { camera.setViewOffset(W, H, -px, 0, W, H); }
export function aim(p, l, fov = 30, shift = 0, roll = 0) {
  camera.position.set(p[0], p[1], p[2]);
  camera.up.set(Math.sin(roll), Math.cos(roll), 0);
  camera.lookAt(l[0], l[1], l[2]);
  camera.fov = fov; camera.updateProjectionMatrix();
  setShift(shift);
  camera.updateMatrixWorld();
}
const _v = new THREE.Vector3();
export function proj(v) {
  _v.copy(v).project(camera);
  return [(_v.x * 0.5 + 0.5) * W, (-_v.y * 0.5 + 0.5) * H, _v.z];
}
export function setMorph(obj, name, v) {
  obj.traverse(m => {
    if (m.morphTargetDictionary && name in m.morphTargetDictionary) m.morphTargetInfluences[m.morphTargetDictionary[name]] = v;
  });
}
export function resetMorphs(obj) { obj.traverse(m => { if (m.morphTargetInfluences) m.morphTargetInfluences.fill(0); }); }

// -------- assets --------
const loader = new GLTFLoader();
export const A = {};
export async function loadAll() {
  const [pk, leg, guide, hand, mocap] = await Promise.all([
    loader.loadAsync('assets/nanoex_packaging_full.glb'),
    loader.loadAsync('assets/leg_foot_ulcer.glb'),
    loader.loadAsync('assets/wound_cover_guide.glb'),
    loader.loadAsync('assets/hand_rigged.glb'),
    loader.loadAsync('assets/mocap.glb'),
  ]);
  A.handGLTF = hand; A.mocapGLTF = mocap;
  // ---- packaging ----
  A.pkg = pk.scene;
  A.pkg.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  ['OuterPouch', 'OuterPouch_Front', 'OuterPouch_Back', 'Mold_Lid', 'Product', 'CastingMold', 'NanoEx_Matrix']
    .forEach(n => (A[n] = A.pkg.getObjectByName(n)));
  A.pkg.traverse(o => {
    if (!o.isMesh) return;
    const m = o.material;
    if (m.name.startsWith('Pouch_Print')) { m.color.multiplyScalar(0.93); m.envMapIntensity = 0.8; }
    if (m.name.startsWith('Lid_Alu')) { m.envMapIntensity = 1.0; }
  });
  A.matrixMat = A.NanoEx_Matrix.material;
  Object.assign(A.matrixMat, { transmission: 0.82, roughness: 0.22, ior: 1.42, thickness: 0.0018, transparent: false });
  A.matrixMat.color.set('#f4f0e6'); A.matrixMat.sheen = 0.4; A.matrixMat.sheenColor = new THREE.Color('#ffffff'); A.matrixMat.clearcoat = 0.6; A.matrixMat.clearcoatRoughness = 0.15;
  A.matrixMat.attenuationColor = new THREE.Color('#f2ecdf'); A.matrixMat.attenuationDistance = 0.05;
  A.matrixMat.specularIntensity = 0.8;
  const moldMat = A.CastingMold.material;
  Object.assign(moldMat, { transmission: 0, transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0, depthWrite: false, envMapIntensity: 1.6, clearcoat: 1 });
  moldMat.color.set('#f7f9fb');
  A.moldMat = moldMat;
  A.pkg.traverse(o => {
    if (!o.isMesh) return; const m = o.material;
    if (m.name === 'Pouch_Inner_Laminate') { m.color.set('#c3c7cc'); m.metalness = 0.85; m.roughness = 0.32; m.envMapIntensity = 1.1; }
    if (m.name === 'Lid_Alu_Outer_Satin') { m.color.set('#e2e5e9'); m.metalness = 0.55; m.roughness = 0.34; m.envMapIntensity = 1.2; }
    if (m.name === 'Lid_Alu_Inner_Bright') { m.roughness = 0.18; m.envMapIntensity = 1.0; }
  });

  // ---- leg ----
  A.legRaw = leg.scene;
  A.legSkin = A.legRaw.getObjectByName('Leg_Skin');
  A.woundBed = A.legRaw.getObjectByName('Wound_Bed');
  A.legRaw.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  A.skinMat = A.legSkin.material; A.skinMat.envMapIntensity = 0.55;
  A.woundMat = A.woundBed.material; A.woundMat.envMapIntensity = 0.7;
  A.woundBase = A.woundMat.color.clone();
  A.guideMesh = guide.scene.getObjectByName('Wound_Cover_Guide');
  const wa = A.legRaw.getObjectByName('Wound_Anchor');
  A.legRaw.updateMatrixWorld(true);
  A.anchor = wa ? wa.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(-0.0015, 0.0026, 0.0531);
  console.log('anchor', A.anchor.toArray().map(v => v.toFixed(4)).join(','));
  buildSoleField();
  buildOutline();
}

// sole height field (leg local coords; sole faces -Y)
const HF = { x0: -0.06, z0: -0.16, d: 0.002, nx: 90, nz: 150, h: null };
function buildSoleField() {
  const pos = A.legSkin.geometry.attributes.position;
  HF.h = new Float32Array(HF.nx * HF.nz).fill(1);
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i); if (y > 0.03) continue;
    const ix = Math.round((pos.getX(i) - HF.x0) / HF.d), iz = Math.round((pos.getZ(i) - HF.z0) / HF.d);
    if (ix < 0 || iz < 0 || ix >= HF.nx || iz >= HF.nz) continue;
    const k = iz * HF.nx + ix; if (y < HF.h[k]) HF.h[k] = y;
  }
  // fill holes from neighbours
  for (let pass = 0; pass < 4; pass++) for (let iz = 1; iz < HF.nz - 1; iz++) for (let ix = 1; ix < HF.nx - 1; ix++) {
    const k = iz * HF.nx + ix; if (HF.h[k] < 1) continue;
    let s = 0, n = 0; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { const v = HF.h[(iz + b) * HF.nx + ix + a]; if (v < 1) { s += v; n++; } });
    if (n) HF.h[k] = s / n;
  }
  for (let pass = 0; pass < 3; pass++) {
    const c = HF.h.slice();
    for (let iz = 1; iz < HF.nz - 1; iz++) for (let ix = 1; ix < HF.nx - 1; ix++) {
      const k = iz * HF.nx + ix; if (c[k] >= 1) continue;
      let s = 0, n = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const v = c[(iz + b) * HF.nx + ix + a]; if (v < 1) { s += v; n++; } }
      HF.h[k] = s / n;
    }
  }
}
export function soleY(x, z) {
  const fx = (x - HF.x0) / HF.d, fz = (z - HF.z0) / HF.d;
  const ix = Math.floor(fx), iz = Math.floor(fz), u = fx - ix, w = fz - iz;
  const g = (a, b) => { const v = HF.h[cl2(b, HF.nz) * HF.nx + cl2(a, HF.nx)]; return v < 1 ? v : 0.004; };
  return (g(ix, iz) * (1 - u) + g(ix + 1, iz) * u) * (1 - w) + (g(ix, iz + 1) * (1 - u) + g(ix + 1, iz + 1) * u) * w;
}
const cl2 = (i, n) => Math.max(0, Math.min(n - 1, i));

// wound outline (leg local x,z), from guide mesh
function buildOutline() {
  const pos = A.guideMesh.geometry.attributes.position;
  const N = 96, R = new Float32Array(N);
  const cx = A.anchor.x, cz = A.anchor.z;
  for (let i = 0; i < pos.count; i++) {
    const dx = pos.getX(i) - cx, dz = pos.getZ(i) - cz; if (Math.hypot(dx, dz) > 0.045) continue; // ignore stray guide verts
    const a = Math.atan2(dz, dx); const k = Math.floor(((a + Math.PI) / (2 * Math.PI)) * N) % N;
    R[k] = Math.max(R[k], Math.hypot(dx, dz));
  }
  for (let k = 0; k < N; k++) if (!R[k]) R[k] = (R[(k + N - 1) % N] + R[(k + 1) % N]) / 2;
  const Rs = new Float32Array(N);
  for (let k = 0; k < N; k++) { let s = 0; for (let j = -3; j <= 3; j++) s += R[(k + j + N) % N]; Rs[k] = s / 7; }
  A.outline = [];
  for (let k = 0; k < N; k++) {
    const a = ((k + 0.5) / N) * 2 * Math.PI - Math.PI;
    A.outline.push([Math.cos(a) * Rs[k], Math.sin(a) * Rs[k]]);
  }
  const xs = A.outline.map(p => p[0]), zs = A.outline.map(p => p[1]);
  A.woundW = Math.max(...xs) - Math.min(...xs); A.woundL = Math.max(...zs) - Math.min(...zs); console.log('wound', A.woundW.toFixed(4), A.woundL.toFixed(4));
}
export { THREE, rnd };
