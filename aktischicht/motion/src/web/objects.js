// Scene objects built from assets + procedural props
import { THREE, A, scene, soleY } from './world.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { rnd } from './core.js';
import { makeHand } from './hand.js';

export const O = {};
export function buildObjects() {
  // ---------- package ----------
  O.pkgRoot = new THREE.Group(); O.pkgRoot.add(A.pkg); scene.add(O.pkgRoot);

  // ---------- leg rig: yaw > tip > inner(offset so wound = origin) ----------
  O.legYaw = new THREE.Group(); O.legTip = new THREE.Group(); O.legInner = new THREE.Group();
  O.legYaw.add(O.legTip); O.legTip.add(O.legInner); O.legInner.add(A.legRaw);
  O.legInner.position.set(-A.anchor.x, -A.anchor.y, -A.anchor.z);
  scene.add(O.legYaw);

  // applied matrix on wound (guide surface w/ matrix material)
  O.applied = new THREE.Mesh(A.guideMesh.geometry, A.matrixMat);
  O.applied.position.y = -0.0005; O.legInner.add(O.applied);

  // cut shape (wound outline + margin), XY plane, normal +Z; (x,y) <-> leg local (x,z) about anchor
  // finely tessellated disc following the outline (so it can bend to the sole without facets)
  const cg = (() => {
    const OL = A.outline.map(([x, z]) => { const r = Math.hypot(x, z), k = (r + 0.0035) / r; return [x * k, z * k]; });
    const NR = 14, NS = OL.length, T = 0.0007, pos = [], idx = [];
    const ring = (f, zz) => { const b = pos.length / 3; for (let k = 0; k < NS; k++) { const e = f < 1 ? f : 1; pos.push(OL[k][0] * e, OL[k][1] * e, zz); } return b; };
    const cap = (zz, flip) => { const c = pos.length / 3; pos.push(0, 0, zz); let prev = null;
      for (let r = 1; r <= NR; r++) { const f = r / NR, zr = zz * (r === NR ? 0.55 : 1), b = ring(f, zr);
        for (let k = 0; k < NS; k++) { const k2 = (k + 1) % NS;
          if (!prev) { flip ? idx.push(c, b + k2, b + k) : idx.push(c, b + k, b + k2); }
          else { const a0 = prev + k, a1 = prev + k2, b0 = b + k, b1 = b + k2; flip ? idx.push(a0, b1, b0, a0, a1, b1) : idx.push(a0, b0, b1, a0, b1, a1); } }
        prev = b; } return prev; };
    const topRim = cap(T, false), botRim = cap(-T, true);
    for (let k = 0; k < NS; k++) { const k2 = (k + 1) % NS; idx.push(topRim + k, botRim + k, botRim + k2, topRim + k, botRim + k2, topRim + k2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
  })();
  { const cp = cg.attributes.position, h0 = soleY(A.anchor.x, A.anchor.z);
    for (let i = 0; i < cp.count; i++) { const dh = soleY(A.anchor.x + cp.getX(i), A.anchor.z + cp.getY(i)) - h0; cp.setZ(i, cp.getZ(i) - dh); }
    cg.computeVertexNormals(); }
  O.cutMat = A.matrixMat.clone(); Object.assign(O.cutMat, { transmission: 0.92, roughness: 0.16, sheen: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.9 }); O.cutMat.color.set('#fbfaf6');
  O.cut = new THREE.Mesh(cg, O.cutMat); O.cut.matrixAutoUpdate = false; scene.add(O.cut);
  O.cutOutline = A.outline.map(([x, z]) => { const r = Math.hypot(x, z), k = (r + 0.0035) / r; return [x * k, z * k]; });

  // solo matrix clones
  const mk = () => { const m = A.NanoEx_Matrix.clone(); m.morphTargetInfluences = new Array(A.NanoEx_Matrix.morphTargetInfluences.length).fill(0); m.castShadow = true; return m; };
  O.mSolo = mk(); scene.add(O.mSolo);
  O.mSheet = mk(); scene.add(O.mSheet); // the sheet that gets cut (scene 11)
  O.mSheet.material = A.matrixMat.clone(); Object.assign(O.mSheet.material, { transmission: 0.97, roughness: 0.1, thickness: 0.0012, attenuationDistance: 0.25 }); O.mSheet.material.color.set('#fbf8f1');
  O.mSample = mk(); scene.add(O.mSample);

  // grid card behind solo matrix (shows transparency)
  const gc = document.createElement('canvas'); gc.width = 1600; gc.height = 1000;
  const g = gc.getContext('2d'); g.fillStyle = '#e7e8ea'; g.fillRect(0, 0, 1600, 1000);
  g.strokeStyle = 'rgba(214,0,28,0.55)'; g.lineWidth = 3;
  for (let x = 0; x <= 1600; x += 50) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1000); g.stroke(); }
  for (let y = 0; y <= 1000; y += 50) { g.beginPath(); g.moveTo(0, y); g.lineTo(1600, y); g.stroke(); }
  g.fillStyle = 'rgba(17,18,20,0.85)'; g.font = '700 190px Poppins'; g.textAlign = 'center'; g.fillText('NanoEx', 800, 560);
  const gt = new THREE.CanvasTexture(gc); gt.colorSpace = THREE.SRGBColorSpace; gt.anisotropy = 8;
  O.grid = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.2), new THREE.MeshStandardMaterial({ map: gt, roughness: 0.8 }));
  scene.add(O.grid);

  // abstract wound-bed terrain
  const tg = new THREE.PlaneGeometry(0.22, 0.22, 200, 200); tg.rotateX(-Math.PI / 2);
  const tp = tg.attributes.position, cols = new Float32Array(tp.count * 3);
  const skin = new THREE.Color('#d8d4d0'), wnd = new THREE.Color('#b24a4c');
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i), z = tp.getZ(i), r = Math.hypot(x, z * 1.15);
    const bowl = Math.exp(-Math.pow(r / 0.033, 4));
    const n = (Math.sin(x * 900) * Math.sin(z * 870) + Math.sin(x * 1500 + z * 1300) * 0.6) * 0.00025 * bowl;
    tp.setY(i, -0.0072 * bowl + n);
    const c = skin.clone().lerp(wnd, Math.pow(bowl, 0.7)); cols.set([c.r, c.g, c.b], i * 3);
  }
  tg.setAttribute('color', new THREE.BufferAttribute(cols, 3)); tg.computeVertexNormals();
  O.terrain = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }));
  O.terrain.receiveShadow = true; scene.add(O.terrain);

  // ECM fibres
  const FN = 760;
  O.fibers = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: '#f3f2ef', roughness: 0.45 }), FN);
  O.fiberData = [];
  for (let i = 0; i < FN; i++) {
    const p = new THREE.Vector3(rnd(i) - 0.5, rnd(i + 0.3) - 0.5, rnd(i + 0.7) - 0.5).multiplyScalar(0.2);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(i + 1.1) * 6.28, rnd(i + 2.2) * 6.28, rnd(i + 3.3) * 6.28));
    O.fiberData.push({ p, q, r: 0.00035 + rnd(i + 4.4) * 0.0005, len: 0.03 + rnd(i + 5.5) * 0.07, d: p.length() });
  }
  scene.add(O.fibers);
  const NN = 90;
  O.nodes = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshStandardMaterial({ color: '#d6001c', roughness: 0.35, emissive: '#5a0008', emissiveIntensity: 0.4 }), NN);
  O.nodeData = [];
  for (let i = 0; i < NN; i++) { const f = O.fiberData[(i * 7) % FN]; const p = f.p.clone().add(new THREE.Vector3(0, 1, 0).applyQuaternion(f.q).multiplyScalar(f.len * rnd(i + 9))); O.nodeData.push({ p, d: p.length(), s: 0.0011 + rnd(i + 8) * 0.0012 }); }
  scene.add(O.nodes);

  // dissolve particles
  const PN = 420, pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PN * 3), 3));
  pg.setAttribute('alpha', new THREE.BufferAttribute(new Float32Array(PN), 1));
  O.parts = new THREE.Points(pg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: 'attribute float alpha; varying float vA; void main(){ vA=alpha; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize = 6.0*(0.25/-mv.z); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'varying float vA; void main(){ float d=length(gl_PointCoord-0.5); if(d>0.5) discard; gl_FragColor=vec4(0.97,0.96,0.94, vA*(1.-d*1.6)); }',
  }));
  O.parts.frustumCulled = false; scene.add(O.parts);

  // sterile dome (fresnel shell)
  O.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { op: { value: 1 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'uniform float op; varying vec3 vN; varying vec3 vV; void main(){ float f=pow(1.-abs(dot(vN,vV)),2.6); vec3 c=mix(vec3(1.),vec3(0.84,0.0,0.11),smoothstep(0.55,1.,f)*0.7); gl_FragColor=vec4(c,(0.05+f*0.75)*op); }',
  }));
  scene.add(O.dome);

  // droplets
  O.drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshPhysicalMaterial({ color: '#f4fbff', roughness: 0.02, transmission: 1, thickness: 0.002, ior: 1.33, clearcoat: 1, envMapIntensity: 1.6 }), 26);
  scene.add(O.drops);

  // air pockets (between matrix and mold)
  O.air = new THREE.Group();
  const airMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', metalness: 0.1, roughness: 0.08, iridescence: 0.35, iridescenceIOR: 1.3, transparent: true, opacity: 0.5, emissive: '#e6edf5', emissiveIntensity: 0.3, side: THREE.DoubleSide, envMapIntensity: 1.5, depthWrite: false });
  const spots = [[0.032, 0.03], [-0.03, 0.033], [0.034, -0.026], [-0.033, -0.03], [0.004, 0.036], [0.036, 0.004], [-0.036, 0.002], [-0.006, -0.036]];
  spots.forEach(([x, z], i) => { const d = new THREE.Mesh(new THREE.CircleGeometry(1, 40), airMat); d.rotation.x = -Math.PI / 2; d.position.set(x, 0.0026, z); d.userData = { i }; O.air.add(d); });
  O.airSpots = spots;
  A.Product.add(O.air);

  // forceps
  O.forceps = new THREE.Group();
  const fShape = new THREE.Shape(); fShape.moveTo(0, -0.0032); fShape.lineTo(0.115, -0.0007); fShape.quadraticCurveTo(0.118, 0, 0.115, 0.0007); fShape.lineTo(0, 0.0032); fShape.closePath();
  const fGeo = new THREE.ExtrudeGeometry(fShape, { depth: 0.0011, bevelEnabled: true, bevelThickness: 0.0003, bevelSize: 0.0003, bevelSegments: 2 });
  fGeo.translate(-0.115, 0, -0.00055); // tip at origin
  const steel = new THREE.MeshStandardMaterial({ color: '#e4e7ea', metalness: 0.85, roughness: 0.2, envMapIntensity: 1.8 });
  O.fArmA = new THREE.Mesh(fGeo, steel); O.fArmB = new THREE.Mesh(fGeo, steel);
  O.fArmA.castShadow = O.fArmB.castShadow = true;
  O.forceps.add(O.fArmA, O.fArmB);
  scene.add(O.forceps);

  // secondary dressing pad, conforming to sole
  const PW = 0.066, PL = 0.062, rr = 0.013, PSX = -0.009, PSZ = -0.007;
  const bg2 = new THREE.BoxGeometry(PW, 0.0026, PL, 70, 1, 56);
  const bp = bg2.attributes.position;
  O.padFlat = new Float32Array(bp.array.length); O.padConf = new Float32Array(bp.array.length);
  for (let i = 0; i < bp.count; i++) {
    let x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i);
    const ex = Math.abs(x) - (PW / 2 - rr), ez = Math.abs(z) - (PL / 2 - rr);
    if (ex > 0 && ez > 0) { const l = Math.hypot(ex, ez); if (l > rr) { x = Math.sign(x) * (PW / 2 - rr + ex * rr / l); z = Math.sign(z) * (PL / 2 - rr + ez * rr / l); } }
    const edge = Math.min(PW / 2 - Math.abs(x), PL / 2 - Math.abs(z));
    const yy = y * Math.min(1, edge / 0.006 + 0.25); // tapered edges
    z += PSZ; x += PSX; // centre the pad a little toward the sole middle so it doesn't overhang the medial edge
    O.padFlat.set([x, yy + soleY(A.anchor.x, A.anchor.z) - 0.0042, z], i * 3);
    const h0 = soleY(A.anchor.x, A.anchor.z); let hh = soleY(x + A.anchor.x, z + A.anchor.z); hh = Math.max(h0 - 0.008, Math.min(h0 + 0.02, hh));
    O.padConf.set([x, yy + hh - 0.0042, z], i * 3);
  }
  bp.array.set(O.padFlat); bg2.computeVertexNormals();
  const nc = document.createElement('canvas'); nc.width = nc.height = 512; const n2 = nc.getContext('2d');
  const id = n2.createImageData(512, 512); for (let i = 0; i < 512 * 512; i++) { const v = 200 + rnd(i * 0.37) * 55; id.data.set([v, v, v, 255], i * 4); }
  n2.putImageData(id, 0, 0);
  const bt = new THREE.CanvasTexture(nc); bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.repeat.set(3, 3);
  O.pad = new THREE.Mesh(bg2, new THREE.MeshStandardMaterial({ color: '#f1f1ef', roughness: 0.88, bumpMap: bt, bumpScale: 0.6 }));
  O.pad.castShadow = O.pad.receiveShadow = true;
  O.pad.position.set(A.anchor.x, 0, A.anchor.z); O.legInner.add(O.pad);

  // curl demo: plinth + press slab
  O.demo = new THREE.Group();
  O.plinth = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.012, 0.16, 4, 0.004), new THREE.MeshStandardMaterial({ color: '#d9dbde', roughness: 0.6 }));
  O.plinth.position.y = -0.006; O.plinth.receiveShadow = true;
  O.slab = new THREE.Mesh(new RoundedBoxGeometry(0.125, 0.004, 0.125, 4, 0.0015), O.pad.material);
  O.slab.castShadow = true;
  O.demo.add(O.plinth, O.slab, O.mSample);
  scene.add(O.demo);

  // hands + tear strip
  O.handR = makeHand(1); O.handL = makeHand(-1);
  const SN = 40, sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SN + 1) * 2 * 3), 3));
  const idx = []; for (let i = 0; i < SN; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } sg.setIndex(idx);
  O.strip = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: '#dfe2e6', metalness: 0.75, roughness: 0.28, side: THREE.DoubleSide }));
  O.strip.frustumCulled = false; O.strip.castShadow = true; scene.add(O.strip);
  O.setStrip = (p0, c, p1, across, w) => {
    const a = sg.attributes.position;
    for (let i = 0; i <= SN; i++) { const u = i / SN; const p = new THREE.Vector3().addScaledVector(p0, (1 - u) * (1 - u)).addScaledVector(c, 2 * (1 - u) * u).addScaledVector(p1, u * u);
      a.setXYZ(i * 2, p.x - across.x * w / 2, p.y - across.y * w / 2, p.z - across.z * w / 2); a.setXYZ(i * 2 + 1, p.x + across.x * w / 2, p.y + across.y * w / 2, p.z + across.z * w / 2); }
    a.needsUpdate = true; sg.computeVertexNormals();
  };
  O.all = [O.handR.root, O.handL.root, O.strip, O.pkgRoot, O.legYaw, O.cut, O.mSolo, O.mSheet, O.grid, O.terrain, O.fibers, O.nodes, O.parts, O.dome, O.drops, O.forceps, O.demo];
}
export function setPad(k) {
  const a = O.pad.geometry.attributes.position.array;
  for (let i = 0; i < a.length; i++) a[i] = O.padFlat[i] + (O.padConf[i] - O.padFlat[i]) * k;
  O.pad.geometry.attributes.position.needsUpdate = true;
  O.pad.geometry.computeVertexNormals();
}
