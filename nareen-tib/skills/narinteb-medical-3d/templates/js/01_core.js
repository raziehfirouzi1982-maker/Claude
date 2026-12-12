/* ==========================================================================
   NarinTeb Medical 3D — core: math, noise, easing, timeline, stage, camera
   Everything is deterministic in time: render(t) always produces the same frame
   (so Play / Pause / Seek / Reset and headless frame capture all agree).
   ========================================================================== */
'use strict';
const NT = (window.NT = window.NT || {});
const T = window.THREE;

/* ---------- math ---------- */
NT.clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
NT.lerp = (a, b, t) => a + (b - a) * t;
NT.invLerp = (a, b, v) => (v - a) / (b - a);
NT.remap = (v, a, b, c, d) => c + (d - c) * NT.clamp((v - a) / (b - a));
NT.smooth = (t) => t * t * (3 - 2 * t);
NT.smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10);

/* ---------- easing: nothing in this project is linear ---------- */
NT.ease = {
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  inOutQuart: (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2),
  inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  outQuart: (t) => 1 - Math.pow(1 - t, 4),
  inCubic: (t) => t * t * t,
  inQuad: (t) => t * t,
  outQuad: (t) => 1 - (1 - t) * (1 - t),
  outExpo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  inExpo: (t) => (t <= 0 ? 0 : Math.pow(2, 10 * t - 10)),
  inOutExpo: (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2),
  outBack: (t, s = 1.70158) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2),
  inBack: (t, s = 1.70158) => (s + 1) * t * t * t - s * t * t,
  inOutBack: (t, s = 1.70158 * 1.525) => (t < 0.5 ? (Math.pow(2 * t, 2) * ((s + 1) * 2 * t - s)) / 2 : (Math.pow(2 * t - 2, 2) * ((s + 1) * (t * 2 - 2) + s) + 2) / 2),
  outElastic: (t) => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
  // overshoot then settle (follow-through)
  settle: (t) => 1 - Math.pow(1 - t, 3) * Math.cos(t * Math.PI * 2.2),
  // 0 → 1 → 0 bell, used for anticipation / pulses
  bell: (t) => Math.sin(Math.PI * NT.clamp(t)) ** 2,
};

/* ---------- seeded random + value noise ---------- */
NT.rng = (seed) => {
  let s = seed >>> 0 || 1;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
};
NT.hash2 = (x, y, seed = 0) => {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
NT.noise2 = (x, y, seed = 0) => {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = NT.hash2(xi, yi, seed), b = NT.hash2(xi + 1, yi, seed);
  const c = NT.hash2(xi, yi + 1, seed), d = NT.hash2(xi + 1, yi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
NT.fbm2 = (x, y, oct = 4, seed = 0, lac = 2.0, gain = 0.5) => {
  let s = 0, a = 0.5, f = 1, n = 0;
  for (let i = 0; i < oct; i++) { s += a * NT.noise2(x * f, y * f, seed + i * 17); n += a; a *= gain; f *= lac; }
  return s / n;
};
NT.ridged2 = (x, y, oct = 4, seed = 0) => {
  let s = 0, a = 0.5, f = 1, n = 0;
  for (let i = 0; i < oct; i++) { s += a * (1 - Math.abs(NT.noise2(x * f, y * f, seed + i * 31) * 2 - 1)); n += a; a *= 0.5; f *= 2.1; }
  return s / n;
};
NT.mixColor = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
NT.hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
NT.hexStr = (s) => { const n = parseInt(String(s).replace('#', ''), 16); return NT.hex(n); };

/* ---------- Persian digits ---------- */
NT.faDigits = (s) => String(s).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);

/* ---------- Timeline: deterministic, order-safe ---------- */
NT.Timeline = class {
  constructor() { this.tracks = []; this.duration = 0; this._sorted = false; this._n = 0; this.pre = []; this.post = []; }
  /** add(start, duration, fn(p, t), ease) — fn is idempotent; p is eased 0..1 */
  add(start, dur, fn, ease = NT.ease.inOutCubic) {
    this.tracks.push({ s: start, d: Math.max(0, dur), fn, ease, i: this._n++ });
    this.duration = Math.max(this.duration, start + dur);
    this._sorted = false;
    return this;
  }
  /** visible window helper */
  window(obj, t0, t1) {
    obj.visible = false;
    return this.add(t0, t1 - t0, (p, t) => { obj.visible = t >= t0 && t < t1; }, (x) => x);
  }
  eval(t) {
    if (!this._sorted) { this.tracks.sort((a, b) => a.s - b.s || a.i - b.i); this._sorted = true; }
    for (const f of this.pre) f(t);
    const tr = this.tracks;
    // futures first (descending) so the earliest future ends up on top of the other futures …
    for (let i = tr.length - 1; i >= 0; i--) if (tr[i].s > t) tr[i].fn(0, t);
    // … then every started track in ascending order, latest start wins
    for (let i = 0; i < tr.length; i++) {
      const k = tr[i]; if (k.s > t) break;
      const p = k.d <= 0 ? 1 : NT.clamp((t - k.s) / k.d);
      k.fn(k.ease(p), t);
    }
    for (const f of this.post) f(t);
  }
};

/* ---------- Canvas helper ---------- */
NT.makeCanvas = (w, h) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return { c, g: c.getContext('2d', { willReadFrequently: true }) };
};
NT.canvasTexture = (canvas, { srgb = true, repeat = null, aniso = 8 } = {}) => {
  const t = new T.CanvasTexture(canvas);
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = aniso;
  if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
};
/** height canvas (r channel) → tangent-space normal canvas */
NT.heightToNormal = (hData, w, h, strength, out) => {
  const o = out || new Uint8ClampedArray(w * h * 4);
  const H = (x, y) => hData[((y < 0 ? 0 : y >= h ? h - 1 : y) * w + (x < 0 ? 0 : x >= w ? w - 1 : x))];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength;
    const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1);
    const i = (y * w + x) * 4;
    o[i] = (-dx * inv * 0.5 + 0.5) * 255; o[i + 1] = (dy * inv * 0.5 + 0.5) * 255; o[i + 2] = (inv * 0.5 + 0.5) * 255; o[i + 3] = 255;
  }
  return o;
};

