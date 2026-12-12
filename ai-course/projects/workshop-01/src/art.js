// تولید تصاویر برداری اختصاصی ارائه (SVG → PNG) — بدون تصویر استوک
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const C = { bg: '#080D19', bg2: '#10182A', cyan: '#34D9FF', violet: '#8A63FF', orange: '#FFA64A', text: '#F5F7FC', muted: '#A6B2C7' };
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

const defs = `
<defs>
  <radialGradient id="gV" cx="0.15" cy="0.1" r="0.7"><stop offset="0" stop-color="${C.violet}" stop-opacity="0.28"/><stop offset="1" stop-color="${C.violet}" stop-opacity="0"/></radialGradient>
  <radialGradient id="gC" cx="0.9" cy="0.95" r="0.7"><stop offset="0" stop-color="${C.cyan}" stop-opacity="0.16"/><stop offset="1" stop-color="${C.cyan}" stop-opacity="0"/></radialGradient>
  <radialGradient id="gO" cx="0.5" cy="1.1" r="0.6"><stop offset="0" stop-color="${C.orange}" stop-opacity="0.22"/><stop offset="1" stop-color="${C.orange}" stop-opacity="0"/></radialGradient>
  <linearGradient id="lCV" x1="0" x2="1"><stop offset="0" stop-color="${C.cyan}"/><stop offset="1" stop-color="${C.violet}"/></linearGradient>
  <linearGradient id="lVO" x1="0" x2="1"><stop offset="0" stop-color="${C.violet}"/><stop offset="1" stop-color="${C.orange}"/></linearGradient>
  <linearGradient id="lCVO" x1="0" x2="1"><stop offset="0" stop-color="${C.cyan}"/><stop offset="0.55" stop-color="${C.violet}"/><stop offset="1" stop-color="${C.orange}"/></linearGradient>
  <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <filter id="bigglow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="26"/></filter>
  <linearGradient id="fadeL" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset="0.7" stop-color="#fff" stop-opacity="0.9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
  <mask id="mL"><rect width="100%" height="100%" fill="url(#fadeL)"/></mask>
</defs>`;

function dotGrid(W, H, step, op) {
  let s = '';
  for (let x = step / 2; x < W; x += step) for (let y = step / 2; y < H; y += step) s += `<circle cx="${x}" cy="${y}" r="1.3" fill="${C.muted}" fill-opacity="${op}"/>`;
  return s;
}

function network(W, H, n, seed, box, opts = {}) {
  const r = rng(seed); const pts = [];
  for (let i = 0; i < n; i++) pts.push([box[0] + r() * box[2], box[1] + r() * box[3], r()]);
  let s = '';
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
    if (d < (opts.link || 170)) s += `<line x1="${pts[i][0]}" y1="${pts[i][1]}" x2="${pts[j][0]}" y2="${pts[j][1]}" stroke="${pts[i][2] > 0.6 ? C.violet : C.cyan}" stroke-opacity="${(0.42 * (1 - d / (opts.link || 170))).toFixed(3)}" stroke-width="1.4"/>`;
  }
  for (const p of pts) {
    const col = p[2] > 0.85 ? C.orange : p[2] > 0.5 ? C.violet : C.cyan;
    const rad = 2 + p[2] * 4;
    s += `<circle cx="${p[0]}" cy="${p[1]}" r="${rad * 2.6}" fill="${col}" fill-opacity="0.12"/><circle cx="${p[0]}" cy="${p[1]}" r="${rad}" fill="${col}"/>`;
  }
  return s;
}

