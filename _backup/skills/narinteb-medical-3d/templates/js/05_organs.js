/* ==========================================================================
   Organs: embedded GLB loading, material upgrade, decal pathology, procedural organic fallback
   ========================================================================== */
'use strict';

NT.b64ToBuffer = (b64) => { const bin = atob(b64), n = bin.length, u = new Uint8Array(n); for (let i = 0; i < n; i++) u[i] = bin.charCodeAt(i); return u.buffer; };
NT.loadGLB = (b64) => new Promise((res, rej) => { new T.GLTFLoader().parse(NT.b64ToBuffer(b64), '', (g) => res(g), rej); });

NT.LAYER_STYLE = {
  bone:      { color: 0xe8dcc2, rough: 0.5, cc: 0.18, label: { fa: 'استخوان', en: 'Bone' } },
  muscle:    { color: 0xa1443b, rough: 0.42, cc: 0.55, label: { fa: 'عضله', en: 'Muscle' } },
  soft:      { color: 0xd9ccab, rough: 0.55, cc: 0.3, label: { fa: 'تاندون/بافت نرم', en: 'Soft tissue' } },
  cartilage: { color: 0xcfe2e8, rough: 0.4, cc: 0.4, label: { fa: 'غضروف', en: 'Cartilage' } },
};

/** replace GLB materials by MeshPhysicalMaterial (keeps textures) and tag layers */
NT.upgradeModel = (root, { organ = false } = {}) => {
  const layers = {};
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
    const L = o.userData.layer || (o.parent && o.parent.userData.layer);
    const old = o.material, p = new T.MeshPhysicalMaterial();
    p.name = old.name; if (old.color) p.color.copy(old.color); p.roughness = old.roughness == null ? 0.55 : old.roughness; p.metalness = 0;
    ['map', 'normalMap', 'roughnessMap', 'aoMap', 'emissiveMap', 'bumpMap'].forEach((k) => { if (old[k]) p[k] = old[k]; });
    if (old.normalScale) p.normalScale.copy(old.normalScale);
    if (old.opacity < 1) { p.transparent = true; p.opacity = old.opacity; }
    if (L && NT.LAYER_STYLE[L]) { const st = NT.LAYER_STYLE[L]; p.color.setHex(st.color); p.roughness = st.rough; p.clearcoat = st.cc; p.clearcoatRoughness = 0.28; p.sheen = L === 'muscle' ? 0.6 : 0.2; p.sheenColor = new T.Color(1, 0.7, 0.65); (layers[L] = layers[L] || []).push(o); }
    else if (organ) { p.clearcoat = 0.6; p.clearcoatRoughness = 0.26; p.sheen = 0.4; p.sheenColor = new T.Color(1, 0.6, 0.55); p.roughness = Math.min(p.roughness, 0.5); }
    p.envMapIntensity = 0.85;
    o.material = p;
  });
  return layers;
};

/** scale + centre a model so its largest side equals `size`; returns {group, box(in group space)} */
NT.fitModel = (obj, size = 2) => {
  const g = new T.Group(); g.add(obj);
  const box = new T.Box3().setFromObject(obj); const s = size / Math.max(...box.getSize(new T.Vector3()).toArray());
  obj.scale.multiplyScalar(s); obj.updateMatrixWorld(true);
  const b2 = new T.Box3().setFromObject(obj), c = b2.getCenter(new T.Vector3());
  obj.position.sub(c); g.updateMatrixWorld(true);
  const b3 = new T.Box3().setFromObject(g);
  return { group: g, box: b3, size: b3.getSize(new T.Vector3()), center: b3.getCenter(new T.Vector3()) };
};

/** first surface hit along a ray against all meshes of `root` */
NT.rayHit = (root, origin, dir) => {
  const rc = new T.Raycaster(origin.clone(), dir.clone().normalize(), 0, 1e4); const meshes = []; root.traverse((o) => { if (o.isMesh && o.visible) meshes.push(o); });
  const hits = rc.intersectObjects(meshes, false); if (!hits.length) return null;
  const h = hits[0]; const n = h.face.normal.clone().transformDirection(h.object.matrixWorld).normalize();
  if (n.dot(dir) > 0) n.negate();
  return { point: h.point.clone(), normal: n, mesh: h.object };
};

/** Pathology decal projected on a mesh surface (works for any GLB / procedural organ) */
NT.makeDecal = (root, hit, { pathType, severity = 0.7, size = 0.5, res = 768, sizeScale = 1, rotate = 0.3, space = null } = {}) => {
  const S = size, R = (S / 7.4);                                         // lesion radius → halo ≈ 3.3R fits inside the decal box
  const P = new NT.Pathology({ type: pathType, mode: 'decal', res, uvSize: [S, S], center: [0.5, 0.5], radius: R * sizeScale, severity, rotate, seed: 21, dispScale: R * 2.6 });
  P.setHealing(0, true);
  const mat = new T.MeshPhysicalMaterial({
    map: P.map, normalMap: P.normalMap, roughnessMap: P.packMap, roughness: 1, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6,
    clearcoat: 0.5, clearcoatRoughness: 0.2, sheen: 0.4, sheenColor: new T.Color(1, 0.6, 0.55), envMapIntensity: 0.8,
  });
  mat.normalScale.set(1.0, 1.0);
  const m = hit.mesh; m.updateWorldMatrix(true, false);
  const qd = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), hit.normal), orient = new T.Euler().setFromQuaternion(qd);
  const geo = new T.DecalGeometry(m, hit.point, orient, new T.Vector3(S, S, S * 1.1));
  const mesh = new T.Mesh(geo, mat); mesh.renderOrder = 4; mesh.frustumCulled = false;
  // DecalGeometry vertices are in WORLD space: convert them into the local space of `space` (the common parent), so the decal moves with the organ
  if (space) { space.updateWorldMatrix(true, false); geo.applyMatrix4(new T.Matrix4().copy(space.matrixWorld).invert()); }
  return { mesh, P, R: P.R, update: (h) => P.requestHealing(h), size: S, frameX: new T.Vector3(1, 0, 0).applyQuaternion(new T.Quaternion().setFromEuler(orient)) };
};

