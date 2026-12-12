/* ==========================================================================
   HUD + playback controller. Every HUD element is a pure function of time t.
   ========================================================================== */
'use strict';

NT.UI = class {
  constructor(cfg, stage, rig) {
    this.cfg = cfg; this.stage = stage; this.rig = rig;
    this.$ = (id) => document.getElementById(id);
    this.lang = cfg.lang || 'both';
    this.captions = []; this.steps = []; this.callouts = []; this.cards = []; this.days = null; this.hudFrom = 0;
    this._cache = {};
    this._v = new T.Vector3();
    const set = (id, v) => { const e = this.$(id); if (e) e.textContent = v; };
    this.$('brandLogo').src = cfg.logo || '';
    this.$('endLogo').src = cfg.logo || '';
    if (!cfg.logo) { this.$('brandLogo').style.display = 'none'; this.$('endLogo').style.display = 'none'; }
    document.querySelectorAll('#langSeg button').forEach((b) => {
      b.classList.toggle('on', b.dataset.l === this.lang);
      b.addEventListener('click', () => { this.lang = b.dataset.l; document.querySelectorAll('#langSeg button').forEach((x) => x.classList.toggle('on', x === b)); this._cache = {}; this.onDirty && this.onDirty(); });
    });
    this.setTags();
  }
  setTags() {
    const c = this.cfg, set = (id, v) => { this.$(id).textContent = v; };
    const L = (o) => (this.lang === 'en' ? o.en : o.fa);
    this.tagO = c.organ ? { fa: c.organ.fa, en: c.organ.en } : null; this.tagI = c.pathology ? { fa: c.pathology.fa, en: c.pathology.en } : null;
    if (this.tagO) set('tagOrgan', L(this.tagO)); if (this.tagI) set('tagIssue', L(this.tagI));
  }
  /* ---------- cue registration ---------- */
  caption(t0, t1, fa, en) { this.captions.push({ t0, t1, fa, en }); }
  step(t0, t1, n, fa, en) { this.steps.push({ t0, t1, n, fa, en }); }
  callout(t0, t1, getPos, fa, en, side = 'r') {
    const el = document.createElement('div'); el.className = 'callout ' + side;
    el.innerHTML = '<div class="dot"></div><div class="lbl"></div>'; this.$('callouts').appendChild(el);
    this.callouts.push({ t0, t1, getPos, fa, en, el, lbl: el.querySelector('.lbl') });
  }
  card(kind, t0, t1, data) { this.cards.push({ kind, t0, t1, data }); }
  flash(t0, t1, peak = 0.92) { this.flashes = this.flashes || []; this.flashes.push({ t0, t1, peak }); }
  daysBar(t0, t1, ticks, dayAt) { this.days = { t0, t1, ticks, dayAt }; this._buildDays(); }
  _buildDays() {
    const ul = this.$('daysTicks'); ul.innerHTML = '';
    this.days.ticks.forEach((k) => { const li = document.createElement('li'); li.style.left = k.at * 100 + '%'; li.dataset.at = k.at; li.innerHTML = '<span class="f"></span>'; ul.appendChild(li); k.el = li; });
  }
  /* ---------- helpers ---------- */
  _fade(t, t0, t1, fin = 0.38, fout = 0.32) { return Math.min(NT.smooth(NT.clamp((t - t0) / fin)), NT.smooth(NT.clamp((t1 - t) / fout))); }
  _txt(id, v) { if (this._cache[id] !== v) { this._cache[id] = v; this.$(id).textContent = v; } }
  _lines(faId, enId, fa, en) {
    const f = this.$(faId), e = this.$(enId), L = this.lang;
    this._txt(faId, L === 'en' && en ? '' : fa || ''); this._txt(enId, L === 'fa' ? '' : en || '');
    if (L === 'en' && !en) this._txt(faId, fa || '');
    f.style.display = this._cache[faId] ? '' : 'none'; e.style.display = this._cache[enId] ? '' : 'none';
  }
  /* ---------- per-frame update ---------- */
  update(t) {
    const $ = this.$;
    document.body.classList.toggle('hasui', t >= this.hudFrom);
    // captions
    let cap = null; for (const c of this.captions) if (t >= c.t0 && t < c.t1) cap = c;
    const sub = $('subs');
    if (cap) { this._lines('subFa', 'subEn', cap.fa, cap.en); const a = this._fade(t, cap.t0, cap.t1); sub.style.opacity = a; sub.style.transform = `translateY(${(1 - a) * 14}px)`; } else sub.style.opacity = 0;
    // step badge
    let st = null; for (const s of this.steps) if (t >= s.t0 && t < s.t1) st = s;
    const sb = $('stepbox');
    if (st) {
      this._txt('stepNum', NT.faDigits(st.n) === String(st.n) ? String(st.n) : String(st.n));
      this._lines('stepFa', 'stepEn', st.fa, st.en);
      const a = this._fade(t, st.t0, st.t1, 0.5, 0.35), e = NT.ease.outBack(NT.clamp((t - st.t0) / 0.6));
      sb.style.opacity = a; sb.style.transform = `translateX(${(1 - e) * 46}px) scale(${0.92 + 0.08 * e})`;
    } else sb.style.opacity = 0;
    // cards
    const tc = $('titleCard'), ec = $('endCard'); tc.style.opacity = 0; ec.style.opacity = 0;
    for (const c of this.cards) {
      if (t < c.t0 || t >= c.t1) continue;
      const a = c.kind === 'end' ? NT.smooth(NT.clamp((t - c.t0) / 0.8)) : this._fade(t, c.t0, c.t1, 0.7, 0.55), e = NT.ease.outExpo(NT.clamp((t - c.t0) / 1.1));
      if (c.kind === 'title') {
        this._txt('tcSmall', c.data.small || ''); this._txt('tcFa', this.lang === 'en' ? c.data.en : c.data.fa); this._txt('tcEn', this.lang === 'fa' ? '' : c.data.en);
        tc.style.opacity = a; tc.style.transform = `translateY(${(1 - e) * 36}px) scale(${0.96 + 0.04 * e})`;
      } else {
        this._txt('ecProduct', c.data.name); this._txt('ecTag', this.lang === 'en' ? c.data.tagEn : c.data.tagFa); this._txt('ecNote', c.data.note || '');
        ec.style.opacity = a; ec.style.transform = `translateY(${(1 - e) * 30}px) scale(${0.95 + 0.05 * e})`;
      }
    }
    // callouts (projected from 3D)
    const w = this.stage.container.clientWidth, h = this.stage.container.clientHeight;
    for (const c of this.callouts) {
      const on = t >= c.t0 && t < c.t1;
      if (!on) { c.el.style.opacity = 0; continue; }
      const p = c.getPos(this._v).project(this.stage.camera);
      const vis = p.z < 1 && Math.abs(p.x) < 1.2 && Math.abs(p.y) < 1.2;
      const a = vis ? this._fade(t, c.t0, c.t1, 0.5, 0.35) : 0;
      c.el.style.opacity = a; c.el.style.left = ((p.x * 0.5 + 0.5) * w) + 'px'; c.el.style.top = ((-p.y * 0.5 + 0.5) * h) + 'px';
      const lt = this.lang === 'en' ? c.en : c.fa; const key = lt + this.lang;
      if (c.k !== key) { c.k = key; c.lbl.innerHTML = this.lang === 'both' && c.en ? `${c.fa}<small>${c.en}</small>` : lt; }
      c.el.style.transform = `translate(-50%,-50%) scale(${0.7 + 0.3 * NT.ease.outBack(NT.clamp((t - c.t0) / 0.5))})`;
    }
    // flashes (transition between anatomy view and the close-up)
    let fa = 0; for (const f of this.flashes || []) if (t > f.t0 && t < f.t1) fa = Math.max(fa, f.peak * Math.pow(Math.sin(Math.PI * (t - f.t0) / (f.t1 - f.t0)), 1.4));
    this.$('flash').style.opacity = fa;
    // healing days bar
    const db = $('daysbar');
    if (this.days && t >= this.days.t0 - 0.4 && t < this.days.t1 + 0.6) {
      const d = this.days, u = NT.clamp((t - d.t0) / (d.t1 - d.t0));
      db.style.opacity = this._fade(t, d.t0 - 0.4, d.t1 + 0.6, 0.5, 0.5);
      $('daysFill').style.width = (u * 100) + '%';
      const day = Math.round(d.dayAt(u)); const dayTxt = this.lang === 'en' ? `Day ${day}` : `روز ${NT.faDigits(day)}`;
      this._txt('daysNow', dayTxt);
      d.ticks.forEach((k) => {
        const on = u >= k.at - 0.001; k.el.classList.toggle('on', on);
        const f = k.el.firstChild, lab = this.lang === 'en' ? `D${k.day}` : `روز ${NT.faDigits(k.day)}`; if (f.textContent !== lab) f.textContent = lab;
      });
    } else db.style.opacity = 0;
    this.$('tagOrgan').parentNode.style.opacity = t >= this.hudFrom ? 1 : 0;
    const clk = this.$('clock'); const m = Math.floor(t / 60), s = Math.floor(t % 60); clk.textContent = `${m}:${String(s).padStart(2, '0')}`;
  }
};