function wave(x0, x1, cy, amp, freq, phase, color, width, op, env = true) {
  let d = '';
  for (let x = x0; x <= x1; x += 4) {
    const t = (x - x0) / (x1 - x0);
    const e = env ? Math.sin(Math.PI * t) : 1;
    const y = cy + Math.sin(x * freq + phase) * amp * e * (0.6 + 0.4 * Math.sin(x * freq * 0.23 + phase * 2));
    d += (x === x0 ? 'M' : 'L') + x.toFixed(1) + ' ' + y.toFixed(1) + ' ';
  }
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-opacity="${op}" stroke-linecap="round"/>`;
}

function bars(x0, x1, cy, maxH, n, seed, grad = 'url(#lCVO)', op = 1) {
  const r = rng(seed); let s = ''; const bw = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const t = i / n; const env = Math.pow(Math.sin(Math.PI * t), 0.8);
    const h = Math.max(6, maxH * env * (0.25 + 0.75 * r()));
    s += `<rect x="${(x0 + i * bw + bw * 0.22).toFixed(1)}" y="${(cy - h / 2).toFixed(1)}" width="${(bw * 0.56).toFixed(1)}" height="${h.toFixed(1)}" rx="${(bw * 0.28).toFixed(1)}" fill="${grad}" fill-opacity="${op}"/>`;
  }
  return s;
}

function mic(cx, cy, sc, stroke = C.text) {
  // میکروفون کندانسر استودیویی برداری
  const g = [];
  g.push(`<g transform="translate(${cx} ${cy}) scale(${sc})">`);
  g.push(`<ellipse cx="0" cy="250" rx="120" ry="18" fill="${C.cyan}" fill-opacity="0.12"/>`);
  g.push(`<path d="M-95 20 Q-95 140 0 140 Q95 140 95 20" fill="none" stroke="${C.muted}" stroke-width="8" stroke-linecap="round"/>`);
  g.push(`<rect x="-6" y="140" width="12" height="100" fill="${C.muted}"/><rect x="-70" y="236" width="140" height="12" rx="6" fill="${C.muted}"/>`);
  g.push(`<rect x="-70" y="-190" width="140" height="290" rx="70" fill="${C.bg2}" stroke="url(#lCV)" stroke-width="5"/>`);
  for (let i = 0; i < 9; i++) g.push(`<line x1="-52" x2="52" y1="${-150 + i * 20}" y2="${-150 + i * 20}" stroke="${C.cyan}" stroke-opacity="0.35" stroke-width="3"/>`);
  for (let i = 0; i < 5; i++) g.push(`<line x1="${-40 + i * 20}" x2="${-40 + i * 20}" y1="-168" y2="-6" stroke="${C.violet}" stroke-opacity="0.3" stroke-width="3"/>`);
  g.push(`<rect x="-74" y="18" width="148" height="16" rx="8" fill="url(#lVO)"/>`);
  g.push(`<circle cx="0" cy="62" r="9" fill="${C.orange}" filter="url(#glow)"/>`);
  g.push(`</g>`);
  return g.join('');
}

function svgWrap(W, H, body, bg = true) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${defs}${bg ? `<rect width="${W}" height="${H}" fill="${C.bg}"/>` : ''}${body}</svg>`;
}

const ART = {};
const W = 1920, H = 1080;

ART['bg-base'] = svgWrap(W, H, `<rect width="${W}" height="${H}" fill="url(#gV)"/><rect width="${W}" height="${H}" fill="url(#gC)"/>${dotGrid(W, H, 48, 0.07)}`);

ART['bg-section'] = svgWrap(W, H, `<rect width="${W}" height="${H}" fill="url(#gV)"/><rect width="${W}" height="${H}" fill="url(#gO)"/>${dotGrid(W, H, 48, 0.06)}<g opacity="0.55">${network(W, H, 40, 7, [40, 60, 620, 960], { link: 190 })}</g>`);

ART['bg-cover'] = svgWrap(W, H, `
<rect width="${W}" height="${H}" fill="url(#gV)"/><rect width="${W}" height="${H}" fill="url(#gC)"/>${dotGrid(W, H, 48, 0.05)}
<g mask="url(#mL)">${network(W, H, 70, 11, [0, 30, 1080, 1020], { link: 175 })}</g>
<circle cx="560" cy="560" r="300" fill="${C.violet}" fill-opacity="0.18" filter="url(#bigglow)"/>
<circle cx="560" cy="560" r="240" fill="none" stroke="url(#lCV)" stroke-width="2" stroke-opacity="0.6"/>
<circle cx="560" cy="560" r="290" fill="none" stroke="${C.cyan}" stroke-width="1" stroke-opacity="0.25" stroke-dasharray="4 10"/>
<circle cx="560" cy="560" r="350" fill="none" stroke="${C.violet}" stroke-width="1" stroke-opacity="0.18"/>
${bars(170, 950, 900, 120, 64, 5, 'url(#lCVO)', 0.85)}
${mic(560, 540, 1.15)}
${wave(0, 1920, 900, 26, 0.012, 0.4, C.cyan, 2, 0.35)}
`);

ART['bg-divider'] = svgWrap(W, H, `
<rect width="${W}" height="${H}" fill="url(#gV)"/><rect width="${W}" height="${H}" fill="url(#gO)"/>
${network(W, H, 46, 23, [40, 140, 640, 800], { link: 160 })}
${[0, 1, 2, 3, 4].map(i => wave(620, 1880, 540 + (i - 2) * 46, 70 - Math.abs(i - 2) * 18, 0.011 + i * 0.0012, i * 0.9, [C.cyan, C.violet, C.orange, C.violet, C.cyan][i], i === 2 ? 4 : 2, i === 2 ? 0.95 : 0.45, false)).join('')}
`);