/* ==========================================================================
   Stage: renderer, studio lights, environment, floor
   ========================================================================== */
NT.Stage = class {
  constructor(container, cfg) {
    this.container = container;
    this.theme = cfg.theme || 'dark';
    const r = (this.renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }));
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, cfg.maxPixelRatio || 2));
    r.outputColorSpace = T.SRGBColorSpace;
    r.toneMapping = T.ACESFilmicToneMapping;
    r.toneMappingExposure = 0.92;
    r.shadowMap.enabled = true;
    r.shadowMap.type = T.PCFSoftShadowMap;
    r.setClearColor(0x000000, 0);
    container.appendChild(r.domElement);

    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(32, 16 / 9, 0.01, 200);
    this.camera.position.set(0, 0.6, 4);

    // --- image based lighting (soft studio reflections on wet tissue / glass / gel) ---
    const pm = new T.PMREMGenerator(r);
    this.envTex = pm.fromScene(new T.RoomEnvironment(), 0.035).texture;
    this.scene.environment = this.envTex;
    pm.dispose();

    // --- three-point studio lighting ---
    this.rig = new T.Group(); this.scene.add(this.rig);
    const key = (this.key = new T.SpotLight(0xfff1e2, 62, 0, 0.55, 0.65, 1.6));
    key.position.set(2.6, 3.4, 3.2);
    key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.00025; key.shadow.normalBias = 0.02; key.shadow.radius = 5;
    key.shadow.camera.near = 0.5; key.shadow.camera.far = 14;
    this.rig.add(key); this.rig.add(key.target);
    const fill = (this.fill = new T.DirectionalLight(0xbfd8ff, 0.6));
    fill.position.set(-3.2, 1.4, 2.2); this.rig.add(fill);
    const rim = (this.rim = new T.DirectionalLight(0x6fc6ff, 2.4));
    rim.position.set(-1.2, 2.6, -3.4); this.rig.add(rim);
    const rim2 = (this.rim2 = new T.DirectionalLight(0xffb066, 1.3));
    rim2.position.set(3.4, 1.0, -2.6); this.rig.add(rim2);
    this.hemi = new T.HemisphereLight(0xdfeaff, 0x0b1c2c, 0.35); this.scene.add(this.hemi);

    // --- floor: soft contact shadow + glossy reflection-ish disc ---
    const fg = new T.CircleGeometry(14, 64);
    this.floorShadow = new T.Mesh(fg, new T.ShadowMaterial({ opacity: 0.42, color: 0x02101c }));
    this.floorShadow.rotation.x = -Math.PI / 2; this.floorShadow.receiveShadow = true; this.floorShadow.position.y = -1.0;
    this.scene.add(this.floorShadow);
    this.floorGlow = new T.Mesh(new T.CircleGeometry(5.2, 64), new T.MeshBasicMaterial({ map: NT.radialTexture('rgba(90,170,230,0.22)', 'rgba(90,170,230,0)'), transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    this.floorGlow.rotation.x = -Math.PI / 2; this.floorGlow.position.y = -0.995; this.scene.add(this.floorGlow);

    this.world = new T.Group(); this.scene.add(this.world); // everything animated lives here
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }
  setFloor(y) { this.floorShadow.position.y = y; this.floorGlow.position.y = y + 0.005; }
  aimKey(x, y, z) { this.key.target.position.set(x, y, z); }
  resize() {
    const el = this.container, w = el.clientWidth || 1280, h = el.clientHeight || 720;
    this.renderer.setSize(w, h, false);
    this.renderer.domElement.style.width = w + 'px'; this.renderer.domElement.style.height = h + 'px';
    this.camera.aspect = w / h; this.baseFov = this.camera.aspect < 1 ? 46 : 32;
    this.camera.updateProjectionMatrix();
  }
};
NT.radialTexture = (inner, outer, size = 256) => {
  const { c, g } = NT.makeCanvas(size, size);
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, inner); gr.addColorStop(1, outer); g.fillStyle = gr; g.fillRect(0, 0, size, size);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
};

