// NanoEx motion — scenes, text, compositor
import { THREE, renderer, scene, camera, aim, proj, A, setMorph, resetMorphs, shadowCatcher, bgU, key, soleY, fill } from './world.js';
import { O, setPad } from './objects.js';
import { E, seg, cl, lerp, kf, pulse, rnd, RED, BLACK, GREY, W, H } from './core.js';
import { S } from './timing.js';
import { WT, WF, SS, SE, drawBlock, drawStep, fontStr, roundRect } from './text.js';
import * as F from './fx.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;
const tEsp = WF(67, 'especially');
export const END = 208.6;

// ---------------- helpers ----------------
function hideAll() {
  O.all.forEach(o => (o.visible = false));
  resetMorphs(A.pkg);
  [O.mSolo, O.mSheet, O.mSample].forEach(m => m.morphTargetInfluences.fill(0));
  ['OuterPouch', 'FoilPouch', 'Product', 'OuterPouch_Front', 'OuterPouch_Back', 'FoilPouch_Top', 'FoilPouch_Bottom', 'CastingMold', 'NanoEx_Matrix'].forEach(n => {
    const o = A[n]; o.visible = true; o.position.set(n === 'FoilPouch' || n === 'Product' ? -0.02 : 0, n === 'CastingMold' ? 0.0029 : n === 'NanoEx_Matrix' ? -0.0025 : 0, 0); o.rotation.set(0, 0, 0);
  });
  O.air.visible = false;
  O.pkgRoot.position.set(0, 0, 0); O.pkgRoot.rotation.set(0, 0, 0, 'YXZ'); O.pkgRoot.scale.setScalar(1);
  O.legYaw.position.set(0, 0, 0); O.legYaw.rotation.set(0, 0, 0); O.legTip.rotation.set(0, 0, 0);
  O.applied.visible = false; O.pad.visible = false;
  shadowCatcher.visible = false; shadowCatcher.position.y = 0;
  scene.fog = null; bgU.dark.value = 0;
  key.position.set(0.6, 1.2, 0.8); key.target.position.set(0, 0, 0); fill.intensity = 0;
  A.woundMat.color.copy(A.woundBase); A.woundMat.emissive.setRGB(0, 0, 0); A.woundMat.clearcoat = 0.6;
  O.grid.material.transparent = false; O.grid.material.opacity = 1;
}
function legSole(yaw, tip = 0.12) { O.legYaw.visible = true; fill.intensity = 0.8; O.legYaw.rotation.y = yaw; O.legTip.rotation.x = -PI / 2 + tip; }
function legPt(dx, dz, off = 0.0008) { const x = A.anchor.x + dx, z = A.anchor.z + dz; return O.legInner.localToWorld(V(x, soleY(x, z) - off, z)); }
function woundTint(clean) { // slough-yellow -> clean granulation
  const c = new THREE.Color(0.82, 0.66, 0.46).lerp(new THREE.Color(1, 1, 1), clean);
  A.woundMat.color.copy(A.woundBase).multiply(c);
}
function cutMatrixOnLeg() {
  O.legYaw.updateMatrixWorld(true);
  const m = new THREE.Matrix4().makeTranslation(A.anchor.x, soleY(A.anchor.x, A.anchor.z) - 0.0013, A.anchor.z).multiply(new THREE.Matrix4().makeRotationX(PI / 2));
  return O.legInner.matrixWorld.clone().multiply(m);
}
function showCut(mat) { O.cut.visible = true; O.cut.matrix.copy(mat); O.cut.matrixWorldNeedsUpdate = true; }
function padOn(k = 1) { O.pad.visible = true; O.pad.position.y = 0; setPad(k); }
const wPos = () => proj(V(0, 0, 0.004));
function measure(ctx, t, t0, hold = 1e9) {
  if (t < t0 || t > hold + 0.5) return;
  const fade = 1 - seg(t, hold, hold + 0.4);
  const xs = A.outline.map(p => p[0]), zs = A.outline.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  const a = proj(legPt(x0 - 0.002, 0)), b = proj(legPt(x1 + 0.002, 0)), c = proj(legPt(0, z0 - 0.002)), d = proj(legPt(0, z1 + 0.002));
  const p1 = seg(t, t0, t0 + 0.8), p2 = seg(t, t0 + 0.35, t0 + 1.15);
  ctx.save(); ctx.globalAlpha = fade;
  F.poly(ctx, [a, b], E.outExpo(p1), { width: 4, glow: 8 }); F.poly(ctx, [c, d], E.outExpo(p2), { width: 4, glow: 8 });
  const cap = (P, Q, p) => { if (p <= 0) return; const dx = Q[0] - P[0], dy = Q[1] - P[1], l = Math.hypot(dx, dy), nx = -dy / l * 14, ny = dx / l * 14; F.poly(ctx, [[P[0] + nx, P[1] + ny], [P[0] - nx, P[1] - ny]], p, { width: 4 }); F.poly(ctx, [[Q[0] + nx, Q[1] + ny], [Q[0] - nx, Q[1] - ny]], p, { width: 4 }); };
  cap(a, b, seg(p1, 0.6, 1)); cap(c, d, seg(p2, 0.6, 1));
  const lab = (P, Q, val, p, dx, dy) => { if (p <= 0) return; const v = (val * 100 * E.outCubic(p)).toFixed(1) + ' cm'; F.tag(ctx, (P[0] + Q[0]) / 2 + dx, (P[1] + Q[1]) / 2 + dy, v, p, { size: 24 }); };
  lab(a, b, A.woundW, seg(t, t0 + 0.5, t0 + 1.3), 30, 58); lab(c, d, A.woundL, seg(t, t0 + 0.8, t0 + 1.6), 40, -10);
  ctx.restore();
}
function cutRim(ctx, a = 1) { if (a <= 0) return; const pts = O.cutOutline.map(([x, z]) => proj(legPt(x, z, 0.0022))); F.poly(ctx, pts, 1, { closed: true, color: 'rgba(255,255,255,0.9)', width: 2.5, alpha: a * 0.85, glow: 6 }); }
function contour(ctx, pts3, p, opts) { F.poly(ctx, pts3.map(v => proj(v)), p, { closed: true, ...opts }); }

// ---------------- scenes ----------------
const SC = [];
const add = (a, b, fn, hud) => SC.push({ a, b, fn, hud });

// 1. HERO
add(0, 2.75, t => {
  hideAll(); O.pkgRoot.visible = true;
  const p = seg(t, 0.25, 1.9);
  O.pkgRoot.rotation.set(PI / 2 - 0.22, lerp(-3.9, -0.42, E.outBack(E.outExpo(p) , 0.9)) + (t - 1.9) * 0.05, 0, 'YXZ');
  O.pkgRoot.position.set(0.0, lerp(-0.02, 0, E.outExpo(p)) + Math.sin(t * 1.7) * 0.0025, lerp(-1.1, 0, E.outExpo(p)));
  shadowCatcher.visible = true; shadowCatcher.position.y = -0.1;
  aim([0.02, 0.025, kf(t, [[0, 0.66], [2.75, 0.6]])], [0, 0, 0], 30, 330);
  return {
    post: ctx => {
      // opening: red line slices the black frame open
      const lp = E.outExpo(seg(t, 0.05, 0.5)), op = E.outExpo(seg(t, 0.42, 1.25));
      if (op < 1) {
        ctx.fillStyle = '#0b0b0c'; const hh = (H / 2) * (1 - op);
        ctx.fillRect(0, 0, W, hh); ctx.fillRect(0, H - hh, W, hh);
        if (t < 0.42) { ctx.fillRect(0, 0, W, H); }
      }
      const la = 1 - seg(t, 0.9, 1.4);
      if (la > 0) { ctx.save(); ctx.globalAlpha = la; ctx.fillStyle = RED; ctx.shadowColor = RED; ctx.shadowBlur = 20; const hy = H / 2 - (H / 2) * op; ctx.fillRect(0, hy - 2, W * lp, 4); if (op > 0) ctx.fillRect(0, H - hy - 2, W * lp, 4); ctx.restore(); }
      // ® mark
      const r = seg(t, 0.9, 1.4), q = seg(t, 2.42, 2.7);
      if (r > 0) { ctx.save(); ctx.globalAlpha = r * (1 - q); ctx.fillStyle = BLACK; ctx.font = fontStr(500, 40); ctx.fillText('®', 615, 410 - (1 - E.outExpo(r)) * 20); ctx.restore(); }
    },
  };
});

