import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as T from './tex.js';

const rb = (w, h, d, r = 0.03, s = 4) => new RoundedBoxGeometry(w, h, d, s, r);
const shadowy = (o) => { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
function rrShape(x0, y0, w, h, r) { const s = new THREE.Shape(); s.moveTo(x0 + r, y0); s.lineTo(x0 + w - r, y0); s.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r); s.lineTo(x0 + w, y0 + h - r); s.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h); s.lineTo(x0 + r, y0 + h); s.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0); return s; }

export const MAT = {};
export function initMats() {
  const bump = T.powderBump();
  MAT.blue = new THREE.MeshPhysicalMaterial({ color: '#0a72cc', roughness: 0.42, metalness: 0.0, clearcoat: 0.35, clearcoatRoughness: 0.35, normalMap: bump, normalScale: new THREE.Vector2(0.18, 0.18) });
  MAT.black = new THREE.MeshStandardMaterial({ color: '#0e0f12', roughness: 0.55 });
  MAT.rubber = new THREE.MeshStandardMaterial({ color: '#141518', roughness: 0.8 });
  MAT.chrome = new THREE.MeshStandardMaterial({ color: '#d9dde2', roughness: 0.18, metalness: 1.0 });
  MAT.alu = new THREE.MeshStandardMaterial({ color: '#b9bec4', roughness: 0.38, metalness: 0.85, normalMap: T.hammerBump(), normalScale: new THREE.Vector2(0.5, 0.5) });
  MAT.hole = new THREE.MeshStandardMaterial({ color: '#030304', roughness: 0.9 });
  MAT.brass = new THREE.MeshStandardMaterial({ color: '#c9a35a', roughness: 0.3, metalness: 1 });
}