/* ==========================================================================
   Procedural organic organ (fallback when the organ is not in the archive)
   styles: smooth | brain | elongated | tube
   ========================================================================== */
NT.organTexture = (style, res = 1024) => {
  const { c, g } = NT.makeCanvas(res, res), img = g.createImageData(res, res), d = img.data;
  const pal = { brain: [[214, 170, 165], [190, 140, 140]], tube: [[222, 150, 140], [196, 110, 104]], elongated: [[226, 184, 150], [204, 150, 120]], smooth: [[170, 70, 78], [130, 40, 50]] }[style] || [[200, 120, 120], [160, 80, 80]];
  const sc = style === 'brain' ? 9 : 5;
  for (let y = 0; y < res; y++) for (let x = 0; x < res; x++) {
    const u = x / res * sc, v = y / res * sc, i = (y * res + x) * 4;
    const m = NT.ffbm(u, v, 4), vn = NT.fridged(u * 1.6 + 5, v * 1.6 + 2, 3), cap = Math.pow(Math.max(0, (vn - 0.72) / 0.28), 1.6);
    const t = m, r = pal[0][0] + (pal[1][0] - pal[0][0]) * t, gg = pal[0][1] + (pal[1][1] - pal[0][1]) * t, b = pal[0][2] + (pal[1][2] - pal[0][2]) * t;
    d[i] = r * (1 - cap * 0.55) + 150 * cap * 0.55; d[i + 1] = gg * (1 - cap * 0.7) + 24 * cap * 0.7; d[i + 2] = b * (1 - cap * 0.7) + 36 * cap * 0.7; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0); return NT.canvasTexture(c, { srgb: true, repeat: [1, 1] });
};
NT.buildBlob = (style = 'smooth') => {
  let geo;
  const tex = NT.organTexture(style, 768);
  if (style === 'tube') {
    const pts = []; for (let i = 0; i <= 180; i++) { const t = i / 180 * Math.PI * 2; pts.push(new T.Vector3(Math.sin(t * 2) * 0.8 + Math.sin(t * 5) * 0.12, Math.cos(t * 3) * 0.5 + Math.sin(t * 7) * 0.06, Math.sin(t * 3 + 1) * 0.25)); }
    const curve = new T.CatmullRomCurve3(pts, true); geo = new T.TubeGeometry(curve, 480, 0.16, 28, true);
    const p = geo.attributes.position, nrm = geo.attributes.normal;
    for (let i = 0; i < p.count; i++) { const k = (i / (28 + 1)) | 0; const bulge = 1 + 0.22 * Math.sin((k / 480) * Math.PI * 2 * 38); p.setXYZ(i, p.getX(i) + nrm.getX(i) * 0.03 * bulge, p.getY(i) + nrm.getY(i) * 0.03 * bulge, p.getZ(i) + nrm.getZ(i) * 0.03 * bulge); }
    geo.computeVertexNormals();
  } else {
    geo = new T.IcosahedronGeometry(1, style === 'brain' ? 7 : 5); geo.deleteAttribute('normal'); geo.deleteAttribute('uv'); geo = T.BufferGeometryUtils.mergeVertices(geo, 1e-4); const p = geo.attributes.position, v = new T.Vector3();
    const sx = style === 'elongated' ? 1.55 : 1.05, sy = style === 'elongated' ? 0.34 : style === 'brain' ? 0.82 : 0.72, sz = style === 'elongated' ? 0.5 : style === 'brain' ? 0.95 : 0.55;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize(); let r = 1;
      if (style === 'brain') { const w = NT.ffbm(v.x * 2 + 9, v.y * 2 + v.z * 2, 2), n = NT.fridged(v.x * 9 + 4 + w * 2.2, v.y * 9 + v.z * 9 + w * 2.2, 3); r = 0.93 + 0.085 * n - 0.16 * Math.exp(-Math.pow(v.x / 0.045, 2)) * Math.max(0, v.y + 0.35); }
      else if (style === 'elongated') { r = 1 + 0.1 * (NT.ffbm(v.x * 6 + 2, v.y * 6 + v.z * 6, 3) - 0.5) + 0.16 * Math.sin(v.x * 9) * 0.5; }
      else { r = 1 + 0.09 * (NT.ffbm(v.x * 2.6 + 3, v.y * 2.6 + v.z * 2.6, 3) - 0.5); }
      p.setXYZ(i, v.x * r * sx, v.y * r * sy, v.z * r * sz);
    }
    geo.computeVertexNormals();
    // spherical-ish UVs
    const uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); uv[i * 2] = 0.5 + Math.atan2(v.z, v.x) / (2 * Math.PI); uv[i * 2 + 1] = 0.5 + Math.asin(v.y) / Math.PI; }
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
  }
  const mat = new T.MeshPhysicalMaterial({ map: tex, bumpMap: tex, bumpScale: style === 'brain' ? 3 : 1.2, roughness: 0.42, clearcoat: 0.75, clearcoatRoughness: 0.22, sheen: 0.5, sheenColor: new T.Color(1, 0.6, 0.6), envMapIntensity: 0.9 });
  const mesh = new T.Mesh(geo, mat); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  const g = new T.Group(); g.add(mesh); return g;
};
