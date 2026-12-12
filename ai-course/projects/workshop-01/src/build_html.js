// ساخت نسخهٔ HTML تعاملی از همان داده‌های اسلایدها
const fs = require('fs');
const path = require('path');
const QR = require('qrcode');
const { slides, SECTIONS, iconSvg, fa } = require('./shared');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'AI_Workshop_Session_01.html');
const artSvg = n => fs.readFileSync(path.join(ROOT, 'assets', 'art', n + '.svg'), 'utf8').replace(/<svg /, '<svg aria-hidden="true" ');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cyc = i => ['c-cyan', 'c-violet', 'c-orange'][i % 3];
const col = c => 'c-' + (c || 'cyan');
const I = (n, c) => iconSvg(n, c || 'currentColor', 24);
// تقسیم کلمه‌به‌کلمه برای انیمیشن تیتر (حفظ نیم‌فاصله درون کلمه)
const words = t => {
  const out = [];
  for (const w of esc(t).split(/ +/)) {
    const lat = /[A-Za-z]/.test(w), last = out[out.length - 1];
    if (lat && last && last.lat) last.t += ' ' + w; else out.push({ t: w, lat });
  }
  return out.map(o => {
    if (!o.lat) return `<span class="w">${o.t}</span>`;
    const m = o.t.match(/^(.*?)([:،؛.!?؟]*)$/);
    return `<span class="w"><span dir="ltr">${m[1]}</span>${m[2]}</span>`;
  }).join(' ');
};
const qrCache = {};
async function qrSvg(u) { if (!qrCache[u]) qrCache[u] = await QR.toString(u, { type: 'svg', margin: 2, errorCorrectionLevel: 'M', color: { dark: '#080D19', light: '#FFFFFF' } }); return qrCache[u]; }

const head = s => `<div class="kicker a">${esc(s.kicker)}</div><h2 class="title">${words(s.title)}</h2>`;
const srcs = s => (s.src && s.src.length) ? `<div class="sources a"><b>منابع:</b>${s.src.map(r => `<a href="${esc(r.u)}" target="_blank" rel="noopener">${esc(r.t)}</a>`).join('')}</div>` : '';
const bul = (items, c = 'c-cyan') => `<ul class="bul ${c}">${items.map(t => `<li class="a">${esc(t)}</li>`).join('')}</ul>`;
const player = (id, i, blind) => `<div class="card player ${cyc(i)} a" data-sample="${id}">
  <div class="top"><button class="pp" aria-label="پخش نمونهٔ ${id}">${I('play', '#080D19')}</button><h3>نمونهٔ ${id}</h3></div>
  <canvas width="600" height="140"></canvas>
  <input type="range" min="0" max="1000" value="0" aria-label="نوار زمان">
  <div class="row"><span class="t">0:00 / 0:00</span><label class="filebtn">${I('upload')}انتخاب فایل<input type="file" accept="audio/*" hidden></label></div>
  <div class="status"></div>
  <audio preload="metadata" src="audio/sample-${id}.mp3"></audio>
  ${blind ? `<button class="reveal-ans">نمایش پاسخ</button><div class="ans">؟</div>` : ''}
</div>`;

const L = {};
L.cover = async s => `<div class="cover-art">${artSvg('bg-cover').replace('<svg', '<svg style="width:1920px;height:1080px;position:absolute;left:0;top:0"')}</div>
<div class="livebars">${Array.from({ length: 56 }, () => '<i></i>').join('')}</div>
<div class="wrap"><div class="kicker a">${esc(s.kicker)}</div><h1 class="title">${words(s.title)}</h1><p class="sub a">${esc(s.sub)}</p><div class="meta a">${esc(s.meta)}</div></div>`;

L.audio4 = async s => `${head(s)}<div class="callout a" style="--c:var(--violet);text-align:center;margin-bottom:30px">${esc(s.sentence)}</div>
<div class="players">${s.samples.map((id, i) => player(id, i, false)).join('')}</div><p class="muted a" style="font-size:20px;margin-top:22px;text-align:center">${esc(s.hint)}</p>`;

