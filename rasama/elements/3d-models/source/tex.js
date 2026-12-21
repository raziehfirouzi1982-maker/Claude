// Canvas texture painters for the Rahvar Samaneh Arman kit
import * as THREE from 'three';

export function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
export function tex(c, srgb = true, rep) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  t.needsUpdate = true; return t;
}
// seeded rng
let _s = 12345; export function rnd() { _s = (_s * 16807) % 2147483647; return (_s - 1) / 2147483646; }

// height canvas -> normal map canvas
export function heightToNormal(hc, strength = 2) {
  const w = hc.width, h = hc.height, g = hc.getContext('2d');
  const src = g.getImageData(0, 0, w, h).data;
  const [nc, ng] = mk(w, h); const out = ng.createImageData(w, h);
  const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength;
    let nx = -dx, ny = dy, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const i = (y * w + x) * 4; out.data[i] = (nx * .5 + .5) * 255; out.data[i + 1] = (ny * .5 + .5) * 255; out.data[i + 2] = (nz * .5 + .5) * 255; out.data[i + 3] = 255;
  }
  ng.putImageData(out, 0, 0); return nc;
}

// ---------- LOGO MARK (measured from product photo) ----------
// units: hh = half height of mark. origin = left tip at mid-line. mark spans x 0..6.02, y -1..1
export function logoPieces() {
  const c = 0.886, p = 0.986, s = 0.5; const P = [];
  for (let i = 0; i < 3; i++) {
    const x = i * p;
    // upper piece of "<" (top shifted right)
    P.push({ kind: 'col', i, half: 'u', pts: [[x + s, -1], [x + s + c, -1], [x + c, -0.035], [x, -0.035]] });
    P.push({ kind: 'col', i, half: 'l', pts: [[x, 0.035], [x + c, 0.035], [x + s + c, 1], [x + s, 1]] });
  }
  const rx = 4.66; // ">" top-left x
  P.push({ kind: 'arrow', half: 'u', pts: [[rx, -1], [rx + c, -1], [rx + c + s, -0.035], [rx + s, -0.035]] });
  P.push({ kind: 'arrow', half: 'l', pts: [[rx + s, 0.035], [rx + c + s, 0.035], [rx + c, 1], [rx, 1]] });
  return { pieces: P, sun: { cx: 3.86, cy: 0, rT: 0.82, rO: 0.66, rI: 0.52, n: 14 } };
}
export function sunPath(g, ox, oy, k, sun, rot = 0) {
  const { cx, cy, rT, rO, n } = sun; g.beginPath();
  const N = n * 2;
  for (let j = 0; j <= N * 4; j++) {
    const a = rot + (j / (N * 4)) * Math.PI * 2;
    const ph = ((j / 4) % 2);
    // triangular teeth: radius goes rO -> rT -> rO
    const tt = 1 - Math.abs(((j / (N * 4)) * n * 1 % 1) * 2 - 1);
    const r = rO + (rT - rO) * Math.max(0, (tt - 0.35) / 0.65);
    const X = ox + (cx + Math.cos(a) * r) * k, Y = oy + (cy + Math.sin(a) * r) * k;
    j ? g.lineTo(X, Y) : g.moveTo(X, Y);
  }
  g.closePath();
}
export function drawLogoMark(g, ox, oy, k, color) {
  const L = logoPieces(); g.fillStyle = color;
  for (const pc of L.pieces) { g.beginPath(); pc.pts.forEach(([x, y], j) => j ? g.lineTo(ox + x * k, oy + y * k) : g.moveTo(ox + x * k, oy + y * k)); g.closePath(); g.fill(); }
  // sun: toothed ring
  g.save(); sunPath(g, ox, oy, k, L.sun);
  g.moveTo(ox + (L.sun.cx + L.sun.rI) * k, oy);
  g.arc(ox + L.sun.cx * k, oy, L.sun.rI * k, 0, Math.PI * 2, true);
  g.fill('evenodd'); g.restore();
}
// decal line: "192 ______/‾‾‾‾" in mark units
export function drawDecalLine(g, ox, oy, k, color, lw, xLeft) {
  g.strokeStyle = color; g.lineWidth = lw * k; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(ox + xLeft * k, oy + 1.73 * k);
  g.lineTo(ox - 1.30 * k, oy + 1.73 * k);
  g.quadraticCurveTo(ox - 1.05 * k, oy + 1.73 * k, ox - 0.95 * k, oy + 1.5 * k);
  g.lineTo(ox - 0.02 * k, oy - 1.62 * k);
  g.quadraticCurveTo(ox + 0.08 * k, oy - 1.9 * k, ox + 0.45 * k, oy - 1.9 * k);
  g.lineTo(ox + 5.95 * k, oy - 1.9 * k); g.stroke();
}