// ======================= POWER STATION =======================
export function buildStation() {
  const W = 3.0, H = 2.7, D = 0.76, A = 0.66; const G = new THREE.Group(); G.name = 'station';
  const front = T.stationFront();
  const body = new THREE.Mesh(rb(W, H, D, 0.035), MAT.blue); body.position.y = H / 2; G.add(body);
  const faceMat = MAT.blue.clone(); faceMat.map = front; faceMat.color.set('#ffffff');
  const face = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.03, H - 0.03), faceMat); face.position.set(0, H / 2, D / 2 + 0.0015); G.add(face);
  // sides
  const sR = MAT.blue.clone(); sR.map = T.stationSideR(); sR.color.set('#fff');
  const pr = new THREE.Mesh(new THREE.PlaneGeometry(D - 0.04, H - 0.04), sR); pr.rotation.y = Math.PI / 2; pr.position.set(W / 2 + 0.0015, H / 2, 0); G.add(pr);
  const sL = MAT.blue.clone(); sL.map = T.stationSideL(); sL.color.set('#fff');
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(D - 0.04, H - 0.04), sL); pl.rotation.y = -Math.PI / 2; pl.position.set(-W / 2 - 0.0015, H / 2, 0); G.add(pl);
  // arch plate (D shape with handle cut-out)
  const R = 0.62; const s = new THREE.Shape(); s.moveTo(-W / 2, -0.05); s.lineTo(W / 2, -0.05); s.lineTo(W / 2, A - R); s.absarc(W / 2 - R, A - R, R, 0, Math.PI / 2, false); s.lineTo(-W / 2 + R, A); s.absarc(-W / 2 + R, A - R, R, Math.PI / 2, Math.PI, false); s.lineTo(-W / 2, -0.05);
  s.holes.push(rrShape(-0.56, 0.11, 1.12, 0.37, 0.07));
  const archG = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 24 });
  const arch = new THREE.Mesh(archG, MAT.blue); arch.position.set(0, H, -0.05); G.add(arch);
  // rubber grip over the top edge
  const grip = new THREE.Mesh(rb(1.38, 0.15, 0.17, 0.06), MAT.rubber); grip.position.set(0, H + A - 0.02, -0.025); G.add(grip);
  // arch screws
  for (const x of [-1.1, 1.1]) { const sc = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), MAT.chrome); sc.rotation.x = Math.PI / 2; sc.position.set(x, H + 0.07, 0.02); G.add(sc); }
  // acrylic window
  const fy = (v) => H - v * H; const fx = (v) => -W / 2 + v * W; // front coords (fraction of W, fraction of H from top)
  const acr = rrShape(fx(0.103), fy(0.341), (0.978 - 0.103) * W, (0.341 - 0.031) * H, 0.07);
  const acrM = new THREE.MeshPhysicalMaterial({ color: '#d8ecfb', roughness: 0.28, transparent: true, opacity: 0.42, clearcoat: 1, clearcoatRoughness: 0.08, depthWrite: false });
  const acrylic = new THREE.Mesh(new THREE.ExtrudeGeometry(acr, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1 }), acrM); acrylic.position.z = D / 2 + 0.012; acrylic.renderOrder = 2; G.add(acrylic);
  // LED bar with black frame
  const lx0 = fx(0.168), lx1 = fx(0.85), ly0 = fy(0.245), ly1 = fy(0.098);
  const ledFrame = new THREE.Mesh(new THREE.BoxGeometry(lx1 - lx0, ly1 - ly0, 0.03), MAT.black); ledFrame.position.set((lx0 + lx1) / 2, (ly0 + ly1) / 2, D / 2 + 0.016); G.add(ledFrame);
  const ledM = new THREE.MeshStandardMaterial({ color: '#e9ecef', roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 0.0 });
  const led = new THREE.Mesh(new THREE.PlaneGeometry(lx1 - lx0 - 0.06, ly1 - ly0 - 0.06), ledM); led.position.set((lx0 + lx1) / 2, (ly0 + ly1) / 2, D / 2 + 0.0325); G.add(led);
  G.userData.led = ledM;
  // rivets
  for (const [x, y] of [[0.515, 0.078], [0.512, 0.267], [0.153, 0.175], [0.861, 0.171]]) { const rv = new THREE.Mesh(new THREE.SphereGeometry(0.058, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), MAT.chrome); rv.scale.y = 0.55; rv.rotation.x = Math.PI / 2; rv.position.set(fx(x), fy(y), D / 2 + 0.052); G.add(rv); }
  // battery indicator bars + blue slit
  const [ic, ig] = T.mk(256, 96); ig.clearRect(0, 0, 256, 96); ig.fillStyle = '#0b0f14';
  ig.fillRect(10, 30, 10, 36); for (let i = 0; i < 5; i++) ig.fillRect(60 + i * 36, 66 - (12 + i * 9), 22, 12 + i * 9);
  const indM = new THREE.MeshBasicMaterial({ map: T.tex(ic), transparent: true, depthWrite: false });
  const ind = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.16), indM); ind.position.set(fx(0.84), fy(0.29), D / 2 + 0.0025); G.add(ind);
  const slitM = new THREE.MeshStandardMaterial({ color: '#05070a', emissive: '#2f7dff', emissiveIntensity: 1.6 });
  const slit = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.035), slitM); slit.position.set(fx(0.85), fy(0.322), D / 2 + 0.003); G.add(slit);
  // ---- right side ports (z from front) ----
  const zc = (cx) => D / 2 - (cx / 400) * D, yc = (cy) => H - (cy / 1440) * H, X = W / 2;
  const jack = (z, y, r = 0.055) => { const g = new THREE.Group(); const ring = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.5, r * 1.6, 0.03, 24), MAT.black); ring.rotation.z = Math.PI / 2; g.add(ring); const hole = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.75, r * 0.75, 0.032, 18), MAT.hole); hole.rotation.z = Math.PI / 2; hole.position.x = 0.002; g.add(hole); const pin = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.2, r * 0.2, 0.034, 8), MAT.chrome); pin.rotation.z = Math.PI / 2; g.add(pin); g.position.set(X + 0.012, y, z); return g; };
  for (const cy of [585, 700]) G.add(jack(zc(255), yc(cy)));
  for (const cy of [850, 935, 1020, 1105]) G.add(jack(zc(270), yc(cy), 0.045));
  G.add(jack(zc(275), yc(1300), 0.06));
  for (const cy of [148, 292]) { const u = new THREE.Group(); const o = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.27, 0.11), MAT.black); u.add(o); const t = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.2, 0.025), new THREE.MeshStandardMaterial({ color: '#1f5fd0', roughness: .4 })); t.position.z = 0.015; u.add(t); u.position.set(X + 0.012, yc(cy), zc(250)); G.add(u); }
  // ---- left side: 12V socket, button, aviation ----
  const XL = -W / 2 - 0.012;
  const sock = new THREE.Group(); const so = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.18, 0.06, 32), MAT.rubber); so.rotation.z = Math.PI / 2; sock.add(so);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.14, 0.05, 32), MAT.rubber); cap.rotation.z = Math.PI / 2; cap.position.x = -0.04; sock.add(cap);
  sock.position.set(XL, H * 0.8, 0); G.add(sock);
  const btn = new THREE.Group(); const br = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 32), MAT.chrome); br.rotation.z = Math.PI / 2; btn.add(br); const bb = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 32), MAT.black); bb.rotation.z = Math.PI / 2; btn.add(bb); btn.position.set(XL, H * 0.5, 0); G.add(btn);
  const av = new THREE.Group(); const a1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 6), MAT.black); a1.rotation.z = Math.PI / 2; av.add(a1); const a2 = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 24), MAT.chrome); a2.rotation.z = Math.PI / 2; a2.position.x = -0.05; av.add(a2); av.position.set(XL, H * 0.2, 0); G.add(av);
  // side studs
  for (const sx of [1, -1]) for (const zz of [D / 2 - 0.07, -D / 2 + 0.07]) for (const yy of [0.12, H - 0.12]) { const st = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 6), MAT.chrome); st.position.set(sx * (W / 2 + 0.01), yy, zz); G.add(st); }
  // feet
  for (const sx of [-1, 1]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.05, 20), MAT.rubber); f.position.set(sx * 1.1, -0.025, 0); G.add(f); }
  G.userData.size = { W, H: H + A, D };
  return shadowy(G);
}

