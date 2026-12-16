/* ==========================================================================
   Procedural Wound / Pathology system
   Canvas textures (albedo, normal, packed height+roughness) for MeshPhysicalMaterial.
   One field object serves two back-ends:
     mode:'skin'  → composited on top of a procedural skin texture (displacement + normal)
     mode:'decal' → transparent overlay projected on any GLB organ (DecalGeometry)
   setHealing(h) re-shades only the active region (h: 0 = fresh lesion … 1 = healed).
   ========================================================================== */
'use strict';

/* ---------- fast tileable lattice noise (per-pixel loops need it cheap) ---------- */
NT._L = (() => { const r = NT.rng(1337), L = new Float32Array(65536); for (let i = 0; i < L.length; i++) L[i] = r(); return L; })();
NT.fnoise = (x, y) => {
  const L = NT._L, xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const x0 = xi & 255, x1 = (xi + 1) & 255, y0 = (yi & 255) << 8, y1 = ((yi + 1) & 255) << 8;
  const a = L[y0 + x0], b = L[y0 + x1], c = L[y1 + x0], d = L[y1 + x1];
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
NT.ffbm = (x, y, oct = 4, gain = 0.5) => {
  let s = 0, a = 0.5, f = 1, n = 0;
  for (let i = 0; i < oct; i++) { s += a * NT.fnoise(x * f + i * 19.7, y * f + i * 7.3); n += a; a *= gain; f *= 2.03; }
  return s / n;
};
NT.fridged = (x, y, oct = 3) => {
  let s = 0, a = 0.5, f = 1, n = 0;
  for (let i = 0; i < oct; i++) { s += a * (1 - Math.abs(NT.fnoise(x * f + i * 11.1, y * f + i * 5.9) * 2 - 1)); n += a; a *= 0.5; f *= 2.1; }
  return s / n;
};

/* ---------- metadata (labels, defaults) ---------- */
NT.PATH = {
  diabetic_ulcer: { fa: 'زخم دیابتی', en: 'Diabetic ulcer', radius: 0.17, aspect: 1, kind: 'wound' },
  cut:            { fa: 'بریدگی (زخم باز)', en: 'Open cut', radius: 0.30, aspect: 5.0, kind: 'wound' },
  burn:           { fa: 'سوختگی', en: 'Burn', radius: 0.26, aspect: 1, kind: 'wound' },
  inflammation:   { fa: 'التهاب', en: 'Inflammation', radius: 0.24, aspect: 1, kind: 'surface' },
  redness:        { fa: 'قرمزی پوست', en: 'Skin redness', radius: 0.26, aspect: 1, kind: 'surface' },
  dry_skin:       { fa: 'خشکی پوست', en: 'Dry skin', radius: 0.9, aspect: 1, kind: 'surface' },
};
NT.PATH_ALIAS = { ulcer: 'diabetic_ulcer', diabetic: 'diabetic_ulcer', diabetic_foot: 'diabetic_ulcer', wound: 'diabetic_ulcer', laceration: 'cut', incision: 'cut', scald: 'burn', erythema: 'redness', swelling: 'inflammation', dryness: 'dry_skin', xerosis: 'dry_skin', dry: 'dry_skin' };
NT.resolvePath = (t) => NT.PATH[t] ? t : (NT.PATH_ALIAS[t] || 'diabetic_ulcer');

/* ---------- colour helpers ---------- */
const _sm = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const _mix = (a, b, t) => a + (b - a) * t;

NT.Pathology = class {
  constructor(o) {
    this.type = NT.resolvePath(o.type);
    const meta = NT.PATH[this.type];
    this.mode = o.mode || 'skin';
    const rs = o.res || 1024; this.Nx = Array.isArray(rs) ? rs[0] : rs; this.Ny = Array.isArray(rs) ? rs[1] : rs;
    this.uvSize = o.uvSize || [1, 1];          // world size of the UV rectangle (u,v)
    this.center = o.center || [0.5, 0.5];
    this.R = (o.radius || meta.radius) * (o.sizeScale || 1);
    this.aspect = o.aspect || meta.aspect;
    this.sev = o.severity == null ? 0.7 : o.severity;
    this.rot = o.rotate == null ? 0.45 : o.rotate;
    this.seed = o.seed || 11;
    this.dispScale = o.dispScale || 0.085;       // world units for height range 0..1
    this.base = o.base || null;                  // {albedo:Uint8ClampedArray, height:Float32Array, rough:Float32Array}
    this.h = -1; this._pass = null; this._target = undefined;
    this._build(); (NT.pathologies = NT.pathologies || []).push(this);
  }

  /* ----- canvases / textures ----- */
  _build() {
    const Nx = this.Nx, Ny = this.Ny, n = Nx * Ny;
    const mk = () => { const c = NT.makeCanvas(Nx, Ny); c.img = c.g.createImageData(Nx, Ny); return c; };
    this.cMap = mk(); this.cNor = mk(); this.cPack = mk();
    this.H = new Float32Array(n);                 // combined height 0..1 (0.5 = flat)
    this.RG = new Float32Array(n);                // combined roughness
    const b = this.base;
    const A = this.cMap.img.data, P = this.cPack.img.data;
    if (b) {
      A.set(b.albedo); this.H.set(b.height); this.RG.set(b.rough);
    } else {
      this.H.fill(0.5); this.RG.fill(0.6);
    }
    this.baseA = b ? b.albedo : null;
    this.baseH = b ? b.height : null;
    this.baseR = b ? b.rough : null;
    for (let i = 0; i < n; i++) { const k = i * 4; P[k] = this.H[i] * 255; P[k + 1] = this.RG[i] * 255; P[k + 2] = 0; P[k + 3] = 255; }
    this.nSx = this.dispScale / (2 * (this.uvSize[0] / Nx)) * 0.55;
    this.nSy = this.dispScale / (2 * (this.uvSize[1] / Ny)) * 0.55;
    // initial normals (whole image)
    this._normals(0, 0, Nx - 1, Ny - 1);
    this.cMap.g.putImageData(this.cMap.img, 0, 0);
    this.cNor.g.putImageData(this.cNor.img, 0, 0);
    this.cPack.g.putImageData(this.cPack.img, 0, 0);
    this.map = NT.canvasTexture(this.cMap.c, { srgb: true, aniso: 16 });
    this.normalMap = NT.canvasTexture(this.cNor.c, { srgb: false, aniso: 16 });
    this.packMap = NT.canvasTexture(this.cPack.c, { srgb: false, aniso: 8 });
    this._precompute();
  }

  /* ----- static per-pixel fields inside the active region ----- */
  _precompute() {
    const Nx = this.Nx, Ny = this.Ny, [Wu, Hv] = this.uvSize, [cx, cy] = this.center;
    const cs = Math.cos(this.rot), sn = Math.sin(this.rot);
    const a = this.R, b = this.R / this.aspect;
    const global = this.type === 'dry_skin';
    const maxRho = global ? 1e9 : 2.9;
    const idx = [], RHO = [], NC = [], NE = [], ND = [], NB = [], PX = [], PY = [];
    let x0 = Nx, y0 = Ny, x1 = 0, y1 = 0;
    const sd = this.seed * 13.1;
    for (let y = 0; y < Ny; y++) {
      const v = (y + 0.5) / Ny, dyw = (v - cy) * Hv;
      for (let x = 0; x < Nx; x++) {
        const u = (x + 0.5) / Nx, dxw = (u - cx) * Wu;
        const X = (dxw * cs + dyw * sn) / a, Y = (-dxw * sn + dyw * cs) / b;
        let rho = Math.sqrt(X * X + Y * Y);
        const wx = dxw * 9 + sd, wy = dyw * 9 - sd;
        const nA = NT.ffbm(wx * 0.55, wy * 0.55, 3);
        rho *= 1 + 0.42 * (nA - 0.5);
        if (!global && rho > maxRho) continue;
        idx.push(y * Nx + x); PX.push(x); PY.push(y); RHO.push(rho);
        const wp = NT.ffbm(wx * 1.1 + 30, wy * 1.1 + 12, 2) * 4;
        NC.push(NT.ffbm(wx * 3.0 + wp + 4, wy * 3.0 + wp + 9, 4));
        NE.push(NT.ffbm(wx * 9.0 + 1, wy * 9.0 + 3, 3));
        ND.push(NT.fridged(wx * 2.4 + 7, wy * 2.4 + 2, 3));
        NB.push(NT.ffbm(wx * 0.35 + 21, wy * 0.35 + 5, 3));
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
    this.idx = Uint32Array.from(idx); this.RHO = Float32Array.from(RHO); this.NC = Float32Array.from(NC);
    this.NE = Float32Array.from(NE); this.ND = Float32Array.from(ND); this.NB = Float32Array.from(NB);
    this.PX = Uint16Array.from(PX); this.PY = Uint16Array.from(PY);
    this.box = [Math.max(0, x0 - 2), Math.max(0, y0 - 2), Math.min(Nx - 1, x1 + 2), Math.min(Ny - 1, y1 + 2)];
    this.o = { r: 0, g: 0, b: 0, a: 0, dh: 0, rg: 0, rw: 0 };
  }

  /* ----- normal map for a rectangle from the combined height field ----- */
  _normals(x0, y0, x1, y1) {
    const Nx = this.Nx, Ny = this.Ny, H = this.H, o = this.cNor.img.data, sx = this.nSx, sy = this.nSy;
    for (let y = y0; y <= y1; y++) {
      const ym = y > 0 ? y - 1 : 0, yp = y < Ny - 1 ? y + 1 : Ny - 1;
      for (let x = x0; x <= x1; x++) {
        const xm = x > 0 ? x - 1 : 0, xp = x < Nx - 1 ? x + 1 : Nx - 1;
        const dx = (H[y * Nx + xp] - H[y * Nx + xm]) * sx, dy = (H[yp * Nx + x] - H[ym * Nx + x]) * sy;
        const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1), k = (y * Nx + x) * 4;
        o[k] = (-dx * inv * 0.5 + 0.5) * 255; o[k + 1] = (dy * inv * 0.5 + 0.5) * 255; o[k + 2] = (inv * 0.5 + 0.5) * 255; o[k + 3] = 255;
      }
    }
  }

  /* ----- apply healing state -----
     setHealing(h)      synchronous, full (initial state, seeking while paused)
     requestHealing(h)  + pump(ms)  progressive, a few ms per frame during playback (no hitching) */
  setHealing(h, force = false) {
    h = NT.clamp(h);
    if (!force && !this._pass && Math.abs(h - this.h) < 0.008) return false;
    this._pass = { h, phase: 0, cur: 0 }; this._run(1e9); return true;
  }
  requestHealing(h) { this._target = NT.clamp(h); }
  pump(budgetMs) {
    if (!this._pass) {
      if (this._target === undefined || Math.abs(this._target - this.h) < (budgetMs > 1e6 ? 0.0005 : 0.012)) return false;
      this._pass = { h: this._target, phase: 0, cur: 0 };
    }
    return this._run(budgetMs);
  }
  _run(budget) {
    const t0 = performance.now(), ps = this._pass, n = this.idx.length, CH = 6000;
    if (ps.phase === 0) {
      while (ps.cur < n) { const e = Math.min(n, ps.cur + CH); this._shadeRange(ps.cur, e, ps.h); ps.cur = e; if (performance.now() - t0 > budget) return true; }
      ps.phase = 1; ps.cur = 0;
    }
    if (ps.phase === 1) {
      while (ps.cur < n) { const e = Math.min(n, ps.cur + CH * 2); this._normalsRange(ps.cur, e); ps.cur = e; if (performance.now() - t0 > budget) return true; }
    }
    const [x0, y0, x1, y1] = this.box, w = x1 - x0 + 1, hgt = y1 - y0 + 1;
    this.cMap.g.putImageData(this.cMap.img, 0, 0, x0, y0, w, hgt);
    this.cNor.g.putImageData(this.cNor.img, 0, 0, x0, y0, w, hgt);
    this.cPack.g.putImageData(this.cPack.img, 0, 0, x0, y0, w, hgt);
    this.map.needsUpdate = true; this.normalMap.needsUpdate = true; this.packMap.needsUpdate = true;
    this.h = ps.h; this._pass = null; if (this.onUpdated) this.onUpdated();
    return true;
  }
  _normalsRange(a, b) {
    const Nx = this.Nx, Ny = this.Ny, H = this.H, o = this.cNor.img.data, sx = this.nSx, sy = this.nSy;
    for (let k = a; k < b; k++) {
      const i = this.idx[k], x = this.PX[k], y = this.PY[k];
      const xm = x > 0 ? i - 1 : i, xp = x < Nx - 1 ? i + 1 : i, ym = y > 0 ? i - Nx : i, yp = y < Ny - 1 ? i + Nx : i;
      const dx = (H[xp] - H[xm]) * sx, dy = (H[yp] - H[ym]) * sy, inv = 1 / Math.sqrt(dx * dx + dy * dy + 1), p = i * 4;
      o[p] = (-dx * inv * 0.5 + 0.5) * 255; o[p + 1] = (dy * inv * 0.5 + 0.5) * 255; o[p + 2] = (inv * 0.5 + 0.5) * 255;
    }
  }
  _shadeRange(from, to, h) {
    const A = this.cMap.img.data, P = this.cPack.img.data, skin = !!this.baseA, o = this.o, sev = this.sev, type = this.type;
    const eh = h * h * (3 - 2 * h);
    for (let k = from; k < to; k++) {
      const i = this.idx[k], p = i * 4;
      let cr = 0, cg = 0, cb = 0, ca = 0, rg = 0.6;
      if (skin) { cr = this.baseA[p]; cg = this.baseA[p + 1]; cb = this.baseA[p + 2]; ca = 1; rg = this.baseR[i]; }
      o.r = 0; o.g = 0; o.b = 0; o.a = 0; o.dh = 0; o.rg = 0.6; o.rw = 0;
      this._shade(type, k, h, eh, sev, o);
      const ha = o.ha;
      if (ha > 0.003) {
        const na = ha + ca * (1 - ha), w1 = ha / na, w0 = ca * (1 - ha) / na;
        cr = o.hr * w1 + cr * w0; cg = o.hg * w1 + cg * w0; cb = o.hb * w1 + cb * w0; ca = na;
      }
      const la = o.a; let rgW = 0;
      if (la > 0.003) {
        const na = la + ca * (1 - la), w1 = la / na, w0 = ca * (1 - la) / na;
        cr = o.r * w1 + cr * w0; cg = o.g * w1 + cg * w0; cb = o.b * w1 + cb * w0; ca = na; rgW = o.rw;
      }
      A[p] = cr; A[p + 1] = cg; A[p + 2] = cb; A[p + 3] = skin ? 255 : ca * 255;
      const bh = skin ? this.baseH[i] : 0.5, hh = bh * (1 - la) + 0.5 * la + o.dh * 0.5;
      const hv = hh < 0 ? 0 : hh > 1 ? 1 : hh; this.H[i] = hv;
      const baseRg = skin ? this.baseR[i] : 0.6;
      P[p] = hv * 255; P[p + 1] = (baseRg + (o.rg - baseRg) * rgW) * 255;
    }
  }

  /* ----- per-type shading: writes lesion layer into o (r,g,b,a,dh,rg,rw) and halo layer (hr,hg,hb,ha) ----- */
  _shade(type, k, h, eh, sev, o) {
    const rho0 = this.RHO[k], nC = this.NC[k], nE = this.NE[k], nD = this.ND[k], nB = this.NB[k];
    o.ha = 0; o.hr = 220; o.hg = 72; o.hb = 74;
    const open = 1 - eh;
    switch (type) {
      case 'diabetic_ulcer': {
        const Rh = Math.max(0.035, 1 - 0.95 * eh), rho = rho0 / Rh;
        const depth = Math.pow(1 - h, 1.15);
        const sl = sev * 0.62 * (1 - _sm(h / 0.42)), nec = sev > 0.55 ? (sev - 0.55) * 1.1 * (1 - _sm(h / 0.3)) : 0;
        const epi = _sm((h - 0.42) / 0.5);
        const cn = _sm((nC - 0.36) / 0.3);                      // remapped medium noise 0..1
        // erythema halo
        o.ha = (0.5 + 0.35 * sev) * Math.pow(1 - h, 1.5) * (1 - _sm((rho0 - 0.9) / 1.95)) * (0.78 + 0.22 * nB);
        if (rho < 0.68) {
          const t = rho / 0.68;
          const gn = _sm((nE - 0.25) / 0.5);                    // granulation grain 0..1
          let r = _mix(150, 214, gn * gn), g = _mix(16, 62, gn), b = _mix(26, 70, gn);       // beefy red granulation, wet highlights
          const ms = _sm((cn - (1 - sl * 1.7)) / 0.26);          // fibrin slough (yellow-cream)
          if (ms > 0) { r = _mix(r, 232, ms * 0.9); g = _mix(g, 208, ms * 0.9); b = _mix(b, 138, ms * 0.9); }
          if (nec > 0 && t > 0.5) { const w = _sm((nD - (1 - nec * 1.4)) / 0.1) * _sm((t - 0.5) / 0.25); r = _mix(r, 78, w); g = _mix(g, 34, w); b = _mix(b, 28, w); }   // necrotic specks near the rim
          r = _mix(r, 224, epi * 0.8); g = _mix(g, 132, epi * 0.8); b = _mix(b, 126, epi * 0.8);
          // darker, deeper centre → reads as a crater
          const shade = 1 - 0.28 * (1 - t) * (1 - epi);
          o.r = r * shade; o.g = g * shade; o.b = b * shade; o.a = 1 - _sm((rho - 0.62) / 0.1);
          o.dh = -depth * 1.05 * Math.pow(Math.max(0, 1 - t * t), 0.7) + 0.1 * (gn - 0.5) * (1 - epi) - 0.12 * ms * depth;
          o.rg = 0.14 + 0.36 * epi + 0.14 * (1 - gn) + 0.25 * ms; o.rw = 1;
        } else if (rho < 1.22) {
          const u = (rho - 0.68) / 0.54, cal = 1 - _sm(h / 0.78);
          let r, g, b;
          if (u < 0.16) { r = 236; g = 196; b = 186; }                      // macerated white-pink edge
          else {
            r = 206; g = 172; b = 112;                                       // hyperkeratotic callus (yellow-tan)
            const cr = _sm((nD - 0.6) / 0.2); r = _mix(r, 138, cr * 0.5); g = _mix(g, 104, cr * 0.5); b = _mix(b, 72, cr * 0.5);
            const sh = 0.9 + 0.2 * nE; r *= sh; g *= sh; b *= sh;
          }
          o.r = r; o.g = g; o.b = b; o.a = (1 - _sm((u - 0.55) / 0.45)) * (0.1 + 0.9 * cal) * _sm(u * 10);
          o.dh = (0.62 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.1)), 1.05) * cal + 0.14 * (nE - 0.5) * cal) - 0.06 * (1 - u) * depth;
          o.rg = 0.66; o.rw = 1;
        } else {
          o.a = 0; o.dh = 0;
        }
        break;
      }
      case 'cut': {
        const Rh = Math.max(0.03, 1 - 0.96 * eh), rho = rho0 / Rh;
        const depth = Math.pow(1 - h, 1.2);
        const scab = _sm((h - 0.18) / 0.3) * (1 - _sm((h - 0.7) / 0.25));
        o.ha = (0.45 + 0.3 * sev) * Math.pow(1 - h, 1.4) * (1 - _sm((rho0 - 0.8) / 1.8)) * (0.8 + 0.2 * nB);
        if (rho < 0.62) {
          const t = rho / 0.62;
          let r = _mix(118, 176, nE), g = _mix(10, 24, nE), b = _mix(18, 30, nE);                       // fresh blood
          const cr = _sm((nC - (0.56 - 0.25 * scab)) / 0.1) * (0.55 + 0.45 * (1 - t));
          r = _mix(r, 84, cr * (0.4 + scab * 0.6)); g = _mix(g, 30, cr * (0.4 + scab * 0.6)); b = _mix(b, 24, cr * (0.4 + scab * 0.6)); // dried crust
          const epi = _sm((h - 0.55) / 0.4); r = _mix(r, 226, epi * 0.8); g = _mix(g, 136, epi * 0.8); b = _mix(b, 130, epi * 0.8);
          o.r = r; o.g = g; o.b = b; o.a = 1 - _sm((rho - 0.58) / 0.05);
          o.dh = -depth * 1.1 * Math.pow(Math.max(0, 1 - t * t), 0.9) + scab * 0.12;
          o.rg = _mix(0.12, 0.7, scab); o.rw = 1;
        } else if (rho < 1.15) {
          const u = (rho - 0.62) / 0.53;
          o.r = 232; o.g = 150; o.b = 146; o.a = (1 - _sm(u)) * 0.75 * Math.pow(1 - h, 0.7);
          o.dh = 0.35 * Math.sin(Math.PI * Math.min(1, u)) * (1 - h); o.rg = 0.5; o.rw = 1;
        } else { o.a = 0; o.dh = 0; }
        break;
      }
      case 'burn': {
        const rho = rho0 / Math.max(0.1, 1 - 0.7 * eh);
        const blis = Math.pow(_sm((nC - 0.42) / 0.3), 1.2) * (1 - eh), raw = _sm((nE - 0.62) / 0.14);
        o.ha = 0.78 * Math.pow(1 - h, 1.2) * (1 - _sm((rho0 - 1.15) / 1.6)) * (0.8 + 0.2 * nB);
        o.hr = 214; o.hg = 62; o.hb = 56;
        if (rho < 1.0) {
          const edge = 1 - _sm((rho - 0.9) / 0.1);
          let r = _mix(238, 214, nE), g = _mix(176, 136, nE), b = _mix(150, 112, nE);
          r = _mix(r, 246, blis * 0.8); g = _mix(g, 226, blis * 0.8); b = _mix(b, 198, blis * 0.8);
          const rr = raw * (1 - blis) * (1 - eh); r = _mix(r, 196, rr); g = _mix(g, 44, rr); b = _mix(b, 46, rr);
          if (sev > 0.75 && rho < 0.32) { const w = _sm((0.32 - rho) / 0.2) * (sev - 0.75) * 4 * (1 - eh); r = _mix(r, 58, w); g = _mix(g, 38, w); b = _mix(b, 32, w); }
          const newSkin = _sm((h - 0.35) / 0.55); r = _mix(r, 232, newSkin * 0.7); g = _mix(g, 160, newSkin * 0.7); b = _mix(b, 148, newSkin * 0.7);
          o.r = r; o.g = g; o.b = b; o.a = edge * (0.82 - 0.4 * newSkin);
          o.dh = 0.85 * blis + (-0.1) * rr; o.rg = _mix(0.06, 0.5, 1 - blis * (1 - eh)); o.rw = 1;
        } else { o.a = 0; o.dh = 0; }
        break;
      }
      case 'inflammation': {
        const f = Math.pow(1 - h, 1.3), rho = rho0;
        const cap = _sm((nD - 0.8) / 0.12);
        if (this.mode === 'decal') {                              // organs: pale-yellow oedema ring + dark congested core reads on red tissue
          o.hr = 240; o.hg = 214; o.hb = 150; o.ha = f * 0.92 * (1 - _sm(rho / 2.3)) * (0.75 + 0.25 * nB);
          const core = 1 - _sm((rho - 0.15) / 0.85);
          o.r = _mix(176, 122, core); o.g = _mix(34, 14, core); o.b = _mix(38, 24, core); o.a = f * (0.25 + 0.6 * core + 0.4 * cap) * (1 - _sm(rho / 1.5));
        } else {
          o.hr = 212; o.hg = 62; o.hb = 70;
          o.ha = f * (0.8 * (1 - _sm(rho / 2.1)) * (0.7 + 0.3 * nB) + 0.25 * cap * (1 - _sm(rho / 1.6)));
          o.r = 176; o.g = 22; o.b = 30; o.a = f * cap * 0.55 * (1 - _sm(rho / 1.5));
        }
        o.dh = 0.55 * f * (1 - _sm(rho / 1.7)); o.rg = 0.34; o.rw = f * (1 - _sm(rho / 1.8));
        break;
      }
      case 'redness': {
        const f = Math.pow(1 - h, 1.2), rho = rho0;
        o.hr = 222; o.hg = 80; o.hb = 76;
        o.ha = f * 0.78 * (1 - _sm(rho / 2.4)) * _sm((nB - 0.2) / 0.5 + 0.35);
        o.r = 205; o.g = 40; o.b = 52; o.a = f * _sm((nD - 0.78) / 0.14) * 0.35 * (1 - _sm(rho / 2.0));
        o.dh = 0.1 * f * (1 - _sm(rho / 2)); o.rg = 0.42; o.rw = f * 0.5;
        break;
      }
      case 'dry_skin': {
        const f = (1 - eh) * (0.6 + 0.4 * sev), fall = 1 - 0.35 * _sm(rho0 / 2.2);
        o.hr = 226; o.hg = 198; o.hb = 172; o.ha = f * 0.5 * fall;
        const crack = _sm((nD - (0.80 - 0.04 * sev)) / 0.07) * f * fall;
        const flake = _sm((nE - 0.7) / 0.08) * f * fall;
        // flakes first (white scales), cracks over them
        o.r = 244; o.g = 236; o.b = 224; o.a = flake * 0.9; o.dh = flake * 0.34; o.rg = 0.92; o.rw = Math.max(flake, 0.4 * f);
        if (crack > 0.02) { o.r = _mix(o.r, 118, crack); o.g = _mix(o.g, 82, crack); o.b = _mix(o.b, 66, crack); o.a = Math.max(o.a, crack * 0.85); o.dh = _mix(o.dh, -0.75, crack); o.rw = Math.max(o.rw, crack); }
        break;
      }
    }
  }
};

/** advance progressive pathology updates (called once per rendered frame) */
NT.pumpPathology = (playing) => { let any = false; for (const P of NT.pathologies || []) if (P.pump(playing ? 7 : 1e9)) any = true; return any; };