// 2. ECM FIBRES
const _m = new THREE.Matrix4(), _s = new THREE.Vector3(), _q = new THREE.Quaternion();
add(2.75, 11.6, t => {
  hideAll(); O.fibers.visible = O.nodes.visible = true;
  scene.fog = new THREE.Fog('#dcdee1', 0.05, 0.32);
  O.fiberData.forEach((f, i) => {
    const t0 = 2.6 + f.d * 22 + rnd(i + 0.5) * 0.9, g = E.outExpo(seg(t, t0, t0 + 1.6));
    _s.set(f.r * (g > 0 ? 1 : 0), f.len * g + 1e-6, f.r * (g > 0 ? 1 : 0)); _m.compose(f.p, f.q, _s); O.fibers.setMatrixAt(i, _m);
  });
  O.fibers.instanceMatrix.needsUpdate = true;
  O.nodeData.forEach((n, i) => {
    const t0 = 3.4 + n.d * 22 + rnd(i + 3) * 0.8, g = E.outBack(seg(t, t0, t0 + 0.6), 2.4);
    _s.setScalar(n.s * g + 1e-6); _m.compose(n.p, _q, _s); O.nodes.setMatrixAt(i, _m);
  });
  O.nodes.instanceMatrix.needsUpdate = true;
  const a = t * 0.06;
  const d = kf(t, [[2.75, 0.3], [11.6, 0.15]], E.inOutSine);
  aim([Math.sin(a) * d, 0.02 + Math.sin(t * 0.4) * 0.01, Math.cos(a) * d], [0, 0, 0], 38, 330);
  return {};
});

// 3. MATRIX: transparent / biodegradable / flexible / conformable / adapts
const w2 = [WT(2, 0), WT(2, 1), WT(2, 2), WT(2, 4)], tAd = SS(3);
add(11.6, 21.55, t => {
  hideAll(); O.mSolo.visible = true; O.grid.visible = true; O.terrain.visible = true;
  const ein = E.outBack(seg(t, 11.6, 12.7), 1.3);
  // stand-up -> horizontal for "adapts"
  const lay = E.inOutCubic(seg(t, tAd - 0.3, tAd + 1.1));
  const yaw = lerp(1.3, 0.18, ein) + Math.sin(t * 0.9) * 0.05 * (1 - lay);
  O.mSolo.rotation.set(lerp(PI / 2 - 0.12, 0, lay), yaw * (1 - lay) + lay * 0.4, 0, 'YXZ');
  const drop = E.outCubic(seg(t, tAd + 0.4, tAd + 1.6));
  O.mSolo.position.set(0, lerp(0, -0.06 + 0.0005, drop) - (1 - lay) * 0.0, 0);
  const mi = O.mSolo.morphTargetDictionary;
  // flexible: curl wave
  const fx = seg(t, w2[2] - 0.05, w2[3] + 0.1);
  O.mSolo.morphTargetInfluences[mi.Curl] = 0.42 * Math.sin(fx * PI) * (fx > 0 && fx < 1 ? 1 : 0);
  O.mSolo.morphTargetInfluences[mi.Lift_Edge] = 0.6 * Math.sin(seg(t, w2[2] + 0.4, w2[3] + 0.1) * PI);
  O.mSolo.morphTargetInfluences[mi.Conform] = E.outBack(seg(t, w2[3], w2[3] + 0.9), 1.5);
  // grid fades out when going horizontal
  O.grid.position.set(0, 0.005, -0.055); O.grid.material.opacity = 1 - seg(t, tAd - 0.4, tAd + 0.3); O.grid.material.transparent = O.grid.material.opacity < 0.999; O.grid.visible = O.grid.material.opacity > 0.01;
  O.terrain.position.set(0, -0.06, 0); O.terrain.rotation.y = 0.4; O.terrain.visible = t > tAd - 0.6;
  shadowCatcher.visible = false;
  // dissolve particles (biodegradable)
  const pa = O.parts.geometry.attributes, tb = w2[1] - 0.1;
  O.parts.visible = t > tb && t < tb + 4;
  if (O.parts.visible) {
    O.mSolo.updateMatrixWorld();
    for (let i = 0; i < pa.position.count; i++) {
      const side = i % 4, u = rnd(i) * 2 - 1, h = 0.05;
      const base = side === 0 ? V(u * h, 0.002, h) : side === 1 ? V(u * h, 0.002, -h) : side === 2 ? V(h, 0.002, u * h) : V(-h, 0.002, u * h);
      const out = base.clone().setY(0).normalize();
      const t0 = tb + rnd(i + 1) * 1.4, lp = seg(t, t0, t0 + 1.8);
      const dd = E.outCubic(lp) * (0.012 + rnd(i + 2) * 0.03);
      const p = base.clone().addScaledVector(out, dd).add(V(0, (rnd(i + 3) - 0.3) * dd * 1.4, 0));
      O.mSolo.localToWorld(p);
      pa.position.setXYZ(i, p.x, p.y, p.z); pa.alpha.setX(i, lp > 0 && lp < 1 ? Math.sin(lp * PI) * 0.9 : 0);
    }
    pa.position.needsUpdate = pa.alpha.needsUpdate = true;
  }
  const cp = E.inOutCubic(seg(t, tAd - 0.3, tAd + 1.8));
  aim([lerp(0, 0.05, cp), lerp(0.004, 0.11, cp), lerp(0.34, 0.19, cp)], [0, lerp(0.002, -0.058, cp), 0], 30, 330);
  return {
    post: ctx => {
      if (t > tAd + 1.4) {
        const pts = []; for (let i = 0; i <= 64; i++) { const a = (i / 64) * PI * 2; pts.push(O.terrain.localToWorld(V(Math.cos(a) * 0.038, 0.0005, Math.sin(a) * 0.038 / 1.15))); }
        contour(ctx, pts, E.inOutCubic(seg(t, tAd + 1.5, tAd + 2.6)), { width: 4, glow: 10, dash: [16, 10] });
      }
    },
  };
});

