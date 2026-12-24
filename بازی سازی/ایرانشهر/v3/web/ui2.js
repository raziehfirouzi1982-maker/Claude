/* ایرانشهر — رابط تکمیلی: نمادهای سه‌بعدی، حملهٔ زنده روی نقشه، فرماندهان، ادوات، بازار، پژوهش زمان‌دار، درخت سیاسی، دین، اطلاعات */
(function(){
const E=window.ENG, D=window.GD, U=window.UI, REG=E.REG, fa=E.fa;
const fyr=n=>String(n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
const actc=(d,b,extra)=>'<div class="actc">'+b+'<div class="ad">'+d+(extra||'')+'</div></div>';
const {btn,bar,row,T}=U; const S=()=>U.getS();
const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ───────── نمادهای سه‌بعدی یگان‌ها ───────── */
function shade(col,k){ const m=col.match(/\d+/g); let r,g,b; if(col[0]==='#'){ r=parseInt(col.slice(1,3),16); g=parseInt(col.slice(3,5),16); b=parseInt(col.slice(5,7),16); } else [r,g,b]=m.map(Number);
  const f=v=>Math.max(0,Math.min(255,Math.round(k>0? v+(255-v)*k : v*(1+k)))); return 'rgb('+f(r)+','+f(g)+','+f(b)+')'; }
U.drawIcon = function(c,k,x,y,col){ c.save(); c.translate(x,y);
  const g=c.createLinearGradient(0,-7,0,7); g.addColorStop(0,shade(col,0.45)); g.addColorStop(0.55,col); g.addColorStop(1,shade(col,-0.45)); c.fillStyle=g; c.strokeStyle='rgba(0,0,0,.6)'; c.lineWidth=0.8;
  if(k==='div'){ // تانک
    c.fillStyle='rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(0,6,8,2,0,0,7); c.fill(); c.fillStyle=g;
    c.beginPath(); c.moveTo(-8,2); c.lineTo(8,2); c.lineTo(6,5); c.lineTo(-6,5); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-7,-1); c.lineTo(7,-1); c.lineTo(8,2); c.lineTo(-8,2); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(-0.5,-2.5,4,2.4,0,0,7); c.fill(); c.stroke(); c.fillStyle=shade(col,-0.3); c.fillRect(2,-3.2,7,1.4); }
  else if(k==='sq'){ // جنگنده
    c.fillStyle='rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(1,6,6,1.6,0,0,7); c.fill(); c.fillStyle=g;
    c.beginPath(); c.moveTo(9,0); c.lineTo(2,-1.5); c.lineTo(-2,-7); c.lineTo(-4,-7); c.lineTo(-2,-1.5); c.lineTo(-7,-1.2); c.lineTo(-9,-4); c.lineTo(-10,-4); c.lineTo(-9,0);
    c.lineTo(-10,4); c.lineTo(-9,4); c.lineTo(-7,1.2); c.lineTo(-2,1.5); c.lineTo(-4,7); c.lineTo(-2,7); c.lineTo(2,1.5); c.closePath(); c.fill(); c.stroke(); }
  else { // ناو
    c.fillStyle='rgba(60,140,220,.35)'; c.beginPath(); c.ellipse(0,5,10,2,0,0,7); c.fill(); c.fillStyle=g;
    c.beginPath(); c.moveTo(-9,1); c.lineTo(10,1); c.lineTo(7,5); c.lineTo(-8,5); c.closePath(); c.fill(); c.stroke();
    c.fillRect(-4,-3,7,4); c.strokeRect(-4,-3,7,4); c.fillRect(-1,-7,1.6,4); }
  c.restore(); };

/* ───────── جلوه‌های زنده: موشک، جنگنده، نبرد ───────── */
const FX=[]; const now=()=>performance.now();
function nearestOf(tag, to, pred){ const s=S(); let best=-1, bd=1e18; const t=REG[to];
  s.R.forEach((x,i)=>{ if(x.c!==tag) return; if(pred && !pred(x,i)) return; const d=(REG[i].lx-t.lx)**2+(REG[i].ly-t.ly)**2; if(d<bd){bd=d;best=i;} }); return best; }
E.onFx = function(kind,o){ const s=S(); if(!s) return; if(o.to==null||!REG[o.to]) return; if(U.m3&&U.m3.took) return;
  let from=o.from;
  if(from==null){ const side=o.side||'IRN'; from = kind==='msl'? nearestOf(side,o.to,(x)=>x.mb.includes('msl')) : nearestOf(side,o.to,(x)=>x.mb.includes('air')); if(from<0) from=nearestOf(side,o.to); }
  if(from==null||from<0) from=o.to;
  const mine=o.side==='IRN'||o.side===s.me; const dur={msl:1900,air:2600,bomb:2600,battle:1400,cap:1600,naval:2200}[kind]||1500;
  FX.push({k:kind, a:from, b:o.to, t0:now(), dur:(RM?700:dur)*(window.__fxSlow||1), mine, n:o.n||1, hit:o.hit});
  while(FX.length>28) FX.shift(); U.setDirty(); };
U.anim = ()=>FX.length>0;
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2, eOut=t=>1-Math.pow(1-t,3);
let ZB=1; function boom(c,x,y,p,big){ const r=(big?22:14)*ZB*eOut(p); c.globalAlpha=Math.max(0,1-p);
  const g=c.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0,'#fff8d0'); g.addColorStop(0.35,'#ffb53a'); g.addColorStop(0.7,'rgba(220,60,20,.7)'); g.addColorStop(1,'rgba(60,20,10,0)');
  c.fillStyle=g; c.beginPath(); c.arc(x,y,r,0,7); c.fill(); c.strokeStyle='rgba(255,230,180,'+(1-p)*0.8+')'; c.lineWidth=1.5; c.beginPath(); c.arc(x,y,r*1.5,0,7); c.stroke(); c.globalAlpha=1; }
function jet(c,x,y,ang,sc,col){ c.save(); c.translate(x,y); c.rotate(ang); c.scale(sc,sc); U.drawIcon(c,'sq',0,0,col); c.restore(); }
U.drawHooks.push(function(c){ const t=now(); const s=S(); if(!s) return; const Z=Math.max(1,Math.min(2.4,U.cam.z/2.6)); ZB=Z;
  for(let i=FX.length-1;i>=0;i--){ const f=FX[i]; const p=(t-f.t0)/f.dur; if(p>=1){ FX.splice(i,1); continue; }
    const [ax,ay]=U.toS(REG[f.a].lx,REG[f.a].ly), [bx,by]=U.toS(REG[f.b].lx,REG[f.b].ly); const col=f.mine?'#ffd766':'#ff5a4a';
    const dx=bx-ax, dy=by-ay, L=Math.hypot(dx,dy)||1;
    if(f.k==='msl'){ const fl=0.72; const h=Math.min(160,L*0.45);
      const pos=q=>{ const e=ease(q); return [ax+dx*e, ay+dy*e - Math.sin(Math.PI*e)*h]; };
      if(p<fl){ const q=p/fl; c.lineCap='round';
        for(let k=0;k<14;k++){ const qq=Math.max(0,q-k*0.018); const [x,y]=pos(qq); c.fillStyle='rgba(230,230,230,'+(0.5-k*0.035)+')'; c.beginPath(); c.arc(x,y,2.6+k*0.35,0,7); c.fill(); }
        const [x,y]=pos(q), [x2,y2]=pos(Math.min(1,q+0.01)); c.save(); c.translate(x,y); c.rotate(Math.atan2(y2-y,x2-x)); c.scale(Z,Z);
        c.fillStyle=col; c.fillRect(-7,-1.6,11,3.2); c.beginPath(); c.moveTo(4,-1.6); c.lineTo(8,0); c.lineTo(4,1.6); c.fill(); c.fillStyle='#ff9a2e'; c.beginPath(); c.moveTo(-7,-1.4); c.lineTo(-12-Math.random()*4,0); c.lineTo(-7,1.4); c.fill(); c.restore(); }
      else { const q=(p-fl)/(1-fl); boom(c,bx,by,q,true); if(f.n>4){ boom(c,bx+9,by-5,Math.min(1,q*1.2),false); boom(c,bx-8,by+4,Math.min(1,q*1.4),false); } } }
    else if(f.k==='air'||f.k==='bomb'){ const fl=0.78; const q=Math.min(1,p/fl); const e=ease(q); const alt=18+Math.sin(Math.PI*e)*28;
      const x=ax+dx*e, y=ay+dy*e; const ang=Math.atan2(dy,dx);
      c.globalAlpha=0.35; c.fillStyle='#000'; c.beginPath(); c.ellipse(x,y,7,2.5,ang,0,7); c.fill(); c.globalAlpha=1;
      c.strokeStyle='rgba(255,255,255,.35)'; c.lineWidth=1; c.setLineDash([3,4]); c.beginPath(); c.moveTo(ax,ay-18); c.lineTo(x,y-alt); c.stroke(); c.setLineDash([]);
      jet(c,x-9*Z*Math.cos(ang+0.5),y-alt-9*Z*Math.sin(ang+0.5),ang,0.95*Z,col); jet(c,x,y-alt,ang,1.25*Z,col);
      if(p>fl){ const r=(p-fl)/(1-fl); boom(c,bx,by,r,false); boom(c,bx+10,by+3,Math.min(1,r*1.3),false); boom(c,bx-6,by-6,Math.min(1,r*1.6),false); } }
    else if(f.k==='battle'){ // پیکان حمله و شعلهٔ نبرد
      const e=eOut(Math.min(1,p*1.6)); const ux=dx/L, uy=dy/L; const ex=ax+dx*0.85*e, ey=ay+dy*0.85*e;
      c.globalAlpha=0.8*(1-Math.max(0,p-0.6)/0.4); c.strokeStyle=col; c.lineWidth=5; c.lineCap='round'; c.beginPath(); c.moveTo(ax+ux*8,ay+uy*8); c.quadraticCurveTo((ax+ex)/2-uy*14,(ay+ey)/2+ux*14,ex,ey); c.stroke();
      c.fillStyle=col; c.beginPath(); c.moveTo(ex+ux*9,ey+uy*9); c.lineTo(ex-uy*7,ey+ux*7); c.lineTo(ex+uy*7,ey-ux*7); c.fill(); c.globalAlpha=1;
      for(let k=0;k<3;k++){ const ph=(p*3+k*0.33)%1; boom(c,bx+Math.sin(k*2.1)*10,by+Math.cos(k*1.7)*7,ph,false); } }
    else if(f.k==='cap'){ c.strokeStyle=col; c.lineWidth=3*(1-p); c.globalAlpha=1-p; c.beginPath(); c.arc(bx,by,10+40*eOut(p),0,7); c.stroke();
      c.font='700 13px Vazirmatn, Tahoma'; c.textAlign='center'; c.fillStyle=col; c.fillText(f.mine?'تصرف شد':'از دست رفت', bx, by-18-10*p); c.globalAlpha=1; }
    else if(f.k==='naval'){ const e=ease(p); const x=ax+dx*e, y=ay+dy*e; c.strokeStyle='rgba(180,220,255,.5)'; c.lineWidth=2; c.beginPath(); c.moveTo(ax,ay); c.lineTo(x,y); c.stroke(); U.drawIcon(c,'nv',x,y,col); }
  }
});

/* ───────── چهره‌ها ───────── */
function hash(s){ let h=0; for(const ch of s) h=(h*31+ch.charCodeAt(0))|0; return Math.abs(h); }
function face(name, sz, ring){ sz=Math.round((sz||46)*1.3); /* چهره‌ها ۳۰٪ بزرگ‌تر */ const src=(D.FACEDATA&&D.FACEDATA[D.FACES[name]])||D.FACES[name];
  if(src){ const e=esc(src); // چهرهٔ تأییدشده (۱۶۰×۲۳۸): سر بیرون از دایره، نیمهٔ پایین حلقه روی لباس
    return '<span class="face fw2" role="img" aria-label="'+esc(name)+'" style="width:'+sz+'px;height:'+sz+'px;margin-top:'+Math.round(sz*0.49)+'px;'+(ring?'--ring:'+ring:'')+'"><i class="fb"></i><img loading="lazy" decoding="async" src="'+e+'" alt=""><i class="ff"></i></span>'; }
  const h=hash(name)%360; const parts=name.replace(/^(سید|سرلشکر|سرتیپ|دریادار|امیر|سردار|شاه|سپهبد|ژنرال)\s+/,'').split(/\s+/); const ini=(parts[0]||'')[0]+'‌'+((parts[1]||'')[0]||'');
  return '<span class="face ph" style="width:'+sz+'px;height:'+sz+'px;background:linear-gradient(160deg,hsl('+h+',35%,38%),hsl('+((h+40)%360)+',40%,18%));'+(ring?'box-shadow:0 0 0 2px '+ring:'')+'">'+
    '<svg viewBox="0 0 40 40"><circle cx="20" cy="15" r="7.5" fill="rgba(255,255,255,.22)"/><path d="M5 40c1-10 7-14 15-14s14 4 15 14z" fill="rgba(255,255,255,.18)"/></svg><b>'+esc(ini)+'</b></span>'; }
U.face=face;

/* ───────── نوار فرماندهان روی نقشهٔ نظامی ───────── */
const strip=document.createElement('div'); strip.id='cmdstrip'; strip.hidden=true; document.body.appendChild(strip);
let stripSig='';
function syncStrip(){ const s=S(); const on = !!s && U.getMode()===3 && document.getElementById('start').hidden && document.getElementById('sheet').hidden;
  strip.hidden=!on; if(!on) return; const sig=JSON.stringify(s.cmd)+E.irgcOn();
  if(sig===stripSig) return; stripSig=sig;
  strip.innerHTML=E.cmdSlots().map(sl=>{ const n=s.cmd[sl.id]; if(!n) return ''; const tr=D.CTRAIT[s.cmdTr[n]]||{n:''};
    return '<button class="cm" data-cm="'+sl.id+'">'+face(n,38,sl.irgc?'#3e9b4f':'#d6a72c')+'<span><b>'+esc(n)+'</b><i>'+sl.n+'</i><em>'+tr.n+'</em></span></button>'; }).join(''); }
setInterval(syncStrip, 400);
strip.addEventListener('click',e=>{ const b=e.target.closest('[data-cm]'); if(!b) return; milSeg='cmd'; U.openSheet('mil', U.sheets.mil); cmdSel=b.dataset.cm; U.renderSheet(); });

/* ───────── برگهٔ نظامی ───────── */
let milSeg='force', cmdSel=null;
const seg=(cur,list,act)=>'<div class="seg">'+list.map(([k,n])=>'<button class="'+(cur===k?'on':'')+'" data-act="'+act+':'+k+'">'+n+'</button>').join('')+'</div>';
U.acts.milseg=p=>{ milSeg=p[1]; cmdSel=null; };
U.sheets.mil=function(){ const s=S(); let h=seg(milSeg,[['force','نیروها'],['tpl','لشکرسازی'],['prod','تولید ادوات'],['mkt','خرید خارجی'],['cmd','فرماندهان']],'milseg');
  const stock='<div class="card"><b>انبار ادوات</b><div class="eqg">'+Object.keys(D.EQ).map(k=>'<span>'+D.EQ[k].ic+' '+D.EQ[k].n+'<b>'+fa(Math.floor(s.st[k]||0))+'</b></span>').join('')+'</div></div>';
  if(milSeg==='force'){ const base=U.base.mil()[1]; const divs=s.U.filter(u=>u.o==='IRN'&&u.k==='div'); const by={}; divs.forEach(u=>{ by[u.tpl||'inf']=(by[u.tpl||'inf']||0)+1; });
    h+='<div class="card"><b>ترکیب لشکرها</b>'+Object.keys(D.TPL).map(k=>by[k]?row(D.TPL[k].n,fa(by[k])):'').join('')+row('میانگین تجهیزات', fa(divs.reduce((a,u)=>a+(u.eqf==null?1:u.eqf),0)/Math.max(1,divs.length)*100)+'٪')+'<p class="mut">لشکرِ کم‌تجهیز ضعیف‌تر می‌جنگد و از انبار پر می‌شود.</p></div>'+stock+base; }
  if(milSeg==='tpl'){ const bb=E.bestBar(); h+='<p class="mut">هر لشکر نیروی انسانی و سلاح سبک می‌خواهد و پیش از آن باید ادواتش در انبار باشد. پادگان آزاد: '+(bb>=0?REG[bb].n:'ندارد')+'.</p>';
    for(const k in D.TPL){ const t=D.TPL[k]; const err=bb>=0? E.canTrainT(k,bb) : 'پادگان زمینی آزاد نداری';
      h+='<div class="card tpl"><div class="row"><b>'+t.n+'</b><span>'+T(t.cost)+'</span></div><div class="mut">نیرو '+fa(t.mp)+' هزار · سلاح سبک '+fa(t.eq)+' · '+Object.entries(t.need).map(([q,v])=>D.EQ[q].ic+fa(v)+' '+D.EQ[q].n).join('، ')+'</div>'+
        '<div class="mut">حمله '+fa(t.a*100)+'٪ · دفاع '+fa(t.d*100)+'٪ · سرعت '+fa(t.s*100)+'٪ · '+fa(t.t)+' روز</div>'+btn('tplt:'+k, err?err:'آموزش در '+REG[bb].n, err?'ghost':'', !!err)+'</div>'; }
    h+=stock+'<div class="card"><b>یگان هوایی و دریایی</b><p class="mut">اسکادران '+fa(D.SQ_NEED.fighter)+' جنگنده و ناوگروه '+fa(D.NV_NEED.ship)+' کشتی از انبار می‌خواهد؛ آموزششان از برگهٔ «نیروها».</p></div>'; }
  if(milSeg==='prod'){ const used=E.linesUsed(), tot=E.milfN();
    h+='<p class="mut">هر کارخانهٔ نظامی یک خط تولید است. خط‌ها با گذر زمان کارآمدتر می‌شوند. کارخانهٔ بی‌خط سلاح سبک می‌سازد. مشغول: '+fa(used)+' از '+fa(tot)+'.</p>';
    for(const k in D.EQ){ const q=D.EQ[k], n=s.lines[k]||0; h+='<div class="card line"><div class="row"><b>'+q.ic+' '+q.n+'</b><span>انبار '+fa(Math.floor(s.st[k]||0))+'</span></div><div class="mut">'+fa(n)+' خط · '+fa(E.prodRate(k),1)+' در روز · کارایی '+fa((s.leff[k]||0.3)*100)+'٪ · هر واحد '+fa(q.price,1)+' میلیون دلار</div><div class="btns">'+btn('line:'+k+':1','+ خط')+btn('line:'+k+':-1','− خط','ghost',!n)+'</div></div>'; } }
  if(milSeg==='mkt'){ const L=E.sellers(); h+='<p class="mut">خرید از کشورها به رابطه و تحریم بستگی دارد. قیمت هر بسته به تومان روز است و تحویل چند ماه طول می‌کشد.</p>';
    if(!L.length) h+='<div class="card mut">فروشنده‌ای در دسترس نیست.</div>';
    L.forEach(x=>{ h+='<div class="card"><div class="row"><b>'+E.name(x.t)+'</b><span>رابطه '+fa(x.rel)+'</span></div>'+x.items.map(k=>'<div class="row"><span>'+D.EQ[k].ic+' '+fa(D.PACK[k])+' '+D.EQ[k].n+' · '+T(E.buyPrice(x.t,k))+'</span>'+btn('buy:'+x.t+':'+k,'خرید','sm',!x.ok)+'</div>').join('')+'</div>'; });
    if(s.buys.length) h+='<div class="card"><b>سفارش‌های در راه</b>'+s.buys.map(b=>row(fa(b.n)+' '+D.EQ[b.k].n+' از '+E.name(b.from), fa(b.t)+' روز')).join('')+'</div>'; }
  if(milSeg==='cmd'){ if(D.CMD_NOTE[s.era]) h+='<p class="mut">'+D.CMD_NOTE[s.era]+'</p>';
    if(cmdSel){ const sl=D.CMD_SLOTS.find(x=>x.id===cmdSel); h+='<div class="card"><b>'+sl.n+'</b><p class="mut">عوض کردن فرمانده ۲۰ قدرت سیاسی می‌خواهد و روحیهٔ یگان‌ها را کمی پایین می‌آورد.</p>';
      E.cmdPool(cmdSel).forEach(n=>{ const tr=D.CTRAIT[s.cmdTr[n]]||{n:'',d:''}; const cur=s.cmd[cmdSel]===n; h+='<div class="crow">'+face(n,44)+'<span><b>'+esc(n)+'</b><i>'+tr.n+': '+tr.d+'</i></span>'+(cur?'<em>فعلی</em>':btn('cmdset:'+cmdSel+':'+n,'انتصاب','sm'))+'</div>'; });
      h+=btn('cmdback','بازگشت','ghost')+'</div>'; }
    else E.cmdSlots().forEach(sl=>{ const n=s.cmd[sl.id]; if(!n) return; const tr=D.CTRAIT[s.cmdTr[n]]||{n:'',d:''};
      h+='<div class="crow" data-act="cmdsel:'+sl.id+'">'+face(n,48,sl.irgc?'#3e9b4f':'#d6a72c')+'<span><small>'+sl.n+'</small><b>'+esc(n)+'</b><i>'+tr.n+': '+tr.d+'</i></span><em>عوض کن ›</em></div>'; });
    if(!E.irgcOn()) h+='<p class="mut">سپاه هنوز تشکیل نشده؛ با تشکیلش فرماندهانش اضافه می‌شوند.</p>'; }
  return ['نیروهای مسلح', h]; };
U.acts.tplt=p=>{ const bb=E.bestBar(); if(bb<0) return 'پادگان زمینی آزاد نداری'; const e=E.trainT(p[1],bb); if(!e) U.toast(D.TPL[p[1]].n+' در '+REG[bb].n+' آموزش می‌بیند'); return e; };
U.acts.line=p=>E.setLine(p[1],+p[2]);
U.acts.buy=p=>E.buy(p[1],p[2]);
U.acts.cmdsel=p=>{ milSeg='cmd'; cmdSel=p[1]; };
U.acts.cmdback=()=>{ cmdSel=null; };
U.acts.cmdset=p=>{ const e=E.setCmd(p[1],p.slice(2).join(':')); if(!e){ cmdSel=null; stripSig=''; } return e; };

/* ───────── پژوهش ───────── */
let tree='sci';
U.acts.rt=p=>{ tree=p[1]; };
U.acts.rstop=p=>E.stopRes(p[1]);
U.sheets.res=function(){ const s=S(); const n=E.rSlots(); let h='<div class="card"><div class="row"><b>جایگاه‌های پژوهش</b><span>'+fa(s.rs.length)+' از '+fa(n)+' (حداکثر ۵)</span></div>';
  for(let k=0;k<n;k++){ const r=s.rs[k]; if(!r){ h+='<div class="rslot empty">جایگاه خالی؛ از درخت‌ها انتخاب کن</div>'; continue; } const T0=E.TECH[r.id]; const pr=(s.rprog[r.id]||0)/E.tcost(r.id)*100;
    h+='<div class="rslot"><div class="row"><b><img class="ic" src="'+D.techIcon(T0)+'" alt=""> '+T0.n+'</b><span>'+(E.resLabel?E.resLabel(r.id):fa(E.resDays(r.id))+' روز')+'</span></div>'+bar(pr,'#3fb7a3')+btn('rstop:'+r.id,'توقف','sm ghost')+'</div>'; }
  h+='<p class="mut">سرعت: '+fa(s.stat.rpd*1.6,2)+' در روز برای هر جایگاه. دانشگاه، پژوهش‌های علمی و جاسوسی فناوری سریع‌ترش می‌کنند. ذخیرهٔ امتیاز: '+fa(s.rp)+'.</p></div>';
  h+='<div class="seg scroll">'+D.TREES.map(t=>'<button class="'+(tree===t.id?'on':'')+'" data-act="rt:'+t.id+'" style="'+(tree===t.id?'background:'+t.c+';border-color:'+t.c:'')+'"><img class="ic" src="'+t.ic+'" alt="">'+t.n+'</button>').join('')+'</div>';
  const list=D.TECH.filter(t=>t.t===tree).sort((a,b)=>(a.r||0)-(b.r||0)); let lastR=-1;
  list.forEach(t=>{ if((t.r||0)!==lastR){ lastR=t.r||0; h+='<div class="tier">ردهٔ '+fa(lastR+1)+'</div>'; }
    const done=s.techs[t.id], act=s.rs.some(r=>r.id===t.id), err=done||act?null:E.canStart(t.id);
    const days=Math.max(Math.ceil(E.tcost(t.id)/Math.max(0.05,s.stat.rpd*1.6)), E.techFloor?E.techFloor(t.id):0); const dsc=Math.round((1-E.techDisc(t.id))*100);
    h+='<div class="card tech '+(done?'done':act?'act':err?'lock':'')+'"><img class="tic" src="'+D.techIcon(t)+'" alt=""><div class="row"><b>'+t.n+'</b><span>'+(done?'✓ انجام شد':act?'در جریان':'≈'+(days>500?fa(Math.round(days/365))+' سال':fa(days)+' روز')+(dsc>0?' <em class="dsc">'+fa(dsc)+'٪ آسان‌تر</em>':''))+'</span></div><div class="mut">'+t.d+'</div>'+
      (done||act?'':btn('res:'+t.id, err||'شروع پژوهش', err?'ghost':'', !!err)+(err&&E.resGoal&&s.rgoal!==t.id?btn('rgoal:'+t.id,'هدف من','ghost'):''))+'</div>'; });
  return ['پژوهش و فناوری', h]; };

/* ───────── دولت: نظام، برنامهٔ سیاسی، اپوزیسیون، دین ───────── */
let govSeg='gov';
U.acts.govseg=p=>{ govSeg=p[1]; };
U.acts.pol=p=>{ const e=E.startPol(p[1]); if(!e) U.toast('برنامهٔ سیاسی آغاز شد'); return e; };
U.acts.polx=()=>E.cancelPol();
U.acts.opp=p=>E.oppAct(+p[1],p[2]);
U.acts.oppap=p=>E.oppAppoint(+p[1],p[2]);
U.acts.relg=p=>E.relgAct(p[1]);
const modTxt=m=>Object.entries(m||{}).map(([k,v])=>({sat:'رضایت',sup:'حامیان',unrest:'ناآرامی',research:'پژوهش',tax:'مالیات',spend:'هزینه',mp:'نیروی انسانی',atk:'حمله',def:'دفاع',eqp:'تولید سلاح',pp:'قدرت سیاسی',trade:'تجارت'}[k]||k)+' '+(v>0?'+':'')+(Math.abs(v)<1?fa(v*100)+'٪':fa(v))).join('، ');
U.sheets.gov=function(){ const s=S(); let h=seg(govSeg,[['gov','دولت و قوانین'],['pol','نظام و برنامه‌ها'],['opp','اپوزیسیون'],['rel','دین و فرهنگ']],'govseg');
  if(govSeg==='gov') return ['دولت', h+U.base.gov()[1]];
  if(govSeg==='pol'){ const R=E.regime(); h+='<div class="card"><div class="row"><b>نظام سیاسی</b><span>'+R.n+'</span></div><div class="mut">'+(modTxt(R.m)||'بدون اثر ویژه')+'</div><div class="mut">نظام تازه روابط خارجی، تحریم‌ها، حامیان و نیروهای همسو را عوض می‌کند.</div></div>';
    if(s.pol.cur){ const P=E.POL[s.pol.cur.id]; h+='<div class="card act"><div class="row"><b>در جریان: '+P.n+'</b><span>'+fa(P.d-s.pol.cur.p)+' روز</span></div>'+bar(s.pol.cur.p/P.d*100,'#d9534f')+btn('polx','لغو','sm ghost')+'</div>'; }
    D.POLCOLS.forEach((cn,ci)=>{ h+='<div class="tier">'+cn+'</div>'; D.POLTREE.filter(p=>p.c===ci).sort((a,b)=>a.r-b.r).forEach(P=>{ const done=s.pol.done[P.id], cur=s.pol.cur&&s.pol.cur.id===P.id; const err=done||cur?null:E.canPol(P.id);
      h+='<div class="card tech '+(done?'done':cur?'act':err?'lock':'')+(P.reg?' reg':'')+'"><img class="tic" src="ic/'+(P.reg?'flag':['dove','crown','mosque','coins','parliament'][ci]||'parliament')+'.webp" alt=""><div class="row"><b>'+(P.reg?'⚑ ':'')+P.n+'</b><span>'+fa(P.d)+' روز · '+fa(P.pp)+' قدرت</span></div><div class="mut">'+P.x+(P.m?' ('+modTxt(P.m)+')':'')+'</div>'+(done?'<div class="pos">✓ انجام شد</div>':cur?'':btn('pol:'+P.id, err||'آغاز', err?'ghost':'', !!err))+'</div>'; }); }); }
  if(govSeg==='opp'){ h+='<p class="mut">اپوزیسیون با نارضایتی قوی‌تر می‌شود و ناآرامی و ریزش حامیان می‌آورد. جریانی که نفوذش بالا برود خواستهٔ سیاسی می‌گذارد (رسانه، یارانه، همه‌پرسی، خودمختاری) و تو می‌پذیری یا رد می‌کنی. چهره‌ای که به دولت دعوت شده را می‌توانی در سمت‌ها بگماری: رضایت بالا می‌رود، حامیان کمی کم می‌شوند و روابط با غرب بهتر می‌شود.</p>';
    s.opp.forEach((o,i)=>{ h+='<div class="crow">'+face(o.n,48,o.st==='gov'?'#2e9e57':o.st==='jail'?'#888':'#c0392b')+'<span><b>'+esc(o.n)+'</b><i>'+esc(o.g)+' · '+(o.st==='gov'?'در دولت':o.st==='jail'?'زندانی/ممنوع':'فعال')+'</i>'+bar(o.s,'#c0392b')+'</span></div><div class="btns">'+
      (o.st==='gov'?(o.post?'<span class="pos">سمت: '+esc(((D.OPP_POSTS||[]).find(x=>x[0]===o.post)||[0,o.post])[1])+'</span>':'')+(D.OPP_POSTS||[]).filter(x=>x[0]!==o.post).map(x=>btn('oppap:'+i+':'+x[0],'گماردن: '+x[1]+' (۲۵)','sm')).join(''):btn('opp:'+i+':dlg','گفت‌وگو (۲۰)','sm')+(o.st==='jail'?btn('opp:'+i+':free','آزادی (۲۵)','sm'):btn('opp:'+i+':sup','برخورد (۱۵)','sm danger'))+btn('opp:'+i+':gov','دعوت به دولت (۴۰)','sm ghost'))+'</div>'; });
    }
  if(govSeg==='rel'){ h+='<div class="card"><div class="row"><b>دین‌داری رسمی جامعه</b><span>'+fa(s.relg)+'</span></div>'+bar(s.relg,'#3e9b4f')+'<div class="mut">بالاتر: حامیان نظام بیشتر، رضایت قشر جوان کمتر. پایین‌تر: برعکس.</div><div class="btns">'+btn('relg:hawza','تقویت حوزه و مساجد','sm')+btn('relg:lib','آزادی فرهنگی','sm')+'</div></div>';
    const px=Object.keys(s.C).filter(t=>s.C[t].prox>0&&!s.C[t].dead).sort((a,b)=>s.C[b].prox-s.C[a].prox);
    h+='<div class="card"><b>گروه‌های همسوی مسلح</b>'+(px.length?px.map(t=>{ const c=s.C[t], cd=(c.pxT||0)>s.day; return row(E.name(t), 'قدرت '+fa(c.prox)+' · نفوذ '+fa(c.inf))+'<div class="btns">'+btn('pxa:'+t+':pol','نفوذ سیاسی','sm',cd)+btn('pxa:'+t+':mil','عملیات نظامی','sm danger',cd)+btn('pxa:'+t+':arm','تسلیح','sm',cd)+'</div>'+(cd?'<div class="mut">آماده در '+fa(c.pxT-s.day)+' روز دیگر</div>':''); }).join('')+'<div class="actc"><div class="ad">نفوذ سیاسی: نفوذ ایران بالا می‌رود و با نفوذ ۷۰ دولت همسو می‌شود (۱۵ قدرت). عملیات نظامی: به دشمنِ در جنگ ضربه می‌زند (۱۵ قدرت). تسلیح: قدرت گروه ۱۰ واحد بیشتر می‌شود (هزینهٔ خزانه).</div></div>':'<div class="mut">هنوز گروهی نیست.</div>')+'<div class="mut">هزینهٔ ماهانه: '+T(s._proxCost||0)+'. برای ساختن گروه، کشور را روی نقشهٔ دیپلماسی لمس کن.</div></div>'; }
  return ['دولت و سیاست', h]; };

/* ───────── اقتصاد: نفت، نقدینگی، بودجه ───────── */
U.acts.oil=p=>E.oilAction(p[1]);
U.acts.print=p=>E.printMoney(+p[1]);
U.sheets.eco=function(){ const s=S(), st=s.stat; let h='<div class="card"><div class="row"><b>نفت</b><span>'+fa(st.px)+' دلار در هر بشکه</span></div>'+
    row('صادرات روزانه', fa(st.exp,2)+' میلیون بشکه')+row('درآمد نفت سالانه', E.bigT(E.toT(st.oilInc*365)))+(s.usBlock>0?row('محاصرهٔ دریایی آمریکا','<span class="neg">'+fa(s.usBlock*100)+'٪ صادرات</span>'):'')+
    (s.oilAct?'<div class="mut">در جریان: '+D.OIL_ACTS[s.oilAct.k].n+' ('+fa(s.oilAct.until-s.day)+' روز)</div>':'')+
    Object.keys(D.OIL_ACTS).map(k=>actc(D.OIL_ACTS[k].d, btn('oil:'+k,D.OIL_ACTS[k].n+' ('+fa(D.OIL_ACTS[k].pp)+' قدرت)','sm',!!s.oilAct))).join('')+'</div>';
  const y=E.jdate()[0]; const ref=D.BUDGET_REF[y];
  h+='<div class="card"><div class="row"><b>بودجه و پول</b><span>سال '+fyr(y)+'</span></div>'+row('هزینهٔ سالانهٔ دولت', E.bigT(E.toT(st.spend*365)))+row('درآمد سالانه', E.bigT(E.toT(st.inc*365)))+(ref?row('بودجهٔ کل رسمی (تقریبی)', E.bigT(ref)):'')+
    row('نقدینگی', E.bigT(s.liq))+row('رشد نقدینگی ۱۲ ماه', fa(E.liqG()*100)+'٪')+row('تورم', fa(s.infl*100)+'٪')+(E.svc?row('سطح خدمات عمومی', '<span class="'+(E.svc()<0.92?'neg':E.svc()>1.03?'pos':'')+'">'+fa(E.svc()*100)+'٪ نیاز کشور</span>'):'')+(E.debtR&&E.debtR()>0?row('بدهی دولت', '<span class="neg">'+fa(E.debtR()*100)+'٪ بودجهٔ یک سال</span>'):'')+row('دلار', fa(s.rate)+' تومان')+row('پول چاپ‌شده تاکنون', E.bigT(s.printed||0))+
    actc('چاپ پول خزانه را پر می‌کند ولی نقدینگی را بالا می‌برد و چند ماه بعد تورم و دلار را بالا می‌کشد.', '<div class="btns">'+btn('print:0.02','چاپ ۲٪ بودجه','sm')+btn('print:0.06','چاپ ۶٪ بودجه','sm danger')+'</div>')+'</div>'+
    '<div class="card"><div class="row"><b>مهار تورم و نقدینگی</b><span>'+(E.monMul()<1?'سیاست انقباضی فعال':'')+'</span></div>'+
    Object.keys(D.MON_ACTS).map(k=>{ const A=D.MON_ACTS[k], on=s.monT&&s.monT[k]>s.day; return actc(A.d, btn('mon:'+k,A.n+' ('+fa(A.pp)+' قدرت)','sm',!!on), on?' <b>در جریان: '+fa(s.monT[k]-s.day)+' روز</b>':''); }).join('')+
    ((s.bonds||[]).length?'<div class="mut">اوراق در انتظار بازپرداخت: '+E.bigT(E.toT(s.bonds.reduce((a,b)=>a+b.m,0)))+'</div>':'')+'</div>';
  return ['اقتصاد', h+U.base.eco()[1]]; };

/* ───────── رصد و اطلاعات ───────── */
let intSeg='org', agF='dom';
U.acts.intseg=p=>{ intSeg=p[1]; };
U.acts.iup=()=>E.intelUp();
U.acts.mon=p=>{ const e=E.monAct(p[1]); if(!e) U.toast(D.MON_ACTS[p[1]].n+' اجرا شد'); return e; };
U.acts.agf=p=>{ agF=p[1]; };
U.acts.hire=p=>E.hire(p[1], p[2]||null);
U.acts.fire=p=>E.fireAg(+p[1]);
U.acts.net=p=>E.netStart(p[1]);
U.acts.netx=p=>E.netStop(p[1]);
U.acts.op=p=>{ const e=E.op(p[1],p[2]); if(!e) U.toast('عملیات آغاز شد'); return e; };
U.acts.fab=p=>E.fabCB(p[1]);
U.acts.cult=p=>E.cultAct(p[1],p[2]);
U.sheets.tab_int=function(){ const s=S(), I=s.intel, L=E.ILV(); let h=seg(intSeg,[['org','سازمان و مأموران'],['net','شبکه‌ها و عملیات'],['ci','ضدجاسوسی']],'intseg');
  if(intSeg==='org'){ const nx=D.INTEL_LV[I.lv+1];
    h+='<div class="card"><div class="row"><b>'+L.n+'</b><span>سطح '+fa(I.lv)+' از ۵</span></div>'+row('ظرفیت شبکه در کشورها', fa(L.nets))+row('مأمور نخبه', fa(I.ag.length)+' از '+fa(L.ag))+
      (I.up?'<div class="mut">ارتقا به «'+D.INTEL_LV[I.up.lv].n+'»: '+fa(I.up.t)+' روز</div>':nx?btn('iup','ارتقا به «'+nx.n+'» · '+T(nx.cost)+' · '+fa(nx.t)+' روز'):'')+'</div>';
    I.ag.forEach((a,i)=>{ h+='<div class="crow">'+face(a.n,44,'#4aa3df')+'<span><b>'+esc(a.n)+'</b><i>'+(a.tag?'متخصص '+E.name(a.tag):D.AGENT_FOCUS[a.f])+' · مهارت '+fa(a.sk)+'</i></span>'+btn('fire:'+i,'برکناری','sm ghost')+'</div>'; });
    if(I.ag.length<L.ag){ h+='<div class="card"><b>استخدام مأمور نخبه</b> (۲۵ قدرت سیاسی)<div class="seg">'+Object.keys(D.AGENT_FOCUS).map(k=>'<button class="'+(agF===k?'on':'')+'" data-act="agf:'+k+'">'+D.AGENT_FOCUS[k]+'</button>').join('')+'</div>'+btn('hire:'+agF,'استخدام با تمرکز «'+D.AGENT_FOCUS[agF]+'»')+
      (Object.keys(I.nets).length?'<div class="mut">یا متخصص یک کشور:</div><div class="btns">'+Object.keys(I.nets).map(t=>btn('hire:mil:'+t,E.name(t),'sm')).join('')+'</div>':'')+'</div>'; }
    else if(!L.ag) h+='<p class="mut">سازمان اطلاعات هنوز ساخته نشده؛ از صفر شروع کن.</p>'; }
  if(intSeg==='net'){ h+='<p class="mut">برای ساختن شبکه، کشور را روی نقشه لمس کن یا از فهرست دیپلماسی بازش کن. شبکه ماه‌به‌ماه رشد می‌کند.</p>';
    const ts=Object.keys(I.nets); if(!ts.length) h+='<div class="card mut">شبکه‌ای نداری.</div>';
    ts.forEach(t=>{ const n=I.nets[t], bz=E.opBusy&&E.opBusy(t), eta=E.netEta?E.netEta(t):0; h+='<div class="card"><div class="row"><b>'+E.name(t)+'</b><span>سطح '+fa(n.lv)+' از ۵</span></div>'+bar(n.p,'#4aa3df')+
      '<div class="mut">'+(n.lv>=5?'شبکه در بالاترین سطح است.':'سطح بعدی حدود '+fa(eta)+' روز دیگر')+'</div>'+
      (bz?'<div class="mut"><b>در جریان: '+D.OPS[bz.k].n+'</b> · '+fa(bz.t)+' روز مانده</div>'+bar(100*(1-bz.t/bz.t0),'#d6a72c'):'')+'<div class="btns">'+
      Object.keys(D.OPS).map(k=>{ const O=D.OPS[k]; return btn('op:'+k+':'+t, O.n+'، '+fa(O.pp)+' قدرت، '+fa(E.opDays?E.opDays(k,t):0)+' روز', 'sm', n.lv<O.net||!!bz, O.d); }).join('')+btn('netx:'+t,'برچیدن','sm ghost')+'</div></div>'; }); }
  if(intSeg==='ci'){ h+='<div class="card">'+row('توان ضدجاسوسی', fa(E.cint()*100)+'٪')+row('شبکه‌های کشف‌شده', fa(I.caught))+'<div class="mut">سرویس‌های '+D.SPY_ON_US.map(E.name).join('، ')+' ممکن است در ایران جاسوسی، خرابکاری یا ناآرامی کنند. سطح سازمان، مأمور «امنیت داخلی» و پژوهش‌های امنیتی جلویشان را می‌گیرد.</div></div>'; }
  return ['رصد و اطلاعات', h]; };

/* ───────── برگهٔ کشور ───────── */
const fy=n=>String(n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
U.sheets.country=function(t){ const base=U.base.country(t); const s=S(), c=s.C[t]; if(!c||t==='IRN') return base; let h='<div class="card"><b>جنگ و اطلاعات</b>';
  const LN=c.lOv?c.leader:((D.leaderAt&&D.leaderAt(t,E.gYear()))||c.leader); if(LN){ c.leader=LN; const ys=E.leaderSince(t), yr=ys?Math.floor(ys-621.22):null, g=E.jdate()[0]; base[1]='<div class="card lead">'+face(c.leader,72,c.st==='ally'||c.st==='aligned'?'#2f7fe0':c.rel<-40?'#c0392b':'#c9a227')+
    '<span><i>رهبر در سال '+fy(g)+'</i><b>'+esc(c.leader)+'</b>'+(yr?'<i>از سال '+fy(yr)+'</i>':'')+'</span></div>'+base[1]; }
  const why=E.cbWhy(t); h+=row('بهانهٔ جنگ', why?'<span class="pos">'+why+'</span>':c.cbFab>s.day?'در حال ساخت ('+fa(c.cbFab-s.day)+' روز)':'<span class="neg">ندارد</span>');
  if(!why && !(c.cbFab>s.day) && c.st!=='ally' && c.st!=='aligned') h+=btn('fab:'+t,'ساختن بهانهٔ جنگ (۵۰ قدرت)','sm');
  const see=E.seeUnits(t); h+='<div class="mut">ارتش و انبار: '+(see? 'تانک '+fa(c.inv.tank)+' · نفربر '+fa(c.inv.apc)+' · توپ '+fa(c.inv.art)+' · جنگنده '+fa(c.inv.fighter)+' · کشتی '+fa(c.inv.ship) : 'پنهان؛ با شبکهٔ اطلاعاتی سطح ۲ یا عملیات شناسایی دیده می‌شود')+'</div>';
  const n=s.intel.nets[t]; h+= n? row('شبکهٔ اطلاعاتی','سطح '+fa(n.lv)) : btn('net:'+t,'ساخت شبکهٔ اطلاعاتی (۱۵)','sm');
  h+='</div><div class="card"><b>دین و فرهنگ</b>'+row('جمعیت شیعه', fa(c.shia)+'٪')+row('نفوذ فرهنگی ایران', fa(c.cult))+row('گروه همسوی مسلح', fa(c.prox))+
    '<div class="btns">'+btn('cult:'+t+':cul','کار فرهنگی','sm')+btn('cult:'+t+':mis','تبلیغ دینی','sm')+btn('cult:'+t+':prox','تشکیل/تقویت گروه همسو','sm danger')+'</div></div>';
  return [base[0], base[1]+h]; };

/* ───────── برگه‌ها را تازه نگه دار ───────── */
let lastDay=-1;
setInterval(()=>{ const s=S(); if(!s) return; if(s.day!==lastDay){ lastDay=s.day; const k=U.sheetKey(); if(k==='res'||k==='int'||(k==='mil'&&milSeg!=='cmd')) U.renderSheet(); } }, 500);
})();