// ======================= FOLDING SOLAR PANEL =======================
export function buildPanel() {
  const w = 3.2, h = 2.7, th = 0.16, fw = 0.085; const G = new THREE.Group(); G.name = 'panel';
  const cellTex = T.solarHalf(w - 2 * fw, h - 2 * fw);
  const glassM = new THREE.MeshPhysicalMaterial({ map: cellTex, roughness: 0.28, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.08, specularIntensity: 0.35, envMapIntensity: 0.35 });
  const backM = new THREE.MeshStandardMaterial({ color: '#b8bdc4', roughness: 0.55, metalness: 0.35, normalMap: MAT.alu.normalMap, normalScale: new THREE.Vector2(0.25, 0.25) });
  const half = (sign) => {
    const g = new THREE.Group();
    const inner = new THREE.Group(); g.add(inner);
    const cx = sign * (w / 2 + 0.02);
    // frame bars
    const bar = (bw, bh, x, y) => { const m = new THREE.Mesh(rb(bw, bh, th, 0.02, 2), MAT.alu); m.position.set(x, y, 0); inner.add(m); };
    bar(w, fw, cx, h / 2 - fw / 2); bar(w, fw, cx, -h / 2 + fw / 2); bar(fw, h, cx - w / 2 + fw / 2, 0); bar(fw, h, cx + w / 2 - fw / 2, 0);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(w - 2 * fw, h - 2 * fw), glassM); glass.position.set(cx, 0, th / 2 - 0.03); inner.add(glass);
    const back = new THREE.Mesh(new THREE.BoxGeometry(w - 2 * fw + 0.01, h - 2 * fw + 0.01, 0.02), backM); back.position.set(cx, 0, -th / 2 + 0.03); inner.add(back);
    const jb = new THREE.Mesh(rb(0.5, 0.36, 0.12, 0.03, 2), MAT.black); jb.position.set(cx - sign * 0.6, h / 2 - 0.45, -th / 2 - 0.02); inner.add(jb);
    const lbl = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.62), new THREE.MeshStandardMaterial({ map: T.specLabel(), roughness: 0.6 })); lbl.position.set(cx + sign * 0.35, -0.3, -th / 2 + 0.016); lbl.rotation.y = Math.PI; inner.add(lbl);
    // latch on outer edge
    const latch = new THREE.Mesh(rb(0.06, 0.24, 0.1, 0.015, 2), MAT.chrome); latch.position.set(cx + sign * (w / 2 + 0.03), 0, 0); inner.add(latch);
    // hinge knuckles on inner edge (front side)
    for (const yy of [-0.9, 0.9]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.4, 12), MAT.chrome); k.position.set(0, yy, th / 2); inner.add(k); }
    return g;
  };
  // pivot of right half: hinge axis along y through (x=0, z=+th/2)
  const L = half(-1); G.add(L);
  const Rp = new THREE.Group(); Rp.position.set(0, 0, th / 2); const Rh = half(1); Rh.position.z = -th / 2; Rp.add(Rh); G.add(Rp);
  G.userData = { right: Rp, w, h, th, cellTex };
  return shadowy(G);
}
// fold: 0 = open flat, 1 = folded (right half over left, face to face)
export function setFold(P, f) { P.userData.right.rotation.y = -Math.PI * f; }