// 4. PRE-APPLICATION checklist + leg
const stepT = k => SS(5 + 2 * k), stepTxt = k => SS(6 + 2 * k);
add(21.55, 58.7, t => {
  hideAll();
  const ein = seg(t, 21.55, 23.0);
  legSole(lerp(-1.3, -0.14, E.outBack(ein, 1.2)) + Math.sin(t * 0.25) * 0.05, 0.06);
  O.legYaw.position.y = lerp(-0.3, 0, E.outExpo(ein));
  woundTint(E.inOutCubic(seg(t, stepTxt(5), stepTxt(5) + 1.6)));
  A.woundMat.clearcoat = 0.6 + 0.4 * seg(t, stepTxt(4), stepTxt(4) + 1);
  const glow = pulse(t, stepTxt(6) - 0.1, stepTxt(6) + 1.6);
  A.woundMat.emissive.setRGB(0.25 * glow, 0.02 * glow, 0.02 * glow);
  // sterile dome
  const dp = seg(t, stepTxt(3) - 0.1, stepTxt(3) + 0.9), dq = seg(t, stepTxt(4) - 0.4, stepTxt(4) + 0.2);
  O.dome.visible = dp > 0 && dq < 1; O.dome.scale.setScalar(0.09 * E.outBack(dp, 1.6)); O.dome.material.uniforms.op.value = 1 - dq; O.dome.position.set(0, 0.02, 0.01);
  // droplets
  const t5 = stepTxt(4) - 0.2; O.drops.visible = t > t5 && t < t5 + 2.6;
  if (O.drops.visible) {
    for (let i = 0; i < 26; i++) {
      const t0 = t5 + rnd(i) * 1.3, p = seg(t, t0, t0 + 0.55), a = rnd(i + 1) * 6.28, r = rnd(i + 2) * 0.02;
      const s = p > 0 && p < 1 ? 0.0016 + rnd(i + 4) * 0.0014 : 0;
      _m.compose(V(Math.cos(a) * r, Math.sin(a) * r, lerp(0.12, 0.002, E.inCubic(p))), _q, _s.set(s, s, s * (1 + (1 - p) * 0.8))); O.drops.setMatrixAt(i, _m);
    }
    O.drops.instanceMatrix.needsUpdate = true;
  }
  // camera choreography
  const d = kf(t, [[21.55, 0.72], [23, 0.66], [stepTxt(2) - 0.2, 0.64], [stepTxt(2) + 0.8, 0.3], [stepTxt(3), 0.3], [stepTxt(3) + 0.8, 0.6], [stepTxt(4) - 0.3, 0.6], [stepTxt(4) + 0.6, 0.36], [stepTxt(8) - 0.4, 0.36], [stepTxt(8) + 0.6, 0.27], [54.4, 0.27], [55.6, 0.62], [58.7, 0.64]]);
  const ty = kf(t, [[21.55, -0.035], [stepTxt(2) - 0.2, -0.035], [stepTxt(2) + 0.8, 0.0], [stepTxt(3), 0.0], [stepTxt(3) + 0.8, -0.02], [stepTxt(4) - 0.3, -0.02], [stepTxt(4) + 0.6, 0.0], [54.4, 0.0], [55.6, -0.035]]);
  const shake = Math.sin(t * 50) * 0.0012 * Math.exp(-6 * Math.max(0, t - WT(24, 4))) * (t > WT(24, 4) ? 1 : 0);
  aim([0.02 + shake, ty + 0.005, d], [0, ty, 0], 30, 400);
  return {
    post: ctx => {
      const [wx, wy] = wPos(); const rr = 0.024 / d * 1080 / (2 * Math.tan(15 * PI / 180)) * 1.05;
      // 1 & 8: document (viewfinder + flash)
      [[stepTxt(0), 'IMG 01 · PRE'], [stepTxt(7), 'IMG 02 · POST']].forEach(([t0, lab]) => {
        const p = seg(t, t0 - 0.1, t0 + 0.5) * (1 - seg(t, t0 + 2.0, t0 + 2.4));
        F.brackets(ctx, wx, wy, rr * 1.25, p, lab);
        F.flash(ctx, pulse(t, t0 + 0.55, t0 + 0.95, E.outExpo, E.inCubic) * 0.7);
      });
      // 2: confirm indication tag
      { const t0 = stepTxt(1), p = seg(t, t0 - 0.05, t0 + 0.7) * (1 - seg(t, t0 + 2.0, t0 + 2.4));
        if (p > 0) { F.leader(ctx, wx, wy, wx + 230, wy - 170, p); F.tag(ctx, wx + 262, wy - 170, 'Diabetic foot ulcer ✓', seg(p, 0.5, 1), { size: 24 }); } }
      // 3: magnifier ring
      { const t0 = stepTxt(2), p = seg(t, t0 + 0.3, t0 + 1.1) * (1 - seg(t, t0 + 2.0, t0 + 2.4));
        if (p > 0) { F.ring(ctx, wx, wy, rr * 1.5 * E.outBack(p, 1.4), 3, '#fff', p); for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2 + t * 0.6, r1 = rr * 1.5 * E.outBack(p, 1.4); ctx.save(); ctx.globalAlpha = p; ctx.strokeStyle = i % 6 ? '#fff' : RED; ctx.lineWidth = i % 6 ? 2 : 4; ctx.beginPath(); ctx.moveTo(wx + Math.cos(a) * (r1 + 8), wy + Math.sin(a) * (r1 + 8)); ctx.lineTo(wx + Math.cos(a) * (r1 + (i % 6 ? 18 : 28)), wy + Math.sin(a) * (r1 + (i % 6 ? 18 : 28))); ctx.stroke(); ctx.restore(); } } }
      // 6: debridement scan ring
      { const t0 = stepTxt(5), p = seg(t, t0, t0 + 1.6);
        if (p > 0 && p < 1) { const pts = A.outline.map(([x, z]) => { const k = lerp(1.6, 1.0, E.inOutCubic(p)); return proj(legPt(x * k, z * k)); }); ctx.save(); ctx.globalAlpha = Math.sin(p * PI); F.poly(ctx, pts, 1, { closed: true, width: 4, glow: 14 }); ctx.restore(); } }
      // 7: wound bed contour
      { const t0 = stepTxt(6), p = seg(t, t0 + 0.1, t0 + 1.2), q = seg(t, t0 + 2.2, t0 + 2.6);
        if (p > 0 && q < 1) contour(ctx, A.outline.map(([x, z]) => legPt(x * 1.08, z * 1.08)), E.inOutCubic(p), { width: 3, alpha: 1 - q, dash: [10, 8] }); }
      // 9: measure
      measure(ctx, t, stepTxt(8) + 0.35, 58.2);
      // ready ripple
      F.ripple(ctx, wx, wy, t, WT(24, 4), 220, 3);
      drawChecklist(ctx, t);
    },
  };
}, 'Pre-Application');

function drawChecklist(ctx, t) {
  const out = 58.15;
  for (let k = 0; k < 9; k++) {
    const y = 300 + k * 62 - 11, t0 = stepT(k);
    const p = seg(t, t0 - 0.1, t0 + 0.45), q = seg(t, out + k * 0.03, out + k * 0.03 + 0.35);
    if (p <= 0 || q >= 1) continue;
    ctx.save(); ctx.globalAlpha = 1 - q;
    const fill = seg(t, SS(23) + 0.15 + k * 0.09, SS(23) + 0.6 + k * 0.09);
    F.circleBadge(ctx, 162, y, 21, p, fill, String(k + 1), t);
    ctx.restore();
  }
}

// 5/10/12. PHASE CARDS
function phaseCard(n, t0, t1, bgFn) {
  return t => {
    const r = bgFn(t);
    return {
      blur: 7, veil: 0.32, post: ctx => {
        // big numerals
        const s = String(n).padStart(2, '0');
        ctx.save(); ctx.font = fontStr(800, 360); ctx.textBaseline = 'alphabetic';
        let x = 120;
        [...s].forEach((ch, i) => {
          const p = seg(t, t0 + 0.05 + i * 0.12, t0 + 0.85 + i * 0.12), q = seg(t, t1 - 0.55 + i * 0.05, t1 - 0.2 + i * 0.05);
          const wdt = ctx.measureText(ch).width;
          ctx.save(); ctx.beginPath(); ctx.rect(x - 20, 330, wdt + 40, 340); ctx.clip();
          ctx.fillStyle = i === 1 ? RED : BLACK; ctx.globalAlpha = 1;
          ctx.fillText(ch, x, 640 + (1 - E.outExpo(p)) * 330 - E.inCubic(q) * 330);
          ctx.restore(); x += wdt - 6;
        });
        // red slash signature
        const sp = E.outExpo(seg(t, t0 + 0.45, t0 + 1.0)), sq = seg(t, t1 - 0.45, t1 - 0.1);
        if (sp > 0 && sq < 1) { ctx.strokeStyle = RED; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath(); const ax = 110, ay = 700, bx = x + 60, by = 360; ctx.moveTo(lerp(ax, bx, sq), lerp(ay, by, sq)); ctx.lineTo(lerp(ax, bx, sp), lerp(ay, by, sp)); ctx.stroke(); }
        ctx.restore();
        r && r.post && r.post(ctx);
      },
    };
  };
}
function pkgStanding(t, x = 0.06) {
  hideAll(); O.pkgRoot.visible = true;
  O.pkgRoot.rotation.set(PI / 2 - 0.25, -0.6 + t * 0.07, 0, 'YXZ'); O.pkgRoot.position.set(x, Math.sin(t) * 0.003, 0);
  aim([0, 0.02, 0.6], [0, 0, 0], 30, 300);
  return {};
}
add(58.7, 64.05, phaseCard(1, 58.8, 64.05, t => pkgStanding(t, 0.05)), 'Phase 1 · Extraction');

// 6. STEP 1 — open outer packaging
const t1o = WT(28, 0);
add(64.05, 73.95, t => {
  hideAll(); O.pkgRoot.visible = true; shadowCatcher.visible = true; shadowCatcher.position.y = -0.0045;
  const ein = seg(t, 64.05, 65.3);
  O.pkgRoot.rotation.set(0, lerp(0.9, 0.12, E.outBack(ein, 1.3)), 0, 'YXZ');
  O.pkgRoot.position.y = lerp(0.05, 0, E.outExpo(ein));
  const fl = seg(t, t1o + 0.9, t1o + 1.9);
  setMorph(A.OuterPouch_Front, 'Open_Flap', E.outBack(fl, 1.8)); setMorph(A.OuterPouch_Back, 'Open_Flap', E.outBack(fl, 1.8) * 0.5);
  // foil pouch + product slide out (+x) with arc
  const sl = seg(t, SS(29) + 0.3, SS(29) + 3.0), slE = E.antic(sl);
  const dx = 0.21 * slE, dy = Math.sin(cl(sl) * PI) * 0.025;
  A.FoilPouch.position.set(-0.02 + dx, dy, 0); A.Product.position.set(-0.02 + dx, dy, 0);
  A.FoilPouch.rotation.z = Math.sin(cl(sl) * PI) * 0.12; A.Product.rotation.z = A.FoilPouch.rotation.z;
  const inf = E.outBack(seg(t, SS(29) + 1.2, SS(29) + 3.2), 1.4);
  setMorph(A.FoilPouch_Top, 'Inflated', inf); setMorph(A.FoilPouch_Bottom, 'Inflated', inf);
  // outer pouch exits left
  const ex = seg(t, SS(29) + 2.2, SS(29) + 3.6); A.OuterPouch.position.x = -0.3 * E.inCubic(ex); A.OuterPouch.visible = ex < 1;
  const camX = kf(t, [[64.05, 0.0], [SS(29) + 0.4, 0.0], [SS(29) + 3.4, 0.17]]);
  aim([camX + 0.13, 0.25, 0.3], [camX + 0.01, -0.005, 0], 30, 330);
  return {
    post: ctx => {
      // tear line across the flap end
      const p = seg(t, t1o - 0.2, t1o + 0.8), q = seg(t, t1o + 1.6, t1o + 2.0);
      if (p > 0 && q < 1) {
        O.pkgRoot.updateMatrixWorld(true);
        const a = proj(O.pkgRoot.localToWorld(V(0.084, 0.0048, -0.074))), b = proj(O.pkgRoot.localToWorld(V(0.084, 0.0048, 0.074)));
        F.poly(ctx, [a, b], E.inOutCubic(p), { width: 4, dash: [14, 10], alpha: 1 - q, glow: 6 });
        const e = F.poly(ctx, [a, b], E.inOutCubic(seg(t, t1o + 0.6, t1o + 1.3)), { width: 5, alpha: 1 - q, glow: 12 });
        if (e && t > t1o + 0.6 && t < t1o + 1.35) F.dot(ctx, e[0], e[1], 9, '#fff', 1, 18);
        F.dot(ctx, a[0], a[1], 9 * E.outBack(seg(t, t1o - 0.3, t1o + 0.2), 2), RED, 1 - q);
      }
    },
  };
}, 'Phase 1 · Extraction');

