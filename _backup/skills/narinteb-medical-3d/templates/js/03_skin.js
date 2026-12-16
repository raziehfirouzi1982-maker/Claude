/* ==========================================================================
   Procedural skin: base textures + surfaces (foot sole, limb skin, layered cross-section)
   Canvas-space convention: texture row 0 is the TOP of the image, uv.y = 1 - vCanvas.
   Every builder returns:
     { root, P (Pathology), anchor (Vector3, world-space wound centre), normal, size:{w,h}, update(h) }
   ========================================================================== */
'use strict';

NT.SKIN_TONES = {
  light: [226, 176, 148], medium: [208, 152, 120], olive: [186, 134, 98], brown: [142, 94, 68], dark: [98, 64, 48],
};

const _sm2 = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** Procedural skin texture set. kind: 'plain' | 'sole' | 'palm' */
NT.SkinTex = {
  make(kind, Nx, Ny, uvSize, toneName = 'medium', seed = 3) {
    const tone = NT.SKIN_TONES[toneName] || NT.SKIN_TONES.medium;
    const n = Nx * Ny, albedo = new Uint8ClampedArray(n * 4), height = new Float32Array(n), rough = new Float32Array(n);
    const [Wu, Hv] = uvSize, sd = seed * 7.7;
    for (let y = 0; y < Ny; y++) {
      const vc = (y + 0.5) / Ny, wy = vc * Hv;
      for (let x = 0; x < Nx; x++) {
        const u = (x + 0.5) / Nx, wx = u * Wu, i = y * Nx + x, p = i * 4;
        const mott = NT.ffbm(wx * 1.4 + sd, wy * 1.4, 3);
        const blot = NT.ffbm(wx * 3.2 + 40, wy * 3.2 + sd, 3);
        let f = 0.9 + 0.2 * mott;
        let r = tone[0] * f, g = tone[1] * f, b = tone[2] * f;
        // subtle capillary blush + cooler veins under thin skin
        r += 10 * (blot - 0.5); g -= 6 * (blot - 0.5); b -= 4 * (blot - 0.5);
        let hgt = 0.5, rg = 0.58 + 0.12 * (1 - mott);
        // pores
        const pr = NT.fnoise(wx * 90 + 3, wy * 90 + 5);
        if (pr > 0.9) { const w = (pr - 0.9) * 10; r *= 1 - 0.14 * w; g *= 1 - 0.16 * w; b *= 1 - 0.14 * w; hgt -= 0.012 * w; rg += 0.1 * w; }
        // fine micro relief
        const mr = NT.fnoise(wx * 38, wy * 38) - 0.5; hgt += 0.006 * mr;
        if (kind === 'plain' || kind === 'palm') {
          // skin crease network (cross-hatched lines)
          const cr = NT.fridged(wx * 6.5 + 2, wy * 6.5 + 8, 3);
          const w = _sm2((cr - 0.78) / 0.14); r *= 1 - 0.11 * w; g *= 1 - 0.14 * w; b *= 1 - 0.12 * w; hgt -= 0.028 * w; rg += 0.05 * w;
          if (kind === 'palm') {
            const big = NT.fridged(wx * 1.6 + 9, wy * 1.1 + 4, 2); const w2 = _sm2((big - 0.84) / 0.08);
            r *= 1 - 0.18 * w2; g *= 1 - 0.22 * w2; b *= 1 - 0.2 * w2; hgt -= 0.05 * w2;
          }
        } else if (kind === 'sole') {
          // dermatoglyphs: flowing ridges following the long axis
          const warp = (NT.ffbm(wx * 2.2 + 5, wy * 1.1, 3) - 0.5) * 3.4;
          const rid = Math.sin((wx * 120 + warp * 40 + NT.fnoise(wx * 14, wy * 14) * 6));
          hgt += 0.0045 * rid; r *= 1 + 0.008 * rid; g *= 1 + 0.01 * rid; b *= 1 + 0.01 * rid;
          // callus pads: heel + ball + inner edge
          const dh = Math.hypot((wx - 0.5 * Wu) / 0.30, (wy - 0.86 * Hv) / 0.30);
          const db = Math.hypot((wx - 0.46 * Wu) / 0.36, (wy - 0.30 * Hv) / 0.24);
          let cm = Math.max(_sm2(1 - dh), _sm2(1 - db) * 0.75) * (0.55 + 0.45 * NT.ffbm(wx * 3 + 1, wy * 3 + 8, 3));
          if (cm > 0.01) {
            const cc = [216, 186, 128];
            r += (cc[0] - r) * cm * 0.6; g += (cc[1] - g) * cm * 0.6; b += (cc[2] - b) * cm * 0.6;
            hgt += 0.03 * cm; rg += 0.2 * cm;
            const fiss = _sm2((NT.fridged(wx * 4.2 + 3, wy * 4.2 + 7, 3) - 0.86) / 0.06) * cm;
            if (fiss > 0.02) { r *= 1 - 0.45 * fiss; g *= 1 - 0.5 * fiss; b *= 1 - 0.5 * fiss; hgt -= 0.06 * fiss; }
          }
        }
        albedo[p] = r; albedo[p + 1] = g; albedo[p + 2] = b; albedo[p + 3] = 255;
        height[i] = hgt; rough[i] = Math.min(0.95, rg);
      }
    }
    return { albedo, height, rough };
  },
};

