// Realistic rigged human hands (hand_rigged.glb: MakeHuman/MPFB2 CC0 base) driven by static pose clips.
// Public API kept from the procedural version: makeHand(side), blendPose(a,b,k), setPose(H,P), placeHand(H,target,q,P).
// Root frame convention (same as before): origin = wrist, fingers +Y, palm +Z, thumb +X (right) / -X (left).
import { THREE, scene, A } from './world.js';

const POSE_MAP = { open: 'OPEN', relax: 'RELAX', pinch: 'PEEL', peel: 'PEEL', tear: 'PINCH_TEAR', grip: 'HOLD', hold: 'HOLD', press: 'HOLD' };
// GLB frame (fingers -Z, back +Y, R thumb -X) -> root frame
const RQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, -1, 0)));

let skinMat = null, nailMat = null, sleeveMat = null, cuffMat = null;
function mats(src) {
  if (skinMat) return;
  skinMat = new THREE.MeshPhysicalMaterial({
    map: src.map, normalMap: src.normalMap, roughnessMap: src.roughnessMap, metalnessMap: src.metalnessMap, aoMap: src.aoMap,
    roughness: 1, metalness: 0, specularIntensity: 0.6, sheen: 0.35, sheenRoughness: 0.6, sheenColor: new THREE.Color('#ffd9c8'),
    envMapIntensity: 0.55,
  });
  if (src.normalMap) skinMat.normalScale = src.normalScale.clone();
  sleeveMat = new THREE.MeshPhysicalMaterial({ color: '#e7e9ec', roughness: 0.82, sheen: 0.6, sheenRoughness: 0.8, sheenColor: new THREE.Color('#ffffff'), envMapIntensity: 0.5, side: THREE.DoubleSide });
  cuffMat = new THREE.MeshStandardMaterial({ color: '#d4d7db', roughness: 0.75 });
}

const POSES = { R: {}, L: {} };
function readPoses() {
  if (POSES.R.OPEN) return;
  for (const clip of A.handGLTF.animations) {
    for (const tr of clip.tracks) {
      if (!tr.name.endsWith('.quaternion')) continue;
      const bone = tr.name.slice(0, -'.quaternion'.length); const s = bone.endsWith('R') ? 'R' : 'L';
      (POSES[s][clip.name] ||= {})[bone] = new THREE.Quaternion().fromArray(tr.values, 0);
    }
  }
}

export function makeHand(side = 1) {
  readPoses();
  const s = side > 0 ? 'R' : 'L';
  const rig = A.handGLTF.scene.getObjectByName('HandRig_' + s);
  const root = new THREE.Group(), inner = new THREE.Group();
  inner.quaternion.copy(RQ); root.add(inner); inner.add(rig);
  rig.traverse(o => {
    if (o.isMesh) {
      o.frustumCulled = false; o.castShadow = true; o.receiveShadow = true;
      if (o.name.startsWith('Hand_')) { mats(o.material); o.material = skinMat; }
      else { o.material.envMapIntensity = 0.6; o.material.roughness = Math.max(0.3, o.material.roughness ?? 0.3); }
    }
  });
  // clinician sleeve: hides the forearm cut, follows the forearm axis (GLB +Z)
  const a = new THREE.Vector3(0, 0, 0), b = rig.getObjectByName('lowerarm01' + s).position.clone();
  const ax = b.clone().sub(a).normalize();
  const sl = new THREE.Group(); inner.add(sl);
  sl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), ax);
  const len = 0.62, z0 = 0.085;
  const sg = new THREE.CylinderGeometry(0.047, 0.04, len, 40, 8, true);
  const sp = sg.attributes.position; // soft folds
  for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i), th = Math.atan2(z, x); const f = 1 + 0.035 * Math.sin(th * 5 + y * 18) * (0.5 + 0.5 * Math.sin(y * 9)); sp.setX(i, x * f); sp.setZ(i, z * f * 0.84); }
  sg.computeVertexNormals();
  const sleeve = new THREE.Mesh(sg, sleeveMat); sleeve.position.y = z0 + len / 2; sleeve.castShadow = true; sleeve.receiveShadow = true; sl.add(sleeve);
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.0405, 0.0055, 12, 48), cuffMat); cuff.rotation.x = Math.PI / 2; cuff.scale.set(1, 0.84, 1); cuff.position.y = z0 + 0.002; sl.add(cuff);
  scene.add(root);
  const bones = {}; rig.traverse(o => { if (o.isBone) bones[o.name] = o; });
  const thumbTip = new THREE.Object3D(); thumbTip.position.y = 0.027; bones['finger1-3' + s].add(thumbTip);
  const indexTip = new THREE.Object3D(); indexTip.position.y = 0.021; bones['finger2-3' + s].add(indexTip);
  const indexMid = new THREE.Object3D(); indexMid.position.y = 0.014; bones['finger2-2' + s].add(indexMid);
  return { root, inner, rig, bones, s, side, thumbTip, indexTip, indexMid };
}