/* ==========================================================================
   Cinematic camera rig: keyframed position / look-at / fov with per-segment easing,
   handheld micro-motion and drag-to-orbit offset.
   ========================================================================== */
NT.CameraRig = class {
  constructor(camera) {
    this.camera = camera; this.keys = []; this.sway = 1; this.offYaw = 0; this.offPitch = 0; this.offDist = 1;
    this._p = new T.Vector3(); this._l = new T.Vector3(); this._tmp = new T.Vector3();
  }
  /** key(t, [px,py,pz], [lx,ly,lz], fov, easeFn) */
  key(t, p, l, fov = 32, ease = NT.ease.inOutQuart) { this.keys.push({ t, p: new T.Vector3(...p), l: new T.Vector3(...l), fov, ease }); this.keys.sort((a, b) => a.t - b.t); return this; }
  update(t, aspect, baseFov) {
    const K = this.keys; if (!K.length) return;
    let i = 0; while (i < K.length - 1 && t >= K[i + 1].t) i++;
    const a = K[i], b = K[Math.min(i + 1, K.length - 1)];
    const u = a === b ? 0 : NT.clamp((t - a.t) / (b.t - a.t));
    const e = a === b ? 0 : b.ease(u);
    this._p.lerpVectors(a.p, b.p, e); this._l.lerpVectors(a.l, b.l, e);
    let fov = NT.lerp(a.fov, b.fov, e);
    // handheld / breathing: slow, tiny, never linear
    const s = this.sway;
    this._p.x += Math.sin(t * 0.61) * 0.012 * s + Math.sin(t * 1.7 + 1.3) * 0.004 * s;
    this._p.y += Math.sin(t * 0.47 + 0.6) * 0.010 * s + Math.sin(t * 1.3) * 0.003 * s;
    this._l.x += Math.sin(t * 0.33 + 2.0) * 0.006 * s;
    // user orbit offset around look target
    if (this.offYaw || this.offPitch || this.offDist !== 1) {
      this._tmp.copy(this._p).sub(this._l);
      const sph = new T.Spherical().setFromVector3(this._tmp);
      sph.theta += this.offYaw; sph.phi = NT.clamp(sph.phi + this.offPitch, 0.15, Math.PI - 0.15); sph.radius *= this.offDist;
      this._tmp.setFromSpherical(sph); this._p.copy(this._l).add(this._tmp);
    }
    this.camera.position.copy(this._p); this.camera.lookAt(this._l);
    // portrait screens need a wider lens to keep the subject framed
    this.camera.fov = fov * (baseFov / 32); this.camera.updateProjectionMatrix();
  }
};

/* ==========================================================================
   Small scene helpers
   ========================================================================== */
NT.setShadow = (obj, cast = true, receive = true) => { obj.traverse((o) => { if (o.isMesh) { o.castShadow = cast; o.receiveShadow = receive; } }); return obj; };
NT.setOpacity = (obj, v) => {
  obj.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of ms) {
      if (m.userData.baseOpacity === undefined) { m.userData.baseOpacity = m.opacity; m.userData.baseTransparent = m.transparent; m.userData.baseDepthWrite = m.depthWrite; }
      m.opacity = m.userData.baseOpacity * v; m.transparent = v < 0.999 || m.userData.baseTransparent; m.depthWrite = v > 0.6 ? m.userData.baseDepthWrite : false;
    }
  });
};
NT.disposeTree = (obj) => obj.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
