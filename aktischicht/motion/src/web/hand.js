// Procedural animated hand (sterile nitrile glove look) with jointed fingers
import { THREE, scene } from './world.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const glove = new THREE.MeshPhysicalMaterial({ color: '#e6e9ed', roughness: 0.5, sheen: 0.6, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4 });
const cuff = new THREE.MeshStandardMaterial({ color: '#2b2e33', roughness: 0.7 });

function seg(r, len) { // capsule from joint (origin) along +Y
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.0001, len - r * 0.6), 6, 14), glove);
  m.position.y = len / 2; m.castShadow = true; return m;
}
// fingers: [x, len, radius]
const FING = [[0.026, 0.072, 0.0086], [0.008, 0.08, 0.009], [-0.01, 0.075, 0.0087], [-0.027, 0.06, 0.008]];

export function makeHand(side = 1) { // side 1 = right, -1 = left (mirror on X)
  const root = new THREE.Group(); // origin = wrist centre; fingers toward +Y; palm faces +Z
  const body = new THREE.Group(); root.add(body);
  body.scale.x = side;
  const palm = new THREE.Mesh(new RoundedBoxGeometry(0.076, 0.086, 0.026, 6, 0.0125), glove);
  palm.position.set(0, 0.046, 0); palm.castShadow = true; body.add(palm);
  const then = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), glove); then.scale.set(0.017, 0.03, 0.013); then.position.set(0.024, 0.024, 0.006); body.add(then);
  const wrist = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), glove); wrist.scale.set(0.03, 0.02, 0.016); wrist.position.set(0, 0.004, 0); body.add(wrist);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.031, 0.36, 20, 1), glove);
  arm.position.set(0, -0.18, -0.002); arm.scale.set(1, 1, 0.74); arm.castShadow = true; body.add(arm);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.027, 0.0032, 8, 32), glove);
  band.rotation.x = Math.PI / 2; band.position.y = -0.085; band.scale.set(1.04, 0.76, 1); body.add(band);
  const fingers = FING.map(([x, len, r]) => {
    const j = [];
    let parent = body, y = 0.09, L = [len * 0.45, len * 0.31, len * 0.24];
    for (let k = 0; k < 3; k++) {
      const g = new THREE.Group(); g.position.set(k ? 0 : x, k ? L[k - 1] : y, 0); parent.add(g);
      g.add(seg(r * (1 - k * 0.07), L[k])); j.push(g); parent = g;
    }
    const tip = new THREE.Object3D(); tip.position.y = L[2]; parent.add(tip);
    return { j, tip };
  });
  // thumb: base at palm side, 3 segments
  const tb = new THREE.Group(); tb.position.set(0.03, 0.016, 0.008); body.add(tb);
  const tj = []; let parent = tb; const TL = [0.034, 0.03, 0.026];
  for (let k = 0; k < 3; k++) { const g = new THREE.Group(); g.position.y = k ? TL[k - 1] : 0; parent.add(g); g.add(seg(0.0098 - k * 0.0006, TL[k])); tj.push(g); parent = g; }
  const ttip = new THREE.Object3D(); ttip.position.y = TL[2]; parent.add(ttip);
  scene.add(root);
  const H = { root, body, fingers, thumb: { base: tb, j: tj, tip: ttip }, side };
  return H;
}

// pose: {curl:[4], spread, thumb:{a (abduct, outward), o (opposition, toward palm), c (curl)}}
const POSES = {
  open: { curl: [0.1, 0.1, 0.12, 0.15], spread: 0.08, thumb: { a: 0.7, o: 0.25, c: 0.1 } },
  pinch: { curl: [0.55, 0.95, 1.1, 1.2], spread: 0.02, thumb: { a: 0.35, o: 1.05, c: 0.35 }, idx: [0.55, 0.55, 0.35] },
  grip: { curl: [0.32, 0.36, 0.4, 0.45], spread: 0.03, thumb: { a: 0.2, o: 1.25, c: 0.2 } },
  press: { curl: [0.35, 0.4, 0.45, 0.5], spread: 0.04, thumb: { a: 0.25, o: 1.1, c: -0.15 } },
};
export function blendPose(a, b, k) {
  const A = POSES[a], B = POSES[b], l = (x, y) => x + (y - x) * k;
  return {
    curl: A.curl.map((v, i) => l(v, B.curl[i])), spread: l(A.spread, B.spread),
    thumb: { a: l(A.thumb.a, B.thumb.a), o: l(A.thumb.o, B.thumb.o), c: l(A.thumb.c, B.thumb.c) },
    idx: A.idx || B.idx ? [0, 1, 2].map(i => l((A.idx || [A.curl[0], A.curl[0] * 1.1, A.curl[0] * 0.8])[i], (B.idx || [B.curl[0], B.curl[0] * 1.1, B.curl[0] * 0.8])[i])) : null,
  };
}
export function setPose(H, P) {
  if (typeof P === 'string') P = blendPose(P, P, 0);
  H.fingers.forEach((f, i) => {
    const c = P.curl[i];
    const per = i === 0 && P.idx ? P.idx : [c, c * 1.1, c * 0.8];
    f.j.forEach((g, k) => { g.rotation.set(per[k], 0, 0); });
    f.j[0].rotation.z = (i - 1.5) * -P.spread;
  });
  const T = H.thumb;
  T.base.rotation.set(0, 0, 0);
  T.base.rotation.order = 'ZXY';
  T.base.rotation.z = -P.thumb.a; // abduct outward
  T.base.rotation.y = -P.thumb.o * 0.9; // rotate toward palm
  T.base.rotation.x = P.thumb.o * 0.55;
  T.j[1].rotation.x = P.thumb.c; T.j[2].rotation.x = P.thumb.c * 1.2;
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
// place hand so its grip point (midpoint thumb tip / index tip) lands on world target, with world quaternion q
export function placeHand(H, target, q, P) {
  setPose(H, P);
  H.root.quaternion.copy(q); H.root.position.set(0, 0, 0); H.root.updateMatrixWorld(true);
  H.fingers[0].tip.getWorldPosition(_a); H.thumb.tip.getWorldPosition(_b);
  const mid = _a.add(_b).multiplyScalar(0.5);
  H.root.position.copy(target).sub(mid);
  H.root.visible = true;
}