// 7. STEP 2 — peel foil
const tPeel = WT(31, 0);
function peel(v) {
  const s = (k, x) => setMorph(A.FoilPouch_Top, k, x);
  if (v < 1 / 3) { s('Peel_30', v * 3); s('Peel_60', 0); s('Peel_Full', 0); }
  else if (v < 2 / 3) { s('Peel_30', 1 - (v - 1 / 3) * 3); s('Peel_60', (v - 1 / 3) * 3); s('Peel_Full', 0); }
  else { s('Peel_30', 0); s('Peel_60', 1 - (v - 2 / 3) * 3); s('Peel_Full', (v - 2 / 3) * 3); }
}
add(73.95, 85.75, t => {
  hideAll(); O.pkgRoot.visible = true; A.OuterPouch.visible = false; shadowCatcher.visible = true; shadowCatcher.position.y = -0.0045;
  A.FoilPouch.position.x = 0; A.Product.position.x = 0;
  setMorph(A.FoilPouch_Top, 'Inflated', 1); setMorph(A.FoilPouch_Bottom, 'Inflated', 1);
  O.pkgRoot.rotation.set(0, 0.3 + Math.sin(t * 0.3) * 0.03, 0, 'YXZ');
  const pv = seg(t, tPeel + 0.2, SE(32) + 0.2);
  peel(E.inOutCubic(pv) - 0.03 * Math.sin(seg(t, tPeel + 0.2, tPeel + 0.6) * PI));
  const off = seg(t, SE(32) + 0.1, SE(32) + 1.1);
  A.FoilPouch_Top.position.set(-0.08 * E.inCubic(off), 0.05 * E.outCubic(off), 0.08 * E.inCubic(off)); A.FoilPouch_Top.visible = off < 1;
  const up = seg(t, SS(33) + 0.1, SS(33) + 1.4);
  A.Product.position.y = 0.03 * E.outBack(up, 1.3); A.Product.rotation.x = -0.18 * Math.sin(cl(up) * PI);
  const fd = seg(t, SS(33) + 0.9, SS(33) + 2.0); A.FoilPouch_Bottom.position.y = -0.05 * E.inCubic(fd); A.FoilPouch_Bottom.visible = fd < 1;
  shadowCatcher.position.y = lerp(-0.0045, -0.004, fd);
  const zoom = E.inOutCubic(seg(t, SS(33), SS(33) + 1.6));
  aim([0.1 - zoom * 0.02, lerp(0.2, 0.17, zoom), lerp(0.24, 0.2, zoom)], [0, lerp(0, 0.02, zoom), 0], 30, 330);
  return {
    post: ctx => {
      O.pkgRoot.updateMatrixWorld(true);
      const c = proj(O.pkgRoot.localToWorld(V(0.064, 0.004, -0.064)));
      const hp = seg(t, tPeel - 0.6, tPeel) * (1 - seg(t, tPeel + 0.8, tPeel + 1.1));
      if (hp > 0) { F.dot(ctx, c[0], c[1], 10 * E.outBack(hp, 2), RED, 1); F.ripple(ctx, c[0], c[1], t, tPeel - 0.5, 60, 3); }
      const cp = seg(t, SS(33) + 1.0, SS(33) + 1.8) * (1 - seg(t, 85.2, 85.6));
      if (cp > 0) { const m = proj(A.Product.localToWorld(V(0.048, 0.002, 0.048))); F.dot(ctx, m[0], m[1], 8 * E.outBack(cl(cp * 3), 2)); F.ring(ctx, m[0], m[1], 15 * E.outBack(cl(cp * 3), 2), 2, RED, 0.6); F.poly(ctx, [[m[0], m[1]], [m[0] - 60, m[1] + 110], [m[0] - 90, m[1] + 110]], seg(cp, 0.15, 0.6), { width: 2.5 }); F.tag(ctx, m[0] - 420, m[1] + 110, 'May stick to the mold', seg(cp, 0.5, 1)); }
    },
  };
}, 'Phase 1 · Extraction');