// ---------- STATION FRONT (W=3,H=2.7) ----------
export function stationFront(F) {
  const W = 2400, H = 2160; const [c, g] = mk(W, H);
  // powder blue base with fine orange-peel speckle
  g.fillStyle = '#0a72cc'; g.fillRect(0, 0, W, H);
  speckle(g, W, H, 26000, 0.05);
  // decals (black, slightly glossy) : coords measured in W units of the front face
  const u = W; const ink = '#0b0f14';
  const hh = 0.036 * u; // mark half-height (0.072W tall)
  const mx = 0.676 * u, my = (0.806 * 0.907) * u; // mid-left tip (front H = 0.9 W)
  drawLogoMark(g, mx, my, hh, ink);
  drawDecalLine(g, mx, my, hh, ink, 0.2, (0.198 - 0.676) * u / hh);
  // 192 and Wh
  g.fillStyle = ink; g.textBaseline = 'alphabetic'; g.direction = 'ltr';
  g.font = `900 ${0.118 * u}px Vaz`; g.save(); g.translate(0.056 * u, 0.953 * 0.9 * u); g.scale(0.82, 1); g.fillText('192', 0, 0); g.restore();
  g.font = `900 ${0.036 * u}px Vaz`; g.fillText('Wh', 0.128 * u, 0.858 * 0.9 * u - 0.006 * u);
  // wordmark under mark
  g.direction = 'rtl'; g.textAlign = 'center'; g.font = `700 ${0.03 * u}px Vaz`;
  g.fillText('رهوار سامانه آرمان', mx + 2.9 * hh, my + 1.98 * hh);
  return tex(c);
}
export function speckle(g, W, H, n, a) {
  for (let i = 0; i < n; i++) { const v = rnd(); g.fillStyle = v > .5 ? `rgba(255,255,255,${a * rnd()})` : `rgba(0,0,30,${a * rnd()})`; const r = 1 + rnd() * 2.2; g.fillRect(rnd() * W, rnd() * H, r, r); }
}
export function powderBump() {
  const [c, g] = mk(512, 512); g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) { const v = 100 + rnd() * 60; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.arc(rnd() * 512, rnd() * 512, 1 + rnd() * 3, 0, 7); g.fill(); }
  g.filter = 'blur(1.2px)'; g.drawImage(c, 0, 0); g.filter = 'none';
  const t = tex(heightToNormal(c, 1.2), false, [6, 6]); return t;
}

