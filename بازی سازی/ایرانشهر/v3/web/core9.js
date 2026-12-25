/* ایرانشهر ۱.۱۱ — پهپاد انتحاری، نمای نیروی هوایی و پوشش پدافند، پوستهٔ دکمه‌ها و کارت‌ها. بعد از core8.js و پیش از evopts.js */
(function(){
const E=window.ENG, D=window.GD, U=window.UI||{}; if(!E||!D) return; const REG=E.REG, fa=E.fa, _=E._; const S=()=>E.S(), cl=(v,a,b)=>Math.max(a,Math.min(b,v)), mod=k=>E.mod?E.mod(k)||0:0;

/* ───── ۱. پهپاد انتحاری ─────
   از همان پهپادهای انبار مصرف می‌شود. ارزان و پرشمار است: بیشترشان رهگیری می‌شوند، ولی پدافند دشمن را هم خسته می‌کنند.
   از هر استانی که پایگاه هوایی یا موشکی سالم دارد بلند می‌شود و روزی تا سقف پایگاه‌ها پرتاب دارد. */
if(D.EQ.drone) D.EQ.drone.n='پهپاد انتحاری';
E.drTech=()=>{ const t=S().techs; return !!(t.m5||t.a2||t.a3||t.x_a7); };
E.drRange=()=>{ const t=S().techs; return t.x_a7?2400:t.a3?1900:t.a2?1200:800; };
const drB=()=>{ const s=S(), o=[]; s.R.forEach((x,i)=>{ if(x.c!==s.me) return; let n=0; x.mb.forEach((b,j)=>{ if((b==='air'||b==='msl')&&!(((x.mbd||[])[j]||0)>=60)) n++; }); if(n) o.push([i,n]); }); return o; };
E.drCap=()=>Math.min(200,drB().reduce((a,q)=>a+q[1]*20,0));
E.drLeft=()=>{ const s=S(); return Math.max(0,E.drCap()-(s.drD&&s.drD.d===s.day?s.drD.n:0)); };
E.drNow=()=>Math.min(50,E.drLeft(),Math.floor((S().st&&S().st.drone)||0));
E.drIn=i=>{ const r=E.drRange(); return drB().some(q=>E.dist(q[0],i)<=r); };
E.drErr=(i,n)=>{ const s=S(); if(!E.drTech()) return 'اول پژوهش «پهپاد» را در شاخهٔ نظامی انجام بده'; if(!((s.st&&s.st.drone)>=5)) return 'پهپاد کافی در انبار نیست؛ خط تولید پهپاد بگذار یا بخر'; if(!drB().length) return 'پایگاه هوایی یا موشکی سالمی نداری'; if(i!=null&&!E.drIn(i)) return 'بیرون از برد '+fa(E.drRange())+' کیلومتری پهپادهاست'; if(E.drLeft()<5) return 'سهم پرتاب امروز تمام شده؛ فردا دوباره'; return null; };
/* احتمال رهگیری: پدافند هدف، فناوری پهپاد و بزرگی دسته */
E.drMiss=(ad,n)=>cl(.3+ad*.55-mod('drone')*.08-Math.min(.14,n/360),.12,.88);
E.drSpend=function(i,n){ const e=E.drErr(i,1); if(e) return e; const s=S(); n=Math.min(n||50,E.drNow()); if(!s.drD||s.drD.d!==s.day) s.drD={d:s.day,n:0}; s.drD.n+=n; s.st.drone-=n; return n; };
E.drTargets=()=>{ const s=S(), o=[]; if(E.drErr(null,1)) return o; const B=drB(), r=E.drRange(); s.R.forEach((x,i)=>{ if(E.enemy(x.c)&&B.some(q=>E.dist(q[0],i)<=r)) o.push(i); }); return o; };
E.fireDrones=function(i,n0){ const s=S(), x=s.R[i], t=x.c; if(!E.enemy(t)) return 'این منطقه دشمنِ در جنگ نیست'; const e=E.drErr(i,1); if(e) return e; if(E.milPP){ const p=E.milPP(); if(p) return p; } const n=E.drSpend(i,n0); if(typeof n==='string') return n;
  const c=s.C[t], p=E.drMiss(E.enemyAD(t),n); let hit=0; for(let k=0;k<n;k++) if(_.rnd()>p) hit++; const q=hit*.42, w=Math.round(q);
  if(w&&E.hitRegion) E.hitRegion(i,w); x.dmg=Math.min(1,(x.dmg||0)+q*.018); x._gorg=Math.max(0,(x._gorg==null?100:x._gorg)-q*2.6); s.U.forEach(u=>{ if(u.o===t&&u.r===i){ u.str-=q*1.1; u.org-=q*2; } }); s.U=s.U.filter(u=>u.str>3);
  if(c){ c.pow=Math.max(1,c.pow-q*.025); c.weary=(c.weary||0)+q*.14; c.adw=Math.min(.35,(c.adw||0)+n*.0016); }
  _.log('حملهٔ پهپادی به '+REG[i].n+': '+fa(hit)+' از '+fa(n)+' پهپاد به هدف خورد','mil',i); E.onFx&&E.onFx('msl',{to:i,side:s.me,hit,n,dr:1}); return {hit,n}; };
E.hooks.day.push(()=>{ const s=S(); for(const t in s.C){ const c=s.C[t]; if(c.adw>0) c.adw=Math.max(0,c.adw-.012); } });
/* دشمن هم پهپاد دارد؛ روزی که پهپاد می‌فرستد موشک نمی‌زند تا سختی جنگ عوض نشود */
const FD={USA:300,ISR:260,RUS:500,UKR:400,TUR:200,CHN:400,SAU:60,ARE:60,AZE:120,PAK:60,IND:80};
E.foeDrones=(t,c,aw)=>{ const s=S(); if(!FD[t]||E.jdate()[0]<1395) return 0; if(c.drn==null) c.drn=FD[t]; if(c.drn<4||_.rnd()>(aw?.28:.03)) return 0; const n=Math.min(c.drn,Math.round(4+_.rnd()*(aw?22:6))); c.drn-=n; return n; };
E.hooks.month.push(()=>{ const s=S(); for(const t in FD){ const c=s.C[t]; if(c&&c.drn!=null) c.drn=Math.min(FD[t],c.drn+FD[t]*.08); } });
/* ناوگان در برد: از مرکز دریا تا نزدیک‌ترین پایگاه */
E.drFleetIn=f=>{ const L=D.SEA&&D.SEA.lab[f.z]; if(!L) return false; const r=E.drRange(); return drB().some(q=>{ const R=REG[q[0]], k=40075*Math.cos(R.lat*Math.PI/180)/4000; return Math.hypot(L[0]-R.lx,L[1]-R.ly)*k<=r; }); };

if(typeof document==='undefined'||!U.sheets) return;
const $=q=>document.querySelector(q), btn=U.btn, IM=(n,c)=>'<img class="ic'+(c?' '+c:'')+'" src="'+n+'" alt="">', SH=IM('ic/shahed.webp');
U.drAct=i=>{ const e=E.drErr(i,1), n=E.drNow(), ad=E.enemyAD(S().R[i].c); return '<div class="actc">'+btn('strk:dr:'+i,SH+' پهپاد انتحاری ('+fa(n)+' فروند · ۱ قدرت)','danger',!!e)+'<div class="ad">'+(e?e+'.':'از '+fa(n)+' پهپاد حدود '+fa(Math.round(n*(1-E.drMiss(ad,n))))+' فروند به هدف می‌رسد و پدافند دشمن خسته می‌شود تا موشک‌های بعدی بهتر رد شوند.')+'</div></div>'; };
U.acts.drgo=()=>{ const T=E.drTargets(); const e=E.drErr(null,1); if(e) return e; U.startTarget(new Set(T),i=>{ const r=E.fireDrones(i); U.toast(typeof r==='string'?r:'پهپادها به '+REG[i].n+': '+fa(r.hit)+' از '+fa(r.n)+' اصابت'); U.topbar(); },'هدف پهپادها را لمس کن. در انبار: '+fa(Math.floor(S().st.drone||0)),'هیچ منطقهٔ دشمنی در برد پهپادها نیست'); return true; };
U.acts.drln=()=>E.setLine('drone',1);
function drCard(){ const s=S(), e=E.drErr(null,1), war=E.hzWar(), L=s.lines&&s.lines.drone||0; return '<h3>پهپاد انتحاری</h3><div class="card"><div class="row"><b>'+SH+' آماده در انبار</b><b>'+fa(Math.floor(s.st.drone||0))+'</b></div><div class="row"><span>برد</span><b>'+fa(E.drRange())+' کیلومتر</b></div><div class="row"><span>پرتاب باقی‌ماندهٔ امروز</span><b>'+fa(E.drLeft())+' از '+fa(E.drCap())+'</b></div><div class="row"><span>خط تولید</span><b>'+fa(L)+'</b></div>'+
  '<div class="actc">'+btn('drgo','انتخاب هدف روی نقشه','danger',!!e||!war)+'<div class="ad">'+(e?e+'.':!war?'فقط هنگام جنگ ممکن است.':'هر دسته تا ۵۰ پهپاد و ۱ قدرت سیاسی. پدافند دشمن را خسته می‌کند؛ پیش از موشک بفرست.')+'</div></div>'+btn('drln','+ خط تولید پهپاد','sm')+'</div>'; }

/* ───── ۲. نمای نیروی هوایی و پدافند ───── */
let AC=null, acD=-1; const cov=i=>{ const s=S(); if(acD!==s.day||!AC||AC.s!==s){ acD=s.day; AC={s}; } return AC[i]==null?(AC[i]=E.adCover(i)):AC[i]; };
const mix=(a,b,t)=>'rgb('+a.map((v,k)=>Math.round(v+(b[k]-v)*t)).join()+')';
U.airFill=(i,c)=>{ if(c==='IRN'){ const v=cl((cov(i)-.08)/.6,0,1); return v<.5?mix([122,48,40],[150,120,46],v*2):mix([150,120,46],[34,150,140],v*2-1); } if(E.enemy(c)) return mix([92,44,44],[190,40,40],cl(E.enemyAD(c),0,1)); return '#2b3038'; };
const okAD=x=>x.mb.reduce((a,b,j)=>a+(b==='ad'&&((x.mbd||[])[j]||0)<60?1:0),0);
U.airTxt=i=>{ const s=S(), q=s.U.filter(u=>u.o==='IRN'&&u.k==='sq'&&u.r===i).length; return 'پوشش پدافند '+fa(Math.round(cov(i)*100))+'٪'+(q?' · '+fa(q)+' اسکادران':''); };
U.adStacks=()=>{ const o=[]; S().R.forEach((x,i)=>{ if(x.c!=='IRN') return; const L=x.mb.map((b,j)=>b==='ad'?{k:'ad',o:'IRN',r:i,str:100-((x.mbd||[])[j]||0),org:100}:0).filter(Boolean); if(L.length) o.push({r:i,o:'IRN',k:'ad',u:L}); }); return o; };
U.airLeg=()=>{ const s=S(), own=s.R.map((x,i)=>x.c==='IRN'?i:-1).filter(i=>i>=0), n=own.reduce((a,i)=>a+okAD(s.R[i]),0), q=s.U.filter(u=>u.o==='IRN'&&u.k==='sq').length, av=own.reduce((a,i)=>a+cov(i),0)/Math.max(1,own.length); return '<b>نیروی هوایی و پدافند</b><span>پوشش: کم <i style="width:80px;background:linear-gradient(270deg,#7a3028,#96782e,#22968c)"></i> زیاد</span><span>میانگین '+fa(Math.round(av*100))+'٪</span><span>'+fa(n)+' پدافند</span><span>'+fa(q)+' اسکادران</span><span>'+fa(Math.floor(s.st.drone||0))+' پهپاد</span>'; };
const mb=$('#modes [data-m="3"]'), ab=document.createElement('button'); ab.id='airb'; ab.type='button'; ab.hidden=true; ab.innerHTML='<i>'+IM('ic/fighter.webp')+'</i>هوایی'; ab.setAttribute('aria-label','نیروی هوایی و پوشش پدافند'); if(mb){ $('#modes').appendChild(ab); }
const place=()=>{ if(mb) ab.style.top=mb.offsetTop+'px'; }; window.addEventListener('resize',place);
ab.addEventListener('click',e=>{ e.stopPropagation(); U.airV=U.airV?0:1; AC=null; U.clearSel(); U.setMode(3); });
U.onMode=m=>{ ab.hidden=m!==3; ab.classList.toggle('on',!!U.airV); place(); if(U.redrawLand) U.redrawLand(); };
/* حلقهٔ ۴۰۰ کیلومتری هر پدافند و برد اسکادران انتخاب‌شده */
function ring(c,i,km,st,fl,w){ const R=REG[i], n=56; c.beginPath(); for(let k=0;k<=n;k++){ const a=k/n*6.2832, la=R.lat+km/111.2*Math.sin(a), lo=R.lon+km/111.2*Math.cos(a)/Math.max(.2,Math.cos((R.lat+la)/2*Math.PI/180)), p=E.proj(lo,la), q=U.toS(p[0],p[1]); k?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]); } if(fl){ c.fillStyle=fl; c.fill(); } c.lineWidth=w||1.6; c.strokeStyle=st; c.stroke(); }
U.drawHooks.push(c=>{ const s=U.getS(); if(!s||U.getMode()!==3) return; const q=U.sel(); c.save(); if(U.airV){ c.setLineDash([]); s.R.forEach((x,i)=>{ if(x.c==='IRN'&&okAD(x)) ring(c,i,400,'rgba(120,236,220,.75)','rgba(60,210,195,.055)',1.5); }); } if(q&&q.k==='sq'&&q.units[0]){ c.setLineDash([9,7]); ring(c,q.units[0].home!=null?q.units[0].home:q.r,D.U.sq.range,'rgba(140,196,255,.9)','rgba(110,170,255,.05)',2); } c.restore(); });