// 8. STEPS 3-5 — loosen, detachment points, extract
const tTilt = WF(37, 'tilt'), tPress = WF(37, 'press'), tAir = WF(37, 'air'), tCare = SS(38);
const tFlip = SS(40), tSpots = SS(42) - 0.2, tCont = SS(44), tBack = SS(45), tBend = SS(47), tLift = SS(48), tRem = SS(49);
const pressTimes = [tPress + 0.25, tPress + 1.05, tPress + 1.85, tCont + 0.3, tCont + 1.3, tCont + 2.3, tCont + 3.3];
add(85.75, 135.45, t => {
  hideAll(); O.pkgRoot.visible = true; A.OuterPouch.visible = false; A.FoilPouch.visible = false; O.air.visible = true;
  A.Product.position.set(0, 0, 0);
  const tilt = E.outBack(seg(t, tTilt - 0.1, tTilt + 1.0), 1.5);
  const flip = E.antic(seg(t, tFlip, tFlip + 1.4)), back = E.antic(seg(t, tBack, tBack + 1.3));
  const fl = flip * (1 - back);
  const shiver = Math.sin(t * 46) * 0.012 * pulse(t, tCare, tCare + 1.8);
  O.pkgRoot.rotation.set(lerp(0.0, 0.5, tilt) * (1 - fl) + fl * (PI - 0.3) + shiver, lerp(0.15, 0.785, tilt) * (1 - fl) + fl * 0.5 + Math.sin(t * 0.35) * 0.04, lerp(0, -0.2, tilt) * (1 - fl), 'YXZ');
  O.pkgRoot.position.y = 0.012 + Math.sin(cl(seg(t, tFlip, tFlip + 1.4)) * PI) * 0.03 + Math.sin(cl(seg(t, tBack, tBack + 1.3)) * PI) * 0.03;
  // press pulses
  let pr = 0; pressTimes.forEach(p0 => (pr = Math.max(pr, pulse(t, p0, p0 + 0.65))));
  setMorph(A.CastingMold, 'Press_Back', pr);
  // matrix loosening
  const mi = A.NanoEx_Matrix.morphTargetDictionary, mInf = A.NanoEx_Matrix.morphTargetInfluences;
  mInf[mi.Lift_Edge] = 0.35 * E.outCubic(seg(t, tAir, tAir + 2.5)) * (1 - seg(t, tLift, tLift + 0.6));
  // air pockets
  O.air.children.forEach((d, i) => {
    const t0 = tSpots + i * 0.38, g = E.outBack(seg(t, t0, t0 + 0.7), 1.8) * 0.006 + E.outCubic(seg(t, tCont + i * 0.3, tCont + 3.6)) * 0.007;
    const gone = seg(t, tBack - 0.2, tBack + 0.5);
    d.scale.set(Math.max(1e-5, g * (1 - gone)), Math.max(1e-5, g * 0.7 * (1 - gone)), 1); d.rotation.z = i;
  });
  // bend mold sides outward
  setMorph(A.CastingMold, 'Flex_Outward', E.outBack(seg(t, tBend + 0.1, tBend + 1.2), 1.6));
  // lift corner with forceps, then remove
  const lc = E.outCubic(seg(t, tLift + 1.6, tLift + 2.9));
  mInf[mi.Lift_Corner] = lc;
  const rm = E.inOutCubic(seg(t, tRem + 0.1, tRem + 1.9));
  mInf[mi.Curl] = 0.12 * Math.sin(seg(t, tRem + 0.4, tRem + 2.3) * PI * 2) * (1 - seg(t, tRem + 1.6, tRem + 2.3)) * rm;
  A.NanoEx_Matrix.position.set(rm * 0.03, -0.0025 + rm * 0.05, -rm * 0.02);
  A.NanoEx_Matrix.rotation.z = rm * 0.25;
  // forceps
  const fIn = seg(t, tLift - 0.1, tLift + 1.4), fOut = seg(t, 135.0, 135.6);
  O.forceps.visible = fIn > 0;
  if (O.forceps.visible) {
    O.pkgRoot.updateMatrixWorld(true);
    const corner = A.NanoEx_Matrix.localToWorld(V(0.0477 - 0.0087 * lc, 0.0021 + 0.0165 * lc, -0.0477 + 0.0087 * lc));
    const dir = V(1, 0.75, -0.7).normalize();
    const away = (1 - E.outExpo(fIn)) * 0.16 + E.inCubic(fOut) * 0.2;
    O.forceps.position.copy(corner).addScaledVector(dir, away).add(V(0, Math.sin(cl(fIn) * PI) * 0.02, 0));
    O.forceps.quaternion.setFromUnitVectors(V(-1, 0, 0), dir);
    const open = lerp(0.07, 0.012, E.outBack(seg(t, tLift + 1.2, tLift + 1.6), 2));
    O.fArmA.rotation.z = open; O.fArmB.rotation.z = -open; O.fArmA.position.y = 0.0006; O.fArmB.position.y = -0.0006;
  }
  // camera
  const ph = (a, b) => E.inOutCubic(seg(t, a, b));
  const lookY = lerp(0.012, 0.02, ph(tRem, tRem + 2));
  const cx = kf(t, [[85.75, 0.0], [tFlip, 0.0], [tFlip + 1.2, -0.02], [tBack, -0.02], [tBack + 1.2, 0.02], [tRem, 0.02], [tRem + 2, 0.05]]);
  const cd = kf(t, [[85.75, 0.27], [tTilt, 0.27], [tTilt + 1, 0.24], [tAir, 0.24], [tAir + 1.5, 0.2], [tFlip, 0.22], [tFlip + 1.4, 0.24], [tBend, 0.24], [tBend + 1, 0.21], [tRem + 2, 0.24]]);
  const el = lerp(0.62, 0.9, E.inOutCubic(seg(t, tFlip, tFlip + 1.4)) * (1 - E.inOutCubic(seg(t, tBack, tBack + 1.3))));
  aim([cx + 0.03, lookY + cd * el, cd * Math.sqrt(Math.max(0.05, 1 - el * el * 0.6))], [cx * 0.5, lookY, 0], 30, 330);
  return {
    post: ctx => {
      O.pkgRoot.updateMatrixWorld(true);
      // press rings at mold backside
      pressTimes.forEach(p0 => { const c = proj(A.Product.localToWorld(V(0, -0.006, 0))); F.ripple(ctx, c[0], c[1], t, p0, 110, 3); });
      // air arrows toward matrix edges
      const ap = seg(t, tAir + 0.1, tAir + 1.2), aq = seg(t, tCare - 0.2, tCare + 0.3);
      if (ap > 0 && aq < 1) [[0.05, 0, 1], [-0.05, 0, -1], [0, 0.05, 1], [0, -0.05, -1]].forEach(([x, z, s], i) => {
        const e = proj(A.Product.localToWorld(V(x, 0.001, z))), o = proj(A.Product.localToWorld(V(x * 2.1, 0.01, z * 2.1)));
        const flow = (t * 0.8 + i * 0.25) % 1;
        F.arrow(ctx, o[0], o[1], e[0], e[1], 50 * s, seg(ap, i * 0.12, 0.6 + i * 0.12), (1 - aq) * (0.75 + 0.25 * Math.sin(flow * PI * 2)));
      });
      // detachment pins
      O.air.children.forEach((d, i) => {
        const t0 = tSpots + i * 0.38 + 0.3, p = seg(t, t0, t0 + 0.5) * (1 - seg(t, tBack - 0.4, tBack));
        if (p <= 0) return; const c = proj(d.getWorldPosition(V(0, 0, 0)));
        ctx.save(); ctx.globalAlpha = p; F.dot(ctx, c[0], c[1] - 30 * E.outBack(p, 2), 11, RED, 1, 8); F.poly(ctx, [[c[0], c[1] - 20 * E.outBack(p, 2)], [c[0], c[1]]], p, { width: 3 }); F.dot(ctx, c[0], c[1], 4, '#fff'); ctx.restore();
      });
    },
  };
}, 'Phase 1 · Extraction');

// 9. TEXT-ONLY — tears / breaks (no motion of breaking, per brief)
add(135.45, 157.15, t => {
  hideAll();
  return {
    post: ctx => {
      // subtle drifting hairlines
      ctx.save(); ctx.strokeStyle = 'rgba(214,0,28,0.18)'; ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) { const y = 140 + i * 170 + Math.sin(t * 0.4 + i) * 10, p = E.outExpo(seg(t, 135.5 + i * 0.08, 136.6 + i * 0.08)); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W * p, y + 40); ctx.stroke(); }
      ctx.restore();
      drawPuzzle(ctx, t);
    },
  };
}, 'Phase 1 · Extraction');
function drawPuzzle(ctx, t) {
  const t0 = SS(54), out = SS(55) - 0.35;
  const words = S[54].w.map(w => w[0].replace('.', ''));
  // tiles: [x, y, w, h, from-dx, from-dy]
  const T = [[560, 300, 330, 150, -500, -120], [902, 300, 360, 150, 0, -380], [1274, 300, 90, 150, 520, -60], [560, 462, 520, 150, -480, 260], [1092, 462, 272, 150, 520, 220]];
  const gp = 8 * E.outCubic(seg(t, SS(55), SS(55) + 1));
  T.forEach((r, i) => {
    const tw = S[54].w[i][1] - 0.05, p = seg(t, tw, tw + 0.75), q = seg(t, out + i * 0.03, out + 0.4 + i * 0.03);
    if (p <= 0 || q >= 1) return;
    const e = E.outBack(p, 1.3);
    const x = r[0] + r[4] * (1 - e), y = r[1] + r[5] * (1 - e) - E.inCubic(q) * 60;
    ctx.save(); ctx.globalAlpha = cl(p * 3) * (1 - q);
    ctx.translate(x + r[2] / 2, y + r[3] / 2); ctx.rotate((1 - e) * (i % 2 ? 0.25 : -0.25));
    ctx.shadowColor = 'rgba(0,0,0,0.16)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
    ctx.fillStyle = i === 3 ? RED : '#fff'; roundRect(ctx, -r[2] / 2 + gp / 2, -r[3] / 2 + gp / 2, r[2] - gp, r[3] - gp, 14); ctx.fill();
    ctx.shadowColor = 'transparent'; ctx.fillStyle = i === 3 ? '#fff' : BLACK; ctx.font = fontStr(700, 64); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(words[i], 0, 6);
    ctx.restore();
  });
}

// 10. PHASE 2 card (leg)
function legBg(t, clean = 1, cut = false, pad = false) {
  hideAll(); legSole(-0.14 + Math.sin(t * 0.25) * 0.05, 0.06); woundTint(clean);
  if (cut) showCut(cutMatrixOnLeg()); if (pad) padOn(1);
  aim([0.02, -0.03, 0.66], [0, -0.035, 0], 30, 560);
  return {};
}
add(157.15, 159.7, phaseCard(2, 157.2, 159.7, t => legBg(t)), 'Phase 2 · Application');