// ======================= BAGS: woven canvas (برزنت) =======================
function softBox(w, h, d, r, bulge, seg = 5) {
  const g = rb(w, h, d, r, seg); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const fx = 1 - Math.pow(Math.abs(x) / (w / 2), 2), fy = 1 - Math.pow(Math.abs(y) / (h / 2), 2), fz = 1 - Math.pow(Math.abs(z) / (d / 2), 2);
    // faces puff outward a little like stuffed canvas
    p.setZ(i, z + Math.sign(z) * bulge * Math.max(0, fx * fy));
    p.setX(i, x + Math.sign(x) * bulge * 0.6 * Math.max(0, fy * fz));
  }
  g.computeVertexNormals(); return g;
}
const _canvasPhoto = {};
function canvasPhoto(kind) {
  if (!_canvasPhoto[kind]) { const t = new THREE.TextureLoader().load(`img/canvas_${kind}.jpg`); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; (window._waitTex = window._waitTex || []).push(t); _canvasPhoto[kind] = t; }
  return _canvasPhoto[kind];
}
function canvasMat(base, rep, opts = {}) {
  // colour = real woven canvas sampled from the product photos (tileable), relief = fine weave normal map
  const kind = base[2] > 120 ? 'blue' : 'black';
  const map = canvasPhoto(kind).clone(); map.needsUpdate = true; map.repeat.set(rep[0] / 2.2, rep[1] / 2.2);
  const cm = T.canvasMaps(base, 6); cm.normal.repeat.set(rep[0] * 1.3, rep[1] * 1.3);
  return new THREE.MeshPhysicalMaterial({ map, normalMap: cm.normal, normalScale: new THREE.Vector2(0.55, 0.55), roughness: 0.88, sheen: 0.45, sheenColor: new THREE.Color(opts.sheen || '#4a4f58'), sheenRoughness: 0.55, ...opts.extra });
}
function ribbon(curve, w, th) {
  const N = 80, pos = [], idx = [], uv = []; const n = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i <= N; i++) { const u = i / N, p = curve.getPointAt(u), tg = curve.getTangentAt(u); const side = new THREE.Vector3().crossVectors(tg, n).normalize();
    for (const [sw, sz] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { const q = p.clone().addScaledVector(side, sw * w / 2).addScaledVector(n, sz * th / 2); pos.push(q.x, q.y, q.z); uv.push(sw > 0 ? 1 : 0, u * 6); } }
  for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4, c2 = a + 4, d = b + 4; idx.push(a, c2, b, b, c2, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function piping(points, rad, mat, closed = true) { const c = new THREE.CatmullRomCurve3(points, closed, 'catmullrom', 0.05); return new THREE.Mesh(new THREE.TubeGeometry(c, 160, rad, 6, closed), mat); }
function rectLoop(w, h, z, r = 0.12, n = 6) { const pts = []; const cs = [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, Math.PI / 2], [-w / 2 + r, -h / 2 + r, Math.PI], [w / 2 - r, -h / 2 + r, 1.5 * Math.PI]]; for (const [cx, cy, a0] of cs) for (let k = 0; k <= n; k++) { const a = a0 + (k / n) * Math.PI / 2; pts.push(new THREE.Vector3(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z)); } return pts; }

export function buildBigBag() {
  const W = 3.9, H = 3.1, D = 0.72; const G = new THREE.Group(); G.name = 'bigbag';
  const loader = new THREE.TextureLoader();
  const bodyTex = loader.load('img/bb_body.jpg'); bodyTex.colorSpace = THREE.SRGBColorSpace; bodyTex.anisotropy = 8;
  const flapTex = loader.load('img/bb_flap.png'); flapTex.colorSpace = THREE.SRGBColorSpace; flapTex.anisotropy = 8;
  (window._waitTex = window._waitTex || []).push(bodyTex, flapTex);
  const blk = canvasMat([34, 34, 36], [16, 13], { sheen: '#3c4048' });
  const wr = T.wrinkleNormal();
  const body = new THREE.Mesh(softBox(W, H, D, 0.17, 0.05), blk); body.position.y = H / 2; G.add(body);
  // photo front (exact): slightly curved plane following the bulge
  const fg = new THREE.PlaneGeometry(W - 0.12, H - 0.1, 40, 30); const fp = fg.attributes.position;
  for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), y = fp.getY(i); fp.setZ(i, 0.05 * Math.max(0, (1 - (x / (W / 2)) ** 2) * (1 - (y / (H / 2)) ** 2))); } fg.computeVertexNormals();
  const frontM = new THREE.MeshPhysicalMaterial({ map: bodyTex, roughness: 0.82, normalMap: blk.normalMap, normalScale: new THREE.Vector2(0.5, 0.5), sheen: 0.5, sheenColor: new THREE.Color('#5a5f68'), sheenRoughness: 0.5 });
  const front = new THREE.Mesh(fg, frontM); front.position.set(0, H / 2, D / 2 + 0.004); G.add(front);
  // flap (photo, alpha cut along the real flap edge) hinged on the top-front edge
  const flapPivot = new THREE.Group(); flapPivot.position.set(0, H - 0.02, D / 2 + 0.02); G.add(flapPivot);
  const flg = fg.clone(); const flp = flg.attributes.position; for (let i = 0; i < flp.count; i++) flp.setZ(i, flp.getZ(i) + 0.02); flg.computeVertexNormals();
  const flapM = new THREE.MeshPhysicalMaterial({ map: flapTex, alphaTest: 0.5, transparent: false, roughness: 0.62, normalMap: blk.normalMap, normalScale: new THREE.Vector2(0.35, 0.35), sheen: 0.4, sheenColor: new THREE.Color('#7f9cff'), sheenRoughness: 0.5, side: THREE.DoubleSide });
  const flap = new THREE.Mesh(flg, flapM); flap.position.set(0, -(H / 2) + 0.02, 0.0); flapPivot.add(flap);
  // flap top (blue canvas) covering the top of the bag
  const blue = canvasMat([22, 60, 185], [16, 4], { sheen: '#6f8cff' });
  const top = new THREE.Mesh(softBox(W + 0.04, 0.06, D + 0.06, 0.03, 0.0, 2), blue); top.position.set(0, 0.03, -D / 2 + 0.0); flapPivot.add(top);
  const pipeM = new THREE.MeshStandardMaterial({ color: '#141518', roughness: 0.72 });
  const pt = piping([new THREE.Vector3(-W / 2 - 0.02, 0.06, 0.02), new THREE.Vector3(0, 0.07, 0.03), new THREE.Vector3(W / 2 + 0.02, 0.06, 0.02)], 0.025, pipeM, false); flapPivot.add(pt);
  // side/back edge piping
  for (const z of [D / 2 + 0.03, -D / 2 - 0.03]) { const pp = piping(rectLoop(W - 0.06, H - 0.06, z, 0.17), 0.034, pipeM); pp.position.y = H / 2; G.add(pp); }
  G.userData = { flap: flapPivot, W, H, D };
  return shadowy(G);
}

