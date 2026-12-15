// NanoEx motion — core utilities
export const W = 1920, H = 1080, FPS = 30;
export const RED = '#D6001C', BLACK = '#111214', GREY = '#5d6166', LIGHT = '#9aa0a6';
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const seg = (t, a, b) => cl((t - a) / (b - a));
export const lerp = (a, b, x) => a + (b - a) * x;
export const mix3 = (a, b, x) => [lerp(a[0], b[0], x), lerp(a[1], b[1], x), lerp(a[2], b[2], x)];
export const E = {
  outExpo: x => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x)),
  inExpo: x => (x <= 0 ? 0 : Math.pow(2, 10 * x - 10)),
  outCubic: x => 1 - Math.pow(1 - x, 3),
  inCubic: x => x * x * x,
  inOutCubic: x => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  inOutSine: x => -(Math.cos(Math.PI * x) - 1) / 2,
  outQuart: x => 1 - Math.pow(1 - x, 4),
  inOutQuart: x => (x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2),
  outBack: (x, s = 1.70158) => 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2),
  inBack: (x, s = 1.70158) => (s + 1) * x * x * x - s * x * x,
  spring: x => (x <= 0 ? 0 : 1 - Math.exp(-6 * x) * Math.cos(11 * x)),
  // anticipation: dips back ~8% then shoots forward with overshoot
  antic: x => {
    if (x <= 0) return 0;
    if (x < 0.2) return -0.08 * Math.sin((x / 0.2) * Math.PI * 0.5);
    const u = (x - 0.2) / 0.8;
    return lerp(-0.08, 1, 1 + 2.4 * Math.pow(u - 1, 3) + 1.4 * Math.pow(u - 1, 2));
  },
};
// keyframes: [[t, value(number|array)], ...] eased between keys
export function kf(t, keys, ease = E.inOutCubic) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [ta, va] = keys[i], [tb, vb] = keys[i + 1];
    if (t <= tb) {
      const x = (keys[i + 1][2] || ease)(seg(t, ta, tb));
      return Array.isArray(va) ? va.map((v, k) => lerp(v, vb[k], x)) : lerp(va, vb, x);
    }
  }
  return keys[keys.length - 1][1];
}
// pseudo random
export const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// pulse 0->1->0 in [a,b]
export const pulse = (t, a, b, ein = E.outCubic, eout = E.inCubic) => {
  const m = (a + b) / 2;
  return t < a || t > b ? 0 : t < m ? ein(seg(t, a, m)) : 1 - eout(seg(t, m, b));
};