L.roadmap = async s => {
  const n = s.stops.length, learn = s.variant === 'learn';
  const pts = s.stops.map((st, i) => ({ x: 1728 - (1728 / n) * (i + 0.5), y: learn ? 120 : (i % 2 ? 330 : 150) }));
  const d = 'M1728 ' + pts[0].y + ' ' + pts.map(p => `L${p.x} ${p.y}`).join(' ') + ` L0 ${pts[n - 1].y}`;
  let html = `${head(s)}<div class="road" style="height:${learn ? 360 : 560}px"><svg class="path" viewBox="0 0 1728 ${learn ? 360 : 560}" preserveAspectRatio="none"><path class="draw" d="${d}" fill="none" stroke="url(#roadg)" stroke-width="4" stroke-linejoin="round"/><defs><linearGradient id="roadg" x1="1" x2="0"><stop offset="0" stop-color="#34D9FF"/><stop offset=".5" stop-color="#8A63FF"/><stop offset="1" stop-color="#FFA64A"/></linearGradient></defs></svg>`;
  s.stops.forEach((st, i) => {
    html += `<button class="stop ${cyc(i)} a" style="right:${(1728 / n) * (i + 0.5)}px;top:${pts[i].y - 42}px;transform:translateX(50%)" ${st.go ? `data-go="${st.go}"` : ''}><div class="dot">${fa(i + 1)}</div><h4>${esc(st.t)}</h4><p>${esc(st.d)}</p></button>`;
  });
  html += `</div>`;
  if (s.links) html += `<div class="plats" style="grid-template-columns:repeat(3,1fr)">${(await Promise.all(s.links.map(async (l, i) => `<a class="card plat ${cyc(i)} a" href="${esc(l.u)}" target="_blank" rel="noopener"><div class="qr">${await qrSvg(l.u)}<div><h3>${esc(l.t)}</h3><div class="url">${esc(l.u.replace('https://', ''))}</div></div></div></a>`))).join('')}</div>`;
  else html += `<p class="muted a" style="text-align:center;font-size:22px">روی هر ایستگاه کلیک کنید تا به همان بخش بروید</p>`;
  return html;
};

L.orbit = async s => {
  const rx = 700, ry = 270;
  let h = `${head(s)}<p class="lead a">${esc(s.callout)}</p><div class="orbit"><div class="ring" style="width:${rx * 2}px;height:${ry * 2}px;margin:-${ry}px 0 0 -${rx}px"></div><div class="core a">${esc(s.center)}</div>`;
  s.items.forEach((it, i) => {
    const a = -Math.PI / 2 + (i / s.items.length) * Math.PI * 2;
    h += `<div class="sat card tint ${cyc(i)} a" style="right:calc(50% + ${(-rx * Math.cos(a)).toFixed(0)}px);top:calc(50% + ${(ry * Math.sin(a)).toFixed(0)}px)"><b>${esc(it.t)}</b><span class="en">${esc(it.en)}</span></div>`;
  });
  return h + `</div>`;
};

L.cards = async s => `${head(s)}<div class="grid" style="grid-template-columns:repeat(${s.cols},1fr)">${s.items.map((it, i) => `<div class="card fcard ${cyc(i)} ${s.reveal ? 'reveal' : ''} a"><div class="hd"><div class="ic">${I(it.icon, 'currentColor')}</div><span class="en">${esc(it.en)}</span></div><h3>${esc(it.t)}</h3><p>${esc(it.d)}</p>${s.reveal ? '<span class="hint">برای دیدن توضیح کلیک کنید</span>' : ''}</div>`).join('')}</div>
${s.bullets ? `<div class="card a" style="margin-top:26px">${bul(s.bullets)}</div>` : ''}`;

L.layers = async s => `${head(s)}<div class="layers">${s.items.map((it, i) => `<div class="layer a ${['c-orange', 'c-orange', 'c-violet', 'c-violet', 'c-cyan'][i]}" style="margin:0 ${i * 26}px"><b>${esc(it.t)}</b><span class="en">${esc(it.en)}</span><span class="d">${esc(it.d)}</span><span class="eg">${esc(it.eg)}</span></div>`).join('')}</div><p class="a" style="color:var(--orange);font-weight:800;font-size:22px;margin-top:18px">یک مدل ← چند محصول  ·  یک محصول ← چند مدل</p>`;