// 11. STEP 6 — cut to size + apply
const tMeas = SS(60), tCutS = SS(61), tCover = SS(62);
const sheetPos = V(-0.17, 0.035, 0.03);
add(159.7, 175.05, t => {
  hideAll(); legSole(-0.14 + Math.sin(t * 0.25) * 0.05, 0.06); woundTint(1);
  const sin = seg(t, tCutS - 0.6, tCutS + 0.6);
  O.mSheet.visible = true;
  const fall = seg(t, tCutS + 3.6, tCutS + 4.6);
  O.mSheet.position.copy(sheetPos).add(V(-0.25 * (1 - E.outBack(sin, 1.2)), -0.25 * E.inCubic(fall), 0.0));
  O.mSheet.rotation.set(PI / 2 - 0.08 + fall * 0.6, 0.12 + Math.sin(t * 0.7) * 0.03, fall * 0.3, 'YXZ');
  O.mSheet.visible = fall < 1 && sin > 0;
  scene.updateMatrixWorld(true);
  const sheetCut = O.mSheet.matrixWorld.clone().setPosition(sheetPos.clone().add(V(0, 0, 0)));
  // cut piece
  const M0 = new THREE.Matrix4().makeTranslation(0, 0.0018, 0).multiply(new THREE.Matrix4().makeRotationX(PI / 2));
  O.mSheet.updateMatrix();
  const sheetM = new THREE.Matrix4().compose(sheetPos, new THREE.Quaternion().setFromEuler(new THREE.Euler(PI / 2 - 0.08, 0.12 + Math.sin(t * 0.7) * 0.03, 0, 'YXZ')), V(1, 1, 1)).multiply(M0);
  const fly = seg(t, tCover - 0.1, tCover + 1.8), fe = E.inOutCubic(fly);
  if (t > tCutS + 3.6) {
    const tgt = cutMatrixOnLeg();
    const p0 = V(), q0 = new THREE.Quaternion(), s0 = V(), p1 = V(), q1 = new THREE.Quaternion(), s1 = V();
    sheetM.decompose(p0, q0, s0); tgt.decompose(p1, q1, s1);
    const p = p0.clone().lerp(p1, fe).add(V(0, 0, Math.sin(fly * PI) * 0.06));
    const settle = Math.sin(seg(t, tCover + 1.75, tCover + 2.4) * PI * 3) * 0.0012 * (1 - seg(t, tCover + 1.75, tCover + 2.4));
    p.add(V(0, 0, settle));
    const q = q0.clone().slerp(q1, E.outCubic(fly)).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.sin(fly * PI) * 0.5));
    showCut(new THREE.Matrix4().compose(p, q, V(1, 1, 1)));
  }
  // camera: wound -> sheet -> wound
  const toSheet = E.inOutCubic(seg(t, tCutS - 0.2, tCutS + 0.9)), back = E.inOutCubic(seg(t, tCover + 0.2, tCover + 1.8));
  const k = toSheet * (1 - back);
  const tx = lerp(0, sheetPos.x, k), ty = lerp(0.01, sheetPos.y, k);
  const d = kf(t, [[159.7, 0.42], [tMeas, 0.34], [tCutS - 0.2, 0.34], [tCutS + 0.9, 0.3], [tCover + 0.2, 0.3], [tCover + 1.8, 0.33], [175.05, 0.35]]);
  aim([tx + 0.02, ty + 0.01, d], [tx, ty, 0], 30, 330);
  return {
    post: ctx => {
      measure(ctx, t, tMeas + 0.2, tCutS - 0.5);
      const cp = seg(t, tMeas + 1.4, tMeas + 3.0), cq = seg(t, tCutS - 0.5, tCutS - 0.1);
      if (cp > 0 && cq < 1) contour(ctx, O.cutOutline.map(([x, z]) => legPt(x, z)), E.inOutCubic(cp), { width: 4, dash: [14, 10], glow: 8, alpha: 1 - cq });
      // on sheet: dashed template, laser cut
      if (t > tCutS + 0.5 && t < tCutS + 4.2) {
        const SM = new THREE.Matrix4().compose(sheetPos, new THREE.Quaternion().setFromEuler(new THREE.Euler(PI / 2 - 0.08, 0.12 + Math.sin(t * 0.7) * 0.03, 0, 'YXZ')), V(1, 1, 1));
        const pts = O.cutOutline.map(([x, z]) => proj(V(x, 0.0037, z).applyMatrix4(SM)));
        const fa = 1 - seg(t, tCutS + 3.7, tCutS + 4.1);
        F.poly(ctx, pts, E.inOutCubic(seg(t, tCutS + 0.6, tCutS + 1.3)), { closed: true, width: 3, dash: [12, 10], alpha: fa });
        const cutp = E.inOutSine(seg(t, tCutS + 1.4, tCutS + 3.6));
        const e = F.poly(ctx, pts, cutp, { closed: true, width: 5, glow: 14, alpha: fa });
        if (e && cutp > 0 && cutp < 1) { F.dot(ctx, e[0], e[1], 8, '#fff', 1, 22); F.dot(ctx, e[0], e[1], 16, RED, 0.35, 30); }
      }
      // landing shockwave
      cutRim(ctx, seg(t, tCover + 1.6, tCover + 2.2));
      const [wx, wy] = wPos(); F.ripple(ctx, wx, wy, t, tCover + 1.75, 200, 3);
    },
  };
}, 'Phase 2 · Application');

// 12. PHASE 3 card
add(175.05, 180.0, phaseCard(3, 175.1, 180.0, t => legBg(t, 1, true)), 'Phase 3 · Secondary dressing');

// 13a. secondary dressing lands + 3 functions
add(180.0, tEsp - 2.45, t => {
  hideAll(); legSole(-0.14 + Math.sin(t * 0.25) * 0.05, 0.06); woundTint(1); showCut(cutMatrixOnLeg());
  const land = seg(t, 180.9, 182.6);
  O.pad.visible = true; O.pad.position.y = -0.07 * (1 - E.outBack(land, 0.9)); setPad(E.outCubic(seg(t, 181.9, 182.7)));
  const d = kf(t, [[180, 0.4], [183, 0.45], [187.6, 0.47]]);
  aim([0.03 + Math.sin(t * 0.2) * 0.02, 0.045, d], [0, 0.04, 0], 30, 330);
  return { post: ctx => { cutRim(ctx, 1 - seg(t, 181.6, 182.2)); const [wx, wy] = wPos(); F.ripple(ctx, wx, wy, t, 182.4, 260, 3, '#ffffff'); } };
}, 'Phase 3 · Secondary dressing');

// 13b. curl demo
add(tEsp - 2.45, tEsp - 0.1, t => {
  const t0 = tEsp - 2.45;
  hideAll(); O.demo.visible = true; shadowCatcher.visible = true; shadowCatcher.position.y = -0.012;
  O.mSample.position.set(0, 0.0002, 0); O.mSample.rotation.set(0, 0.2, 0);
  const curl = E.outCubic(seg(t, t0 + 0.2, t0 + 1.0));
  const slab = seg(t, t0 + 1.05, t0 + 1.55), se = E.outBack(slab, 1.2);
  O.mSample.morphTargetInfluences[O.mSample.morphTargetDictionary.Curl] = 0.4 * curl * (1 - E.outCubic(seg(t, t0 + 1.25, t0 + 1.6)));
  O.slab.position.set(0, lerp(0.09, 0.0042, se), 0); O.slab.rotation.y = 0.2; O.slab.visible = slab > 0;
  O.demo.rotation.y = Math.sin(t * 0.4) * 0.08;
  aim([0.0, 0.16, 0.22], [0, 0.0, 0], 30, 330);
  return {
    post: ctx => {
      const c = proj(V(0.06, 0.04, 0));
      const xp = seg(t, t0 + 0.6, t0 + 1.0) * (1 - seg(t, t0 + 1.2, t0 + 1.4));
      if (xp > 0) F.cross(ctx, c[0] + 60, c[1] - 40, 22, xp);
      const cp = seg(t, t0 + 1.55, t0 + 2.0);
      if (cp > 0) { F.dot(ctx, c[0] + 60, c[1] - 40, 34 * E.outBack(cp, 2), RED, 1); F.check(ctx, c[0] + 60, c[1] - 40, 34, seg(cp, 0.3, 1)); }
    },
  };
}, 'Phase 3 · Secondary dressing');

// 13c. movement + wound characteristics gauges
add(tEsp - 0.1, 202.0, t => {
  hideAll();
  const mv = seg(t, tEsp, SE(67) + 0.2);
  legSole(-0.14 + Math.sin(t * 0.25) * 0.05, 0.06 + Math.sin(mv * PI * 4) * 0.13 * Math.sin(mv * PI));
  woundTint(1); showCut(cutMatrixOnLeg()); padOn(1);
  const g = seg(t, SS(68) - 0.3, SS(68) + 0.6);
  aim([0.03, 0.045, lerp(0.47, 0.55, E.inOutCubic(g))], [0, 0.04, 0], 30, lerp(330, 760, E.inOutCubic(g)));
  return {
    veil: 0.0,
    post: ctx => {
      const lab = [['exudation', 'Exudation', 0.72], ['anatomical', 'Anatomical|location', 0.48], ['mechanical', 'Mechanical|stress', 0.86]];
      lab.forEach(([k, l, v], i) => { const t0 = WF(68, k) - 0.15; const p = seg(t, t0, t0 + 0.6) * (1 - seg(t, 201.6, 202.0)); F.gauge(ctx, 260 + i * 300, 640, 105, p, v, l, t); });
    },
  };
}, 'Phase 3 · Secondary dressing');

