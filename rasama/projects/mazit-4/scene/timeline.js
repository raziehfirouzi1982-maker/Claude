import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
let S, rig, holo, ghost, cartHolo, dimArrows, bars, arrow, sparks, barsG;
const TEAL = '#2EC4B6', GOLD = '#E9B44C';
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const L = (a, b, p) => a + (b - a) * p;
const smr = p => p * p * p * (p * (p * 6 - 15) + 10);         // smootherstep
const seg = (t, a, b, f = smr) => f(cl((t - a) / (b - a)));
const D2R = Math.PI / 180;

// ---------- monotone cubic (Fritsch–Carlson): C1-continuous, no overshoot, starts/ends at rest ----------
function mono(ts, ys, t) {
  const n = ts.length; if (n === 1 || t <= ts[0]) return ys[0]; if (t >= ts[n - 1]) return ys[n - 1];
  const d = [], m = new Array(n).fill(0);
  for (let k = 0; k < n - 1; k++) d[k] = (ys[k + 1] - ys[k]) / (ts[k + 1] - ts[k]);
  for (let k = 1; k < n - 1; k++) m[k] = d[k - 1] * d[k] <= 0 ? 0 : (d[k - 1] + d[k]) / 2;
  for (let k = 0; k < n - 1; k++) { if (d[k] === 0) { m[k] = 0; m[k + 1] = 0; continue; } const a = m[k] / d[k], b = m[k + 1] / d[k], s = a * a + b * b; if (s > 9) { const tau = 3 / Math.sqrt(s); m[k] = tau * a * d[k]; m[k + 1] = tau * b * d[k]; } }
  let i = 0; while (t > ts[i + 1]) i++;
  const h = ts[i + 1] - ts[i], u = (t - ts[i]) / h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * ys[i + 1] + (u3 - u2) * h * m[i + 1];
}
function track(keys, t) {
  const ts = keys.map(k => k[0]); const o = {};
  for (const name in keys[0][1]) {
    const v0 = keys[0][1][name];
    if (Array.isArray(v0)) o[name] = v0.map((_, j) => mono(ts, keys.map(k => k[1][name][j]), t));
    else o[name] = mono(ts, keys.map(k => k[1][name]), t);
  }
  return o;
}

