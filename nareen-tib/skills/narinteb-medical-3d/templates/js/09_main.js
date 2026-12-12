/* ==========================================================================
   Director: builds the world, the wound frame, the camera plan and the whole timeline.
   Timeline: intro → problem → STEP 1-4 (product, then healing) → end card (≥1.2 s hold)
   ========================================================================== */
'use strict';
(async function main() {
  const cfg = window.NT_CONFIG, models = window.NT_MODELS || {}, q = new URLSearchParams(location.search);
  if (q.get('clean') === '1') document.body.classList.add('clean');
  if (q.get('video') === '1') document.body.classList.add('video');                // hides only the player controls (keeps subtitles / steps)
  const stage = new NT.Stage(document.getElementById('stage'), cfg);
  const rig = new NT.CameraRig(stage.camera), tl = new NT.Timeline(), ui = new NT.UI(cfg, stage, rig);
  const logo = await NT.loadImage(cfg.logo);
  try { await document.fonts.load('700 48px Vazirmatn'); await document.fonts.load('500 24px Vazirmatn'); } catch (e) { /* font optional */ }
  const sc = cfg.scene, path = cfg.pathology, prod = cfg.product.type;
  const T0 = performance.now();

  /* ---------------------------------------------------------------- 1) the subject */
  let S, introGroup = null, introInfo = null;
  if (sc.mode === 'skin') {
    const o = { pathType: path.type, severity: path.severity, size: path.size, skinTone: sc.skinTone, center: path.center || undefined, lowRes: cfg.lowRes, skinKind: sc.skinKind };
    S = sc.builder === 'sole' ? NT.buildSole(o) : sc.builder === 'skin_layers' ? NT.buildSkinLayers(o) : NT.buildLimb(o);
    stage.world.add(S.root);
    S.frameX = new T.Vector3(1, 0, 0);
    if (models.intro) {                                                  // anatomy establishing shot (real GLB), shown before the close-up
      const gltf = await NT.loadGLB(models.intro); const layers = NT.upgradeModel(gltf.scene, { organ: false });
      const fit = NT.fitModel(gltf.scene, 2.6); introGroup = fit.group; stage.world.add(introGroup);
      introInfo = { fit, layers };
    }
  } else {
    const group = new T.Group(); stage.world.add(group);
    let fit, layers = {};
    if (sc.mode === 'anatomy') {
      const gltf = await NT.loadGLB(models.main); layers = NT.upgradeModel(gltf.scene, { organ: !(sc.layers && sc.layers.length) });
      fit = NT.fitModel(gltf.scene, 2.4);
    } else { fit = NT.fitModel(NT.buildBlob(sc.style), 2.4); }
    group.add(fit.group); group.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(group), c = box.getCenter(new T.Vector3()), sz = box.getSize(new T.Vector3());
    let hit = NT.rayHit(group, V3_(c.x + sz.x * 0.08, c.y + sz.y * 0.06, box.max.z + 2), V3_(0, 0, -1));
    if (!hit) hit = NT.rayHit(group, V3_(c.x, c.y, box.max.z + 2), V3_(0, 0, -1));
    if (!hit) { let m = null; group.traverse((o) => { if (!m && o.isMesh) m = o; }); hit = { point: c.clone(), normal: V3_(0, 0, 1), mesh: m }; }
    const dsz = 0.5 * Math.max(sz.x, sz.y, sz.z) * (sc.mode === 'anatomy' && sc.layers && sc.layers.length ? 0.55 : 1);
    const decal = NT.makeDecal(group, hit, { pathType: path.type, severity: path.severity, size: dsz, sizeScale: path.size, rotate: 0.35, space: group });
    group.add(decal.mesh);
    S = { root: group, P: decal.P, anchor: hit.point.clone(), normal: hit.normal.clone(), size: { w: sz.x, h: sz.y }, kind: 'organ', update: decal.update, mat: null, frameX: decal.frameX, layers, box };
    if (sc.layers && sc.layers.length) NT.layerToggle(layers, ui, () => { ctl.dirty = true; });
  }
  function V3_(x, y, z) { return new T.Vector3(x, y, z); }
  const P = S.P, R = P.R, k = R / 0.17;

  /* ---------------------------------------------------------------- 2) wound frame */
  const WF = new T.Group(); stage.world.add(WF);
  { const X = S.frameX.clone().normalize(), Yv = S.normal.clone().normalize(); X.sub(Yv.clone().multiplyScalar(X.dot(Yv))).normalize(); const Z = new T.Vector3().crossVectors(X, Yv);
    WF.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X, Yv, Z)); WF.position.copy(S.anchor); WF.updateMatrixWorld(true); }
  const ctx = { cfg, stage, tl, rig, ui, S, WF, P, R, k, logo, touchedActors: [], pre: [], productLabel: cfg.product.name || 'Narin Teb', steps: [] };
  const h = (ctx.h = NT.makeHelpers(ctx));
  tl.pre.push((t) => { for (const f of ctx.pre) f(t); });

  /* ---------------------------------------------------------------- 3) timing */
  const hasIntro = !!introGroup, D = { intro: hasIntro ? 4.4 : 2.4, problem: 4.4, steps: [5.4, 5.8, 5.8, 9.2], outro: 5.0 };
  const tI = D.intro, tP = tI + D.problem; let c = tP;
  const steps = D.steps.map((d) => { const r = [c, c + d]; c += d; return r; }); ctx.steps = steps;
  const tEnd = c + D.outro, s4 = steps[3];
  const heal0 = s4[0] + 1.6, heal1 = s4[1] - 1.9;
  ui.hudFrom = 0.25;

  /* ---------------------------------------------------------------- 4) camera plan */
  const wideP = { sole: { p: [0.32, 0.1, 6.9], l: [0, 0.05, 0], f: 30 }, limb: { p: [0.35, 0.1, 5.0], l: [0, 0, 0], f: 32 }, layers: { p: [1.25, 0.85, 3.3], l: [0, -0.25, -0.15], f: 30 }, organ: { p: [0.45, 0.25, 6.4], l: [S.box ? S.box.getCenter(new T.Vector3()).x : 0, 0, 0], f: 30 } }[S.kind === 'sole' ? 'sole' : S.kind === 'limb' ? 'limb' : S.kind === 'layers' ? 'layers' : 'organ'];
  const camMul = { patch: 1.0, gel: 1.15, spray: 1.7, ointment: 1.4, applicator: 1.3, gloves: 1.6 }[prod] || 1.2;
  const front = S.kind === 'layers' ? { az: 90, el: 62 } : { az: 0, el: 0 };               // layers: look at the cut face from the front
  const cam = (t, dist, az, el, fov, look, ease) => h.camL(t, dist, S.kind === 'layers' ? az * 0.4 + 90 : az, S.kind === 'layers' ? Math.max(el, 52) : el, fov, look || [0, 0, 0], ease);
  const wide = (t, mul = 1, ease) => rig.key(t, wideP.p.map((v, i) => (i === 2 ? v * mul : v)), wideP.l, wideP.f * (mul > 1 ? 1.0 : 1.0), ease);

  /* ---------------------------------------------------------------- 5) intro (+ anatomy shot) */
  const title = cfg.title;
  ui.card('title', 0.3, hasIntro ? tI - 0.5 : tI + 1.2, { small: cfg.lang === 'en' ? 'NARIN TEB · MEDICAL 3D' : 'انیمیشن آموزشی نارین طب', fa: title.fa, en: title.en });
  if (hasIntro) {
    const { fit } = introInfo, b = fit.box, ctr = fit.center, sz = fit.size;
    const sole = sc.builder === 'sole';
    const markPos = sole ? new T.Vector3(ctr.x + sz.x * 0.04, b.min.y + sz.y * 0.035, ctr.z - sz.z * 0.12) : new T.Vector3(ctr.x, ctr.y - sz.y * 0.05, b.max.z + 0.02);
    introGroup.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
    const ring = new T.Mesh(new T.RingGeometry(0.1, 0.125, 48), new T.MeshBasicMaterial({ color: 0xff5a4a, transparent: true, opacity: 0.9, depthTest: false, side: T.DoubleSide, blending: T.AdditiveBlending }));
    const dot = new T.Mesh(new T.SphereGeometry(0.045, 20, 16), new T.MeshBasicMaterial({ color: 0xff7a66, depthTest: false })); ring.renderOrder = dot.renderOrder = 20;
    const mark = new T.Group(); mark.add(ring, dot); mark.position.copy(markPos); stage.world.add(mark);
    if (sole) { ring.rotation.x = Math.PI / 2; } else { ring.rotation.x = 0; }
    const introWin = tI + 0.15;
    tl.window(introGroup, 0, introWin); tl.window(mark, 0.6, introWin);
    tl.add(0.6, introWin - 0.6, (p, t) => { const s = 1 + 0.5 * ((t * 1.6) % 1); ring.scale.setScalar(s); ring.material.opacity = 0.9 * (1 - ((t * 1.6) % 1)); }, (x) => x);
    // orbit establishing shot
    const lookA = [ctr.x, sole ? b.min.y + sz.y * 0.25 : ctr.y, ctr.z], dist = (sz.length() / 2) / Math.sin(Math.PI / 12) * 1.0;
    const orb = (ang, el, d, t, ease) => rig.key(t, [ctr.x + Math.sin(ang) * d, ctr.y + (sole ? -0.25 : 0) + Math.sin(el) * d * 0.55, ctr.z + Math.cos(ang) * d], lookA, 30, ease);
    orb(-0.9, sole ? -0.35 : 0.12, dist * 1.25, 0, E_().inOutSine);
    orb(-0.2, sole ? -0.55 : 0.08, dist * 1.0, tI * 0.62);
    orb(0.05, sole ? -0.6 : 0.04, dist * 0.55, tI - 0.1, E_().inCubic);
    ui.callout(1.4, tI - 0.2, (v) => v.copy(markPos), cfg.lang === 'en' ? path.en : path.fa, path.en, 'r');
    ui.flash(tI - 0.55, tI + 0.5, 0.95);
    tl.window(S.root, tI - 0.12, tEnd + 1); tl.window(WF, tI - 0.12, tEnd + 1);
  } else {
    wide(0, 1.12); wide(tI, 1.0, E_().outCubic);
  }
  function E_() { return NT.ease; }

  /* ---------------------------------------------------------------- 6) problem phase */
  const startShow = hasIntro ? tI + 0.3 : 0;
  rig.key(tI + 0.01, wideP.p, wideP.l, wideP.f);
  cam(tI + 1.8, 2.6 * camMul * 0.8, -30, 28, 30, [0, 0, 0], NT.ease.inOutCubic);
  cam(tP - 0.05, 1.7, -24, 30, 28, [0, 0, 0], NT.ease.inOutQuart);
  const pr = NT.TEXTS.problem[path.type] || NT.TEXTS.problem.diabetic_ulcer;
  ui.caption(tI + 0.5, tP - 0.25, pr.fa, pr.en);
  (pr.labels || []).forEach((lb, i) => {
    const pos = new T.Vector3(lb.at[0] * R, 0.03 * k, lb.at[1] * R);
    ui.callout(tI + 1.6 + i * 0.28, tP - 0.1, (v) => WF.localToWorld(v.copy(pos)), lb.fa, lb.en, lb.side);
  });

  /* ---------------------------------------------------------------- 7) steps */
  const over = cfg.stepsOverride || [], T4 = NT.TEXTS.products[prod] || NT.TEXTS.products.patch;
  steps.forEach((st, i) => {
    const tx = Object.assign({}, T4[i], over[i] || {});
    ui.step(st[0] + 0.1, st[1] - 0.15, i + 1, tx.fa, tx.en);
    if (i < 3) ui.caption(st[0] + 0.55, st[1] - 0.25, tx.subFa, tx.subEn);
  });
  const stepTx3 = Object.assign({}, T4[3], over[3] || {});
  ui.caption(s4[0] + 0.5, heal0 + 0.1, stepTx3.subFa, stepTx3.subEn);
  const dayMax = Math.max(...cfg.days, 1);
  // healing timeline (days) + milestone captions
  tl.add(heal0, heal1 - heal0, (p) => S.update(p), NT.ease.inOutSine);
  ui.daysBar(heal0, heal1, cfg.days.map((d) => ({ at: d / dayMax, day: d })), (u) => u * dayMax);
  NT.TEXTS.healing.forEach((m, i, arr) => { const a0 = heal0 + m.at * (heal1 - heal0), a1 = i < arr.length - 1 ? heal0 + arr[i + 1].at * (heal1 - heal0) : heal1 + 0.6; if (i > 0) ui.caption(a0 + 0.1, a1 + (i === arr.length - 1 ? 0.2 : 0), m.fa, m.en); });
  ui.caption(heal1 + 0.8, s4[1] - 0.1, NT.healNote.fa, NT.healNote.en);

  // camera per step
  const DIST = { patch: [1.8, 3.1, 2.7, 2.3], gel: [1.8, 3.0, 2.6, 2.3], spray: [2.5, 3.6, 3.3, 2.8], ointment: [2.3, 3.0, 2.7, 2.3], applicator: [2.1, 2.8, 2.5, 2.3], gloves: [3.0, 3.4, 3.0, 2.6] }[prod] || [2, 3, 2.6, 2.3];
  const vert = cfg.format === 'vertical', vD = vert ? 1.22 : 1;
  for (let i = 0; i < DIST.length; i++) DIST[i] *= vD;
  const AZ = [[-32, 30], [26, 34], [-14, 26], [10, 28]];
  const LOOK = ({ patch: [0, 0.02, 0], gel: [0.25, 0.1, 0], spray: [0.5, 0.15, 0], ointment: [0.0, 0.05, 0.1], applicator: [0.15, 0.05, 0.1], gloves: [0.35, 0.1, 0] }[prod] || [0, 0.02, 0]).map((v, i) => (i === 0 && vert ? v * 0.45 : v));
  steps.slice(0, 3).forEach((st, i) => {
    const lk = i === 0 && prod !== 'spray' && prod !== 'gloves' ? [0, 0.02, 0] : LOOK;
    cam(st[0] + 0.25, DIST[i] * 1.06, AZ[i][0], AZ[i][1], 28, lk);
    cam(st[1] - 0.45, DIST[i] * 0.93, AZ[i][0] * 0.7, AZ[i][1] - 3, 27, lk, NT.ease.inOutSine);
  });
  cam(s4[0] + 0.45, DIST[3] * 1.05, AZ[3][0], AZ[3][1], 28, [0, 0, 0]);
  cam(heal0 + (heal1 - heal0) * 0.35, DIST[3] * 0.78, -6, 26, 26, [0, 0, 0], NT.ease.inOutSine);
  cam(heal1, DIST[3] * 1.0, 8, 22, 28, [0, 0, 0], NT.ease.inOutCubic);

  // product choreography
  (NT.Seq[prod] || NT.Seq.patch)(ctx);

  /* ---------------------------------------------------------------- 8) outro */
  const outro0 = s4[1];
  rig.key(outro0, rig.keys.length ? rig.keys[rig.keys.length - 1].p.toArray() : wideP.p, rig.keys.length ? rig.keys[rig.keys.length - 1].l.toArray() : wideP.l, 28);
  rig.key(outro0 + 2.6, wideP.p.map((v, i) => (i === 2 ? v * 1.04 : v)), wideP.l, wideP.f, NT.ease.inOutCubic);
  rig.key(tEnd, wideP.p.map((v, i) => (i === 2 ? v * 1.0 : v)), wideP.l, wideP.f, NT.ease.outCubic);
  const pc = cfg.product;
  ui.card('end', outro0 + 0.6, tEnd + 0.01, { name: pc.name && pc.name !== 'نارین طب' ? pc.name : cfg.lang === 'en' ? 'Narin Teb' : 'نارین طب', tagFa: pc.taglineFa, tagEn: pc.taglineEn, note: (cfg.lang === 'en' ? cfg.disclaimerEn : cfg.disclaimerFa) });
  // keep the last 1.2 s as a quiet hold
  ui.hudFrom = 0.25;

  /* ---------------------------------------------------------------- 9) lights follow the subject */
  stage.aimKey(S.anchor.x, S.anchor.y, S.anchor.z);
  if (S.kind === 'organ') stage.setFloor(-1.55); else stage.setFloor(S.kind === 'layers' ? -1.0 : -2.4);
  stage.floorShadow.visible = S.kind === 'organ' || S.kind === 'layers';

  const ctl = new NT.Controller({ stage, tl, rig, ui, cfg, duration: tEnd });
  NT.ctl = ctl; NT.S = S; NT.ctx = ctx; NT.duration = tEnd; NT.times = { tI, tP, steps, heal0, heal1, tEnd };
  document.getElementById('loading').classList.add('done');
  NT.seek = (t) => { ctl.playing = false; ctl._btn(); ctl.seek(t); };
  if (q.get('t')) ctl.seek(parseFloat(q.get('t')));
  else ctl.seek(0);
  if (q.get('autoplay') !== '0') setTimeout(() => ctl.play(), 400);
  NT.buildMs = Math.round(performance.now() - T0); NT.ready = true;
})().catch((e) => { console.error(e); const l = document.getElementById('loading'); if (l) l.innerHTML = '<span>خطا: ' + String(e.message || e) + '</span>'; window.NT_ERROR = String(e && e.stack || e); });

/* layer toggle buttons for anatomical models */
NT.layerToggle = (layers, ui, onChange) => {
  const seg = document.getElementById('layerSeg'); seg.style.display = ''; seg.innerHTML = '';
  Object.keys(layers).forEach((L) => {
    const st = NT.LAYER_STYLE[L]; if (!st) return; const b = document.createElement('button'); b.className = 'on'; b.textContent = st.label.fa;
    b.addEventListener('click', () => { const on = !b.classList.contains('on'); b.classList.toggle('on', on); layers[L].forEach((o) => { o.visible = on; }); onChange && onChange(); });
    seg.appendChild(b);
  });
};