L.analogy = async s => `${head(s)}<div class="anal"><b class="a" style="text-align:center;color:var(--cyan);font-size:24px">هوش مصنوعی</b><span></span><b class="a" style="text-align:center;color:var(--orange);font-size:24px">رستوران</b><span></span>
${s.pairs.map(p => `<div class="pill c-cyan a">${esc(p.a)}</div><div class="arrow a">${I('left')}</div><div class="pill c-orange a">${esc(p.b)}</div><div class="muted a" style="font-size:25px">${esc(p.d)}</div>`).join('')}</div>`;

async function split(s, vis) {
  return `${head(s)}<div class="split"><div><div class="blist">${s.bullets.map((b, i) => `<div class="card bitem ${cyc(i)} a"><div class="num">${fa(i + 1)}</div><span>${esc(b)}</span></div>`).join('')}</div>
${s.links ? `<div class="a" style="margin-top:18px;font-size:26px;font-weight:800">${s.links.map(l => `<a class="ext" href="${esc(l.u)}" target="_blank" rel="noopener">${esc(l.t)}</a>`).join(' · ')}</div>` : ''}
${s.callout ? `<div class="callout a" style="margin-top:22px">${esc(s.callout)}</div>` : ''}</div><div class="vis a">${artSvg(vis)}</div></div>`;
}
L.split = s => split(s, 'vis-' + s.visual);
L.hub = s => split(s, 'vis-multimodal');

L.landscape = async s => `${head(s)}<div class="land">${s.groups.map(g => `<div class="card tint ${col(g.c)} a"><h3>${esc(g.t)}</h3>${g.items.map(t => `<div class="it en a">${esc(t)}</div>`).join('')}</div>`).join('')}</div>`;

L.eco = async s => `${head(s)}<div class="eco"><div><h4 class="a">محصولات و رابط‌ها</h4>${s.products.map((m, i) => `<div class="card m a"><b class="en" style="color:var(--${s.color})">${esc(m.t)}</b><span>${esc(m.d)}</span></div>`).join('')}</div>
<div><h4 class="a" style="color:var(--${s.color})">مدل‌ها (در تاریخ تحقیق)</h4>${s.models.map(m => `<div class="card m a"><b class="en">${esc(m.t)}</b><span>${esc(m.d)}</span></div>`).join('')}</div>
<div class="card tint brandtile ${col(s.color)} a"><div class="bn en">${esc(s.brand)}</div><div class="flowwave" style="height:70px">${Array.from({ length: 40 }, () => '<i></i>').join('')}</div><p>${esc(s.note)}</p></div></div>`;

L.table = async s => {
  const tmpl = `grid-template-columns:${s.compact ? '250px' : '260px'} repeat(${s.cols.length - 1},1fr)`;
  const cls = c => /✔/.test(c) ? 'ok' : /آزمایش|بررسی|؟/.test(c) ? 'tst' : '';
  return `${head(s)}<div class="tbl ${s.compact ? 'compact' : ''}" data-table><div class="tr h a" style="${tmpl}">${s.cols.map((c, i) => `<div data-col="${i}">${esc(c)}</div>`).join('')}</div>
${s.rows.map(r => `<div class="tr a" style="${tmpl}">${r.map((c, i) => `<div data-col="${i}" class="${cls(c)}">${esc(c)}</div>`).join('')}</div>`).join('')}</div><p class="legend a">${esc(s.legend)} · روی عنوان هر ستون کلیک کنید تا برجسته شود.</p>`;
};

L.quiz = async s => `${head(s)}<div class="quiz" data-quiz>${s.questions.map((q, i) => `<div class="q a" data-a="${q.a}"><h4>${fa(i + 1)}. ${esc(q.q)}</h4><div class="opts">${q.opts.map((o, j) => `<button class="opt" data-i="${j}">${esc(o)}</button>`).join('')}</div><div class="why" data-why="${esc(q.why)}"></div></div>`).join('')}
<div class="score a">امتیاز: <span>۰</span> از ${fa(s.questions.length)}</div></div>`;