// 14. OUTRO
add(202.0, END + 1, t => {
  hideAll(); O.pkgRoot.visible = true; legSole(-0.12, 0.06); woundTint(1); O.legYaw.position.set(0.11, 0.02, -0.12); showCut(cutMatrixOnLeg()); padOn(1);
  const ein = E.outExpo(seg(t, 202.0, 203.4));
  O.pkgRoot.rotation.set(PI / 2 - 0.2, lerp(0.9, 0.35, ein) + Math.min(t - 202, 5) * 0.01, 0, 'YXZ'); O.pkgRoot.position.set(-0.075, lerp(-0.1, 0, ein), 0.02);
  shadowCatcher.visible = true; shadowCatcher.position.y = -0.1;
  const pb = E.outCubic(seg(t, 202.0, 207.0));
  aim([0.0, lerp(0.02, 0.06, pb), lerp(0.55, 0.78, pb)], [0, 0.01, 0], 30, 0);
  return {
    post: ctx => {
      const lp = seg(t, 205.3, 206.2);
      if (lp <= 0) return;
      ctx.save();
      ctx.globalAlpha = cl(lp * 2.5) * 0.92; ctx.fillStyle = '#f2f3f4';
      ctx.fillRect(0, 820 + (1 - E.outExpo(lp)) * 260, W, 260);
      ctx.globalAlpha = 1;
      ctx.font = fontStr(700, 96); ctx.textAlign = 'center';
      const y = 945 + (1 - E.outExpo(seg(t, 205.4, 206.2))) * 80;
      ctx.save(); ctx.beginPath(); ctx.rect(0, 840, W, 240); ctx.clip();
      ctx.fillStyle = BLACK; ctx.fillText('NanoEx', 860, y);
      ctx.font = fontStr(500, 30); ctx.fillText('®', 1050, y - 52);
      ctx.font = fontStr(600, 34); ctx.fillStyle = GREY; ctx.textAlign = 'left';
      const y2 = 935 + (1 - E.outExpo(seg(t, 205.65, 206.45))) * 80;
      ctx.fillText('by', 1080, y2 - 6); ctx.fillStyle = RED; ctx.font = fontStr(700, 46); ctx.fillText('AKTISCHICHT', 1126, y2);
      ctx.restore();
      const up = E.outExpo(seg(t, 206.0, 206.9));
      ctx.fillStyle = RED; ctx.fillRect(700, 975, 820 * up, 5);
      ctx.restore();
    },
  };
});

// ---------------- text blocks ----------------
const L = 140; // left column x
const TB = [];
const T = o => (TB.push(o), o);
// stack helper: assign y to blocks in order
// 1
T({ s: 0, a: 0, b: 1, x: L, y: 520, size: 150, w: 700, minT: 0.7, out: 2.42 });
T({ s: 0, a: 1, b: 3, x: L + 6, y: 605, size: 58, w: 500, c: GREY, minT: 0.95, out: 2.5, strip: true, red: [1] });
// 2
T({ s: 1, a: 0, b: 4, x: L, y: 400, size: 68, w: 700, maxW: 760, out: 11.15, red: [1] });
T({ s: 1, a: 4, b: 6, x: L, y: 600, size: 30, w: 500, c: GREY, out: 11.2 });
T({ s: 1, a: 6, b: 7, x: L, y: 675, size: 48, w: 600, out: 11.25, strip: true });
T({ s: 1, a: 7, b: 9, x: L, y: 740, size: 48, w: 600, out: 11.28, strip: true });
T({ s: 1, a: 9, b: 12, x: L, y: 805, size: 48, w: 600, out: 11.31, strip: true, red: [1, 2], c: BLACK, hl: i => (i === 0 ? GREY : null) });
// 3
const act = (k) => (i, t) => { const a = w2[k], b = k < 3 ? w2[k + 1] : SS(3) - 0.4; return t >= a - 0.05 && t < b ? '#D6001C' : t >= b ? '#111214' : null; };
T({ words: 'PROPERTIES', t: 11.75, x: L, y: 330, size: 24, w: 700, c: RED, out: 17.3 });
[[0, 1, 0], [1, 2, 1], [2, 3, 2], [4, 5, 3]].forEach(([a, b, k], i) => T({ s: 2, a, b, x: L, y: 430 + i * 92, size: 70, w: 700, strip: true, out: 17.35 + i * 0.05, hl: act(k), c: '#b7bbc0' }));
T({ s: 3, x: L, y: 430, size: 70, w: 700, maxW: 780, out: 21.2, red: [3, 4, 5] });
// 4 pre-application
T({ s: 4, x: L, y: 215, size: 28, w: 700, c: RED, up: true, out: 58.1 });
for (let k = 0; k < 9; k++) {
  const si = 6 + 2 * k, a0 = SS(si), a1 = k < 8 ? SS(si + 1) : SS(23);
  T({ s: si, x: 210, y: 300 + k * 62, size: 30, w: 500, out: 58.15 + k * 0.03, hl: (i, t) => (t >= a1 ? '#8a8f95' : null) });
}
T({ s: 23, x: L, y: 900, size: 46, w: 700, out: 58.2 });
T({ s: 24, x: L, y: 955, size: 32, w: 500, c: GREY, out: 58.25, red: [3] });
// 5 phase 1
T({ s: 25, x: L + 8, y: 300, size: 30, w: 700, c: RED, up: true, strip: true, out: 63.7 });
T({ s: 26, x: L, y: 780, size: 64, w: 700, maxW: 980, out: 63.75, red: [2] });
// 6 step 1
T({ s: 28, x: L, y: 400, size: 66, w: 700, maxW: 720, out: 73.6, strip: true });
T({ after: TB[TB.length - 1], s: 29, x: L, y: 560, size: 32, w: 500, c: GREY, maxW: 620, lh: 1.35, out: 73.65 });
// 7 step 2
T({ s: 31, x: L, y: 400, size: 66, w: 700, maxW: 760, out: 85.4, strip: true });
T({ after: TB[TB.length - 1], s: 32, x: L, y: 580, size: 32, w: 500, c: GREY, maxW: 620, out: 85.45 });
T({ after: TB[TB.length - 1], s: 33, x: L, y: 640, size: 32, w: 500, c: GREY, maxW: 620, lh: 1.35, out: 85.5, red: [2, 3] });
// 8 step 3
T({ s: 35, x: L, y: 400, size: 66, w: 700, maxW: 760, out: 94.4, strip: true });
T({ after: TB[TB.length - 1], s: 36, x: L, y: 580, size: 32, w: 500, c: GREY, maxW: 620, lh: 1.35, out: 94.45 });
T({ s: 37, a: 0, b: 4, x: L, y: 350, size: 28, w: 700, c: RED, up: true, strip: true, out: 107.9 });
const sub = [[4, 7], [7, 11], [11, 18]];
sub.forEach(([a, b], i) => T({ s: 37, a, b, x: 215, y: 440 + i * 95, size: 40, w: 600, maxW: 620, strip: true, out: 107.95 + i * 0.04, lh: 1.15, hl: (j, t) => { const n = sub[i + 1] ? S[37].w[sub[i + 1][0]][1] : tCare; return t >= n ? '#8a8f95' : null; } }));
T({ s: 38, x: 215, y: 790, size: 40, w: 700, c: RED, out: 108.0 });
T({ s: 39, x: 215, y: 840, size: 32, w: 600, out: 108.05 });
// 8 step 4
T({ s: 41, x: L, y: 400, size: 66, w: 700, maxW: 760, out: 122.9, strip: true });
T({ after: TB[TB.length - 1], s: 42, x: L, y: 580, size: 32, w: 500, c: GREY, maxW: 620, out: 122.95 });
T({ after: TB[TB.length - 1], s: 43, x: L, y: 640, size: 32, w: 500, c: GREY, maxW: 620, lh: 1.35, out: 123.0 });
T({ after: TB[TB.length - 1], s: 44, x: L, y: 740, size: 32, w: 500, c: GREY, maxW: 620, lh: 1.35, out: 123.05 });
// 8 step 5
T({ s: 46, x: L, y: 400, size: 66, w: 700, maxW: 760, out: 135.1, strip: true });
T({ after: TB[TB.length - 1], s: 47, x: L, y: 500, size: 32, w: 500, c: GREY, maxW: 620, out: 135.15 });
T({ after: TB[TB.length - 1], s: 48, x: L, y: 560, size: 32, w: 500, c: GREY, maxW: 620, lh: 1.35, out: 135.2, red: [2, 3] });
T({ after: TB[TB.length - 1], s: 49, x: L, y: 660, size: 32, w: 500, c: GREY, maxW: 620, out: 135.25 });
// 9 text-only
T({ s: 50, a: 0, b: 7, x: 960, y: 330, size: 44, w: 500, c: GREY, align: 'center', out: 143.95 });
T({ s: 50, a: 7, b: 10, x: 960, y: 480, size: 120, w: 800, align: 'center', up: true, strip: true, out: 144.0, red: [0] });
T({ s: 51, x: 960, y: 620, size: 66, w: 700, align: 'center', up: true, strip: true, out: 144.05 });
T({ s: 52, x: 960, y: 720, size: 44, w: 500, c: GREY, align: 'center', strip: true, out: 144.1 });
T({ s: 53, a: 0, b: 4, x: 960, y: 450, size: 76, w: 700, align: 'center', maxW: 1500, out: SS(54) - 0.4 });
T({ s: 53, a: 4, b: 10, x: 960, y: 570, size: 56, w: 600, align: 'center', maxW: 1500, out: SS(54) - 0.35, red: [1, 2, 4, 5], c: GREY });
T({ s: 55, a: 0, b: 6, x: 960, y: 770, size: 50, w: 700, align: 'center', maxW: 1500, out: 156.8, red: [0, 1] });
T({ s: 55, a: 6, b: 11, x: 960, y: 840, size: 40, w: 500, c: GREY, align: 'center', maxW: 1500, out: 156.85 });
// 10 phase 2
T({ s: 56, x: L + 8, y: 300, size: 30, w: 700, c: RED, up: true, strip: true, out: 159.4 });
T({ s: 57, x: L, y: 780, size: 72, w: 700, out: 159.45, strip: true });
// 11 step 6
T({ s: 59, x: L, y: 400, size: 66, w: 700, maxW: 760, out: 174.7, strip: true });
T({ after: TB[TB.length - 1], s: 60, x: L, y: 500, size: 32, w: 500, c: GREY, maxW: 620, lh: 1.35, out: 174.75 });
T({ after: TB[TB.length - 1], s: 61, x: L, y: 610, size: 32, w: 500, c: BLACK, maxW: 620, lh: 1.35, out: 174.8, red: [2, 3, 4] });
T({ after: TB[TB.length - 1], s: 62, x: L, y: 760, size: 32, w: 500, c: GREY, maxW: 620, lh: 1.35, out: 174.85 });
// 12 phase 3
T({ s: 63, x: L + 8, y: 300, size: 30, w: 700, c: RED, up: true, strip: true, out: 179.7 });
T({ s: 64, x: L, y: 780, size: 64, w: 700, maxW: 1000, out: 179.75, strip: true, red: [2, 3] });
// 13a
T({ s: 65, x: L, y: 330, size: 58, w: 700, maxW: 720, out: 187.5, strip: true });
T({ s: 66, a: 0, b: 1, x: L, y: 520, size: 28, w: 600, c: GREY, up: true, out: 187.5 });
[[1, 2], [2, 3], [3, 5]].forEach(([a, b], i) => T({ s: 66, a, b, x: 235, y: 615 + i * 100, size: 46, w: 700, strip: true, out: 187.55 + i * 0.04 }));
// 13b/c
T({ s: 67, a: 0, b: 2, x: L, y: 400, size: 66, w: 700, maxW: 720, out: 194.55, strip: true, red: [0] });
T({ s: 67, a: 2, b: 3, x: L, y: 480, size: 66, w: 700, out: 194.6, strip: true });
T({ s: 67, a: 3, b: 12, x: L, y: 570, size: 34, w: 500, c: GREY, maxW: 620, lh: 1.35, out: 194.65, red: [2, 3] });
T({ s: 68, a: 0, b: 3, x: L, y: 380, size: 58, w: 700, maxW: 900, out: 201.7, strip: true });
// 14
T({ s: 69, a: 0, b: 4, x: 960, y: 170, size: 60, w: 700, align: 'center', out: 205.2, red: [1, 2] });
T({ s: 69, a: 4, b: 8, x: 960, y: 240, size: 44, w: 500, c: GREY, align: 'center', out: 205.25 });