ART['bg-ending'] = svgWrap(W, H, `
<rect width="${W}" height="${H}" fill="url(#gO)"/><rect width="${W}" height="${H}" fill="url(#gV)"/>
<ellipse cx="960" cy="1180" rx="1100" ry="380" fill="${C.violet}" fill-opacity="0.25" filter="url(#bigglow)"/>
<path d="M0 860 Q960 700 1920 860" fill="none" stroke="url(#lCVO)" stroke-width="3" stroke-opacity="0.8"/>
<g opacity="0.5">${network(W, H, 60, 99, [0, 0, 1920, 640], { link: 150 })}</g>
${bars(360, 1560, 960, 110, 90, 3, 'url(#lCVO)', 0.55)}
`);

ART['vis-tokens'] = svgWrap(900, 760, (() => {
  const words = [['امروز', C.cyan], ['هوا', C.violet], ['خیلی', C.cyan], ['؟', C.orange], ['سرد', C.violet], ['خوب', C.cyan], ['آفتابی', C.orange], ['ابری', C.violet]];
  let s = `<rect width="900" height="760" rx="36" fill="${C.bg2}"/>`;
  s += network(900, 760, 26, 4, [60, 360, 780, 330], { link: 150 });
  words.forEach((w, i) => {
    const x = 660 - (i % 4) * 200, y = 70 + Math.floor(i / 4) * 120;
    s += `<rect x="${x}" y="${y}" width="180" height="86" rx="18" fill="${w[1]}" fill-opacity="0.14" stroke="${w[1]}" stroke-width="2"/>`;
    s += `<text x="${x + 90}" y="${y + 56}" text-anchor="middle" font-family="Vazirmatn" font-size="34" font-weight="700" fill="${C.text}">${w[0].trim()}</text>`;
  });
  s += `<text x="450" y="720" text-anchor="middle" font-family="Vazirmatn" font-size="26" fill="${C.muted}">next-token prediction</text>`;
  return s;
})(), false);

ART['vis-multimodal'] = svgWrap(900, 760, (() => {
  let s = `<rect width="900" height="760" rx="36" fill="${C.bg2}"/>`;
  const cx = 450, cy = 380;
  s += `<circle cx="${cx}" cy="${cy}" r="150" fill="${C.violet}" fill-opacity="0.2" filter="url(#bigglow)"/>`;
  const nodes = [[160, 140, C.cyan, 'TEXT'], [740, 140, C.violet, 'IMAGE'], [160, 620, C.orange, 'AUDIO'], [740, 620, C.cyan, 'VIDEO']];
  nodes.forEach(n => {
    s += `<path d="M${n[0]} ${n[1]} Q${(n[0] + cx) / 2} ${cy} ${cx} ${cy}" stroke="${n[2]}" stroke-width="3" fill="none" stroke-dasharray="8 8" stroke-opacity="0.8"/>`;
    s += `<circle cx="${n[0]}" cy="${n[1]}" r="70" fill="${C.bg}" stroke="${n[2]}" stroke-width="3"/><text x="${n[0]}" y="${n[1] + 9}" text-anchor="middle" font-family="Vazirmatn" font-size="24" font-weight="800" fill="${n[2]}">${n[3]}</text>`;
  });
  s += `<circle cx="${cx}" cy="${cy}" r="92" fill="${C.bg}" stroke="url(#lCV)" stroke-width="5"/>`;
  s += bars(cx - 60, cx + 60, cy, 60, 9, 8);
  return s;
})(), false);

ART['vis-playground'] = svgWrap(900, 760, (() => {
  let s = `<rect width="900" height="760" rx="36" fill="${C.bg2}"/>`;
  s += `<rect x="40" y="40" width="820" height="60" rx="14" fill="${C.bg}"/><circle cx="76" cy="70" r="9" fill="${C.orange}"/><circle cx="104" cy="70" r="9" fill="${C.violet}"/><circle cx="132" cy="70" r="9" fill="${C.cyan}"/>`;
  s += `<text x="830" y="80" text-anchor="end" font-family="Vazirmatn" font-size="24" fill="${C.muted}">Playground — conceptual view</text>`;
  s += `<rect x="40" y="130" width="500" height="580" rx="20" fill="${C.bg}"/>`;
  ['System instructions', 'User prompt', 'Model response'].forEach((t, i) => {
    s += `<text x="70" y="${185 + i * 185}" font-family="Vazirmatn" font-size="24" font-weight="700" fill="${[C.violet, C.cyan, C.orange][i]}">${t}</text>`;
    for (let k = 0; k < 3; k++) s += `<rect x="70" y="${205 + i * 185 + k * 30}" width="${380 - k * 70}" height="12" rx="6" fill="${C.muted}" fill-opacity="0.25"/>`;
  });
  [['Model', 0.7], ['Temperature', 0.35], ['Max output', 0.6], ['Voice', 0.5]].forEach((p, i) => {
    const y = 180 + i * 130;
    s += `<text x="580" y="${y}" font-family="Vazirmatn" font-size="24" font-weight="700" fill="${C.text}">${p[0]}</text>`;
    s += `<rect x="580" y="${y + 30}" width="270" height="10" rx="5" fill="${C.muted}" fill-opacity="0.25"/><rect x="580" y="${y + 30}" width="${270 * p[1]}" height="10" rx="5" fill="url(#lCV)"/><circle cx="${580 + 270 * p[1]}" cy="${y + 35}" r="14" fill="${C.text}"/>`;
  });
  return s;
})(), false);