L.access4 = async s => `${head(s)}<div class="access">${s.items.map((it, i) => `<div class="card tint ${cyc(i)} a" style="height:${400 + i * 50}px"><div class="ic">${I(it.icon)}</div><h3>${esc(it.t)}</h3><p>${esc(it.d)}</p><span class="who">مناسب: ${esc(it.who)}</span></div>`).join('')}</div>
<div class="a" style="display:flex;justify-content:space-between;color:var(--muted);font-size:20px;margin-top:14px"><span>ساده و سریع</span><span>فنی و انعطاف‌پذیر</span></div>`;

L.platforms = async s => {
  const n = s.items.length, cols = n === 4 ? 2 : (n <= 3 ? n : 3);
  const cards = await Promise.all(s.items.map(async (it, i) => `<a class="card plat ${cyc(i)} a" href="${esc(it.url)}" target="_blank" rel="noopener" title="${esc(it.url)}"><span class="go">${I('external')}</span>
<div class="hd"><div class="mono">${esc(it.name.split(/\s+/).map(p => p[0]).join('').slice(0, 2))}</div><div><h3>${esc(it.name)}</h3><div class="url">${esc(it.url.replace(/^https:\/\//, '').replace(/\/$/, ''))}</div></div></div>
<p>${esc(it.d)}</p><div class="caps">${esc(it.caps)}</div>${it.qr && n <= 4 ? `<div class="qr">${await qrSvg(it.url)}<span>برای باز کردن در موبایل اسکن کنید</span></div>` : ''}</a>`));
  return `${head(s)}<div class="plats" style="grid-template-columns:repeat(${cols},1fr)">${cards.join('')}</div>`;
};

L.code = async s => `${head(s)}<div class="codewrap"><pre class="code a">${esc(s.code)}</pre><div class="steps">${s.steps.map((st, i) => `<div class="card step ${cyc(i)} a"><div class="num">${fa(i + 1)}</div><div><b>${esc(st.t)}</b><span>${esc(st.d)}</span></div></div>`).join('')}</div></div><div class="callout a" style="margin-top:26px">${esc(s.callout)}</div>`;

L.prompt = async s => `${head(s)}<div class="pgrid">${s.items.map((it, i) => s.mode === 'voice'
  ? `<div class="card pcard copy ${cyc(i)} a" data-copy="${esc(it.en)}"><h4>${esc(it.t)}</h4><p class="enp">${esc(it.en)}</p><p class="muted" style="font-size:21px;margin-top:10px">${esc(it.fa)}</p></div>`
  : `<div class="card pcard ${cyc(i)} a"><h4>${esc(it.t)}<span class="tag">${esc(it.en)}</span></h4><p class="fa">«${esc(it.fa)}»</p></div>`).join('')}</div><div class="callout a" style="--c:var(--cyan);margin-top:24px">${esc(s.callout)}</div>`;

L.divider = async s => `<div class="wrap"><div class="num-big a">${esc(s.num)}</div><div class="kicker a">${esc(s.kicker)}</div><h2 class="title">${words(s.title)}</h2><p class="sub a">${esc(s.sub)}</p></div>`;

L.flow = async s => `${head(s)}<div class="flow">${s.steps.map((st, i) => `<div class="card tint fstep ${cyc(i)} a"><span class="k">${fa(i + 1)}</span><b>${esc(st.t)}</b><span>${esc(st.d)}</span></div>`).join('')}</div>
<div class="flowwave a">${Array.from({ length: 110 }, () => '<i></i>').join('')}</div>
<div class="two"><div class="card c-cyan a"><h4>کاربردها</h4>${bul(s.uses, 'c-cyan')}</div><div class="card c-orange a"><h4>محدودیت‌ها</h4>${bul(s.limits, 'c-orange')}</div></div>`;