export function buildSmallBag() {
  const W = 3.5, H = 3.6, D = 1.9, LH = 0.2; const G = new THREE.Group(); G.name = 'smallbag';
  const blk = canvasMat([30, 30, 32], [15, 15], { sheen: '#3c4048' });
  const body = new THREE.Mesh(softBox(W, H - LH, D, 0.16, 0.06), blk); body.position.y = (H - LH) / 2; G.add(body);
  const blue = canvasMat([24, 58, 190], [15, 9], { sheen: '#6f8cff' });
  const lidPivot = new THREE.Group(); lidPivot.position.set(0, H - LH, -D / 2); G.add(lidPivot);
  const lid = new THREE.Mesh(softBox(W + 0.02, LH, D + 0.02, 0.09, 0.0, 4), blue); lid.position.set(0, LH / 2, D / 2); lidPivot.add(lid);
  // slight pillow on the lid top
  const pil = new THREE.Mesh(softBox(W - 0.1, 0.06, D - 0.1, 0.03, 0.0, 2), blue); pil.position.set(0, LH + 0.01, D / 2); lidPivot.add(pil);
  const pipeM = new THREE.MeshStandardMaterial({ color: '#141518', roughness: 0.72 });
  const lp = piping(rectLoop(W + 0.0, D + 0.0, 0, 0.1), 0.036, pipeM); lp.rotation.x = Math.PI / 2; lp.position.set(0, LH + 0.005, D / 2); lidPivot.add(lp);
  const zm = new THREE.MeshStandardMaterial({ map: T.zipperTex(), roughness: 0.45 });
  const zip = new THREE.Mesh(softBox(W + 0.05, 0.07, D + 0.05, 0.12, 0, 3), zm); zip.position.set(0, H - LH - 0.02, 0); G.add(zip);
  const pull = new THREE.Mesh(rb(0.07, 0.24, 0.03, 0.012, 1), MAT.black); pull.position.set(W / 2 - 0.25, H - LH - 0.16, D / 2 + 0.06); pull.rotation.z = 0.1; G.add(pull);
  // handles: webbing loops on both wide faces, sewn near the top and hanging down
  const web = T.webbing(); const webM = new THREE.MeshStandardMaterial({ map: web, roughness: 0.75 });
  for (const sgn of [1, -1]) {
    const z = sgn * (D / 2 + 0.07);
    const pts = [[-0.62, 0.93], [-0.55, 0.72], [-0.3, 0.5], [0, 0.44], [0.3, 0.5], [0.55, 0.72], [0.62, 0.93]].map(([x, y]) => new THREE.Vector3(x * W / 2 * 0.9, y * H, z + sgn * 0.04 * Math.sin((1 - y) * 3)));
    const c = new THREE.CatmullRomCurve3(pts); const strap = new THREE.Mesh(ribbon(c, 0.17, 0.025), webM); G.add(strap);
    for (const sx of [-1, 1]) { const tab = new THREE.Mesh(rb(0.3, 0.42, 0.04, 0.012, 1), webM); tab.position.set(sx * 0.62 * W / 2 * 0.9, H * 0.88, z - sgn * 0.035); G.add(tab); }
  }
  G.userData = { lid: lidPivot, W, H, D };
  return shadowy(G);
}