/** shared physically based skin material driven by a Pathology field */
NT.skinMaterial = (P, opts = {}) => {
  const m = new T.MeshPhysicalMaterial({
    map: P.map, normalMap: P.normalMap, roughnessMap: P.packMap, roughness: 1.0, metalness: 0.0,
    displacementMap: P.packMap, displacementScale: P.dispScale, displacementBias: -0.5 * P.dispScale,
    sheen: 0.55, sheenRoughness: 0.55, sheenColor: new T.Color(1.0, 0.72, 0.62),
    clearcoat: 0.0, clearcoatRoughness: 0.35, envMapIntensity: 0.55, side: opts.side || T.FrontSide,
    specularIntensity: 0.6,
  });
  m.normalScale.set(1.0, 1.0);
  return m;
};

/* tiny helper: piecewise-smooth interpolation through key points */
NT.keyInterp = (keys, t) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t <= b[0]) { const u = (t - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * (u * u * (3 - 2 * u)); }
  }
  return keys[keys.length - 1][1];
};

NT._gridGeometry = (nu, nv, fn, flip = false) => {
  // fn(i/nu, j/nv) → {p:[x,y,z], uv:[u,v]}
  const pos = new Float32Array((nu + 1) * (nv + 1) * 3), uv = new Float32Array((nu + 1) * (nv + 1) * 2), idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const k = j * (nu + 1) + i, r = fn(i / nu, j / nv);
    pos[k * 3] = r.p[0]; pos[k * 3 + 1] = r.p[1]; pos[k * 3 + 2] = r.p[2]; uv[k * 2] = r.uv[0]; uv[k * 2 + 1] = r.uv[1];
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, c = a + (nu + 1), d = c + 1;
    if (flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals(); return g;
};

/* ==========================================================================
   1) Sole of the foot (close-up) — the classic diabetic-foot scene
   ========================================================================== */
NT.buildSole = (cfg) => {
  const Wu = 0.9, Hv = 2.1, L = 2.0;
  const res = cfg.lowRes ? [384, 896] : [576, 1350];
  const base = NT.SkinTex.make('sole', res[0], res[1], [Wu, Hv], cfg.skinTone, 5);
  const loc = cfg.center || [0.5, 0.80];                    // canvas coords (u, vCanvas): heel is at the bottom
  const P = new NT.Pathology({ type: cfg.pathType, mode: 'skin', res, uvSize: [Wu, Hv], center: loc, severity: cfg.severity, sizeScale: cfg.size, rotate: cfg.rotate, seed: 9, base, dispScale: 0.085 });
  P.setHealing(0, true);
  const keys = [[0, 0.0], [0.02, 0.15], [0.07, 0.235], [0.2, 0.262], [0.38, 0.238], [0.52, 0.3], [0.66, 0.385], [0.8, 0.4], [0.92, 0.385], [1, 0.34]];
  const hw0 = (t) => NT.keyInterp(keys, t);
  const hw = (t) => (t < 0.12 ? hw0(0.12) * Math.sqrt(Math.max(0, 1 - Math.pow((0.12 - t) / 0.12, 2))) * 1.0 : hw0(t));
  const cxf = (t) => 0.045 * Math.sin(Math.PI * Math.min(1, t * 1.1)) - 0.02;
  const prof = (t) => 0.55 + 0.45 * Math.exp(-Math.pow((t - 0.1) / 0.1, 2)) + 0.35 * Math.exp(-Math.pow((t - 0.68) / 0.12, 2)) - 0.42 * Math.exp(-Math.pow((t - 0.40) / 0.12, 2));
  const surf = (s, t) => {
    const w = hw(t), x = cxf(t) + s * w, y = (t - 0.5) * L;
    const e = 1 - Math.pow(Math.abs(s), 2.8);
    const z = 0.2 * Math.pow(Math.max(0, e), 0.55) * prof(t) * Math.min(1, 0.3 + t * 6);
    return [x, y, z];
  };
  const geo = NT._gridGeometry(220, 520, (a, b) => {
    const s = a * 2 - 1, t = b, p = surf(s, t);
    return { p, uv: [0.5 + p[0] / Wu, 0.5 + p[1] / Hv] };      // top-down planar projection (uv.y = 1 - vCanvas)
  });
  const mat = NT.skinMaterial(P);
  const sole = new T.Mesh(geo, mat); sole.castShadow = true; sole.receiveShadow = true; sole.frustumCulled = false;
  const root = new T.Group(); root.add(sole);

  // toes (plain skin, no wounds)
  const toeBase = NT.SkinTex.make('plain', 256, 256, [0.5, 0.5], cfg.skinTone, 8);
  const tc = NT.makeCanvas(256, 256); const id = tc.g.createImageData(256, 256); id.data.set(toeBase.albedo); tc.g.putImageData(id, 0, 0);
  const toeTex = NT.canvasTexture(tc.c, { srgb: true });
  const toeMat = new T.MeshPhysicalMaterial({ map: toeTex, roughness: 0.62, sheen: 0.5, sheenColor: new T.Color(1, 0.72, 0.62), envMapIntensity: 0.5, bumpMap: toeTex, bumpScale: 0.6 });
  const toes = [[-0.215, 0.118, 0.27], [-0.03, 0.074, 0.245], [0.1, 0.07, 0.22], [0.215, 0.06, 0.19], [0.31, 0.05, 0.15]];   // [x, radiusX, radiusY]
  toes.forEach(([x, rx, ry], k) => {
    const g = new T.SphereGeometry(1, 40, 28); const m = new T.Mesh(g, toeMat);
    m.scale.set(rx, ry, rx * 0.85); m.position.set(x, L / 2 + ry * 0.62 - 0.06 - k * 0.005, 0.07);
    m.rotation.z = -(x - 0.05) * 0.28; m.castShadow = true; m.receiveShadow = true; root.add(m);
  });
  // anchor
  const wu = loc[0], wvT = 1 - loc[1];                          // t along length (0 heel … 1 toes)
  const sS = (wu - 0.5) * Wu;                                   // world x of wound
  const t0 = wvT; const w0 = hw(t0);
  const sParam = NT.clamp((sS - cxf(t0)) / w0, -1, 1);
  const a0 = surf(sParam, t0), a1 = surf(sParam, t0 + 0.01), a2 = surf(sParam + 0.01, t0);
  const anchor = new T.Vector3(...a0);
  const nrm = new T.Vector3().crossVectors(new T.Vector3(a2[0] - a0[0], a2[1] - a0[1], a2[2] - a0[2]), new T.Vector3(a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2])).normalize();
  if (nrm.z < 0) nrm.negate();
  return { root, P, mesh: sole, anchor, normal: nrm, size: { w: Wu, h: L }, kind: 'sole', update: (h) => P.requestHealing(h), surf, mat };
};