/* ==========================================================================
   Controller: play / pause / reset / seek / scrub / drag-orbit
   ========================================================================== */
NT.Controller = class {
  constructor({ stage, tl, rig, ui, cfg, duration }) {
    Object.assign(this, { stage, tl, rig, ui, cfg, duration });
    this.t = 0; this.playing = false; this.dirty = true; this.last = performance.now(); this.speed = 1;
    const $ = (i) => document.getElementById(i);
    this.btnPlay = $('btnPlay'); this.scrub = $('scrub');
    this.btnPlay.addEventListener('click', () => (this.playing ? this.pause() : this.play()));
    $('btnReset').addEventListener('click', () => { this.reset(); });
    this.scrub.addEventListener('input', () => { this.seek((this.scrub.value / 1000) * this.duration); });
    ui.onDirty = () => (this.dirty = true);
    window.addEventListener('keydown', (e) => { if (e.code === 'Space') { e.preventDefault(); this.playing ? this.pause() : this.play(); } if (e.key === 'r') this.reset(); });
    // drag to orbit the camera around the look target
    const el = stage.renderer.domElement; let drag = null;
    el.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', (e) => { if (!drag) return; rig.offYaw -= (e.clientX - drag.x) * 0.006; rig.offPitch -= (e.clientY - drag.y) * 0.005; drag = { x: e.clientX, y: e.clientY }; this.dirty = true; });
    const end = () => { drag = null; }; el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    el.addEventListener('wheel', (e) => { e.preventDefault(); rig.offDist = NT.clamp(rig.offDist * (1 + e.deltaY * 0.001), 0.5, 2.2); this.dirty = true; }, { passive: false });
    this._dragging = () => !!drag;
    const loop = (now) => {
      const dt = Math.min(0.1, (now - this.last) / 1000); this.last = now;
      if (this.playing) { this.t += dt * this.speed; if (this.t >= this.duration) { this.t = this.duration; this.playing = false; this._btn(); } this.dirty = true; }
      if (this.playing && !this._dragging()) { rig.offYaw *= 0.985; rig.offPitch *= 0.985; rig.offDist += (1 - rig.offDist) * 0.012; }
      if (this.dirty) { this.render(); this.dirty = false; }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  _btn() { document.getElementById('icoPlay').style.display = this.playing ? 'none' : ''; document.getElementById('icoPause').style.display = this.playing ? '' : 'none'; }
  play() { if (this.t >= this.duration - 0.01) this.t = 0; this.playing = true; this._btn(); this.last = performance.now(); }
  pause() { this.playing = false; this._btn(); }
  reset() { this.rig.offYaw = this.rig.offPitch = 0; this.rig.offDist = 1; this.t = 0; this.dirty = true; this.playing = true; this._btn(); this.last = performance.now(); }
  seek(t) { this.t = NT.clamp(t, 0, this.duration); this.dirty = true; this.render(); }
  render() {
    const t = this.t, st = this.stage;
    this.tl.eval(t);
    NT.pumpPathology(this.playing);
    this.rig.update(t, st.camera.aspect, st.baseFov);
    this.ui.update(t);
    st.renderer.render(st.scene, st.camera);
    this.scrub.value = Math.round((t / this.duration) * 1000);
  }
};