// ---------- helpers ----------
function edgeBox(w, h, d, color, rad = 0.025, fillOp = 0.1) {
  const g = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1, toneMapped: false });
  const add = (len, axis, x, y, z) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, len, 8), m); if (axis === 'x') c.rotation.z = Math.PI / 2; if (axis === 'z') c.rotation.x = Math.PI / 2; c.position.set(x, y, z); g.add(c); };
  for (const y of [-h / 2, h / 2]) for (const z of [-d / 2, d / 2]) add(w, 'x', 0, y, z);
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) add(h, 'y', x, 0, z);
  for (const x of [-w / 2, w / 2]) for (const y of [-h / 2, h / 2]) add(d, 'z', x, y, 0);
  for (const x of [-w / 2, w / 2]) for (const y of [-h / 2, h / 2]) for (const z of [-d / 2, d / 2]) { const s = new THREE.Mesh(new THREE.SphereGeometry(rad * 1.8, 10, 6), m); s.position.set(x, y, z); g.add(s); }
  const fm = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: fillOp, depthWrite: false, toneMapped: false });
  g.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), fm));
  g.userData = { m, fm, fillOp }; return g;
}
function setOp(g, o) { g.visible = o > 0.003; g.userData.m.opacity = o; g.userData.fm.opacity = g.userData.fillOp * o; }
function arrowLine(color, rad = 0.04) {
  const g = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color, transparent: true, toneMapped: false });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, 1, 8), m); g.add(shaft);
  const h1 = new THREE.Mesh(new THREE.ConeGeometry(rad * 3.2, rad * 7, 12), m); g.add(h1);
  const h2 = new THREE.Mesh(new THREE.ConeGeometry(rad * 3.2, rad * 7, 12), m); h2.rotation.z = Math.PI; g.add(h2);
  g.userData = { set: (L2, op) => { shaft.scale.y = Math.max(0.001, L2 - rad * 12); h1.position.y = L2 / 2 - rad * 3.5; h2.position.y = -L2 / 2 + rad * 3.5; m.opacity = op; g.visible = op > 0.01 && L2 > 0.02; } };
  return g;
}
function starTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,250,230,1)'); gr.addColorStop(.15, 'rgba(255,220,140,.8)'); gr.addColorStop(1, 'rgba(255,200,100,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(255,245,220,.9)'; g.beginPath(); g.moveTo(64, 0); g.lineTo(70, 58); g.lineTo(128, 64); g.lineTo(70, 70); g.lineTo(64, 128); g.lineTo(58, 70); g.lineTo(0, 64); g.lineTo(58, 58); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let rs = 7; const R = () => { rs = (rs * 16807) % 2147483647; return (rs - 1) / 2147483646; };

// ---------- layout ----------
const BB0 = { p: [-1.75, 0, 1.1], ry: 0.28 }, SB0 = { p: [2.15, 0, -1.6], ry: -0.32 };
const FAR = -52;   // depth inside the fog: things arrive from / leave to here, never popping
// a point far behind p, straight along the camera's view direction for azimuth az, so arrivals stay inside the frame
// Once the camera is solved, the far point lies on the camera ray through p (as seen at time tk): the object grows out of the fog in place.
const far = (p, tk, dy = 0) => {
  if (camKeys && camKeys.length) { const c = track(camKeys, tk); const a = c.az * D2R, e = c.el * D2R; const cp = [c.tg[0] + Math.sin(a) * Math.cos(e) * c.r, c.tg[1] + Math.sin(e) * c.r, c.tg[2] + Math.cos(a) * Math.cos(e) * c.r];
    const v = [p[0] - cp[0], p[1] + dy - cp[1], p[2] - cp[2]]; const l = Math.hypot(...v); return [p[0] + v[0] / l * 52, p[1] + v[1] / l * 52, p[2] + v[2] / l * 52]; }
  return [p[0], p[1] + dy, p[2] - 52];
};
const LINE = { panel: { p: [-2.35, 1.36, -2.6], ry: 0.55 }, st: { p: [0.2, 0, 1.5], ry: -0.08 }, sb: { p: [2.1, 0, -2.0], ry: -0.25 }, bb: { p: [4.35, 0, -0.5], ry: -0.42 } };

function stationK(t) {
  return track([
    [0, { p: [0, 0.6, 0], r: [0.04, -0.85, 0.02] }],
    [3.2, { p: [0, 0.62, 0], r: [0.02, 0.28, 0] }],
    [6.15, { p: [0, 0.64, 0], r: [0, 0.04, 0] }],
    [7.9, { p: far([0, 0.6, 0], 6.2), r: [0, 0.5, 0] }],
    [16.9, { p: far([SB0.p[0], 4.25, SB0.p[2]], 18.7), r: [0, SB0.ry, 0] }],
    [18.3, { p: [SB0.p[0], 4.25, SB0.p[2]], r: [0, SB0.ry, 0] }],
    [18.75, { p: [SB0.p[0], 4.2, SB0.p[2]], r: [0, SB0.ry, 0] }],
    [19.65, { p: [SB0.p[0], 0.22, SB0.p[2]], r: [0, SB0.ry, 0] }],
    [20.0, { p: [SB0.p[0], 0.22, SB0.p[2]], r: [0, SB0.ry, 0] }],
    [30.9, { p: far([0.2, 3.56, 0.3], 33.0), r: [0, -0.4, 0] }],
    [32.6, { p: [0.2, 3.56, 0.3], r: [0, 0.22, 0] }],
    [34.55, { p: [0.2, 3.56, 0.3], r: [0, 0.2, 0] }],
    [35.25, { p: [0.2, 4.2, 1.0], r: [0, 0.05, 0] }],
    [36.1, { p: LINE.st.p, r: [0, LINE.st.ry, 0] }],
    [42, { p: LINE.st.p, r: [0, LINE.st.ry, 0] }],
  ], t);
}
const foldK = (t) => t < 34.5 ? mono([0, 10.3, 11.25, 34.5], [0, 0, 1, 1], t) : mono([34.5, 35.4, 36.4], [1, 1, 0.5], t);
function rigK(t) {
  return track([
    [0, { p: far([0, 1.32, 0], 7.4), r: [-0.4, 0.3, 0] }],
    [6.3, { p: far([0, 1.32, 0], 7.4), r: [-0.4, 0.3, 0] }],
    [8.1, { p: [0, 1.32, 0], r: [-0.4, 0, 0] }],
    [10.3, { p: [0, 1.32, 0], r: [-0.4, 0, 0] }],
    [11.2, { p: [0, 1.35, 0], r: [-0.18, -0.15, 0] }],
    [12.1, { p: [0, 1.37, 0], r: [0, -0.7, 0] }],
    [15.5, { p: [0, 1.37, 0], r: [0, -0.5, 0] }],
    [16.9, { p: [BB0.p[0], 5.1, BB0.p[2] - 0.1], r: [0, BB0.ry, 0] }],
    [17.25, { p: [BB0.p[0], 5.0, BB0.p[2] - 0.1], r: [0, BB0.ry, 0] }],
    [18.25, { p: [BB0.p[0], 1.6, BB0.p[2] - 0.1], r: [0, BB0.ry, 0] }],
    [18.5, { p: [BB0.p[0], 1.6, BB0.p[2] - 0.1], r: [0, BB0.ry, 0] }],
    [34.6, { p: far(LINE.panel.p, 35.8), r: [0, 0.5, 0] }],
    [36.4, { p: LINE.panel.p, r: [0, LINE.panel.ry, 0] }],
    [42, { p: LINE.panel.p, r: [0, LINE.panel.ry, 0] }],
  ], t);
}
function bbK(t) {
  return track([
    [0, { p: far(BB0.p, 16.4), r: [0.05, BB0.ry, 0] }],
    [15.3, { p: far(BB0.p, 16.4), r: [0.05, BB0.ry, 0] }],
    [16.6, { p: [BB0.p[0], 0.32, BB0.p[2] - 0.4], r: [0.02, BB0.ry, 0] }],
    [17.05, { p: BB0.p, r: [0, BB0.ry, 0] }],
    [21.9, { p: BB0.p, r: [0, BB0.ry, 0] }],
    [34.6, { p: far(LINE.bb.p, 35.8), r: [0.05, -0.4, 0] }],
    [36.3, { p: [LINE.bb.p[0], 0.3, LINE.bb.p[2] - 0.4], r: [0.02, LINE.bb.ry, 0] }],
    [36.75, { p: LINE.bb.p, r: [0, LINE.bb.ry, 0] }],
    [42, { p: LINE.bb.p, r: [0, LINE.bb.ry, 0] }],
  ], t);
}
function sbK(t) {
  return track([
    [0, { p: far(SB0.p, 16.6), r: [0.05, SB0.ry, 0] }],
    [15.5, { p: far(SB0.p, 16.6), r: [0.05, SB0.ry, 0] }],
    [16.8, { p: [SB0.p[0], 0.32, SB0.p[2] - 0.4], r: [0.02, SB0.ry, 0] }],
    [17.25, { p: SB0.p, r: [0, SB0.ry, 0] }],
    [21.9, { p: SB0.p, r: [0, SB0.ry, 0] }],
    [34.8, { p: far(LINE.sb.p, 35.9), r: [0.05, -0.2, 0] }],
    [36.5, { p: [LINE.sb.p[0], 0.3, LINE.sb.p[2] - 0.4], r: [0.02, LINE.sb.ry, 0] }],
    [36.95, { p: LINE.sb.p, r: [0, LINE.sb.ry, 0] }],
    [42, { p: LINE.sb.p, r: [0, LINE.sb.ry, 0] }],
  ], t);
}
function cartonK(t) {
  return track([
    [0, { p: far([0, 0, 0], 25.0), r: [0.04, 0.5, 0], s: 1 }],
    [23.9, { p: far([0, 0, 0], 25.0), r: [0.04, 0.5, 0], s: 1 }],
    [25.3, { p: [0, 0.35, -0.4], r: [0.01, 0.5, 0], s: 1 }],
    [25.85, { p: [0, 0, 0], r: [0, 0.5, 0], s: 1 }],
    [28.6, { p: [0, 0, 0], r: [0, 0.5, 0], s: 1 }],
    [29.4, { p: [0, 0, 0], r: [0, 0.5, 0], s: 0.76 }],
    [30.15, { p: [0, 0, 0], r: [0, 0.5, 0], s: 0.76 }],
    [30.75, { p: [0, 0, 0], r: [0, 0.5, 0], s: 1.045 }],
    [31.25, { p: [0, 0, 0], r: [0, 0.5, 0], s: 1.0 }],
    [34.75, { p: [0, 0, 0], r: [0, 0.5, 0], s: 1.0 }],
    [36.4, { p: far([0, 0, 0], 36.9), r: [0, 0.8, 0], s: 1.0 }],
  ], t);
}
const flapK = (t) => mono([0, 16.95, 17.35, 18.25, 18.75], [0, 0, -0.55, -0.55, 0], t);
const lidK = (t) => mono([0, 18.2, 18.7, 19.6, 20.05], [0, 0, -2.0, -2.0, 0], t);

// ---------- camera: angles by design; distance + target solved so the subjects sit fully inside the safe box ----------
// region [x0,y0,x1,y1] px: titles live above y0, Instagram UI below y1, 70px side margins
const RI = [70, 820, 1010, 1440], RS = [70, 690, 1010, 1440];
const camDesign = [
  { t: 0.0, az: 20, el: 3, roll: 3, fit: ['st'], reg: RI },
  { t: 3.2, az: 10, el: 8, roll: 0, fit: ['st'], reg: RI },
  { t: 6.2, az: 2, el: 7, roll: 0, fit: ['st'], reg: RI },
  { t: 8.2, az: 22, el: 13, roll: 0, fit: ['rig'], reg: RS },
  { t: 10.25, az: 18, el: 10, roll: 0, fit: ['rig'], reg: RS },
  { t: 11.7, az: 14, el: 9, roll: 0, fit: ['rig'], reg: RS, pad: 0.8 },
  { t: 12.6, az: 20, el: 11, roll: 0, fit: ['rig', 'holoOpen'], reg: RS },
  { t: 15.0, az: 16, el: 11, roll: 0, fit: ['rig', 'ghost'], reg: RS },
  { t: 17.25, az: -2, el: 14, roll: 0, fit: ['bb', 'sb', 'rig'], reg: RS },
  { t: 18.7, az: 0, el: 13, roll: 0, fit: ['bb', 'sb', 'st'], reg: RS },
  { t: 20.3, az: 2, el: 11, roll: 0, fit: ['bb', 'sb'], reg: RS },
  { t: 21.9, az: 4, el: 8, roll: 0, fit: ['bb', 'sb'], reg: RS },
  { t: 25.9, az: 18, el: 16, roll: 0, fit: ['carton'], reg: RS },
  { t: 28.4, az: 26, el: 14, roll: 0, fit: ['carton'], reg: RS },
  { t: 31.0, az: 22, el: 14, roll: 0, fit: ['carton', 'arrows'], reg: RS, fitT: 30.9 },
  { t: 33.0, az: 16, el: 10, roll: 0, fit: ['carton', 'st'], reg: RS },
  { t: 34.6, az: 12, el: 9, roll: 0, fit: ['carton', 'st'], reg: RS },
  { t: 36.9, az: 6, el: 14, roll: 0, fit: ['rig', 'st', 'sb', 'bb', 'bars'], reg: RS, fitT: 39.5 },
  { t: 40.3, az: -2, el: 12, roll: 0, fit: ['rig', 'st', 'sb', 'bb', 'bars'], reg: RS, fitT: 39.5 },
  { t: 41.9, az: -5, el: 11, roll: 0, fit: ['rig', 'st', 'sb', 'bb', 'bars'], reg: RS, fitT: 39.5, pad: 1.12 },
];
let camKeys = null;

export async function setup(s) {
  S = s; window.pose = pose; const { scene, objs } = S;
  scene.fog = new THREE.Fog('#eef1f5', 36, 66);
  objs.floor.material.fog = false;
  rig = new THREE.Group(); scene.add(rig); scene.remove(objs.panel); rig.add(objs.panel); objs.panel.visible = true; rig.visible = false;
  holo = edgeBox(6.52, 2.74, 0.4, TEAL, 0.022, 0.09); scene.add(holo);
  ghost = new THREE.Group(); const gm = new THREE.MeshStandardMaterial({ color: '#c8d0da', transparent: true, opacity: 0.35, roughness: 0.4, depthWrite: false });
  gm.map = objs.panel.userData.cellTex.clone(); gm.map.repeat.set(2, 1); gm.map.wrapS = THREE.RepeatWrapping; gm.map.needsUpdate = true;
  const gb = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 2.65), gm); gb.position.z = 0.07; ghost.add(gb); const ge = edgeBox(6.6, 2.75, 0.14, '#6b7a8c', 0.02, 0.0); ghost.add(ge); ghost.userData = { gm, ge }; scene.add(ghost);
  cartHolo = edgeBox(5.5, 3.6, 3.8, TEAL, 0.03, 0.06); scene.add(cartHolo);
  dimArrows = { w: arrowLine(TEAL), h: arrowLine(TEAL), d: arrowLine(TEAL) }; for (const k in dimArrows) scene.add(dimArrows[k]);
  const gold = new THREE.MeshPhysicalMaterial({ color: GOLD, metalness: 1, roughness: 0.22, clearcoat: 0.6 });
  barsG = new THREE.Group(); scene.add(barsG);
  bars = []; for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new RoundedBoxGeometry(1.25, 1, 1.25, 3, 0.08), gold); b.castShadow = true; barsG.add(b); bars.push(b); }
  const ash = new THREE.Shape(); ash.moveTo(0, 0.22); ash.lineTo(3.2, 0.22); ash.lineTo(3.2, 0.6); ash.lineTo(4.2, 0); ash.lineTo(3.2, -0.6); ash.lineTo(3.2, -0.22); ash.lineTo(0, -0.22); ash.closePath();
  arrow = new THREE.Mesh(new THREE.ExtrudeGeometry(ash, { depth: 0.3, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }), gold); arrow.geometry.translate(-2.1, 0, -0.15); arrow.castShadow = true; barsG.add(arrow);
  const N = 90, pos = new Float32Array(N * 3), seeds = []; for (let i = 0; i < N; i++) seeds.push([R(), R(), R(), R()]);
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  sparks = new THREE.Points(sg, new THREE.PointsMaterial({ map: starTex(), size: 0.4, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); sparks.userData.seeds = seeds; scene.add(sparks);
  solveCams();
}

function place(o, st, t, sd, fl = 0) {
  const f = fl ? [Math.sin(t * 0.8 + sd) * 0.05 * fl, Math.sin(t * 1.1 + sd * 2) * 0.07 * fl, Math.cos(t * 0.6 + sd) * 0.04 * fl] : [0, 0, 0];
  o.position.set(st.p[0], st.p[1] + f[1], st.p[2]);
  o.rotation.set(st.r[0] + f[0], st.r[1] + f[2], st.r[2] + f[0] * 0.4);
  o.scale.setScalar(st.s ?? 1);
}
function poseAll(t) {
  const { objs, M } = S;
  const st = objs.station, P = objs.panel, BB = objs.bigbag, SB = objs.smallbag, C = objs.carton;
  st.visible = t < 7.35 || (t > 16.8 && t < 20.0) || t > 30.8;
  rig.visible = (t > 6.2 && t < 18.55) || t > 34.5;
  BB.visible = (t > 15.2 && t < 22.0) || t > 34.5;
  SB.visible = (t > 15.4 && t < 22.0) || t > 34.7;
  C.visible = t > 23.8 && t < 36.5;
  place(st, stationK(t), t, 0.3, t < 7 ? 1 - seg(t, 5.8, 7) : 0);
  place(rig, rigK(t), t, 1.7); place(BB, bbK(t), t, 2.9); place(SB, sbK(t), t, 4.1); place(C, cartonK(t), t, 5.3);
  const f = foldK(t); M.setFold(P, f); const fo = cl(f); P.position.set(1.62 * fo, 0, -0.08 * fo);
  BB.userData.flap.rotation.x = flapK(t);
  SB.userData.lid.rotation.x = lidK(t);
  st.userData.led.emissiveIntensity = 0.85 * seg(t, 0.9, 1.5) + 0.04 * Math.sin(t * 3);
  const ho = seg(t, 12.0, 12.55) * (1 - seg(t, 15.35, 15.9)); setOp(holo, ho);
  holo.position.copy(rig.position); holo.rotation.copy(rig.rotation); holo.scale.set(L(1, 0.505, seg(t, 12.6, 13.5)), 1, 1);
  const go = seg(t, 13.5, 14.2) * (1 - seg(t, 15.3, 15.9)); ghost.visible = go > 0.01; ghost.userData.gm.opacity = 0.35 * go; ghost.userData.ge.userData.m.opacity = go; ghost.userData.ge.userData.fm.opacity = 0;
  ghost.position.set(-1.7, 1.38, -2.7); ghost.rotation.set(0, -0.35, 0);
  const co = seg(t, 28.6, 29.1) * (1 - seg(t, 31.1, 31.7)); setOp(cartHolo, co);
  cartHolo.position.set(0, 3.6 * 0.76 / 2, 0); cartHolo.rotation.set(0, 0.5, 0); cartHolo.scale.setScalar(0.76);
  const da = seg(t, 30.25, 30.95) * (1 - seg(t, 31.5, 32.0)); const cs = C.scale.x;
  const cW = 5.4 * cs, cH = 3.5 * cs, cD = 3.7 * cs, ry = 0.5, cy = Math.cos(ry), sy = Math.sin(ry), off = 0.45;
  { const a = dimArrows.w; a.userData.set(cW * da, da); a.rotation.set(0, ry, Math.PI / 2); a.position.set(sy * (cD / 2 + off), 0.06, cy * (cD / 2 + off)); }
  { const a = dimArrows.h; a.userData.set(cH * da, da); a.rotation.set(0, ry, 0); a.position.set(cy * (cW / 2 + off) + sy * (cD / 2 + off), cH / 2, -sy * (cW / 2 + off) + cy * (cD / 2 + off)); }
  { const a = dimArrows.d; a.userData.set(cD * da, da); a.rotation.set(Math.PI / 2, 0, -ry); a.position.set(cy * (cW / 2 + off), 0.06, -sy * (cW / 2 + off)); }
  const bh = [2.6, 3.8, 5.1];
  bars.forEach((b, i) => { const p = mono([0, 37.05 + i * 0.25, 37.95 + i * 0.25, 38.25 + i * 0.25], [0, 0, 1.04, 1], t); const h = Math.max(0.001, bh[i] * p); b.visible = p > 0.002; b.scale.set(1, h, 1); b.position.set(-2.5 + i * 2.5, h / 2, -7.0); });
  const ap = mono([0, 38.2, 38.95, 39.25], [0, 0, 1.03, 1], t); arrow.visible = ap > 0.002; arrow.position.set(L(-2.0, 0.0, ap), L(2.8, 4.9, ap), -6.6); arrow.rotation.set(0, 0, 0.4); arrow.scale.setScalar(Math.max(0.001, ap) * 0.85);
  barsG.visible = t > 36.5;
  { const pa = sparks.geometry.attributes.position, sd = sparks.userData.seeds; const so = seg(t, 32.8, 33.3) * (1 - seg(t, 34.4, 35.0)) + seg(t, 38.3, 38.8) * (1 - seg(t, 40.2, 40.7));
    const base = t < 36 ? [0.2, 3.5, 0.3] : [0.0, 2.2, -5.5]; const rad = t < 36 ? 2.9 : 4.6;
    sd.forEach((s, i) => { const tt = t * (0.18 + s[3] * 0.2) + s[0] * 10; const a = s[0] * 6.28 + t * 0.3 * (s[1] - .5); pa.setXYZ(i, base[0] + Math.cos(a) * rad * (0.4 + s[1] * 0.8), base[1] + (tt % 1) * 3.0 - 0.3, base[2] + Math.sin(a) * rad * (0.4 + s[2]) * 0.6); });
    pa.needsUpdate = true; sparks.material.opacity = so * (0.8 + 0.2 * Math.sin(t * 9)); sparks.visible = so > 0.01; }
}

// ---------- framing solver ----------
const _b = new THREE.Box3(), _v = new THREE.Vector3();
function subjectBox(names) {
  const { objs } = S; const box = new THREE.Box3();
  const add = (o) => { o.updateMatrixWorld(true); _b.makeEmpty(); o.traverse(m => { if (m.isMesh && m.visible !== false && m.geometry) { m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld); _b.union(bb); } }); if (!_b.isEmpty()) box.union(_b); };
  for (const n of names) {
    if (n === 'st') add(objs.station); else if (n === 'rig') add(objs.panel); else if (n === 'bb') add(objs.bigbag); else if (n === 'sb') add(objs.smallbag); else if (n === 'carton') add(objs.carton);
    else if (n === 'holoOpen') { const s = holo.scale.x; holo.scale.x = 1; holo.updateMatrixWorld(true); add(holo); holo.scale.x = s; }
    else if (n === 'ghost') add(ghost);
    else if (n === 'arrows') { for (const k of ['w', 'h', 'd']) add(dimArrows[k]); }
    else if (n === 'bars') add(barsG);
  }
  return box;
}
function camFrom(tg, az, el, r, roll, fov) {
  const { camera } = S; const a = az * D2R, e = el * D2R;
  const pos = new THREE.Vector3(tg.x + Math.sin(a) * Math.cos(e) * r, tg.y + Math.sin(e) * r, tg.z + Math.cos(a) * Math.cos(e) * r);
  camera.position.copy(pos); camera.fov = fov; camera.aspect = 1080 / 1920; camera.updateProjectionMatrix();
  const fwd = tg.clone().sub(pos).normalize(); const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize(); const up0 = new THREE.Vector3().crossVectors(right, fwd);
  const rl = (roll || 0) * D2R; camera.up.copy(up0.clone().multiplyScalar(Math.cos(rl)).add(right.clone().multiplyScalar(Math.sin(rl)))); camera.lookAt(tg); camera.updateMatrixWorld(true);
  return { right, up: camera.up.clone() };
}
function projBox(box) {
  const { camera } = S; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let i = 0; i < 8; i++) { _v.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(camera); const px = (_v.x + 1) / 2 * 1080, py = (1 - _v.y) / 2 * 1920; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); }
  return [x0, y0, x1, y1];
}
function solveCams() {
  const keys = []; window.FIT = [];
  for (const k of camDesign) {
    poseAll(k.fitT ?? k.t); const box = subjectBox(k.fit);
    const [rx0, ry0, rx1, ry1] = k.reg; const pad = k.pad ?? 1; const fov = 30;
    let tg = box.getCenter(new THREE.Vector3()), r = 20;
    for (let it = 0; it < 60; it++) {
      const { right, up } = camFrom(tg, k.az, k.el, r, k.roll, fov); const [x0, y0, x1, y1] = projBox(box);
      const sc = Math.max((x1 - x0) / (rx1 - rx0), (y1 - y0) / (ry1 - ry0)) / pad;
      const dx = ((x0 + x1) / 2 - (rx0 + rx1) / 2), dy = ((y0 + y1) / 2 - (ry0 + ry1) / 2);
      const wpp = 2 * r * Math.tan(fov / 2 * D2R) / 1920;
      tg.addScaledVector(right, dx * wpp * 0.7); tg.addScaledVector(up, -dy * wpp * 0.7);
      r = r * (0.6 + 0.4 * sc);
    }
    camFrom(tg, k.az, k.el, r, k.roll, fov); window.FIT.push([k.t, projBox(box).map(Math.round), +r.toFixed(2)]);
    keys.push([k.t, { tg: [tg.x, tg.y, tg.z], az: k.az, el: k.el, r, roll: k.roll, fov }]);
  }
  camKeys = keys;
}

