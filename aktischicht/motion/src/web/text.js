// Kinetic typography: word-by-word reveals synced to narration word timings
import { S } from './timing.js';
import { E, seg, cl, RED, BLACK, GREY } from './core.js';

const measureCtx = document.createElement('canvas').getContext('2d');
const fontStr = (w, s) => `${w} ${s}px Poppins`;

// word time helpers
export const WT = (si, wi) => S[si].w[Math.min(wi, S[si].w.length - 1)][1];
export const WF = (si, str) => { const w = S[si].w.find(x => x[0].toLowerCase().includes(str.toLowerCase())); return w ? w[1] : S[si].s; };
export const SS = si => S[si].s, SE = si => S[si].e;

// block: {s, a, b} narrated words, or {words:'text', t, st} custom
// layout: x, y (baseline of first line), size, w(eight), c(olor), maxW, lh, red:[indices], out, minT, up(upper), align
const cache = new Map();
function layout(B) {
  if (cache.has(B)) return cache.get(B);
  let words;
  if (B.words != null) {
    const toks = B.words.split(' ');
    words = toks.map((w, i) => ({ w, t: B.t + i * (B.st ?? 0.09) }));
  } else {
    const src = S[B.s].w.slice(B.a ?? 0, B.b ?? S[B.s].w.length);
    words = src.map(x => ({ w: x[0], t: x[1] }));
  }
  if (B.strip) words.forEach(o => (o.w = o.w.replace(/[.:,]$/, '')));
  if (B.up) words.forEach(o => (o.w = o.w.toUpperCase()));
  measureCtx.font = fontStr(B.w || 600, B.size);
  const space = measureCtx.measureText(' ').width;
  const lines = [[]]; let lw = 0;
  const maxW = B.maxW || 1e9;
  words.forEach((o, i) => {
    o.i = i;
    if (o.w === '|') { lines.push([]); lw = 0; return; }
    o.width = measureCtx.measureText(o.w).width;
    if (lw > 0 && lw + space + o.width > maxW) { lines.push([]); lw = 0; }
    o.x = lw ? lw + space : 0; lw = o.x + o.width;
    lines[lines.length - 1].push(o);
  });
  const L = lines.map(l => ({ words: l, width: l.length ? l[l.length - 1].x + l[l.length - 1].width : 0 }));
  cache.set(B, L);
  return L;
}

export function blockY(B) {
  if (B.after) { const P = B.after; return blockY(P) + layout(P).length * (P.lh || 1.18) * P.size + (B.gap ?? 16) + (B.size - P.size) * 0.2; }
  return B.y;
}
export function drawBlock(ctx, B, t) {
  const L = layout(B);
  if (B.after) B.y = blockY(B);
  const size = B.size, lh = (B.lh || 1.18) * size;
  const out = B.out ?? 1e9;
  if (t > out + 0.8) return;
  ctx.save();
  ctx.font = fontStr(B.w || 600, size);
  ctx.textBaseline = 'alphabetic';
  let n = 0;
  L.forEach((line, li) => {
    const y = B.y + li * lh;
    const x0 = B.align === 'center' ? B.x - line.width / 2 : B.align === 'right' ? B.x - line.width : B.x;
    line.words.forEach(o => {
      const ta = Math.max(B.minT ?? -1e9, o.t - (B.lead ?? 0.1));
      const p = seg(t, ta, ta + (B.dur ?? 0.65));
      if (p <= 0) return;
      const e = E.outExpo(p);
      const q = seg(t, out + n * 0.015, out + n * 0.015 + 0.32);
      n++;
      const dy = (1 - e) * size * 0.95 - E.inCubic(q) * size * 0.9;
      const a = cl(p * 2.2) * (1 - q);
      if (a <= 0) return;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x0 + o.x - size, y - size * 1.05, o.width + size * 2, size * 1.45);
      ctx.clip();
      ctx.globalAlpha = a;
      const isRed = B.red && B.red.includes(o.i);
      ctx.fillStyle = isRed ? RED : B.c || BLACK;
      if (B.hl && B.hl(o.i, t) != null) ctx.fillStyle = B.hl(o.i, t);
      ctx.fillText(o.w, x0 + o.x, y + dy);
      ctx.restore();
    });
  });
  ctx.restore();
}

// "STEP 0n" badge with growing red line
export function drawStep(ctx, n, t0, out, x = 140, y = 230) {
  const p = seg(t0 === null ? 0 : 0, 0, 1);
  const a = seg(globalThis.__t, t0, t0 + 0.6), q = seg(globalThis.__t, out, out + 0.4);
  if (a <= 0 || q >= 1) return;
  const e = E.outBack(a, 2.2), f = 1 - E.inCubic(q);
  ctx.save();
  ctx.globalAlpha = f;
  const s = 76;
  ctx.translate(x + s / 2, y + s / 2);
  ctx.scale(e, e);
  ctx.rotate((1 - E.outExpo(a)) * -0.5);
  ctx.fillStyle = RED;
  roundRect(ctx, -s / 2, -s / 2, s, s, 14); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = fontStr(700, 38); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(n).padStart(2, '0'), 0, 3);
  ctx.restore();
  const lp = E.outExpo(seg(globalThis.__t, t0 + 0.15, t0 + 0.95));
  ctx.save(); ctx.globalAlpha = f;
  ctx.fillStyle = RED; ctx.fillRect(x + s + 22, y + s / 2 - 1.5, 170 * lp, 3);
  ctx.font = fontStr(600, 22); ctx.fillStyle = GREY; ctx.textBaseline = 'alphabetic';
  ctx.globalAlpha = f * cl(lp * 2 - 0.4);
  ctx.fillText('STEP', x + s + 22, y + s / 2 - 14);
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export { fontStr };
