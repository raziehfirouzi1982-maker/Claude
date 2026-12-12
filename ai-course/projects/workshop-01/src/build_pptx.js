// ساخت فایل پاورپوینت قابل ویرایش — PptxGenJS + پس‌پردازش XML برای ترنزیشن و انیمیشن
const pptxgen = require('pptxgenjs');
const sharp = require('sharp');
const QR = require('qrcode');
const path = require('path');
const fs = require('fs');
const JSZip = require('jszip');
const { slides, SECTIONS, COLORS: K, iconSvg, fa } = require('./shared');

const ROOT = path.join(__dirname, '..');
const ART = p => path.join(ROOT, 'assets', 'art', p + '.png');
const FONT = 'Vazirmatn';
const MONO = 'Courier New';
const OUT = path.join(ROOT, 'AI_Workshop_Session_01.pptx');
const SW = 13.333, SH = 7.5, MX = 0.6, CW = SW - 2 * MX;
const TOTAL = slides.length;

const iconCache = {};
async function iconPng(name, color) {
  const key = name + color;
  if (!iconCache[key]) {
    const svg = iconSvg(name, '#' + color, 256);
    const buf = await sharp(Buffer.from(svg)).resize(256, 256).png().toBuffer();
    iconCache[key] = 'image/png;base64,' + buf.toString('base64');
  }
  return iconCache[key];
}
const qrCache = {};
async function qrPng(url) {
  if (!qrCache[url]) {
    const buf = await QR.toBuffer(url, { margin: 2, width: 420, color: { dark: '#080D19', light: '#FFFFFF' }, errorCorrectionLevel: 'M' });
    const dir = path.join(ROOT, 'assets', 'qr'); fs.mkdirSync(dir, { recursive: true });
    const name = url.replace(/^https?:\/\//, '').replace(/[^a-z0-9]+/gi, '_').replace(/_+$/, '') + '.png';
    fs.writeFileSync(path.join(dir, name), buf);
    qrCache[url] = 'image/png;base64,' + buf.toString('base64');
  }
  return qrCache[url];
}

// ---------- ابزارهای پایه ----------
let anim = 0, click = 0;
const A = () => 'anim-' + String(++anim).padStart(2, '0');
const CK = () => 'click-' + String(++click).padStart(2, '0');

function T(sl, text, o = {}) {
  const name = o.name === false ? undefined : (o.name || A());
  const opt = Object.assign({ fontFace: FONT, color: K.text, fontSize: 14, align: 'right', valign: 'top', rtlMode: true, lang: 'fa-IR', margin: 0, isTextBox: true, paraSpaceAfter: 0 }, o);
  delete opt.name; if (name) opt.objectName = name;
  sl.addText(text, opt);
}
function TL(sl, text, o = {}) { T(sl, text, Object.assign({ align: 'left', rtlMode: false, lang: 'en-US' }, o)); }
function R(sl, o) {
  const name = o.name === false ? undefined : (o.name || A());
  const opt = Object.assign({ fill: { color: K.bg2 }, line: { color: K.line, width: 1 }, rectRadius: 0.14 }, o);
  delete opt.name; if (name) opt.objectName = name;
  sl.addShape(o.shape || 'roundRect', opt);
}
function card(sl, x, y, w, h, o = {}) { R(sl, Object.assign({ x, y, w, h }, o)); }
async function icon(sl, name, x, y, s, color = K.cyan, circle = true, o = {}) {
  if (circle) sl.addShape('ellipse', { x, y, w: s, h: s, fill: { color, transparency: 84 }, line: { color, width: 1, transparency: 40 }, objectName: o.name || A() });
  const p = s * 0.52;
  sl.addImage({ data: await iconPng(name, color), x: x + (s - p) / 2, y: y + (s - p) / 2, w: p, h: p, objectName: A() });
}
function img(sl, p, x, y, w, h, o = {}) { sl.addImage(Object.assign({ path: p, x, y, w, h, objectName: o.name || A() }, o.extra || {})); }

function header(sl, s, o = {}) {
  T(sl, s.kicker, { x: MX, y: 0.42, w: CW, h: 0.36, fontSize: 14, bold: true, color: K.cyan, name: 'hdr-kicker' });
  T(sl, s.title, { x: MX, y: 0.78, w: o.tw || CW, h: 0.9, fontSize: o.size || 34, bold: true, valign: 'middle', name: 'hdr-title', fit: 'shrink' });
}
function footer(sl, s) {
  // ناوبری داخلی: بعدی (چپ)، فهرست، قبلی (راست)
  const nav = [['بعدی', Math.min(TOTAL, s.n + 1)], ['فهرست', 3], ['قبلی', Math.max(1, s.n - 1)]];
  nav.forEach((n, i) => {
    sl.addText(n[0], { x: MX + i * 0.86, y: 6.98, w: 0.78, h: 0.32, shape: 'roundRect', rectRadius: 0.16, fill: { color: K.bg2 }, line: { color: K.line, width: 1 },
      fontFace: FONT, fontSize: 10, color: K.muted, align: 'center', valign: 'middle', rtlMode: true, margin: 0, isTextBox: true,
      hyperlink: { slide: n[1], tooltip: n[0] }, objectName: 'nav-' + i });
  });
  T(sl, `${SECTIONS[s.sec]}   ·   ${fa(s.n)} / ${fa(TOTAL)}`, { x: SW - MX - 5, y: 6.98, w: 5, h: 0.32, fontSize: 10, color: K.muted, valign: 'middle', name: 'ftr-num' });
  if (s.src && s.src.length) {
    const runs = [{ text: 'منابع: ', options: { color: K.muted, bold: true } }];
    s.src.forEach((r, i) => {
      if (i) runs.push({ text: '  ·  ', options: { color: K.muted } });
      runs.push({ text: r.t, options: { color: K.cyan, hyperlink: { url: r.u, tooltip: r.u } } });
    });
    T(sl, runs, { x: MX + 2.8, y: 6.6, w: CW - 2.8, h: 0.3, fontSize: 10, valign: 'middle', name: 'ftr-src' });
  }
}
function notes(sl, s) {
  let t = `⏱ زمان پیشنهادی: ${fa(s.time || 3)} دقیقه\n\n${s.notes}`;
  if (s.src && s.src.length) t += '\n\nمنابع:\n' + s.src.map(r => `- ${r.t}: ${r.u}`).join('\n');
  t += '\n\nتاریخ تحقیق: 2026-11-25';
  sl.addNotes(t);
}
function bullets(sl, items, x, y, w, h, o = {}) {
  const runs = [];
  items.forEach((t, i) => {
    runs.push({ text: '●  ', options: { color: o.dot || K.cyan, fontSize: (o.fontSize || 16) - 4 } });
    runs.push({ text: t, options: { breakLine: i < items.length - 1, paraSpaceAfter: o.gap || 10 } });
  });
  delete o.dot;
  T(sl, runs, Object.assign({ x, y, w, h, fontSize: 16, color: K.text }, o));
}
function callout(sl, text, x, y, w, h, color = K.orange) {
  card(sl, x, y, w, h, { fill: { color, transparency: 88 }, line: { color, width: 1.25 } });
  T(sl, text, { x: x + 0.25, y, w: w - 0.5, h, fontSize: 14, color: K.text, valign: 'middle' });
}
const COLOR = c => ({ cyan: K.cyan, violet: K.violet, orange: K.orange })[c] || K.cyan;
const cyc = i => [K.cyan, K.violet, K.orange][i % 3];

// ---------- چیدمان‌ها ----------
const L = {};

L.cover = async (sl, s) => {
  sl.background = { path: ART('bg-cover') };
  T(sl, s.kicker, { x: 6.4, y: 1.55, w: 6.33, h: 0.4, fontSize: 15, bold: true, color: K.cyan });
  T(sl, s.title, { x: 6.4, y: 2.05, w: 6.33, h: 2.3, fontSize: 44, bold: true, valign: 'middle', lineSpacingMultiple: 1.1 });
  T(sl, s.sub, { x: 6.4, y: 4.45, w: 6.33, h: 0.9, fontSize: 18, color: K.muted });
  T(sl, s.meta, { x: 6.4, y: 5.8, w: 6.33, h: 0.4, fontSize: 12, color: K.muted });
};

L.audio4 = async (sl, s) => {
  header(sl, s);
  card(sl, MX, 1.85, CW, 1.0, { fill: { color: K.violet, transparency: 88 }, line: { color: K.violet, width: 1 } });
  T(sl, s.sentence, { x: MX + 0.3, y: 1.85, w: CW - 0.6, h: 1.0, fontSize: 16, valign: 'middle', align: 'center' });
  const w = (CW - 3 * 0.3) / 4;
  for (let i = 0; i < 4; i++) {
    const x = SW - MX - w - i * (w + 0.3), y = 3.1, c = cyc(i), id = s.samples[i];
    card(sl, x, y, w, 2.75);
    T(sl, `نمونهٔ ${id}`, { x: x + 0.25, y: y + 0.22, w: w - 0.5, h: 0.5, fontSize: 22, bold: true, color: c });
    sl.addShape('ellipse', { x: x + 0.25, y: y + 0.2, w: 0.6, h: 0.6, fill: { color: c }, line: { color: c }, objectName: A() });
    sl.addImage({ data: await iconPng('play', K.bg), x: x + 0.41, y: y + 0.36, w: 0.28, h: 0.28, objectName: A() });
    img(sl, ART('wave-strip'), x + 0.2, y + 1.05, w - 0.4, (w - 0.4) / 9);
    R(sl, { x: x + 0.25, y: y + 1.75, w: w - 0.5, h: 0.06, fill: { color: K.line }, line: { color: K.line }, rectRadius: 0.03 });
    TL(sl, `audio/sample-${id}.mp3`, { x: x + 0.25, y: y + 1.95, w: w - 0.5, h: 0.3, fontSize: 11, color: K.muted, fontFace: MONO, align: 'center' });
    T(sl, 'ابزار: پنهان', { x: x + 0.25, y: y + 2.25, w: w - 0.5, h: 0.3, fontSize: 12, color: K.muted, align: 'center' });
  }
  T(sl, s.hint, { x: MX, y: 6.05, w: CW, h: 0.5, fontSize: 12, color: K.muted, align: 'center', valign: 'middle' });
};

L.roadmap = async (sl, s) => {
  header(sl, s);
  const n = s.stops.length, learn = s.variant === 'learn';
  const y0 = learn ? 1.75 : 3.05;
  img(sl, ART('wave-line'), MX, y0 + 0.05, CW, CW / 8.18);
  const step = CW / n;
  s.stops.forEach((st, i) => {
    const cx = SW - MX - step * (i + 0.5), c = cyc(i);
    const o = { x: cx - 0.36, y: y0 + 0.39, w: 0.72, h: 0.72, fill: { color: K.bg }, line: { color: c, width: 2.5 }, objectName: A() };
    if (st.go) o.hyperlink = { slide: st.go, tooltip: st.t };
    sl.addShape('ellipse', o);
    T(sl, fa(i + 1), { x: cx - 0.36, y: y0 + 0.39, w: 0.72, h: 0.72, fontSize: 18, bold: true, color: c, align: 'center', valign: 'middle', hyperlink: st.go ? { slide: st.go } : undefined });
    const ty = (learn || i % 2 === 0) ? y0 + 1.35 : y0 - 1.05;
    T(sl, st.t, { x: cx - step / 2 - 0.15, y: ty, w: step + 0.3, h: 0.4, fontSize: 16, bold: true, align: 'center' });
    T(sl, st.d, { x: cx - step / 2 - 0.1, y: ty + 0.4, w: step + 0.2, h: 0.62, fontSize: 12, color: K.muted, align: 'center' });
  });
  if (!learn) T(sl, 'روی هر ایستگاه کلیک کنید تا به همان بخش بروید', { x: MX, y: 5.75, w: CW, h: 0.4, fontSize: 13, color: K.muted, align: 'center' });
  if (s.links) {
    const w = 3.6, gap = (CW - 3 * w) / 2;
    for (let i = 0; i < s.links.length; i++) {
      const l = s.links[i], x = SW - MX - w - i * (w + gap), y = 4.75;
      card(sl, x, y, w, 1.65);
      sl.addImage({ data: await qrPng(l.u), x: x + 0.15, y: y + 0.15, w: 1.35, h: 1.35, objectName: A(), hyperlink: { url: l.u } });
      TL(sl, l.t, { x: x + 1.6, y: y + 0.3, w: w - 1.7, h: 0.45, fontSize: 14, bold: true, align: 'right', hyperlink: { url: l.u } });
      TL(sl, l.u.replace('https://', ''), { x: x + 1.65, y: y + 0.8, w: w - 1.8, h: 0.5, fontSize: 10, color: K.cyan, align: 'right', hyperlink: { url: l.u } });
    }
  }
};

L.orbit = async (sl, s) => {
  header(sl, s);
  T(sl, s.callout, { x: MX, y: 1.62, w: CW, h: 0.4, fontSize: 15, color: K.muted });
  const cx = SW / 2, cy = 4.3, rx = 4.75, ry = 1.75;
  sl.addShape('ellipse', { x: cx - rx, y: cy - ry, w: rx * 2, h: ry * 2, fill: { color: K.bg, transparency: 100 }, line: { color: K.line, width: 1, dashType: 'dash' }, objectName: A() });
  sl.addShape('ellipse', { x: cx - 0.95, y: cy - 0.95, w: 1.9, h: 1.9, fill: { color: K.violet, transparency: 70 }, line: { color: K.cyan, width: 2 }, objectName: A() });
  TL(sl, s.center, { x: cx - 0.95, y: cy - 0.95, w: 1.9, h: 1.9, fontSize: 40, bold: true, align: 'center', valign: 'middle', fontFace: FONT });
  s.items.forEach((it, i) => {
    const a = -Math.PI / 2 + (i / s.items.length) * Math.PI * 2;
    const x = cx + rx * Math.cos(a), y = cy + ry * Math.sin(a), c = cyc(i), w = 2.15, h = 0.66;
    card(sl, x - w / 2, y - h / 2, w, h, { line: { color: c, width: 1.25 }, rectRadius: 0.33 });
    T(sl, [{ text: it.t, options: { bold: true, fontSize: 14, breakLine: true } }, { text: it.en, options: { fontSize: 11, color: c } }], { x: x - w / 2 + 0.1, y: y - h / 2, w: w - 0.2, h, align: 'center', valign: 'middle' });
  });
};

L.cards = async (sl, s) => {
  header(sl, s);
  const cols = s.cols, rows = Math.ceil(s.items.length / cols), gap = 0.25;
  const top = 1.9, bottom = s.bullets ? 4.55 : 6.45;
  const w = (CW - (cols - 1) * gap) / cols, h = (bottom - top - (rows - 1) * gap) / rows;
  for (let i = 0; i < s.items.length; i++) {
    const it = s.items[i], r = Math.floor(i / cols), c = i % cols;
    const x = SW - MX - w - c * (w + gap), y = top + r * (h + gap), col = cyc(i);
    card(sl, x, y, w, h);
    await icon(sl, it.icon, x + w - 0.85, y + 0.22, 0.62, col);
    TL(sl, it.en, { x: x + 0.2, y: y + 0.3, w: w - 1.1, h: 0.35, fontSize: 11, color: col, bold: true });
    T(sl, it.t, { x: x + 0.2, y: y + 0.95, w: w - 0.4, h: 0.4, fontSize: 16, bold: true });
    T(sl, it.d, { x: x + 0.2, y: y + 1.38, w: w - 0.4, h: h - 1.5, fontSize: 13, color: K.muted });
  }
  if (s.bullets) {
    card(sl, MX, 4.8, CW, 1.6, { fill: { color: K.bg2 } });
    bullets(sl, s.bullets, MX + 0.35, 4.98, CW - 0.7, 1.3, { fontSize: 15, gap: 6 });
  }
};

L.layers = async (sl, s) => {
  header(sl, s);
  const n = s.items.length, h = 0.8, gap = 0.12, top = 1.95;
  s.items.forEach((it, i) => {
    const y = top + i * (h + gap), inset = i * 0.12, col = [K.orange, K.orange, K.violet, K.violet, K.cyan][i];
    card(sl, MX + inset, y, CW - 2 * inset, h, { fill: { color: col, transparency: 86 }, line: { color: col, width: 1.25 } });
    T(sl, it.t, { x: SW - MX - inset - 2.3, y, w: 2.05, h, fontSize: 20, bold: true, color: col, valign: 'middle' });
    TL(sl, it.en, { x: SW - MX - inset - 4.0, y, w: 1.6, h, fontSize: 11, color: K.muted, valign: 'middle', align: 'right' });
    T(sl, it.d, { x: MX + inset + 3.5, y, w: 3.4, h, fontSize: 14, valign: 'middle' });
    T(sl, it.eg, { x: MX + inset + 0.25, y, w: 3.4, h, fontSize: 12, color: K.muted, valign: 'middle', align: 'left' });
  });
  T(sl, 'یک مدل ← چند محصول  ·  یک محصول ← چند مدل', { x: MX, y: 6.62 - 0.02, w: 5, h: 0.3, fontSize: 11, color: K.orange, bold: true, align: 'left' });
};

L.analogy = async (sl, s) => {
  header(sl, s);
  T(sl, 'هوش مصنوعی', { x: SW - MX - 3.2, y: 1.8, w: 3.2, h: 0.4, fontSize: 14, bold: true, color: K.cyan, align: 'center' });
  T(sl, 'رستوران', { x: SW - MX - 7.6, y: 1.8, w: 3.4, h: 0.4, fontSize: 14, bold: true, color: K.orange, align: 'center' });
  const h = 0.74, gap = 0.14;
  for (let i = 0; i < s.pairs.length; i++) {
    const p = s.pairs[i], y = 2.3 + i * (h + gap);
    card(sl, SW - MX - 3.2, y, 3.2, h, { fill: { color: K.cyan, transparency: 86 }, line: { color: K.cyan, width: 1.25 } });
    T(sl, p.a, { x: SW - MX - 3.2, y, w: 3.2, h, fontSize: 18, bold: true, align: 'center', valign: 'middle' });
    sl.addImage({ data: await iconPng('left', K.muted), x: SW - MX - 4.05, y: y + 0.18, w: 0.4, h: 0.4, objectName: A() });
    card(sl, SW - MX - 7.6, y, 3.4, h, { fill: { color: K.orange, transparency: 86 }, line: { color: K.orange, width: 1.25 } });
    T(sl, p.b, { x: SW - MX - 7.6, y, w: 3.4, h, fontSize: 17, bold: true, align: 'center', valign: 'middle' });
    T(sl, p.d, { x: MX, y, w: SW - 2 * MX - 7.85, h, fontSize: 14, color: K.muted, valign: 'middle' });
  }
};

async function splitCore(sl, s, visual) {
  header(sl, s);
  img(sl, ART(visual), MX, 1.9, 5.3, 5.3 * 760 / 900);
  const x = MX + 5.75, w = CW - 5.75;
  const items = s.bullets;
  const hasCall = !!s.callout, hasLinks = !!s.links;
  const avail = (hasCall ? 5.25 : 6.4) - 1.9 - (hasLinks ? 0.55 : 0);
  const gap = 0.14, h = Math.min(0.82, (avail - gap * (items.length - 1)) / items.length);
  for (let i = 0; i < items.length; i++) {
    const y = 1.9 + i * (h + gap), c = cyc(i);
    card(sl, x, y, w, h);
    sl.addShape('ellipse', { x: x + w - 0.62, y: y + (h - 0.42) / 2, w: 0.42, h: 0.42, fill: { color: c, transparency: 80 }, line: { color: c, width: 1 }, objectName: A() });
    T(sl, fa(i + 1), { x: x + w - 0.62, y: y + (h - 0.42) / 2, w: 0.42, h: 0.42, fontSize: 13, bold: true, color: c, align: 'center', valign: 'middle' });
    T(sl, items[i], { x: x + 0.2, y, w: w - 0.95, h, fontSize: 15, valign: 'middle' });
  }
  let yb = 1.9 + items.length * (h + gap);
  if (hasLinks) {
    const runs = []; s.links.forEach((l, i) => { if (i) runs.push({ text: '  ·  ' }); runs.push({ text: l.t + '  ↗', options: { color: K.cyan, hyperlink: { url: l.u } } }); });
    T(sl, runs, { x, y: yb, w, h: 0.4, fontSize: 15, bold: true, valign: 'middle' });
    yb += 0.55;
  }
  if (hasCall) callout(sl, s.callout, x, Math.max(yb + 0.05, 5.35), w, 1.05);
}
L.split = async (sl, s) => splitCore(sl, s, 'vis-' + s.visual);
L.hub = async (sl, s) => splitCore(sl, s, 'vis-multimodal');

L.landscape = async (sl, s) => {
  header(sl, s);
  const w = (CW - 2 * 0.3) / 3;
  s.groups.forEach((g, i) => {
    const x = SW - MX - w - i * (w + 0.3), c = COLOR(g.c);
    card(sl, x, 1.95, w, 4.45, { fill: { color: c, transparency: 92 }, line: { color: c, width: 1.25 } });
    T(sl, g.t, { x: x + 0.3, y: 2.15, w: w - 0.6, h: 0.5, fontSize: 20, bold: true, color: c });
    g.items.forEach((it, j) => {
      card(sl, x + 0.3, 2.85 + j * 0.82, w - 0.6, 0.64, { fill: { color: K.bg } });
      TL(sl, it, { x: x + 0.5, y: 2.85 + j * 0.82, w: w - 1.0, h: 0.64, fontSize: 15, bold: true, valign: 'middle', align: 'right' });
    });
  });
};

L.eco = async (sl, s) => {
  header(sl, s);
  const c = COLOR(s.color);
  // کاشی نام برند (نه لوگوی رسمی)
  card(sl, MX, 1.9, 3.4, 4.5, { fill: { color: c, transparency: 86 }, line: { color: c, width: 1.5 } });
  TL(sl, s.brand, { x: MX + 0.2, y: 2.3, w: 3.0, h: 1.0, fontSize: s.brand.length > 8 ? 30 : 36, bold: true, align: 'center', valign: 'middle', color: K.text });
  img(sl, ART('wave-strip'), MX + 0.3, 3.45, 2.8, 0.31);
  T(sl, s.note, { x: MX + 0.25, y: 3.95, w: 2.9, h: 2.3, fontSize: 13, color: K.muted });
  const colW = (CW - 3.4 - 0.6) / 2;
  const xs = [SW - MX - colW, SW - MX - 2 * colW - 0.3];
  [['محصولات و رابط‌ها', s.products], ['مدل‌ها (در تاریخ تحقیق)', s.models]].forEach(([t, list], k) => {
    const x = xs[k];
    T(sl, t, { x, y: 1.9, w: colW, h: 0.4, fontSize: 15, bold: true, color: k ? c : K.muted });
    const h = list.length > 3 ? 0.9 : 1.2;
    list.forEach((it, j) => {
      const y = 2.4 + j * (h + 0.12);
      card(sl, x, y, colW, h);
      TL(sl, it.t, { x: x + 0.2, y: y + 0.1, w: colW - 0.4, h: 0.38, fontSize: 15, bold: true, align: 'right', color: k ? K.text : c });
      T(sl, it.d, { x: x + 0.2, y: y + 0.46, w: colW - 0.4, h: h - 0.5, fontSize: 12, color: K.muted });
    });
  });
};

L.table = async (sl, s) => {
  header(sl, s);
  const nC = s.cols.length, nR = s.rows.length + 1;
  const top = 1.85, bottom = 6.05, rh = (bottom - top) / nR;
  const first = 2.3, cw = (CW - first) / (nC - 1);
  const fsz = s.compact ? 11.5 : 12.5;
  for (let r = 0; r < nR; r++) {
    const y = top + r * rh, row = r === 0 ? s.cols : s.rows[r - 1];
    const nm = A();
    sl.addShape('roundRect', { x: MX, y: y + 0.03, w: CW, h: rh - 0.06, rectRadius: 0.08, fill: { color: r === 0 ? K.violet : K.bg2, transparency: r === 0 ? 70 : (r % 2 ? 0 : 40) }, line: { color: K.line, width: 0.75 }, objectName: nm });
    row.forEach((cell, c) => {
      const x = c === 0 ? SW - MX - first : SW - MX - first - c * cw;
      const w = c === 0 ? first : cw;
      let color = r === 0 ? K.text : c === 0 ? K.cyan : K.text;
      if (r > 0 && /آزمایش|بررسی|؟/.test(cell)) color = K.orange;
      if (r > 0 && /✔/.test(cell)) color = K.green;
      T(sl, cell, { x: x + 0.12, y, w: w - 0.24, h: rh, fontSize: fsz, bold: r === 0 || c === 0, color, valign: 'middle', align: c === 0 ? 'right' : 'center', name: nm + '-t' + c });
    });
  }
  T(sl, s.legend, { x: MX, y: 6.1, w: CW, h: 0.42, fontSize: 12, color: K.muted, valign: 'middle' });
};

L.quiz = async (sl, s) => {
  header(sl, s);
  const n = s.questions.length, top = 1.85, avail = 4.65, h = avail / n;
  s.questions.forEach((q, i) => {
    const y = top + i * h;
    T(sl, `${fa(i + 1)}. ${q.q}`, { x: MX, y, w: CW, h: 0.42, fontSize: n > 3 ? 15 : 17, bold: true, valign: 'middle' });
    const ow = 1.95, og = 0.15;
    q.opts.forEach((o, j) => {
      const x = SW - MX - ow - j * (ow + og), oy = y + 0.47;
      sl.addText(o, { x, y: oy, w: ow, h: 0.48, shape: 'roundRect', rectRadius: 0.24, fill: { color: K.bg2 }, line: { color: K.line, width: 1 }, fontFace: FONT, fontSize: o.length > 16 ? 11 : 12.5, color: K.text, align: 'center', valign: 'middle', rtlMode: true, margin: 0, isTextBox: true, objectName: A() });
      if (j === q.a) {
        const ck = CK();
        sl.addText('✓ ' + o, { x, y: oy, w: ow, h: 0.48, shape: 'roundRect', rectRadius: 0.24, fill: { color: K.green, transparency: 15 }, line: { color: K.green, width: 1.5 }, fontFace: FONT, fontSize: o.length > 16 ? 11 : 12.5, bold: true, color: K.bg, align: 'center', valign: 'middle', rtlMode: true, margin: 0, isTextBox: true, objectName: ck });
        T(sl, q.why, { x: MX, y: oy - 0.08, w: SW - MX - 4 * (ow + og) - MX - 0.05, h: 0.64, fontSize: 12, color: K.muted, valign: 'middle', name: ck + 'b' });
      }
    });
  });
  T(sl, 'با هر کلیک، پاسخ درست سؤال بعدی آشکار می‌شود', { x: MX, y: 6.15, w: CW, h: 0.35, fontSize: 11, color: K.muted, align: 'left' });
};

L.access4 = async (sl, s) => {
  header(sl, s);
  const w = (CW - 3 * 0.3) / 4;
  for (let i = 0; i < 4; i++) {
    const it = s.items[i], x = SW - MX - w - i * (w + 0.3), y = 1.95 + (3 - i) * 0.0, c = cyc(i);
    const h = 3.2 + i * 0.3, yy = 5.6 - h;
    card(sl, x, yy, w, h, { fill: { color: c, transparency: 90 }, line: { color: c, width: 1.25 } });
    await icon(sl, it.icon, x + w / 2 - 0.4, yy + 0.3, 0.8, c);
    T(sl, it.t, { x: x + 0.2, y: yy + 1.25, w: w - 0.4, h: 0.5, fontSize: 18, bold: true, align: 'center' });
    T(sl, it.d, { x: x + 0.2, y: yy + 1.8, w: w - 0.4, h: 0.7, fontSize: 14, color: K.muted, align: 'center' });
    T(sl, 'مناسب: ' + it.who, { x: x + 0.2, y: yy + h - 0.6, w: w - 0.4, h: 0.4, fontSize: 12, color: c, bold: true, align: 'center' });
  }
  img(sl, ART('wave-line'), MX, 5.75, CW, 0.5);
  T(sl, 'ساده و سریع', { x: SW - MX - 2.5, y: 6.25, w: 2.5, h: 0.3, fontSize: 12, color: K.muted });
  T(sl, 'فنی و انعطاف‌پذیر', { x: MX, y: 6.25, w: 2.5, h: 0.3, fontSize: 12, color: K.muted, align: 'left' });
};

L.platforms = async (sl, s) => {
  header(sl, s);
  const n = s.items.length, cols = n === 4 ? 2 : (n <= 3 ? n : 3), rows = Math.ceil(n / cols), gap = 0.3;
  const w = (CW - (cols - 1) * gap) / cols, top = 1.9, bottom = 6.45, h = (bottom - top - (rows - 1) * gap) / rows;
  for (let i = 0; i < n; i++) {
    const it = s.items[i], r = Math.floor(i / cols), c = i % cols, col = cyc(i);
    const rowN = Math.min(cols, n - r * cols), off = (cols - rowN) * (w + gap) / 2;
    const x = SW - MX - w - c * (w + gap) - off, y = top + r * (h + gap);
    card(sl, x, y, w, h, { hyperlink: { url: it.url, tooltip: it.url } });
    const tile = 0.78;
    sl.addText(it.name.split(/\s+/).map(p => p[0]).join('').slice(0, 2), { x: x + w - tile - 0.22, y: y + 0.22, w: tile, h: tile, shape: 'roundRect', rectRadius: 0.18, fill: { color: col, transparency: 78 }, line: { color: col, width: 1.25 }, fontFace: FONT, fontSize: 22, bold: true, color: col, align: 'center', valign: 'middle', margin: 0, objectName: A(), hyperlink: { url: it.url } });
    sl.addImage({ data: await iconPng('external', K.muted), x: x + 0.22, y: y + 0.26, w: 0.3, h: 0.3, objectName: A(), hyperlink: { url: it.url } });
    TL(sl, it.name, { x: x + 0.6, y: y + 0.22, w: w - tile - 0.95, h: 0.42, fontSize: 19, bold: true, align: 'right', hyperlink: { url: it.url } });
    TL(sl, it.url.replace(/^https:\/\//, '').replace(/\/$/, ''), { x: x + 0.6, y: y + 0.62, w: w - tile - 0.95, h: 0.3, fontSize: 10, color: col, align: 'right', hyperlink: { url: it.url } });
    const big = h > 3;
    const qrS = it.qr ? Math.min(1.45, h - 2.0) : 0;
    T(sl, it.d, { x: x + 0.22, y: y + 1.15, w: w - 0.44, h: big ? 0.9 : 0.62, fontSize: 14 });
    T(sl, it.caps, { x: x + 0.22, y: y + (big ? 2.05 : 1.75), w: w - 0.44, h: 0.4, fontSize: 12, color: col, bold: true });
    if (it.qr && qrS > 0.8) {
      sl.addImage({ data: await qrPng(it.url), x: x + 0.22, y: y + h - qrS - 0.2, w: qrS, h: qrS, objectName: A(), hyperlink: { url: it.url } });
      T(sl, 'اسکن کنید', { x: x + qrS + 0.35, y: y + h - 0.55, w: 1.5, h: 0.3, fontSize: 11, color: K.muted, align: 'left' });
    }
  }
};

L.code = async (sl, s) => {
  header(sl, s);
  const sw = 4.6, x = SW - MX - sw;
  s.steps.forEach((st, i) => {
    const y = 1.95 + i * 0.86, c = cyc(i);
    card(sl, x, y, sw, 0.74);
    T(sl, fa(i + 1), { x: x + sw - 0.62, y, w: 0.45, h: 0.74, fontSize: 22, bold: true, color: c, valign: 'middle', align: 'center' });
    T(sl, [{ text: st.t, options: { bold: true, fontSize: 15, breakLine: true } }, { text: st.d, options: { fontSize: 12, color: K.muted } }], { x: x + 0.2, y, w: sw - 0.9, h: 0.74, valign: 'middle' });
  });
  const cx = MX, cw = CW - sw - 0.35;
  card(sl, cx, 1.95, cw, 3.3, { fill: { color: '05080F' }, line: { color: K.line, width: 1 } });
  [K.orange, K.violet, K.cyan].forEach((c, i) => sl.addShape('ellipse', { x: cx + 0.2 + i * 0.22, y: 2.1, w: 0.13, h: 0.13, fill: { color: c }, line: { color: c }, objectName: A() }));
  TL(sl, s.code, { x: cx + 0.25, y: 2.4, w: cw - 0.5, h: 2.75, fontSize: 12.5, fontFace: MONO, color: K.cyan });
  callout(sl, s.callout, MX, 5.45, CW, 0.9, K.orange);
};

L.prompt = async (sl, s) => {
  header(sl, s);
  const cols = 3, gap = 0.25, w = (CW - 2 * gap) / cols, top = 1.9, h = 1.8;
  s.items.forEach((it, i) => {
    const r = Math.floor(i / cols), c = i % cols, x = SW - MX - w - c * (w + gap), y = top + r * (h + 0.2), col = cyc(i);
    card(sl, x, y, w, h);
    T(sl, it.t, { x: x + 0.2, y: y + 0.15, w: w - 0.4, h: 0.4, fontSize: 16, bold: true, color: col });
    if (s.mode === 'voice') {
      TL(sl, it.en, { x: x + 0.2, y: y + 0.58, w: w - 0.4, h: 0.85, fontSize: 11.5, italic: true, color: K.text });
      T(sl, it.fa, { x: x + 0.2, y: y + 1.4, w: w - 0.4, h: 0.38, fontSize: 12, color: K.muted });
    } else {
      TL(sl, it.en, { x: x + 0.2, y: y + 0.18, w: w - 0.4, h: 0.35, fontSize: 12, color: K.muted, bold: true });
      T(sl, '«' + it.fa + '»', { x: x + 0.2, y: y + 0.65, w: w - 0.4, h: h - 0.8, fontSize: 14.5 });
    }
  });
  callout(sl, s.callout, MX, top + 2 * h + 0.32, CW, 0.58, K.cyan);
};

L.divider = async (sl, s) => {
  sl.background = { path: ART('bg-divider') };
  T(sl, s.num, { x: SW - MX - 4, y: 1.0, w: 4, h: 1.8, fontSize: 110, bold: true, color: K.orange });
  T(sl, s.kicker, { x: SW - MX - 6, y: 3.0, w: 6, h: 0.4, fontSize: 16, bold: true, color: K.cyan });
  T(sl, s.title, { x: SW - MX - 9, y: 3.4, w: 9, h: 1.0, fontSize: 44, bold: true, valign: 'middle' });
  T(sl, s.sub, { x: SW - MX - 9, y: 4.5, w: 9, h: 0.5, fontSize: 20, color: K.muted });
};

L.flow = async (sl, s) => {
  header(sl, s);
  const n = s.steps.length, w = 2.55, gap = (CW - n * w) / (n - 1);
  for (let i = 0; i < n; i++) {
    const st = s.steps[i], x = SW - MX - w - i * (w + gap), y = 1.9, c = cyc(i);
    card(sl, x, y, w, 1.25, { fill: { color: c, transparency: 88 }, line: { color: c, width: 1.25 } });
    T(sl, fa(i + 1), { x: x + w - 0.55, y: y + 0.12, w: 0.4, h: 0.4, fontSize: 16, bold: true, color: c });
    T(sl, st.t, { x: x + 0.15, y: y + 0.38, w: w - 0.3, h: 0.42, fontSize: 16, bold: true, align: 'center' });
    T(sl, st.d, { x: x + 0.15, y: y + 0.8, w: w - 0.3, h: 0.36, fontSize: 12, color: K.muted, align: 'center' });
    if (i < n - 1) sl.addImage({ data: await iconPng('left', c), x: x - gap / 2 - 0.17, y: y + 0.45, w: 0.34, h: 0.34, objectName: A() });
  }
  img(sl, ART('wave-strip'), MX, 3.3, CW, CW / 9 * 0.6, { extra: { transparency: 30 } });
  const cw2 = (CW - 0.3) / 2;
  [['کاربردها', s.uses, K.cyan, 'check'], ['محدودیت‌ها', s.limits, K.orange, 'alert']].forEach(([t, items, c, ic], k) => {
    const x = SW - MX - cw2 - k * (cw2 + 0.3);
    card(sl, x, 4.25, cw2, 2.2);
    T(sl, t, { x: x + 0.25, y: 4.38, w: cw2 - 0.5, h: 0.4, fontSize: 17, bold: true, color: c });
    bullets(sl, items, x + 0.25, 4.85, cw2 - 0.5, 1.55, { fontSize: 14, gap: 4, dot: c });
  });
};

L.compare2 = async (sl, s) => {
  header(sl, s);
  const w = (CW - 1.2) / 2, top = 1.95, h = s.callout ? 3.4 : 4.4;
  [[s.right, K.cyan], [s.left, K.violet]].forEach(([p, c], k) => {
    // راست = left داده (اولی) برای ترتیب خواندن راست‌به‌چپ
  });
  [[s.left, K.violet], [s.right, K.cyan]].forEach(([p, c], k) => {
    const x = k === 0 ? SW - MX - w : MX;
    card(sl, x, top, w, h, { fill: { color: c, transparency: 90 }, line: { color: c, width: 1.25 } });
    TL(sl, p.t, { x: x + 0.3, y: top + 0.2, w: w - 0.6, h: 0.5, fontSize: 22, bold: true, color: c, align: 'right', fontFace: FONT });
    T(sl, p.sub, { x: x + 0.3, y: top + 0.72, w: w - 0.6, h: 0.35, fontSize: 13, color: K.muted });
    p.items.forEach((t, j) => {
      const first = s.variant === 'text' && j === 0;
      const yy = top + 1.2 + (first ? 0 : (s.variant === 'text' ? 0.55 + j * 0.5 : j * 0.68));
      T(sl, (first ? '' : '— ') + t, { x: x + 0.3, y: yy, w: w - 0.6, h: first ? 1.0 : 0.6, fontSize: first ? 14 : 15, color: first ? K.text : K.text, italic: first });
    });
  });
  sl.addShape('ellipse', { x: SW / 2 - 0.45, y: top + h / 2 - 0.45, w: 0.9, h: 0.9, fill: { color: K.orange }, line: { color: K.orange }, objectName: A() });
  TL(sl, 'VS', { x: SW / 2 - 0.45, y: top + h / 2 - 0.45, w: 0.9, h: 0.9, fontSize: 18, bold: true, color: K.bg, align: 'center', valign: 'middle' });
  if (s.callout) callout(sl, s.callout, MX, top + h + 0.3, CW, 0.75, K.orange);
};

L.dialogue = async (sl, s) => {
  header(sl, s);
  const bw = 7.0;
  s.lines.forEach((ln, i) => {
    const c = COLOR(ln.c), right = i % 2 === 0, y = 1.95 + i * 1.4;
    const x = right ? SW - MX - bw : SW - MX - bw - 0.9;
    card(sl, x, y, bw, 1.15, { fill: { color: c, transparency: 86 }, line: { color: c, width: 1.25 }, rectRadius: 0.3 });
    T(sl, ln.who, { x: x + 0.3, y: y + 0.1, w: bw - 0.6, h: 0.35, fontSize: 12, bold: true, color: c });
    T(sl, ln.t, { x: x + 0.3, y: y + 0.45, w: bw - 0.6, h: 0.6, fontSize: 16 });
  });
  const px = MX, pw = CW - bw - 1.2;
  card(sl, px, 1.95, pw, 4.0);
  img(sl, ART('wave-line'), px + 0.2, 2.15, pw - 0.4, (pw - 0.4) / 8.18);
  bullets(sl, s.bullets, px + 0.25, 2.85, pw - 0.5, 3.0, { fontSize: 14, gap: 10 });
};

L.steps7 = async (sl, s) => {
  header(sl, s);
  const n = s.items.length, step = CW / n;
  img(sl, ART('wave-line'), MX, 3.1, CW, CW / 8.18);
  s.items.forEach((it, i) => {
    const cx = SW - MX - step * (i + 0.5), c = cyc(i), up = i % 2 === 0;
    sl.addShape('ellipse', { x: cx - 0.5, y: 3.35, w: 1.0, h: 1.0, fill: { color: K.bg }, line: { color: c, width: 3 }, objectName: A() });
    T(sl, fa(i + 1), { x: cx - 0.5, y: 3.35, w: 1.0, h: 1.0, fontSize: 26, bold: true, color: c, align: 'center', valign: 'middle' });
    const ty = up ? 1.95 : 4.7;
    card(sl, cx - step / 2 + 0.06, ty, step - 0.12, 1.2);
    T(sl, it.t, { x: cx - step / 2 + 0.1, y: ty + 0.15, w: step - 0.2, h: 0.45, fontSize: 15, bold: true, align: 'center' });
    T(sl, it.d, { x: cx - step / 2 + 0.1, y: ty + 0.62, w: step - 0.2, h: 0.5, fontSize: 12, color: K.muted, align: 'center' });
  });
  T(sl, '۷۰٪ کیفیت پیش از دکمهٔ «تولید» ساخته می‌شود', { x: MX, y: 6.15, w: CW, h: 0.4, fontSize: 15, bold: true, color: K.orange, align: 'center' });
};

L.tips = async (sl, s) => {
  header(sl, s);
  const cols = 4, gap = 0.22, w = (CW - 3 * gap) / cols, h = 2.15;
  s.items.forEach((it, i) => {
    const r = Math.floor(i / cols), c = i % cols, x = SW - MX - w - c * (w + gap), y = 1.9 + r * (h + 0.22), col = cyc(i);
    card(sl, x, y, w, h);
    T(sl, `${fa(i + 1)}  ${it.t}`, { x: x + 0.2, y: y + 0.15, w: w - 0.4, h: 0.4, fontSize: 16, bold: true, color: col });
    card(sl, x + 0.2, y + 0.65, w - 0.4, 0.6, { fill: { color: K.red, transparency: 88 }, line: { color: K.red, width: 0.75 }, rectRadius: 0.1 });
    T(sl, '✗  ' + it.bad, { x: x + 0.3, y: y + 0.65, w: w - 0.6, h: 0.6, fontSize: 13, color: K.muted, valign: 'middle' });
    card(sl, x + 0.2, y + 1.38, w - 0.4, 0.62, { fill: { color: K.green, transparency: 86 }, line: { color: K.green, width: 0.75 }, rectRadius: 0.1 });
    T(sl, '✓  ' + it.good, { x: x + 0.3, y: y + 1.38, w: w - 0.6, h: 0.62, fontSize: 13, bold: true, valign: 'middle' });
  });
};

L.voicechoice = async (sl, s) => {
  header(sl, s);
  img(sl, ART('vis-mic'), MX, 1.85, 3.3, 3.3 * 900 / 700 * 0.98);
  const x0 = MX + 3.6, w = (CW - 3.6 - 0.3) / 2, h = 1.35;
  s.items.forEach((it, i) => {
    const c = i % 2, r = Math.floor(i / 2), x = SW - MX - w - c * (w + 0.3), y = 1.9 + r * (h + 0.2), col = cyc(i);
    card(sl, x, y, w, h);
    T(sl, it.t, { x: x + 0.25, y: y + 0.15, w: w - 2.2, h: 0.4, fontSize: 17, bold: true });
    TL(sl, it.en, { x: x + 0.25, y: y + 0.18, w: 2.0, h: 0.35, fontSize: 11, color: col, bold: true });
    T(sl, it.d, { x: x + 0.25, y: y + 0.58, w: w - 0.5, h: 0.35, fontSize: 13, color: K.muted });
    R(sl, { x: x + 0.25, y: y + 1.05, w: w - 0.5, h: 0.1, fill: { color: K.line }, line: { color: K.line }, rectRadius: 0.05 });
    R(sl, { x: x + 0.25 + (w - 0.5) * (1 - it.v), y: y + 1.05, w: (w - 0.5) * it.v, h: 0.1, fill: { color: col }, line: { color: col }, rectRadius: 0.05 });
  });
};

L.tool = async (sl, s) => {
  header(sl, s);
  const c = COLOR(s.color);
  const sw = 6.3, x = SW - MX - sw, n = s.steps.length, h = Math.min(0.72, (4.55 - (n - 1) * 0.1) / n);
  s.steps.forEach((st, i) => {
    const y = 1.9 + i * (h + 0.1), cc = cyc(i);
    card(sl, x, y, sw, h);
    sl.addShape('ellipse', { x: x + sw - 0.62, y: y + (h - 0.44) / 2, w: 0.44, h: 0.44, fill: { color: cc, transparency: 80 }, line: { color: cc, width: 1 }, objectName: A() });
    T(sl, fa(i + 1), { x: x + sw - 0.62, y: y + (h - 0.44) / 2, w: 0.44, h: 0.44, fontSize: 14, bold: true, color: cc, align: 'center', valign: 'middle' });
    T(sl, [{ text: st.t + '   ', options: { bold: true, fontSize: 15 } }, { text: st.d, options: { fontSize: 13, color: K.muted } }], { x: x + 0.2, y, w: sw - 0.95, h, valign: 'middle' });
  });
  const lx = MX, lw = CW - sw - 0.35;
  let fy = 1.9;
  if (s.codeText) {
    card(sl, lx, 1.9, lw, 2.55, { fill: { color: '05080F' } });
    TL(sl, s.codeText, { x: lx + 0.2, y: 2.0, w: lw - 0.4, h: 2.4, fontSize: 10.5, fontFace: MONO, color: K.cyan });
    fy = 4.6;
  } else {
    card(sl, lx, 1.9, lw, 1.3, { fill: { color: c, transparency: 86 }, line: { color: c, width: 1.5 } });
    TL(sl, s.brand, { x: lx + 0.2, y: 1.9, w: lw - 0.4, h: 1.3, fontSize: 30, bold: true, align: 'center', valign: 'middle' });
    fy = 3.4;
  }
  const fh = (6.45 - fy - (s.facts.length - 1) * 0.1) / s.facts.length;
  s.facts.forEach((f, i) => {
    const y = fy + i * (fh + 0.1), warn = /هشدار|منسوخ|محدود|تأیید نکردیم/.test(f);
    callout(sl, f, lx, y, lw, fh, warn ? K.orange : K.cyan);
  });
};

L.blind = async (sl, s) => {
  header(sl, s);
  T(sl, 'متن یکسان: ' + s.sentence, { x: MX, y: 1.62, w: CW, h: 0.45, fontSize: 13, color: K.muted });
  const w = (CW - 3 * 0.25) / 4;
  for (let i = 0; i < 4; i++) {
    const x = SW - MX - w - i * (w + 0.25), c = cyc(i), id = s.samples[i];
    card(sl, x, 2.15, w, 1.3, { line: { color: c, width: 1.25 } });
    sl.addShape('ellipse', { x: x + w - 0.75, y: 2.35, w: 0.55, h: 0.55, fill: { color: c }, line: { color: c }, objectName: A() });
    sl.addImage({ data: await iconPng('play', K.bg), x: x + w - 0.6, y: 2.5, w: 0.25, h: 0.25, objectName: A() });
    T(sl, `نمونهٔ ${id}`, { x: x + 0.2, y: 2.32, w: w - 1.05, h: 0.4, fontSize: 18, bold: true, color: c });
    T(sl, 'ابزار: ؟ (پنهان)', { x: x + 0.2, y: 2.72, w: w - 1.05, h: 0.3, fontSize: 12, color: K.muted });
    img(sl, ART('wave-strip'), x + 0.2, 3.05, w - 0.4, 0.3);
  }
  // جدول امتیاز چاپی
  const top = 3.65, rh = 0.36, first = 2.6, cw = (CW - first - 1.4) / 4;
  const rows = [['معیار (۱ تا ۵)', 'A', 'B', 'C', 'D'], ...s.criteria.map(c => [c, '', '', '', '']), ['مجموع', '', '', '', '']];
  rows.forEach((row, r) => {
    const y = top + r * rh, head = r === 0 || r === rows.length - 1;
    sl.addShape('roundRect', { x: MX + 1.4, y: y + 0.02, w: CW - 1.4, h: rh - 0.04, rectRadius: 0.06, fill: { color: head ? K.violet : K.bg2, transparency: head ? 72 : 0 }, line: { color: K.line, width: 0.5 }, objectName: A() });
    row.forEach((cell, c) => {
      const x = c === 0 ? SW - MX - first : SW - MX - first - c * cw, ww = c === 0 ? first : cw;
      T(sl, c === 0 ? cell : (r === 0 ? 'نمونهٔ ' + cell : '□'), { x: x + 0.1, y, w: ww - 0.2, h: rh, fontSize: 12, bold: head || c === 0, color: c === 0 && !head ? K.cyan : (cell || r ? K.text : K.muted), align: c === 0 ? 'right' : 'center', valign: 'middle' });
    });
  });
  T(sl, 'نسخهٔ HTML: پخش واقعی، امتیازدهی خودکار و دکمهٔ «نمایش پاسخ»', { x: MX, y: 3.75, w: 1.25, h: 2.5, fontSize: 11, color: K.orange, align: 'center', valign: 'middle', bold: true });
};

L.stats = async (sl, s) => {
  header(sl, s);
  const w = (CW - 0.4) / 2;
  s.cards.forEach((cd, k) => {
    const x = SW - MX - w - k * (w + 0.4), c = COLOR(cd.c);
    card(sl, x, 1.9, w, 3.75, { fill: { color: c, transparency: 90 }, line: { color: c, width: 1.5 } });
    TL(sl, cd.t, { x: x + 0.3, y: 2.05, w: w - 0.6, h: 0.45, fontSize: 18, bold: true, color: c, align: 'right' });
    T(sl, cd.big, { x: x + 0.3, y: 2.5, w: w - 0.6, h: 1.25, fontSize: 66, bold: true });
    T(sl, cd.unit, { x: x + 0.3, y: 3.72, w: w - 0.6, h: 0.4, fontSize: 15, color: K.muted });
    bullets(sl, cd.items, x + 0.3, 4.2, w - 0.6, 1.4, { fontSize: 14, gap: 4 });
  });
  callout(sl, s.callout, MX, 5.85, CW, 0.6, K.orange);
};

L.timeline = async (sl, s) => {
  header(sl, s);
  img(sl, ART('vis-mic'), MX + 0.2, 1.95, 3.2, 3.2 * 900 / 700);
  const x = MX + 4.0, w = CW - 4.0, n = s.items.length, h = 0.56;
  R(sl, { x: SW - MX - 0.42, y: 2.1, w: 0.04, h: (n - 1) * (h + 0.12), fill: { color: K.line }, line: { color: K.line }, rectRadius: 0.02 });
  s.items.forEach((it, i) => {
    const y = 1.85 + i * (h + 0.12), c = cyc(i);
    sl.addShape('ellipse', { x: SW - MX - 0.68, y: y + 0.07, w: 0.52, h: 0.52, fill: { color: K.bg }, line: { color: c, width: 2 }, objectName: A() });
    T(sl, fa(i + 1), { x: SW - MX - 0.68, y: y + 0.07, w: 0.52, h: 0.52, fontSize: 14, bold: true, color: c, align: 'center', valign: 'middle' });
    card(sl, x, y, w - 0.9, h);
    T(sl, [{ text: it.t + '   ', options: { bold: true, fontSize: 15 } }, { text: it.d, options: { fontSize: 13, color: K.muted } }], { x: x + 0.2, y, w: w - 1.3, h, valign: 'middle' });
  });
  callout(sl, s.callout, x, 1.85 + n * (h + 0.12) + 0.08, w - 0.9, 0.6, K.cyan);
};

L.ethics = async (sl, s) => {
  header(sl, s);
  const cols = 3, gap = 0.25, w = (CW - 2 * gap) / cols, h = 1.65;
  for (let i = 0; i < s.items.length; i++) {
    const it = s.items[i], r = Math.floor(i / cols), c = i % cols, x = SW - MX - w - c * (w + gap), y = 1.9 + r * (h + 0.22), col = i === 2 || i === 3 ? K.orange : cyc(i);
    card(sl, x, y, w, h);
    await icon(sl, it.icon, x + w - 0.85, y + 0.25, 0.62, col);
    T(sl, it.t, { x: x + 0.2, y: y + 0.3, w: w - 1.15, h: 0.45, fontSize: 17, bold: true });
    T(sl, it.d, { x: x + 0.2, y: y + 0.95, w: w - 0.4, h: 0.65, fontSize: 13, color: K.muted });
  }
  card(sl, MX, 5.75, CW, 0.7, { fill: { color: K.orange, transparency: 80 }, line: { color: K.orange, width: 2 } });
  T(sl, '⚑  ' + s.rule, { x: MX + 0.3, y: 5.75, w: CW - 0.6, h: 0.7, fontSize: 16, bold: true, valign: 'middle', align: 'center' });
};

L.problems = async (sl, s) => {
  header(sl, s);
  const w = (CW - 0.3) / 2, h = 1.3;
  for (let i = 0; i < s.items.length; i++) {
    const it = s.items[i], c = i % 2, r = Math.floor(i / 2), x = SW - MX - w - c * (w + 0.3), y = 1.9 + r * (h + 0.2);
    card(sl, x, y, w, h);
    await icon(sl, 'alert', x + w - 0.8, y + 0.32, 0.6, K.orange);
    T(sl, it.t, { x: x + 0.25, y: y + 0.2, w: w - 1.2, h: 0.45, fontSize: 17, bold: true });
    T(sl, [{ text: 'راه‌حل: ', options: { bold: true, color: K.cyan } }, { text: it.fix, options: { color: K.text } }], { x: x + 0.25, y: y + 0.7, w: w - 1.2, h: 0.45, fontSize: 14 });
  }
  T(sl, 'قبل از عوض کردن ابزار، متن را اصلاح کنید.', { x: MX, y: 6.3, w: CW, h: 0.3, fontSize: 13, bold: true, color: K.orange, align: 'center' });
};

L.post = async (sl, s) => {
  header(sl, s);
  const iw = 5.2, ih = iw / 4;
  img(sl, ART('wave-raw'), SW - MX - iw, 2.15, iw, ih);
  img(sl, ART('wave-clean'), MX, 2.15, iw, ih);
  T(sl, 'خام', { x: SW - MX - iw, y: 1.8, w: iw, h: 0.35, fontSize: 13, bold: true, color: K.muted, align: 'center' });
  T(sl, 'پردازش‌شده', { x: MX, y: 1.8, w: iw, h: 0.35, fontSize: 13, bold: true, color: K.cyan, align: 'center' });
  sl.addImage({ data: await iconPng('left', K.orange), x: SW / 2 - 0.35, y: 2.45, w: 0.7, h: 0.7, objectName: A() });
  const cols = 3, gap = 0.25, w = (CW - 2 * gap) / cols, h = 1.35;
  s.items.forEach((it, i) => {
    const r = Math.floor(i / cols), c = i % cols, x = SW - MX - w - c * (w + gap), y = 3.75 + r * (h + 0.2), col = cyc(i);
    card(sl, x, y, w, h);
    T(sl, `${fa(i + 1)}  ${it.t}`, { x: x + 0.2, y: y + 0.1, w: w - 0.4, h: 0.4, fontSize: 16, bold: true, color: col });
    TL(sl, it.en, { x: x + 0.2, y: y + 0.14, w: 2.0, h: 0.32, fontSize: 11, color: K.muted, bold: true, align: 'left' });
    T(sl, it.d, { x: x + 0.2, y: y + 0.55, w: w - 0.4, h: 0.75, fontSize: 12.5, color: K.text });
  });
};

L.project = async (sl, s) => {
  header(sl, s);
  callout(sl, s.brief, MX, 1.85, CW, 0.72, K.violet);
  const n = s.steps.length, sw = CW - 3.6, w = (sw - (n - 1) * 0.18) / n;
  s.steps.forEach((st, i) => {
    const x = SW - MX - w - i * (w + 0.18), c = cyc(i);
    card(sl, x, 2.85, w, 3.6, { fill: { color: c, transparency: 90 }, line: { color: c, width: 1.25 } });
    T(sl, fa(i + 1), { x: x + 0.15, y: 2.95, w: w - 0.3, h: 0.7, fontSize: 32, bold: true, color: c, align: 'center' });
    T(sl, st.t, { x: x + 0.15, y: 3.7, w: w - 0.3, h: 0.42, fontSize: 16, bold: true, align: 'center' });
    T(sl, st.d, { x: x + 0.15, y: 4.15, w: w - 0.3, h: 1.5, fontSize: 12.5, color: K.muted, align: 'center' });
    T(sl, '⏱ ' + st.m, { x: x + 0.15, y: 5.85, w: w - 0.3, h: 0.4, fontSize: 12, bold: true, color: c, align: 'center' });
  });
  card(sl, MX, 2.85, 3.4, 3.6);
  T(sl, 'تحویل‌دادنی‌ها', { x: MX + 0.2, y: 3.0, w: 3.0, h: 0.4, fontSize: 16, bold: true, color: K.orange });
  bullets(sl, s.deliver, MX + 0.2, 3.5, 3.0, 2.8, { fontSize: 14, gap: 8 });
};

L.checklist = async (sl, s) => {
  header(sl, s);
  const per = Math.ceil(s.items.length / 2), w = (CW - 0.4) / 2, h = 0.82;
  s.items.forEach((t, i) => {
    const c = Math.floor(i / per), r = i % per, x = SW - MX - w - c * (w + 0.4), y = 1.95 + r * (h + 0.1);
    card(sl, x, y, w, h);
    R(sl, { x: x + w - 0.68, y: y + 0.2, w: 0.42, h: 0.42, fill: { color: K.bg }, line: { color: cyc(i), width: 2 }, rectRadius: 0.08 });
    T(sl, t, { x: x + 0.2, y, w: w - 1.0, h, fontSize: 15, valign: 'middle' });
  });
};

L.ending = async (sl, s) => {
  sl.background = { path: ART('bg-ending') };
  T(sl, s.kicker, { x: MX, y: 1.6, w: CW, h: 0.4, fontSize: 16, bold: true, color: K.cyan, align: 'center' });
  T(sl, s.title, { x: MX + 0.8, y: 2.2, w: CW - 1.6, h: 2.3, fontSize: 46, bold: true, align: 'center', valign: 'middle', lineSpacingMultiple: 1.15 });
  T(sl, s.sub, { x: MX, y: 4.65, w: CW, h: 0.5, fontSize: 18, color: K.muted, align: 'center' });
};

// ---------- پس‌پردازش: ترنزیشن + انیمیشن بومی ----------
function timingXml(ids, clickIds) {
  let id = 3; const N = () => ++id;
  const eff = (spid, delay, nodeType, dur = 450) => {
    const a = N(), b = N(), c = N();
    return `<p:par><p:cTn id="${a}" presetID="10" presetClass="entr" presetSubtype="0" fill="hold" nodeType="${nodeType}"><p:stCondLst><p:cond delay="${delay}"/></p:stCondLst><p:childTnLst>` +
      `<p:set><p:cBhvr><p:cTn id="${b}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn><p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set>` +
      `<p:animEffect transition="in" filter="fade"><p:cBhvr><p:cTn id="${c}" dur="${dur}"/><p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl></p:cBhvr></p:animEffect></p:childTnLst></p:cTn></p:par>`;
  };
  let seq = '';
  if (ids.length) {
    const o = N(), inner = N();
    seq += `<p:par><p:cTn id="${o}" fill="hold"><p:stCondLst><p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond></p:stCondLst><p:childTnLst><p:par><p:cTn id="${inner}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>`;
    ids.forEach((g, i) => g.forEach((sp, k) => { seq += eff(sp, Math.min(i * 70, 2400), i === 0 && k === 0 ? 'afterEffect' : 'withEffect'); }));
    seq += `</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>`;
  }
  clickIds.forEach(g => {
    const o = N(), inner = N();
    seq += `<p:par><p:cTn id="${o}" fill="hold"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst><p:childTnLst><p:par><p:cTn id="${inner}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>`;
    g.forEach((sp, k) => { seq += eff(sp, 0, k === 0 ? 'clickEffect' : 'withEffect', 400); });
    seq += `</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>`;
  });
  return `<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst><p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>${seq}</p:childTnLst></p:cTn><p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst><p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq></p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>`;
}

const TRANS = {
  cover: '<p:transition spd="slow"><p:fade/></p:transition>',
  divider: '<p:transition spd="slow"><p:fade thruBlk="1"/></p:transition>',
  ending: '<p:transition spd="slow"><p:fade thruBlk="1"/></p:transition>',
  default: '<p:transition spd="med"><p:push dir="l"/></p:transition>'
};

async function postProcess(file) {
  const zip = await JSZip.loadAsync(fs.readFileSync(file));
  for (const s of slides) {
    const p = `ppt/slides/slide${s.n}.xml`;
    let xml = await zip.file(p).async('string');
    // شناسه‌های اشیای نام‌دار
    const shapes = [...xml.matchAll(/<p:cNvPr id="(\d+)" name="([^"]+)"/g)].map(m => ({ id: m[1], name: m[2] }));
    const groups = new Map(); const clicks = new Map();
    for (const sh of shapes) {
      let m = sh.name.match(/^anim-(\d+)/); if (m) { const k = +m[1]; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(sh.id); }
      m = sh.name.match(/^click-(\d+)/); if (m) { const k = +m[1]; if (!clicks.has(k)) clicks.set(k, []); clicks.get(k).push(sh.id); }
      if (/^hdr-/.test(sh.name)) { if (!groups.has(0)) groups.set(0, []); groups.get(0).push(sh.id); }
    }
    // گروه‌بندی: هر ۴ شیء پشت سر هم یک گام stagger
    const ordered = [...groups.keys()].sort((a, b) => a - b).map(k => groups.get(k));
    const steps = []; ordered.forEach((g, i) => { const si = i === 0 ? 0 : 1 + Math.floor((i - 1) / 3); (steps[si] = steps[si] || []).push(...g); });
    const ck = [...clicks.keys()].sort((a, b) => a - b).map(k => clicks.get(k));
    const timing = (s.layout === 'cover' || s.layout === 'ending' || s.layout === 'divider' || steps.length) ? timingXml(steps.filter(Boolean), ck) : '';
    const trans = TRANS[s.layout] || TRANS.default;
    xml = xml.replace(/<p:transition[\s\S]*?<\/p:transition>/, '').replace(/<p:timing>[\s\S]*?<\/p:timing>/, '');
    xml = xml.replace('</p:clrMapOvr>', '</p:clrMapOvr>' + trans + timing);
    zip.file(p, xml);
  }
  const clean = new JSZip();
  for (const [name, f] of Object.entries(zip.files)) if (!f.dir) clean.file(name, await f.async('nodebuffer'));
  fs.writeFileSync(file, await clean.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
}

// ---------- اجرا ----------
(async () => {
  const pres = new pptxgen();
  pres.layout = 'LAYOUT_WIDE';
  pres.title = 'شناخت مدل‌ها و تولید صوت با هوش مصنوعی — جلسه اول';
  pres.subject = 'AI Workshop Session 01';
  pres.author = 'AI Workshop';
  pres.lang = 'fa-IR';
  pres.rtlMode = true;
  pres.theme = { headFontFace: FONT, bodyFontFace: FONT };
  let lastSec = null;
  for (const s of slides) {
    if (s.sec !== lastSec) { pres.addSection({ title: SECTIONS[s.sec] }); lastSec = s.sec; }
    anim = 0; click = 0;
    const sl = pres.addSlide({ sectionTitle: SECTIONS[s.sec] });
    sl.background = { path: ART('bg-base') };
    if (!L[s.layout]) throw new Error('no layout ' + s.layout);
    await L[s.layout](sl, s);
    if (!['cover', 'ending', 'divider'].includes(s.layout)) footer(sl, s);
    notes(sl, s);
  }
  await pres.writeFile({ fileName: OUT });
  await postProcess(OUT);
  try {
    const { applyTheme } = require(process.env.PPTX_SKILL + '/scripts/apply_theme.js');
    await applyTheme(OUT, { name: 'AI Workshop Midnight', headFontFace: FONT, bodyFontFace: FONT, colors: { dk1: '080D19', lt1: 'F5F7FC', dk2: '10182A', lt2: 'A6B2C7', accent1: '34D9FF', accent2: '8A63FF', accent3: 'FFA64A', accent4: '4BE3A6', accent5: 'FF6B7A', accent6: '22304D', hlink: '34D9FF', folHlink: '8A63FF' } });
  } catch (e) { console.warn('theme skipped:', e.message); }
  console.log('PPTX written:', OUT, slides.length, 'slides');
})().catch(e => { console.error(e); process.exit(1); });