export function renderAt(t) {
  const { camera, renderer, scene, lights } = S;
  poseAll(t);
  const sw = lights.sweep; sw.intensity = 0;
  if (t > 8.0 && t < 10.4) { const p = seg(t, 8.1, 10.3); sw.position.set(L(-4.5, 4.5, p), 3.2, 3.2); sw.intensity = 50 * Math.sin(p * Math.PI); sw.color.set('#ffffff'); }
  if (t > 26.0 && t < 28.6) { const p = seg(t, 26.1, 28.5); sw.position.set(L(-5, 6, p), 4.5, 5.5); sw.intensity = 60 * Math.sin(p * Math.PI); sw.color.set('#ffffff'); }
  if (t > 32.8 && t < 34.8) { const p = seg(t, 32.85, 34.7); sw.position.set(L(-4, 4, p), 6, 3.5); sw.intensity = 80 * Math.sin(p * Math.PI); sw.color.set('#ffd27a'); }
  if (t > 38.2 && t < 40.6) { const p = seg(t, 38.3, 40.5); sw.position.set(L(-3, 5, p), 6, -1); sw.intensity = 100 * Math.sin(p * Math.PI); sw.color.set('#ffd27a'); }
  let c = track(camKeys, t);
  scene.fog.near = c.r + 6; scene.fog.far = c.r + 40;
  camFrom(new THREE.Vector3(...c.tg), c.az, c.el, c.r, c.roll, c.fov);
  lights.key.target.position.set(c.tg[0], 0, c.tg[2]); lights.key.position.set(c.tg[0] - 6, 14, c.tg[2] + 9);
  renderer.render(scene, camera);
}

export function pose(name, az = 25, el = 12, r = 12, ty = 1.5, extra) {
  const { objs, camera, renderer, scene } = S;
  poseAll(-1); for (const k of ['station', 'bigbag', 'smallbag', 'carton']) objs[k].visible = false; rig.visible = false; barsG.visible = false;
  const o = name === 'panel' ? rig : objs[name]; o.visible = true; o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1);
  if (extra) extra(o, S);
  const a = az * Math.PI / 180, e = el * Math.PI / 180;
  camera.position.set(Math.sin(a) * Math.cos(e) * r, ty + Math.sin(e) * r, Math.cos(a) * Math.cos(e) * r);
  camera.up.set(0, 1, 0); camera.lookAt(0, ty, 0); renderer.render(scene, camera);
}