export function blendPose(a, b, k) { return { a, b, k: Math.max(0, Math.min(1, k)) }; }
const _q = new THREE.Quaternion();
// motion capture of the user's reference videos (REF02: pouch / lid peel / hold, REF03: holding mold, peeling)
const MC = {};
function mocapTracks() {
  if (MC.ready) return; MC.ready = true;
  for (const clip of (A.mocapGLTF ? A.mocapGLTF.animations : [])) {
    MC[clip.name] = { R: {}, L: {}, W: {}, dur: clip.duration };
    for (const tr of clip.tracks) {
      if (!tr.name.endsWith('.quaternion')) continue;
      const bone = tr.name.slice(0, -'.quaternion'.length);
      const ch = ['HandRig_', 'lowerarm01', 'lowerarm02', 'wrist'].findIndex(k => bone.startsWith(k));
      if (ch >= 0) { const sd0 = bone.slice(-1); (MC[clip.name].W[sd0] ||= [])[ch] = tr.createInterpolant(new Float32Array(4)); continue; }
      if (bone.startsWith('HandRig') || bone.startsWith('lowerarm01')) continue;
      const sd = bone.endsWith('R') ? 'R' : 'L';
      MC[clip.name][sd][bone] = tr.createInterpolant(new Float32Array(4));
    }
  }
}
const _mq = new THREE.Quaternion(), _mq2 = new THREE.Quaternion();
function sampleMC(s, clip, t, bone) {
  const it = MC[clip] && MC[clip][s][bone]; if (!it) return null;
  const d = MC[clip].dur, c = x => Math.max(0, Math.min(d, x));
  _mq.fromArray(it.evaluate(c(t)));
  _mq2.fromArray(it.evaluate(c(t - 0.12))); _mq.slerp(_mq2, 1 / 3);
  _mq2.fromArray(it.evaluate(c(t + 0.12))); _mq.slerp(_mq2, 1 / 4);
  return _mq;
}
export function mocap(P, clip, t, w = 0.7, t0 = null, ww = 0, lock = 0) { if (typeof P === 'string') P = { a: P, b: P, k: 0 }; return { ...P, mc: { clip, t, w, t0: t0 ?? t, ww, lock } }; }
// wrist: smoothed rotation of the captured hand relative to its pose at t0 (local delta, capped)
const _w0 = new THREE.Quaternion(), _w1 = new THREE.Quaternion(), _w2 = new THREE.Quaternion(), _I = new THREE.Quaternion();
const _wc = new THREE.Quaternion();
function chainAt(W, d, t, out) { // composite rig-space orientation of the wrist bone
  const tc = Math.max(0, Math.min(d, t)); out.identity();
  for (const it of W) if (it) out.multiply(_wc.fromArray(it.evaluate(tc)));
  return out;
}
function wristSample(W, d, t, out) {
  out.set(0, 0, 0, 0);
  [-0.3, -0.15, 0, 0.15, 0.3].forEach((o, i) => { chainAt(W, d, t + o, _w2); if (out.dot(_w2) < 0) _w2.set(-_w2.x, -_w2.y, -_w2.z, -_w2.w); const k = [1, 2, 3, 2, 1][i]; out.x += _w2.x * k; out.y += _w2.y * k; out.z += _w2.z * k; out.w += _w2.w * k; });
  return out.normalize();
}
const _C = new THREE.Quaternion();
function wristDelta(H, mc) {
  mocapTracks(); const M = MC[mc.clip]; const W = M && M.W[H.s]; if (!W || !(mc.ww > 0)) return null;
  wristSample(W, M.dur, mc.t0, _w0); wristSample(W, M.dur, mc.t, _w1);
  const d = _w0.invert().multiply(_w1); // delta in the hand's own frame
  const ang = 2 * Math.acos(Math.min(1, Math.abs(d.w))), cap = 0.45;
  const k = mc.ww * (ang > cap ? cap / ang : 1);
  d.copy(_I.identity().slerp(d, k));
  _C.copy(RQ).multiply(H.rig.quaternion);
  ['lowerarm01', 'lowerarm02', 'wrist'].forEach(n => { const bn = H.bones[n + H.s]; if (bn) _C.multiply(bn.quaternion); });
  return _C.clone().multiply(d).multiply(_C.clone().invert());
}
export function setPose(H, P) {
  if (typeof P === 'string') P = { a: P, b: P, k: 0 };
  const PA = POSES[H.s][POSE_MAP[P.a]], PB = POSES[H.s][POSE_MAP[P.b]];
  for (const n in PA) { const bn = H.bones[n]; if (!bn) continue; bn.quaternion.copy(PA[n]).slerp(PB[n], P.k); }
  if (P.mc && P.mc.w > 0) { mocapTracks(); for (const n in PA) { if (n.startsWith('lowerarm') || n.startsWith('wrist')) continue; const q = sampleMC(H.s, P.mc.clip, P.mc.t, n); const c = n.startsWith('finger1') || n.startsWith('finger2'); if (q) H.bones[n].quaternion.slerp(q, P.mc.w * (c ? 1 - (P.mc.lock || 0) : 1)); } }
  // 'press': extra thumb flexion
  const pw = (P.a === 'press' ? 1 - P.k : 0) + (P.b === 'press' ? P.k : 0);
  if (pw > 0) ['finger2-1', 'finger3-1', 'finger4-1'].forEach(n => H.bones[n + H.s].quaternion.multiply(_q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.16 * pw)));
  H.tearW = (P.a === 'tear' ? 1 - P.k : 0) + (P.b === 'tear' ? P.k : 0);
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
// place hand so its grip point lands on world target with world quaternion q
export function placeHand(H, target, q, P) {
  setPose(H, P);
  H.root.quaternion.copy(q);
  if (P && P.mc) { const wd = wristDelta(H, P.mc); if (wd) H.root.quaternion.multiply(wd); }
  H.root.position.set(0, 0, 0); H.root.updateMatrixWorld(true);
  H.indexTip.getWorldPosition(_a); H.thumbTip.getWorldPosition(_b); H.indexMid.getWorldPosition(_c);
  const mid = _a.add(_b).multiplyScalar(0.5);
  if (H.tearW) mid.lerp(_b.add(_c).multiplyScalar(0.5), H.tearW); // key pinch: thumb pad on index side
  H.root.position.copy(target).sub(mid);
  H.root.visible = true;
}

// orientation that points the fingers along F and the index->thumb pinch axis along N (world), for pose P
const _m1 = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
export function gripQuat(H, P, F_, N_) {
  setPose(H, P);
  H.root.quaternion.identity(); H.root.position.set(0, 0, 0); H.root.updateMatrixWorld(true);
  const it = H.indexTip.getWorldPosition(new THREE.Vector3()), tt = H.thumbTip.getWorldPosition(new THREE.Vector3());
  if (H.tearW) tt.lerp(H.indexMid.getWorldPosition(new THREE.Vector3()), 0); // thumb still defines the axis
  const fl = new THREE.Vector3(0, 1, 0), al = tt.sub(it); al.addScaledVector(fl, -al.dot(fl)).normalize();
  const F = F_.clone().normalize(), N = N_.clone(); N.addScaledVector(F, -N.dot(F)).normalize();
  _m1.makeBasis(fl, al, new THREE.Vector3().crossVectors(fl, al));
  _m2.makeBasis(F, N, new THREE.Vector3().crossVectors(F, N));
  return new THREE.Quaternion().setFromRotationMatrix(_m2.multiply(_m1.transpose()));
}
