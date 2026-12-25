/* ایرانشهر — جهان زنده: پایگاه‌های آمریکا و اشغال عراق و افغانستان بر پایهٔ تاریخ، کمک متحدان در جنگ،
   دید محدود (مه جنگ)، مسیرهای تجارت دریایی و تنگهٔ هرمز، توسعهٔ اقتصادی کشورهای دوست، اقدام با گروه‌های همسو،
   دیپلماسی و جنگ میان کشورهای دیگر، آموزش و درجهٔ یگان‌ها. */
(function(){
const E=window.ENG, D=window.GD, _=E._, REG=E.REG, fa=E.fa, U=window.UI;
const clamp=_.clamp, rnd=()=>_.rnd(), NR=REG.length, SEA=D.SEA;
let S=null; const st=()=>(S=E.S());
const log=(t,c)=>_.log(t,c||'int'); const alert=(a,b)=>E.onAlert&&E.onAlert(a,b);
const jy=()=>{ const j=E.jdate(); return j[0]+(j[1]-1)/12+(j[2]-1)/365; };
const near=(tag,lon,lat)=>{ let b=-1,bd=1e9; for(let i=0;i<NR;i++){ const r=REG[i]; if(r.o0!==tag) continue; const d=(r.lon-lon)**2+(r.lat-lat)**2; if(d<bd){bd=d;b=i;} } return b; };
const isAlly=t=>t&&t!==S.me&&S.C[t]&&S.C[t].st==='ally';
const intelLv=()=>S.intel?S.intel.lv:0;

/* ───── ۱. آموزش و درجه ───── */
for(const k in D.TPL) D.TPL[k].t=Math.round(D.TPL[k].t*1.6);
if(D.U.div) D.U.div.t=Math.round(D.U.div.t*1.6);
const RANKS=['تازه‌کار','آموزش‌دیده','کارآزموده','زبده','نخبه'], RXP=[0,15,35,60,90];
E.rankOf=u=>{ let r=0; for(let k=0;k<RXP.length;k++) if((u.xp||0)>=RXP[k]) r=k; return r; };
E.rankName=u=>RANKS[E.rankOf(u)];
function applyRank(u){ if(u.q0==null) u.q0=u.q||1; const r=E.rankOf(u); if(u._rk!==r){ u._rk=r; u.q=u.q0*(1+0.07*r); } }
E.maneuver=function(){ st(); if((S.manT||0)>S.day) return 'مانور بعدی '+fa(S.manT-S.day)+' روز دیگر'; if(S.pp<20) return 'قدرت سیاسی کافی نیست (۲۰)';
  const my=S.U.filter(u=>u.o===S.me); if(!my.length) return 'یگانی نداری';
  const cost=Math.max(5, S.stat.inc*12); if(S.cash<cost) return 'خزانه کافی نیست';
  S.cash-=cost; S.pp-=20; S.manT=S.day+60; my.forEach(u=>{ u.xp=Math.min(120,(u.xp||0)+(u.k==='div'?10:6)); u.org=Math.max(40,u.org-10); applyRank(u); });
  log('مانور بزرگ نظامی برگزار شد؛ یگان‌ها تجربه گرفتند','mil'); return null; };
E.maneuverCost=()=>Math.max(5,(S||st()).stat.inc*12);

/* ───── ۲. پایگاه‌های آمریکا ───── */
const BASES=[['اینجرلیک','TUR',35.43,37.0,1334,9999],['ناوگان پنجم','BHR',50.61,26.21,1374,9999],['کمپ دوحه','KWT',47.9,29.3,1370,1378],['کمپ عریفجان','KWT',48.15,28.88,1378,9999],
 ['العدید','QAT',51.31,25.12,1381,9999],['الظفره','ARE',54.55,24.25,1378,9999],['شاهزاده سلطان','SAU',47.58,24.06,1370,1382],['شاهزاده سلطان','SAU',47.58,24.06,1398,9999],
 ['ثمریت','OMN',54.02,17.67,1359,9999],['کمپ لمونیه','DJI',43.15,11.55,1381,9999],['بگرام','AFG',69.27,34.95,1380.6,1400.4],['قندهار','AFG',65.85,31.5,1380.7,1393],
 ['عین‌الاسد','IRQ',42.44,33.79,1382.1,1390.8],['بلد','IRQ',44.36,33.94,1382.1,1390.8],['عین‌الاسد','IRQ',42.44,33.79,1393.5,9999],['حریر','IRQ',44.36,36.53,1393.5,9999],
 ['التنف','SYR',38.62,33.5,1395,9999],['موفق السلطی','JOR',36.78,32.36,1392,9999],['ماناس','KGZ',74.48,43.06,1380.7,1393.3],['خان‌آباد','UZB',65.92,38.83,1380.7,1384.6]]
 .map((b,id)=>({id,n:b[0],t:b[1],lon:b[2],lat:b[3],r:near(b[1],b[2],b[3]),a:b[4],z:b[5]}));
E.BASES=BASES;
/* نوع پایگاه: فرودگاه، بندر، اردوگاه زمینی یا رادار؛ ad یعنی آتشبار پاتریوت هم دارد (از سال داده‌شده) */
const BK={'اینجرلیک':['usair',1370],'ناوگان پنجم':['usnav',1382],'کمپ دوحه':['uscamp',1370],'کمپ عریفجان':['uscamp',1382],'العدید':['usair',1382],'الظفره':['usair',1382],'شاهزاده سلطان':['usair',1370],'ثمریت':['usair'],'کمپ لمونیه':['usair'],'بگرام':['usair',1382],'قندهار':['usair'],
 'عین‌الاسد':['usair',1399],'بلد':['usair',1383],'حریر':['usair',1399],'التنف':['uscamp'],'موفق السلطی':['usair',1392],'ماناس':['usair'],'خان‌آباد':['usair'],'علی السالم':['usair',1370],'کمپ بوئرینگ':['uscamp'],'ظهران و الخبر':['usair',1370],'مصیره':['usair'],'شیندند':['usair'],'رادار کورجیک':['usrad',1391]};
const BN={usair:'پایگاه هوایی',usnav:'بندر ناوگان',uscamp:'اردوگاه زمینی',usrad:'ایستگاه رادار'};
E.baseKind=b=>{ const q=BK[b.n]||['usair']; return {k:q[0],ad:!!q[1]&&jy()>=q[1],n:BN[q[0]]}; };
E.usBases=function(){ st(); const y=jy(); return BASES.filter(b=>b.r>=0 && y>=b.a && y<b.z && S.R[b.r].c!==S.me && !(S.baseDead&&S.baseDead[b.id])).map(b=>Object.assign({lv:Math.min(3,1+Math.floor((y-b.a)/6)), off:!!(S.baseOff&&S.baseOff[b.id]>S.day)},b)); };

/* ───── ۳. اشغال عراق و افغانستان ───── */
function occupy(tag, quick){ if(!S.C[tag]) return; if(S.C[tag].st==='war' && E.enemy(tag)) return; if(S.R.filter(x=>x.o===tag&&x.c===S.me).length>S.R.filter(x=>x.o===tag).length/2) return;
  S.occ=S.occ||{}; S.occ[tag]=1; if(quick){ while(occStep(tag)); return; }
  log('آمریکا به '+E.name(tag)+' حمله کرد','int'); alert('حملهٔ آمریکا', 'ارتش آمریکا به '+E.name(tag)+' حمله کرد. منطقه‌ها یکی‌یکی اشغال می‌شوند.'); }
function occStep(tag){ const cand=[]; S.R.forEach((x,i)=>{ if(x.o===tag && x.c===tag) cand.push(i); }); if(!cand.length){ S.occ[tag]=2; return false; }
  cand.sort((a,b)=>(REG[b].w||0)-(REG[a].w||0)); const i=cand[0]; S.R[i].c='USA';
  if(S.U.filter(u=>u.o==='USA'&&u.k==='div').length<14){ const u=_.addUnit('div','USA',i,100); u.q=1.3; u.xp=70; }
  E.onMapChange&&E.onMapChange(); return true; }
function leave(tag, to){ S.occ=S.occ||{}; S.occ[tag]=0; let n=0; S.R.forEach((x,i)=>{ if(x.o===tag && x.c==='USA'){ x.c=to||tag; n++; } });
  S.U=S.U.filter(u=>!(u.o==='USA' && S.R[u.r].o===tag)); if(n){ log('آمریکا نیروهایش را از '+E.name(tag)+' بیرون برد','int'); alert('خروج آمریکا', 'نیروهای آمریکا '+E.name(tag)+' را ترک کردند.'); }
  E.onMapChange&&E.onMapChange(); }
const HIST=[{k:'afg',y:1380.6,f:q=>occupy('AFG',q)},{k:'irq',y:1382.0,f:q=>occupy('IRQ',q)},{k:'irqx',y:1390.75,f:()=>leave('IRQ')},{k:'afgx',y:1400.4,f:()=>{ leave('AFG'); if(S.C.AFG) S.C.AFG.leader='هبت‌الله آخوندزاده'; }}];
function histTick(first){ if(!S.story) return; S.hst=S.hst||{}; const y=jy();
  for(const h of HIST){ if(S.hst[h.k] || y<h.y) continue; S.hst[h.k]=1; if(first && h.k.length===3 && HIST.some(x=>x.k===h.k+'x' && y>=x.y)) continue; h.f(first); }
  if(S.occ) for(const t in S.occ) if(S.occ[t]===1 && S.day%3===0) occStep(t); }

/* ───── ۴. کمک متحدان در جنگ ───── */
function allyTick(){ const enemies=Object.keys(S.C).filter(t=>S.C[t].st==='war'&&t!=='REB'&&t!=='ISIS');
  for(const t in S.C){ const c=S.C[t]; if(!isAlly(t)) { if(c.join) delete c.join; continue; } c.join=c.join||{};
    for(const e of Object.keys(c.join)) if(!enemies.includes(e)){ delete c.join[e]; S.U=S.U.filter(u=>!(u.o===t && u.exp)); log(E.name(t)+' نیروهای اعزامی‌اش را برگرداند','mil'); }
    for(const e of enemies){ if(c.join[e]) continue; if(c.pow<5 || c.rel<35) continue; if(rnd()>0.08) continue;
      c.join[e]=S.day; log(E.name(t)+' در جنگ با '+E.name(e)+' به یاری ایران آمد','mil'); alert('کمک متحد', E.name(t)+' برای جنگ با '+E.name(e)+' نیرو فرستاد.'); deployAlly(t,e); }
    if(Object.keys(c.join).length) allyPlan(t); } }
function deployAlly(t,e){ const c=S.C[t]; const n=clamp(Math.round(c.pow/6),1,8);
  let spots=[]; S.R.forEach((x,i)=>{ if(x.c===t && REG[i].nb.some(j=>S.R[j].c===e)) spots.push(i); }); let exp=false;
  if(!spots.length){ exp=true; S.R.forEach((x,i)=>{ if(x.c===S.me && REG[i].nb.some(j=>S.R[j].c===e)) spots.push(i); }); }
  if(!spots.length) return;
  for(let k=0;k<n;k++){ const u=_.addUnit('div',t,spots[k%spots.length],100); u.q=0.7+c.pow/250; u.xp=30; if(exp) u.exp=1; } }
const pw=u=>(u.q||1)*u.str/100*(0.35+0.65*u.org/100);
function allyPlan(t){ const foe=j=>{ const c=S.R[j].c; return S.C[c] && S.C[c].st==='war' && S.C[t].join[c]; };
  const pass=j=>{ const c=S.R[j].c; return c===t||c===S.me||isAlly(c); };
  S.U.filter(u=>u.o===t&&u.k==='div'&&u.atk<0&&!u.path.length&&u.org>=50).forEach(u=>{
    const tg=REG[u.r].nb.filter(foe); if(tg.length){ const here=S.U.filter(v=>v.o===t&&v.r===u.r&&v.k==='div'&&v.atk<0); const A=here.reduce((a,v)=>a+pw(v),0);
      const j=tg.sort((a,b)=>E.defPow(a)-E.defPow(b))[0]; if(A>E.defPow(j)*0.8){ here.forEach(v=>{ v.path=[j]; v.leg=1; v.pg=0; v.atk=j; v.amph=false; }); } return; }
    // یک گام به سوی نزدیک‌ترین جبهه
    const prev=new Int32Array(NR).fill(-1); prev[u.r]=u.r; const q=[u.r]; let goal=-1;
    while(q.length&&goal<0){ const i=q.shift(); for(const j of REG[i].nb){ if(prev[j]>=0) continue; if(foe(j)){ goal=i; break; } if(!pass(j)) continue; prev[j]=i; q.push(j); } }
    if(goal>=0 && goal!==u.r){ let k=goal; const p=[]; while(k!==u.r){ p.unshift(k); k=prev[k]; } u.path=p.slice(0,6); u.leg=E.legDays?E.legDays(u,u.r,u.path[0]):3; u.pg=0; } }); }

/* ───── ۵. دید محدود ───── */
let VC=null;
function vis(){ st(); if(VC&&VC.d===S.day) return VC; const lv=intelLv(), L=1+Math.floor(lv/2)+(E.mod('recon')>0?1:0), Ls=2+Math.floor(lv/2);
  const dist=new Int16Array(NR).fill(99), q=[];
  const seed=i=>{ if(dist[i]>0){ dist[i]=0; q.push(i); } };
  S.R.forEach((x,i)=>{ if(x.c===S.me||isAlly(x.c)) seed(i); }); S.U.forEach(u=>{ if((u.o===S.me||isAlly(u.o))&&u.r!=null) seed(u.r); });
  for(let h=0;h<q.length;h++){ const i=q[h]; if(dist[i]>=L) continue; for(const j of REG[i].nb) if(dist[j]>dist[i]+1){ dist[j]=dist[i]+1; q.push(j); } }
  let zd=null; if(SEA){ zd=new Int16Array(SEA.n.length).fill(99); const zq=[]; const zs=z=>{ if(zd[z]>0){ zd[z]=0; zq.push(z); } };
    S.R.forEach((x,i)=>{ if(x.c===S.me) (SEA.port[i]||[]).forEach(zs); }); S.U.forEach(u=>{ if(u.o===S.me&&u.sz!=null) zs(u.sz); });
    for(let h=0;h<zq.length;h++){ const z=zq[h]; if(zd[z]>=Ls) continue; for(const y of (SEA.adj[z]||[])) if(zd[y]>zd[z]+1){ zd[y]=zd[z]+1; zq.push(y); } } }
  return VC={d:S.day,dist,zd,L,Ls,lv}; }
E.visReset=()=>{ VC=null; };
E.seeAt=function(r,tag){ st(); if(tag===S.me||isAlly(tag)) return true; if(E.seeUnits&&E.seeUnits(tag)) return true; const V=vis(); return V.dist[r]<=V.L; };
E.seeCnt=function(r,tag){ st(); if(tag===S.me||isAlly(tag)) return true; if(E.seeUnits&&E.seeUnits(tag)) return true; const V=vis(); return V.dist[r]===0 || (V.dist[r]<=1 && V.lv>=2); };
E.seaSee=z=>{ const V=vis(); return !V.zd || V.zd[z]<=V.Ls; };
E.seaCnt=z=>{ const V=vis(); return !V.zd || V.zd[z]<=1 || V.lv>=3; };

/* ───── ۶. تنگهٔ هرمز و مسیر تجارت ───── */
E.hormuzClosed=()=>{ st(); return !!((S.oilAct&&S.oilAct.k==='hormuz'&&(S.oilAct.until||0)>S.day) || (S.hzUntil||0)>S.day); };

/* ───── ۷. توسعهٔ اقتصادی کشورهای دوست ───── */
const EDN=['بدون همکاری','تجارت پایه','سرمایه‌گذاری مشترک','کریدور تجاری','شراکت صنعتی','بازار مشترک'];
E.edevName=lv=>EDN[clamp(lv|0,0,5)];
/* نردبان تجارت: قرارداد = سطح ۱، بعد توسعه تا سطح ۵. درآمد هر کشور به بزرگی اقتصاد خودش بسته است، نه به درآمد ایران؛
   پس با همهٔ کشورها می‌شود تجارت کرد و هزینهٔ هر سطح در حدود ۱۴ تا ۲۶ ماه برمی‌گردد. */
const TRM=[0,1,1.5,2.1,2.8,3.6], PAYB=[0,420,540,660,780], STEP=[0,1,1.6,2.4,3.4];
const eBase=()=>{ if(!S.eInc0&&S.stat&&S.stat.inc) S.eInc0=Math.max(20,S.stat.inc); return S.eInc0||20; };
const trBase=c=>Math.min(12,(c.gdp||0)*0.00035)+(S.eInc0||0)*0.0006;
E.trVal=function(t,lv){ st(); const c=S.C[t]; if(lv==null){ if(!c.trade||c.dead||c.st==='war') return 0; lv=Math.max(1,c.edev||0); } return trBase(c)*TRM[clamp(lv,0,5)]*(S.techs.e6?1.15:1)*(E.hormuzClosed()&&!c.land?0.4:1); };
const sancF=()=>[1,0.8,0.6,0.5][S.sanc]||1;
E.trMonth=(t,lv)=>E.trVal(t,lv)*sancF()*30;
/* هزینه: کف کوچک هر دوره (حدود یک‌هفتم درآمد یک روز آغاز بازی) یا بازگشت سرمایه، هرکدام بیشتر بود؛ با سطح و با رشد اقتصاد کم‌کم بالا می‌رود */
E.edevCost=t=>{ st(); const c=S.C[t], lv=clamp(c.edev||0,1,4), b=(eBase()+Math.max(eBase(),(S.stat&&S.stat.inc)||0))/2; return Math.max(0.15*b*STEP[lv], trBase(c)*(TRM[lv+1]-TRM[lv])*PAYB[lv]*(0.5+0.5*sancF())); };
E.edevWhy=function(t,req){ st(); const c=S.C[t]; if(!c||c.dead) return 'نامعتبر'; if(c.st==='war') return 'در جنگ ممکن نیست'; if(!c.trade) return 'اول قرارداد تجاری ببند'; if((c.edev||0)>=5) return 'به بالاترین سطح رسیده'; if(c.rel<(req?20:30)) return 'رابطه باید دست‌کم +۳۰ باشد'; return null; };
function edUp(t){ const c=S.C[t]; c.edev=Math.min(5,Math.max(1,c.edev||0)+1); c.edT=S.day+150; _.relAdd(t,6); c.inf=clamp((c.inf||0)+5,0,100); log('تجارت با '+E.name(t)+' به سطح '+fa(c.edev)+' («'+EDN[c.edev]+'») رسید','eco'); E.recalc(); }
E.edevPend=t=>{ st(); return (S.edP||[]).find(p=>p.t===t)||null; };
E.edevUp=function(t, req){ st(); const e=E.edevWhy(t,req); if(e) return e; if(E.edevPend(t)) return E.edevPay(t); const cost=E.edevCost(t)*(req?0.8:1); if(S.cash<cost) return 'خزانه کافی نیست'; S.cash-=cost; edUp(t); return null; };
/* قرارداد تازه: سطح ۱؛ اگر قرارداد پیشین لغو شده باشد، یک سطح پایین‌تر از پیش ادامه می‌یابد */
E.trSign=function(t){ st(); const c=S.C[t]; c.trade=1; c.edev=Math.max(1,(c.edS||0)-1); c.edS=0; log('قرارداد تجاری با '+E.name(t)+' بسته شد؛ تجارت در سطح '+fa(c.edev)+' است','int'); E.recalc(); };
E.trBreak=function(t,why){ st(); const c=S.C[t]; if(!c||!c.trade) return; c.trade=0; c.edS=Math.max(1,c.edev||0); c.edev=0; S.edP=(S.edP||[]).filter(p=>p.t!==t); log('قرارداد تجاری با '+E.name(t)+' لغو شد'+(why?'؛ '+why:''),'int'); };
/* درخواست پذیرفته‌شده: ده روز مهلت پرداخت */
E.edevAccept=function(t){ st(); const e=E.edevWhy(t,1); if(e) return e; if(E.edevPend(t)) return 'همین حالا در انتظار پرداخت است'; (S.edP=S.edP||[]).push({t,cost:E.edevCost(t)*0.8,d:S.day+10,lv:Math.max(1,S.C[t].edev||0)+1}); log('توسعهٔ تجارت با '+E.name(t)+' پذیرفته شد؛ ۱۰ روز برای پرداخت فرصت هست','eco'); return null; };
E.edevPay=function(t){ st(); const p=E.edevPend(t); if(!p) return 'درخواستی در انتظار نیست'; const e=E.edevWhy(t,1); if(e){ S.edP=S.edP.filter(q=>q!==p); return e; } if(S.cash<p.cost) return 'خزانه کافی نیست؛ '+fa(Math.max(0,p.d-S.day))+' روز فرصت داری'; S.cash-=p.cost; S.edP=S.edP.filter(q=>q!==p); edUp(t); return null; };
function edevDay(){ for(const t in S.C){ const c=S.C[t]; if(c.trade&&(c.st==='war'||c.dead)) E.trBreak(t,c.dead?'':'جنگ آغاز شد'); }
  if(!S.edP||!S.edP.length) return; for(const p of S.edP.slice()){ const c=S.C[p.t], n=E.name(p.t); if(E.edevWhy(p.t,1)){ S.edP=S.edP.filter(q=>q!==p); log('توسعهٔ تجارت با '+n+' کنار گذاشته شد','eco'); continue; }
    if(S.day>=p.d){ if(S.cash>=p.cost){ E.edevPay(p.t); alert('توسعهٔ تجارت','مهلت تمام شد و سهم ایران خودکار پرداخت شد؛ تجارت با '+n+' به سطح '+fa(c.edev)+' رسید.'); } else { S.edP=S.edP.filter(q=>q!==p); _.relAdd(p.t,-5); c.edR=S.day+180; log('پول توسعهٔ تجارت با '+n+' تأمین نشد و توافق باطل شد','eco'); alert('مهلت تمام شد','پول توسعهٔ تجارت با '+n+' تأمین نشد. توافق باطل شد، رابطه ۵ واحد کم شد و تا شش ماه درخواست تازه نمی‌دهد. سطح تجارت همان است.'); } }
    else if(p.d-S.day===3&&S.cash<p.cost) alert('توسعهٔ تجارت با '+n,'۳ روز تا پایان مهلت؛ '+E.money(p.cost)+' لازم است.'); } }
E.hooks.day.push(()=>{ st(); eBase(); edevDay(); });
E.hooks.newGame.push(s=>{ S=s; s.edP=[]; s.eInc0=0; });
/* ذخیره‌های قدیمی: قرارداد بی‌سطح می‌شود سطح ۱؛ سطح بی‌قرارداد، اگر رابطه و تحریم اجازه دهد، قرارداد می‌گیرد */
E.hooks.load.push(s=>{ S=s; s.edP=s.edP||[]; eBase(); for(const t in s.C){ const c=s.C[t]; if(c.trade&&!c.edev) c.edev=1; else if(c.edev&&!c.trade){ if(c.dead||c.st==='war'||c.rel<0||(s.sanc>=2&&c.bloc==='W')){ c.edS=c.edev; c.edev=0; } else c.trade=1; } } });
function edevMonth(){
  // درخواست کشورهای دوست: بی‌قرارداد، پیشنهاد قرارداد؛ باقرارداد، پیشنهاد توسعه
  if(E.pendingEvent || rnd()>0.3) return;
  const cand=Object.keys(S.C).filter(t=>{ const c=S.C[t]; return t!==S.me&&t!=='REB'&&t!=='ISIS'&&!c.dead&&c.st!=='war'&&c.rel>=40&&(c.edev||0)<5&&!(c.edR>S.day)&&!(c.trade&&c.edT>S.day)&&!E.edevPend(t)&&!(S.sanc>=2&&c.bloc==='W')&&S.R.some(x=>x.c===t); });
  if(!cand.length) return; const t=cand[Math.floor(rnd()*cand.length)], c=S.C[t], n=E.name(t), id='edev:'+t+':';
  if(!c.trade){ E.pendingEvent={ev:{t:n+' پیشنهاد قرارداد تجاری داد', cat:'eco', x:n+' می‌خواهد با ایران قرارداد تجاری ببندد. هزینه‌ای ندارد؛ تجارت از سطح ۱ آغاز می‌شود و ماهی حدود '+E.money(E.trMonth(t,1))+' درآمد می‌آورد.', o:[{t:'بستن قرارداد', e:{}, fx2:id+'deal'},{t:'فعلاً نه', e:{}, fx2:id+'no'}]}, hist:0}; return; }
  const lv=Math.max(1,c.edev||0)+1, cost=E.edevCost(t)*0.8, ok=S.cash>=cost;
  E.pendingEvent={ev:{t:n+' درخواست توسعهٔ تجارت داد', cat:'eco', x:n+' پیشنهاد می‌دهد تجارت به سطح '+fa(lv)+' («'+EDN[lv]+'») برسد. سهم ایران با ۲۰٪ تخفیف '+E.money(cost)+' است و درآمد ماهانه از '+E.money(E.trMonth(t))+' به '+E.money(E.trMonth(t,lv))+' می‌رسد. '+(ok?'':'خزانه حالا این پول را ندارد؛ ')+'اگر بپذیری تا ۱۰ روز فرصت پرداخت داری.',
    o:(ok?[{t:'قبول و پرداخت همین حالا', e:{}, fx2:id+'yes'}]:[]).concat([{t:'قبول، پرداخت تا ۱۰ روز', e:{}, fx2:id+'wait'},{t:'فعلاً نه', e:{}, fx2:id+'no'}])}, hist:0}; }

/* ───── ۸. گروه‌های همسو ───── */
E.pxAct=function(t,k){ st(); const c=S.C[t]; if(!c||!(c.prox>0)) return 'گروهی در این کشور نیست'; if((c.pxT||0)>S.day) return 'این گروه '+fa(c.pxT-S.day)+' روز دیگر آماده است';
  if(k==='arm'){ const cost=Math.max(5,S.stat.inc*6); if(S.cash<cost) return 'خزانه کافی نیست'; S.cash-=cost; c.prox=clamp(c.prox+10,0,100); c.pxT=S.day+20; log('گروه همسو در '+E.name(t)+' تسلیح شد','int'); return null; }
  if(S.pp<15) return 'قدرت سیاسی کافی نیست (۱۵)';
  if(k==='pol'){ S.pp-=15; c.inf=clamp((c.inf||0)+6+c.prox/10,0,100); _.relAdd(t,-2); c.pxT=S.day+30;
    let msg='نفوذ سیاسی گروه همسو در '+E.name(t)+' بیشتر شد'; if(c.inf>=70 && c.rel>=0 && c.st==='neutral'){ c.st='aligned'; msg='با فشار سیاسی گروه همسو، دولت '+E.name(t)+' با ایران همسو شد'; alert('دولت همسو', msg); }
    log(msg,'int'); return null; }
  if(k==='mil'){ S.pp-=15; c.pxT=S.day+30; c.prox=clamp(c.prox-6,0,100);
    const foes=Object.keys(S.C).filter(x=>S.C[x].st==='war'); let msg;
    if(foes.length){ const f=foes[0]; S.C[f].pow=Math.max(1,S.C[f].pow-2.5); S.U.filter(u=>u.o===f).forEach(u=>u.org=Math.max(10,u.org-8)); msg='گروه همسو در '+E.name(t)+' به منافع '+E.name(f)+' حمله کرد و توان آن کم شد'; }
    else { const us=false&&(S.occ&&Object.keys(S.occ).some(x=>S.occ[x]))||E.usBases().some(b=>b.t===t); if(us){ S.usT=clamp((S.usT||0)+6,0,100); msg='گروه همسو در '+E.name(t)+' پایگاه آمریکا را هدف گرفت؛ تنش با آمریکا بالا رفت'; }
      else { c.pow=Math.max(1,c.pow-1); _.relAdd(t,-8); msg='گروه همسو در '+E.name(t)+' عملیات نظامی کرد؛ دولت آن ضعیف‌تر و از ایران ناراضی‌تر شد'; } }
    log(msg,'mil'); return null; }
  return 'نامعتبر'; };

/* ───── ۹. دیپلماسی و جنگ میان کشورهای دیگر ───── */
function worldDiplo(){ const tags=Object.keys(S.C).filter(t=>t!==S.me&&t!=='REB'&&t!=='ISIS'&&!S.C[t].dead&&S.R.some(x=>x.c===t)); if(tags.length<2) return;
  S.ten=S.ten||{}; const pick=()=>{ const i=Math.floor(rnd()*NR); const a=S.R[i].c; const nb=REG[i].nb.map(j=>S.R[j].c).filter(b=>b!==a&&tags.includes(b)&&b!==S.me); return (tags.includes(a)&&nb.length)?[a,nb[Math.floor(rnd()*nb.length)]]:null; };
  for(let k=0;k<4;k++){ const p=pick(); if(!p) continue; const [a,b]=p.sort(); const key=a+'|'+b; const d=(rnd()-0.48)*18; S.ten[key]=clamp((S.ten[key]||20)+d,0,100);
    const T=S.ten[key];
    if(T>85 && (!E.isRival||E.isRival(a,b)) && (S.aiw||[]).length<5 && S.C[a].pow>=4 && S.C[b].pow>=4 && !E.enemy(a) && !E.enemy(b) && !isAlly(a) && !isAlly(b)){ _.startAIWar(a,b,60+Math.floor(rnd()*240)); S.ten[key]=50; log('تنش مرزی به جنگ کشید: '+E.name(a)+' و '+E.name(b),'int'); }
    else if(T>65 && rnd()<0.3) log('تنش میان '+E.name(a)+' و '+E.name(b)+' بالا گرفت','int');
    else if(T<10 && rnd()<0.25) log(E.name(a)+' و '+E.name(b)+' پیمان همکاری بستند','int'); } }

/* ───── اتصال به موتور ───── */
const oldFx=E.fxExt; E.fxExt=function(k,a,b,c2){ st();
  if(k==='edev'){ if(!S.C[a]) return; if(b==='no'){ _.relAdd(a,-3); return; } if(b==='deal'){ if(!S.C[a].trade&&S.C[a].st!=='war') E.trSign(a); return; } let e=E.edevAccept(a); if(!e&&b==='yes') e=E.edevPay(a); if(e) log('توسعهٔ تجارت با '+E.name(a)+' انجام نشد: '+e,'eco'); return; }
  if(k==='mou' && a==='yes') S.hzUntil=0;
  return oldFx&&oldFx(k,a,b,c2); };
E.hooks.newGame.push(s=>{ S=s; if(s.era==='free'){ s.hzUntil=s.day+150; } });
E.hooks.load.push(s=>{ S=s; VC=null; });
let first=true;
/* کشور بی‌خاک در جنگ نمی‌ماند: یا صلح، یا اگر سرزمین مادری هم ندارد، ازبین‌رفته */
function clearGhosts(){ let n=0; for(const t in S.C){ if(t===S.me) continue; const c=S.C[t]; if(c.st!=='war'||S.R.some(x=>x.c===t)) continue; const rb=t==='REB'||t==='ISIS'; if(!rb) E.endWar(t,'annex',true); c.st='neutral'; c.war=0; c.airWar=0; c.noLand=0; if(!rb&&!S.R.some(x=>x.o===t)) c.dead=1; if(S.fall) delete S.fall[t]; S.U=S.U.filter(u=>u.o!==t); n++; } if(n) E.recalc&&E.recalc(); return n; }
E.clearGhosts=()=>{ st(); return clearGhosts(); };
E.hooks.load.push(s=>{ if(s.won){ S=s; clearGhosts(); } });
function checkWin(){ if(S.won&&S.R.every(x=>x.c===S.me)){ clearGhosts(); return; } if(!S.won && S.R.every(x=>x.c===S.me)){ S.won=1; clearGhosts(); log('همهٔ جهان زیر پرچم ایران است','mil'); alert('پیروزی', 'همهٔ کشورهای جهان زیر فرمان ایران درآمدند. می‌توانی بازی را ادامه دهی.'); } }
function fallTick(){ S.fall=S.fall||{}; const gone=[]; for(const t in S.C){ const c=S.C[t]; if(c.st!=='war'||t==='REB'||t==='ISIS'){ delete S.fall[t]; continue; }
    if(S.R.some(x=>x.c===t)){ delete S.fall[t]; continue; } S.fall[t]=(S.fall[t]||0)+1;
    if(S.fall[t]>=5){ delete S.fall[t]; E.endWar(t,'annex',true); c.dead=S.R.some(x=>x.o===t)?0:1; log(E.name(t)+' تسلیم شد؛ همهٔ خاکش در دست دیگران است','mil'); gone.push(E.name(t)); } }
  if(gone.length) alert('تسلیم', gone.length===1? gone[0]+' دیگر خاکی ندارد و تسلیم شد.' : gone.join('، ')+' تسلیم شدند.');
  checkWin(); }
E.hooks.day.push(()=>{ st(); VC=null; histTick(first); first=false; fallTick(); allyTick();
  S.U.forEach(u=>{ if(u.o!==S.me && !isAlly(u.o)) return; if(u.k==='div'){ u.xp=(u.xp||0)+(u.atk>=0?0.4:(Object.values(S.C).some(c=>c.st==='war')?0.02:0.05)); } else u.xp=(u.xp||0)+0.03; u.xp=Math.min(120,u.xp); applyRank(u); });
  if(S.era==='free' && !S.hzLog && E.hormuzClosed()){ S.hzLog=1; log('تنگهٔ هرمز بسته است؛ مسیرهای تجارت دریایی مختل شده‌اند','eco'); } });
E.hooks.month.push(()=>{ st(); edevMonth(); worldDiplo(); });
})();