/* ==========================================================================
   2) Limb skin patch (shin / forearm / back of hand) — curved cylinder section
   ========================================================================== */
NT.buildLimb = (cfg) => {
  const Wu = 2.2, Hv = 2.6, Rc = 0.78, arc = 2.8;
  const res = cfg.lowRes ? [512, 600] : [960, 1130];
  const palm = cfg.skinKind === 'palm';
  const base = NT.SkinTex.make(palm ? 'palm' : 'plain', res[0], res[1], [Wu, Hv], cfg.skinTone, 4);
  const loc = cfg.center || [0.5, 0.5];
  const P = new NT.Pathology({ type: cfg.pathType, mode: 'skin', res, uvSize: [Wu, Hv], center: loc, severity: cfg.severity, sizeScale: cfg.size, rotate: cfg.rotate == null ? 0.6 : cfg.rotate, seed: 6, base, dispScale: 0.085 });
  P.setHealing(0, true);
  const surf = (a, t) => {
    const th = (a - 0.5) * arc, rr = Rc * (1 + 0.08 * Math.sin(Math.PI * t) + 0.02 * Math.sin(t * 9));
    return [rr * Math.sin(th), (t - 0.5) * Hv, rr * Math.cos(th) - Rc];
  };
  const geo = NT._gridGeometry(300, 380, (a, b) => {
    const p = surf(a, b); const th = (a - 0.5) * arc;
    return { p, uv: [0.5 + (th * Rc) / Wu, b] };
  });
  { const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), uvA = geo.attributes.uv;     // soft fade to dark towards the open ends and the turning-away sides
    for (let i = 0; i < pos.count; i++) { const v = uvA.getY(i), a = (uvA.getX(i) - 0.5) * Wu / Rc / arc; const e = Math.max(Math.abs(v - 0.5) * 2, Math.abs(a) * 2); const f = 1 - 0.88 * _sm2((e - 0.62) / 0.38); col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = f; }
    geo.setAttribute('color', new T.BufferAttribute(col, 3)); }
  const mat = NT.skinMaterial(P); mat.vertexColors = true;
  const mesh = new T.Mesh(geo, mat); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  const root = new T.Group(); root.add(mesh);
  const t = 1 - loc[1], a = 0.5 + ((loc[0] - 0.5) * Wu) / Rc / arc;
  const a0 = surf(a, t), a1 = surf(a, t + 0.01), a2 = surf(a + 0.01, t);
  const anchor = new T.Vector3(...a0);
  const nrm = new T.Vector3().crossVectors(new T.Vector3(a2[0] - a0[0], a2[1] - a0[1], a2[2] - a0[2]), new T.Vector3(a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2])).normalize();
  if (nrm.z < 0) nrm.negate();
  return { root, P, mesh, anchor, normal: nrm, size: { w: Wu, h: Hv }, kind: 'limb', update: (h) => P.requestHealing(h), surf, mat };
};