/* ───── ۳. برگه‌ها ───── */
const mil0=U.sheets.mil; U.sheets.mil=function(){ const r=mil0.apply(this,arguments); try{ if(/<button[^>]*data-act="milseg:ops"[^>]*class="on"|class="on"[^>]*data-act="milseg:ops"/.test(r[1])){ let h=r[1].replace('هر حمله، مانور، رزمایش و انتصاب فرمانده ۱ قدرت سیاسی می‌برد.','هر حمله، مانور، رزمایش و انتصاب فرمانده ۱ قدرت سیاسی می‌برد؛ هزینهٔ تنگهٔ هرمز روی خودش نوشته شده است.'); const i=h.indexOf('<h3>تنگهٔ هرمز</h3>'); return [r[0], i>=0? h.slice(0,i)+drCard()+h.slice(i) : h+drCard()]; } }catch(e){} return r; };
E.hooks.day.push(()=>{ if(U.airV) AC=null; });

/* ───── ۳ب. نردبان تجارت ───── */
const pendRow=p=>'<div class="actc">'+btn('edpay:'+p.t,'پرداخت '+E.money(p.cost)+' · '+E.name(p.t),S().cash>=p.cost?'primary':'',S().cash<p.cost)+'<div class="ad">'+(S().cash>=p.cost?'':'خزانه هنوز این پول را ندارد. ')+'تجارت به سطح '+fa(p.lv)+' می‌رسد · '+fa(Math.max(0,p.d-S().day))+' روز مانده. در پایان مهلت، اگر پول باشد خودکار پرداخت می‌شود؛ وگرنه توافق باطل و رابطه ۵ واحد کم می‌شود.</div></div>';
U.trCard=t=>{ const s=S(), c=s.C[t], lv=c.trade?Math.max(1,c.edev||0):0, p=E.edevPend(t), mo=l=>E.money(E.trMonth(t,l)); const W=s.sanc>=2&&c.bloc==='W', no=c.rel<10||W||s.pp<20;
  let h='<div class="trl"><b>تجارت: '+(lv?'سطح '+fa(lv)+' از ۵':'بدون قرارداد')+'</b><span>'+[1,2,3,4,5].map(i=>'<i class="'+(i<=lv?'on':'')+'"></i>').join('')+'</span></div>';
  h+='<div class="actc">'+btn('dip:'+t+':trade',lv?'✓ قرارداد تجاری بسته شده':'بستن قرارداد تجاری (۲۰ قدرت)','sm'+(lv?'':' primary'),!!lv||no)+'<div class="ad">'+(lv?'«'+E.edevName(lv)+'» · درآمد ماهانه '+mo(lv)+'.':W?'تحریم‌ها اجازه نمی‌دهد.':c.rel<10?'رابطه باید دست‌کم +۱۰ باشد.':'تجارت از سطح ۱ آغاز می‌شود؛ ماهی حدود '+mo(1)+'. شمار قراردادها محدودیتی ندارد.')+'</div></div>';
  if(p) return h+pendRow(p); if(!lv||lv>=5) return h; const cost=E.edevCost(t), wait=(c.edT||0)>s.day, e=E.edevWhy(t);
  return h+'<div class="actc">'+btn('edev:'+t,'توسعه به سطح '+fa(lv+1)+' ('+E.money(cost)+')','sm',!!e||wait||s.cash<cost)+'<div class="ad">'+(e?e+'.':wait?'توسعهٔ قبلی '+fa(c.edT-s.day)+' روز دیگر تمام می‌شود.':s.cash<cost?'خزانه کافی نیست.':'درآمد ماهانه از '+mo(lv)+' به '+mo(lv+1)+' می‌رسد و نفوذ ایران بیشتر می‌شود.')+'</div></div>'; };