/* ───── بخش نمایش ───── */
(function(){ const E=window.ENG, D=window.GD, U=window.UI, fa=E.fa, REG=E.REG; const S=()=>U.getS();
// پایگاه‌ها و مسیرهای تجارت روی نقشه
U.extraTaps=[];
U.drawHooks.push(function(c){ const s=S(); if(!s) return; const mode=U.getMode(); U.extraTaps=[]; const z=U.cam.z;
  if((mode===1||mode===3) && D.SEA){ const L=D.SEA.lab, hz=E.hormuzClosed(); c.save();
    if(hz){ const p=L[2]; if(p){ const [x,y]=U.toS(p[0],p[1]); c.fillStyle='rgba(200,40,40,.92)'; c.beginPath(); c.arc(x,y,11,0,7); c.fill(); c.strokeStyle='#fff'; c.lineWidth=2.4; c.beginPath(); c.moveTo(x-5,y-5); c.lineTo(x+5,y+5); c.moveTo(x+5,y-5); c.lineTo(x-5,y+5); c.stroke();
      c.font='700 11px Vazirmatn, Tahoma'; c.textAlign='center'; c.fillStyle='#ffd2cc'; c.fillText('هرمز بسته است',x,y+24); U.extraTaps.push({x,y,msg:'تنگهٔ هرمز بسته است و مسیرهای تجارت دریایی از خلیج فارس مختل شده‌اند.'}); } }
    c.restore(); }
  if(mode!==2 && E.usBases){ E.usBases().forEach(b=>{ const K=E.baseKind(b); const m=U.usSite&&U.usSite(b.id), near=m?U.ss(8,9.2,z)*m[3]:0; if(!m&&mode!==3) return; const p=m||(U.usAnchor?U.usAnchor(b):[REG[b.r].lx,REG[b.r].ly]), [x,y]=U.toS(p[0],p[1]);
    if(m){ if(x<-60||y<-60||x>innerWidth+60||y>innerHeight+60) return; /* مدل سه‌بعدی: نام زیر آن؛ نشان دور هم‌زمان محو می‌شود */ const la=U.ss(8.8,10.2,z)*m[3]; if(m[3]<1&&U.moreFrames) U.moreFrames(); if(la>.02){ const ty=y+Math.max(13,m[2]*z*.62); c.save(); c.globalAlpha=la; c.font='700 11.5px Vazirmatn, Tahoma'; c.textAlign='center'; c.textBaseline='middle'; const w=c.measureText(b.n).width+14; c.fillStyle=b.off?'rgba(90,40,30,.9)':'rgba(22,51,92,.9)'; c.beginPath(); c.rect(x-w/2,ty-9,w,18); c.fill(); c.strokeStyle='#e9eef7'; c.lineWidth=1; c.stroke(); c.fillStyle='#fff'; c.fillText(b.n,x,ty); c.restore(); }
      U.extraTaps.push({x,y,r:Math.max(16,m[2]*z*.45),msg:'',fn:()=>U.openBase&&U.openBase(b.id)}); if(near>=1||mode!==3) return; } const R=(5+b.lv*1.6)*Math.min(1.5,Math.max(.75,z/2));
    if(x<-30||y<-30||x>innerWidth+30||y>innerHeight+30) return;
    c.save(); c.globalAlpha=(b.off?0.55:1)*(1-near); c.fillStyle=b.off?'#4a4f57':'#16335c'; c.strokeStyle=b.off?'#ff8a6a':'#e9eef7'; c.lineWidth=1.6; c.beginPath(); c.arc(x,y,R,0,7); c.fill(); c.stroke();
    /* نشان دور: هواپیما، لنگر، چادر یا رادار */
    c.translate(x,y); c.scale(R/9,R/9); c.fillStyle=c.strokeStyle='#fff'; c.lineWidth=1.6; c.lineCap=c.lineJoin='round'; c.beginPath();
    if(K.k==='usair'){ [[0,-6.4],[1.1,-2.2],[6,1],[6,2.4],[1.1,1.2],[.9,4],[2.6,5.4],[2.6,6.2],[0,5.6],[-2.6,6.2],[-2.6,5.4],[-.9,4],[-1.1,1.2],[-6,2.4],[-6,1],[-1.1,-2.2]].forEach(q=>c.lineTo(q[0],q[1])); c.closePath(); c.fill(); }
    else if(K.k==='usnav'){ c.arc(0,-4.4,1.5,0,7); c.moveTo(0,-2.9); c.lineTo(0,5.4); c.moveTo(-2.8,-1); c.lineTo(2.8,-1); c.moveTo(-5,1.6); c.quadraticCurveTo(-4,5.4,0,5.4); c.quadraticCurveTo(4,5.4,5,1.6); c.stroke(); }
    else if(K.k==='usrad'){ c.arc(-1,1,4.4,.2,2.4); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-.6,-.4); c.lineTo(3,-4); c.moveTo(1.6,-5.4); c.quadraticCurveTo(4.8,-5.6,4.6,-2); c.stroke(); }
    else { c.moveTo(0,-4.6); c.lineTo(5.6,4.2); c.lineTo(1.6,4.2); c.lineTo(0,.6); c.lineTo(-1.6,4.2); c.lineTo(-5.6,4.2); c.closePath(); c.fill(); } c.restore();
    U.extraTaps.push({x,y,msg:K.n+' آمریکا «'+b.n+'» در '+E.name(b.t)+' · سطح '+fa(b.lv), fn:()=>U.openBase&&U.openBase(b.id)}); }); }
});
// دکمه‌ها
U.acts.manv=()=>E.maneuver();
U.acts.edev=p=>{ const e=E.edevUp(p[1]); if(!e) U.toast('تجارت با '+E.name(p[1])+' به سطح '+fa(E.S().C[p[1]].edev)+' رسید'); return e; }; U.acts.edpay=p=>{ const e=E.edevPay(p[1]); if(!e){ U.toast('پرداخت شد؛ تجارت با '+E.name(p[1])+' به سطح '+fa(E.S().C[p[1]].edev)+' رسید'); U.topbar(); } return e; };
U.acts.pxa=p=>{ const e=E.pxAct(p[1],p[2]); if(!e) U.toast('اقدام انجام شد'); return e; };
// برگهٔ نظامی: درجه‌ها و مانور
const om=U.sheets.mil; if(om) U.sheets.mil=function(){ const r=om(); const s=S(); if(!s) return r;
  const my=s.U.filter(u=>u.o===s.me&&u.k==='div'); const cnt=[0,0,0,0,0]; my.forEach(u=>cnt[E.rankOf(u)]++);
  const names=['تازه‌کار','آموزش‌دیده','کارآزموده','زبده','نخبه'];
  const card='<div class="card"><div class="row"><b>درجهٔ لشکرها</b><span>'+names.map((n,k)=>cnt[k]?n+' '+fa(cnt[k]):'').filter(Boolean).join(' · ')+'</span></div>'+
    '<div class="actc">'+U.btn('manv','مانور بزرگ نظامی (۲۰ قدرت)','',(s.manT||0)>s.day)+'<div class="ad">همهٔ یگان‌ها تجربه می‌گیرند و درجه‌شان بالا می‌رود. هزینه حدود '+E.money(E.maneuverCost())+'؛ هر ۶۰ روز یک بار.'+((s.manT||0)>s.day?' <b>مانور بعدی: '+fa(s.manT-s.day)+' روز دیگر</b>':'')+'</div></div>'+
    '<div class="mut">یگان‌ها در زمان صلح آرام‌آرام و در نبرد سریع‌تر تجربه می‌گیرند. هر درجه حدود ۷٪ به قدرتشان اضافه می‌کند.</div></div>';
  const h=r[1], i=h.indexOf('<div class="seg'); if(i>=0){ const j=h.indexOf('</div>',i)+6; return [r[0], h.slice(0,j)+card+h.slice(j)]; }
  return [r[0], h+card]; };
})();