// ---------- SIDE PORT FACES ----------
// right side (port side): width = depth (0.75) , height 2.7  -> canvas 400 x 1440, drawn upright, text rotated
export function stationSideR() {
  const W = 400, H = 1440; const [c, g] = mk(W, H);
  g.fillStyle = '#0a72cc'; g.fillRect(0, 0, W, H); speckle(g, W, H, 5000, 0.05);
  const ink = '#0b0f14'; g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 7;
  const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.stroke(); };
  // USB box (top)
  rr(150, 70, 200, 300, 30);
  g.save(); g.translate(115, 220); g.rotate(-Math.PI / 2); g.font = '700 34px Vaz'; g.textAlign = 'center'; g.fillText('⭠', 0, 0); g.restore();
  g.save(); g.translate(330, 290); g.rotate(-Math.PI / 2); g.font = '800 30px Vaz'; g.textAlign = 'center'; g.fillText('QC 3.0', 0, 0); g.restore();
  g.save(); g.translate(330, 145); g.rotate(-Math.PI / 2); g.font = '800 30px Vaz'; g.textAlign = 'center'; g.fillText('QC 3.0', 0, 0); g.restore();
  // siren icon + moon icon
  icon(g, 'siren', 120, 590, 46); icon(g, 'moon', 120, 700, 42);
  // 12V box with 4 jacks
  rr(160, 790, 190, 380, 34);
  g.save(); g.translate(205, 980); g.rotate(-Math.PI / 2); g.font = '800 31px Vaz'; g.textAlign = 'center'; g.fillText('12VDC max4A', 0, 0); g.restore();
  icon(g, 'bulb', 120, 1100, 40);
  // 15V
  g.save(); g.translate(200, 1300); g.rotate(-Math.PI / 2); g.font = '800 31px Vaz'; g.textAlign = 'center'; g.fillText('15VDC max3A', 0, 0); g.restore();
  icon(g, 'adapter', 120, 1300, 40);
  return tex(c);
}
export function stationSideL() {
  const W = 400, H = 1440; const [c, g] = mk(W, H);
  g.fillStyle = '#0a72cc'; g.fillRect(0, 0, W, H); speckle(g, W, H, 5000, 0.05);
  g.fillStyle = '#0b0f14'; g.save(); g.translate(300, 1180); g.rotate(-Math.PI / 2); g.font = '800 24px Vaz'; g.textAlign = 'center'; g.fillText('5-24V DC', 0, 0); g.fillText('MAX 60W', 0, 30); g.restore();
  return tex(c);
}
function icon(g, k, x, y, s) {
  g.save(); g.translate(x, y); g.lineWidth = 6; g.strokeStyle = g.fillStyle = '#0b0f14';
  if (k === 'siren') { g.beginPath(); g.moveTo(-s * .5, s * .45); g.lineTo(-s * .5, -s * .1); g.arc(0, -s * .1, s * .5, Math.PI, 0); g.lineTo(s * .5, s * .45); g.closePath(); g.fill(); g.fillRect(-s * .7, s * .45, s * 1.4, s * .2);
    for (const a of [-2.5, -1.57, -0.64]) { g.beginPath(); g.moveTo(Math.cos(a) * s * .8, -s * .1 + Math.sin(a) * s * .8); g.lineTo(Math.cos(a) * s * 1.05, -s * .1 + Math.sin(a) * s * 1.05); g.stroke(); } }
  if (k === 'moon') { g.beginPath(); g.arc(0, 0, s * .55, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(s * .28, -s * .2, s * .45, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; g.beginPath(); g.arc(-s * .2, s * .55, s * .22, 0, 7); g.fill(); }
  if (k === 'bulb') { g.beginPath(); g.arc(0, 0, s * .4, 0, 7); g.stroke(); g.fillRect(-s * .15, s * .38, s * .3, s * .25); for (let a = 0; a < 6.3; a += 1.05) { g.beginPath(); g.moveTo(Math.cos(a) * s * .62, Math.sin(a) * s * .62); g.lineTo(Math.cos(a) * s * .85, Math.sin(a) * s * .85); g.stroke(); } }
  if (k === 'adapter') { g.fillRect(-s * .3, -s * .3, s * .6, s * .6); g.fillRect(-s * .2, s * .3, s * .1, s * .3); g.fillRect(s * .1, s * .3, s * .1, s * .3); g.beginPath(); g.moveTo(0, -s * .3); g.bezierCurveTo(0, -s, s * .8, -s * .6, s * .5, -s * 1.1); g.stroke(); }
  g.restore();
}

// ---------- SOLAR CELLS (one half panel: 3 cols x 2 rows) ----------
export function solarHalf(Wu = 3.2, Hu = 2.7) {
  const S = 520; const W = Math.round(Wu * S), H = Math.round(Hu * S); const [c, g] = mk(W, H);
  // white backsheet
  g.fillStyle = '#eceeef'; g.fillRect(0, 0, W, H);
  const m = 0.16 * S, gap = 0.035 * S; const cw = (W - 2 * m - 2 * gap) / 3, ch = (H - 2 * m - gap) / 2, ch2 = ch * 0.2;
  for (let r = 0; r < 2; r++) for (let q = 0; q < 3; q++) {
    const x = m + q * (cw + gap), y = m + r * (ch + gap); const cf = cw * 0.17;
    g.save(); g.beginPath(); g.moveTo(x + cf, y); g.lineTo(x + cw - cf, y); g.lineTo(x + cw, y + cf); g.lineTo(x + cw, y + ch - cf); g.lineTo(x + cw - cf, y + ch); g.lineTo(x + cf, y + ch); g.lineTo(x, y + ch - cf); g.lineTo(x, y + cf); g.closePath(); g.clip();
    const gr = g.createLinearGradient(x, y, x + cw, y + ch); gr.addColorStop(0, '#14161c'); gr.addColorStop(.5, '#1d2029'); gr.addColorStop(1, '#121419'); g.fillStyle = gr; g.fillRect(x, y, cw, ch);
    // fine fingers (horizontal, faint)
    g.fillStyle = 'rgba(160,165,175,0.10)'; for (let yy = y + 3; yy < y + ch; yy += 5) g.fillRect(x, yy, cw, 1);
    // vertical bus ribbons (white)
    g.fillStyle = 'rgba(228,230,233,0.92)'; const nb = 6; for (let b = 0; b < nb; b++) { const bx = x + cw * (b + 0.5) / nb; g.fillRect(bx - 2.2, y, 4.4, ch); }
    g.restore();
  }
  // horizontal tabbing ribbons across row centers
  g.fillStyle = 'rgba(235,236,238,0.95)';
  for (let r = 0; r < 2; r++) { const y = m + r * (ch + gap); g.fillRect(m, y + ch * 0.33 - 3, W - 2 * m, 6); g.fillRect(m, y + ch * 0.67 - 3, W - 2 * m, 6); }
  return tex(c);
}
export function hammerBump() {
  const [c, g] = mk(512, 512); g.fillStyle = '#7a7a7a'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1600; i++) { const x = rnd() * 512, y = rnd() * 512, r = 4 + rnd() * 9; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(170,170,170,.9)'); gr.addColorStop(1, 'rgba(110,110,110,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  return tex(heightToNormal(c, 1.6), false, [3, 3]);
}

// ---------- FABRIC (black mesh-ish nylon) ----------
export function fabricMaps() {
  const S = 256; const [c, g] = mk(S, S);
  g.fillStyle = '#6a6a6a'; g.fillRect(0, 0, S, S);
  // diamond weave grid
  const st = 8; for (let y = 0; y < S; y += st) for (let x = 0; x < S; x += st) {
    const ox = (y / st) % 2 ? st / 2 : 0; const gr = g.createRadialGradient(x + ox, y, 0, x + ox, y, st * .62); gr.addColorStop(0, '#d0d0d0'); gr.addColorStop(1, '#505050'); g.fillStyle = gr; g.beginPath(); g.ellipse(x + ox, y, st * .55, st * .4, 0, 0, 7); g.fill();
  }
  const normal = tex(heightToNormal(c, 2.2), false, [1, 1]);
  const [cc, cg] = mk(S, S); cg.fillStyle = '#141416'; cg.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += st) for (let x = 0; x < S; x += st) { const ox = (y / st) % 2 ? st / 2 : 0; cg.fillStyle = 'rgba(70,72,78,.35)'; cg.beginPath(); cg.ellipse(x + ox, y, st * .3, st * .2, 0, 0, 7); cg.fill(); }
  const color = tex(cc, true, [1, 1]);
  return { normal, color };
}
export function blueNylon() {
  const S = 256; const [c, g] = mk(S, S); g.fillStyle = '#7f7f7f'; g.fillRect(0, 0, S, S);
  for (let y = 0; y < S; y += 3) { g.fillStyle = y % 6 ? '#8a8a8a' : '#707070'; g.fillRect(0, y, S, 1.5); }
  for (let x = 0; x < S; x += 3) { g.fillStyle = 'rgba(100,100,100,.5)'; g.fillRect(x, 0, 1, S); }
  return tex(heightToNormal(c, 1.2), false, [1, 1]);
}
// big bag flap print: blue nylon with silver "برق همیشه همراه" + logo + line
export function flapPrint(F) {
  const W = 2048, H = 554; const [c, g] = mk(W, H);
  g.fillStyle = '#1446c4'; g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 4) { g.fillStyle = 'rgba(0,0,40,0.06)'; g.fillRect(0, y, W, 2); }
  const silver = '#e3e7ec';
  const k = 30; const mx = 1290, my = 250;
  g.strokeStyle = silver; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(420, 420); g.lineTo(1170, 420); g.quadraticCurveTo(1185, 420, 1192, 405); g.lineTo(1240, 215); g.quadraticCurveTo(1246, 196, 1268, 196); g.lineTo(1480, 196); g.stroke();
  drawLogoMark(g, mx, my, k, silver);
  g.fillStyle = silver; g.direction = 'rtl'; g.textAlign = 'center'; g.font = `700 ${34}px Vaz`; g.fillText('رهوار سامانه آرمان', mx + 2.95 * k, my + 2.75 * k);
  g.font = `700 112px Nastaliq`; g.textAlign = 'center'; g.fillText('برق همیشه همراه', 800, 330);
  return tex(c);
}

// ---------- KRAFT + BUBBLE + TAPE ----------
export function kraft() {
  const S = 1024; const [c, g] = mk(S, S); g.fillStyle = '#c29a6e'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 26000; i++) { const v = rnd(); g.fillStyle = v > .5 ? `rgba(240,210,170,${.12 * rnd()})` : `rgba(90,60,30,${.12 * rnd()})`; g.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 9, 1 + rnd() * 1.5); }
  // corrugation faint stripes
  return tex(c, true, [1, 1]);
}
export function bubbleMaps() {
  const S = 512; const [c, g] = mk(S, S); g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
  const st = 32; const rr = 12.5;
  for (let row = -1; row < S / (st * .866) + 1; row++) for (let q = -1; q < S / st + 1; q++) {
    const x = q * st + (row % 2 ? st / 2 : 0), y = row * st * .866;
    for (const [dx, dy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) { const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rr); gr.addColorStop(0, '#fff'); gr.addColorStop(.7, '#cfcfcf'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.beginPath(); g.arc(x + dx, y + dy, rr, 0, 7); g.fill(); }
  }
  const normal = tex(heightToNormal(c, 5), false, [1, 1]);
  const [ac, ag] = mk(S, S); ag.fillStyle = '#4a4a4a'; ag.fillRect(0, 0, S, S);
  for (let row = -1; row < S / (st * .866) + 1; row++) for (let q = -1; q < S / st + 1; q++) {
    const x = q * st + (row % 2 ? st / 2 : 0), y = row * st * .866;
    for (const [dx, dy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) { ag.fillStyle = '#6e6e6e'; ag.beginPath(); ag.arc(x + dx, y + dy, rr, 0, 7); ag.fill(); ag.strokeStyle = '#e6e6e6'; ag.lineWidth = 2.5; ag.beginPath(); ag.arc(x + dx, y + dy, rr - 1, 0, 7); ag.stroke(); ag.fillStyle = '#f0f0f0'; ag.beginPath(); ag.arc(x + dx - 4, y + dy - 4, 3, 0, 7); ag.fill(); }
  }
  const alpha = tex(ac, false, [1, 1]);
  return { normal, alpha };
}
function glassIcon(g, x, y, s, col) {
  g.save(); g.translate(x, y); g.fillStyle = col;
  g.beginPath(); g.moveTo(-s * .42, -s * .6); g.lineTo(s * .42, -s * .6); g.quadraticCurveTo(s * .42, s * .05, 0, s * .12); g.quadraticCurveTo(-s * .42, s * .05, -s * .42, -s * .6); g.fill();
  g.fillRect(-s * .05, s * .1, s * .1, s * .38); g.fillRect(-s * .3, s * .46, s * .6, s * .09);
  g.strokeStyle = '#d4153d'; g.lineWidth = s * .07; g.beginPath(); g.moveTo(s * .05, -s * .6); g.lineTo(-s * .08, -s * .38); g.lineTo(s * .1, -s * .25); g.lineTo(0, -s * .1); g.stroke();
  g.restore();
}
export function fragileTape() {
  const W = 2400, H = 300; const [c, g] = mk(W, H);
  g.fillStyle = '#d6164a'; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(0, 0, W, 6); g.fillRect(0, H - 6, W, 6);
  const unit = 1200;
  for (let u = 0; u < 2; u++) {
    const o = u * unit; const wcol = '#ffffff';
    glassIcon(g, o + 70, 150, 120, wcol);
    g.fillStyle = wcol; g.direction = 'ltr'; g.textAlign = 'left'; g.font = '900 86px Vaz'; g.fillText('FRAGILE', o + 150, 150);
    g.font = '800 40px Vaz'; g.fillText('HANDLE WITH CARE', o + 152, 205);
    glassIcon(g, o + 620, 150, 120, wcol);
    g.direction = 'rtl'; g.textAlign = 'center'; g.font = '900 98px Vaz'; g.fillText('شکستنی', o + 880, 150);
    g.font = '700 44px Vaz'; g.fillText('با احتیاط حمل شود', o + 880, 214);
    g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(o + 1150, 30, 4, 240);
  }
  return tex(c, true);
}
// zipper teeth strip
export function zipperTex() {
  const [c, g] = mk(256, 32); g.fillStyle = '#0d0d0f'; g.fillRect(0, 0, 256, 32);
  for (let x = 0; x < 256; x += 8) { g.fillStyle = '#2a2b30'; g.fillRect(x, 8, 5, 8); g.fillRect(x + 4, 16, 5, 8); }
  return tex(c, true, [40, 1]);
}
export function webbing() {
  const [c, g] = mk(64, 256); g.fillStyle = '#121214'; g.fillRect(0, 0, 64, 256);
  for (let y = 0; y < 256; y += 3) { g.fillStyle = 'rgba(60,60,66,.5)'; g.fillRect(0, y, 64, 1); }
  g.fillStyle = 'rgba(70,70,76,.6)'; g.fillRect(4, 0, 2, 256); g.fillRect(58, 0, 2, 256);
  return tex(c, true, [1, 4]);
}

export function specLabel() {
  const [c, g] = mk(500, 310); g.fillStyle = '#f4f4f1'; g.fillRect(0, 0, 500, 310);
  g.fillStyle = '#0a72cc'; g.fillRect(0, 0, 500, 62); g.fillStyle = '#fff'; g.font = '900 34px Vaz'; g.textAlign = 'center'; g.direction = 'ltr'; g.fillText('SOLAR MODULE', 250, 44);
  g.fillStyle = '#9aa0a6'; for (let i = 0; i < 6; i++) { g.fillRect(36, 92 + i * 30, 170 + (i * 53) % 90, 9); g.fillRect(300, 92 + i * 30, 120 + (i * 37) % 60, 9); }
  g.strokeStyle = '#c9ccd0'; g.lineWidth = 3; g.strokeRect(4, 4, 492, 302);
  return tex(c);
}

// ---------- woven canvas (برزنت) ----------
export function canvasMaps(base = [46, 46, 47], pitch = 8, S = 512) {
  const [hc, hg] = mk(S, S); const [cc, cg] = mk(S, S);
  const n = S / pitch;
  hg.fillStyle = '#000'; hg.fillRect(0, 0, S, S);
  cg.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`; cg.fillRect(0, 0, S, S);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = i * pitch, y = j * pitch, over = (i + j) % 2 === 0;
    // thread lobe: elongated along the visible thread direction
    const gr = over ? hg.createLinearGradient(x, y, x, y + pitch) : hg.createLinearGradient(x, y, x + pitch, y);
    gr.addColorStop(0, '#202020'); gr.addColorStop(0.5, '#f0f0f0'); gr.addColorStop(1, '#202020');
    hg.fillStyle = gr; hg.fillRect(x + 0.5, y + 0.5, pitch - 1, pitch - 1);
    const v = (rnd() - 0.5) * 10 + (over ? 6 : -4);
    cg.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${Math.abs(v) / 255 * 2.2})`; cg.fillRect(x, y, pitch, pitch);
  }
  // low-frequency wrinkle/heather noise
  for (let k = 0; k < 160; k++) { const x = rnd() * S, y = rnd() * S, r = 20 + rnd() * 70; const g2 = cg.createRadialGradient(x, y, 0, x, y, r); const a = 0.035 * rnd(); g2.addColorStop(0, `rgba(${rnd() > .5 ? '255,255,255' : '0,0,0'},${a})`); g2.addColorStop(1, 'rgba(0,0,0,0)'); cg.fillStyle = g2; cg.fillRect(x - r, y - r, 2 * r, 2 * r); }
  return { color: tex(cc, true, [1, 1]), normal: tex(heightToNormal(hc, 3.0), false, [1, 1]) };
}
export function wrinkleNormal() {
  const S = 512; const [c, g] = mk(S, S); g.fillStyle = '#808080'; g.fillRect(0, 0, S, S);
  for (let k = 0; k < 60; k++) { const x = rnd() * S, y = rnd() * S, len = 60 + rnd() * 160, a = rnd() * Math.PI; g.save(); g.translate(x, y); g.rotate(a); const gr = g.createLinearGradient(0, -14, 0, 14); const v = rnd() > .5 ? 150 : 105; gr.addColorStop(0, 'rgba(128,128,128,0)'); gr.addColorStop(0.5, `rgba(${v},${v},${v},0.8)`); gr.addColorStop(1, 'rgba(128,128,128,0)'); g.fillStyle = gr; g.fillRect(-len / 2, -14, len, 28); g.restore(); }
  g.filter = 'blur(6px)'; g.drawImage(c, 0, 0); g.filter = 'none';
  return tex(heightToNormal(c, 1.4), false, [1, 1]);
}
