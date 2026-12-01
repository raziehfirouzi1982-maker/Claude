/* ==========================================================================
   Director + product sequences.
   All actors live in the "wound frame" WF: origin = wound centre, local +Y = surface normal.
   Unit k = lesion radius / 0.17 so tools scale with the lesion.
   ========================================================================== */
'use strict';

NT.Seq = {};
const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const Y_AXIS = V3(0, 1, 0);
const lerp = NT.lerp, sm = NT.smooth, E = NT.ease;

/* ---- generic helpers bound to a context ---- */
NT.makeHelpers = (ctx) => {
  const { tl, WF, rig, k } = ctx;
  const h = {};
  h.W = (v) => WF.localToWorld(v.clone());                       // wound-local → world
  h.camL = (t, dist, az, elev, fov, look = [0, 0, 0], ease) => {   // spherical camera around the wound
    const a = (az * Math.PI) / 180, e = (elev * Math.PI) / 180, d = dist * k;
    const p = V3(Math.sin(e) * Math.cos(a) * d, Math.cos(e) * d, Math.sin(e) * Math.sin(a) * d);
    rig.key(t, h.W(p).toArray(), h.W(V3(...look).multiplyScalar(k)).toArray(), fov, ease);
  };
  h.show = (obj, t0, t1) => tl.window(obj, t0, t1);
  h.add = (obj) => { WF.add(obj); return obj; };
  // a track that, before its start, only hides the product actors (the earlier started tracks then re-show what they need)
  h.track = (t0, t1, fn, ease = E.inOutCubic) => tl.add(t0, t1 - t0, (p, t) => { if (t < t0) { for (const a of ctx.touchedActors) a.visible = false; return; } fn(p, t); }, ease);
  h.at = (u, a, b) => NT.clamp((u - a) / (b - a));            // sub-range of a 0..1 progress
  h.worldQ = (euler) => { const qw = new T.Quaternion().setFromEuler(euler), wq = new T.Quaternion(); WF.getWorldQuaternion(wq); return wq.invert().multiply(qw); };   // world-space orientation → WF-local
  h.poseMix = (A, B, u) => { const o = {}; for (const key of ['index', 'mid', 'ring', 'pinky', 'thumb', 'spread']) o[key] = lerp(A[key] || 0, B[key] || 0, u); return o; };
  h.sparkle = (t0, t1, col = 0xbff6ff) => { const s = NT.makeSparkles(46, col); s.scale.setScalar(k); h.add(s); tl.add(t0, t1 - t0, (p) => s.userData.set(p, 0.2 * ctx.R / 0.17), (x) => x); return s; };
  /** put a hand so that `finger` tip sits at tipTarget (WF-local), fingers pointing along dir */
  h.placeHand = (hand, tipTarget, dir, roll, pose, finger = 'index', pinchWith = null) => {
    hand.userData.setPose(pose);
    hand.quaternion.setFromUnitVectors(Y_AXIS, dir.clone().normalize());
    if (roll) hand.quaternion.multiply(new T.Quaternion().setFromAxisAngle(Y_AXIS, roll));
    hand.position.set(0, 0, 0); WF.updateMatrixWorld(true); hand.updateMatrixWorld(true);
    const tip = V3(); hand.userData.fingers[finger].tip.getWorldPosition(tip);
    if (pinchWith) { const t2 = V3(); hand.userData.fingers[pinchWith].tip.getWorldPosition(t2); tip.add(t2).multiplyScalar(0.5); }
    WF.worldToLocal(tip); hand.position.copy(tipTarget).sub(tip);
  };
  h.placeSwab = (swab, tipTarget, up) => {                     // swab tip (tipA) at target; stick leaning along `up`
    swab.quaternion.setFromUnitVectors(Y_AXIS, up.clone().normalize());
    const off = V3(0, -(0.5 + swab.userData.tipLen * 0.92), 0).multiplyScalar(swab.scale.x).applyQuaternion(swab.quaternion);
    swab.position.copy(tipTarget).sub(off);
  };
  return h;
};

/* ==========================================================================
   Step-1 style cleaning with gauze (shared)
   ========================================================================== */
NT.Seq.clean = (ctx, a, b) => {
  const { k, h, WF, P } = ctx;
  const gz = NT.makeGauze(); gz.scale.setScalar(k * 0.9); h.add(gz); h.show(gz, a, b);
  const A = (1.35 * k), spiral = (u) => { const phi = u * Math.PI * 5.0, r = k * (0.04 + 0.2 * sm(u)); return [Math.cos(phi) * r, Math.sin(phi) * r, phi]; };
  h.track(a, b, (p, t) => {
    const u = (t - a) / (b - a);
    const enter = E.outCubic(h.at(u, 0, 0.2)), wipe = h.at(u, 0.2, 0.84), exit = E.inCubic(h.at(u, 0.84, 1));
    const [sx, sz, phi] = spiral(wipe);
    const hover = lerp(0.55 * k, 0.075 * k, E.inOutCubic(h.at(u, 0.12, 0.28))) + 0.012 * k * Math.sin(phi * 2) - 0.45 * k * E.outCubic(h.at(u, 0.84, 0.95)) * 0 ;
    const x = lerp(A, sx, enter) + (exit * A * 0.9), z = lerp(-0.5 * k, sz, enter) + exit * -0.4 * k;
    gz.position.set(x, hover + exit * 0.5 * k, z); gz.rotation.set(0.12 * Math.sin(phi), phi * 0.4, 0.08 * Math.cos(phi));
  }, (x) => x);
  h.sparkle(b - 1.1, b, 0xffffff);
};