L.compare2 = async s => {
  const side = (p, c) => `<div class="card tint ${c} a"><h3>${esc(p.t)}</h3><div class="sub">${esc(p.sub)}</div>${p.items.map((t, j) => s.variant === 'text' && j === 0 ? `<p class="q1">${esc(t)}</p>` : `<p style="font-size:26px;margin-bottom:12px">— ${esc(t)}</p>`).join('')}</div>`;
  return `${head(s)}<div class="cmp">${side(s.left, 'c-violet')}<div class="vs a">VS</div>${side(s.right, 'c-cyan')}</div>${s.callout ? `<div class="callout a" style="margin-top:26px">${esc(s.callout)}</div>` : ''}`;
};

L.dialogue = async s => `${head(s)}<div class="dlg"><div>${s.lines.map((l, i) => `<div class="bubble ${i % 2 ? 'l' : 'r'} ${col(l.c)} a"><small>${esc(l.who)}</small><p>${esc(l.t)}</p></div>`).join('')}</div><div class="card a"><div class="flowwave" style="height:90px;margin-top:0">${Array.from({ length: 50 }, () => '<i></i>').join('')}</div>${bul(s.bullets)}</div></div>`;

L.steps7 = async s => {
  const n = s.items.length, step = 1728 / n;
  let h = `${head(s)}<div class="s7"><svg class="path" viewBox="0 0 1728 640" style="position:absolute;inset:0;width:100%;height:100%"><path class="draw" d="M1728 300 C 1500 200, 1300 400, 1100 300 S 700 200, 500 300 S 150 400, 0 300" fill="none" stroke="#8A63FF" stroke-width="3" stroke-opacity=".7"/></svg>`;
  s.items.forEach((it, i) => {
    const up = i % 2 === 0;
    h += `<div class="node ${cyc(i)} a" style="right:${step * (i + 0.5)}px;top:${up ? 40 : 248}px">${up ? `<div class="card lbl"><b>${esc(it.t)}</b><span>${esc(it.d)}</span></div><div class="dot" style="margin-top:28px">${fa(i + 1)}</div>` : `<div class="dot">${fa(i + 1)}</div><div class="card lbl" style="margin-top:28px"><b>${esc(it.t)}</b><span>${esc(it.d)}</span></div>`}</div>`;
  });
  return h + `</div><p class="a" style="text-align:center;color:var(--orange);font-weight:800;font-size:28px;margin-top:-40px">۷۰٪ کیفیت پیش از دکمهٔ «تولید» ساخته می‌شود</p>`;
};

L.tips = async s => `${head(s)}<div class="tips">${s.items.map((it, i) => `<div class="card tip ${cyc(i)} a"><h4>${fa(i + 1)}  ${esc(it.t)}</h4><div class="bad">${esc(it.bad)}</div><div class="good">${esc(it.good)}</div></div>`).join('')}</div>`;

L.voicechoice = async s => `${head(s)}<div class="vchoice">${s.items.map((it, i) => `<div class="card vc ${cyc(i)} a"><h4>${esc(it.t)}<span class="en">${esc(it.en)}</span></h4><p>${esc(it.d)}</p><div class="meter"><i style="--v:${it.v * 100}%"></i></div></div>`).join('')}<div class="micvis a" style="grid-column:3;grid-row:1/4">${artSvg('vis-mic')}</div></div>`;

L.tool = async s => `${head(s)}<div class="tool"><div class="steps">${s.steps.map((st, i) => `<div class="card step ${cyc(i)} a"><div class="num">${fa(i + 1)}</div><div><b>${esc(st.t)}</b><span>${esc(st.d)}</span></div></div>`).join('')}</div>
<div>${s.codeText ? `<pre class="code a" style="font-size:19px">${esc(s.codeText)}</pre>` : `<div class="card tint ${col(s.color)} bn a">${esc(s.brand)}</div>`}
${s.facts.map(f => `<div class="callout fact a" style="--c:var(--${/هشدار|منسوخ|محدود|تأیید نکردیم/.test(f) ? 'orange' : 'cyan'})">${esc(f)}</div>`).join('')}</div></div>`;