/* ==========================================================================
   3) Layered skin block with cut-away cross-section through the wound
      epidermis / dermis / hypodermis(fat) / muscle — cross-section follows the real
      displaced surface, so depth is physically consistent with the wound.
   ========================================================================== */
NT.buildSkinLayers = (cfg) => {
  const Wu = 1.5, Hv = 1.5, D = 0.78;                      // block: width, depth(z), thickness(y)
  const res = cfg.lowRes ? [512, 512] : [1024, 1024];
  const base = NT.SkinTex.make('plain', res[0], res[1], [Wu, Hv], cfg.skinTone, 2);
  const loc = [0.5, 0.5];                                    // wound at the cut plane
  const P = new NT.Pathology({ type: cfg.pathType, mode: 'skin', res, uvSize: [Wu, Hv], center: loc, severity: cfg.severity, sizeScale: cfg.size * 0.9, rotate: 0.0, seed: 4, base, dispScale: 0.085, aspect: cfg.pathType === 'cut' ? 1 : undefined });
  P.setHealing(0, true);
  const root = new T.Group();
  // top surface = back half of the patch (vCanvas 0 … 0.5)
  const geo = NT._gridGeometry(260, 140, (a, b) => {
    const vc = b * 0.5, x = (a - 0.5) * Wu, z = (vc - 0.5) * Hv;           // z from -Hv/2 (back) to 0 (cut plane)
    return { p: [x, 0, z], uv: [a, 1 - vc] };
  }, true);
  const mat = NT.skinMaterial(P);
  const top = new T.Mesh(geo, mat); top.castShadow = true; top.receiveShadow = true; top.frustumCulled = false; root.add(top);

  // cross-section texture
  const CW = 1400, CH = Math.round(CW * (D + 0.08) / Wu);
  const sec = NT.makeCanvas(CW, CH), secBase = NT.makeCanvas(CW, CH);
  const pxPerU = CW / Wu;                                    // px per world unit
  const dispPx = P.dispScale * pxPerU;
  const layers = [                                           // [name, thickness, colour]
    ['epi', 0.045, [232, 178, 146]], ['dermis', 0.22, [222, 140, 126]], ['fat', 0.28, [244, 214, 120]], ['muscle', D - 0.545, [168, 52, 52]],
  ];
  (function paintBase() {
    const g = secBase.g, y0 = 0.04 * pxPerU;                 // nominal skin level
    g.fillStyle = '#1a2736'; g.fillRect(0, 0, CW, CH);
    let y = y0;
    layers.forEach(([nm, th, c]) => {
      const hpx = th * pxPerU; const gr = g.createLinearGradient(0, y, 0, y + hpx);
      gr.addColorStop(0, `rgb(${c[0]},${c[1]},${c[2]})`); gr.addColorStop(1, `rgb(${c[0] * 0.92},${c[1] * 0.9},${c[2] * 0.9})`);
      g.fillStyle = gr; g.fillRect(0, y, CW, hpx);
      if (nm === 'dermis') {                                  // collagen fibres, capillaries, follicles, sweat gland
        g.strokeStyle = 'rgba(255,230,215,0.35)'; g.lineWidth = 1.2;
        for (let k = 0; k < 520; k++) { const rx = Math.random() * CW, ry = y + Math.random() * hpx, ln = 18 + Math.random() * 34, an = (Math.random() - 0.5) * 0.9; g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx + Math.cos(an) * ln, ry + Math.sin(an) * ln * 0.4); g.stroke(); }
        g.strokeStyle = 'rgba(176,28,40,0.85)'; g.lineWidth = 4;
        for (let k = 0; k < 7; k++) { const sx = Math.random() * CW, sy = y + hpx * (0.25 + Math.random() * 0.6); g.beginPath(); g.moveTo(sx, sy); g.bezierCurveTo(sx + 40, sy - 12, sx + 80, sy + 14, sx + 130 + Math.random() * 60, sy); g.stroke(); }
        for (let k = 0; k < 6; k++) { const fx = (0.08 + 0.15 * k + Math.random() * 0.05) * CW; g.strokeStyle = 'rgba(70,40,30,0.8)'; g.lineWidth = 3; g.beginPath(); g.moveTo(fx, 0.04 * pxPerU - 6); g.lineTo(fx + 8, y + hpx * 0.75); g.stroke(); g.fillStyle = 'rgba(250,236,200,0.9)'; g.beginPath(); g.ellipse(fx + 8, y + hpx * 0.78, 9, 14, 0, 0, 7); g.fill(); }
        g.fillStyle = 'rgba(255,220,200,0.55)'; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc((0.2 + k * 0.3) * CW, y + hpx * 0.92, 15, 0, 7); g.fill(); }
      }
      if (nm === 'fat') {
        g.fillStyle = 'rgba(255,240,170,0.5)'; g.strokeStyle = 'rgba(220,170,60,0.55)'; g.lineWidth = 1.5;
        for (let k = 0; k < 340; k++) { const rx = Math.random() * CW, ry = y + Math.random() * hpx, rr = 12 + Math.random() * 20; g.beginPath(); g.arc(rx, ry, rr, 0, 7); g.fill(); g.stroke(); }
      }
      if (nm === 'muscle') {
        g.strokeStyle = 'rgba(110,20,28,0.55)'; g.lineWidth = 3;
        for (let k = 0; k < 60; k++) { const ry = y + Math.random() * hpx; g.beginPath(); g.moveTo(0, ry); g.bezierCurveTo(CW * 0.3, ry + 10, CW * 0.6, ry - 12, CW, ry + 6); g.stroke(); }
      }
      y += hpx;
    });
  })();
  const secTex = NT.canvasTexture(sec.c, { srgb: true, aniso: 8 });
  const secMat = new T.MeshStandardMaterial({ map: secTex, roughness: 0.55, metalness: 0, envMapIntensity: 0.5 });
  const front = new T.Mesh(new T.PlaneGeometry(Wu, D + 0.08), secMat);
  front.position.set(0, -(D + 0.08) / 2 + 0.04, 0); front.castShadow = true; front.receiveShadow = true; root.add(front);
  // side walls re-use the undisturbed section
  const sideTex = NT.canvasTexture(secBase.c, { srgb: true }); sideTex.wrapS = T.RepeatWrapping;
  const sideMat = new T.MeshStandardMaterial({ map: sideTex, roughness: 0.6, envMapIntensity: 0.4 });
  [-1, 1].forEach((sgn) => {
    const sg = new T.PlaneGeometry(Hv / 2, D + 0.08);
    const sm = new T.Mesh(sg, sideMat); sm.rotation.y = sgn * Math.PI / 2; sm.position.set(sgn * Wu / 2, -(D + 0.08) / 2 + 0.04, -Hv / 4); sm.receiveShadow = true; root.add(sm);
  });
  const back = new T.Mesh(new T.PlaneGeometry(Wu, D + 0.08), sideMat); back.rotation.y = Math.PI; back.position.set(0, -(D + 0.08) / 2 + 0.04, -Hv / 2); root.add(back);
  const bottom = new T.Mesh(new T.PlaneGeometry(Wu, Hv / 2), new T.MeshStandardMaterial({ color: 0x3a1a1c, roughness: 0.9 })); bottom.rotation.x = Math.PI / 2; bottom.position.set(0, -D + 0.04, -Hv / 4); root.add(bottom);

  const paintSection = () => {
    const g = sec.g, row = Math.round(P.Ny * 0.5), y0 = 0.04 * pxPerU;
    g.clearRect(0, 0, CW, CH);
    // profile of the displaced surface along the cut plane
    g.save(); g.beginPath(); g.moveTo(0, CH);
    const pts = [];
    for (let x = 0; x <= CW; x += 3) {
      const ux = NT.clamp(x / CW), ix = Math.min(P.Nx - 1, Math.round(ux * (P.Nx - 1)));
      const hgt = (P.H[row * P.Nx + ix] - 0.5) * dispPx;              // + up
      pts.push([x, y0 - hgt]); g.lineTo(x, y0 - hgt);
    }
    g.lineTo(CW, CH); g.closePath(); g.clip(); g.drawImage(secBase.c, 0, 0); g.restore();
    // wound surface edge highlight (bed colour)
    g.save(); g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath();
    pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
    const bed = P.type === 'dry_skin' || P.type === 'redness' || P.type === 'inflammation' ? 'rgba(236,150,130,0.9)' : 'rgba(150,18,30,0.92)';
    g.strokeStyle = bed; g.stroke(); g.restore();
    secTex.needsUpdate = true;
  };
  paintSection(); P.onUpdated = paintSection;
  const anchor = new T.Vector3(0, 0, 0);
  return {
    root, P, mesh: top, anchor, normal: new T.Vector3(0, 1, 0), size: { w: Wu, h: Hv }, kind: 'layers', mat,
    update: (h) => P.requestHealing(h),
  };
};