const pendCard=()=>{ const L=S().edP||[]; return L.length?'<div class="card bq"><b>در انتظار پرداخت</b>'+L.map(pendRow).join('')+'</div>':''; };
for(const k of ['dip','eco']){ const f=U.sheets[k]; U.sheets[k]=function(){ const r=f.apply(this,arguments); try{ return [r[0],pendCard()+r[1]]; }catch(e){ return r; } }; }
{ const a0=E.advise; if(a0) E.advise=function(tab){ const o=a0.apply(this,arguments); if(tab==='dip'&&o.length<3){ const s=S(), t=Object.keys(s.C).filter(t=>!E.edevWhy(t)&&!((s.C[t].edT||0)>s.day)&&!E.edevPend(t)&&E.edevCost(t)<s.cash*.15).sort((a,b)=>s.C[b].gdp-s.C[a].gdp)[0]; if(t) o.push({t:'توسعهٔ تجارت با '+E.name(t),why:'هزینه '+E.money(E.edevCost(t)),act:'edev:'+t}); } return o; }; }

/* ───── ۴. پوستهٔ دکمه‌ها، زبانه‌ها و کارت‌ها ───── */
const K=window.SKIN; if(!K) return; const v=n=>'var(--sk-'+n+')';
const css=document.createElement('style'); css.id='skin'; css.textContent=':root{'+Object.keys(K).map(k=>'--sk-'+k+':url('+K[k]+')').join(';')+'}'+`
.b,#sheet .seg button{border:0 solid transparent;background:none;border-radius:0;box-sizing:border-box}
.b{border-style:solid;border-width:9px 13px;padding:0 3px;min-height:40px;line-height:1.45;color:#eef5fd;font-weight:700;text-shadow:0 1px 2px #000a;border-image:${v('blue')} 67 fill/17px stretch;transition:transform .12s cubic-bezier(.2,.8,.2,1),filter .12s}
.b img.ic{filter:drop-shadow(0 1px 2px #0009)}
.b.sm{padding:0 1px;border-width:7px 11px;min-height:36px;border-image-width:14px}.b.xs{border-width:4px 8px;padding:0;border-image-width:9px}
.b.primary,#dlg .bt .b:first-child:not(.danger):not(.ghost),#tour .b:not(.ghost){border-image-source:${v('teal')}}
.b.warn{border-image-source:${v('gold')};color:#2c1900;text-shadow:0 1px 0 #ffe9b088}
.b.danger{border-image-source:${v('red')};color:#fff1ec}
.b.ghost{border-image:${v('card')} 60 fill/12px stretch;color:#d5e2ef}
.b:disabled{opacity:1;border-image-source:${v('grey')};color:#e3e6e8;text-shadow:0 1px 2px #000c}.b:disabled img.ic{filter:grayscale(.8)}
.b:not(:disabled):active{filter:brightness(1.2)}.b.warn:active{border-image-source:${v('goldp')};color:#ffeec4}
#ev .opts .b{min-height:52px}
.card:not(.lead2),.crow{background:#152536;border:1px solid transparent;border-radius:0;border-image:${v('card')} 60 fill/13px stretch;padding:12px 13px}
.crow{padding:9px 12px}.card.dg{border-image:none;border:1px solid #8a2f2f;border-radius:10px}.card.bq,.card.tk.act{filter:drop-shadow(0 0 5px #d6a72c77)}
.card.tk.done{filter:drop-shadow(0 0 4px #2fae7b88)}
/* کارت پژوهش و برنامه: عنوان، توضیح و دکمه زیر هم، نه سه ستون باریک */
.card.tech{display:block!important;padding:12px 13px;padding-inline-start:66px;min-height:62px}.card.tech img.tic{right:14px;top:14px;width:44px;height:44px}
.card.tech .row{padding:0 0 2px;align-items:flex-start;gap:8px}.card.tech .row b{flex:1;min-width:0;text-align:right;font-size:14.5px;line-height:1.5}.card.tech .row span{flex:0 0 auto;font-size:12px;color:#ffe08a;padding-top:2px}.card.tech .mut{margin:2px 0 7px}.card.tech .b{width:auto;min-width:96px;margin:0}
/* زبانه‌های بالای برگه: تصویر بالا، نوشته پایین؛ چیزی روی هم نمی‌افتد */
#sheet .seg{gap:5px;margin:8px 0}#sheet .seg button{border-style:solid;border-width:7px 9px;padding:0;min-height:38px;min-width:58px;font-size:12.5px;line-height:1.3;color:#cfdcea;border-image:${v('card')} 60 fill/11px stretch;overflow-wrap:anywhere}
#sheet .seg button.on{background:none;color:#2c1900;text-shadow:0 1px 0 #ffe9b066;border-image:${v('gold')} 67 fill/14px stretch}
#sheet .seg.seg2{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}#sheet .seg.seg2:has(>:nth-child(4):last-child){grid-template-columns:repeat(4,minmax(0,1fr))}#sheet .seg.seg2:has(>:nth-child(2):last-child){grid-template-columns:repeat(2,minmax(0,1fr))}#sheet .seg.seg2:has(>:nth-child(5):last-child){grid-template-columns:repeat(6,minmax(0,1fr))}#sheet .seg.seg2:has(>:nth-child(5):last-child)>*{grid-column:span 2}#sheet .seg.seg2:has(>:nth-child(5):last-child)>:nth-child(n+4){grid-column:span 3}#sheet .seg.seg2 button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:0;min-height:62px;border-width:8px 5px;font-size:12px;overflow-wrap:normal;word-break:normal;border-image:${v('sq')} 57 fill/15px stretch}
#sheet .seg.seg2 button.on{color:#ffe08a;text-shadow:0 1px 2px #000;border-image-source:${v('sqon')};filter:brightness(1.22)}#sheet .seg.seg2 img.ic.sg{width:25px;height:25px;margin:0}
#sheet .x{border:0;border-radius:50%;background:${v('x')} center/100% 100% no-repeat;color:transparent;font-size:0;width:42px;height:42px}
#sheet{border-image:none;box-shadow:0 0 0 1px #0a121b,0 -10px 34px #000b}#sheet .hd{background:linear-gradient(#1b2f44,#0f1b2800);border-radius:15px 15px 0 0}#sheet .ttl{color:#ffe9b4;text-shadow:0 2px 3px #000}
#sheet h3{display:flex;align-items:center;gap:8px;font-size:14px;margin:14px 2px 8px}#sheet h3::after{content:"";flex:1;height:2px;background:linear-gradient(270deg,#d6a72c99,#d6a72c00)}
.off .b,.row .b{flex:0 0 auto}.off>div{flex:1}
.row .pill{color:#fff;text-shadow:0 1px 2px #000b}.trl{display:flex;justify-content:space-between;align-items:center;margin:10px 0 2px}.trl span{display:flex;gap:4px}.trl i{width:22px;height:7px;border-radius:4px;background:#0a131d;border:1px solid #3b5470}.trl i.on{background:linear-gradient(#ffe08a,#c98f1e);border-color:#d6a72c}
.lockn{background:#3a2410;border:1px solid #a8741a;border-radius:8px;padding:7px 10px;margin:6px 0;font-size:13px;line-height:1.7;color:#ffdf9a}
/* دکمه‌های کنار نقشه */
#modes button{background:none;border-radius:0;border:1px solid transparent;border-image:${v('sq')} 57 fill/14px stretch;color:#e6eef7;text-shadow:0 1px 2px #000;font-weight:600}
#modes button.on{background:none;border-image-source:${v('sqon')};color:#ffe08a;filter:brightness(1.25)}
#airb{position:absolute!important;right:calc(100% + 6px);animation:abin .3s cubic-bezier(.2,1.4,.4,1)}@keyframes abin{from{opacity:0;transform:translateX(16px) scale(.8)}}
#menuBtn{border:1px solid transparent;background:none;border-radius:0;border-image:${v('sq')} 57 fill/11px stretch}
#tabs{background:linear-gradient(#16273a,#0a131d);border-top:1px solid #a8741a}
#tabs button.on{background:linear-gradient(#d6a72c33,#d6a72c08)}
@media (min-width:560px){#tabs{gap:3px;padding-inline:4px}#tabs button{background:${v('tab')} center/100% 100% no-repeat;text-shadow:0 1px 2px #000}#tabs button.on{background-image:${v('tabon')};color:#2c1900;text-shadow:0 1px 0 #ffe9b088}}
.selbar .kinds{display:flex;gap:4px;flex:0 0 auto}.selbar .kinds button{display:flex;align-items:center;gap:2px;height:40px;min-width:40px;padding:0 7px;font:700 12px Vazirmatn,Tahoma;color:#fff;background:#14202c;border:1px solid #8a6d22;border-radius:9px}.selbar .kinds button.on{background:#d6a72c;color:#1a1200}.selbar .kinds img{width:24px;height:24px;object-fit:contain}
@media (max-width:480px){.selbar{flex-wrap:wrap}.selbar .t{flex:1 0 100%}}
@media (min-width:560px){#sheet .seg.seg2,#sheet .seg.seg2:has(>*){grid-template-columns:repeat(auto-fit,minmax(88px,1fr))!important}#sheet .seg.seg2>*{grid-column:auto!important}}#tour p,#dlg p,#ev .x{text-wrap:pretty}
/* نوار بالا در گوشی باریک: هیچ دکمه‌ای بریده نمی‌شود */
@media (max-width:480px){#top .l1{gap:5px;padding:5px 7px 4px}#top .de{flex:0 1 auto;max-width:66px}#date{white-space:normal;font-size:12px;line-height:1.3}#goal{flex:0 0 36px;padding:0 5px;margin-inline:auto 0}#speed{flex:0 0 auto;gap:2px}#speed button,#speed button[data-s="1"]{flex:0 0 auto;min-width:29px;padding:0 5px;white-space:nowrap}#next{padding:0 6px!important}}
@media (max-width:384px){#top .l1{gap:3px}#menuBtn{width:32px}#goal{flex-basis:32px;padding:0 3px}#top .de{max-width:62px}#date{font-size:11px}#speed button,#speed button[data-s="1"]{min-width:26px;padding:0 3px}#next{padding:0 4px!important}}
@media (max-height:520px) and (min-width:560px){.b{min-height:36px;border-width:6px 12px}#sheet .seg.seg2 button{min-height:54px;border-width:5px 4px}#sheet .x{width:40px;height:40px}}`;
document.head.appendChild(css);
})();