L.blind = async s => {
  const crit = s.criteria;
  return `${head(s)}<p class="muted a" style="font-size:22px;margin:-20px 0 18px">متن یکسان: ${esc(s.sentence)}</p>
<div class="players blindtop">${s.samples.map((id, i) => player(id, i, true)).join('')}</div>
<div class="scoring" data-scoring><div class="sgrid a"><div class="hh">معیار (۱ تا ۵)</div>${s.samples.map(id => `<div class="hh">نمونهٔ ${id}</div>`).join('')}
${crit.map((c, ci) => `<div class="cr">${esc(c)}</div>${s.samples.map((id, si) => `<div><div class="rate ${cyc(si)}" data-c="${ci}" data-s="${id}">${[1, 2, 3, 4, 5].map(v => `<button data-v="${v}">${fa(v)}</button>`).join('')}</div></div>`).join('')}`).join('')}</div>
<div class="card board a"><h4 style="font-size:26px">رتبه‌بندی زنده</h4>${s.samples.map((id, i) => `<div class="bar ${cyc(i)}" data-bar="${id}"><b>نمونهٔ ${id}</b><div class="tr2"><i></i></div><span class="v">۰</span></div>`).join('')}<button class="tbtn" data-reset>${I('reset')}پاک کردن امتیازها</button></div></div>`;
};

L.stats = async s => `${head(s)}<div class="stats">${s.cards.map(c => `<div class="card tint ${col(c.c)} a"><h3>${esc(c.t)}</h3><div class="big" data-count>${esc(c.big)}</div><div class="unit">${esc(c.unit)}</div>${bul(c.items, col(c.c))}</div>`).join('')}</div><div class="callout a" style="margin-top:26px">${esc(s.callout)}</div>`;

L.timeline = async s => `${head(s)}<div class="tl"><div>${s.items.map((it, i) => `<div class="row ${cyc(i)} a"><div class="num">${fa(i + 1)}</div><div class="card"><b>${esc(it.t)}</b><span class="muted">${esc(it.d)}</span></div></div>`).join('')}<div class="callout a" style="--c:var(--cyan)">${esc(s.callout)}</div></div><div class="micvis a">${artSvg('vis-mic')}</div></div>`;

L.ethics = async s => `${head(s)}<div class="eth">${s.items.map((it, i) => `<div class="card ${i === 2 || i === 3 ? 'c-orange' : cyc(i)} a"><div class="ic">${I(it.icon)}</div><div><h4>${esc(it.t)}</h4><p>${esc(it.d)}</p></div></div>`).join('')}</div><div class="rule a">⚑ ${esc(s.rule)}</div>`;

L.problems = async s => `${head(s)}<div class="probs">${s.items.map(it => `<div class="card prob c-orange a"><div class="ic">${I('alert')}</div><div><h4>${esc(it.t)}</h4><p><b>راه‌حل:</b> ${esc(it.fix)}</p></div></div>`).join('')}</div><p class="a" style="text-align:center;color:var(--orange);font-weight:800;font-size:26px;margin-top:24px">قبل از عوض کردن ابزار، متن را اصلاح کنید.</p>`;

L.post = async s => `${head(s)}<div class="waves"><div class="a"><div class="lab muted">خام</div>${artSvg('wave-raw')}</div><div class="arrow a" style="text-align:center;color:var(--orange)">${I('left')}</div><div class="a"><div class="lab" style="color:var(--cyan)">پردازش‌شده</div>${artSvg('wave-clean')}</div></div>
<div class="pgrid2">${s.items.map((it, i) => `<div class="card ${cyc(i)} a"><h4>${fa(i + 1)}  ${esc(it.t)}<span class="en">${esc(it.en)}</span></h4><p>${esc(it.d)}</p></div>`).join('')}</div>`;

