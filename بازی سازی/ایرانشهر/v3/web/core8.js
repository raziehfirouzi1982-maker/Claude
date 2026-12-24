/* ایرانشهر ۱.۸ — خط تعادل جنگ، بخش عملیات در برگهٔ نظامی، کارهای در حال ساخت بالای برگهٔ استان. بعد از gov.js و unlock.js */
(function(){
const E=window.ENG, D=window.GD, U=window.UI||{}; if(!E||!D) return; const REG=E.REG, fa=E.fa, _=E._; const S=()=>E.S(); const cl=(v,a,b)=>Math.max(a,Math.min(b,v));

/* ───── ۱. خط تعادل جنگ ─────
   از همان عددهایی که جنگ را پیش می‌برند: نبردهای در جریان، لشکرهای خط، خاک جابه‌جا شده و خستگی دو طرف (همان خستگی میز مذاکره).
   ‎+۱ یعنی به سود ایران، ‎−۱ یعنی به سود دشمن، صفر یعنی گره خورده. */
E.warsAll=()=>{ const s=S(); return Object.keys(s.C).filter(t=>s.C[t].st==='war'&&t!=='REB'&&t!=='ISIS'&&s.R.some(x=>x.c===t)); };
const pw=(u,k)=>(u.q||1)*(u.str/100)*(0.35+0.65*u.org/100)*(E.tm?E.tm(u,k):1);
E.warParts=function(t){ const s=S(), c=s.C[t]; if(!c||c.st!=='war') return null; const air=!!c.noLand; let bw=0,bs=0,nb=0;
  s.R.forEach((x,i)=>{ if(!(x._bat>0)) return; const b=E.batBal(i); if(!b||!((b.side===s.me&&b.def===t)||(b.side===t&&b.def===s.me))) return; nb++; bw+=b.w; bs+=b.w*(b.side===s.me?b.b:-b.b); });
  const P={nb, bat:bw?bs/bw:0}; let m=0,e=0;
  if(air){ s.U.forEach(u=>{ if(u.o===s.me&&u.k==='sq') m+=u.str/100; }); m=m*0.6+Math.min(6,(s.msl||0)/60)+Math.min(4,s.R.reduce((a,x)=>a+(x.c===s.me?x.mb.filter(b=>b==='ad').length:0),0)*0.35); e=(c.air||0)*0.35+Math.min(6,(c.msls||0)/60); }
  else { const L=new Set(); s.R.forEach((x,i)=>{ if(x.c!==s.me&&x.c!==t) return; const o=x.c===t?s.me:t; if(REG[i].nb.some(j=>s.R[j].c===o)) L.add(i); }); const near=new Set(L); L.forEach(i=>REG[i].nb.forEach(j=>near.add(j)));
    s.U.forEach(u=>{ if(u.k!=='div'||!near.has(u.r)) return; if(u.o===s.me) m+=pw(u,'a'); else if(u.o===t) e+=pw(u,'a'); }); m*=(1+E.mod('atk')*0.5+E.mod('def')*0.5)*(1+E.mod('morale')); }
  P.frc=m+e>0.05?(m-e)/(m+e):0; const I=E.negInfo?E.negInfo(t):null;
  P.land=I?Math.tanh((I.a-I.b)*0.55):0; const tired=(c.weary||0)*0.07+((c.pow0||c.pow)-c.pow)*0.12+(c.soft||0)-(s.weary||0)*0.12; P.wear=Math.tanh(tired/2.2);
  P.v=cl(air? P.frc*0.6+P.wear*0.4 : nb? P.bat*0.38+P.frc*0.27+P.land*0.2+P.wear*0.15 : P.frc*0.45+P.land*0.33+P.wear*0.22,-1,1); return P; };
/* نشانه هر روز کمی به سوی توان واقعی می‌رود تا با هر نبرد نپرد */
E.warBal=t=>{ const c=S().C[t]; if(!c||c.st!=='war') return 0; if(c.bal==null){ const P=E.warParts(t); c.bal=P?P.v*0.35:0; } return c.bal; };
E.hooks.day.push(()=>{ const s=S(); for(const t in s.C){ const c=s.C[t]; if(c.st!=='war'){ if(c.bal!=null){ delete c.bal; delete c.balH; } continue; } if(t==='REB'||t==='ISIS') continue; const b=E.warBal(t), P=E.warParts(t); if(P) c.bal=b+(P.v-b)*(P.nb?0.16:0.08); if(s.day%5===0){ c.balH=(c.balH||[]).concat(+c.bal.toFixed(3)).slice(-7); } } });
E.balSay=v=>{ const a=Math.abs(v); return a<0.12?'گره خورده؛ به سود هیچ‌کس نیست':v>0?(a<0.4?'کمی به سود ایران':a<0.7?'به سود ایران':'ایران دست بالا را دارد'):(a<0.4?'کمی به سود دشمن':a<0.7?'به سود دشمن':'دشمن دست بالا را دارد'); };
E.balTrend=t=>{ const h=S().C[t].balH||[]; if(h.length<3) return 0; const d=h[h.length-1]-h[Math.max(0,h.length-5)]; return Math.abs(d)<0.05?0:Math.sign(d); };

if(typeof document==='undefined'||!U.sheets) return;
const $=q=>document.querySelector(q);
const st=document.createElement('style'); st.textContent=
`.wbal{position:relative;height:12px;border-radius:7px;margin:7px 0 5px;direction:ltr;background:linear-gradient(90deg,#d23b3b,#7c2f31 32%,#26384c 50%,#7d6322 68%,#e0ad2e);box-shadow:inset 0 1px 3px #0009}
.wbal::before{content:"";position:absolute;left:50%;top:-3px;bottom:-3px;width:2px;margin-left:-1px;background:#dfe7ef99}
.wbal i{position:absolute;top:50%;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;background:#fff;border:3px solid #0f1b28;box-shadow:0 0 0 1.5px #fff,0 2px 6px #000a;transition:left .9s cubic-bezier(.3,1.25,.5,1)}
.wbs{display:flex;justify-content:space-between;font-size:12.5px;font-weight:700}.wbs span:first-child{color:#ffe08a}.wbs span:last-child{color:#ff9a8a}
#warbar{position:fixed;z-index:5;left:10px;top:calc(112px + env(safe-area-inset-top));width:min(214px,50vw);display:flex;flex-direction:column;gap:5px}
#warbar button{display:block;width:100%;text-align:right;background:#0f1b28ea;border:1px solid #6b3030;border-radius:11px;padding:6px 10px 7px;color:#dfe7ef;font:inherit;font-size:12px}
#warbar .wbal{margin:6px 0 4px;height:9px}#warbar .wbal i{width:13px;height:13px;margin:-6.5px 0 0 -6.5px;border-width:2.5px}#warbar small{display:block;font-size:11.5px;color:#a9b8c9}
#warbar b{color:#ffe08a}#warbar b+b{color:#ff9a8a;float:left}
.card.bq{border-color:#d6a72c;background:#182a33}.bq .rslot{margin-top:6px}.bq.new{animation:bqn .7s cubic-bezier(.3,1.4,.5,1)}@keyframes bqn{0%{transform:scale(.94);opacity:.3}100%{transform:none;opacity:1}}`; document.head.appendChild(st);
const pct=v=>(50+cl(v,-1,1)*46).toFixed(1)+'%';
U.balBar=v=>'<div class="wbal"><i style="left:'+pct(v)+'"></i></div>';
/* همان خط روی نقشه، در کارت هر نبرد */
U.bal=1; const SM={}; U.balS=(k,v)=>{ const o=SM[k], n=performance.now(); if(!o||n-o.t>1500){ SM[k]={v,t:n}; return v; } o.v+=(v-o.v)*Math.min(1,(n-o.t)/420); o.t=n; return o.v; };
U.balDraw=(c,x,y,w,h,v)=>{ const g=c.createLinearGradient(x,0,x+w,0); g.addColorStop(0,'#d23b3b'); g.addColorStop(.5,'#33475c'); g.addColorStop(1,'#e0ad2e'); c.fillStyle=g; c.fillRect(x,y+1.5,w,h-3); c.fillStyle='#dfe7ef'; c.fillRect(x+w/2-.5,y,1,h); const X=x+w*(.5+cl(v,-1,1)*.46); c.beginPath(); c.arc(X,y+h/2,4.2,0,7); c.fillStyle='#fff'; c.fill(); c.lineWidth=1.4; c.strokeStyle='#0f1b28'; c.stroke(); };
const tr=t=>{ const d=E.balTrend(t); return d>0?' · رو به بهتر شدن':d<0?' · رو به بدتر شدن':''; };
const word=(p,v)=>Math.abs(v)<.12?'برابر':v>0?'ایران':p;
function warCard(t,btn){ const s=S(), v=E.warBal(t), P=E.warParts(t), n=E.name(t); if(!P) return ''; const r=(a,b)=>'<div class="row"><span>'+a+'</span><b>'+b+'</b></div>'; const air=s.C[t].noLand;
  return '<div class="card" data-war="'+t+'"><div class="wbs"><span>'+(v>=.12?'▲ ':'')+'ایران</span><span>'+n+(v<=-.12?' ▲':'')+'</span></div>'+U.balBar(v)+'<div class="row"><b>'+E.balSay(v)+'</b><span>'+(tr(t).slice(3)||'بدون تغییر')+'</span></div>'+
    (P.nb?r('نبردهای در جریان ('+fa(P.nb)+')',word(n,P.bat)):'')+r(air?'توان هوایی و موشکی':'لشکرهای خط جبهه',word(n,P.frc))+(air?'':r('خاک گرفته‌شده',word(n,P.land)))+r('توان ادامهٔ جنگ',word(n,P.wear))+(btn?U.btn('neg:'+t,'میز مذاکره','sm'):'')+'</div>'; }
U.warCard=warCard;
/* نوار روی نقشه: ایران سمت راست، دشمن سمت چپ */
const bar=document.createElement('div'); bar.id='warbar'; bar.hidden=true; document.body.appendChild(bar); let bsig='';
bar.addEventListener('click',e=>{ const b=e.target.closest('[data-w]'); if(b&&U.acts.neg) U.acts.neg(['neg',b.dataset.w]); });
function hud(){ const s=U.getS(); const on=s&&!s.over&&$('#start').hidden&&$('#sheet').hidden&&(!$('#tour')||$('#tour').hidden)&&U.getMode()!==2; const W=on?E.warsAll():[]; if(!W.length){ if(!bar.hidden) bar.hidden=true; bsig=''; return; }
  const L=W.sort((a,b)=>(s.C[a].noLand?1:0)-(s.C[b].noLand?1:0)||s.C[a].warStart-s.C[b].warStart).slice(0,innerHeight<480?1:2); const sg=L.join()+W.length; if(sg!==bsig){ bsig=sg; bar.innerHTML=L.map(t=>'<button data-w="'+t+'"><b>ایران</b><b>'+E.name(t)+'</b><div class="wbal"><i style="left:50%"></i></div><small></small></button>').join('')+(W.length>L.length?'<button data-act="x" disabled><small>و '+fa(W.length-L.length)+' جنگ دیگر در برگهٔ نظامی</small></button>':''); }
  bar.hidden=false; L.forEach(t=>{ const b=bar.querySelector('[data-w="'+t+'"]'); const v=E.warBal(t); const i=b.querySelector('i'), l=pct(v); if(i.style.left!==l) i.style.left=l; const x=E.balSay(v)+tr(t), m=b.querySelector('small'); if(m.textContent!==x) m.textContent=x; }); }
setInterval(hud,400); U.warHud=hud;
/* میز مذاکره همان خط را بالای خود دارد */
const neg0=U.sheets.neg; if(neg0) U.sheets.neg=function(){ const r=neg0.apply(this,arguments); const m=/^میز مذاکره با /.test(r[0])&&E.warsAll().find(t=>r[0]==='میز مذاکره با '+E.name(t)); return m?[r[0],warCard(m)+r[1]]:r; };

/* ───── ۲. برگهٔ نظامی: هر کارت در بخش خودش ───── */
const frag=h=>{ const t=document.createElement('template'); t.innerHTML=h; return t.content; }; const out=n=>n.outerHTML!=null?n.outerHTML:(n.textContent||'');
let ops=false; const ms0=U.acts.milseg, mil0=U.sheets.mil; const back=()=>{ ops=false; };
U.acts.milseg=p=>{ if(p[1]==='ops'){ ops=true; ms0(['milseg','force']); return; } ops=false; return ms0(p); };
const cs=$('#cmdstrip'); if(cs) cs.addEventListener('click',back,true); const cs0=U.acts.cmdsel; if(cs0) U.acts.cmdsel=function(){ ops=false; return cs0.apply(this,arguments); };
U.sheets.mil=function(){ const r=mil0.apply(this,arguments); try{ const f=frag(r[1]); const sg=f.querySelector('.seg [data-act^="milseg:"]'); if(!sg) return r; const bar=sg.closest('.seg'); const on=bar.querySelector('.on'); const cur=ops?'ops':(on?on.dataset.act.split(':')[1]:'force');
  if(ops&&on) on.classList.remove('on'); const nb=document.createElement('button'); nb.dataset.act='milseg:ops'; if(ops) nb.className='on'; nb.innerHTML='<img class="ic sg" src="ic/swords.webp" alt="">عملیات'; bar.insertBefore(nb,bar.children[1]||null);
  const O={hz:'',dr:'',mn:''}; let head='', rest=''; let dr=0; const bt=n=>{ const b=n.querySelector&&n.querySelector('b'); return b?b.textContent.trim():''; };
  [...f.childNodes].forEach(n=>{ if(n===bar) return; const el=n.nodeType===1; if(el&&n.matches('h3')&&n.textContent.trim()==='رزمایش'){ dr=1; return; } if(dr){ dr=0; O.dr=out(n); return; }
    if(el&&n.matches('.card')&&/^تنگهٔ هرمز/.test(bt(n))){ O.hz=out(n); return; }
    if(el&&n.querySelector&&n.querySelector('[data-act="manv"]')){ const a=n.querySelector('[data-act="manv"]').closest('.actc'); O.mn=a?out(a):''; if(a) a.remove(); head+=out(n); return; }
    if(!bar.compareDocumentPosition||(bar.compareDocumentPosition(n)&2)) head=head+out(n); else rest+=out(n); });
  const wars=E.warsAll(), wc=wars.map(t=>warCard(t,1)).join(''); let body;
  if(cur==='ops') body='<p class="mut">هر حمله، مانور، رزمایش و انتصاب فرمانده ۱ قدرت سیاسی می‌برد. حرکت لشکر، آموزش و تولید قدرت سیاسی نمی‌خواهد.</p>'+(wc?'<h3>تعادل جنگ</h3>'+wc:'')+'<h3>رزمایش و مانور</h3>'+(O.mn?'<div class="card"><b>مانور</b>'+O.mn+'</div>':'')+O.dr+'<h3>تنگهٔ هرمز</h3>'+O.hz;
  else if(cur==='force') body=(wc?'<h3>تعادل جنگ</h3>'+wc:'')+head.replace(/<div class="off"><div><b>جنگ با [^<]*<\/b><em>[^<]*<\/em><\/div><button[^>]*data-act="neg:[^>]*>[^<]*<\/button><\/div>/g,'')+rest;
  else body=rest;
  return [r[0],out(bar)+body]; }catch(e){ console.warn('mil',e); return r; } };

/* ───── ۳. برگهٔ استان: در حال ساخت، بالای برگه ───── */
const nameQ=k=>k==='inf'?'توسعهٔ راه':D.B[k]?D.B[k].n:k; let qn={};
function bqCard(i){ const s=S(), x=s.R[i]; if(!x||x.c!==s.me) return ''; const Q=x.q||[], R=x.rep||[], T=s.train.filter(t=>t.r===i); if(!Q.length&&!R.length&&!T.length) return ''; const days=t=>'<span>'+fa(Math.max(0,Math.ceil(t)))+' روز مانده</span>';
  let h='<div class="row"><b>در حال ساخت</b><span>'+fa(Q.length+R.length+T.length)+' کار</span></div>', wait=0;
  Q.forEach((q,k)=>{ const t0=q.t0||Math.max(q.t,q.k==='inf'?(D.INFRA.t||q.t):150); if(k) h+='<div class="rslot"><div class="row"><b>'+nameQ(q.k)+'</b><span>در صف؛ '+fa(Math.ceil(wait+q.t))+' روز دیگر</span></div>'+U.bar(0,'#e8b62c')+'</div>'; else h+='<div class="rslot"><div class="row"><b>'+nameQ(q.k)+'</b>'+days(q.t)+'</div>'+U.bar(cl(1-q.t/t0,0,1)*100,'#e8b62c')+'</div>'; wait+=q.t; });
  R.forEach(r=>{ const d=((r.a==='m'?x.mbd:x.ebd)||[])[r.j]||0, b=(r.a==='m'?x.mb:x.eb)[r.j]; h+='<div class="rslot"><div class="row"><b>بازسازی '+nameQ(b)+'</b>'+days(d/2.5)+'</div>'+U.bar(100-d,'#3fb7a3')+'</div>'; });
  T.forEach(t=>{ const n=t.tpl&&D.TPL?D.TPL[t.tpl].n:D.U[t.k].n, t0=(t.tpl&&D.TPL?D.TPL[t.tpl].t:D.U[t.k].t)||t.t; h+='<div class="rslot"><div class="row"><b>آموزش '+n+'</b>'+days(t.t)+'</div>'+U.bar(cl(1-t.t/Math.max(t0,t.t),0,1)*100,'#7fb0ff')+'</div>'; });
  const n=Q.length+R.length+T.length, nw=qn.i===i&&n>qn.n; qn={i,n}; if(nw) setTimeout(()=>{ const b=$('#sheet .body'); if(b&&b.scrollTo) try{ b.scrollTo({top:0,behavior:'smooth'}); }catch(e){ b.scrollTop=0; } },60);
  return '<div class="card bq'+(nw?' new':'')+'" data-bq="'+i+'">'+h+'</div>'; }
const reg0=U.sheets.region||(U.base&&U.base.region); 
if(reg0) U.sheets.region=function(i){ const r=reg0.apply(this,arguments); if(qn.i!==i) qn={i,n:1e9}; const s=S(), x=s.R[i]; const c=bqCard(i); if(!c) qn={i,n:0}; return [r[0],c+(c?r[1].replace(/<p class="mut">در دست ساخت: [^<]*<\/p>/,''):r[1])]; };
/* با گذشت روزها خود نوار پیشرفت تازه می‌شود */
let ld=-1; setInterval(()=>{ const s=U.getS&&U.getS(); if(!s||s.day===ld) return; ld=s.day; const k=U.sheetKey&&U.sheetKey(); if(k==='region'){ const e=$('#sheet .bq'); if(e){ const i=+e.dataset.bq, h=bqCard(i); if(h) e.outerHTML=h.replace(' new"','"'); else if(U.renderSheet) U.renderSheet(); } }
  else if(k==='neg'||k==='mil') document.querySelectorAll('#sheet [data-war]').forEach(e=>{ const t=e.dataset.war, i=e.querySelector('.wbal i'); if(i&&s.C[t]&&s.C[t].st==='war') i.style.left=pct(E.warBal(t)); }); },500);
})();
