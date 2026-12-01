/* ==========================================================================
   Actors: medical tools + Narin Teb product models, all procedural.
   Conventions: every actor is a Group whose local +Y is "up from the wound surface".
   Dimensions assume a wound radius of ~0.17 (baseline); sequences scale actors to the lesion.
   ========================================================================== */
'use strict';

/* ---------- shared helpers ---------- */
NT.loadImage = (src) => new Promise((res) => { if (!src) return res(null); const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });

NT.roundedBoxGeo = (w, h, d, r, seg = 10) => {
  const g = new T.BoxGeometry(w, h, d, seg, seg, seg), p = g.attributes.position, v = new T.Vector3();
  const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const ix = NT.clamp(v.x, -hx, hx), iy = NT.clamp(v.y, -hy, hy), iz = NT.clamp(v.z, -hz, hz);
    const n = new T.Vector3(v.x - ix, v.y - iy, v.z - iz); if (n.lengthSq() > 1e-12) n.normalize().multiplyScalar(r);
    p.setXYZ(i, ix + n.x, iy + n.y, iz + n.z);
  }
  g.computeVertexNormals(); return g;
};
/** polar grid in XZ (normal +Y), unit radius; returns {geo, rings, segs} */
NT.polarGrid = (rings = 26, segs = 72, rIn = 0, rOut = 1) => {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= segs; j++) {
    const r = NT.lerp(rIn, rOut, i / rings), a = (j / segs) * Math.PI * 2;
    pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); uv.push(0.5 + Math.cos(a) * r * 0.5, 0.5 + Math.sin(a) * r * 0.5);
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) {
    const a = i * (segs + 1) + j, b = a + 1, c = a + segs + 1, d = c + 1; idx.push(a, b, c, b, d, c);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  geo.computeVertexNormals(); return { geo, rings, segs, base: Float32Array.from(pos) };
};