L.project = async s => `${head(s)}<div class="callout a" style="--c:var(--violet)">${esc(s.brief)}</div><div class="proj">${s.steps.map((st, i) => `<div class="card tint ps ${cyc(i)} a"><div class="n">${fa(i + 1)}</div><b>${esc(st.t)}</b><span>${esc(st.d)}</span><div class="m">⏱ ${esc(st.m)}</div></div>`).join('')}
<div class="card a"><h4 style="color:var(--orange);font-size:26px;margin-bottom:14px">تحویل‌دادنی‌ها</h4>${bul(s.deliver)}<div class="timer" data-timer="1800" style="margin-top:20px">30:00</div><div style="display:flex;gap:10px;justify-content:center;margin-top:10px"><button class="tbtn" data-tstart>${I('play')}شروع</button><button class="tbtn" data-treset>${I('reset')}ریست</button></div></div></div>`;

L.checklist = async s => `${head(s)}<div class="chk" data-check>${s.items.map((t, i) => `<button class="${cyc(i)} a"><span class="bx"></span>${esc(t)}</button>`).join('')}</div><div class="chkprog a">تیک‌خورده: <b>۰</b> از ${fa(s.items.length)}</div>`;

L.ending = async s => `<div class="kicker a">${esc(s.kicker)}</div><h2 class="bigq">${words(s.title)}</h2><p class="sub a">${esc(s.sub)}</p>`;

const BG = { cover: null, divider: 'bg-divider', ending: 'bg-ending' };

(async () => {
  let body = '';
  for (const s of slides) {
    const inner = await L[s.layout](s);
    const bg = s.layout in BG ? BG[s.layout] : null;
    body += `<section class="slide s-${s.layout}${bg ? ' bgimg' : ''}" data-n="${s.n}" data-sec="${s.sec}" data-layout="${s.layout}"${bg ? ` style="--bgimg:url(assets/art/${bg}.svg)"` : ''} aria-label="${esc(s.title)}">${inner}${srcs(s)}</section>\n`;
  }
  const data = slides.map(s => ({ n: s.n, sec: s.sec, secName: SECTIONS[s.sec], title: s.title, time: s.time, notes: s.notes, layout: s.layout, src: s.src || [] }));
  const icons = { play: I('play', '#080D19'), pause: I('pause', '#080D19') };
  const css = fs.readFileSync(path.join(__dirname, 'web', 'style.css'), 'utf8');
  const app = fs.readFileSync(path.join(__dirname, 'web', 'app.js'), 'utf8');
  const html = `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>شناخت مدل‌ها و تولید صوت با هوش مصنوعی — جلسهٔ اول</title>
<meta name="description" content="ارائهٔ تعاملی کارگاه آموزش هوش مصنوعی، جلسهٔ اول — تاریخ تحقیق ۲۰۲۶-۱۱-۲۵">
<style>${css}</style>
</head>
<body>
<canvas id="bgfx" aria-hidden="true"></canvas>
<div id="prog"></div>
<div id="viewport"><main id="stage">
${body}</main></div>
<nav id="bar" aria-label="ناوبری ارائه">
  <div class="grp"><button id="bPrev" title="قبلی (→)">${I('right')}</button><span id="count"></span><button id="bNext" title="بعدی (←)">${I('left')}</button><button id="bHome" title="فهرست مطالب">${I('home')}</button><button id="bMenu" title="بخش‌ها (M)">${I('menu')}</button></div>
  <span id="sec"></span>
  <div class="grp"><button id="bNotes" title="یادداشت سخنران (N)">${I('notes')}</button><button id="bFull" title="تمام‌صفحه (F)">${I('full')}</button></div>
</nav>
<div id="menu" role="dialog" aria-label="فهرست اسلایدها"><button class="tbtn close" id="mClose">${I('x')} بستن</button><h2>فهرست اسلایدها</h2><div class="cols"></div></div>
<aside id="notes" aria-live="polite"></aside>
<div class="toast" id="toast"></div>
<script src="vendor/gsap.min.js"></script>
<script src="audio/answers.js"></script>
<script>window.DECK=${JSON.stringify(data)};window.SECTIONS=${JSON.stringify(SECTIONS)};window.ICONS=${JSON.stringify(icons)};</script>
<script>${app}</script>
</body>
</html>`;
  fs.writeFileSync(OUT, html);
  console.log('HTML written', OUT, (html.length / 1024).toFixed(0) + 'KB');
})().catch(e => { console.error(e); process.exit(1); });
