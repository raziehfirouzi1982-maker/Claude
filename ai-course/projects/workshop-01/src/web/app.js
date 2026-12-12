(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const FA = n => String(n).replace(/[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const G = window.gsap;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const slides = $$('.slide');
  const N = slides.length;
  let cur = -1, busy = false;
  const store = {
    get(k, d) { try { const v = localStorage.getItem('aiw1:' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('aiw1:' + k, JSON.stringify(v)); } catch (e) { } }
  };
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 1800); }

  // ---------- مقیاس صحنه ----------
  function fit() {
    const s = Math.min(innerWidth / 1920, innerHeight / 1080);
    $('#stage').style.transform = `translate(-50%,-50%) scale(${s})`;
  }
  addEventListener('resize', fit); fit();

  // ---------- پس‌زمینهٔ زنده: شبکهٔ عصبی ↔ موج صوتی ----------
  const cv = $('#bgfx'), cx = cv.getContext('2d');
  let W, H, DPR, P = [], mode = 0, modeT = 0, t0 = performance.now();
  function rs() { DPR = Math.min(2, devicePixelRatio || 1); W = cv.width = innerWidth * DPR; H = cv.height = innerHeight * DPR; cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px'; }
  addEventListener('resize', rs); rs();
  for (let i = 0; i < 90; i++) P.push({ x: Math.random(), y: Math.random(), vx: (Math.random() - .5) * .00025, vy: (Math.random() - .5) * .00025, c: i % 7 === 0 ? '#FFA64A' : i % 3 === 0 ? '#8A63FF' : '#34D9FF', r: 1 + Math.random() * 2.2, k: i / 90 });
  const AUDIO_SECS = ['audio', 'voice', 'tools', 'clone', 'quality'];
  function frame(now) {
    const t = (now - t0) / 1000;
    modeT += ((mode) - modeT) * 0.03;
    cx.clearRect(0, 0, W, H);
    const pts = P.map((p, i) => {
      p.x += p.vx; p.y += p.vy; if (p.x < 0 || p.x > 1) p.vx *= -1; if (p.y < 0 || p.y > 1) p.vy *= -1;
      const wx = p.k, lane = (i % 3) - 1;
      const wy = 0.86 + lane * 0.025 + Math.sin(wx * 12 + t * 1.2 + lane) * 0.035 * Math.sin(Math.PI * wx);
      return { x: (p.x * (1 - modeT) + wx * modeT) * W, y: (p.y * (1 - modeT) + wy * modeT) * H, c: p.c, r: p.r };
    });
    const maxD = (150 - modeT * 60) * DPR;
    cx.lineWidth = DPR;
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      const dx = pts[i].x - pts[j].x, dy = pts[i].y - pts[j].y, d = Math.hypot(dx, dy);
      if (d < maxD) { cx.strokeStyle = pts[i].c; cx.globalAlpha = (1 - d / maxD) * 0.22; cx.beginPath(); cx.moveTo(pts[i].x, pts[i].y); cx.lineTo(pts[j].x, pts[j].y); cx.stroke(); }
    }
    for (const p of pts) { cx.globalAlpha = .85; cx.fillStyle = p.c; cx.beginPath(); cx.arc(p.x, p.y, p.r * DPR, 0, 7); cx.fill(); }
    cx.globalAlpha = 1;
    if (!reduce) requestAnimationFrame(frame);
  }
  const bgGrad = document.createElement('style');
  bgGrad.textContent = 'body{background:radial-gradient(1200px 700px at 85% 0%,rgba(138,99,255,.22),transparent 60%),radial-gradient(1000px 600px at 0% 100%,rgba(52,217,255,.12),transparent 60%),#080D19}';
  document.head.appendChild(bgGrad);
  requestAnimationFrame(frame);

  // ---------- تقسیم و آماده‌سازی ----------
  $$('.draw').forEach(p => { try { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; p._L = L; } catch (e) { } });
  // ارتفاع تصادفی ستون‌های موج
  $$('.flowwave, .livebars').forEach(w => $$('i', w).forEach((b, i, a) => { const e = Math.sin(Math.PI * i / a.length); b.style.height = (12 + e * 80 * (.35 + Math.random() * .65)) + '%'; }));

  // ---------- انیمیشن ورود ----------
  const loops = [];
  function killLoops() { while (loops.length) loops.pop().kill(); }
  function enter(sl, dir) {
    if (!G || reduce) { sl.classList.add('active'); return; }
    const tl = G.timeline({ defaults: { ease: 'expo.out' } });
    const layout = sl.dataset.layout;
    G.set(sl, { autoAlpha: 1, x: 0, filter: 'blur(0px)' });
    const kick = $$('.kicker', sl);
    const ws = $$('.title .w, .bigq .w', sl);
    const items = $$('.a', sl).filter(e => !e.classList.contains('kicker'));
    // شروع قوی: کیکر با ماسک
    tl.fromTo(kick, { clipPath: 'inset(0 0 0 100%)', autoAlpha: 1 }, { clipPath: 'inset(0 0 0 0%)', duration: .7, ease: 'power3.inOut' }, 0);
    // تیتر کلمه‌به‌کلمه با anticipation و follow-through
    tl.fromTo(ws, { yPercent: 115, autoAlpha: 0, rotate: -3, filter: 'blur(8px)' }, { yPercent: 0, autoAlpha: 1, rotate: 0, filter: 'blur(0px)', duration: 1.0, stagger: layout === 'ending' ? .14 : .07, ease: 'back.out(1.6)' }, .15);
    tl.fromTo(items, { y: 46, autoAlpha: 0, scale: .965 }, { y: 0, autoAlpha: 1, scale: 1, duration: .85, stagger: Math.min(.06, 1.6 / Math.max(items.length, 1)), ease: 'power3.out' }, .35);
    // خطوط مسیر
    $$('.draw', sl).forEach(p => tl.fromTo(p, { strokeDashoffset: p._L }, { strokeDashoffset: 0, duration: 1.8, ease: 'power2.inOut' }, .3));
    $$('.meter i', sl).forEach((m, i) => tl.fromTo(m, { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: 'expo.out' }, .6 + i * .08));
    // حرکت‌های امضادار هر چیدمان
    if (layout === 'cover') {
      tl.fromTo($('.cover-art', sl), { scale: 1.18, autoAlpha: 0, filter: 'blur(14px)' }, { scale: 1, autoAlpha: 1, filter: 'blur(0px)', duration: 2.2, ease: 'expo.out' }, 0);
      const bars = $$('.livebars i', sl);
      tl.fromTo(bars, { scaleY: 0 }, { scaleY: 1, duration: .9, stagger: { each: .012, from: 'center' }, ease: 'back.out(2)' }, .5);
      loops.push(G.to(bars, { scaleY: () => .35 + Math.random() * .9, duration: .42, ease: 'sine.inOut', stagger: { each: .02, from: 'random', repeat: -1, yoyo: true } }));
    }
    if (layout === 'divider') {
      tl.fromTo($('.num-big', sl), { scale: .4, autoAlpha: 0, rotate: -8 }, { scale: 1, autoAlpha: 1, rotate: 0, duration: 1.4, ease: 'elastic.out(1,.55)' }, .1);
      loops.push(G.fromTo(sl, { backgroundPosition: '0% 50%' }, { backgroundPosition: '100% 50%', duration: 12, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
    }
    if (layout === 'ending') {
      const last = ws.slice(-3); last.forEach(w => w.classList.add('gradtext'));
      tl.fromTo(last, { scale: 1.25 }, { scale: 1, duration: 1.2, ease: 'elastic.out(1,.5)' }, '-=.5');
    }
    if (layout === 'orbit') {
      const sats = $$('.sat', sl);
      tl.fromTo(sats, { x: 0, y: 0, scale: .2 }, { scale: 1, duration: 1.1, stagger: .06, ease: 'back.out(1.8)' }, .4);
      loops.push(G.to($('.core', sl), { scale: 1.06, duration: 1.6, yoyo: true, repeat: -1, ease: 'sine.inOut' }));
    }
    if (layout === 'stats') tl.fromTo($$('.big', sl), { scale: .5, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 1.3, ease: 'elastic.out(1,.5)', stagger: .2 }, .5);
    if (layout === 'compare2') tl.fromTo($('.vs', sl), { scale: 0, rotate: -180 }, { scale: 1, rotate: 0, duration: 1.1, ease: 'back.out(2.2)' }, .7);
    if (layout === 'dialogue') $$('.bubble', sl).forEach((b, i) => tl.fromTo(b, { x: i % 2 ? -60 : 60, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: .8, ease: 'back.out(1.4)' }, .8 + i * .7));
    const fw = $$('.flowwave i, .player canvas', sl).filter(e => e.tagName === 'I');
    if (fw.length) loops.push(G.to(fw, { scaleY: () => .4 + Math.random() * .8, duration: .5, ease: 'sine.inOut', stagger: { each: .015, from: 'random', repeat: -1, yoyo: true } }));
    return tl;
  }

  function go(n, opts = {}) {
    n = Math.max(0, Math.min(N - 1, n));
    if (n === cur || busy) return;
    const prev = slides[cur], next = slides[n], dir = n > cur ? 1 : -1;
    busy = true; killLoops();
    const done = () => { busy = false; };
    if (prev) {
      prev.classList.remove('active');
      if (G && !reduce) G.to(prev, { autoAlpha: 0, x: 90 * dir, filter: 'blur(10px)', duration: .45, ease: 'power2.in', onComplete: () => G.set(prev, { x: 0, filter: 'none' }) });
      else prev.style.visibility = 'hidden';
    }
    cur = n;
    next.classList.add('active');
    if (G && !reduce) { G.set(next, { autoAlpha: 0 }); G.delayedCall(prev ? .3 : 0, () => { G.fromTo(next, { x: -70 * dir }, { x: 0, duration: .9, ease: 'expo.out' }); enter(next, dir); setTimeout(done, 350); }); }
    else { next.style.visibility = 'visible'; next.style.opacity = 1; done(); }
    const sec = next.dataset.sec; mode = AUDIO_SECS.includes(sec) ? 1 : 0;
    $('#count').textContent = `${FA(n + 1)} / ${FA(N)}`;
    $('#sec').textContent = window.SECTIONS[sec] || '';
    $('#prog').style.width = ((n + 1) / N * 100) + '%';
    if (!opts.noHash) history.replaceState(null, '', '#' + (n + 1));
    renderNotes(); $$('#menu .sec button').forEach(b => b.classList.toggle('cur', +b.dataset.n === n + 1));
    $$('audio').forEach(a => { if (!next.contains(a)) a.pause(); });
  }
  const next = () => go(cur + 1), prev = () => go(cur - 1);

  // ---------- نوار ناوبری، منو، یادداشت ----------
  $('#bNext').onclick = next; $('#bPrev').onclick = prev; $('#bHome').onclick = () => go(2);
  const menu = $('#menu');
  $('#bMenu').onclick = () => menu.classList.toggle('open'); $('#mClose').onclick = () => menu.classList.remove('open');
  const bySec = {}; window.DECK.forEach(d => (bySec[d.sec] = bySec[d.sec] || []).push(d));
  $('.cols', menu).innerHTML = Object.keys(bySec).map(k => `<div class="sec"><h3>${window.SECTIONS[k]}</h3>${bySec[k].map(d => `<button data-n="${d.n}">${FA(d.n)}. ${d.title}</button>`).join('')}</div>`).join('');
  $$('.sec button', menu).forEach(b => b.onclick = () => { menu.classList.remove('open'); go(+b.dataset.n - 1); });
  const notes = $('#notes');
  $('#bNotes').onclick = () => { notes.classList.toggle('open'); renderNotes(); };
  function renderNotes() {
    if (!notes.classList.contains('open') || cur < 0) return;
    const d = window.DECK[cur];
    notes.innerHTML = `<h4>یادداشت سخنران — اسلاید ${FA(d.n)} · ⏱ ${FA(d.time || 3)} دقیقه</h4>${d.notes.replace(/</g, '&lt;')}${d.src.length ? '\n\nمنابع:\n' + d.src.map(s => `<a href="${s.u}" target="_blank" rel="noopener">${s.t}</a>`).join('\n') : ''}`;
  }
  $('#bFull').onclick = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); else document.exitFullscreen(); };
  addEventListener('keydown', e => {
    if (e.target.closest('input,textarea')) return;
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'PageDown' || k === ' ' || k === 'ArrowDown') { e.preventDefault(); next(); }
    else if (k === 'ArrowRight' || k === 'PageUp' || k === 'ArrowUp') { e.preventDefault(); prev(); }
    else if (k === 'Home') go(0); else if (k === 'End') go(N - 1);
    else if (k === 'n' || k === 'N' || k === 'ی') $('#bNotes').click();
    else if (k === 'm' || k === 'M' || k === 'پ') $('#bMenu').click();
    else if (k === 'f' || k === 'F' || k === 'ب') $('#bFull').click();
    else if (k === 'Escape') { menu.classList.remove('open'); notes.classList.remove('open'); }
  });
  let mt; addEventListener('mousemove', () => { $('#bar').classList.add('show'); clearTimeout(mt); mt = setTimeout(() => $('#bar').classList.remove('show'), 2200); });
  // لمس: سوایپ
  let tx = null; addEventListener('touchstart', e => tx = e.touches[0].clientX, { passive: true });
  addEventListener('touchend', e => { if (tx == null) return; const d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 60) d > 0 ? next() : prev(); tx = null; });

  // ---------- اجزای تعاملی ----------
  $$('[data-go]').forEach(b => b.addEventListener('click', () => go(+b.dataset.go - 1)));
  $$('.fcard.reveal').forEach(c => c.addEventListener('click', () => c.classList.toggle('open')));
  $$('.pcard.copy').forEach(c => c.addEventListener('click', () => {
    const t = c.dataset.copy;
    const ok = () => { c.classList.add('copied'); setTimeout(() => c.classList.remove('copied'), 1600); toast('پرامپت کپی شد'); };
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(ok, () => toast('کپی ممکن نشد؛ متن را دستی انتخاب کنید')); else toast('کپی در این مرورگر پشتیبانی نمی‌شود');
  }));
  // جدول: برجسته‌سازی ستون
  $$('[data-table]').forEach(tb => $$('.tr.h > div', tb).forEach(h => h.addEventListener('click', () => {
    const c = h.dataset.col, on = !h.classList.contains('col-hl');
    $$('[data-col]', tb).forEach(x => x.classList.toggle('col-hl', on && x.dataset.col === c && c !== '0'));
  })));
  // آزمون
  $$('[data-quiz]').forEach(qz => {
    let score = 0;
    $$('.q', qz).forEach(q => $$('.opt', q).forEach(o => o.addEventListener('click', () => {
      if (q.dataset.done) return;
      const right = +o.dataset.i === +q.dataset.a;
      if (right) { o.classList.add('right'); q.dataset.done = 1; score++; $('.score span', qz).textContent = FA(score); $('.why', q).textContent = '✓ ' + $('.why', q).dataset.why; if (G) G.fromTo(o, { scale: .9 }, { scale: 1, duration: .6, ease: 'elastic.out(1,.4)' }); }
      else { o.classList.add('wrong'); setTimeout(() => o.classList.remove('wrong'), 600); $('.why', q).textContent = 'دوباره امتحان کنید…'; }
    })));
  });
  // چک‌لیست
  $$('[data-check]').forEach(ch => {
    const st = store.get('check', {});
    const upd = () => { const n = $$('button.on', ch).length; ch.nextElementSibling.querySelector('b').textContent = FA(n); };
    $$('button', ch).forEach((b, i) => { if (st[i]) b.classList.add('on'); b.addEventListener('click', () => { b.classList.toggle('on'); st[i] = b.classList.contains('on'); store.set('check', st); upd(); }); });
    upd();
  });
  // زمان‌سنج پروژه
  $$('[data-timer]').forEach(el => {
    const total = +el.dataset.timer; let left = total, iv = null;
    const show = () => { el.textContent = String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0'); };
    const card = el.parentElement;
    $('[data-tstart]', card).onclick = () => { if (iv) { clearInterval(iv); iv = null; return; } iv = setInterval(() => { left = Math.max(0, left - 1); show(); if (!left) { clearInterval(iv); iv = null; toast('زمان پروژه تمام شد!'); } }, 1000); };
    $('[data-treset]', card).onclick = () => { clearInterval(iv); iv = null; left = total; show(); };
  });

  // ---------- پخش‌کنندهٔ صوت ----------
  const fmt = s => isFinite(s) ? Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') : '0:00';
  function drawWave(cvs, peaks, prog, color) {
    const c = cvs.getContext('2d'), w = cvs.width, h = cvs.height, n = peaks.length, bw = w / n;
    c.clearRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      const x = w - (i + 1) * bw; // راست به چپ
      const v = Math.max(.04, peaks[i]) * h * .9;
      c.fillStyle = i / n <= prog ? color : 'rgba(166,178,199,.35)';
      c.fillRect(x + bw * .2, (h - v) / 2, bw * .6, v);
    }
  }
  function fakePeaks(seed) { const a = []; let s = seed; for (let i = 0; i < 90; i++) { s = (s * 9301 + 49297) % 233280; const e = Math.sin(Math.PI * i / 90); a.push((.25 + .75 * s / 233280) * (.3 + .7 * e)); } return a; }
  async function realPeaks(buf) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext; const ac = new AC();
      const ab = await ac.decodeAudioData(buf); const d = ab.getChannelData(0), n = 90, step = Math.floor(d.length / n), out = [];
      for (let i = 0; i < n; i++) { let m = 0; for (let j = 0; j < step; j += 32) m = Math.max(m, Math.abs(d[i * step + j] || 0)); out.push(m); }
      const mx = Math.max(...out) || 1; ac.close && ac.close(); return out.map(v => v / mx);
    } catch (e) { return null; }
  }
  const players = $$('.player');
  players.forEach((pl, idx) => {
    const au = $('audio', pl), btn = $('.pp', pl), rng = $('input[type=range]', pl), tt = $('.t', pl), st = $('.status', pl), cvs = $('canvas', pl), id = pl.dataset.sample;
    const color = getComputedStyle(pl).getPropertyValue('--c').trim() || '#34D9FF';
    let peaks = fakePeaks(idx * 77 + 13 + (id.charCodeAt(0)));
    const redraw = () => drawWave(cvs, peaks, au.duration ? au.currentTime / au.duration : 0, color);
    redraw();
    fetch(au.getAttribute('src')).then(r => r.ok ? r.arrayBuffer() : null).then(b => b && realPeaks(b)).then(p => { if (p) { peaks = p; redraw(); } }).catch(() => { });
    au.addEventListener('loadedmetadata', () => { tt.textContent = `${fmt(0)} / ${fmt(au.duration)}`; st.textContent = ''; });
    au.addEventListener('error', () => { st.textContent = `فایل audio/sample-${id}.mp3 پیدا نشد — «انتخاب فایل» را بزنید`; });
    au.addEventListener('timeupdate', () => { if (au.duration) { rng.value = au.currentTime / au.duration * 1000; tt.textContent = `${fmt(au.currentTime)} / ${fmt(au.duration)}`; redraw(); } });
    au.addEventListener('play', () => { btn.innerHTML = window.ICONS.pause; players.forEach(o => { const a = $('audio', o); if (a !== au) a.pause(); }); });
    au.addEventListener('pause', () => { btn.innerHTML = window.ICONS.play; });
    au.addEventListener('ended', () => { btn.innerHTML = window.ICONS.play; });
    btn.addEventListener('click', () => { if (au.paused) au.play().catch(() => { st.textContent = 'پخش ممکن نشد؛ فایل صوتی را انتخاب کنید'; }); else au.pause(); });
    rng.addEventListener('input', () => { if (au.duration) au.currentTime = rng.value / 1000 * au.duration; });
    $('input[type=file]', pl).addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      au.src = URL.createObjectURL(f); au.load(); st.textContent = ''; toast(`نمونهٔ ${id}: ${f.name}`);
      const p = await realPeaks(await f.arrayBuffer()); if (p) { peaks = p; redraw(); }
    });
    const rv = $('.reveal-ans', pl);
    if (rv) rv.addEventListener('click', () => {
      const a = (window.AUDIO_ANSWERS || {})[id];
      const el = $('.ans', pl);
      el.textContent = a ? a : 'ثبت نشده — audio/answers.js را ویرایش کنید';
      if (G) G.fromTo(el, { autoAlpha: 0, y: 20, scale: .8 }, { autoAlpha: 1, y: 0, scale: 1, duration: .8, ease: 'back.out(2)' });
    });
  });

  // ---------- داشبورد امتیازدهی ----------
  $$('[data-scoring]').forEach(sc => {
    let st = store.get('scores', {});
    const ids = Array.from(new Set($$('.rate', sc).map(r => r.dataset.s)));
    const upd = () => {
      const tot = {}; ids.forEach(i => tot[i] = 0);
      $$('.rate', sc).forEach(r => { const v = (st[r.dataset.s] || {})[r.dataset.c] || 0; tot[r.dataset.s] += v; $$('button', r).forEach(b => b.classList.toggle('on', +b.dataset.v <= v && v > 0)); });
      const max = Math.max(...Object.values(tot)), crit = $$('.rate', sc).length / ids.length;
      ids.forEach(i => { const bar = $(`[data-bar="${i}"]`, sc); $('i', bar).style.width = (tot[i] / (crit * 5) * 100) + '%'; $('.v', bar).textContent = FA(tot[i]); bar.classList.toggle('win', max > 0 && tot[i] === max); });
    };
    $$('.rate button', sc).forEach(b => b.addEventListener('click', () => {
      const r = b.parentElement, s = r.dataset.s, c = r.dataset.c, v = +b.dataset.v;
      st[s] = st[s] || {}; st[s][c] = st[s][c] === v ? 0 : v; store.set('scores', st); upd();
    }));
    $('[data-reset]', sc).onclick = () => { st = {}; store.set('scores', st); upd(); toast('امتیازها پاک شد'); };
    upd();
  });

  // ---------- شروع ----------
  const h = parseInt((location.hash || '').replace('#', ''), 10);
  slides.forEach(s => { if (G) G.set(s, { autoAlpha: 0 }); });
  go(isFinite(h) && h > 0 ? h - 1 : 0, { noHash: true });
  window.DECK_GO = n => go(n - 1);
})();
