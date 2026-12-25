/* ایرانشهر — موتور شبیه‌سازی (بدون DOM)
   پول درون موتور میلیون دلار است؛ fmtT آن را به میلیارد تومان با نرخ روز تبدیل می‌کند. */
(function(){
const D = window.GD, M = window.MAPDATA, CD = window.COUNTRYDATA;
const E = window.ENG = {};
E.hooks = {newGame:[], load:[], day:[], week:[], month:[]};
E.S = ()=>S;
const NR = M.r.length;

/* ───── ابزار ───── */
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
let seed = 1;
const rnd = ()=>{ seed=(seed*1664525+1013904223)>>>0; return seed/4294967296; };
E.rnd = rnd; E.clamp = clamp;
const FA='۰۱۲۳۴۵۶۷۸۹';
const faD = s=>String(s).replace(/[0-9]/g,d=>FA[d]);
E.sg = (n,dec)=>{ const s=E.fa(Math.abs(n),dec); return '\u2066'+(n<0?'−':n>0?'+':'')+s+'\u2069'; };
E.fy = n=>String(Math.round(n)).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
E.fa = (n,dec)=>{ if(n==null||isNaN(n)) return '—'; const neg=n<0; n=Math.abs(n);
  let s = dec? n.toFixed(dec) : Math.round(n).toString();
  let [i,f]=s.split('.'); i=i.replace(/\B(?=(\d{3})+(?!\d))/g,'٬');
  const o=faD(i)+(f?'٫'+faD(f):''); return neg? '\u2066−'+o+'\u2069' : o; };
E.faD = faD;
// میلیون دلار → میلیارد تومان
E.toT = musd => musd * S.rate / 1000;
E.fmtT = musd => { const t=E.toT(musd); const a=Math.abs(t);
  return E.fa(t, a<10?1:0); };
// عدد و واحد با هم؛ مبلغ کوچک به میلیون
E.moneyP = musd => { const t=E.toT(musd), a=Math.abs(t); return a>=0.95||a===0?[E.fmtT(musd),'میلیارد']:[E.fa(t*1000,0),'میلیون']; };
E.money = musd => { const p=E.moneyP(musd); return p[0]+' '+p[1]+' تومان'; };
// تبدیل میلادی به شمسی (الگوریتم استاندارد)
function g2j(gy,gm,gd){ const gdm=[0,31,59,90,120,151,181,212,243,273,304,334];
  let jy=(gy<=1600)?0:979; gy-=(gy<=1600)?621:1600; const gy2=(gm>2)?(gy+1):gy;
  let days=(365*gy)+Math.floor((gy2+3)/4)-Math.floor((gy2+99)/100)+Math.floor((gy2+399)/400)-80+gd+gdm[gm-1];
  jy+=33*Math.floor(days/12053); days%=12053; jy+=4*Math.floor(days/1461); days%=1461;
  if(days>365){ jy+=Math.floor((days-1)/365); days=(days-1)%365; } // روز صفر یعنی ۱ فروردین همان سال
  const jm=(days<186)?1+Math.floor(days/31):7+Math.floor((days-186)/30);
  const jd=1+((days<186)?(days%31):((days-186)%30)); return [jy,jm,jd]; }
E.g2j = g2j;
const MONTHS=['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
E.MONTHS = MONTHS;
E.jdate = ()=>{ const d=new Date(S.t); return g2j(d.getUTCFullYear(), d.getUTCMonth()+1, d.getUTCDate()); };
E.jstr = j=>faD(j[2])+' '+MONTHS[j[1]-1]+' '+faD(j[0]);
const jnum = j=>j[0]*10000+j[1]*100+j[2];
E.gyear = ()=>new Date(S.t).getUTCFullYear();

/* ───── جغرافیا ───── */
const W=M.w, R=W/(2*Math.PI), my=lat=>1.25*Math.log(Math.tan(Math.PI/4+0.4*lat*Math.PI/180)), Y0=my(84);
const unproj=(x,y)=>{ const m=Y0-y/R; const lat=(Math.atan(Math.exp(m/1.25))-Math.PI/4)/0.4*180/Math.PI; return [x/R*180/Math.PI-180, lat]; };
const REG = E.REG = M.r.map((r,i)=>{ const [lon,lat]=unproj(r[4],r[5]);
  return {i, id:r[0], o0:r[1], n:r[2], lx:r[4], ly:r[5], lr:r[6], bb:r[7], nb:r[8], coast:!!r[9], km:r[10], w:r[11], sub:r[12], en:r[13], lon, lat}; });
const rad=Math.PI/180;
E.dist = (a,b)=>{ const A=REG[a],B=REG[b]; const dl=(B.lat-A.lat)*rad, dn=(B.lon-A.lon)*rad;
  const h=Math.sin(dl/2)**2+Math.cos(A.lat*rad)*Math.cos(B.lat*rad)*Math.sin(dn/2)**2; return 12742*Math.asin(Math.sqrt(h)); };
const IRIDX = {}; REG.forEach(r=>{ if(r.o0==='IRN') IRIDX[r.n]=r.i; });
E.IRIDX = IRIDX;

/* ───── مالک هر منطقه در هر دوره ───── */
function eraOwner(r, era){
  const o=r.o0, sub=r.sub;
  if(era==='e57'){
    if(D.USSR15.includes(o)) return 'SUN';
    if(D.YUGO.includes(o)) return 'YUG';
    if(o==='CZE'||o==='SVK') return 'CSK';
    if(sub==='DEU-E') return 'DDR';
    if(sub==='YEM-N') return 'YAR'; if(sub==='YEM-S') return 'YMD';
    if(o==='SSD') return 'SDN'; if(o==='ERI') return 'ETH'; if(o==='NAM') return 'ZAF'; if(o==='TLS') return 'IDN';
    if(sub==='CHN-HK') return 'GBR'; if(sub==='CHN-MO') return 'PRT';
    if(o==='UKR'&&sub==='UKR-CR') return 'SUN';
  }
  if(era==='e84'){
    if(o==='SRB'||o==='MNE'||o==='KOS') return 'SCG';
    if(o==='SSD') return 'SDN';
  }
  if(o==='CYN') return 'CYP';
  return o;
}
function eraCtrl(r, era, own){
  if(own==='PSX' && era==='e57') return 'ISR';
  if(r.o0==='CYN') return 'TUR';
  if(r.sub==='UKR-CR' && (era==='e01'||era==='free')) return 'RUS';
  if(r.sub==='YEM-N' && (era==='e01'||era==='free')) return 'HTH';
  return own;
}

/* ───── وضعیت بازی ───── */
let S = null;
E.get = ()=>S;
const NAMEOF = tag => (D.EXTRA[tag]&&D.EXTRA[tag][0]) || (S&&D.NAME_ERA[S.era]&&D.NAME_ERA[S.era][tag]) || (CD[tag]&&CD[tag][0]) || tag;
E.name = tag => tag===S.me ? 'ایران' : NAMEOF(tag);
E.color = tag => (D.EXTRA[tag]&&D.EXTRA[tag][1]) || (CD[tag]&&CD[tag][4]) || '#777';
const POPF = {e57:0.56, e84:0.82, e01:1.02, free:1.04};
const GDPF = {e57:0.13, e84:0.55, e01:1.1, free:1.2};
const eraIdx = era=>({e57:0,e84:1,e01:2,free:2})[era];

E.newGame = function(era, sd){
  seed = sd || (Date.now()>>>0);
  const ER = D.ERAS[era], ec=ER.eco, ir=ER.ir;
  S = { v:3, era, me:'IRN', t:Date.parse(ER.start+'T12:00:00Z'), day:0, speed:1, seed,
    cash: ec.spend*1000/365*45, rate: ec.rate, infl: ec.infl, sanc: ec.sanc, oilPerm:1, oilPxMul:1, oilShock:0, oilShockDays:0,
    pp: 80, rp: 20, sup: ir.sup, satAdj:0, supAdj:0, mp: ir.mp, eq: ir.eq, msl: ir.msl, weary:0,
    laws:{consc:1, subs:1, tax:1, budget:1, media:1}, techs:{}, cab:{}, cabTr:{}, R:[], C:{}, U:[], Q:[], train:[], aiw:[], evDone:{}, log:[],
    nextRand: 60, nextWorld: 90, uid:1, story: era!=='free', sel:null, stat:{}, eraSatBase:ir.sat, eraInfl:ec.infl, warDays:0, notes:[],
    hist:[], fdiN:0, dmgOil:0 };
  ER.techs.forEach(t=>S.techs[t]=1);
  // مناطق
  const tagPop={}, tagW={};
  REG.forEach(r=>{ const o=eraOwner(r,era); const w=r.w+r.km*5; tagW[o]=(tagW[o]||0)+w; });
  const irSum = Object.values(D.IRP).reduce((a,v)=>a+v[0],0);
  REG.forEach(r=>{
    const o=eraOwner(r,era), c=eraCtrl(r,era,o);
    const x={o, c, pop:0, dev:2, inf:2, sat:50, un:5, eb:[], mb:[], q:[], fort:0, dmg:0, eth:0, oil:0, ter:1.2, gar:0, fdi:0};
    if(r.o0==='IRN'){ const p=D.IRP[r.n]||[1,0,1.2,2,0];
      x.pop = p[0]*ir.pop/irSum; x.oil=p[1]; x.ter=p[2]; x.dev=p[3]; x.eth=p[4]; x.inf=clamp(ir.infra+(p[3]-3>0?1:0)-(p[3]<2?1:0),0,5);
    } else {
      const base = D.USSR15.includes(r.o0)||D.YUGO.includes(r.o0)?r.o0:o;
      const cpop = (CD[r.o0]?CD[r.o0][1]:1)*POPF[era];
      const tw = (()=>{ let s=0; REG.forEach(q=>{ if(q.o0===r.o0) s+=q.w+q.km*5; }); return s; })();
      x.pop = cpop*(r.w+r.km*5)/Math.max(1,tw);
      x.ter = 1.1+((r.i*7)%5)/10;
    }
    S.R.push(x);
  });
  // ساختمان‌های آغازین ایران
  const ii = n=>IRIDX[n];
  const addB=(n,k,cnt)=>{ const x=S.R[ii(n)]; if(!x) return; for(let j=0;j<(cnt||1);j++) (D.B[k].k==='mil'?x.mb:x.eb).push(k); };
  [['تهران','civ',3],['تهران','milf',2],['اصفهان','civ',2],['اصفهان','milf',1],['خوزستان','ref',1],['خوزستان','civ',1],['آذربایجان شرقی','civ',1],
   ['خراسان رضوی','civ',1],['فارس','civ',1],['مرکزی','civ',1],['تهران','uni',1],['اصفهان','uni',1],
   ['تهران','bar',1],['خوزستان','bar',1],['کرمانشاه','bar',1],['آذربایجان غربی','bar',1],['خراسان رضوی','bar',1],['فارس','bar',1],['کردستان','bar',1],
   ['تهران','air',1],['اصفهان','air',1],['بوشهر','air',1],['همدان','air',1],['هرمزگان','nav',1],['بوشهر','nav',1],['گیلان','nav',1],
   ['تهران','ad',1],['اصفهان','ad',1],['بوشهر','ad',1]].forEach(a=>addB(...a));
  if(era!=='e57'){ [['کرمانشاه','msl',1],['کرمان','msl',1],['اصفهان','msl',1],['خوزستان','civ',1],['البرز','civ',2],['قزوین','civ',1],['اصفهان','civ',1],['سمنان','milf',1],
    ['یزد','civ',1],['خراسان رضوی','civ',1],['تهران','ad',1],['هرمزگان','ad',1],['هرمزگان','ref',1],['تهران','uni',1]].forEach(a=>addB(...a)); }
  if(era==='e01'||era==='free'){ [['کرمانشاه','air',1],['کرمان','msl',1],['فارس','msl',1],['آذربایجان شرقی','civ',1],['مرکزی','milf',1],['بوشهر','ref',1],
    ['خوزستان','ad',1],['کرمانشاه','ad',1]].forEach(a=>addB(...a)); }
  // کشورها
  const tags = new Set(); S.R.forEach(x=>{ tags.add(x.o); tags.add(x.c); });
  ['ISIS','REB'].forEach(t=>tags.add(t));
  const ei = eraIdx(era);
  tags.forEach(t=>{ if(t===S.me) return;
    const ct = D.CT[t];
    let gdp=0, pop=0; S.R.forEach((x,i)=>{ if(x.o===t){ pop+=x.pop; } });
    // GDP: مجموع کشورهای امروزی متعلق به این برچسب
    const comp=new Set(); REG.forEach(r=>{ if(S.R[r.i].o===t) comp.add(r.o0); });
    comp.forEach(a=>{ if(CD[a]) gdp+=CD[a][2]; });
    gdp*=GDPF[era];
    let pow = ct? ct[0][ei] : clamp(Math.round(3+Math.sqrt(gdp)*0.7+Math.sqrt(pop)*0.7),1,30);
    if(t==='SUN') pow=95; if(t==='HTH') pow=ct[0][2];
    const rel = ct? ct[1][era==='free'?3:ei] : 0;
    S.C[t] = {rel, pow, pow0:pow, gdp, st:'neutral', inf:0, bloc: ct?ct[2]:'N', trade:0, imp:0, stab:60+((t.charCodeAt(0)*7)%30),
      army:0, air:Math.round(pow/5), navy:0, msls:0, war:0, warStart:0, leader:(D.LEADERS[era]||{})[t]||null, allyAt:0};
  });
  const st = D.IRSTAT[era]||{};
  for(const t in st){ if(S.C[t]){ S.C[t].st = st[t]; if(st[t]==='aligned') S.C[t].inf=65; if(st[t]==='ally') { S.C[t].inf=50; S.C[t].rel=Math.max(S.C[t].rel,65);} } }
  // دشمن‌های همیشگی
  ['ISIS','REB'].forEach(t=>{ S.C[t].rel=-100; S.C[t].pow=10; });
  // دارایی موشکی و دریایی کشورها
  const MS = {e57:{SUN:3000,USA:2000,CHN:300,ISR:100,IRQ:100,LBY:50,SYR:30,EGY:50,PRK:100},
              e84:{RUS:3000,USA:2000,CHN:1500,ISR:300,PAK:150,IND:200,PRK:400,SAU:60,SYR:200,TUR:50},
              e01:{RUS:3000,USA:2000,CHN:2500,ISR:400,PAK:250,IND:300,PRK:600,SAU:100,TUR:150,HTH:200,ARE:60,SYR:100},
              free:{RUS:3000,USA:2000,CHN:2500,ISR:400,PAK:250,IND:300,PRK:600,SAU:100,TUR:150,HTH:250,ARE:60,SYR:80}}[era];
  for(const t in S.C){ const c=S.C[t]; c.msls = MS[t]||0;
    const coastal = S.R.some((x,i)=>x.o===t&&REG[i].coast); c.navy = coastal? Math.round(c.pow/9):0; }
  // مسئولان
  S.cab = Object.assign({}, D.CABINET[era]);
  for(const s in S.cab) if(S.cab[s]) assignTrait(s, S.cab[s]);
  // یگان‌ها
  spawnStart(ir);
  computeCountryArmies();
  E.pendingEvent=null; E.hooks.newGame.forEach(f=>f(S));
  S.mod0={sat:mod('sat'), infl:mod('infl')}; // اثر فناوری‌های آغاز دوره در عدد پایهٔ دوره هست و نباید دوباره جمع شود
  S.baseSpend = 0; E.recalc();
  S.baseSpend = Math.max(S.stat.inc*0.3, S.stat.inc*1.02 - upkeep());
  initSat();
  E.recalc();
  log('آغاز بازی: '+E.jstr(E.jdate()), 'pol');
  return S;
};
function assignTrait(slot, name){
  const list = D.SLOT_TRAITS[slot]; if(!list){ return; }
  let h=0; for(const ch of name) h=(h*31+ch.charCodeAt(0))>>>0;
  S.cabTr[name] = list[h%list.length];
}
function ensureBases(ir){ // ظرفیت پایگاه شروع باید با یگان‌های واقعی جور باشد
  const need=(k,b,per,pref)=>{ let have=0; S.R.forEach(x=>{ if(x.c===S.me) have+=x.mb.filter(v=>v===b).length*per; });
    let g=0; while(have<ir[k] && g++<40){ let put=false; for(const nm of pref){ const i=IRIDX[nm]; if(i==null) continue; const x=S.R[i]; if(x.c!==S.me||x.mb.length>=(E.milSlots?E.milSlots(i):D.MIL_SLOTS)) continue; if(b==='nav'&&!REG[i].coast) continue; x.mb.push(b); have+=per; put=true; if(have>=ir[k]) break; } if(!put) break; } };
  need('navy','nav',2,['هرمزگان','بوشهر','سیستان و بلوچستان','خوزستان','مازندران','گیلان','گلستان']);
  need('air','air',3,['تهران','اصفهان','فارس','خوزستان','همدان','آذربایجان شرقی','خراسان رضوی','کرمانشاه','بوشهر','هرمزگان']);
}
function spawnStart(ir){
  ensureBases(ir);
  const home = ['تهران','خوزستان','کرمانشاه','آذربایجان غربی','خراسان رضوی','فارس','کردستان','ایلام','سیستان و بلوچستان','آذربایجان شرقی','اصفهان','هرمزگان'];
  for(let k=0;k<ir.div;k++) addUnit('div', S.me, IRIDX[home[k%home.length]]);
  const airb = []; S.R.forEach((x,i)=>{ if(x.c===S.me) x.mb.forEach(b=>{ if(b==='air') airb.push(i); }); });
  for(let k=0;k<ir.air;k++) addUnit('sq', S.me, airb[k%airb.length]);
  const navb = []; S.R.forEach((x,i)=>{ if(x.c===S.me) x.mb.forEach(b=>{ if(b==='nav') navb.push(i); }); });
  for(let k=0;k<ir.navy;k++) addUnit('nv', S.me, navb[k%navb.length]);
}
function addUnit(k, o, r, str){
  const u={id:S.uid++, k, o, r, str:str||100, org:100, path:[], pg:0, atk:-1, mis:null, home:r};
  S.U.push(u); return u;
}
E.addUnit = addUnit;

/* ───── شاخص‌ها و اثرها ───── */
function mod(key){ let v=0;
  for(const t in S.techs){ const T=TECH[t]; if(T&&T.m&&T.m[key]) v+=T.m[key]; }
  for(const s in S.cab){ const n=S.cab[s]; if(!n) continue; const tr=D.TRAITS[S.cabTr[n]]; if(tr&&tr.m[key]) v+=tr.m[key]; }
  for(const l in S.laws){ const o=D.LAWS[l]&&D.LAWS[l].o[S.laws[l]]; if(o&&o[key]) v+=o[key]; }
  if(S.xm) for(const k in S.xm){ const o=S.xm[k]; if(o&&o[key]) v+=o[key]; }
  return v; }
E.mod = mod;
const TECH = {}; D.TECH.forEach(t=>TECH[t.id]=t); E.TECH=TECH;
E.mslRange = ()=> S.techs.m10?2000 : S.techs.m6?1300 : (S.msl>0?300:0);
E.econSlots = i=>{ const p=S.R[i].pop; for(const [lim,n] of D.ECON_SLOTS) if(p<lim) return n; return 6; };
E.isOil = i=>S.R[i].oil>0 || (S.R[i].o!==S.me && false);

/* ساختمان آسیب‌دیده به نسبت آسیبش کار می‌کند: وزن = ۱ − آسیب٪ */
function BW(x,k,mil){ const a=mil?x.mb:x.eb, d=mil?x.mbd:x.ebd; let s=0; for(let j=0;j<a.length;j++) if(a[j]===k) s+=1-((d&&d[j])||0)/100; return s; }
E.BW=BW;
function upkeep(){ let u=0, nd=0; S.U.forEach(x=>{ if(x.o===S.me){ u+=D.U[x.k].up; if(x.k==='div') nd++; } });
  if(nd>200) u+=D.U.div.up*(nd-200)*((nd-200)/200); // ارتش بسیار بزرگ: هزینهٔ فرماندهی و لجستیک تصاعدی
  S.R.forEach(x=>{ if(x.o===S.me){ x.eb.forEach(b=>u+=D.B[b].up); x.mb.forEach(b=>u+=D.B[b].up); } }); return u; }

// درآمد و هزینهٔ روزانه
E.recalc = function(){
  const ER=D.ERAS[S.era], ec=ER.eco;
  const yr=E.gyear();
  let px = E.oilPx? E.oilPx(yr) : (D.OIL[yr] || (S.oilPxBase = S.oilPxBase || 70));
  px *= S.oilPxMul;
  // سهم کنترل استان‌های نفتی و آسیب
  let oilW=0, oilC=0, refs=0;
  S.R.forEach((x,i)=>{ if(x.o===S.me && x.oil){ oilW+=x.oil; oilC += x.c===S.me? x.oil*(1-x.dmg*0.5) : x.oil*0.4; } // استان اشغال‌شده: بیشتر میدان‌ها پشت خط جبهه می‌مانند
    if(x.c===S.me) refs+=BW(x,'ref'); });
  const ctrlF = oilW? oilC/oilW : 1;
  const sancF = Math.min(1,(E.jdate()[0]<1390?[1,0.9,0.8,0.7]:[1,0.8,0.55,0.45])[S.sanc]+(S.sanc?mod('sancRelief'):0)); // پیش از ۱۳۹۰ تحریم‌ها فروش نفت را کمتر می‌بستند
  const block = blockadeLevel();
  const exp = ec.oilCap*S.oilPerm*(1+mod('oilCap')+(S.oilExp||0))*sancF*ctrlF*(1-block)*(1-S.oilShock)*(S.hzFull&&E.hormuzClosed&&E.hormuzClosed()?0.55:1);
  const oilInc = exp*px*ec.oilGov*(1+mod('oil')+refs*0.06);
  // مالیات
  let taxBase=0, taxAll=0;
  S.R.forEach((x,i)=>{ if(x.o!==S.me && x.c!==S.me) return;
    const g = x.pop*(0.6+x.dev*0.12)*(1+x.inf*0.05)*(1-x.un/200)*(1-x.dmg*0.4);
    const civ = BW(x,'civ');
    const own = x.o===S.me && x.c===S.me ? 1 : x.c===S.me ? 0.3 : 0;
    taxAll += g*own; x._g = g; x._civ=civ; });
  const irPop = S.R.reduce((a,x)=>a+(x.o===S.me?x.pop:0),0);
  const civN = S.R.reduce((a,x)=>a+(x.c===S.me?BW(x,'civ')*(1-x.fdi*0.3/Math.max(1,x.eb.filter(b=>b==='civ').length)):0),0);
  const civ0 = S.civ0 || (S.civ0 = civN||1);
  const tax = ec.tax*1000/365 * (taxAll/(S.taxAll0||(S.taxAll0=taxAll||1))) * (1+0.32*Math.max(-0.9,(civN-civ0))/(Math.abs(civN-civ0)+40)) * (1+mod('tax'));
  // تجارت
  let trade=0; for(const t in S.C){ const c=S.C[t]; if(c.trade) trade += Math.min(12, c.gdp*0.00035); }
  trade *= [1,0.8,0.6,0.5][S.sanc];
  const inc = oilInc + tax + trade;
  const spend = S.baseSpend*(1+mod('spend')) + upkeep() + S.weary*0.0;
  S.stat = {oilInc, tax, trade, inc, spend, up:upkeep(), base:S.baseSpend*(1+mod('spend')), net:inc-spend, exp, px, ctrlF, block, irPop};
  // تولید
  let milf=0, uni=0; S.R.forEach(x=>{ if(x.c===S.me){ milf+=BW(x,'milf'); uni+=BW(x,'uni'); } });
  S.stat.eqd = (4 + milf*7)*(1+mod('eqp'));
  S.stat.rpd = (0.25 + uni*0.09)*(1+mod('research'));
  S.stat.ppd = (0.55 + S.sup*0.025)*(1+mod('pp'));
  S.stat.mpm = irPop*0.22*D.LAWS.consc.o[S.laws.consc].mp*(0.6+S.sup/45);
  let mb=0; S.R.forEach(x=>{ if(x.c===S.me) mb+=BW(x,'msl',1); });
  S.stat.mslm = (S.techs.m6? mb*4*(1+mod('msl2')) : 0);
  S.stat.mslc = S.stat.mslm*D.U.msl.cost*12/365; S.stat.spend += S.stat.mslc; S.stat.net -= S.stat.mslc; // هزینهٔ تولید موشک روزانه در بودجه دیده می‌شود
  // رضایت ملی
  let sp=0, ss=0; S.R.forEach(x=>{ if(x.o===S.me){ sp+=x.pop; ss+=x.pop*x.sat; } });
  S.stat.sat = sp? ss/sp : 0;
  S.stat.supM = irPop*S.sup/100;
};
E.blockade=()=>S?blockadeLevel():0;
function blockadeLevel(){ let b=0;
  for(const t in S.C){ const c=S.C[t]; if(c.st==='war' && c.navy>0){ b += c.navy*0.04; } }
  let esc=0; S.U.forEach(u=>{ if(u.o===S.me && u.k==='nv' && u.mis && u.mis.t==='escort') esc+=u.str/100*(1+mod('naval')); });
  b += (S.usBlock||0); b *= 1-Math.min(0.6,mod('antiBlock'));
  return clamp(b - esc*0.06, 0, 0.85); }

/* ───── رضایت و ناآرامی ───── */
function localSat(i){ const x=S.R[i];
  let v = (x.dev-3)*2.5 + x.eb.filter(b=>b==='civ').length*1.5 + x.inf*0.8 - x.eth*3 - x.dmg*15;
  if(x.c!==S.me) v -= 25; return v; }
function initSat(){ let sp=0, sv=0; S.R.forEach((x,i)=>{ if(x.o===S.me){ sp+=x.pop; sv+=x.pop*localSat(i); } });
  S.satBase = S.eraSatBase - (sp? sv/sp : 0);
  S.R.forEach((x,i)=>{ if(x.o===S.me){ x.sat = clamp(S.satBase+localSat(i),3,97); x.un = clamp(30-x.sat*0.4+x.eth*8,0,60); }
    else { const c=S.C[x.c]; x.sat = clamp((c?c.stab:55)+((i*13)%21)-10,5,95); x.un = clamp(50-x.sat*0.6,0,60); } });
}
function natSat(){
  return S.satBase + mod('sat') - (S.mod0?S.mod0.sat:0) + S.satAdj - Math.min(18,Math.max(0,S.infl-S.eraInfl)*25) - S.weary*0.8 - (S.cash<0?5:0) - S.sanc*1.5 + D.ERAS[S.era].eco.sanc*1.5;
}
E.natSat = natSat;
function satTick(){ // هفتگی
  const ns = natSat();
  S.R.forEach((x,i)=>{
    if(x.o===S.me || x.c===S.me){
      const tgt = clamp(ns + localSat(i) - x.un*0.15, 2, 98);
      x.sat += (tgt-x.sat)*0.12;
    } else { const c=S.C[x.c]; const tgt = clamp((c?c.stab:55)+((i*13)%21)-10 - (x.c!==x.o?30:0) - x.dmg*20, 3, 97); x.sat += (tgt-x.sat)*0.1; }
  });
  S.satAdj = clamp(S.satAdj*0.985, -30, 30);
}
function unrestTick(){ // روزانه
  const sec = 1+mod('unrest');
  S.R.forEach((x,i)=>{ if(x.c!==S.me && x.o!==S.me) return;
    let tgt = clamp((50-x.sat)*1.8 + x.eth*8*(1-mod('counter')), 0, 100);
    if(x.c===S.me && x.o!==S.me) tgt = Math.max(tgt, 55); // مناطق اشغالی
    const divs = S.U.filter(u=>u.o===S.me&&u.k==='div'&&u.r===i).length;
    const secF = x.mb.filter(b=>b==='bar').length*0.02 + divs*0.04 + x.gar*0.06;
    let d = (tgt-x.un)*(tgt>x.un?0.012*sec:0.012) - secF;
    x.un = clamp(x.un + d, 0, 100);
    if(x.gar>0) x.gar=Math.max(0,x.gar-0.02);
    if(x.un>=75 && !x._warn && x.c===S.me){ x._warn=1; log('ناآرامی در '+REG[i].n+' به مرز شورش رسیده؛ یگان ویژه یا لشکر بفرست','pol',i); E.onAlert&&E.onAlert('هشدار شورش', 'ناآرامی '+REG[i].n+' بسیار بالاست.'); }
    if(x.un<60) x._warn=0;
    if(x.un>=92 && x.sat<28 && x.c===S.me && !x._rebT){ rebellion(i); }
    if(x._rebT) x._rebT--;
  });
}
function rebellion(i){
  const x=S.R[i]; x._rebT=200;
  const tag = 'REB';
  x.c = tag; S.C.REB.st='war'; S.C.REB.war=1; evacuate(i);
  const n = 1+Math.round(x.pop/2);
  for(let k=0;k<n;k++){ const u=addUnit('div', tag, i, 70); u.org=80; }
  log('شورش مسلحانه در '+REG[i].n+'؛ کنترل استان از دست رفت. لشکر بفرست.', 'mil', i);
  E.onAlert && E.onAlert('شورش در '+REG[i].n, 'نیروهای شورشی کنترل استان را گرفتند.');
}
E.rebellion = rebellion;
function evacuate(i){ // یگان‌های ایران از استانی که از دست رفت به نزدیک‌ترین استان خودی عقب می‌کشند
  const nb=REG[i].nb.filter(j=>S.R[j].c===S.me); if(!nb.length) return;
  S.U.forEach(u=>{ if(u.o===S.me && u.r===i){ u.r=nb[0]; u.path=[]; u.atk=-1; u.org=Math.min(u.org,40); } }); }

/* ───── ساخت‌وساز ───── */
E.canBuild = function(i,k){
  const x=S.R[i], B=D.B[k]; if(!x||x.c!==S.me||x.o!==S.me) return 'فقط در استان‌های خودت';
  if(B.tech && !S.techs[B.tech]) return 'نیاز به پژوهش «'+TECH[B.tech].n+'»';
  if(B.coast && !REG[i].coast) return 'فقط استان ساحلی';
  if(B.oil && !x.oil) return 'فقط استان نفت‌خیز';
  const used = (B.k==='mil'?x.mb:x.eb).length + x.q.filter(q=>D.B[q.k]&&D.B[q.k].k===B.k).length;
  const cap = B.k==='mil'? (E.milSlots?E.milSlots(i):D.MIL_SLOTS) : E.econSlots(i);
  if(used>=cap) return 'جایگاه خالی نیست ('+E.fa(cap)+' از '+E.fa(cap)+')';
  { const e=E.need(B.cost); if(e) return e; }
  return null; };
E.need = c=> S.cash>=c? null : 'خزانه کم است: '+E.money(c)+' لازم است و '+(S.cash>0?E.money(S.cash)+' داری':'خزانه خالی است');
E.build = function(i,k){ const err=E.canBuild(i,k); if(err) return err;
  const B=D.B[k]; S.cash -= B.cost; const tt=Math.round(B.t/(1+mod('build'))); S.R[i].q.push({k, t:tt, t0:tt}); return null; };
E.infraCost = i=>D.INFRA.cost*(1+S.R[i].inf*0.6)*(1-mod('infra'));
E.buildInfra = function(i){ const x=S.R[i]; if(x.c!==S.me) return 'فقط در استان‌های خودت';
  if(x.inf + x.q.filter(q=>q.k==='inf').length >= D.INFRA.max) return 'راه این استان در بالاترین سطح است';
  const c=E.infraCost(i); { const e=E.need(c); if(e) return e; } S.cash-=c; const tt=Math.round(D.INFRA.t/(1+mod('build'))); x.q.push({k:'inf', t:tt, t0:tt}); return null; };
E.demolish = function(i,k){ const x=S.R[i]; const arr=D.B[k].k==='mil'?x.mb:x.eb; const j=arr.indexOf(k); if(j<0) return;
  if(k==='air'){ const cap=(arr.filter(b=>b==='air').length-1)*3; const sqs=S.U.filter(u=>u.o===S.me&&u.k==='sq'&&u.home===i); if(sqs.length>cap) return 'اول اسکادران‌ها را جابه‌جا کن'; }
  if(k==='nav'){ const cap=(arr.filter(b=>b==='nav').length-1)*2; const nvs=S.U.filter(u=>u.o===S.me&&u.k==='nv'&&u.home===i); if(nvs.length>cap) return 'اول ناوگروه‌ها را جابه‌جا کن'; }
  arr.splice(j,1); const dd=D.B[k].k==='mil'?x.mbd:x.ebd; if(dd) dd.splice(j,1); return null; };
function buildTick(){
  S.R.forEach((x,i)=>{ if(!x.q.length) return; const q=x.q[0];
    if(x.c!==S.me){ return; }
    q.t--; if(q.t<=0){ x.q.shift();
      if(q.k==='inf'){ x.inf=Math.min(5,x.inf+1); log('راه '+REG[i].n+' به سطح '+E.fa(x.inf)+' رسید','eco',i); }
      else { (D.B[q.k].k==='mil'?x.mb:x.eb).push(q.k); (D.B[q.k].k==='mil'?(x.mbd=x.mbd||[]):(x.ebd=x.ebd||[])).length=(D.B[q.k].k==='mil'?x.mb:x.eb).length-1; (D.B[q.k].k==='mil'?x.mbd:x.ebd).push(0); if(q.fdi) x.fdi++; log(D.B[q.k].n+' در '+REG[i].n+' ساخته شد','eco',i); }
    } });
}

/* ───── آموزش یگان ───── */
E.capOf = function(k){ // ظرفیت پایگاه‌ها
  if(k==='sq'){ let n=0; S.R.forEach(x=>{ if(x.c===S.me) n+=x.mb.filter(b=>b==='air').length*3; }); return n; }
  if(k==='nv'){ let n=0; S.R.forEach(x=>{ if(x.c===S.me) n+=x.mb.filter(b=>b==='nav').length*2; }); return n; }
  return 999; };
E.countU = k=>S.U.filter(u=>u.o===S.me&&u.k===k).length + S.train.filter(t=>t.k===k).length;
E.canTrain = function(k, i){
  const U=D.U[k]; const x=S.R[i];
  if(!x || x.c!==S.me) return 'استان در کنترل تو نیست';
  if(!x.mb.includes(U.need)) return 'این استان '+D.B[U.need].n+' ندارد';
  const busy = S.train.filter(t=>t.r===i && t.k===k).length;
  const fac = x.mb.filter(b=>b===U.need).length;
  if(busy>=fac) return 'همهٔ '+D.B[U.need].n+'‌های این استان مشغول‌اند';
  if(k!=='div' && E.countU(k) >= E.capOf(k)) return 'ظرفیت پایگاه‌ها پر است';
  if(S.mp < U.mp) return 'نیروی انسانی کافی نیست';
  if(S.eq < U.eq) return 'جنگ‌افزار کافی نیست';
  { const e=E.need(U.cost); if(e) return e; }
  return null; };
E.trainU = function(k,i){ const err=E.canTrain(k,i); if(err) return err; const U=D.U[k];
  S.cash-=U.cost; S.mp-=U.mp; S.eq-=U.eq; S.train.push({k, r:i, t:Math.round(U.t/(1+mod('build')*0.5+mod('trainSp')))}); return null; };
function trainTick(){ for(let j=S.train.length-1;j>=0;j--){ const t=S.train[j]; if(S.R[t.r].c!==S.me){ continue; } t.t--; if(t.t<=0){ S.train.splice(j,1); const u=addUnit(t.k, S.me, t.r); u.org=70; if(t.tpl) u.tpl=t.tpl; log((t.tpl&&D.TPL?D.TPL[t.tpl].n:D.U[t.k].n)+' تازه در '+REG[t.r].n+' آماده شد','mil',t.r); } } }

/* ───── دیپلماسی ───── */
E.status = function(tag){ if(tag===S.me) return 'me'; const c=S.C[tag]; if(!c) return 'neutral';
  if(c.st==='war') return 'war'; if(c.st==='ally') return 'ally'; if(c.st==='aligned') return 'aligned';
  if(c.rel<=-50) return 'hostile'; return 'neutral'; };
E.passable = function(tag){ const s=E.status(tag); return s==='me'||s==='ally'||s==='aligned'; };
E.enemy = function(tag){ return tag!==S.me && S.C[tag] && S.C[tag].st==='war'; };
const WEST=['USA','GBR','FRA','DEU','ITA','CAN','AUS','NLD','ESP','JPN','KOR','POL','BEL','SWE','NOR','DNK'];
const EAST=['SUN','RUS','CHN','PRK','CUB','BLR','VNM'];
function relAdd(tag, v){ const c=S.C[tag]; if(!c||tag==='ISIS'||tag==='REB') return; c.rel=clamp(c.rel+v,-100,100); }
E.relAdd = relAdd;
function relSpec(spec){ for(const k in spec){ const v=spec[k];
  if(k==='west') WEST.forEach(t=>relAdd(t,v)); else if(k==='east') EAST.forEach(t=>relAdd(t,v));
  else if(k==='all') for(const t in S.C) relAdd(t,v); else relAdd(k,v); } }
E.neighbors = function(tag){ const s=new Set(); S.R.forEach((x,i)=>{ if(x.c===tag||x.o===tag) REG[i].nb.forEach(j=>{ const y=S.R[j]; if(y.c!==tag) s.add(y.c); }); }); s.delete(tag); return [...s]; };
E.blocsOf = tag=>{ const out=[]; for(const b in D.BLOCS){ const L=D.BLOCS[b][S.era]; if(L&&L.includes(tag)) out.push(b); } return out; };
E.allies = tag=>{ const s=new Set(); E.blocsOf(tag).forEach(b=>D.BLOCS[b][S.era].forEach(t=>{ if(t!==tag&&S.C[t]) s.add(t); })); return [...s]; };

E.diplo = function(tag, act){
  const c=S.C[tag]; if(!c) return 'کشور نامعتبر';
  const need=(pp)=>{ if(S.pp<pp) return 'قدرت سیاسی کافی نیست ('+E.fa(pp)+')'; S.pp-=pp; return null; };
  let e;
  switch(act){
   case 'improve': if(c.st==='war') return 'در جنگ ممکن نیست'; if(c.imp>0) return 'در حال بهبود است';
     if((e=need(25))) return e; c.imp=180; log('بهبود روابط با '+E.name(tag)+' آغاز شد (۶ ماه)','int'); return null;
   case 'trade': if(c.st==='war') return 'در جنگ ممکن نیست'; if(c.trade) return 'قرارداد هست';
     if(c.rel<10) return 'رابطه باید دست‌کم ‎+۱۰ باشد'; if(S.sanc>=2 && c.bloc==='W') return 'تحریم‌ها اجازه نمی‌دهد';
     if(Object.values(S.C).filter(z=>z.trade).length>=6+(S.techs.e6?2:0)) return 'حداکثر ۶ قرارداد تجاری';
     if((e=need(30))) return e; c.trade=1; log('قرارداد تجاری با '+E.name(tag),'int'); return null;
   case 'ally': if(c.st==='war') return 'در جنگ ممکن نیست'; if(c.st==='ally') return 'متحد است';
     if(c.rel<60) return 'رابطه باید دست‌کم ‎+۶۰ باشد'; if(E.blocsOf(tag).includes('ناتو')&&S.era!=='e57') return 'عضو ناتو با تو پیمان نمی‌بندد';
     if((e=need(60))) return e; c.st='ally'; c.allyAt=S.day; log('پیمان اتحاد با '+E.name(tag)+' بسته شد','int'); return null;
   case 'unally': if(c.st!=='ally') return 'متحد نیست'; c.st= c.inf>=60?'aligned':'neutral'; relAdd(tag,-20); log('پیمان با '+E.name(tag)+' لغو شد','int'); return null;
   case 'influence': if(c.st==='war') return 'در جنگ ممکن نیست'; if((c.infT||0)>S.day) return 'نفوذ تازه در '+E.name(tag)+' '+E.fa(c.infT-S.day)+' روز دیگر ممکن است'; { const q=E.need(E.infCost()); if(q) return q; }
     if((e=need(15))) return e; S.cash-=E.infCost(); c.infT=S.day+30; const g=8*25/(c.pow+15)*(1+mod('inflc'));
     c.inf=clamp(c.inf+g,0,100); relAdd(tag,2);
     if(c.inf>=60 && c.st==='neutral'){ c.st='aligned'; log('دولت '+E.name(tag)+' با ایران همسو شد','int'); E.onAlert&&E.onAlert('دولت همسو', 'دولت '+E.name(tag)+' اکنون با ایران همسو است.'); }
     return null;
   case 'war': if(c.st==='war') return 'در جنگ هستی'; if(c.st==='ally') return 'اول پیمان را لغو کن';
     { if(E.cbNeed){ const r=E.cbNeed(tag); if(r) return r; }
       const cb = c.rel<=-30 || occupiesMine(tag) || (E.hasCB&&E.hasCB(tag)); if((e=need(cb?40:90))) return e;
       if(!cb){ S.satAdj-=8; relSpec({all:-10}); }
       declareWar(S.me, tag, cb); return null; }
   case 'peace': return E.peace(tag,'white');
  }
};
E.infCost = ()=>Math.max(60, S.stat.inc*0.8);
function occupiesMine(tag){ return S.R.some(x=>x.o===S.me&&x.c===tag); }
E.warScore = function(tag){ // مثبت به نفع ایران
  let s=0; S.R.forEach(x=>{ if(x.o===tag && x.c===S.me) s+=1+x.pop*0.3; if(x.o===S.me && x.c===tag) s-=1+x.pop*0.3; });
  const c=S.C[tag]; s += (c.pow0-c.pow)*0.1; return s; };
E.peace = function(tag, kind){
  const c=S.C[tag]; if(!c||c.st!=='war') return 'در جنگ نیستی';
  const sc=E.warScore(tag), days=S.day-c.warStart;
  const occ = S.R.filter(x=>x.o===tag).length, occBy = S.R.filter(x=>x.o===tag&&x.c===S.me).length;
  if(tag==='REB'||tag==='ISIS') return 'با این گروه صلح ممکن نیست؛ باید شکستش دهی';
  if(kind==='white'){ if(!(sc>-3 && days>45) && !(c.weary>40)) return E.name(tag)+' صلح سفید را نمی‌پذیرد (امتیاز جنگ '+E.fa(sc,1)+')'; }
  if(kind==='annex'){ if(occBy===0) return 'منطقه‌ای را اشغال نکرده‌ای'; if(sc<3+occBy*0.5 && !(c.weary>=60 && sc>0)) return 'امتیاز جنگ کافی نیست ('+E.fa(sc,1)+')'; }
  if(kind==='puppet'){ if(occBy<occ*0.55) return 'باید دست‌کم ‎۵۵٪ خاکش را گرفته باشی'; }
  endWar(tag, kind); return null; };
function endWar(tag, kind, quiet){
  const c=S.C[tag]; c.st='neutral'; c.war=0; c.airWar=0; c.noLand=0;
  S.R.forEach((x,i)=>{
    if(x.o===tag && x.c===S.me){ if(kind==='annex'){ x.o=S.me; x.sat=25; x.un=55; } else x.c=tag; }
    if(x.o===S.me && x.c===tag){ x.c=S.me; }
    if(x.o===tag && x.c!==tag && x.c!==S.me && kind!=='annex'){ /* اشغال‌های دیگر می‌ماند */ }
  });
  S.U = S.U.filter(u=>u.o!==tag);
  S.U.forEach(u=>{ if(u.o===S.me && !E.passable(S.R[u.r].c)){ u.r=nearestOwn(u.r); u.path=[]; u.atk=-1; } });
  if(kind==='puppet'){ c.st='aligned'; c.inf=85; c.rel=Math.max(c.rel,30); }
  c.rel = Math.max(c.rel,-40);
  log('صلح با '+E.name(tag)+(kind==='annex'?'؛ مناطق اشغالی به ایران پیوست':kind==='puppet'?'؛ دولت همسو روی کار آمد':''),'int');
  if(!quiet) E.onAlert&&E.onAlert('صلح', 'جنگ با '+E.name(tag)+' پایان یافت.');
}
E.endWar = endWar;
function nearestOwn(i){ let best=-1,bd=1e9; S.R.forEach((x,j)=>{ if(x.c===S.me){ const d=E.dist(i,j); if(d<bd){bd=d;best=j;} } }); return best; }
function declareWar(a, b, cb){
  // a همیشه ایران یا دشمن علیه ایران
  const tag = a===S.me? b : a;
  const c=S.C[tag]; if(c.st==='war') return;
  if(c.st==='ally'||c.st==='aligned'){ c.inf=0; }
  c.st='war'; c.war=1; c.warStart=S.day; c.weary=0; c.rel=Math.min(c.rel,-60);
  deployAI(tag);
  log((a===S.me?'ایران به '+E.name(b)+' اعلان جنگ داد':E.name(a)+' به ایران حمله کرد'),'mil');
  E.onAlert&&E.onAlert('جنگ', a===S.me? 'جنگ با '+E.name(b)+' آغاز شد.' : E.name(a)+' به ایران اعلان جنگ کرد.');
  if(a===S.me){ // هم‌پیمانان دفاعی
    const near=t=>S.R.some((x,i)=>x.c===t && REG[i].nb.some(j=>{ const c=S.R[j].c; return c===S.me||c===tag; })); // فقط همسایه‌ها یا قدرت‌های بزرگ به یاری متحد می‌آیند
    E.allies(tag).forEach(t=>{ const z=S.C[t]; if(z && z.st!=='war' && z.st!=='ally' && z.rel<25 && z.pow>=8 && (near(t)||z.pow>=60)){ z.st='war'; z.war=1; z.warStart=S.day; z.weary=0; z.rel=Math.min(z.rel,-60); deployAI(t); log(E.name(t)+' به پشتیبانی '+E.name(tag)+' وارد جنگ شد','mil'); } });
  } else {
    S.supAdj += 3; // بسیج ملی در جنگ دفاعی
    for(const t in S.C){ const z=S.C[t]; if(z.st==='ally' && z.pow>=5 && z.rel>=55){ startAIWar(t, tag, 9999); log(E.name(t)+' به یاری ایران آمد','int'); } }
  }
}
E.declareWar = declareWar;
// گسترش لشکرهای دشمن در مرز
function deployAI(tag){
  const c=S.C[tag]; const n = clamp(Math.round(c.pow/3.2),1,28);
  const front=[]; S.R.forEach((x,i)=>{ if(x.c===tag && REG[i].nb.some(j=>{ const y=S.R[j].c; return y===S.me || E.status(y)==='ally'; })) front.push(i); });
  const own=[]; S.R.forEach((x,i)=>{ if(x.c===tag) own.push(i); });
  const spots = front.length? front : own;
  if(!spots.length) return;
  const have = S.U.filter(u=>u.o===tag && u.k==='div').length;
  for(let k=have;k<n;k++){ const u=addUnit('div', tag, spots[k%spots.length], 100); u.q = 0.7+c.pow/250; }
  c.army = n;
}
function computeCountryArmies(){ for(const t in S.C){ S.C[t].army = clamp(Math.round(S.C[t].pow/3.2),1,28); } }
E.startAIWar = startAIWar;
function startAIWar(a,b,days,keep){ if(a===b||!S.C[a]||!S.C[b]) return; if(S.aiw.some(w=>(w.a===a&&w.b===b)||(w.a===b&&w.b===a))) return;
  S.aiw.push({a,b,end:S.day+days,keep:!!keep, t:0}); }
function aiWarTick(){ // هفتگی
  for(let k=S.aiw.length-1;k>=0;k--){ const w=S.aiw[k]; const A=S.C[w.a], B=S.C[w.b];
    if(!A||!B){ S.aiw.splice(k,1); continue; }
    if(S.day>=w.end){ // پایان
      if(!w.keep) S.R.forEach(x=>{ if((x.o===w.a&&x.c===w.b)||(x.o===w.b&&x.c===w.a)) x.c=x.o; });
      S.aiw.splice(k,1); log('جنگ '+E.name(w.a)+' و '+E.name(w.b)+' پایان یافت','int'); continue; }
    const pa=A.pow*(0.7+rnd()*0.6), pb=B.pow*(0.7+rnd()*0.6);
    const [win,lose] = pa>pb? [w.a,w.b]:[w.b,w.a];
    if(rnd()<0.35){ // تصرف یک منطقهٔ مرزی
      const cands=[]; S.R.forEach((x,i)=>{ if(x.c===lose && x.o!==S.me && REG[i].nb.some(j=>S.R[j].c===win)) cands.push(i); });
      if(!cands.length && lose!==S.me){ S.R.forEach((x,i)=>{ if(x.c===lose && x.o===lose && rnd()<0.02) cands.push(i); }); }
      if(cands.length){ const i=cands[Math.floor(rnd()*cands.length)]; S.R[i].c=win; S.R[i].dmg=Math.min(1,S.R[i].dmg+0.2); }
    }
    S.C[lose].pow = Math.max(1, S.C[lose].pow-0.3);
  }
}

/* ───── حرکت و نبرد ───── */
E.roadF=()=>1; // نسبت طول راه واقعی به خط راست؛ لایهٔ نقشه (war.js) آن را از خود راه‌ها می‌خواند
function legDays(u, a, b){
  const d = E.dist(a,b)*E.roadF(a,b);
  const infA = S.R[a].c===S.me? S.R[a].inf : 2, infB = S.R[b].c===S.me? S.R[b].inf : 2;
  const sp = 38*(0.55+0.12*(infA+infB)/2)*(1+mod('speed')*(u.o===S.me?1:0))*(E.tm?E.tm(u,'s'):1);
  return Math.max(1, d/sp);
}
E.legDays = legDays;
// مسیر کوتاه (دایکسترا) برای یک لشکر؛ مناطق دشمن فقط وقتی مجازند که در جنگ باشیم
E.findPath = function(u, dst){
  const me=u.o; const ok = i=>{ const c=S.R[i].c; if(me===S.me) return E.passable(c) || E.enemy(c); return c===me || c===S.me || (S.C[c]&&S.C[c].st==='ally'&&me!=='REB'&&me!=='ISIS') || (me==='REB'||me==='ISIS'); };
  if(!ok(dst)) return null;
  if(me===S.me && REG[u.r].nb.includes(dst)) return [dst]; // همسایه: یک‌راست از راه میان دو استان
  const home=me===S.me && REG[u.r].o0==='IRN' && REG[dst].o0==='IRN';
  const cost=(i,j)=> me!==S.me? E.dist(i,j) : legDays(u,i,j)*(home && REG[j].o0!=='IRN'?1.8:1); // سریع‌ترین راه، نه کوتاه‌ترین خط؛ میان دو استان ایران از خاک خودمان
  const dist=new Float64Array(NR).fill(1e18), prev=new Int32Array(NR).fill(-1), done=new Uint8Array(NR);
  dist[u.r]=0; const open=[u.r];
  while(open.length){ let bi=0; for(let k=1;k<open.length;k++) if(dist[open[k]]<dist[open[bi]]) bi=k;
    const i=open.splice(bi,1)[0]; if(done[i]) continue; done[i]=1; if(i===dst) break;
    const hostileHere = me===S.me && E.enemy(S.R[i].c) && i!==u.r;
    if(hostileHere) continue; // از منطقهٔ دشمن نمی‌توان رد شد؛ باید اول گرفته شود
    for(const j of REG[i].nb){ if(done[j]||!ok(j)) continue; const nd=dist[i]+cost(i,j)*(E.enemy(S.R[j].c)?3:1);
      if(nd<dist[j]){ dist[j]=nd; prev[j]=i; open.push(j); } } }
  if(prev[dst]<0 && dst!==u.r) return amphib(u,dst);
  const p=[]; let k=dst; while(k!==u.r && k>=0){ p.unshift(k); k=prev[k]; } return p; };
function amphib(u,dst){ // حملهٔ آبی-خاکی از استان ساحلی با پایگاه دریایی
  if(u.o!==S.me || !REG[u.r].coast || !REG[dst].coast) return null;
  const nav = S.R[u.r].mb.includes('nav') || S.U.some(n=>n.o===S.me&&n.k==='nv'&&n.r===u.r);
  const fleet = D.SEA && S.U.some(n=>n.o===S.me&&n.k==='nv'&&n.sz!=null&&!(n.sp&&n.sp.length)&&((D.SEA.port[dst]||[]).includes(n.sz)));
  if(!nav || (E.dist(u.r,dst)>700 && !fleet)) return null; // با ناوگروه در دریای کنار ساحل مقصد، نیرو تا هر جا منتقل می‌شود
  if(!E.enemy(S.R[dst].c) && !E.passable(S.R[dst].c)) return null;
  return [dst]; }
E.order = function(u, dst){ if(u.k!=='div') return 'فقط لشکر زمینی حرکت می‌کند';
  if(dst===u.r){ u.path=[]; u.atk=-1; u.pg=0; return null; }
  const p = E.findPath(u,dst); if(!p||!p.length) return 'راهی به این منطقه نیست؛ فقط از خاک خودت، متحدان و دولت‌های همسو یا منطقهٔ دشمنِ در جنگ. برای حمله از دریا، لشکر را در استان ساحلیِ دارای پایگاه دریایی بگذار و ناوگروه را به دریای کنار ساحل مقصد ببر.';
  u.path=p; u.pg=0; u.atk=-1; u.leg=legDays(u,u.r,p[0]); u.amph = !REG[u.r].nb.includes(p[0]); return null; };
function moveTick(){
  S.U.forEach(u=>{ if(u.k!=='div' || !u.path.length || u.atk>=0) return;
    const nx=u.path[0]; const c=S.R[nx].c;
    if(u.o===S.me ? E.enemy(c) : (c!==u.o && (c===S.me || (S.C[c]&&S.C[c].st==='ally') || u.o==='REB'||u.o==='ISIS'))){ u.atk=nx; return; }
    if(u.o===S.me && !E.passable(c)){ u.path=[]; return; }
    u.pg += 1/Math.max(1,u.leg);
    if(u.pg>=1){ u.r=nx; u.path.shift(); u.pg=0; if(u.path.length) u.leg=legDays(u,u.r,u.path[0]); }
  });
}
function airMod(i, side){ // برتری هوایی روی منطقه i برای طرف side
  let mine=0, theirs=0;
  S.U.forEach(u=>{ if(u.k==='sq' && u.mis && (u.mis.r===i || REG[u.mis.r].nb.includes(i))) { if(u.o===S.me) mine+=u.str/100; } });
  const enemyTag = side===S.me ? S.R[i].c : side;
  const c = S.C[enemyTag]; if(c && c.st==='war') theirs = c.air*0.25;
  const tot=mine+theirs; if(tot<=0) return 1;
  const r = (side===S.me? mine:theirs)/tot; return 1+0.35*(r-0.5)*2; }
function garrison(i, tag){ const x=S.R[i];
  if(tag===S.me) return (x.o===S.me? 0.45+Math.min(1.3,x.pop*0.12) : 0.2) + x.gar*0.1 + x.fort*0.1 + x.mb.filter(b=>b==='bar').length*0.15;
  if(tag==='REB'||tag==='ISIS') return 0.15;
  return (x.o===tag? 0.5+Math.min(1.4,x.pop*0.1) : 0.15) + (S.C[tag]?S.C[tag].pow/100:0.2); }
E.garrison = garrison;
/* توان مهاجم و مدافع در یک نبرد؛ هم نبرد و هم خط تعادل جنگ از همین می‌خوانند */
function battlePow(i, live, side, defTag){ const x=S.R[i];
    const defs = S.U.filter(u=>u.k==='div' && u.r===i && u.o===defTag);
    const q0 = u=> (u.q||1)*(u.str/100)*(0.35+0.65*u.org/100);
    const q = u=> q0(u)*(E.tm?E.tm(u,'a'):1), qd = u=> q0(u)*(E.tm?E.tm(u,'d'):1);
    const atkMod = side===S.me? (1+mod('atk'))*(1+mod('morale')) : 1;
    const defMod = defTag===S.me? (1+mod('def'))*(1+mod('morale')) : 1;
    const A = live.reduce((a,u)=>a+q(u)*(u.amph?0.7:1)*(u._sur?1.6:1),0)*atkMod*airMod(i,side);
    const garr = garrison(i, defTag);
    const Dp = (defs.reduce((a,u)=>a+qd(u),0)+garr)*defMod*x.ter*(1+x.fort*0.12)*airMod(i,defTag);
    return [A,Dp,defs]; }
/* خط تعادل یک نبرد: ۱ یعنی مدافع زودتر می‌شکند، ‎−۱ یعنی مهاجم؛ صفر یعنی گره خورده */
E.batBal = function(i){ const x=S.R[i], at=S.U.filter(u=>u.k==='div'&&u.atk===i); if(!at.length) return null; const side=at[0].o, live=at.filter(u=>u.o===side), dt=x.c; if(dt===side) return null;
  const [A,Dp,defs]=battlePow(i,live,side,dt), k=7, dD=A*k, dA=Dp*k*0.85, nD=Math.max(1,defs.length); const g=Math.max(0,(x._gorg==null?100:x._gorg)-15)/Math.max(.01,dD/(defs.length+1)*1.3);
  const tD=Math.max(g,...defs.map(u=>Math.max(0,Math.min(u.org-12,(u.str-10)*2.4))/Math.max(.01,dD/nD*1.1))), tA=Math.max(0,...live.map(u=>Math.max(0,u.org-15)/Math.max(.01,dA/live.length)));
  return {side, def:dt, w:A+Dp, b:tA+tD>0?(tA-tD)/(tA+tD):0}; };
function battleTick(){
  const fronts = {};
  S.U.forEach(u=>{ if(u.k==='div' && u.atk>=0){ (fronts[u.atk]=fronts[u.atk]||[]).push(u); } });
  for(const key in fronts){ const i=+key; const atks=fronts[key]; const x=S.R[i]; const defTag=x.c;
    const side = atks[0].o;
    const live = atks.filter(u=>u.o===side && (side===S.me? E.enemy(defTag) : defTag!==side));
    if(!live.length){ atks.forEach(u=>u.atk=-1); continue; }
    const [A,Dp,defs]=battlePow(i,live,side,defTag);
    const k=7;
    const dmgD = A*k*(0.8+rnd()*0.4), dmgA = Dp*k*0.85*(0.8+rnd()*0.4);
    const nD = Math.max(1,defs.length), nA=live.length;
    defs.forEach(u=>{ u.str-=dmgD/nD*0.45; u.org-=dmgD/nD*1.1; });
    live.forEach(u=>{ u.str-=dmgA/nA*0.4; u.org-=dmgA/nA*1.0; });
    x._gorg = (x._gorg==null?100:x._gorg) - dmgD/(defs.length+1)*1.3;
    // تلفات نیروی انسانی ایران
    if(side===S.me) S.mp=Math.max(0,S.mp-dmgA*0.15); if(defTag===S.me) S.mp=Math.max(0,S.mp-dmgD*0.15);
    if(!x._bat || S.day%2===0) E.onFx&&E.onFx('battle',{to:i, from:live[0].r, side});
    x._bat = 3;
    const defBroken = defs.every(u=>u.org<12||u.str<10) && x._gorg<15;
    const atkBroken = live.every(u=>u.org<15);
    if(defBroken){
      E.onFx&&E.onFx('cap',{to:i, side});
      x.c = side; x._gorg=100; x.dmg=Math.min(1,x.dmg+0.15);
      defs.forEach(u=>{ const back = REG[i].nb.find(j=>S.R[j].c===defTag); if(back!=null && u.str>15){ u.r=back; u.str*=0.75; u.org=10; u.path=[]; u.atk=-1; } else u.str=0; });
      live.forEach(u=>{ u.r=i; u.atk=-1; if(u.path[0]===i) u.path.shift(); u.pg=0; if(u.path.length) u.leg=legDays(u,u.r,u.path[0]); u.amph=false; });
      if(side===S.me) log('نیروهای ایران '+REG[i].n+' را گرفتند','mil',i);
      else if(x.o===S.me) { log(E.name(side)+' '+REG[i].n+' را اشغال کرد','mil',i); S.satAdj-=1.5; }
      if(defTag!==S.me && S.C[defTag] && !S.R.some(z=>z.c===defTag)) countryFallen(defTag);
    } else if(atkBroken){ live.forEach(u=>{ u.atk=-1; u.path=[]; }); x._gorg=Math.min(100,x._gorg+20); }
  }
  // حذف یگان‌های نابود
  const before=S.U.length; S.U = S.U.filter(u=>u.str>3); if(S.U.length<before){ /* */ }
}
function countryFallen(tag){ const c=S.C[tag]; if(c.st==='war' && tag!=='REB' && tag!=='ISIS'){ log(E.name(tag)+' دیگر خاکی در دست ندارد','mil'); } if(tag==='REB'||tag==='ISIS'){ c.st= tag==='ISIS'?'war':'neutral'; } }
function recoverTick(){
  S.U.forEach(u=>{ if(u.k==='div'){ const inB = u.atk>=0 || S.R[u.r]._bat>0;
      const own = u.o===S.me ? E.passable(S.R[u.r].c) || S.R[u.r].c===S.me : S.R[u.r].c===u.o;
      const sup = own?1:0.6;
      if(!inB) u.org=Math.min(100,u.org+6*sup*(u.o===S.me?(1+mod('supply')+mod('recover')):1));
      if(u.o===S.me && u.str<100 && !inB && own){ const need=Math.min(3,100-u.str); const mpN=need*0.1, eqN=need*7;
        if(S.mp>=mpN && S.eq>=eqN){ S.mp-=mpN; S.eq-=eqN; u.str+=need; } }
      if(u.o!==S.me && u.str<100 && !inB) u.str=Math.min(100,u.str+0.8);
    } else { u.org=Math.min(100,u.org+4); if(u.o===S.me && u.str<100 && S.eq>=10 && u.sz==null){ S.eq-=10; u.str=Math.min(100,u.str+1.5);} }
  });
  S.R.forEach(x=>{ if(x._bat>0) x._bat--; if(x._gorg!=null && !x._bat) x._gorg=Math.min(100,x._gorg+5); if(x.dmg>0) x.dmg=Math.max(0,x.dmg-0.002); });
}
/* هوش دشمن */
function ownPath(tag, from, to){ // مسیر فقط از خاک تحت کنترل خود
  if(from===to) return [];
  const prev=new Int32Array(NR).fill(-1); prev[from]=from; const q=[from];
  while(q.length){ const i=q.shift(); for(const j of REG[i].nb){ if(prev[j]>=0||S.R[j].c!==tag) continue; prev[j]=i; if(j===to){ const p=[]; let k=to; while(k!==from){ p.unshift(k); k=prev[k]; } return p; } q.push(j); } }
  return null; }
E.defPow = j=>defPow(j);
function defPow(j){ const y=S.R[j]; const dv=S.U.filter(v=>v.k==='div'&&v.r===j&&v.o===y.c).reduce((a,v)=>a+(v.q||1)*v.str/100*(0.35+0.65*v.org/100),0);
  return (dv+garrison(j,y.c))*y.ter*(1+y.fort*0.12); }
function aiPlan(tag, c, mine){
  const isEnemyLand = j=>{ const y=S.R[j]; return y.c===S.me || (S.C[y.c]&&S.C[y.c].st==='ally'&&tag!=='ISIS'); };
  const fronts=[]; S.R.forEach((x,i)=>{ if(x.c!==tag) return; for(const j of REG[i].nb) if(isEnemyLand(j) && reach(tag,j)) fronts.push([i,j]); });
  if(!fronts.length) return;
  const sur = (c.surprise && S.day-c.warStart<c.surprise)? 1.6 : 1;
  // هدف‌ها: ارزش به دفاع
  if(!c.plan || S.day>=c.planT || !isEnemyLand(c.plan[1])){
    let best=null, bs=-1; fronts.forEach(([i,j])=>{ const y=S.R[j]; const v=(y.pop+0.5)*(y.oil?3:1)*(y.o===tag?3:1)/(defPow(j)+0.3)*(0.8+rnd()*0.4); if(v>bs){bs=v;best=[i,j];} });
    c.plan=best; c.planT=S.day+40; }
  if(!c.plan) return;
  const [src,tgt]=c.plan;
  let idle = mine.filter(u=>u.atk<0 && !u.path.length);
  // دفاع: اگر یگان‌های ایران کنار استانی جمع شده‌اند، نیروی کمکی بفرست
  const pw={}; S.U.forEach(u=>{ if(u.k==='div' && (u.o===S.me || (S.C[u.o]&&S.C[u.o].st==='ally'&&tag!=='ISIS'))) pw[u.r]=(pw[u.r]||0)+(u.q||1)*u.str/100*(0.35+0.65*u.org/100); });
  const threat=[]; S.R.forEach((x,i)=>{ if(x.c!==tag) return; let a=0; for(const j of REG[i].nb) a+=pw[j]||0; const d=defPow(i); if(a>d*0.9) threat.push([i,a-d]); });
  threat.sort((p,q)=>q[1]-p[1]);
  let spare=Math.floor(idle.length/2);
  for(const [i] of threat){ if(spare<=0) break; let best=null,bl=1e9; for(const u of idle){ if(u.r===i||u.org<40) continue; const p=ownPath(tag,u.r,i); if(p&&p.length&&p.length<bl){ bl=p.length; best=[u,p]; } }
    if(best && bl<=6){ const [u,p]=best; u.path=p; u.leg=legDays(u,u.r,p[0]); u.pg=0; idle=idle.filter(v=>v!==u); spare--; } }
  // حداقل یک لشکر در هر جبههٔ دیگر برای دفاع می‌ماند
  const keep=new Set(); fronts.forEach(([i])=>{ if(i!==src){ const h=idle.find(u=>u.r===i && !keep.has(u)); if(h) keep.add(h); } });
  idle.forEach(u=>{ if(keep.has(u)||u.org<50||u.r===src) return; const p=ownPath(tag,u.r,src); if(p&&p.length){ u.path=p; u.leg=legDays(u,u.r,p[0]); u.pg=0; } });
  const here = idle.filter(u=>u.r===src && u.org>=55);
  const A = here.reduce((a,v)=>a+(v.q||1)*v.str/100*(0.35+0.65*v.org/100),0)*sur;
  const staged = mine.filter(u=>u.path.length && u.path[u.path.length-1]===src).length;
  if(here.length && (A > defPow(tgt)*0.85 || (staged===0 && A>defPow(tgt)*0.6 && rnd()<0.3)))
    here.forEach(v=>{ v.path=[tgt]; v.leg=1; v.pg=0; v.atk=tgt; v.amph=false; });
  if(sur>1) here.forEach(v=>v._sur=1); else mine.forEach(v=>v._sur=0);
}
function reach(tag, j){ // خط تدارکات: دشمن بیش از ۶۵۰ کیلومتر از خاک خودش پیش نمی‌رود
  const k=tag+':'+j; S._reach=S._reach||{}; if(S._reach[k]!=null) return S._reach[k];
  let ok=false; for(let q=0;q<NR&&!ok;q++){ if(S.R[q].o===tag && E.dist(q,j)<650) ok=true; } S._reach[k]=ok; return ok; }
function aiTick(){
  const enemies = Object.keys(S.C).filter(t=>S.C[t].st==='war');
  enemies.forEach(tag=>{ const c=S.C[tag]; c.weary = (c.weary||0) + (E.warScore(tag)>0?0.15:0.03);
    const mine = S.U.filter(u=>u.o===tag && u.k==='div');
    // تقویت
    if(tag!=='REB' && tag!=='ISIS' && S.day%30===0 && mine.length<c.army && S.R.some(x=>x.c===tag)){ deployAI(tag); }
    if(tag==='REB' || c.noLand) return;
    aiPlan(tag, c, mine);
    // پیشنهاد صلح دشمن
    if(tag!=='REB'&&tag!=='ISIS' && S.day-c.warStart>120 && S.day%45===0){ const sc=E.warScore(tag); if(sc>2 || c.weary>60){ E.onPeaceOffer && E.onPeaceOffer(tag); } }
  });
  // شورشیان بی‌خاک ناپدید می‌شوند
  ['REB'].forEach(t=>{ if(S.C[t].st==='war' && !S.R.some(x=>x.c===t) && !S.U.some(u=>u.o===t)){ S.C[t].st='neutral'; log('شورش سرکوب شد','pol'); } });
}
/* هوا، موشک، دریا */
E.mslTargets = function(){ const rng=E.mslRange(); if(!rng) return []; const bases=[]; S.R.forEach((x,i)=>{ if(x.c===S.me && x.mb.includes('msl')) bases.push(i); });
  const out=[]; S.R.forEach((x,i)=>{ if(E.enemy(x.c) && bases.some(b=>E.dist(b,i)<=rng)) out.push(i); }); return out; };
E.inMslRange = i=>{ const rng=E.mslRange(); if(!rng) return false; return S.R.some((x,b)=>x.c===S.me && x.mb.includes('msl') && E.dist(b,i)<=rng); };
function enemyAD(tag){ const c=S.C[tag]; if(!c) return 0.1; const base={ISR:S.era==='e57'?0.15:S.era==='e84'?0.45:0.78,USA:0.6,RUS:0.5,SUN:0.45,SAU:0.45,ARE:0.4}[tag]; return (base!=null?base:0.1+c.pow/260)*(1-Math.min(.35,c.adw||0)); }
E.enemyAD = enemyAD;
E.mslCap = ()=>S.R.reduce((a,x)=>a+(x.c===S.me?x.mb.filter(b=>b==='msl').length*8:0),0);
E.mslLeft = ()=>Math.max(0, E.mslCap()-(S.mslD&&S.mslD.d===S.day?S.mslD.n:0)); // پرتاب باقی‌ماندهٔ امروز
E.mslUse = n=>{ if(!S.mslD||S.mslD.d!==S.day) S.mslD={d:S.day,n:0}; S.mslD.n+=n; };
E.fireMissiles = function(i, n){
  if(!E.enemy(S.R[i].c)) return 'این منطقه دشمنِ در جنگ نیست';
  if(!E.inMslRange(i)) return 'بیرون از برد موشک‌ها';
  if(S.msl<n) return 'موشک کافی نیست';
  { const lf=E.mslLeft(); if(n>lf) return lf? 'هر پایگاه روزی ۸ پرتاب دارد؛ امروز فقط '+E.fa(lf)+' پرتاب مانده' : 'همهٔ سکوها امروز شلیک کرده‌اند؛ فردا دوباره آماده‌اند'; }
  E.mslUse(n); S.msl-=n; const tag=S.R[i].c; const ad=enemyAD(tag)*(1-(mod('mslAcc')||0));
  let hit=0; for(let k=0;k<n;k++) if(rnd()>ad) hit++;
  if(hit && E.hitRegion) E.hitRegion(i, hit);
  const x=S.R[i]; x.dmg=Math.min(1,x.dmg+hit*0.02); x._gorg=Math.max(0,(x._gorg==null?100:x._gorg)-hit*3);
  S.U.forEach(u=>{ if(u.o===tag && u.r===i){ u.str-=hit*1.2; u.org-=hit*2; } });
  const c=S.C[tag]; c.pow=Math.max(1,c.pow-hit*0.03); c.air=Math.max(0,c.air-hit*0.01); c.weary=(c.weary||0)+hit*0.15;
  S.U=S.U.filter(u=>u.str>3);
  log('حملهٔ موشکی به '+REG[i].n+': '+E.fa(hit)+' از '+E.fa(n)+' موشک به هدف خورد','mil',i);
  E.onFx&&E.onFx('msl',{to:i, side:S.me, hit, n});
  return {hit, n}; };
E.setMission = function(u, t, i){
  if(u.k==='sq'){ if(t==='none'){ u.mis=null; return null; }
    if(E.dist(u.home,i)>D.U.sq.range) return 'بیرون از برد ۱۵۰۰ کیلومتری پایگاه';
    if(t==='bomb' && !E.enemy(S.R[i].c)) return 'بمباران فقط روی منطقهٔ دشمن';
    u.mis={t, r:i}; return null; }
  if(u.k==='nv'){ if(t==='none'){ u.mis=null; return null; }
    if(t==='escort'){ u.mis={t:'escort', r:u.home}; return null; }
    if(t==='block'){ const tag=S.R[i].c; if(!E.enemy(tag)) return 'محاصره فقط برای کشور در جنگ';
      if(!REG[i].coast) return 'منطقهٔ ساحلی انتخاب کن'; if(E.navReach? !E.navReach(u,i) : E.dist(u.home,i)>D.U.nv.range*(1+mod('navRange'))) return u.sz!=null? 'این ساحل کنار دریای ناوگروه نیست' : 'بیرون از برد ناوگروه';
      u.mis={t:'block', r:i, tag}; return null; } }
  return 'نامعتبر'; };
E.rebase = function(u, i){ const x=S.R[i]; if(x.c!==S.me) return 'پایگاه باید در خاک خودت باشد';
  const need = u.k==='sq'?'air':'nav'; const cap=x.mb.filter(b=>b===need).length*(u.k==='sq'?3:2);
  const used=S.U.filter(v=>v.o===S.me&&v.k===u.k&&v.home===i).length; if(used>=cap) return 'ظرفیت این پایگاه پر است';
  u.home=i; u.r=i; u.mis=null; return null; };
function airTick(){
  // مأموریت‌های ایران
  S.U.forEach(u=>{ if(u.o!==S.me || u.k!=='sq' || !u.mis) return; const i=u.mis.r; const tag=S.R[i].c;
    if(S.R[u.home].c!==S.me){ u.mis=null; return; }
    const c=S.C[tag]; const enemyAir = c&&c.st==='war'? c.air : 0;
    if(enemyAir>0){ const loss = enemyAir*0.15*(0.5+rnd()); u.str-=loss/(1+mod('atk')+mod('airc')); c.air=Math.max(0,c.air-0.02*u.str/100); }
    if(u.mis.t==='bomb' && E.enemy(tag)){ const ad=enemyAD(tag)*0.25; if(rnd()<ad){ u.str-=6; }
      S.U.forEach(v=>{ if(v.o===tag&&v.r===i){ v.org-=2.5*(1+mod('atk')+mod('drone')); v.str-=0.6*(1+mod('drone')); } });
      S.R[i]._gorg = Math.max(0,(S.R[i]._gorg==null?100:S.R[i]._gorg)-2); S.R[i].dmg=Math.min(1,S.R[i].dmg+0.003); S.eq-=2;
      if(rnd()<0.3) E.onFx&&E.onFx('bomb',{from:u.home, to:i, side:S.me}); }
    u.org=Math.max(0,u.org-1.5);
  });
  // حملات هوایی و موشکی دشمن به ایران
  for(const tag in S.C){ const c=S.C[tag]; if(c.st!=='war' || tag==='REB') continue;
    if(!c._tg || S.day%30===0){ const near=[], far=[]; S.R.forEach((x,i)=>{ if(x.c===S.me && x.o===S.me){ const d = minDistTo(i, tag); if(d<600) near.push(i); if(d<2000) far.push(i); } }); c._tg=[near,far]; }
    const [near,far]=c._tg; const aw=c.airWar>0;
    if(c.air>0 && near.length && rnd()<(aw?0.6:0.07)*Math.min(1,c.air/8)){ const i=near[Math.floor(rnd()*near.length)]; raid(i, tag, 'air'); }
    const dn=far.length&&E.foeDrones?E.foeDrones(tag,c,aw):0; if(dn) raid(far[Math.floor(rnd()*far.length)], tag, 'dr', dn);
    if(!dn && c.msls>0 && far.length && rnd()<(aw?0.8:0.04)){ const n=Math.min(c.msls, Math.round(2+rnd()*(aw?25:6))); c.msls-=n; const i=far[Math.floor(rnd()*far.length)]; raid(i, tag, 'msl', n); }
  }
}
function minDistTo(i, tag){ let best=1e9; S.R.forEach((x,j)=>{ if(x.c===tag){ const d=E.dist(i,j); if(d<best) best=d; } }); return best; }
function adCover(i){ let lv=0; S.R.forEach((x,j)=>{ if(x.c===S.me){ const n=BW(x,'ad',1); if(n && (j===i || E.dist(i,j)<=400)) lv+=n*(j===i?1:0.6); } });
  let fighters=0; S.U.forEach(u=>{ if(u.o===S.me&&u.k==='sq'&&u.mis&&u.mis.t==='sup'&&(u.mis.r===i||REG[u.mis.r].nb.includes(i))) fighters+=u.str/100; });
  return clamp(0.08 + lv*0.2*(1+mod('ad')) + fighters*0.08, 0, 0.88); }
E.adCover = adCover;
function raid(i, tag, kind, n){
  const x=S.R[i], dr=kind==='dr'; const p=clamp(adCover(i)+(dr?.12:0),0,.92); let hit=0; const N=kind==='air'?3:n;
  for(let k=0;k<N;k++) if(rnd()>p) hit++;
  const real=hit; if(dr) hit=Math.round(hit*.4);
  if(kind==='air' && hit<N){ S.C[tag].air = Math.max(0, S.C[tag].air-0.05*(N-hit)); }
  if(hit){ x.dmg=Math.min(1,x.dmg+hit*0.02); x.sat-=hit*0.4; S.satAdj -= hit*0.02;
    if(E.hitRegion) E.hitRegion(i, hit); }
  log((kind==='air'?'حملهٔ هوایی ':dr?'حملهٔ پهپادی ':'حملهٔ موشکی ')+E.name(tag)+' به '+REG[i].n+': '+E.fa(N-real)+' رهگیری، '+E.fa(real)+' اصابت','mil',i);
  E.onRaid && E.onRaid(i, hit, N-real);
  E.onFx&&E.onFx(kind==='air'?'air':'msl',{to:i, side:tag, hit:real, n:N, dr});
}
function navalTick(){
  S.U.forEach(u=>{ if(u.o!==S.me||u.k!=='nv'||!u.mis) return;
    if(S.R[u.home].c!==S.me){ u.mis=null; return; }
    if(u.mis.t==='block'){ const c=S.C[u.mis.tag]; if(!c||c.st!=='war'){ u.mis=null; return; }
      const fight = c.navy*0.12*(0.5+rnd()); u.str-=fight/(1+mod('naval')); c.navy=Math.max(0,c.navy-0.015*u.str/100*(1+mod('naval')));
      c.pow=Math.max(1,c.pow-0.004); c.weary=(c.weary||0)+0.05; if(rnd()<0.15) E.onFx&&E.onFx('naval',{from:u.home, to:u.mis.r, side:S.me}); }
    if(u.mis.t==='escort'){ let n=0; for(const t in S.C) if(S.C[t].st==='war') n+=S.C[t].navy; u.str-=n*0.03*rnd(); }
  });
}

/* ───── ماهانه ───── */
function monthTick(){
  S.mp += S.stat.mpm*(1+mod('mpg'));
  S.msl += S.stat.mslm;
  if(S.stat.mslm){ const e=S.stat.mslm*D.U.msl.eq; S.eq=Math.max(0,S.eq-e); }
  // حامیان
  const tgtSup = D.ERAS[S.era].ir.sup + mod('sup') + S.supAdj + (S.stat.sat-D.ERAS[S.era].ir.sat)*0.12 + (Object.values(S.C).some(c=>c.st==='war'&&c.warDef)?4:0);
  S.sup += (clamp(tgtSup,3,80)-S.sup)*0.08; S.supAdj*=0.97;
  // روابط
  for(const t in S.C){ const c=S.C[t]; const ct=D.CT[t]; const base = ct? ct[1][S.era==='free'?3:eraIdx(S.era)] : 0;
    const off = E.relOff? E.relOff(t) : 0;
    if(c.imp>0){ c.rel=clamp(c.rel+4,-100,100); }
    else if(c.st!=='war') c.rel += (clamp(base+off,-100,100)-c.rel)*0.03;
    const tr=(k)=>mod(k); if(WEST.includes(t)) c.rel+=tr('westDrift'); if(EAST.includes(t)) c.rel+=tr('eastDrift');
    if(E.neighbors(S.me).includes(t)) c.rel+=tr('nbDrift');
    c.rel=clamp(c.rel,-100,100);
    // نفوذ رقیب
    if(c.inf>0){ c.inf = Math.max(0, c.inf - (c.bloc==='W'?2:1)*(1-mod('counter')*0.5) - (c.pow>30?1:0)); }
    // پیمان‌ها پایدار نیستند
    if(c.st==='ally' && c.rel<35){ c.st = c.inf>=60?'aligned':'neutral'; log('پیمان اتحاد با '+E.name(t)+' به‌خاطر افت رابطه شکست','int'); E.onAlert&&E.onAlert('پیمان شکست', E.name(t)+' دیگر متحد ایران نیست.'); }
    if(c.st==='aligned' && c.inf<40 && c.rel<45){ c.st='neutral'; log('دولت '+E.name(t)+' دیگر همسو نیست','int'); E.onAlert&&E.onAlert('همسویی پایان یافت', 'دولت '+E.name(t)+' از ایران فاصله گرفت.'); }
    if(c.trade && (c.rel<0 || (S.sanc>=2 && c.bloc==='W'))){ c.trade=0; log('قرارداد تجاری با '+E.name(t)+' لغو شد','int'); }
    // بازسازی قدرت
    if(c.st!=='war') c.pow += (c.pow0-c.pow)*0.03; c.air += ((c.pow0/5)-c.air)*0.03;
  }
  // تورم و ارز
  const st=S.stat; const def = Math.max(0, -st.net)/Math.max(1,st.spend);
  const debt = S.cash<0 ? -S.cash/(st.spend*365)*0.8 : 0;
  S.infl = clamp(D.ERAS[S.era].eco.infl*(1+mod('infl')-(S.mod0?S.mod0.infl:0)) + def*0.2 + Math.min(0.08,debt*0.25) + (S.sanc-D.ERAS[S.era].eco.sanc)*0.03 + (Object.keys(S.C).some(t=>S.C[t].st==='war'&&t!=='REB'&&t!=='ISIS')?0.04:0), 0.01, 0.95);
  S.rate *= 1 + Math.max(0,S.infl-0.04)/12*0.85;
  // جنگ و فرسودگی
  const atWar = Object.keys(S.C).filter(t=>S.C[t].st==='war' && t!=='REB' && t!=='ISIS').length;
  if(atWar){ S.weary = Math.min(20, S.weary+0.5); S.warDays+=30; } else S.weary=Math.max(0,S.weary-1);
  if(S.oilShockDays>0){ S.oilShockDays-=30; if(S.oilShockDays<=0) S.oilShock=0; }
  // ریاضت خودکار: با خزانهٔ منفی، دولت هزینهٔ جاری را کم‌کم کم می‌کند (تا نصف)
  if(S.cash<0 && st.net<0){ S.baseSpend0=S.baseSpend0||S.baseSpend; if(S.baseSpend>S.baseSpend0*0.5){ S.baseSpend*=0.975; if(!S._austLog||S.day-S._austLog>365){ S._austLog=S.day; log('کسری بودجه: دولت هزینه‌های جاری را کاهش داد','eco'); } } }
  if(S.cash < -st.spend*365*0.25 && S.day%90<31){ E.onAlert&&E.onAlert('بحران مالی', 'بدهی دولت سنگین شده و تورم بالا می‌رود.'); }
  // تاریخچه برای نمودار
  E.hooks.month.forEach(f=>f());
  S.hist.push([S.day, Math.round(st.sat), Math.round(S.sup), Math.round(E.toT(S.cash)), +(S.infl*100).toFixed(0)]); if(S.hist.length>420) S.hist.shift();
}
function weekTick(){ satTick(); aiWarTick(); E.hooks.week.forEach(f=>f());
  for(const t in S.C){ const c=S.C[t]; if(c.imp>0) c.imp=Math.max(0,c.imp-7); }
}

/* ───── رویدادها ───── */
E.pendingEvent = null;
function checkEvents(){
  if(E.pendingEvent) return;
  if(E.extEvents && E.extEvents()) return;
  const j=jnum(E.jdate());
  const list = S.story ? (D.EVENTS[S.era]||[]) : [];
  for(let k=0;k<list.length;k++){ const ev=list[k]; if(S.evDone[k]) continue; if(jnum(ev.d)<=j){ S.evDone[k]=1; if(ev.fx && ev.fx.startsWith('pres:')) applyFx(ev.fx); else if(ev.fx && !ev.fxAfter) applyFx(ev.fx); E.pendingEvent={ev, k, hist:1}; return; } }
  const end = D.STORY_END[S.era];
  const randomOn = !S.story || (end && j>=jnum(end));
  if(S.day>=S.nextRand && (randomOn || rnd()<0.25)){ S.nextRand = S.day + 45 + Math.floor(rnd()*60);
    const tot=D.RANDOM.reduce((a,r)=>a+r.w,0); let p=rnd()*tot; let ev=D.RANDOM[0]; for(const r of D.RANDOM){ p-=r.w; if(p<=0){ ev=r; break; } }
    let prov=Object.keys(IRIDX).filter(n=>S.R[IRIDX[n]].c===S.me); if(!prov.length) prov=Object.keys(IRIDX); const pn=prov[Math.floor(rnd()*prov.length)];
    E.pendingEvent={ev:Object.assign({},ev,{t:ev.t.replace('{p}',pn),x:ev.x.replace(/\{p\}/g,pn)}), prov:pn, rand:1}; return; }
  if(randomOn && S.day>=S.nextWorld){ S.nextWorld = S.day+120+Math.floor(rnd()*120); worldWar(); }
}
E.checkEvents = checkEvents;
function worldWar(){ // جنگ تصادفی میان دو همسایه
  const popOf=t=>S.R.reduce((a,x)=>a+(x.o===t?x.pop:0),0);
  const tags=Object.keys(S.C).filter(t=>S.C[t].pow>=5 && S.C[t].gdp>15 && popOf(t)>3 && t!=='ISIS' && t!=='REB' && S.C[t].st!=='war' && S.C[t].st!=='ally');
  // فقط میان رقیبان واقعی (فهرست D.RIVALS)، نه دو همسایهٔ آرام
  const pairs=(D.RIVALS||[]).filter(([a,b])=>tags.includes(a)&&tags.includes(b)&&a!==S.me&&b!==S.me&&(!E.rivalOk||E.rivalOk(a,b)));
  for(let tries=0;tries<10;tries++){ if(!pairs.length) return; const pr=pairs[Math.floor(rnd()*pairs.length)]; const [a,b]=rnd()<0.5?pr:[pr[1],pr[0]];
    startAIWar(a,b,60+Math.floor(rnd()*300)); log('جنگ میان '+E.name(a)+' و '+E.name(b)+' درگرفت','int');
    E.onAlert&&E.onAlert('جنگ در جهان', E.name(a)+' و '+E.name(b)+' وارد جنگ شدند.'); return; }
}
E.chooseEvent = function(oi){
  const P=E.pendingEvent; if(!P) return; const o=P.ev.o[oi]; E.pendingEvent=null;
  applyEff(o.e||{});
  if(o.law){ const [l,v]=o.law.split(':'); S.laws[l]=+v; }
  if(o.fx2) applyFx(o.fx2);
  if(P.prov!=null){ const i=IRIDX[P.prov]; const x=S.R[i];
    if(o.pdev) x.dev=Math.max(1,x.dev+o.pdev); if(o.punrest) x.un=clamp(x.un+o.punrest,0,100); }
  if(o.oilPerm) S.oilPerm+=o.oilPerm; if(o.freeCiv) freeCiv();
  if(P.ev.water && !mod('water')) S.satAdj-=2;
  if(P.ev.oilPx) { S.oilPxMul *= P.ev.oilPx; S._pxDecay=180; }
  log('تصمیم: '+P.ev.t+' ← '+o.t, P.ev.cat);
  E.recalc();
};
function freeCiv(){ const opts=Object.keys(IRIDX).map(n=>IRIDX[n]).filter(i=>S.R[i].c===S.me && S.R[i].eb.length+S.R[i].q.length<E.econSlots(i));
  if(!opts.length) return; const i=opts[Math.floor(rnd()*opts.length)]; S.R[i].q.push({k:'civ', t:150, fdi:1}); log('سرمایه‌گذار خارجی ساخت کارخانه در '+REG[i].n+' را آغاز کرد','eco',i); }
E.freeCiv = freeCiv;
function applyEff(e){
  const annual = D.ERAS[S.era].eco.spend*1000;
  if(e.cash) S.cash += e.cash/100*annual;
  if(e.sat) S.satAdj += e.sat; if(e.sup) S.supAdj += e.sup; if(e.pp) S.pp=Math.max(0,S.pp+e.pp);
  if(e.mp) S.mp=Math.max(0,S.mp+e.mp); if(e.eq) S.eq=Math.max(0,S.eq+e.eq); if(e.msl) S.msl=Math.max(0,S.msl+e.msl);
  if(e.rp) S.rp=Math.max(0,S.rp+e.rp); if(e.rel) relSpec(e.rel);
  if(e.inf) for(const t in e.inf){ const c=S.C[t]; if(c){ c.inf=clamp(c.inf+e.inf[t],0,100); if(c.inf>=60&&c.st==='neutral') c.st='aligned'; } }
  if(e.sanc) S.sanc=clamp(S.sanc+e.sanc,0,3);
  if(e.rate) S.rate*=e.rate;
  if(e.morale) S.U.forEach(u=>{ if(u.o===S.me) u.org=Math.min(100,u.org+e.morale*100); });
  if(e.prov) for(const n in e.prov){ const i=IRIDX[n]; if(i==null) continue; const x=S.R[i], p=e.prov[n];
    if(p.dev) x.dev=clamp(x.dev+p.dev,1,5); if(p.unrest) x.un=clamp(x.un+p.unrest,0,100); if(p.fort) x.fort+=p.fort; if(p.sat) x.sat=clamp(x.sat+p.sat,0,100); }
}
E.applyEff = applyEff;
function setOwnerAll(from, to){ S.R.forEach(x=>{ if(x.o===from){ x.o=to; } if(x.c===from) x.c=to; }); }
function ensureC(tag){ if(S.C[tag]) return; const ct=D.CT[tag]; const ei=eraIdx(S.era);
  let gdp=0; REG.forEach(r=>{ if(r.o0===tag&&CD[tag]) gdp=CD[tag][2]*GDPF[S.era]; });
  const pow = ct? Math.max(ct[0][Math.min(2,ei+1)], 3) : clamp(Math.round(3+Math.sqrt(gdp)*0.7),2,25);
  S.C[tag]={rel: ct?ct[1][Math.min(3,ei+1)]:0, pow, pow0:pow, gdp, st:'neutral', inf:0, bloc:ct?ct[2]:'N', trade:0, imp:0, stab:60, army:clamp(Math.round(pow/3.2),1,28), air:Math.round(pow/5), navy:0, msls:0, war:0, warStart:0, leader:null}; }
function applyFx(fx){
  const [k,a,b,c2] = fx.split(':');
  switch(k){
   case 'irgc': S.cab.irgc = 'مرتضی رضایی'; assignTrait('irgc', S.cab.irgc); break;
   case 'pres': {
     if(S.era==='e57'){ // پس از ۱۳۵۸ سمت رئیس‌جمهور جدا از نخست‌وزیر
       S.cab.pres = a; assignTrait('head', a);
       if(a==='سید علی خامنه‌ای'){ S.cab.head='میرحسین موسوی'; assignTrait('head','میرحسین موسوی'); }
       if(a==='محمدعلی رجایی'){ S.cab.head='محمدجواد باهنر'; assignTrait('head','محمدجواد باهنر'); }
     } else { S.cab.head=a; assignTrait('head',a); }
     break; }
   case 'cabinet57': S.cab.head=null; log('دولت موقت استعفا داد؛ شورای انقلاب کشور را اداره می‌کند','pol'); break;
   case 'newLeader89': S.cab.lead='سید علی خامنه‌ای'; S.cab.pres='اکبر هاشمی رفسنجانی'; assignTrait('head','اکبر هاشمی رفسنجانی'); S.cab.head=null; break;
   case 'cabinet03': Object.assign(S.cab, D.CABINET.c03||D.CABINET.free); for(const s in S.cab) if(S.cab[s]) assignTrait(s,S.cab[s]); break;
   case 'leader': if(S.C[a]) S.C[a].leader=b; break;
   case 'rebel': { const i=IRIDX[a]; if(i!=null && S.R[i].c===S.me){ S.R[i].un=clamp(S.R[i].un+30,0,100); const n=+b||1; S.C.REB.st='war'; S.R[i].c='REB'; S.R[i]._rebT=200; evacuate(i); E.onMapChange&&E.onMapChange(); log('شورشیان کنترل '+REG[i].n+' را گرفتند؛ لشکر بفرست.','mil',i); for(let q=0;q<n;q++){ const u=addUnit('div','REB',i,60); u.org=70; u.q=0.6; } } break; }
   case 'sanc+': S.sanc=clamp(S.sanc+1,0,3); break;
   case 'sanc=1': S.sanc=1; break; case 'sanc=3': S.sanc=3; break;
   case 'warIraq': { const iq=S.C.IRQ; iq.pow=Math.max(iq.pow,42); iq.pow0=iq.pow; iq.warDef=1; iq.msls=Math.max(iq.msls,250);
     declareWar('IRQ', S.me); S.C.IRQ.warDef=true; S.C.IRQ.surprise=30;
     // ضربهٔ غافلگیرانه: ارتش عراق دو استان مرزی را هدف می‌گیرد
     S.U.filter(u=>u.o==='IRQ').forEach((u,n)=>{ u.org=100; u.q=0.95; });
     break; }
   case 'offerPeace': { const c=S.C[a]; if(c&&c.st==='war'){ if(E.warScore(a)>0) E.peace(a,'white'); else log(E.name(a)+' آتش‌بس را نپذیرفت','int'); } break; }
   case 'peace': if(S.C[a]&&S.C[a].st==='war') endWar(a,'white'); break;
   case 'peaceA': if(S.C[a]&&S.C[a].st==='war') endWar(a,'annex'); break;
   case 'tankerWar': if(S.C.IRQ&&S.C.IRQ.st==='war') S.C.IRQ.navy=Math.max(S.C.IRQ.navy,6); break;
   case 'oilShock': S.oilShock=+a; S.oilShockDays=365; break;
   case 'sovietAfghan': if(S.C.AFG){ S.C.AFG.leader='ببرک کارمل'; } startAIWar('SUN','AFG',3300,false); break;
   case 'iraqKuwait': if(S.C.IRQ&&S.C.IRQ.st!=='war'){ S.R.forEach(x=>{ if(x.o==='KWT') x.c='IRQ'; }); } break;
   case 'kuwaitFree': S.R.forEach(x=>{ if(x.o==='KWT'&&x.c==='IRQ') x.c='KWT'; }); if(S.C.IRQ) S.C.IRQ.pow=Math.max(8,S.C.IRQ.pow*0.6); break;
   case 'ussrSplit': {
     S.R.forEach((x,i)=>{ const r=REG[i]; if(x.o==='SUN'){ x.o = r.o0; if(x.c==='SUN') x.c=r.o0; } if(x.c==='SUN') x.c=r.o0; });
     D.USSR15.forEach(t=>ensureC(t)); if(S.C.SUN) S.C.SUN.dead=1;
     S.R.forEach((x,i)=>{ const r=REG[i]; if(x.o==='DDR'){ x.o='DEU'; x.c='DEU'; } if(x.o==='YAR'||x.o==='YMD'){ x.o='YEM'; x.c='YEM'; } });
     ensureC('YEM'); S.U=S.U.filter(u=>!['SUN','DDR','YAR','YMD'].includes(u.o));
     S.R.forEach((x,i)=>{ const r=REG[i]; if(x.o==='YUG' && ['SVN','HRV','MKD','BIH'].includes(r.o0)){ x.o=r.o0; x.c=r.o0; ensureC(r.o0);} });
     E.onMapChange&&E.onMapChange(); break; }
   case 'aiWar': { const days = +c2>=999? 9999 : (+c2)*30; ensureC(a); ensureC(b); startAIWar(a,b,days,true);
     if(a==='RUS'&&b==='UKR'){ ['UKR'].forEach(()=>{ const cands=[]; S.R.forEach((x,i)=>{ if(x.o==='UKR' && REG[i].nb.some(j=>S.R[j].c==='RUS') && (REG[i].lon>35)) cands.push(i); }); cands.slice(0,2).forEach(i=>S.R[i].c='RUS'); }); }
     break; }
   case 'isis': { ensureC('ISIS'); const C=S.C.ISIS; C.st='war'; C.pow=14; C.pow0=14;
     const cand=[]; S.R.forEach((x,i)=>{ const r=REG[i]; if((x.o==='IRQ' && r.lat>33 && r.lon<44.6 && !/کردستان|اربیل|دهوک|سلیمانیه/.test(r.n)) || (x.o==='SYR' && r.lon>38.5 && r.lat>34.5)) cand.push(i); });
     cand.forEach(i=>{ S.R[i].c='ISIS'; const u=addUnit('div','ISIS',i,80); u.q=0.75; });
     log('داعش '+E.fa(cand.length)+' منطقه در عراق و سوریه را گرفت','mil'); E.onMapChange&&E.onMapChange(); break; }
   case 'syriaWar': { ensureC('REB'); break; }
   case 'syriaFall': { const c=S.C.SYR; if(c){ c.st='neutral'; c.inf=0; c.rel=-10; c.leader='احمد الشرع'; } log('پیمان با سوریه از میان رفت','int'); break; }
   case 'unrest': { const i=IRIDX[a]; if(i!=null) S.R[i].un=clamp(S.R[i].un+(+b),0,100); break; }
   case 'unrestWide': S.R.forEach(x=>{ if(x.o===S.me) x.un=clamp(x.un+(+a)*(0.5+rnd()),0,100); }); break;
   case 'pandemic': S.satAdj -= mod('medic')? 1:3; S.mp=Math.max(0,S.mp-30); break;
   case 'drought': if(!mod('water')) S.satAdj-=2; break;
   case 'airWar': { const t=a; const c=S.C[t]; if(!c || c.dead || !S.R.some(x=>x.c===t)) break; c.st='war'; c.war=1; c.warStart=S.day; c.airWar=+b; c.weary=0; c.noLand=1;
     log(E.name(t)+' حملات هوایی و موشکی را آغاز کرد','mil'); E.onAlert&&E.onAlert('جنگ هوایی', E.name(t)+' به ایران حمله کرد. پدافند را تقویت کن و با موشک پاسخ بده.'); break; }
   case 'retaliate': { const t=a; const tgt=S.R.findIndex((x,i)=>x.c===t); if(tgt>=0 && S.msl>0){ const n=Math.min(S.msl,150); S.msl-=n; const ad=enemyAD(t); let hit=0; for(let q=0;q<n;q++) if(rnd()>ad) hit++; S.C[t].pow=Math.max(1,S.C[t].pow-hit*0.05); log('پاسخ موشکی: '+E.fa(hit)+' از '+E.fa(n)+' موشک به هدف خورد','mil',tgt); } break; }
   case 'freeCiv': freeCiv(); break;
   default: E.fxExt && E.fxExt(k,a,b,c2);
  }
}
E.applyFx = applyFx;

/* ───── پژوهش و مسئولان و قانون ───── */
E.canResearch = function(id){ const T=TECH[id]; if(S.techs[id]) return 'انجام شده';
  if(T.q){ const ok = T.any? T.q.some(q=>S.techs[q]) : T.q.every(q=>S.techs[q]); if(!ok) return 'پیش‌نیاز ندارد'; }
  if(T.g && D.TECH.some(o=>o.g===T.g && S.techs[o.id])) return 'یک گزینه از این گروه انتخاب شده';
  if(T.y && E.jdate()[0]<T.y) return 'از سال '+E.fy(T.y)+' به بعد';
  if(S.rp<T.c) return 'امتیاز پژوهش کافی نیست';
  return null; };
E.research = function(id){ const err=E.canResearch(id); if(err) return err; const T=TECH[id]; S.rp-=T.c; S.techs[id]=1;
  if(T.fx) relSpec(T.fx); log('پژوهش: '+T.n,'sci'); E.recalc(); return null; };
E.appoint = function(slot, name){ if(slot==='lead') return 'این سمت عوض نمی‌شود'; if(S.pp<30) return 'قدرت سیاسی کافی نیست (۳۰)';
  S.pp-=30; S.cab[slot]=name; assignTrait(slot==='pres'?'head':slot, name); log('انتصاب: '+name,'pol'); E.recalc(); return null; };
E.dismiss = function(slot){ if(slot==='lead') return 'این سمت عوض نمی‌شود'; if(S.pp<15) return 'قدرت سیاسی کافی نیست (۱۵)'; S.pp-=15; log('برکناری: '+S.cab[slot],'pol'); S.cab[slot]=null; E.recalc(); return null; };
E.setLaw = function(l,v){ if(S.laws[l]===v) return null; if(S.pp<40) return 'قدرت سیاسی کافی نیست (۴۰)'; S.pp-=40; S.laws[l]=v; E.recalc(); return null; };
E.police = function(i){ const x=S.R[i]; if(x.c!==S.me) return 'فقط استان خودت'; if(S.pp<10) return 'قدرت سیاسی کافی نیست'; if(S.cash<20 && S.cash<0) return 'خزانه خالی است';
  S.pp-=10; S.cash-=20; x.gar+=3; x.un=Math.max(0,x.un-20); x.sat-=1.5; log('یگان ویژه به '+REG[i].n+' اعزام شد','pol',i); return null; };
E.fdi = function(i){ const x=S.R[i]; if(x.c!==S.me||x.o!==S.me) return 'فقط استان خودت';
  const partners = Object.keys(S.C).filter(t=>S.C[t].rel>=30 && S.C[t].gdp>150 && S.C[t].st!=='war' && !(S.sanc>=2 && S.C[t].bloc==='W'));
  if(!partners.length) return 'کشوری با رابطهٔ ‎+۳۰ و اقتصاد بزرگ نیست';
  if(E.econSlots(i) <= x.eb.length+x.q.length) return 'جایگاه اقتصادی خالی نیست';
  const cost = Math.round(35*(S.techs.e6?0.5:1)*(1-mod('fdi'))); if(S.pp<cost) return 'قدرت سیاسی کافی نیست ('+E.fa(cost)+')';
  S.pp-=cost; x.q.push({k:'civ', t:150, fdi:1}); const p=partners.sort((a,b)=>S.C[b].gdp-S.C[a].gdp)[0];
  log('سرمایه‌گذاری '+E.name(p)+' برای کارخانه در '+REG[i].n,'eco',i); return null; };
E.shop = function(k){ const annual = D.ERAS[S.era].eco.spend*1000; if(k==='cash') S.cash += annual*0.02; if(k==='mp') S.mp+=50; log('خرید آزمایشی از فروشگاه','eco'); E.recalc(); };

/* ───── حلقهٔ اصلی ───── */
function log(t, cat, i){ S.log.unshift({d:E.jstr(E.jdate()), t, cat, i}); if(S.log.length>80) S.log.pop(); E.onLog && E.onLog(S.log[0]); }
E.log = log;
E.tick = function(){
  if(E.pendingEvent) return false;
  S.t += 86400000; S.day++;
  const st=S.stat;
  S.cash += st.net;
  S.eq = Math.min(Math.max(S.eq,600000), S.eq + st.eqd); S.rp += st.rpd; S.pp = Math.min(400, S.pp + (st.ppd>0 ? st.ppd*Math.max(0, 1-S.pp/400) : st.ppd)); // بازده نزولی: هرچه قدرت سیاسی انباشته‌تر، رشدش کندتر
  if(S._pxDecay>0){ S._pxDecay--; if(S._pxDecay===0) S.oilPxMul=1; }
  buildTick(); trainTick(); moveTick(); battleTick(); airTick(); navalTick(); recoverTick(); unrestTick();
  if(S.day%3===0) aiTick();
  E.hooks.day.forEach(f=>f());
  for(const t in S.C){ const c=S.C[t]; if(c.airWar>0 && S.day-c.warStart>=c.airWar){ c.st='neutral'; c.airWar=0; c.war=0; c.noLand=0; log('آتش‌بس با '+E.name(t),'int'); E.onAlert&&E.onAlert('آتش‌بس', 'حملات '+E.name(t)+' متوقف شد.'); } }
  if(S.day%7===0) weekTick();
  const dd=new Date(S.t); if(dd.getUTCDate()===1) monthTick();
  E.recalc();
  checkEvents();
  return true;
};
E._ = {relAdd:(t,v)=>relAdd(t,v), relSpec:x=>relSpec(x), rnd:()=>rnd(), clamp, log:(a,b,c)=>log(a,b,c), startAIWar:(a,b,d)=>startAIWar(a,b,d), deployAI:t=>deployAI(t), addUnit:(...a)=>addUnit(...a), ensureC:t=>ensureC(t), IRIDX, upkeep:()=>upkeep(), jnum, raid:(i,t,k,n)=>raid(i,t,k,n), adCover:i=>adCover(i), assignTrait:(a,b)=>assignTrait(a,b)};
E.load = function(obj){ S=obj; E.pendingEvent=S.pend||null; delete S.pend; if(S.seed) seed=S.seed^S.day; E.hooks.load.forEach(f=>f(S)); E.recalc(); return S; };
E.save = ()=>{ if(!S) return null; S.seed=seed; if(E.pendingEvent) S.pend=E.pendingEvent; else delete S.pend; return S; }; // تصمیم نیمه‌کاره هم ذخیره می‌شود
})();