/* ==========================================================================
   PATCH
   ========================================================================== */
NT.Seq.patch = (ctx) => {
  const { k, h, WF, P, R, tl, S } = ctx, [s1, s2, s3, s4] = ctx.steps;
  NT.Seq.clean(ctx, s1[0], s1[1]);
  // patch sized to cover the lesion with a margin
  const asp = P.aspect, a = (asp > 1 ? R * 1.35 : R * 2.05), b = (asp > 1 ? Math.max(R / asp * 2.8, 0.14 * k) : a);
  const patch = NT.makePatch({ a, b, logo: ctx.logo }); const U = patch.userData;
  U.curvX = S.kind === 'limb' ? 0.55 : 0.12; U.rebuild();
  const holder = new T.Group(); holder.add(patch); h.add(holder); holder.visible = false;
  const hand = NT.makeHand(0x3b8de0); hand.scale.setScalar(1.45 * k); h.add(hand); hand.visible = false;
  const POSES = hand.userData.POSES, rotY = -P.rot, hoverY = 0.62 * k, restY = 0.06 * k;
  // ---- step 2: fly in, peel the liner with a pinch ----
  h.track(s2[0], s2[1], (p, t) => {
    const u = (t - s2[0]) / (s2[1] - s2[0]);
    const enter = E.outBack(h.at(u, 0, 0.22)), peel = E.inOutCubic(h.at(u, 0.3, 0.78)), away = E.inCubic(h.at(u, 0.78, 0.97));
    holder.visible = u < 0.9999; U.liner.visible = true; U.tab.visible = true;
    holder.position.set(lerp(1.7 * k, 0.12 * k, enter), hoverY + 0.03 * k * Math.sin(t * 2.1), lerp(-0.4 * k, 0.05 * k, enter));
    holder.rotation.set(-0.42 + 0.06 * Math.sin(t * 1.3), rotY + (1 - enter) * 0.5, 0.0);
    U.setPeel(peel, away); holder.updateMatrixWorld(true); WF.updateMatrixWorld(true);
    const tabL = WF.worldToLocal(patch.localToWorld(V3(U.tabPos.x, U.tabPos.y, 0)));
    const handIn = E.outCubic(h.at(u, 0.1, 0.34)), handOut = E.inCubic(h.at(u, 0.8, 1));
    hand.visible = u > 0.1 && u < 0.995;
    const pz = h.poseMix(POSES.open, POSES.pinch, E.inOutCubic(h.at(u, 0.18, 0.34)));
    const tgt = V3().lerpVectors(tabL.clone().add(V3(1.1 * k, 0.55 * k, 0.2 * k)), tabL, handIn).add(V3(handOut * 1.4 * k, handOut * 0.9 * k, 0));
    h.placeHand(hand, tgt, V3(-0.5, -0.7, -0.1), 0.2, pz, 'index', 'thumb');
  }, (x) => x);
  // ---- step 3: place the patch over the wound ----
  h.track(s3[0], s3[1], (p, t) => {
    const u = (t - s3[0]) / (s3[1] - s3[0]);
    const move = E.inOutCubic(h.at(u, 0.0, 0.5));
    holder.visible = true; U.liner.visible = false; U.tab.visible = false;
    const y = lerp(hoverY, restY, move);
    holder.position.set(lerp(0.12 * k, 0, move), y, lerp(0.05 * k, 0, move));
    holder.rotation.set(lerp(-0.42, 0, E.outCubic(h.at(u, 0.2, 0.55))), rotY, 0);
    const press = E.bell(h.at(u, 0.48, 0.74));                          // ripple while pressing the edges
    U.dome = 0.05 * k * press; U.rebuild(); patch.scale.y = 1 - 0.1 * press;
    U.ring.material.emissive = new T.Color(0x7fe7ff); U.ring.material.emissiveIntensity = 1.6 * E.bell(h.at(u, 0.55, 0.92));
    holder.updateMatrixWorld(true); WF.updateMatrixWorld(true);
    const edgeL = WF.worldToLocal(patch.localToWorld(V3(-a * 0.93, 0.01 * k, 0)));
    const hIn = E.outCubic(h.at(u, 0, 0.14)), hOut = E.inCubic(h.at(u, 0.6, 0.95));
    hand.visible = u < 0.96;
    const pz = h.poseMix(POSES.pinch, POSES.open, E.inOutCubic(h.at(u, 0.55, 0.78)));
    const tgt = V3().lerpVectors(edgeL.clone().add(V3(-1.3 * k, 0.9 * k, 0)), edgeL, hIn).add(V3(-hOut * 1.3 * k, hOut * 0.9 * k, 0));
    h.placeHand(hand, tgt, V3(0.5, -0.7, -0.05), -0.2, pz, 'index', 'thumb');
  }, (x) => x);
  h.sparkle(s3[0] + (s3[1] - s3[0]) * 0.55, s3[1], 0xaef0ff);
  // ---- step 4: stays on, then lifts off at the very end ----
  h.track(s4[0], s4[1], (p, t) => {
    const u = (t - s4[0]) / (s4[1] - s4[0]); holder.visible = u < 0.985; U.liner.visible = false; U.tab.visible = false;
    const lift = E.inOutCubic(h.at(u, 0.9, 0.99));
    holder.position.set(lift * 0.5 * k, restY + lift * 0.9 * k, lift * -0.2 * k); holder.rotation.set(-lift * 0.6, rotY, lift * 0.5);
    U.dome = 0; U.rebuild(); patch.scale.y = 1; hand.visible = false; U.ring.material.emissiveIntensity = 0;
  }, (x) => x);
  ctx.touchedActors.push(holder, hand);
  ctx.pre.push(() => { U.dome = 0; U.rebuild(); patch.scale.y = 1; U.liner.visible = true; U.tab.visible = true; U.ring.material.emissiveIntensity = 0; U.setPeel(0, 0); });
};
function squashPatch(patch, y) { patch.scale.y = y; }

