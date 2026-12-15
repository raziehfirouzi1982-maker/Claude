// 2D overlay helpers
import { E, seg, cl, lerp, RED, BLACK, GREY } from './core.js';
import { fontStr, roundRect } from './text.js';

export function brackets(ctx, x, y, r, p, label) {
  if (p <= 0) return;
  const e = E.outBack(cl(p), 1.6), s = r * lerp(1.6, 1, e), L = r * 0.32;
  ctx.save(); ctx.globalAlpha *= cl(p * 2); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 8;
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => {
    ctx.beginPath(); ctx.moveTo(x + a * s, y + b * s - b * L); ctx.lineTo(x + a * s, y + b * s); ctx.lineTo(x + a * s - a * L, y + b * s); ctx.stroke();
  });
  ctx.shadowBlur = 0;
  ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(x - s + 14, y - s - 26, 7, 0, 7); ctx.fill();
  if (label) { ctx.fillStyle = '#fff'; ctx.font = fontStr(600, 20); ctx.fillText(label, x - s + 28, y - s - 19); }
  ctx.restore();
}
export function flash(ctx, a) { if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 1920, 1080); ctx.restore(); }
export function poly(ctx, pts, p, { color = RED, width = 4, dash = null, glow = 0, closed = false, alpha = 1 } = {}) {
  if (p <= 0 || pts.length < 2) return;
  const P = closed ? [...pts, pts[0]] : pts;
  let tot = 0; const d = [0]; for (let i = 1; i < P.length; i++) { tot += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); d.push(tot); }
  const lim = tot * cl(p);
  ctx.save(); ctx.globalAlpha *= alpha; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (dash) ctx.setLineDash(dash);
  if (glow) { ctx.shadowColor = color; ctx.shadowBlur = glow; }
  ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]);
  let end = P[0];
  for (let i = 1; i < P.length; i++) {
    if (d[i] <= lim) { ctx.lineTo(P[i][0], P[i][1]); end = P[i]; }
    else { const f = (lim - d[i - 1]) / (d[i] - d[i - 1]); end = [lerp(P[i - 1][0], P[i][0], f), lerp(P[i - 1][1], P[i][1], f)]; ctx.lineTo(end[0], end[1]); break; }
  }
  ctx.stroke(); ctx.restore();
  return end;
}
export function dot(ctx, x, y, r, color = RED, a = 1, glow = 0) {
  ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = color; if (glow) { ctx.shadowColor = color; ctx.shadowBlur = glow; }
  ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, 7); ctx.fill(); ctx.restore();
}
export function ring(ctx, x, y, r, w, color = RED, a = 1) {
  if (a <= 0 || r <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.restore();
}
// ripple rings from a point, started at t0
export function ripple(ctx, x, y, t, t0, R = 90, n = 3, color = RED) {
  for (let i = 0; i < n; i++) {
    const p = seg(t, t0 + i * 0.16, t0 + i * 0.16 + 0.9);
    if (p <= 0 || p >= 1) continue;
    ring(ctx, x, y, R * E.outCubic(p), 4 * (1 - p) + 1, color, 1 - p);
  }
}
// curved white arrow (like the reference wound illustration)
export function arrow(ctx, x0, y0, x1, y1, bend, p, a = 1, color = '#ffffff') {
  if (p <= 0) return;
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy);
  const cx = mx - (dy / L) * bend, cy = my + (dx / L) * bend;
  const q = (u) => [(1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * cx + u * u * x1, (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * cy + u * u * y1];
  const pe = E.outCubic(cl(p)), N = 30, pts = [];
  for (let i = 0; i <= N; i++) pts.push(q((i / N) * pe));
  ctx.save(); ctx.globalAlpha *= a; ctx.shadowColor = 'rgba(0,0,0,0.25)'; ctx.shadowBlur = 10;
  // tapered body
  for (let i = 1; i < pts.length; i++) {
    ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineWidth = 3 + 13 * (i / N);
    ctx.beginPath(); ctx.moveTo(pts[i - 1][0], pts[i - 1][1]); ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke();
  }
  const [ex, ey] = pts[pts.length - 1], [px, py] = pts[pts.length - 2];
  const ang = Math.atan2(ey - py, ex - px);
  ctx.translate(ex, ey); ctx.rotate(ang); ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(-8, -20); ctx.lineTo(-8, 20); ctx.closePath(); ctx.fill();
  ctx.restore();
}
export function check(ctx, x, y, s, p, color = '#fff', w = 4) {
  if (p <= 0) return;
  poly(ctx, [[x - s * 0.45, y], [x - s * 0.1, y + s * 0.35], [x + s * 0.5, y - s * 0.35]], p, { color, width: w });
}
export function cross(ctx, x, y, s, p, color = RED, w = 6) {
  poly(ctx, [[x - s, y - s], [x + s, y + s]], cl(p * 2), { color, width: w });
  poly(ctx, [[x + s, y - s], [x - s, y + s]], cl(p * 2 - 1), { color, width: w });
}
export function circleBadge(ctx, x, y, r, p, fillP, label, t) {
  if (p <= 0) return;
  const e = E.outBack(cl(p), 2);
  ctx.save(); ctx.translate(x, y); ctx.scale(e, e);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
  ctx.strokeStyle = RED; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke();
  if (fillP > 0) { ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(0, 0, r * E.outBack(cl(fillP), 1.4), 0, 7); ctx.fill(); }
  ctx.fillStyle = fillP > 0.5 ? 'rgba(0,0,0,0)' : RED; ctx.font = fontStr(700, r * 1.05); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (label != null) ctx.fillText(label, 0, r * 0.08);
  ctx.restore();
  if (fillP > 0.3) check(ctx, x, y, r * 0.9, seg(fillP, 0.3, 1), '#fff', 4);
}
export function tag(ctx, x, y, text, p, { size = 24, bg = '#fff', fg = BLACK, accent = RED } = {}) {
  if (p <= 0) return;
  ctx.save(); ctx.font = fontStr(600, size);
  const w = ctx.measureText(text).width + 44, h = size * 1.9;
  const e = E.outExpo(cl(p));
  ctx.globalAlpha *= cl(p * 3);
  ctx.beginPath(); ctx.rect(x, y - h / 2, w * e, h); ctx.clip();
  ctx.shadowColor = 'rgba(0,0,0,0.18)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  ctx.fillStyle = bg; roundRect(ctx, x, y - h / 2, w, h, 8); ctx.fill(); ctx.shadowColor = 'transparent';
  ctx.fillStyle = accent; ctx.fillRect(x, y - h / 2, 6, h);
  ctx.fillStyle = fg; ctx.textBaseline = 'middle'; ctx.fillText(text, x + 24, y + 2);
  ctx.restore();
  return w;
}
export function leader(ctx, x0, y0, x1, y1, p) {
  dot(ctx, x0, y0, 7 * E.outBack(cl(p * 3)), RED, 1);
  ring(ctx, x0, y0, 14 * E.outBack(cl(p * 3)), 2, RED, 0.6);
  poly(ctx, [[x0, y0], [x1, y0 + (y1 - y0)], [x1 + 30, y1]], seg(p, 0.15, 0.7), { color: RED, width: 2.5 });
}
export function warn(ctx, x, y, s, p, t) {
  if (p <= 0) return;
  const e = E.outBack(cl(p), 2.6), sh = Math.sin(t * 38) * 4 * Math.exp(-8 * cl(p * 1.5 - 0.3));
  ctx.save(); ctx.translate(x + sh, y); ctx.scale(e, e);
  ctx.fillStyle = RED; ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 1.05, s * 0.75); ctx.lineTo(-s * 1.05, s * 0.75); ctx.closePath();
  ctx.lineJoin = 'round'; ctx.lineWidth = 8; ctx.strokeStyle = RED; ctx.stroke(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = fontStr(800, s * 1.0); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', 0, s * 0.12);
  ctx.restore();
}
export function gauge(ctx, x, y, r, p, val, label, t) {
  if (p <= 0) return;
  const e = E.outBack(cl(p), 1.6);
  ctx.save(); ctx.translate(x, y); ctx.scale(e, e); ctx.globalAlpha *= cl(p * 2);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#d4d7db'; ctx.lineWidth = 16; ctx.beginPath(); ctx.arc(0, 0, r, Math.PI * 0.8, Math.PI * 2.2); ctx.stroke();
  const v = val * E.spring(seg(p, 0.25, 1.6));
  ctx.strokeStyle = RED; ctx.beginPath(); ctx.arc(0, 0, r, Math.PI * 0.8, Math.PI * (0.8 + 1.4 * v)); ctx.stroke();
  for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.8 + 0.14 * i); ctx.strokeStyle = '#9aa0a6'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * (r - 22), Math.sin(a) * (r - 22)); ctx.lineTo(Math.cos(a) * (r - 32), Math.sin(a) * (r - 32)); ctx.stroke(); }
  const a = Math.PI * (0.8 + 1.4 * v);
  ctx.strokeStyle = BLACK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * (r - 30), Math.sin(a) * (r - 30)); ctx.stroke();
  ctx.fillStyle = BLACK; ctx.beginPath(); ctx.arc(0, 0, 10, 0, 7); ctx.fill();
  ctx.fillStyle = BLACK; ctx.font = fontStr(600, 26); ctx.textAlign = 'center';
  label.split('|').forEach((l, i) => ctx.fillText(l, 0, r * 0.62 + 30 + i * 32));
  ctx.restore();
}
// icon set for badges
export function icon(ctx, kind, x, y, s, p) {
  if (p <= 0) return;
  const e = E.outBack(cl(p), 2.2);
  ctx.save(); ctx.translate(x, y); ctx.scale(e, e);
  ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(0, 0, s, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.fillStyle = '#fff'; ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const k = s * 0.42;
  if (kind === 'lock') { ctx.strokeRect(-k, -k * 0.1, k * 2, k * 1.4); ctx.beginPath(); ctx.arc(0, -k * 0.1, k * 0.7, Math.PI, 0); ctx.stroke(); }
  if (kind === 'shield') { ctx.beginPath(); ctx.moveTo(0, -k * 1.2); ctx.lineTo(k, -k * 0.7); ctx.lineTo(k * 0.85, k * 0.4); ctx.quadraticCurveTo(k * 0.5, k * 1.0, 0, k * 1.25); ctx.quadraticCurveTo(-k * 0.5, k * 1.0, -k * 0.85, k * 0.4); ctx.lineTo(-k, -k * 0.7); ctx.closePath(); ctx.stroke(); }
  if (kind === 'drop') { ctx.beginPath(); ctx.moveTo(0, -k * 1.25); ctx.quadraticCurveTo(k * 1.15, k * 0.2, 0, k * 1.1); ctx.quadraticCurveTo(-k * 1.15, k * 0.2, 0, -k * 1.25); ctx.stroke(); }
  ctx.restore();
}