// ======================= CARTON (bubble wrapped, fragile tape) =======================
export function buildCarton() {
  const W = 5.4, H = 3.5, D = 3.7; const G = new THREE.Group(); G.name = 'carton';
  const kr = T.kraft(); kr.repeat.set(1.4, 1);
  const krM = new THREE.MeshStandardMaterial({ map: kr, color: '#bfb7ad', roughness: 0.9 });
  const box = new THREE.Mesh(rb(W, H, D, 0.05, 3), krM); box.position.y = H / 2; G.add(box);
  // flap seams on top
  const seamM = new THREE.MeshStandardMaterial({ color: '#7a5a38', roughness: 1 });
  const seam = new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, 0.006, 0.025), seamM); seam.position.set(0, H + 0.003, 0); G.add(seam);
  // bubble wrap shell
  const bub = T.bubbleMaps(); bub.normal.repeat.set(5.5, 3.6); bub.alpha.repeat.set(5.5, 3.6);
  const bubM = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.12, metalness: 0, transparent: true, opacity: 1.0, alphaMap: bub.alpha, normalMap: bub.normal, normalScale: new THREE.Vector2(1.6, 1.6), clearcoat: 1, clearcoatRoughness: 0.05, depthWrite: false, side: THREE.DoubleSide });
  const shell = new THREE.Mesh(rb(W + 0.1, H + 0.08, D + 0.1, 0.12, 4), bubM); shell.position.y = H / 2 + 0.02; shell.renderOrder = 3; G.add(shell);
  // loose pleated wrap ends on the -x face
  for (let i = 0; i < 4; i++) { const tri = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.2), bubM); tri.position.set(-W / 2 - 0.09 - i * 0.01, H * (0.25 + 0.17 * i), (i % 2 ? 1 : -1) * 0.6); tri.rotation.set(0.4 * (i % 2 ? 1 : -1), -Math.PI / 2 + 0.25 * (i % 2 ? 1 : -1), 0.6); tri.renderOrder = 3; G.add(tri); }
  // fragile tape band
  const tp = T.fragileTape(); tp.wrapS = THREE.RepeatWrapping;
  const tapeM = new THREE.MeshStandardMaterial({ map: tp, roughness: 0.35 });
  const th = 0.5, ty = H * 0.36;
  const mkT = (len, rotY, x, z) => { const t = tp.clone(); t.needsUpdate = true; t.wrapS = THREE.RepeatWrapping; t.repeat.set(len / 3.4, 1); const m = new THREE.Mesh(new THREE.PlaneGeometry(len, th), new THREE.MeshStandardMaterial({ map: t, roughness: 0.32 })); m.rotation.y = rotY; m.position.set(x, ty, z); G.add(m); };
  mkT(W + 0.16, 0, 0, D / 2 + 0.085); mkT(W + 0.16, Math.PI, 0, -D / 2 - 0.085); mkT(D + 0.16, Math.PI / 2, W / 2 + 0.085, 0); mkT(D + 0.16, -Math.PI / 2, -W / 2 - 0.085, 0);
  G.userData = { W, H, D };
  return shadowy(G);
}