/* ==========================================================================
   GEL
   ========================================================================== */
NT.Seq.gel = (ctx) => {
  const { k, h, WF, P, R, tl } = ctx, [s1, s2, s3, s4] = ctx.steps;
  NT.Seq.clean(ctx, s1[0], s1[1]);
  const tube = NT.makeTube({ logo: ctx.logo, name: ctx.productLabel, sub: 'GEL', kind: 'gel' }); tube.scale.setScalar(k * 1.25); h.add(tube);
  const U = tube.userData;
  const spread = NT.makeSpread({ rx: R * 1.3, rz: R * 1.3 / Math.max(1, Math.min(P.aspect, 2.4)), kind: 'gel', thick: 0.016 * k }); spread.rotation.y = -P.rot; h.add(spread);
  const strandMat = NT.Mat.gel(0xb9f5ec); const strand = new T.Mesh(new T.CylinderGeometry(0.014 * k * 1.6, 0.017 * k * 1.6, 1, 20), strandMat); strand.geometry.translate(0, -0.5, 0); h.add(strand);
  const bead = new T.Mesh(new T.SphereGeometry(0.05 * k, 24, 20), strandMat); h.add(bead);
  const hand = NT.makeHand(0x3b8de0); hand.scale.setScalar(1.45 * k); h.add(hand);
  const nozzleTop = V3(0.18 * k, 0.78 * k, 0);                                 // where the nozzle hovers (WF-local)
  h.track(s2[0], s2[1], (p, t) => {
    const u = (t - s2[0]) / (s2[1] - s2[0]); tube.visible = u < 0.995; strand.visible = u > 0.36 && u < 0.995; bead.visible = strand.visible;
    const enter = E.outCubic(h.at(u, 0, 0.26)), retreat = E.inCubic(h.at(u, 0.82, 1));
    // tube arrives upright, the cap pops off, then it flips nozzle-down over the wound
    const flip = E.inOutCubic(h.at(u, 0.26, 0.46));
    tube.rotation.set(0, 0, lerp(0.15, Math.PI - 0.32, flip) + 0.04 * Math.sin(t * 2));
    const nozzleLocal = V3(0, U.nozzleY * tube.scale.x, 0).applyEuler(tube.rotation);
    const tgt = nozzleTop.clone().add(V3(retreat * 1.6 * k, retreat * 0.8 * k, 0)); const startOff = V3(1.9 * k, 0.9 * k, -0.2 * k).multiplyScalar(1 - enter);
    tube.position.copy(tgt).sub(nozzleLocal).add(startOff);
    // cap pops off while upright
    const capU = E.inOutCubic(h.at(u, 0.08, 0.26)); U.cap.position.set(capU * 0.12, 0.455 + capU * 0.55, 0); U.cap.rotation.y = capU * 6; U.cap.visible = capU < 0.98;
    // squeeze + strand
    const sq = E.bell(h.at(u, 0.34, 0.74)); U.squeeze(sq);
    const nozW = nozzleTop.clone().add(V3(retreat * 1.6 * k, retreat * 0.8 * k, 0));
    const len = nozW.y - 0.04 * k, ext = E.outCubic(h.at(u, 0.36, 0.56)), absorb = E.inOutCubic(h.at(u, 0.6, 0.76));
    strand.position.set(nozW.x, nozW.y, nozW.z); strand.scale.set(1, Math.max(0.0001, len * ext * (1 - absorb)), 1);
    bead.position.set(nozW.x - nozW.x * absorb, lerp(nozW.y - len * ext, 0.05 * k, absorb), nozW.z * (1 - absorb)); bead.scale.setScalar(lerp(0.4, 1.2, E.outCubic(h.at(u, 0.36, 0.6))) * (1 - 0.4 * absorb));
    spread.userData.set(0.12 * E.outCubic(h.at(u, 0.66, 0.86)));
  }, (x) => x);
  // ---- spread with a gloved fingertip ----
  h.track(s3[0], s3[1], (p, t) => {
    const u = (t - s3[0]) / (s3[1] - s3[0]); bead.visible = false; strand.visible = false; tube.visible = false;
    hand.visible = u < 0.99;
    const enter = E.outCubic(h.at(u, 0, 0.2)), exit = E.inCubic(h.at(u, 0.88, 1)), w = E.inOutCubic(h.at(u, 0.16, 0.84));
    spread.userData.set(lerp(0.12, 1, w));
    const phi = w * Math.PI * 4.4, r = lerp(0.1, 0.85, w) * R * 1.3 * 0.85;
    const touch = V3(Math.cos(phi) * r, 0.04 * k, Math.sin(phi) * r * 0.85);
    const tgt = V3().lerpVectors(V3(1.8 * k, 0.9 * k, 0.2 * k), touch, enter).add(V3(exit * 1.4 * k, exit * 0.9 * k, 0));
    h.placeHand(hand, tgt, V3(-0.85, -0.45, -0.05), 0.4, hand.userData.POSES.point);
  }, (x) => x);
  h.track(s4[0], s4[1], (p, t) => {
    const u = (t - s4[0]) / (s4[1] - s4[0]); hand.visible = false;
    spread.userData.set(1); spread.scale.y = lerp(1, 0.5, E.inOutCubic(h.at(u, 0.3, 0.95)));
  }, (x) => x);
  h.sparkle(s3[1] - 0.9, s3[1], 0xaef0ff);
  ctx.touchedActors.push(tube, hand, spread, strand, bead);
  ctx.pre.push(() => { spread.userData.set(0); spread.scale.y = 1; U.cap.visible = true; U.cap.position.set(0, 0.455, 0); U.cap.rotation.set(0, 0, 0); U.squeeze(0); });
};