ART['vis-micsetup'] = svgWrap(900, 760, (() => {
  let s = `<rect width="900" height="760" rx="36" fill="${C.bg2}"/>`;
  // سر گوینده
  s += `<circle cx="690" cy="330" r="110" fill="${C.bg}" stroke="${C.muted}" stroke-width="4"/><path d="M600 470 Q690 560 780 470 L820 700 L560 700 Z" fill="${C.bg}" stroke="${C.muted}" stroke-width="4"/>`;
  s += mic(260, 330, 0.75);
  s += `<circle cx="420" cy="290" r="62" fill="none" stroke="${C.orange}" stroke-width="4" stroke-dasharray="6 6"/><text x="420" y="300" text-anchor="middle" font-family="Vazirmatn" font-size="22" font-weight="700" fill="${C.orange}">POP</text>`;
  s += `<line x1="320" y1="150" x2="590" y2="150" stroke="${C.cyan}" stroke-width="3" marker-end="url(#a)"/><text x="455" y="130" text-anchor="middle" font-family="Vazirmatn" font-size="26" font-weight="700" fill="${C.cyan}">~ 20 cm</text>`;
  s += `<line x1="320" y1="140" x2="320" y2="160" stroke="${C.cyan}" stroke-width="3"/><line x1="590" y1="140" x2="590" y2="160" stroke="${C.cyan}" stroke-width="3"/>`;
  for (let i = 0; i < 4; i++) s += `<path d="M${470 + i * 26} ${250} q 14 40 0 80" fill="none" stroke="${C.violet}" stroke-opacity="${0.8 - i * 0.18}" stroke-width="4"/>`;
  s += `<text x="450" y="720" text-anchor="middle" font-family="Vazirmatn" font-size="24" fill="${C.muted}">off-axis · pop filter · steady distance</text>`;
  return s;
})(), false);

ART['vis-mic'] = svgWrap(700, 900, `<circle cx="350" cy="420" r="200" fill="${C.violet}" fill-opacity="0.10" filter="url(#bigglow)"/><circle cx="350" cy="400" r="300" fill="none" stroke="${C.cyan}" stroke-opacity="0.25" stroke-dasharray="3 9"/>${mic(350, 420, 1.3)}`, false);

ART['wave-strip'] = svgWrap(1800, 200, `${bars(0, 1800, 100, 170, 120, 17, 'url(#lCVO)', 0.9)}`, false);
ART['wave-line'] = svgWrap(1800, 220, `${[0, 1, 2].map(i => wave(0, 1800, 110, 70 - i * 20, 0.009 + i * 0.003, i * 1.3, [C.cyan, C.violet, C.orange][i], i ? 2 : 4, i ? 0.5 : 0.95)).join('')}`, false);

// موج‌های قبل/بعد برای پس‌تولید
ART['wave-raw'] = svgWrap(800, 200, (() => { const r = rng(4); let s = ''; for (let i = 0; i < 160; i++) { const h = 20 + r() * 160 * (r() > 0.85 ? 1 : 0.5); s += `<rect x="${i * 5}" y="${100 - h / 2}" width="3" height="${h}" fill="${C.muted}" fill-opacity="0.7"/>`; } return s; })(), false);
ART['wave-clean'] = svgWrap(800, 200, (() => { const r = rng(4); let s = ''; for (let i = 0; i < 160; i++) { const t = i / 160; const h = 30 + 110 * Math.abs(Math.sin(t * 9)) * (0.7 + 0.3 * r()); s += `<rect x="${i * 5}" y="${100 - h / 2}" width="3" height="${h}" fill="url(#lCV)"/>`; } return s; })(), false);

async function renderAll(outDir) {
  fs.mkdirSync(outDir, { recursive: true });
  const out = {};
  for (const [name, svg] of Object.entries(ART)) {
    fs.writeFileSync(path.join(outDir, name + '.svg'), svg);
    const p = path.join(outDir, name + '.png');
    await sharp(Buffer.from(svg), { density: 96 }).png({ compressionLevel: 9 }).toFile(p);
    out[name] = p;
  }
  return out;
}

module.exports = { ART, renderAll, C };
if (require.main === module) renderAll(path.join(__dirname, '..', 'assets', 'art')).then(o => console.log(Object.keys(o).length + ' images'));