/* ---------- materials ---------- */
NT.Mat = {
  plastic: (color, rough = 0.32, cc = 0.5) => new T.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, clearcoat: cc, clearcoatRoughness: 0.18, envMapIntensity: 0.9 }),
  glass: (tint = 0xeaf6ff, thick = 0.02) => new T.MeshPhysicalMaterial({ color: tint, transmission: 1, thickness: thick, roughness: 0.04, ior: 1.48, metalness: 0, transparent: false, envMapIntensity: 1.1, attenuationColor: new T.Color(tint), attenuationDistance: 1.2, side: T.DoubleSide }),
  gel: (tint = 0xaef2ea) => new T.MeshPhysicalMaterial({ color: tint, transmission: 0.62, thickness: 0.12, roughness: 0.1, ior: 1.4, clearcoat: 1, clearcoatRoughness: 0.03, attenuationColor: new T.Color(0x66e0cf), attenuationDistance: 0.16, envMapIntensity: 1.6, specularIntensity: 1 }),
  cream: (color = 0xfff3dc) => new T.MeshPhysicalMaterial({ color, roughness: 0.34, clearcoat: 0.35, clearcoatRoughness: 0.4, sheen: 0.5, sheenColor: new T.Color(1, 0.96, 0.9), envMapIntensity: 0.7 }),
  nitrile: (color = 0x3b8de0) => new T.MeshPhysicalMaterial({ color, roughness: 0.38, clearcoat: 0.55, clearcoatRoughness: 0.28, sheen: 0.45, sheenColor: new T.Color(0.7, 0.85, 1), envMapIntensity: 0.85 }),
};
NT.cottonTexture = (() => {
  let t = null;
  return () => {
    if (t) return t; const { c, g } = NT.makeCanvas(256, 256);
    g.fillStyle = '#f6f3ec'; g.fillRect(0, 0, 256, 256);
    const r = NT.rng(5); g.lineWidth = 1;
    for (let i = 0; i < 1500; i++) { const x = r() * 256, y = r() * 256, a = r() * 6.28, l = 6 + r() * 16; g.strokeStyle = `rgba(${200 + r() * 55 | 0},${196 + r() * 55 | 0},${186 + r() * 60 | 0},${0.25 + r() * 0.45})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    t = NT.canvasTexture(c, { srgb: true, repeat: [2, 2] }); return t;
  };
})();
NT.gauzeTexture = (() => {
  let t = null;
  return () => {
    if (t) return t; const { c, g } = NT.makeCanvas(256, 256);
    g.fillStyle = '#efece4'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 32; i++) { g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(i * 8, 0, 3, 256); g.fillRect(0, i * 8, 256, 3); g.fillStyle = 'rgba(150,140,125,0.35)'; g.fillRect(i * 8 + 4, 0, 1.2, 256); g.fillRect(0, i * 8 + 4, 256, 1.2); }
    t = NT.canvasTexture(c, { srgb: true, repeat: [2, 2] }); return t;
  };
})();
NT.softSprite = (() => {
  let t = null;
  return () => { if (!t) t = NT.radialTexture('rgba(255,255,255,0.9)', 'rgba(255,255,255,0)', 64); return t; };
})();

/** Wrap-around label (brand name + logo) drawn on canvas */
NT.labelTexture = (opts) => {
  const { name = 'Narin Teb', sub = '', logo = null, bg = '#ffffff', fg = '#0a4a7c', accent = '#f2a94e', w = 1024, h = 512, badge = '' } = opts;
  const { c, g } = NT.makeCanvas(w, h);
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  if (logo) { const lh = h * 0.28, lw = lh * logo.width / logo.height; g.drawImage(logo, w / 2 - lw / 2, h * 0.07, lw, lh); }
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  const big = /[؀-ۿ]/.test(name) ? 'bold 120px Vazirmatn, sans-serif' : 'bold 132px Vazirmatn, Inter, Arial, sans-serif';
  g.font = big; g.fillText(name, w / 2, h * 0.56);
  if (sub) { g.font = '600 46px Vazirmatn, Arial, sans-serif'; g.fillStyle = fg; g.globalAlpha = 0.8; g.fillText(sub, w / 2, h * 0.76); g.globalAlpha = 1; }
  if (badge) { const bw = 460, bh = 74, bx = w / 2 - bw / 2, by = h * 0.84; g.fillStyle = fg; g.beginPath(); g.roundRect(bx, by, bw, bh, 18); g.fill(); g.fillStyle = '#fff'; g.font = '700 42px Vazirmatn, Arial, sans-serif'; g.fillText(badge, w / 2, by + bh / 2 + 2); }
  g.fillStyle = accent; g.fillRect(0, h - 14, w, 14);
  const t = NT.canvasTexture(c, { srgb: true }); return t;
};

/* ==========================================================================
   Gloved hand (medical nitrile glove) — posable fingers
   ========================================================================== */
NT.makeHand = (color = 0x3b8de0, skin = false) => {
  const root = new T.Group();
  const mat = skin ? new T.MeshPhysicalMaterial({ color: 0xd9a07c, roughness: 0.55, sheen: 0.6, sheenColor: new T.Color(1, 0.7, 0.6) }) : NT.Mat.nitrile(color);
  // subtle glove wrinkles via bump
  const bc = NT.makeCanvas(256, 256); bc.g.fillStyle = '#808080'; bc.g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) { const r = NT.rng(i + 3); bc.g.strokeStyle = `rgba(${r() > 0.5 ? 255 : 40},${r() > 0.5 ? 255 : 40},${r() > 0.5 ? 255 : 40},0.18)`; bc.g.lineWidth = 2 + r() * 3; bc.g.beginPath(); const x = r() * 256, y = r() * 256; bc.g.moveTo(x, y); bc.g.bezierCurveTo(x + 40, y + 20, x + 20, y + 60, x + 70 * (r() - 0.5), y + 90); bc.g.stroke(); }
  const bump = NT.canvasTexture(bc.c, { srgb: false, repeat: [1.5, 1.5] }); mat.bumpMap = bump; mat.bumpScale = skin ? 0.3 : 1.6;
  root.userData.mat = mat; root.userData.mats = [mat];
  const palm = new T.Mesh(NT.roundedBoxGeo(0.35, 0.38, 0.14, 0.06, 12), mat); palm.position.set(0, 0.0, 0); root.add(palm);
  const cmat = mat.clone(); cmat.side = T.DoubleSide; root.userData.mats.push(cmat);
  const cuff = new T.Mesh(new T.CylinderGeometry(0.112, 0.128, 0.26, 40, 1, true), cmat); cuff.position.set(0, -0.27, 0); cuff.scale.z = 0.66; root.add(cuff);
  const wrist = new T.Mesh(new T.CylinderGeometry(0.108, 0.118, 0.12, 32, 1, true), cmat); wrist.position.set(0, -0.17, 0); wrist.scale.z = 0.72; root.add(wrist);
  // fingers
  const fingers = {};
  const mk = (name, x, y, lens, rad, baseRotZ, z = 0) => {
    const j1 = new T.Group(); j1.position.set(x, y, z); j1.rotation.z = baseRotZ; root.add(j1);
    const segs = []; let parent = j1; const joints = [j1];
    lens.forEach((L, k) => {
      const r = rad * (1 - k * 0.1);
      const m = new T.Mesh(new T.CapsuleGeometry(r, L, 8, 16), mat); m.position.y = L / 2 + r * 0.2; m.scale.z = 0.92; parent.add(m); segs.push(m);
      if (k < lens.length - 1) { const j = new T.Group(); j.position.y = L + r * 0.5; parent.add(j); parent = j; joints.push(j); }
    });
    const tip = new T.Object3D(); tip.position.y = lens[lens.length - 1] + rad * 1.1; parent.add(tip);
    fingers[name] = { joints, tip, base: baseRotZ, lens };
  };
  mk('index', -0.112, 0.17, [0.15, 0.1, 0.085], 0.043, 0.02);
  mk('mid', -0.038, 0.19, [0.165, 0.11, 0.09], 0.045, 0.0);
  mk('ring', 0.038, 0.18, [0.15, 0.1, 0.082], 0.042, -0.02);
  mk('pinky', 0.108, 0.15, [0.12, 0.08, 0.07], 0.037, -0.05);
  // thumb: two segments, rooted on the lateral side of the palm
  const th = new T.Group(); th.position.set(-0.17, -0.07, 0.0); th.rotation.z = 0.75; root.add(th);
  const th1 = new T.Mesh(new T.CapsuleGeometry(0.054, 0.14, 8, 16), mat); th1.position.y = 0.09; th.add(th1);
  const thj = new T.Group(); thj.position.y = 0.19; th.add(thj);
  const th2 = new T.Mesh(new T.CapsuleGeometry(0.048, 0.1, 8, 16), mat); th2.position.y = 0.07; thj.add(th2);
  const thTip = new T.Object3D(); thTip.position.y = 0.15; thj.add(thTip);
  fingers.thumb = { joints: [th, thj], tip: thTip, base: 0.75 };
  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  // pose: curl 0 (extended) … 1 (fist)
  root.userData.fingers = fingers;
  root.userData.setPose = (p) => {
    for (const k of ['index', 'mid', 'ring', 'pinky']) {
      const c = p[k] == null ? 0.2 : p[k], f = fingers[k], s = p.spread || 0;
      f.joints[0].rotation.x = -c * 1.35; f.joints[1].rotation.x = -c * 1.7; f.joints[2].rotation.x = -c * 1.05;
      f.joints[0].rotation.z = f.base + s * (k === 'index' ? 0.12 : k === 'mid' ? 0.03 : k === 'ring' ? -0.07 : -0.16);
    }
    const t = p.thumb == null ? 0.2 : p.thumb;
    th.rotation.z = 0.75 - 0.35 * t; th.rotation.x = -0.55 * t; thj.rotation.x = -t * 0.85;
  };
  root.userData.setPose({ index: 0.15, mid: 0.2, ring: 0.2, pinky: 0.25, thumb: 0.2 });
  root.userData.POSES = {
    open: { index: 0.1, mid: 0.12, ring: 0.14, pinky: 0.18, thumb: 0.1, spread: 0.2 },
    point: { index: 0.08, mid: 0.95, ring: 1.0, pinky: 1.0, thumb: 0.75 },
    pinch: { index: 0.52, mid: 0.7, ring: 0.8, pinky: 0.9, thumb: 0.65 },
    flat: { index: 0.04, mid: 0.04, ring: 0.05, pinky: 0.07, thumb: 0.0, spread: 0.1 },
    fist: { index: 0.9, mid: 0.95, ring: 1.0, pinky: 1.0, thumb: 0.9 },
    relaxed: { index: 0.2, mid: 0.28, ring: 0.34, pinky: 0.42, thumb: 0.3, spread: 0.3 },
  };
  root.userData.lerpPose = (a, b, u) => { const A = root.userData.POSES[a], B = root.userData.POSES[b], o = {}; for (const k of ['index', 'mid', 'ring', 'pinky', 'thumb', 'spread']) o[k] = NT.lerp(A[k] || 0, B[k] || 0, u); root.userData.setPose(o); };
  return root;
};

/* ==========================================================================
   Transparent semi-clear patch with peelable liner
   ========================================================================== */
NT.makePatch = ({ a = 0.34, b = 0.34, logo = null, tint = 0xbfe9ff } = {}) => {
  const g = new T.Group();
  const pg = NT.polarGrid(24, 72);
  const mk = (rIn, rOut, rings, mat, ordr) => { const p = NT.polarGrid(rings, 72, rIn, rOut); const m = new T.Mesh(p.geo, mat); m.renderOrder = ordr; m.castShadow = false; m.receiveShadow = true; g.add(m); return Object.assign(m, { _p: p }); };
  // film (whole ellipse) — clear, slightly blue
  const filmMat = new T.MeshPhysicalMaterial({ color: 0xf2fbff, transmission: 1.0, thickness: 0.004, roughness: 0.02, ior: 1.3, clearcoat: 0.25, clearcoatRoughness: 0.04, envMapIntensity: 0.55, specularIntensity: 0.45, side: T.DoubleSide, attenuationColor: new T.Color(tint), attenuationDistance: 3.0 });
  const film = mk(0, 1, 24, filmMat, 2);
  // adhesive ring — frosted white border
  const ringMat = new T.MeshPhysicalMaterial({ color: 0xf7fcff, transmission: 0.72, thickness: 0.006, roughness: 0.3, ior: 1.3, clearcoat: 0.2, envMapIntensity: 0.55, specularIntensity: 0.5, side: T.DoubleSide });
  const ring = mk(0.8, 1.0, 6, ringMat, 3);
  // medicated gel pad
  const padC = NT.makeCanvas(256, 256); const gg = padC.g; gg.fillStyle = '#e6fbf6'; gg.fillRect(0, 0, 256, 256);
  const rr = NT.rng(9); for (let i = 0; i < 160; i++) { gg.fillStyle = `rgba(255,255,255,${0.2 + rr() * 0.5})`; gg.beginPath(); gg.arc(rr() * 256, rr() * 256, 1 + rr() * 5, 0, 7); gg.fill(); }
  const padMat = new T.MeshPhysicalMaterial({ map: NT.canvasTexture(padC.c, { srgb: true }), color: 0xffffff, transmission: 0.96, thickness: 0.01, roughness: 0.06, ior: 1.33, clearcoat: 0.2, attenuationColor: new T.Color(0x8fe9d9), attenuationDistance: 1.6, envMapIntensity: 0.5, specularIntensity: 0.5, side: T.DoubleSide });
  const pad = mk(0, 0.72, 16, padMat, 4);
  // logo print on the border
  let logoMesh = null;
  if (logo) {
    const lw = 0.5; const lm = new T.Mesh(new T.PlaneGeometry(lw, lw * logo.height / logo.width), new T.MeshBasicMaterial({ map: NT.canvasTexture((() => { const c = NT.makeCanvas(256, Math.round(256 * logo.height / logo.width)); c.g.drawImage(logo, 0, 0, c.c.width, c.c.height); return c.c; })(), { srgb: true }), transparent: true, opacity: 0.9, depthWrite: false }));
    lm.rotation.x = -Math.PI / 2; logoMesh = lm; g.add(lm);
  }
  // liner (paper with tab)
  const linerG = NT.polarGrid(32, 96, 0, 1);
  const linerMat = new T.MeshStandardMaterial({ color: 0xf8f6f0, roughness: 0.75, side: T.DoubleSide });
  const liner = new T.Mesh(linerG.geo, linerMat); liner.castShadow = true; liner.receiveShadow = true; g.add(liner);
  const tab = new T.Mesh(new T.BoxGeometry(0.34, 0.006, 0.4), linerMat); g.add(tab);
  g.userData = { a, b, film, ring, pad, linerG, liner, tab, logoMesh, curvX: 0, curvZ: 0, dome: 0.0, peel: 0, _lift: 0 };

  const warp = (x, z, y) => [x, y - 0.5 * g.userData.curvX * x * x - 0.5 * g.userData.curvZ * z * z + g.userData.dome * Math.max(0, 1 - (x * x + z * z) / (a * a)) * 0.5, z];
  const apply = (m, ofsY, scaleR = 1) => {
    const base = m._p.base, pos = m.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3] * a * scaleR, z = base[i * 3 + 2] * b * scaleR, w = warp(x, z, ofsY);
      pos.setXYZ(i, w[0], w[1], w[2]);
    }
    pos.needsUpdate = true; m.geometry.computeVertexNormals();
  };
  g.userData.rebuild = () => {
    apply(film, 0.0); apply(ring, 0.004); apply(pad, 0.0075);
    if (logoMesh) { const x = a * 0.0, z = b * 0.9; const w = warp(x, z, 0.0095); logoMesh.position.set(w[0], w[1], w[2]); logoMesh.scale.setScalar(Math.min(a, b) * 0.9); }
  };
  /** peel the liner: p 0 → 1 (fold sweeps from +x tab side to -x) */
  g.userData.tabPos = { x: 0, y: 0 };
  g.userData.setPeel = (p, away = 0) => {
    g.userData.peel = p;
    linerMat.transparent = away > 0.001; linerMat.opacity = 1 - away; tab.material = linerMat;
    const base = linerG.base, pos = liner.geometry.attributes.position, A = a * 1.12, B = b * 1.12;
    const fold = NT.lerp(A * 1.05, -A * 1.1, NT.smooth(p)), phi = 2.7 * Math.min(1, p * 4.0 + 0.0001), rc = 0.045;
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3] * A, z = base[i * 3 + 2] * B, y0 = -0.012;
      let X = x, Y = y0;
      if (x > fold) {
        const s = x - fold, arc = rc * phi;
        if (s <= arc) { const th = s / rc; X = fold + rc * Math.sin(th); Y = y0 + rc * (1 - Math.cos(th)); }
        else { const e = s - arc; X = fold + rc * Math.sin(phi) + e * Math.cos(phi); Y = y0 + rc * (1 - Math.cos(phi)) + e * Math.sin(phi); }
      }
      pos.setXYZ(i, X + away * 1.4 * A, Y + away * 0.9 * A, z);
    }
    pos.needsUpdate = true; liner.geometry.computeVertexNormals();
    // tab follows the flap
    const tx = A * 1.0 + 0.17; const s = Math.max(0, tx - fold);
    const arc = rc * phi; let TX = tx, TY = -0.012, rot = 0;
    if (tx > fold) { if (s <= arc) { const th = s / rc; TX = fold + rc * Math.sin(th); TY = -0.012 + rc * (1 - Math.cos(th)); rot = th; } else { const e = s - arc; TX = fold + rc * Math.sin(phi) + e * Math.cos(phi); TY = -0.012 + rc * (1 - Math.cos(phi)) + e * Math.sin(phi); rot = phi; } }
    tab.position.set(TX + away * 1.4 * A, TY + away * 0.9 * A, 0); tab.rotation.z = rot; g.userData.tabPos = { x: TX + away * 1.4 * A, y: TY + away * 0.9 * A };
  };
  g.userData.rebuild(); g.userData.setPeel(0);
  return g;
};

/* ==========================================================================
   Layer that "spreads": gel or cream film on the skin (grows from the centre)
   ========================================================================== */
NT.makeSpread = ({ rx = 0.3, rz = 0.3, kind = 'gel', thick = 0.02, seed = 3, domeLift = 0.03 } = {}) => {
  const p = NT.polarGrid(26, 80);
  const mat = kind === 'gel' ? NT.Mat.gel(0xb9f5ec) : NT.Mat.cream(0xfff1d6);
  mat.polygonOffset = true; mat.polygonOffsetFactor = -2;
  if (kind !== 'gel') { mat.transparent = true; mat.opacity = 0.9; }
  const m = new T.Mesh(p.geo, mat); m.castShadow = false; m.receiveShadow = true; m.renderOrder = 5;
  const ph = NT.rng(seed)() * 6.28;
  m.userData.set = (u, cx = 0, cz = 0) => {
    const pos = p.geo.attributes.position, base = p.base;
    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3], bz = base[i * 3 + 2], r = Math.hypot(bx, bz), ang = Math.atan2(bz, bx);
      const wob = 1 + 0.07 * Math.sin(ang * 3 + ph) + 0.04 * Math.sin(ang * 5 - ph * 1.7) + 0.02 * Math.sin(ang * 9 + ph * 2.3);
      const R = u * wob, rr = r * R;
      const prof = Math.pow(Math.max(0, 1 - r * r), 0.55);
      pos.setXYZ(i, cx + bx * rx * R, (thick + domeLift) * prof * Math.min(1, u * 3) + 0.001, cz + bz * rz * R);
    }
    pos.needsUpdate = true; p.geo.computeVertexNormals(); m.visible = u > 0.002;
  };
  m.userData.set(0);
  return m;
};

/* ==========================================================================
   Tube of gel / ointment tube
   ========================================================================== */
NT.makeTube = ({ logo, name = 'Narin Teb', sub = 'GEL', color = 0xffffff, accent = 0x0a4a7c, kind = 'gel' } = {}) => {
  const g = new T.Group();
  const tex = NT.labelTexture({ name, sub, logo, bg: '#ffffff', fg: '#0a4a7c', w: 1024, h: 512 });
  const bodyMat = new T.MeshPhysicalMaterial({ map: tex, color: 0xffffff, roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.15, envMapIntensity: 0.9 });
  const body = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, 0.62, 48, 1, true), bodyMat); body.rotation.y = Math.PI; g.add(body);
  const flat = new T.Mesh(new T.BoxGeometry(0.19, 0.06, 0.035), NT.Mat.plastic(0xf2f6fa, 0.4)); flat.position.y = -0.33; flat.scale.z = 1; g.add(flat);
  [-0.31, -0.345, -0.38].forEach((y) => { const r = new T.Mesh(new T.BoxGeometry(0.195, 0.006, 0.037), NT.Mat.plastic(0xdfe7ee, 0.5)); r.position.y = y + 0.01; g.add(r); });
  const shoulder = new T.Mesh(new T.CylinderGeometry(0.028, 0.075, 0.1, 40), NT.Mat.plastic(0xffffff, 0.3)); shoulder.position.y = 0.36; g.add(shoulder);
  const nozzle = new T.Mesh(new T.CylinderGeometry(0.02, 0.028, 0.06, 32), NT.Mat.plastic(0xffffff, 0.3)); nozzle.position.y = 0.44; g.add(nozzle);
  const cap = new T.Group(); cap.position.y = 0.455;
  const capM = new T.Mesh(new T.CylinderGeometry(0.036, 0.042, 0.13, 40), NT.Mat.plastic(accent, 0.25, 0.8)); capM.position.y = 0.06; cap.add(capM);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283; const rib = new T.Mesh(new T.BoxGeometry(0.004, 0.11, 0.004), NT.Mat.plastic(accent, 0.3)); rib.position.set(Math.cos(a) * 0.041, 0.06, Math.sin(a) * 0.041); cap.add(rib); }
  g.add(cap);
  // extruded strand + bead
  const gelMat = kind === 'gel' ? NT.Mat.gel(0xb9f5ec) : NT.Mat.cream(0xfff1d6);
  const strand = new T.Mesh(new T.CylinderGeometry(0.014, 0.017, 1, 20), gelMat); strand.geometry.translate(0, -0.5, 0); strand.position.y = 0.47; strand.scale.y = 0.0001; g.add(strand);
  const bead = new T.Mesh(new T.SphereGeometry(0.03, 24, 20), gelMat); bead.position.y = 0.47; bead.visible = false; g.add(bead);
  g.userData = { body, flat, cap, strand, bead, nozzleY: 0.47, squeeze: (u) => { body.scale.x = 1 - 0.18 * u; body.scale.z = 1 + 0.12 * u; } };
  NT.setShadow(g);
  return g;
};

/* ==========================================================================
   Spray bottle (Exidal-style white bottle, pump, clear hood) + mist particles
   ========================================================================== */
NT.makeSprayBottle = ({ logo, name = 'Narin Teb', sub = 'Wound antiseptic solution', badge = 'PHMB', accent = 0x0a4a7c } = {}) => {
  const g = new T.Group();
  const prof = [[0, -0.3], [0.092, -0.3], [0.1, -0.285], [0.105, -0.2], [0.105, 0.05], [0.099, 0.12], [0.075, 0.18], [0.05, 0.215], [0.044, 0.235], [0.044, 0.25]].map(([x, y]) => new T.Vector2(x, y));
  const body = new T.Mesh(new T.LatheGeometry(prof, 64), NT.Mat.plastic(0xffffff, 0.22, 0.8)); g.add(body);
  const labelMat = new T.MeshPhysicalMaterial({ map: NT.labelTexture({ name, sub, logo, badge, w: 1024, h: 640 }), roughness: 0.3, clearcoat: 0.6, transparent: false });
  const lab = new T.Mesh(new T.CylinderGeometry(0.1065, 0.1065, 0.24, 64, 1, true, -Math.PI * 0.62, Math.PI * 1.24), labelMat); lab.position.y = -0.095; g.add(lab);
  const collar = new T.Mesh(new T.CylinderGeometry(0.052, 0.052, 0.07, 48), NT.Mat.plastic(0xffffff, 0.35)); collar.position.y = 0.285; g.add(collar);
  for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.283; const rib = new T.Mesh(new T.BoxGeometry(0.004, 0.068, 0.005), NT.Mat.plastic(0xe9eef3, 0.4)); rib.position.set(Math.cos(a) * 0.0525, 0.285, Math.sin(a) * 0.0525); rib.rotation.y = -a; g.add(rib); }
  const pump = new T.Group(); pump.position.y = 0.32; g.add(pump);
  const stem = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 0.07, 24), NT.Mat.plastic(0xffffff, 0.3)); stem.position.y = 0.03; pump.add(stem);
  const head = new T.Mesh(NT.roundedBoxGeo(0.14, 0.05, 0.065, 0.02, 8), NT.Mat.plastic(0xffffff, 0.28)); head.position.set(-0.03, 0.085, 0); pump.add(head);
  const orifice = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.02, 16), NT.Mat.plastic(0x203040, 0.4)); orifice.rotation.z = Math.PI / 2; orifice.position.set(-0.105, 0.085, 0); pump.add(orifice);
  const hood = new T.Group(); hood.position.y = 0.3; g.add(hood);
  const hm = new T.Mesh(new T.CylinderGeometry(0.056, 0.058, 0.26, 48, 1, false), NT.Mat.glass(0xf0f8ff, 0.01)); hm.position.y = 0.13; hood.add(hm);
  const hcap = new T.Mesh(new T.SphereGeometry(0.056, 32, 16, 0, 6.283, 0, 1.57), NT.Mat.glass(0xf0f8ff, 0.01)); hcap.position.y = 0.26; hood.add(hcap);
  g.userData = { pump, hood, orifice, press: (u) => { pump.position.y = 0.32 - 0.035 * u; }, orificeLocal: new T.Vector3(-0.115, 0.405, 0) };
  NT.setShadow(g);
  return g;
};

/** mist cloud: deterministic particles in a cone, evaluated at burst time τ */
NT.makeMist = (n = 340, color = 0xdff3ff) => {
  const geo = new T.BufferGeometry(); const pos = new Float32Array(n * 3), alpha = new Float32Array(n); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  const r = NT.rng(77), seeds = Array.from({ length: n }, () => ({ b: r() * 0.55, sp: 0.8 + r() * 0.9, x: (r() - 0.5), y: (r() - 0.5), s: 0.5 + r(), k: r() }));
  const mat = new T.PointsMaterial({ map: NT.softSprite(), color, size: 0.05, sizeAttenuation: true, transparent: true, opacity: 0.55, depthWrite: false, blending: T.NormalBlending });
  const pts = new T.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 9;
  /** length: distance orifice→wound; τ: seconds into spray; strength 0..1 */
  pts.userData.set = (tau, length, spreadAngle = 0.2, on = 1) => {
    pts.visible = on > 0.001 && tau >= 0; if (!pts.visible) return;
    let vis = 0;
    for (let i = 0; i < n; i++) {
      const s = seeds[i], life = tau - s.b; let u = life / 0.55;
      if (u < 0 || u > 1) { pos[i * 3] = pos[i * 3 + 1] = pos[i * 3 + 2] = 1e5; continue; }
      const d = length * NT.ease.outCubic(u) * s.sp, sp = spreadAngle * u * d * 0.9;
      pos[i * 3] = s.x * sp * 2; pos[i * 3 + 1] = -d; pos[i * 3 + 2] = s.y * sp * 2; vis++;
    }
    geo.attributes.position.needsUpdate = true;
    mat.opacity = 0.5 * on; mat.size = 0.045 + 0.02 * Math.min(1, tau);
  };
  return pts;
};

/* ==========================================================================
   Ointment / cream jar with unscrewing lid
   ========================================================================== */
NT.makeJar = ({ logo, name = 'Narin Teb', sub = 'OINTMENT', accent = 0x0a4a7c } = {}) => {
  const g = new T.Group();
  const bodyMat = new T.MeshPhysicalMaterial({ map: NT.labelTexture({ name, sub, logo, w: 1024, h: 420 }), roughness: 0.3, clearcoat: 0.6 });
  const body = new T.Mesh(new T.CylinderGeometry(0.17, 0.17, 0.2, 64), NT.Mat.plastic(0xffffff, 0.28, 0.7)); g.add(body);
  const lab = new T.Mesh(new T.CylinderGeometry(0.1715, 0.1715, 0.15, 64, 1, true, -Math.PI * 0.5, Math.PI), bodyMat); lab.position.y = -0.005; g.add(lab);
  const creamTop = new T.Mesh(new T.CylinderGeometry(0.155, 0.155, 0.02, 48), NT.Mat.cream(0xfff1d6)); creamTop.position.y = 0.1; g.add(creamTop);
  const lid = new T.Group(); lid.position.y = 0.105; g.add(lid);
  const lm = new T.Mesh(new T.CylinderGeometry(0.178, 0.178, 0.06, 64), NT.Mat.plastic(accent, 0.3, 0.7)); lm.position.y = 0.03; lid.add(lm);
  for (let i = 0; i < 48; i++) { const a = (i / 48) * 6.283; const k = new T.Mesh(new T.BoxGeometry(0.006, 0.05, 0.008), NT.Mat.plastic(accent, 0.35)); k.position.set(Math.cos(a) * 0.1785, 0.03, Math.sin(a) * 0.1785); k.rotation.y = -a; lid.add(k); }
  const top = new T.Mesh(new T.CylinderGeometry(0.15, 0.15, 0.004, 48), NT.Mat.plastic(0xf2a94e, 0.3, 0.8)); top.position.y = 0.062; lid.add(top);
  g.userData = { lid, creamTop };
  NT.setShadow(g);
  return g;
};

/* ==========================================================================
   Cotton swab / applicator (گوش‌پاک‌کن) and gauze pad
   ========================================================================== */
NT.makeSwab = ({ wet = 0xffffff } = {}) => {
  const g = new T.Group();
  const stick = new T.Mesh(new T.CylinderGeometry(0.011, 0.011, 1.0, 20), NT.Mat.plastic(0xf2f7ff, 0.35, 0.4)); g.add(stick);
  const cot = new T.MeshStandardMaterial({ map: NT.cottonTexture(), color: 0xffffff, roughness: 0.95, bumpMap: NT.cottonTexture(), bumpScale: 1.5 });
  const mk = (y, sgn) => {
    const pr = [[0, 0], [0.014, 0.004], [0.026, 0.026], [0.031, 0.056], [0.027, 0.09], [0.015, 0.118], [0.0, 0.128]].map(([x, yy]) => new T.Vector2(x, yy));
    const m = new T.Mesh(new T.LatheGeometry(pr, 24), cot.clone()); m.position.y = y; if (sgn < 0) m.rotation.x = Math.PI; g.add(m); return m;
  };
  const tipA = mk(0.5, 1), tipB = mk(-0.5, -1);
  g.userData = { tipA, tipB, tipLen: 0.128, setWet: (c, amt) => { [tipA, tipB].forEach((m) => m.material.color.set(0xffffff).lerp(new T.Color(c), amt)); } };
  NT.setShadow(g);
  return g;
};
NT.makeGauze = () => {
  const g = new T.Group();
  const m = new T.Mesh(NT.roundedBoxGeo(0.5, 0.075, 0.5, 0.03, 8), new T.MeshStandardMaterial({ map: NT.gauzeTexture(), roughness: 0.95, bumpMap: NT.gauzeTexture(), bumpScale: 2 }));
  g.add(m); NT.setShadow(g); g.userData.mesh = m; return g;
};

/* ---------- small droplets / sparkle used for "treated" feedback ---------- */
NT.makeSparkles = (n = 40, color = 0xbff6ff) => {
  const geo = new T.BufferGeometry(), pos = new Float32Array(n * 3); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  const r = NT.rng(44), seeds = Array.from({ length: n }, () => ({ a: r() * 6.283, d: 0.15 + r() * 0.5, h: r(), b: r() }));
  const mat = new T.PointsMaterial({ map: NT.softSprite(), color, size: 0.06, transparent: true, opacity: 0.9, depthWrite: false, blending: T.AdditiveBlending });
  const p = new T.Points(geo, mat); p.frustumCulled = false; p.renderOrder = 10;
  p.userData.set = (u, R = 0.2) => {
    p.visible = u > 0 && u < 1; if (!p.visible) return;
    for (let i = 0; i < n; i++) { const s = seeds[i], k = NT.clamp(u * 1.3 - s.b * 0.3), e = NT.ease.outCubic(k); pos[i * 3] = Math.cos(s.a) * (R * 0.6 + s.d * R * 1.5 * e); pos[i * 3 + 1] = 0.02 + s.h * 0.18 * e; pos[i * 3 + 2] = Math.sin(s.a) * (R * 0.6 + s.d * R * 1.5 * e); }
    geo.attributes.position.needsUpdate = true; mat.opacity = 0.9 * Math.sin(Math.PI * u);
  };
  return p;
};