/* ==========================================================================
   SPRAY (Exidal-style bottle with pump and clear hood)
   ========================================================================== */
NT.Seq.spray = (ctx) => {
  const { k, h, WF, P, R, tl, S } = ctx, [s1, s2, s3, s4] = ctx.steps;
  const bottle = NT.makeSprayBottle({ logo: ctx.logo, name: ctx.productLabel, sub: ctx.cfg.product.taglineEn || 'Wound antiseptic solution', badge: ctx.cfg.product.badge || '' });
  const bs = k * 1.7; bottle.scale.setScalar(bs); h.add(bottle); const U = bottle.userData;
  const mist = NT.makeMist(380); h.add(mist);
  const reticle = new T.Mesh(new T.RingGeometry(R * 0.95, R * 1.08, 64), new T.MeshBasicMaterial({ color: 0x7fe7ff, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })); reticle.rotation.x = -Math.PI / 2; reticle.position.y = 0.03 * k; h.add(reticle);
  const aimBeam = new T.Mesh(new T.CylinderGeometry(0.006 * k, 0.006 * k, 1, 8), new T.MeshBasicMaterial({ color: 0x9fefff, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); h.add(aimBeam);
  const orifice0 = V3(1.15 * k, 0.62 * k, 0.12 * k), wound = V3(0, 0.02 * k, 0);
  const dirToWound = wound.clone().sub(orifice0).normalize();
  const qAim = new T.Quaternion().setFromUnitVectors(V3(-1, 0, 0), dirToWound);
  const qUp = h.worldQ(new T.Euler(0, 0.0, 0));                                   // upright in the world, label towards the camera
  const place = (orificePos, q) => { bottle.quaternion.copy(q); const off = U.orificeLocal.clone().multiplyScalar(bs).applyQuaternion(q); bottle.position.copy(orificePos).sub(off); };
  // step 1: bottle enters upright, hood lifts off
  h.track(s1[0], s1[1], (p, t) => {
    const u = (t - s1[0]) / (s1[1] - s1[0]); bottle.visible = true; mist.visible = false; aimBeam.visible = false; U.hood.visible = true;
    const enter = E.outBack(h.at(u, 0, 0.3));
    bottle.position.set(lerp(2.2 * k, 0.75 * k, enter), 0.45 * k + 0.02 * k * Math.sin(t * 2), lerp(0.2 * k, 0.3 * k, enter));
    bottle.quaternion.copy(h.worldQ(new T.Euler(0, lerp(-1.2, 0.2, E.inOutCubic(h.at(u, 0.1, 0.6))), 0.0)));
    const hd = E.inOutCubic(h.at(u, 0.42, 0.85)); U.hood.position.set(hd * 0.3, 0.3 + hd * 0.75, 0); U.hood.rotation.set(hd * 0.9, hd * 2, hd * 0.6); U.hood.visible = hd < 0.97;
  }, (x) => x);
  // step 2: aim (bottle tips forward, reticle + beam on the wound)
  h.track(s2[0], s2[1], (p, t) => {
    const u = (t - s2[0]) / (s2[1] - s2[0]); U.hood.visible = false; bottle.visible = true; mist.visible = false;
    const m = E.inOutCubic(h.at(u, 0, 0.6));
    const o = V3().lerpVectors(V3(0.75 * k, 0.9 * k, 0.1 * k), orifice0, m);
    place(o, qUp.clone().slerp(qAim, m));
    reticle.material.opacity = 0.75 * E.bell(h.at(u, 0.1, 1)) * (0.7 + 0.3 * Math.sin(t * 6)); reticle.scale.setScalar(1 + 0.12 * Math.sin(t * 4));
    const len = o.distanceTo(wound); aimBeam.visible = true; aimBeam.material.opacity = 0.35 * E.bell(h.at(u, 0.35, 1));
    aimBeam.scale.set(1, len, 1); aimBeam.position.copy(o).add(wound).multiplyScalar(0.5); aimBeam.quaternion.setFromUnitVectors(Y_AXIS, wound.clone().sub(o).normalize());
  }, (x) => x);
  // step 3: two pumps → mist, skin turns wet
  h.track(s3[0], s3[1], (p, t) => {
    const u = (t - s3[0]) / (s3[1] - s3[0]); bottle.visible = true; aimBeam.visible = false; mist.visible = true;
    place(orifice0.clone().add(V3(0, 0.015 * k * Math.sin(t * 9), 0)), qAim);
    const pr = Math.max(E.bell(h.at(u, 0.12, 0.42)), E.bell(h.at(u, 0.5, 0.8)));
    U.press(pr);
    mist.position.copy(orifice0); mist.quaternion.setFromUnitVectors(V3(0, -1, 0), dirToWound);
    const len = orifice0.distanceTo(wound), tau1 = (u - 0.14) / 0.28 * 0.9, tau2 = (u - 0.52) / 0.28 * 0.9;
    mist.userData.set(Math.max(tau1 > 0 && tau1 < 1.4 ? tau1 : -1, tau2 > 0 && tau2 < 1.4 ? tau2 : -1), len, 0.34, 1);
    reticle.material.opacity = 0; S.mat && (S.mat.clearcoat = 0.55 * E.inOutCubic(h.at(u, 0.2, 0.9)));
  }, (x) => x);
  // step 4: retreat, area dries
  h.track(s4[0], s4[1], (p, t) => {
    const u = (t - s4[0]) / (s4[1] - s4[0]); const r = E.inCubic(h.at(u, 0, 0.25));
    bottle.visible = r < 0.99; mist.visible = false; reticle.material.opacity = 0;
    place(orifice0.clone().add(V3(r * 1.8 * k, r * 0.7 * k, 0)), qAim);
    S.mat && (S.mat.clearcoat = 0.55 * (1 - E.inOutCubic(h.at(u, 0.15, 0.95))));
  }, (x) => x);
  h.sparkle(s3[0] + (s3[1] - s3[0]) * 0.45, s3[1], 0xbff3ff);
  ctx.touchedActors.push(bottle, mist, reticle, aimBeam);
  ctx.pre.push(() => { if (S.mat) S.mat.clearcoat = 0; U.hood.visible = true; U.hood.position.set(0, 0.3, 0); U.hood.rotation.set(0, 0, 0); U.press(0); reticle.material.opacity = 0; });
};

/* ==========================================================================
   OINTMENT (jar + applicator)
   ========================================================================== */
NT.Seq.ointment = (ctx) => {
  const { k, h, WF, P, R, tl } = ctx, [s1, s2, s3, s4] = ctx.steps;
  const jar = NT.makeJar({ logo: ctx.logo, name: ctx.productLabel, sub: 'OINTMENT' }); const js = k * 1.4; jar.scale.setScalar(js); h.add(jar); const U = jar.userData;
  const swab = NT.makeSwab(); swab.scale.setScalar(k * 1.15); h.add(swab);
  const blob = new T.Mesh(new T.SphereGeometry(0.045, 24, 18), NT.Mat.cream()); blob.scale.set(1, 0.8, 1); swab.add(blob);
  const spread = NT.makeSpread({ rx: R * 1.3, rz: R * 1.3 / Math.max(1, Math.min(P.aspect, 2.4)), kind: 'cream', thick: 0.011 * k }); spread.rotation.y = -P.rot; h.add(spread);
  const jarPos = V3(-0.95 * k, 0.165 * k * 0.9 * 0, -0.12 * k); const jarY = 0.1 * js;
  const up = V3(0.85, 0.5, 0.2);
  // step 1: jar arrives, lid unscrews
  h.track(s1[0], s1[1], (p, t) => {
    const u = (t - s1[0]) / (s1[1] - s1[0]); jar.visible = true;
    const enter = E.outBack(h.at(u, 0, 0.3)), lid = E.inOutCubic(h.at(u, 0.3, 0.86));
    jar.position.set(lerp(-2.4 * k, -0.62 * k, enter), jarY + 0.02 * k * Math.sin(t * 2), lerp(0.7 * k, 0.5 * k, enter));
    jar.rotation.y = lerp(0.5, -0.3, enter) + 0.1 * Math.sin(t);
    U.lid.rotation.y = lid * Math.PI * 3; U.lid.position.set(lid * 0.12, 0.105 + lid * 0.55, 0 - lid * 0.08); U.lid.visible = lid < 0.99;
    swab.visible = false; spread.userData.set(0);
  }, (x) => x);
  // step 2: dip the applicator into the ointment
  h.track(s2[0], s2[1], (p, t) => {
    const u = (t - s2[0]) / (s2[1] - s2[0]); jar.visible = true; U.lid.visible = false; swab.visible = true;
    const enter = E.outCubic(h.at(u, 0, 0.3)), dip = E.bell(h.at(u, 0.32, 0.72)), leave = E.inOutCubic(h.at(u, 0.72, 1));
    const jarTop = jar.position.clone().add(V3(0, 0.115 * js, 0));
    const hover = jarTop.clone().add(V3(0.1 * k, 0.5 * k, 0.05 * k)), inJar = jarTop.clone().add(V3(0, -0.01 * k, 0));
    let tip = V3().lerpVectors(V3(1.8 * k, 0.9 * k, 0), hover, enter); tip.lerp(inJar, dip);
    tip = tip.lerp(V3(-0.1 * k, 0.5 * k, 0), leave * 0.6);
    h.placeSwab(swab, tip, up);
    blob.visible = true; blob.scale.setScalar(lerp(0.01, 1.5, E.inOutCubic(h.at(u, 0.5, 0.78)))); blob.position.set(0, -(0.5 + swab.userData.tipLen * 0.85), 0);
    spread.userData.set(0);
  }, (x) => x);
  // step 3: spread a thin layer
  h.track(s3[0], s3[1], (p, t) => {
    const u = (t - s3[0]) / (s3[1] - s3[0]); swab.visible = true; jar.visible = u < 0.4; jar.position.x = lerp(-0.62 * k, -2.4 * k, E.inCubic(h.at(u, 0.05, 0.4)));
    const enter = E.inOutCubic(h.at(u, 0, 0.2)), w = E.inOutCubic(h.at(u, 0.16, 0.86)), exit = E.inCubic(h.at(u, 0.9, 1));
    spread.userData.set(lerp(0.02, 1, w));
    const phi = w * Math.PI * 4.0, r = lerp(0.05, 0.85, w) * R * 1.3 * 0.85;
    const touch = V3(Math.cos(phi) * r, 0.045 * k, Math.sin(phi) * r * 0.85);
    const tip = V3().lerpVectors(V3(-0.1 * k, 0.5 * k, 0), touch, enter).add(V3(exit * 1.8 * k, exit * 0.9 * k, 0));
    h.placeSwab(swab, tip, up); blob.scale.setScalar(lerp(1.5, 0.25, w));
  }, (x) => x);
  h.track(s4[0], s4[1], (p, t) => {
    const u = (t - s4[0]) / (s4[1] - s4[0]); swab.visible = false; jar.visible = false;
    spread.userData.set(1); spread.scale.y = lerp(1, 0.5, E.inOutCubic(h.at(u, 0.3, 0.95))); spread.material.opacity = lerp(0.9, 0.18, E.inOutCubic(h.at(u, 0.25, 0.95)));
  }, (x) => x);
  h.sparkle(s3[1] - 0.9, s3[1], 0xfff0c8);
  ctx.touchedActors.push(jar, swab, spread);
  ctx.pre.push(() => { spread.userData.set(0); spread.scale.y = 1; spread.material.opacity = 0.9; U.lid.visible = true; U.lid.position.set(0, 0.105, 0); U.lid.rotation.set(0, 0, 0); });
};

/* ==========================================================================
   APPLICATOR (cotton swab / گوش‌پاک‌کن) with a small solution vial
   ========================================================================== */
NT.Seq.applicator = (ctx) => {
  const { k, h, WF, P, R, tl } = ctx, [s1, s2, s3, s4] = ctx.steps;
  const swab = NT.makeSwab(); swab.scale.setScalar(k * 1.3); h.add(swab); const SU = swab.userData;
  // small vial of solution
  const vial = new T.Group(); const vm = NT.Mat.glass(0xeaf6ff, 0.01);
  const body = new T.Mesh(new T.CylinderGeometry(0.17, 0.17, 0.42, 48, 1, true), vm); body.position.y = 0.21; vial.add(body);
  const bottom = new T.Mesh(new T.CylinderGeometry(0.17, 0.17, 0.02, 48), vm); vial.add(bottom);
  const liquid = new T.Mesh(new T.CylinderGeometry(0.155, 0.155, 0.28, 48), new T.MeshPhysicalMaterial({ color: 0x7fd0ff, transmission: 0.55, roughness: 0.05, thickness: 0.1, ior: 1.33, transparent: true, opacity: 0.85 })); liquid.position.y = 0.16; vial.add(liquid);
  const neck = new T.Mesh(new T.CylinderGeometry(0.13, 0.17, 0.08, 48), vm); neck.position.y = 0.44; vial.add(neck);
  const label = new T.Mesh(new T.CylinderGeometry(0.1715, 0.1715, 0.15, 48, 1, true, -Math.PI * 0.5, Math.PI), new T.MeshPhysicalMaterial({ map: NT.labelTexture({ name: ctx.productLabel, sub: 'SOLUTION', logo: ctx.logo, w: 1024, h: 420 }), roughness: 0.3 })); label.position.y = 0.2; vial.add(label);
  NT.setShadow(vial); const vs = k * 1.4; vial.scale.setScalar(vs); h.add(vial);
  const up = V3(0.85, 0.5, 0.25), solCol = 0x6fc2ff;
  h.track(s1[0], s1[1], (p, t) => {
    const u = (t - s1[0]) / (s1[1] - s1[0]); swab.visible = true; vial.visible = true;
    const enter = E.outBack(h.at(u, 0, 0.4)); const spin = E.inOutCubic(h.at(u, 0.2, 0.9));
    h.placeSwab(swab, V3(lerp(1.9 * k, 0.2 * k, enter), 0.55 * k + 0.03 * k * Math.sin(t * 2.2), lerp(-0.3 * k, 0, enter)), V3(0.9 + 0.3 * Math.cos(spin * 2.5), 0.45, 0.5 * Math.sin(spin * 2.5)));
    vial.position.set(lerp(-2.4 * k, -0.6 * k, E.outCubic(h.at(u, 0.1, 0.6))), 0, 0.5 * k); SU.setWet(solCol, 0);
  }, (x) => x);
  h.track(s2[0], s2[1], (p, t) => {
    const u = (t - s2[0]) / (s2[1] - s2[0]); swab.visible = true; vial.visible = true;
    const vTop = V3(-0.6 * k, 0.43 * vs, 0.5 * k), dip = E.bell(h.at(u, 0.2, 0.7)), enter = E.outCubic(h.at(u, 0, 0.25)), leave = E.inOutCubic(h.at(u, 0.7, 1));
    let tip = V3().lerpVectors(V3(0.2 * k, 0.55 * k, 0), vTop.clone().add(V3(0.04 * k, 0.5 * k, 0)), enter); tip.lerp(vTop.clone().add(V3(0, -0.15 * vs, 0)), dip);
    tip.lerp(V3(0.15 * k, 0.5 * k, 0), leave * 0.7); h.placeSwab(swab, tip, up);
    SU.setWet(solCol, E.inOutCubic(h.at(u, 0.4, 0.75)));
    vial.position.set(-0.6 * k, 0, 0.5 * k);
  }, (x) => x);
  h.track(s3[0], s3[1], (p, t) => {
    const u = (t - s3[0]) / (s3[1] - s3[0]); swab.visible = true; vial.visible = u < 0.3; vial.position.x = lerp(-0.6 * k, -2.5 * k, E.inCubic(h.at(u, 0.0, 0.3)));
    const enter = E.inOutCubic(h.at(u, 0, 0.18)), w = E.inOutCubic(h.at(u, 0.16, 0.88)), exit = E.inCubic(h.at(u, 0.92, 1));
    const phi = w * Math.PI * 5.0, r = lerp(0.12, 1.15, w) * R * 1.05;
    const dab = Math.abs(Math.sin(phi * 1.5)) * 0.055 * k;
    const touch = V3(Math.cos(phi) * r, 0.04 * k + dab, Math.sin(phi) * r * (P.aspect > 1 ? 0.4 : 0.9));
    h.placeSwab(swab, V3().lerpVectors(V3(0.15 * k, 0.5 * k, 0), touch, enter).add(V3(exit * 1.8 * k, exit * 0.9 * k, 0)), up);
    SU.setWet(solCol, lerp(1, 0.55, w));
  }, (x) => x);
  h.track(s4[0], s4[1], (p, t) => {
    const u = (t - s4[0]) / (s4[1] - s4[0]); vial.visible = false; swab.visible = u < 0.2;
    const f = E.inCubic(h.at(u, 0, 0.2)); h.placeSwab(swab, V3(f * 1.8 * k, 0.5 * k + f * 0.9 * k, 0), up);
  }, (x) => x);
  h.sparkle(s3[1] - 1.1, s3[1], 0xbfe9ff);
  ctx.touchedActors.push(swab, vial);
};

/* ==========================================================================
   GLOVES (medical nitrile gloves): pick → don → apply → remove
   ========================================================================== */
NT.Seq.gloves = (ctx) => {
  const { k, h, WF, P, R, tl } = ctx, [s1, s2, s3, s4] = ctx.steps;
  const hs = 1.5 * k, POSES = {};
  const box = new T.Group(); const bmat = new T.MeshPhysicalMaterial({ map: NT.labelTexture({ name: ctx.productLabel, sub: 'MEDICAL GLOVES', logo: ctx.logo, bg: '#0a4a7c', fg: '#ffffff', accent: '#f2a94e', w: 1024, h: 512 }), roughness: 0.4, clearcoat: 0.4 });
  box.add(new T.Mesh(NT.roundedBoxGeo(0.9, 0.5, 0.36, 0.04, 8), bmat));
  const slot = new T.Mesh(new T.BoxGeometry(0.36, 0.012, 0.07), new T.MeshBasicMaterial({ color: 0x03121f })); slot.position.set(0, 0.252, 0); box.add(slot);
  NT.setShadow(box); const bsc = k * 1.0; box.scale.setScalar(bsc); h.add(box);
  const glove = NT.makeHand(0x3b8de0); glove.scale.setScalar(hs); h.add(glove); Object.assign(POSES, glove.userData.POSES);
  const bare = NT.makeHand(0xd9a07c, true); bare.scale.setScalar(hs * 0.955); h.add(bare);
  // single clip plane on the glove: "slides on" from the fingertips towards the wrist, and is hidden inside the box in step 1
  const cp = new T.Plane(V3(0, 1, 0), 1e6); glove.userData.mats.forEach((m) => { m.clippingPlanes = [cp]; }); ctx.stage.renderer.localClippingEnabled = true;
  const clipOff = () => { cp.constant = 1e6; };
  const clipAlong = (obj, s) => { obj.updateMatrixWorld(true); const dir = V3(0, 1, 0).transformDirection(obj.matrixWorld); cp.setFromNormalAndCoplanarPoint(dir, V3(0, s, 0).applyMatrix4(obj.matrixWorld)); };   // s in local units; keeps the part towards the fingertips
  const spread = NT.makeSpread({ rx: R * 1.3, rz: R * 1.3 / Math.max(1, Math.min(P.aspect, 2.4)), kind: 'cream', thick: 0.011 * k }); spread.rotation.y = -P.rot; h.add(spread);
  // step 1: box slides in, a glove is pulled out of the slot
  h.track(s1[0], s1[1], (p, t) => {
    const u = (t - s1[0]) / (s1[1] - s1[0]); box.visible = true; glove.visible = true; bare.visible = false; spread.userData.set(0);
    const enter = E.outBack(h.at(u, 0, 0.3)), pull = E.inOutCubic(h.at(u, 0.3, 0.85));
    box.position.set(lerp(2.2 * k, 1.0 * k, enter), 0.25 * bsc, lerp(0.0 * k, 0.05 * k, enter)); box.rotation.y = lerp(0.9, -0.25, enter);
    box.updateMatrixWorld(true);
    const slotY = box.position.y + 0.25 * bsc;
    glove.userData.setPose(POSES.flat); glove.quaternion.setFromEuler(new T.Euler(0, box.rotation.y * 0.5, 0.06 * Math.sin(t * 2)));
    glove.position.set(box.position.x, lerp(slotY - 0.55 * hs, slotY + 0.46 * hs, pull), box.position.z + 0.03 * k);
    const nW = V3(0, 1, 0).transformDirection(WF.matrixWorld), pW = WF.localToWorld(V3(0, slotY, 0)); cp.setFromNormalAndCoplanarPoint(nW, pW);
  }, (x) => x);
  // step 2: a bare hand comes in and the glove slides over it
  h.track(s2[0], s2[1], (p, t) => {
    const u = (t - s2[0]) / (s2[1] - s2[0]); box.visible = u < 0.2; box.position.x = lerp(1.0 * k, 2.2 * k, E.inCubic(h.at(u, 0, 0.2)));
    bare.visible = true; glove.visible = true;
    const enter = E.outCubic(h.at(u, 0, 0.3)), don = E.inOutCubic(h.at(u, 0.3, 0.85));
    const pos = V3(lerp(1.4 * k, 0.1 * k, enter), lerp(-0.2 * k, 0.5 * k, enter), 0.3 * k), q = new T.Quaternion().setFromEuler(new T.Euler(0.15, -0.35, 0.12));
    [glove, bare].forEach((o) => { o.position.copy(pos); o.quaternion.copy(q); });
    glove.userData.setPose(POSES.open); bare.userData.setPose(POSES.open);
    WF.updateMatrixWorld(true); clipAlong(glove, lerp(0.62, -0.5, don));
  }, (x) => x);
  // step 3: gloved index finger spreads the product
  h.track(s3[0], s3[1], (p, t) => {
    const u = (t - s3[0]) / (s3[1] - s3[0]); box.visible = false; bare.visible = false; glove.visible = u < 0.99; clipOff();
    const enter = E.outCubic(h.at(u, 0, 0.2)), exit = E.inCubic(h.at(u, 0.88, 1)), w = E.inOutCubic(h.at(u, 0.16, 0.84));
    spread.userData.set(lerp(0.02, 1, w));
    const phi = w * Math.PI * 4.4, r = lerp(0.1, 0.85, w) * R * 1.3 * 0.85, touch = V3(Math.cos(phi) * r, 0.04 * k, Math.sin(phi) * r * 0.85);
    const tgt = V3().lerpVectors(V3(1.8 * k, 0.9 * k, 0.2 * k), touch, enter).add(V3(exit * 1.4 * k, exit * 0.9 * k, 0));
    h.placeHand(glove, tgt, V3(-0.85, -0.45, -0.05), 0.4, POSES.point);
  }, (x) => x);
  // step 4: the hand leaves, the layer stays and absorbs
  h.track(s4[0], s4[1], (p, t) => {
    const u = (t - s4[0]) / (s4[1] - s4[0]); bare.visible = false; box.visible = false; clipOff();
    const ex = E.inOutCubic(h.at(u, 0, 0.3)); glove.visible = u < 0.31;
    h.placeHand(glove, V3(1.8 * k, 0.95 * k, 0.2 * k).multiplyScalar(ex).add(V3(0, 0.04 * k * (1 - ex), 0)), V3(-0.85, -0.45, -0.05), 0.4, POSES.point);
    spread.userData.set(1); spread.scale.y = lerp(1, 0.5, E.inOutCubic(h.at(u, 0.3, 0.95))); spread.material.opacity = lerp(0.9, 0.18, E.inOutCubic(h.at(u, 0.25, 0.95)));
  }, (x) => x);
  h.sparkle(s3[1] - 0.9, s3[1], 0xfff0c8);
  ctx.touchedActors.push(box, glove, bare, spread);
  ctx.pre.push(() => { spread.userData.set(0); spread.scale.y = 1; spread.material.opacity = 0.9; cp.constant = 1e6; });
};