const STEPS = [[1, SS(27), 73.6], [2, SS(30), 85.4], [3, SS(34), 107.9], [4, SS(40), 122.9], [5, SS(45), 135.1], [6, SS(58), 174.7]];
const ICONS = [['lock', WT(66, 1)], ['shield', WT(66, 2)], ['drop', WT(66, 3)]];

const VEIL = [[2.75, 135.45], [159.7, 175.05], [180.0, 202.0]];
function drawOverlayText(ctx, t) {
  globalThis.__t = t;
  let va = 0; VEIL.forEach(([a, b]) => (va = Math.max(va, seg(t, a - 0.2, a + 0.4) * (1 - seg(t, b - 0.4, b + 0.2)))));
  if (va > 0) { const g = ctx.createLinearGradient(0, 0, 1000, 0); g.addColorStop(0, `rgba(232,234,236,${0.78 * va})`); g.addColorStop(0.6, `rgba(232,234,236,${0.5 * va})`); g.addColorStop(1, 'rgba(232,234,236,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1000, H); }
  STEPS.forEach(([n, a, b]) => drawStep(ctx, n, a - 0.05, b));
  TB.forEach(B => drawBlock(ctx, B, t));
  // sub-step numbers (step 3)
  sub.forEach(([a], i) => { const t0 = S[37].w[a][1] - 0.1; const done = sub[i + 1] ? S[37].w[sub[i + 1][0]][1] : tCare; ctx.save(); ctx.globalAlpha = 1 - seg(t, 107.9, 108.3); F.circleBadge(ctx, 166, 426 + i * 95, 22, seg(t, t0, t0 + 0.5), seg(t, done, done + 0.4), String(i + 1), t); ctx.restore(); });
  { const p = seg(t, tCare - 0.15, tCare + 0.4) * (1 - seg(t, 107.9, 108.3)); F.warn(ctx, 166, 800, 26, p, t); }
  ICONS.forEach(([k, t0], i) => { ctx.save(); ctx.globalAlpha = 1 - seg(t, 187.5, 187.9); F.icon(ctx, k, 175, 600 + i * 100, 30, seg(t, t0 - 0.15, t0 + 0.4)); ctx.restore(); });
}

// HUD
function drawHUD(ctx, t, label) {
  const a = seg(t, 22.2, 23.2) * (1 - seg(t, 201.8, 202.4));
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a;
  ctx.font = fontStr(700, 24); ctx.fillStyle = BLACK; ctx.fillText('NanoEx', 60, 72);
  ctx.font = fontStr(500, 13); ctx.fillText('®', 147, 60);
  ctx.fillStyle = RED; ctx.fillRect(170, 54, 3, 24);
  ctx.font = fontStr(500, 20); ctx.fillStyle = GREY; ctx.fillText(label || '', 188, 72);
  const pr = cl(t / 205.6);
  ctx.fillStyle = 'rgba(17,18,20,0.12)'; ctx.fillRect(0, H - 6, W, 6);
  ctx.fillStyle = RED; ctx.fillRect(0, H - 6, W * pr, 6);
  ctx.restore();
}

// ---------------- compositor ----------------
const comp = document.createElement('canvas'); comp.width = W; comp.height = H;
export const out = comp;
const ctx = comp.getContext('2d');
const TD = 0.7;
function drawScene(sc, t, clip) {
  const r = sc.fn(cl(t, sc.a, sc.b - 1e-3)) || {};
  renderer.render(scene, camera);
  ctx.save();
  if (clip) { ctx.beginPath(); clip.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip(); }
  if (r.blur) ctx.filter = `blur(${r.blur}px)`;
  ctx.drawImage(renderer.domElement, 0, 0);
  ctx.filter = 'none';
  if (r.veil) { ctx.fillStyle = `rgba(236,238,240,${r.veil})`; ctx.fillRect(0, 0, W, H); }
  // vignette
  const g = ctx.createRadialGradient(W * 0.6, H * 0.5, H * 0.35, W * 0.5, H * 0.5, H * 1.1);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(40,44,50,0.22)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  r.post && r.post(ctx);
  ctx.restore();
}
export function renderAt(t) {
  let i = SC.findIndex(s => t >= s.a && t < s.b); if (i < 0) i = SC.length - 1;
  const sc = SC[i];
  // transition window around scene start
  const nb = SC[i + 1], pb = SC[i - 1];
  let A0 = null, B0 = null, p = 0;
  if (pb && t < sc.a + TD / 2) { A0 = pb; B0 = sc; p = seg(t, sc.a - TD / 2, sc.a + TD / 2); }
  else if (nb && t > nb.a - TD / 2) { A0 = sc; B0 = nb; p = seg(t, nb.a - TD / 2, nb.a + TD / 2); }
  ctx.clearRect(0, 0, W, H);
  let label = sc.hud;
  if (A0) {
    const e = E.inOutQuart(p), bx = lerp(-420, W + 420, e);
    const left = [[-500, 0], [bx + 220, 0], [bx - 220, H], [-500, H]], right = [[bx + 220, 0], [W + 500, 0], [W + 500, H], [bx - 220, H]];
    drawScene(A0, t, right); drawScene(B0, t, left);
    ctx.save(); ctx.strokeStyle = RED; ctx.lineWidth = 12; ctx.shadowColor = RED; ctx.shadowBlur = 24; ctx.beginPath(); ctx.moveTo(bx + 220, -10); ctx.lineTo(bx - 220, H + 10); ctx.stroke(); ctx.restore();
    label = p < 0.5 ? A0.hud : B0.hud;
  } else drawScene(sc, t);
  drawOverlayText(ctx, t);
  drawHUD(ctx, t, label);
  return comp;
}
