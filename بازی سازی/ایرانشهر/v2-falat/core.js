/* فلات — هسته: ابزار، نقشه، شبیه‌سازی */
(function(){
const D = window.GD, W = window.WORLD;
const G = window.G = {};
const $ = s=>document.querySelector(s);
const NS='http://www.w3.org/2000/svg';
const hasG = ()=>typeof window.gsap!=='undefined';
G.$=$; G.NS=NS; G.hasG=hasG;

/* ---------- ابزار ---------- */
const faNum = new Intl.NumberFormat('fa-IR',{maximumFractionDigits:0});
const faNum1 = new Intl.NumberFormat('fa-IR',{maximumFractionDigits:1});
G.f = v=>faNum.format(Math.round(v||0));
G.f1 = v=>faNum1.format(v||0);
G.sg = v=>(v>0?'+':v<0?'−':'')+G.f(Math.abs(v));
G.clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
G.rnd=(a,b)=>a+Math.random()*(b-a);
G.pick=a=>a[Math.floor(Math.random()*a.length)];
const MONTHS=['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
let JF=null;
try{ JF=new Intl.DateTimeFormat('en-u-ca-persian-nu-latn',{year:'numeric',month:'numeric',day:'numeric',timeZone:'UTC'}); }catch(e){}
G.jal = ms=>{
  if(JF){ const p=JF.formatToParts(new Date(ms)); const g=t=>+((p.find(x=>x.type===t)||{}).value||'0').replace(/[^0-9]/g,''); return [g('year'),g('month'),g('day')]; }
  // جایگزین تقریبی
  const d=new Date(ms); return [d.getUTCFullYear()-621, ((d.getUTCMonth()+9)%12)+1, d.getUTCDate()];
};
const faNG=new Intl.NumberFormat('fa-IR',{useGrouping:false});
G.fy=v=>faNG.format(v);
G.jstr = j=>faNG.format(j[2])+' '+MONTHS[j[1]-1]+' '+faNG.format(j[0]);
G.jcmp = (a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2];
G.MONTHS=MONTHS;
let regionNames=null; try{ regionNames=new Intl.DisplayNames(['fa'],{type:'region'}); }catch(e){}
function hashHue(s){let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h%360;}
function hsl2hex(h,s,l){s/=100;l/=100;const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1)));return '#'+[f(0),f(8),f(4)].map(x=>Math.round(x*255).toString(16).padStart(2,'0')).join('');}
G.mix=(a,b,t)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const x=p(a),y=p(b);return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('');};

/* ---------- صدا ---------- */
let AC=null; G.muted=false;
function tone(f,d,type,vol,slide){ if(G.muted) return; try{ AC=AC||new (window.AudioContext||window.webkitAudioContext)(); const o=AC.createOscillator(),g=AC.createGain(); o.type=type||'sine'; o.frequency.setValueAtTime(f,AC.currentTime); if(slide) o.frequency.exponentialRampToValueAtTime(slide,AC.currentTime+d); g.gain.setValueAtTime(0.0001,AC.currentTime); g.gain.exponentialRampToValueAtTime(vol||0.08,AC.currentTime+0.02); g.gain.exponentialRampToValueAtTime(0.0001,AC.currentTime+d); o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime+d+0.05);}catch(e){} }
G.sfx={
  tap:()=>tone(660,0.07,'triangle',0.05),
  ok:()=>{tone(523,0.12,'triangle',0.06);setTimeout(()=>tone(784,0.18,'triangle',0.06),90)},
  bad:()=>tone(220,0.25,'sawtooth',0.04,140),
  ev:()=>{tone(392,0.3,'sine',0.07);setTimeout(()=>tone(587,0.4,'sine',0.06),140)},
  war:()=>{tone(90,0.5,'sawtooth',0.09,55);setTimeout(()=>tone(70,0.6,'square',0.05,45),220)},
  cap:()=>{tone(330,0.1,'square',0.05);setTimeout(()=>tone(494,0.1,'square',0.05),90);setTimeout(()=>tone(659,0.25,'square',0.05),180)}
};

/* ---------- نقشه و ناحیه‌ها ---------- */
const MW=W.w, MH=W.h;
G.MW=MW; G.MH=MH;
const YT=1.25*Math.log(Math.tan(Math.PI/4+0.4*82*Math.PI/180)), SC=MW/(2*Math.PI);
G.proj=(lon,lat)=>[(lon+180)*Math.PI/180*SC,(YT-1.25*Math.log(Math.tan(Math.PI/4+0.4*lat*Math.PI/180)))*SC];
G.R={}; G.RL=W.r;
W.r.forEach((r,i)=>{ G.R[r.id]=r; r.i=i; });

/* ---------- وضعیت ---------- */
let S=null; G.S=()=>S;

function tagName(t){
  const T=D.TAGS[t];
  if(T&&T.n) return T.n;
  if(regionNames){ try{ const n=regionNames.of(t); if(n&&n!==t) return n; }catch(e){} }
  const r=G.R[t]; return r?r.n:t;
}
G.tagName=tagName;

G.newGame=function(eraId){
  const E=D.ERAS[eraId], ei=E.ei;
  S={era:eraId, E, mode:eraId==='free'?'free':'story', t:Date.parse(E.start+'T00:00:00Z'), day:0, speed:1, over:false,
     ir:Object.assign({},E.ir), laws:{subs:1,consc:1}, sanc:eraId==='e57'?0:eraId==='e84'?1:2, oilShock:0, oilPerm:0, tempSat:0,
     research:{done:{},act:[],prog:{}}, cabinet:{}, cands:{}, tags:{}, wars:[], aiw:[], log:[], evq:[], evDone:{}, fdi:[], trade:{},
     stance:'def', focus:null, autoTrain:true, train:{l:0,a:0,s:0}, mode2:'pol', lowDays:0, nextRandom:60, startSup:E.ir.sup, stats:{caps:0,lost:0,events:0}};
  S.ir.base=Object.assign({},E.ir);
  const ctrlMap=D.ERA_CTRL[eraId]||{};
  // ناحیه‌ها
  S.reg={};
  const areaByTag={};
  W.r.forEach(r=>{
    let o=r.o; if(ctrlMap[o]) o=ctrlMap[o];
    const st={id:r.id, o, ctrl:o, siege:null};
    if(o==='IR'){
      const p=D.PROV[r.id]||[1,0,0,1.2,2];
      Object.assign(st,{pop:p[0]*E.popF, oil:p[1], coast:p[2], ter:p[3], dev:p[4], road:Math.max(1,p[4]-(eraId==='e57'?2:1)), civ:0, mil:0, bar:{l:0,a:0,s:0}, unrest:G.rnd(4,14), q:[], gov:null, rebel:0, sec:0});
    } else {
      st.ter = /^(iq-(da|ar|su)|af-|pk-(na|jk|nw|ta))/.test(r.id)?1.5:1.15;
    }
    S.reg[r.id]=st;
    areaByTag[o]=(areaByTag[o]||0)+r.a;
  });
  // کشورها
  Object.keys(areaByTag).forEach(t=>{
    const K=D.TAGS[t]||{};
    const p = K.p? (K.p[ei]||Math.max(3,Math.round(4+7*Math.log10(1+areaByTag[t]/40)))) : Math.max(2,Math.round(3+6*Math.log10(1+areaByTag[t]/40)));
    S.tags[t]={id:t, n:tagName(t), c:K.c||hsl2hex(hashHue(t),22+hashHue(t+'s')%14,34+hashHue(t+'l')%14), p, p0:p, rel:K.r?K.r[ei]:Math.round(G.rnd(-12,15)), b:K.b||(['N','N','W','E'][hashHue(t)%4]),
      inf:{pol:0,sec:0,mil:0}, ally:false, puppet:false, alive:true, just:0, cool:0};
  });
  ['DA','REB'].forEach(t=>{ if(!S.tags[t]){const K=D.TAGS[t]; S.tags[t]={id:t,n:K.n,c:K.c,p:0,p0:0,rel:-100,b:'N',inf:{pol:0,sec:0,mil:0},alive:false,just:0,cool:0}; }});
  S.tags.IR.n='ایران'; S.tags.IR.c=D.TAGS.IR.c;
  // کارخانه‌ها و پادگان‌های آغازین
  const irs=G.irRegs(); const wsum=irs.reduce((a,r)=>a+r.pop*r.dev,0);
  let civL=E.ir.civ, milL=E.ir.mil;
  irs.slice().sort((a,b)=>b.pop*b.dev-a.pop*a.dev).forEach((r,i)=>{
    r.civ=Math.round(E.ir.civ*r.pop*r.dev/wsum); r.mil=Math.round(E.ir.mil*r.pop*r.dev/wsum);
    if(i<9) r.bar.l=1; if(['ir-th','ir-es','ir-bs','ir-hd','ir-kz','ir-ta'].includes(r.id)) r.bar.a=1; if(['ir-hg','ir-bs','ir-mn'].includes(r.id)) r.bar.s=1;
    r.gov=G.mkPerson(['local','sec','plan','pop']);
  });
  const sc=irs.reduce((a,r)=>a+r.civ,0), sm=irs.reduce((a,r)=>a+r.mil,0);
  S.reg['ir-th'].civ+=Math.max(0,civL-sc); S.reg['ir-es'].mil+=Math.max(0,milL-sm);
  // کابینه
  D.SLOTS.forEach(sl=>{ S.cabinet[sl.id]=G.mkPerson(D.SLOT_TRAITS[sl.id]); });
  // رویدادها
  S.events=(D.EVENTS[eraId]||[]).slice().sort((a,b)=>G.jcmp(a.d,b.d));
  S.evi=0;
  // جنگ‌های در جریانِ آغاز دوره
  if(eraId==='e01'||eraId==='free') G.startAiWar('RU','UA',{scripted:true,months:eraId==='free'?24:14});
  G.recalcMods();
  S.jal=G.jal(S.t);
  return S;
};

G.mkPerson=function(traits){
  const g=Math.random(); const fn=G.pick(D.FN), ln=G.pick(D.LN);
  return {n:fn+' '+ln, tr:G.pick(traits)};
};
G.irRegs=()=>Object.values(S.reg).filter(r=>r.o==='IR');
G.ctrlRegs=t=>Object.values(S.reg).filter(r=>r.ctrl===t);
G.regsOf=t=>Object.values(S.reg).filter(r=>r.o===t);

/* ---------- ضریب‌ها ---------- */
G.recalcMods=function(){
  const m={research:0,build:0,econ:0,oil:0,sat:0,sup:0,pc:0,unrest:0,atk:0,def:0,morale:0,equip:0,supply:0,infl:0,counter:0,subs:0,fdi:0,naval:0,sanc:0,water:0,medic:0,aa:0,deter:0,westDrift:0,eastDrift:0,nbDrift:0};
  const add=o=>{ for(const k in o) m[k]=(m[k]||0)+o[k]; };
  Object.keys(S.research.done).forEach(id=>{ const t=D.TECH.find(x=>x.id===id); if(t&&t.m) add(t.m); });
  Object.values(S.cabinet).forEach(p=>{ if(p) add(D.TRAITS[p.tr].m); });
  S.mod=m;
};
G.sysLabel=function(){
  const parts=[]; ['struct','cent','econ','dipl'].forEach(g=>{ const t=D.TECH.find(x=>x.g===g&&S.research.done[x.id]); if(t&&t.lbl) parts.push(t.lbl); });
  return parts.length?parts.join(' · '):'ساختار هنوز تعیین نشده';
};
G.structKey=()=>{ const t=D.TECH.find(x=>x.g==='struct'&&S.research.done[x.id]); return t?t.lbl:''; };

/* ---------- قدرت و اقتصاد ---------- */
G.econ=function(){
  const ir=S.ir, m=S.mod; let civ=0,oil=0,pop=0,mil=0;
  G.ctrlRegs('IR').forEach(r=>{ if(r.o!=='IR'){ civ+=0.5; return; } const uf=1-r.unrest/220; civ+=r.civ*uf*(0.8+r.dev*0.06); mil+=r.mil*uf; oil+=r.oil; pop+=r.pop; });
  const sf=Math.max(0,S.sanc-(m.sanc>0?0:0)) * (1+m.sanc);
  const inc={
    civ: civ*0.06*(1+m.econ-0.05*S.sanc),
    oil: oil*0.42*(1+m.oil+S.oilPerm)*(1+S.oilShock)*(1-0.15*sf),
    tax: pop*0.03*(0.5+ir.sat/120),
    trade: Object.keys(S.trade).reduce((a,t)=>a+(S.tags[t]&&S.tags[t].alive?0.5+S.tags[t].p*0.02:0),0),
    puppet: Object.values(S.tags).reduce((a,t)=>a+(t.puppet&&t.alive?t.p*0.06:0),0)
  };
  const exp={
    army: ir.div*0.045+ir.air*0.09+ir.navy*0.12,
    subs: S.laws.subs*pop*0.025*(1+m.subs),
    fdi: S.fdi.reduce((a,f)=>a+f.share,0)
  };
  const ti=Object.values(inc).reduce((a,b)=>a+b,0), te=Object.values(exp).reduce((a,b)=>a+b,0);
  return {inc,exp,ti,te,net:ti-te,civ,mil,oil,pop};
};
G.irPower=()=>{ const ir=S.ir; return 10+ir.div*0.5+ir.air*0.6+ir.navy*0.4+G.ctrlRegs('IR').reduce((a,r)=>a+(r.mil||0)*0.3,0); };
G.natPower=()=>{ const ir=S.ir, e=G.econ(); return Math.round(ir.sup*1.4+e.civ*0.25+e.mil*0.6+ir.div+ir.air*2+ir.navy*2+Object.keys(S.research.done).length*4); };
G.eqRatio=()=>G.clamp(S.ir.equip/Math.max(1,S.ir.div*80),0.25,1);
G.landPower=()=>{ const ir=S.ir; const allies=Object.values(S.tags).reduce((a,t)=>a+((t.ally||t.puppet)&&t.alive?t.p*1.5:0),0); return ir.div*10*G.eqRatio()*ir.morale+allies; };

/* ---------- جنگ ---------- */
G.atWar=t=>S.wars.find(w=>w.e===t);
G.declareWar=function(t,opts){
  opts=opts||{};
  if(G.atWar(t)) return;
  const w={e:t, start:S.t, byUs:!!opts.byUs, aggr:opts.aggr!=null?opts.aggr:(opts.byUs?0.5:1), surprise:opts.surprise||1, fat:0, days:0};
  S.wars.push(w); S.tags[t].rel=Math.min(S.tags[t].rel,-80); S.tags[t].ally=false;
  G.sfx.war();
  G.news((opts.byUs?'ایران به ':'')+S.tags[t].n+(opts.byUs?' اعلان جنگ کرد':' به ایران حمله کرد'),'r');
  if(opts.byUs){ Object.values(S.tags).forEach(o=>{ if(o.id!==t&&o.alive&&o.id!=='IR') o.rel-=4; }); S.ir.sat-=4; }
  else { S.ir.sup+=1.5; }
  G.ui&&G.ui.war&&G.ui.war();
};
G.endWar=function(t,kind){
  const w=G.atWar(t); if(!w) return;
  S.wars=S.wars.filter(x=>x!==w);
  Object.values(S.reg).forEach(r=>{
    if(r.siege&&(r.siege.by===t||(r.siege.by==='IR'&&r.ctrl===t))) r.siege=null;
    if(kind==='white'){ if(r.o==='IR'&&r.ctrl===t) r.ctrl='IR'; if(r.o===t&&r.ctrl==='IR') r.ctrl=t; }
    if(kind==='annex'){ if(r.o===t&&r.ctrl==='IR') r.o='IR_OCC'; if(r.o==='IR'&&r.ctrl===t) r.ctrl='IR'; }
    if(kind==='puppet'){ if(r.o==='IR'&&r.ctrl===t) r.ctrl='IR'; if(r.o===t&&r.ctrl==='IR') r.ctrl=t; }
  });
  Object.values(S.reg).forEach(r=>{ if(r.o==='IR_OCC'){ r.o='IR'; Object.assign(r,{pop:0.5,oil:0,coast:0,dev:1,road:1,civ:0,mil:0,bar:{l:0,a:0,s:0},unrest:45,q:[],gov:G.mkPerson(['local','sec']),rebel:0,sec:0,ter:r.ter||1.2}); } });
  if(kind==='puppet'){ S.tags[t].puppet=true; S.tags[t].rel=60; S.tags[t].inf={pol:90,sec:90,mil:90}; }
  else S.tags[t].rel=Math.max(S.tags[t].rel,-40);
  if(t==='REB'){ S.tags.REB.alive=false; }
  if(kind==='annex' && G.ctrlRegs(t).length===0){ S.tags[t].alive=false; }
  S.focus=null;
  G.news('پایان جنگ با '+S.tags[t].n+' — '+({white:'صلح بدون تغییر مرز',annex:'الحاق مناطق تصرف‌شده',puppet:'دولت همسو تشکیل شد'}[kind]||''),'g');
  G.ui&&G.ui.repaint&&G.ui.repaint(); G.ui&&G.ui.war&&G.ui.war();
};
function enemyLand(w){
  const T=S.tags[w.e];
  if(w.e==='REB') return G.ctrlRegs('REB').length*9+6;
  return T.p*4*(1-w.fat)*w.surprise + Object.values(S.tags).reduce((a,o)=>a+(o.alive&&o.id!==w.e&&S.aiw.some(x=>x.a===o.id&&x.b==='IR')?0:0),0);
}
function frontPairs(w){
  const ours=[], theirs=new Set(), mine=new Set();
  const ir=S.ir;
  Object.values(S.reg).forEach(r=>{
    if(r.ctrl!=='IR') return;
    const R=G.R[r.id];
    R.nb.forEach(n=>{ const o=S.reg[n]; if(o&&o.ctrl===w.e){ ours.push([r.id,n]); theirs.add(n); mine.add(r.id);} });
    if(ir.navy>0 && R.sea) R.sea.forEach(n=>{ const o=S.reg[n]; if(o&&o.ctrl===w.e&&(D.SEA_OK.includes(n)||D.SEA_OK.includes(o.o))){ ours.push([r.id,n,1]); theirs.add(n); mine.add(r.id);} });
  });
  return {pairs:ours, theirs:[...theirs], mine:[...mine]};
}
G.frontPairs=frontPairs;
G.warDay=function(w){
  const ir=S.ir, m=S.mod;
  w.days++;
  if(w.surprise>1) w.surprise=Math.max(1,w.surprise-0.009);
  if(!w.byUs) w.aggr=Math.max(0.3,w.aggr-0.0016);
  w.fat=Math.min(0.6,w.fat+0.00035);
  const fp=frontPairs(w); if(!fp.pairs.length) return;
  const nT=fp.theirs.length, nM=fp.mine.length;
  const airF=1+0.4*ir.air/(ir.air+S.tags[w.e].p*0.35+1);
  const land=G.landPower()*airF;
  const nWars=Math.max(1,S.wars.length);
  const ourAtk=land*(S.stance==='atk'?0.5:0.12)/nWars*(1+m.atk);
  const ourDef=land*(S.stance==='atk'?0.75:1)/nWars*(1+m.def);
  const EL=enemyLand(w);
  const eAtk=EL*w.aggr*0.6, eDef=EL*(1-w.aggr*0.6);
  // حملهٔ ما
  const wts={}; let wsum=0;
  let autoF=null; if(S.stance==='atk'&&!(S.focus&&fp.theirs.includes(S.focus))){ autoF=fp.theirs.slice().sort((a,b)=>((S.reg[b].siege&&S.reg[b].siege.by==='IR'?S.reg[b].siege.p:0)-S.reg[b].ter*10)-((S.reg[a].siege&&S.reg[a].siege.by==='IR'?S.reg[a].siege.p:0)-S.reg[a].ter*10))[0]; }
  fp.theirs.forEach(t=>{ wts[t]=(S.focus===t||autoF===t?3:1); wsum+=wts[t]; });
  let losses=0, wins=0;
  fp.theirs.forEach(t=>{
    const r=S.reg[t];
    const from=fp.pairs.filter(p=>p[1]===t).map(p=>S.reg[p[0]]);
    const sup=Math.max(...from.map(a=>0.85+(a.road||1)*0.06))*(1+m.supply)*(fp.pairs.some(p=>p[1]===t&&!p[2])?1:0.6*(1+m.naval));
    const A=ourAtk*wts[t]/wsum*sup;
    const Dd=eDef/nT*r.ter*1.2+4;
    let dp=2.4*(A/Dd-0.85);
    const s=r.siege&&r.siege.by==='IR'?r.siege:{by:'IR',p:0};
    if(dp>0){ if(s.p>50) dp*=Math.max(0.15,1-(s.p-50)/110); s.p=Math.min(100,s.p+Math.min(dp,6)); r.siege=s; }
    else if(r.siege&&r.siege.by==='IR'){ s.p=Math.max(0,s.p+dp*0.5); if(s.p<=0) r.siege=null; }
    if(S.stance==='atk') losses+=wts[t]/wsum*1.5;
    if(r.siege&&r.siege.by==='IR'&&r.siege.p>=100){ r.ctrl='IR'; r.siege=null; wins++; S.stats.caps++; G.news('تصرف '+G.R[t].n+' از '+S.tags[w.e].n,'g'); G.ui&&G.ui.capture&&G.ui.capture(t,true); if(S.focus===t) S.focus=null; }
  });
  // حملهٔ دشمن
  const tg=fp.mine.slice().sort((a,b)=>(S.reg[b].oil*3+S.reg[b].pop+(S.reg[b].siege&&S.reg[b].siege.by===w.e?S.reg[b].siege.p/10:0))-(S.reg[a].oil*3+S.reg[a].pop+(S.reg[a].siege&&S.reg[a].siege.by===w.e?S.reg[a].siege.p/10:0))).slice(0,1);
  const ew={}; let ews=0; fp.mine.forEach(a=>{ ew[a]=tg.includes(a)?4:1; ews+=ew[a]; });
  fp.mine.forEach(a=>{
    const r=S.reg[a];
    const EA=eAtk*ew[a]/ews;
    const OD=ourDef/nM*(r.ter||1.2)*(S.stance==='def'?1.35:1)+4;
    let dp=2.4*(EA/OD-0.85);
    const s=r.siege&&r.siege.by===w.e?r.siege:{by:w.e,p:0};
    if(dp>0){ if(s.p>50) dp*=Math.max(0.12,1-(s.p-50)/110); s.p=Math.min(100,s.p+Math.min(dp,5)); r.siege=s; losses+=0.6; }
    else if(r.siege&&r.siege.by===w.e){ s.p=Math.max(0,s.p+dp*0.6); if(s.p<=0) r.siege=null; }
    if(r.siege&&r.siege.by===w.e&&r.siege.p>=100){ r.ctrl=w.e; r.siege=null; S.stats.lost++; G.news(G.R[a].n+' به دست '+S.tags[w.e].n+' افتاد','r'); G.ui&&G.ui.capture&&G.ui.capture(a,false); }
  });
  // تلفات
  const nP=fp.pairs.length;
  ir.mp-=0.04*nP+losses*0.12; ir.equip-=0.15*nP+losses*0.3;
  if(ir.mp<0){ ir.mp=0; if(Math.random()<0.25&&ir.div>1) ir.div--; }
  if(ir.equip<0) ir.equip=0;
  ir.morale=G.clamp(ir.morale+wins*0.025-losses*0.0008,0.2,1.2);
  // تسلیم دشمن
  const total=G.regsOf(w.e).length||1, held=G.regsOf(w.e).filter(r=>r.ctrl==='IR').length;
  const cap=D.CAPITAL[w.e]||(G.regsOf(w.e)[0]||{}).id;
  if(w.e!=='REB' && !w.offered && (held/total>=0.6 || (cap&&S.reg[cap]&&S.reg[cap].ctrl==='IR'))){ w.offered=true; G.ui.capitulate(w.e); }
  if(w.e==='REB' && G.ctrlRegs('REB').length===0){ G.endWar('REB','white'); G.news('شورش‌ها پایان یافت','g'); }
};

/* ---------- جنگ‌های هوش مصنوعی ---------- */
G.startAiWar=function(a,b,o){ o=o||{}; if(S.aiw.find(x=>(x.a===a&&x.b===b)||(x.a===b&&x.b===a))) return; S.aiw.push({a,b,m:0,scripted:!!o.scripted,months:o.months||0,revert:!!o.revert}); if(S.day>0) G.news('جنگ میان '+S.tags[a].n+' و '+S.tags[b].n,'r'); };
G.aiMonth=function(){
  S.aiw.slice().forEach(w=>{
    const A=S.tags[w.a],B=S.tags[w.b]; w.m++;
    if(!A||!B||!A.alive||!B.alive){ S.aiw=S.aiw.filter(x=>x!==w); return; }
    if(w.scripted){
      if(w.m>=w.months){ S.aiw=S.aiw.filter(x=>x!==w); if(w.revert) Object.values(S.reg).forEach(r=>{ if(r.o===w.b&&r.ctrl===w.a) r.ctrl=w.b; if(r.o!==w.a&&r.ctrl===w.a&&r.o!=='IR') r.ctrl=r.o; }); G.news('آتش‌بس میان '+A.n+' و '+B.n,'g'); G.ui.repaint(); }
      return;
    }
    const pa=A.p, pb=B.p, ratio=pa/(pa+pb);
    const bRegs=G.ctrlRegs(w.b);
    if(bRegs.length>1){
      if(Math.random()<ratio){ // تصرف یک ناحیه
        const front=bRegs.filter(r=>G.R[r.id].nb.some(n=>S.reg[n]&&S.reg[n].ctrl===w.a));
        const t=front.length?G.pick(front):null;
        if(t){ t.ctrl=w.a; G.news(A.n+' بخشی از '+B.n+' را تصرف کرد'); }
      } else {
        const lost=G.ctrlRegs(w.a).filter(r=>r.o===w.b); if(lost.length){ G.pick(lost).ctrl=w.b; }
      }
    }
    if(w.m>=3 && ratio>0.68 && Math.random()<0.25){
      Object.values(S.reg).forEach(r=>{ if(r.o===w.b&&r.ctrl===w.b) r.ctrl=w.a; });
      S.aiw=S.aiw.filter(x=>x!==w); B.alive=G.ctrlRegs(w.b).length>0;
      G.news(B.n+' به تصرف '+A.n+' درآمد','r'); G.ui.repaint(); return;
    }
    if(w.m>=2 && Math.random()<0.14){ S.aiw=S.aiw.filter(x=>x!==w); G.news('صلح میان '+A.n+' و '+B.n,'g'); }
  });
  if(S.mode==='free'){
    if(Math.random()<0.05){
      const cands=Object.values(S.tags).filter(t=>t.alive&&t.p>=10&&t.id!=='IR'&&!t.puppet);
      const A=G.pick(cands);
      if(A){ const nbT=new Set(); G.ctrlRegs(A.id).forEach(r=>G.R[r.id].nb.forEach(n=>{const o=S.reg[n]; if(o&&o.ctrl!==A.id&&o.ctrl!=='IR'&&S.tags[o.ctrl]&&S.tags[o.ctrl].alive&&!S.tags[o.ctrl].puppet) nbT.add(o.ctrl);}));
        const arr=[...nbT]; if(arr.length) G.startAiWar(A.id,G.pick(arr)); }
    }
    // حمله به ایران
    const irP=G.irPower();
    Object.values(S.tags).forEach(t=>{
      if(!t.alive||t.id==='IR'||G.atWar(t.id)||t.rel>-60||t.p<irP*0.55) return;
      const adj=G.ctrlRegs(t.id).some(r=>G.R[r.id].nb.some(n=>S.reg[n]&&S.reg[n].ctrl==='IR'));
      if(adj && Math.random()<0.03*(S.mod.deter?0.3:1)) G.declareWar(t.id,{aggr:0.9,surprise:1.3});
    });
  }
};

/* ---------- یک روز ---------- */
G.day=function(){
  if(S.over) return;
  const ir=S.ir, m=S.mod;
  S.t+=86400000; S.day++;
  const pj=S.jal; S.jal=G.jal(S.t);
  const newMonth=S.jal[1]!==pj[1];
  const e=G.econ();
  ir.budget+=e.net;
  ir.equip+=e.mil*0.4*(1+m.equip);
  ir.mp+=ir.sup*0.045*[0.5,1,1.8][S.laws.consc];
  ir.pc+=(0.35+ir.sup*0.012)*(1+m.pc);
  // پژوهش
  const rate=0.5*(1+m.research);
  S.research.act.forEach(a=>{ S.research.prog[a]=(S.research.prog[a]||0)+rate; });
  S.research.act.slice().forEach(a=>{ const t=D.TECH.find(x=>x.id===a); if(S.research.prog[a]>=t.c) G.finishTech(a); });
  // ساخت و ساز
  G.irRegs().forEach(r=>{
    if(r.ctrl!=='IR') return;
    const sp=(1+m.build)*(0.85+r.road*0.05);
    r.q.forEach(it=>{ it.p+=sp; });
    const done=r.q.filter(it=>it.p>=it.d); r.q=r.q.filter(it=>it.p<it.d);
    done.forEach(it=>G.finishBuild(r,it));
    // ناآرامی
    let tgt=Math.max(0,(52-ir.sat)*0.9)+(r.dev<=1?8:0)+(S.laws.consc===2?5:0)+(r.hostile||0);
    if(S.wars.length && G.R[r.id].nb.some(n=>S.reg[n]&&S.reg[n].ctrl!=='IR'&&G.atWar(S.reg[n].ctrl))) tgt+=6;
    tgt*=(1+m.unrest); tgt-=r.sec;
    r.unrest=G.clamp(r.unrest+(tgt-r.unrest)*0.02,0,100);
    if(r.sec>0) r.sec=Math.max(0,r.sec-0.15);
    if(r.hostile>0) r.hostile=Math.max(0,r.hostile-0.05);
    if(r.unrest>85) r.rebel++; else r.rebel=Math.max(0,r.rebel-1);
    if(r.rebel>45 && r.id!=='ir-th'){
      r.ctrl='REB'; r.rebel=0; r.unrest=60; S.tags.REB.alive=true;
      G.news('شورشیان کنترل '+G.R[r.id].n+' را به دست گرفتند','r'); G.ui.capture(r.id,false);
      if(!G.atWar('REB')) G.declareWar('REB',{aggr:0.35});
    }
  });
  // آموزش نیرو در پادگان‌ها
  if(S.autoTrain){
    let L=0,A=0,Sx=0; G.ctrlRegs('IR').forEach(r=>{ if(r.bar){L+=r.bar.l;A+=r.bar.a;Sx+=r.bar.s;} });
    S.train.l+=L/140; S.train.a+=A/220; S.train.s+=Sx/320;
    const stock=ir.equip>ir.div*55;
    if(S.train.l>=1&&ir.mp>=10&&stock&&e.net>0.8){ S.train.l-=1; ir.div++; ir.mp-=10; ir.equip-=60; }
    if(S.train.a>=1&&ir.mp>=1&&stock&&ir.equip>=120){ S.train.a-=1; ir.air++; ir.mp-=1; ir.equip-=120; }
    if(S.train.s>=1&&ir.mp>=3&&stock&&ir.equip>=200){ S.train.s-=1; ir.navy++; ir.mp-=3; ir.equip-=200; }
    S.train.l=Math.min(S.train.l,3); S.train.a=Math.min(S.train.a,3); S.train.s=Math.min(S.train.s,3);
  }
  // جنگ‌ها
  S.wars.slice().forEach(w=>G.warDay(w));
  // رضایت و حامیان
  const avgU=G.irRegs().reduce((a,r)=>a+r.unrest,0)/31;
  const offW=S.wars.some(w=>w.byUs&&w.e!=='REB'), defW=S.wars.some(w=>!w.byUs&&w.e!=='REB');
  let tgt=45+(S.laws.subs-1)*5+m.sat+(e.net<0?-8:0)-avgU*0.22-S.sanc*3+(defW?4:0)-(offW?5:0)-(S.laws.consc-1)*3+(ir.budget<0?-10:0)+S.tempSat;
  ir.sat=G.clamp(ir.sat+(tgt-ir.sat)*0.008,0,100);
  if(S.tempSat) S.tempSat*=0.995;
  const supT=S.startSup*(1+m.sup)*(0.6+ir.sat/120)*(1+(defW?0.1:0));
  ir.sup=G.clamp(ir.sup+(supT-ir.sup)*0.003,1,60);
  const baseM=0.62+m.morale+(ir.sat-50)/300;
  ir.morale=G.clamp(ir.morale+(baseM-ir.morale)*0.01,0.2,1.2);
  if(S.oilShock) S.oilShock*=0.994;
  // ماهانه
  if(newMonth) G.month();
  // رویدادها
  G.checkEvents();
  // شکست
  if(S.reg['ir-th'].ctrl!=='IR'){ G.ui.end('lost'); return; }
  if(ir.sat<10&&ir.sup<6) S.lowDays++; else S.lowDays=Math.max(0,S.lowDays-1);
  if(S.lowDays>60){ G.ui.end('collapse'); return; }
  if(S.E.end && G.jcmp(S.jal,S.E.end)>=0 && !S.endShown){ S.endShown=true; G.ui.end('season'); }
};

G.month=function(){
  const ir=S.ir, m=S.mod;
  // روابط
  Object.values(S.tags).forEach(t=>{
    if(!t.alive||t.id==='IR') return;
    if(t.cool>0) t.cool--;
    if(t.b==='W') t.rel+=m.westDrift; if(t.b==='E') t.rel+=m.eastDrift;
    if(m.nbDrift && G.ctrlRegs(t.id).some(r=>G.R[r.id].nb.some(n=>S.reg[n]&&S.reg[n].o==='IR'))) t.rel+=m.nbDrift;
    t.rel=G.clamp(t.rel,-100,100);
    ['pol','sec','mil'].forEach(k=>{ t.inf[k]=G.clamp(t.inf[k]+(t.rel>50?0.6:-1)-(t.puppet?0:0),0,100); });
    // فعالیت ضدامنیتی
    if(t.rel<-50 && t.p>=8 && Math.random()<0.07*(1-m.counter)){
      const r=G.pick(G.ctrlRegs('IR').filter(x=>x.o==='IR')); if(r){ r.hostile=(r.hostile||0)+10; if(!S._sabotThisMonth){ S._sabotThisMonth=1; G.queueRandom('sabot',r.id,t.id); } }
    }
  });
  S._sabotThisMonth=0;
  // سرمایه‌گذاری خارجی
  const fr=Object.values(S.tags).filter(t=>t.alive&&t.p>=8&&t.rel>=35&&t.id!=='IR'&&!G.atWar(t.id));
  if(fr.length && Math.random()<0.16*(1+m.fdi)) G.queueFDI(G.pick(fr).id);
  // نامزدهای کابینه
  S.cands={};
  G.aiMonth();
  // پیشنهاد صلح دشمن
  S.wars.forEach(w=>{ if(w.e!=='REB'&&w.days>120&&!w.peaceAsked&&(w.fat>0.35||G.regsOf(w.e).some(r=>r.ctrl==='IR'))&&Math.random()<0.18){ w.peaceAsked=true; G.ui.peaceOffer(w.e); } });
};

/* ---------- پژوهش ---------- */
G.techState=function(t){
  const R=S.research;
  if(R.done[t.id]) return 'dn';
  if(R.act.includes(t.id)) return 'ac';
  if(t.g && D.TECH.some(x=>x.g===t.g&&x.id!==t.id&&(R.done[x.id]||R.act.includes(x.id)))) return 'ex';
  if(t.y && S.jal[0]<t.y) return 'lk';
  if(t.q){ const ok=t.any?t.q.some(q=>R.done[q]):t.q.every(q=>R.done[q]); if(!ok) return 'lk'; }
  return 'av';
};
G.slots=()=>2+(S.research.done.s1?1:0);
G.startTech=function(id){
  const t=D.TECH.find(x=>x.id===id); if(G.techState(t)!=='av') return false;
  if(S.research.act.length>=G.slots()) return false;
  S.research.act.push(id); return true;
};
G.finishTech=function(id){
  const R=S.research; R.act=R.act.filter(x=>x!==id); R.done[id]=1;
  const t=D.TECH.find(x=>x.id===id);
  if(t.fx) G.applyRel(t.fx);
  G.recalcMods();
  G.news('پژوهش «'+t.n+'» به پایان رسید','g'); G.sfx.ok();
  G.ui&&G.ui.techDone&&G.ui.techDone(t);
};
G.applyRel=function(rel){
  for(const k in rel){
    const v=rel[k];
    if(k==='west'||k==='east'||k==='all'){ Object.values(S.tags).forEach(t=>{ if(t.id==='IR'||!t.alive) return; if(k==='all'||(k==='west'&&t.b==='W')||(k==='east'&&t.b==='E')) t.rel=G.clamp(t.rel+v,-100,100); }); }
    else if(S.tags[k]) S.tags[k].rel=G.clamp(S.tags[k].rel+v,-100,100);
  }
};

/* ---------- ساخت ---------- */
G.BUILD={
  civ:{n:'کارخانهٔ اقتصادی',c:150,d:100},
  mil:{n:'کارخانهٔ نظامی',c:180,d:120},
  road:{n:'توسعهٔ راه و لجستیک',c:110,d:70},
  bl:{n:'پادگان زمینی',c:120,d:60},
  ba:{n:'پادگان هوایی',c:200,d:90},
  bs:{n:'پادگان دریایی',c:220,d:100},
  dev:{n:'پروژهٔ عمرانی',c:170,d:110}
};
G.canBuild=function(r,k){
  const B=G.BUILD[k]; if(!B) return 'نامعتبر';
  if(r.ctrl!=='IR') return 'استان در کنترل نیست';
  if(S.ir.budget<B.c) return 'بودجه کافی نیست';
  if(r.q.length>=3) return 'صف ساخت پر است';
  if(k==='bs'&&!r.coast) return 'استان ساحلی نیست';
  if((k==='civ'||k==='mil')&&r.civ+r.mil+r.q.filter(x=>x.k==='civ'||x.k==='mil').length>=4+r.dev*3) return 'ظرفیت صنعتی استان پر است';
  if(k==='road'&&r.road+r.q.filter(x=>x.k==='road').length>=5) return 'راه در بیشترین سطح است';
  if(k==='dev'&&r.dev+r.q.filter(x=>x.k==='dev').length>=5) return 'توسعه در بیشترین سطح است';
  return null;
};
G.build=function(r,k){ const err=G.canBuild(r,k); if(err) return err; S.ir.budget-=G.BUILD[k].c; r.q.push({k,p:0,d:G.BUILD[k].d*(k==='road'?(1+r.road*0.25):1)}); return null; };
G.finishBuild=function(r,it){
  const k=it.k;
  if(k==='civ') r.civ++; else if(k==='mil') r.mil++; else if(k==='road') r.road++; else if(k==='bl') r.bar.l++; else if(k==='ba') r.bar.a++; else if(k==='bs') r.bar.s++; else if(k==='dev'){ r.dev++; r.unrest=Math.max(0,r.unrest-10); }
  G.news(G.BUILD[k].n+' در '+G.R[r.id].n+' آماده شد');
};

/* ---------- رویدادها ---------- */
G.checkEvents=function(){
  while(S.evi<S.events.length && G.jcmp(S.events[S.evi].d,S.jal)<=0){
    const ev=S.events[S.evi++]; S.evq.push({ev,kind:'story'});
  }
  if(S.day>=S.nextRandom){
    S.nextRandom=S.day+(S.mode==='free'?Math.round(G.rnd(25,55)):Math.round(G.rnd(110,200)));
    G.queueRandom();
  }
  if(S.evq.length && G.ui && !G.ui.modalOpen()) G.ui.showEvent(S.evq.shift());
};
G.queueRandom=function(k,pid,src){
  let pool=D.RANDOM; if(S.mode!=='free'&&!k) pool=pool.filter(x=>x.cat==='nat'||x.cat==='eco'||x.cat==='sci');
  let ev;
  if(k) ev=D.RANDOM.find(x=>x.k===k);
  else { const tot=pool.reduce((a,x)=>a+x.w,0); let r=Math.random()*tot; ev=pool.find(x=>(r-=x.w)<0)||pool[0]; }
  const regs=G.ctrlRegs('IR').filter(x=>x.o==='IR');
  const p=pid||(G.pick(ev.k==='riot'||ev.k==='strike'?regs.slice().sort((a,b)=>b.unrest-a.unrest).slice(0,6):regs)||{}).id;
  S.evq.push({ev,kind:'random',p,src});
};
G.queueFDI=function(t){
  const regs=G.irRegs().filter(r=>r.ctrl==='IR'&&r.dev>=2); const r=G.pick(regs); if(!r) return;
  const n=Math.random()<0.5?2:3; const share=0.25+n*0.12;
  S.evq.push({kind:'custom',ev:{cat:'eco',t:'پیشنهاد سرمایه‌گذاری از '+S.tags[t].n,x:S.tags[t].n+' آماده است '+G.f(n)+' کارخانهٔ اقتصادی در '+G.R[r.id].n+' بسازد. در عوض بخشی از سود سهم آن کشور می‌شود (روزانه '+G.f1(share)+' از بودجه).',
    o:[{t:'پذیرش سرمایه‌گذاری',e:{rel:{[t]:6}},fn:()=>{ r.civ+=n; S.fdi.push({t,share,r:r.id,n}); G.news('سرمایه‌گذاری '+S.tags[t].n+' در '+G.R[r.id].n,'g'); }},{t:'رد پیشنهاد',e:{rel:{[t]:-3}}}]}});
};
G.applyEffects=function(e,ctx){
  if(!e) return; const ir=S.ir; ctx=ctx||{};
  ['budget','mp','pc','div','air','navy','equip'].forEach(k=>{ if(e[k]) ir[k]=Math.max(0,ir[k]+e[k]); });
  if(e.sat){ ir.sat=G.clamp(ir.sat+e.sat,0,100); S.tempSat+=e.sat*0.6; }
  if(e.sup) ir.sup=G.clamp(ir.sup+e.sup,1,60);
  if(e.morale) ir.morale=G.clamp(ir.morale+e.morale,0.2,1.2);
  if(e.rp){ if(S.research.act.length){ S.research.act.forEach(a=>S.research.prog[a]=(S.research.prog[a]||0)+e.rp/S.research.act.length); } else S.research.bank=(S.research.bank||0)+e.rp; }
  if(e.civ){ for(let i=0;i<e.civ;i++){ const r=G.pick(G.irRegs()); r.civ++; } }
  if(e.rel) G.applyRel(e.rel);
  if(e.infl) for(const t in e.infl){ if(S.tags[t]) ['pol','sec','mil'].forEach(k=>S.tags[t].inf[k]=G.clamp(S.tags[t].inf[k]+e.infl[t],0,100)); }
  if(e.sanc) S.sanc=G.clamp(S.sanc+e.sanc,0,3);
  if(e.oilShock) S.oilShock+=e.oilShock;
  if(e.oilPerm) S.oilPerm+=e.oilPerm;
  if(e.law){ const [k,v]=e.law.split(':'); S.laws[k]=+v; }
  if(e.navyLoss) ir.navy=Math.max(0,ir.navy-e.navyLoss);
  if(e.unrestEast) ['ir-sb','ir-kj','ir-kv'].forEach(id=>S.reg[id].unrest=G.clamp(S.reg[id].unrest+e.unrestEast,0,100));
  if(e.prov) for(const id in e.prov){ const r=S.reg[id]; if(!r) continue; const p=e.prov[id]; if(p.dev) r.dev=G.clamp(r.dev+p.dev,1,5); if(p.unrest) r.unrest=G.clamp(r.unrest+p.unrest,0,100); }
  if(ctx.p){ const r=S.reg[ctx.p]; if(r){ if(ctx.pdev) r.dev=G.clamp(r.dev+ctx.pdev,1,5); if(ctx.punrest){ r.unrest=G.clamp(r.unrest+ctx.punrest,0,100); if(ctx.punrest<0) r.sec+=Math.abs(ctx.punrest)*0.5; } } }
};
G.runFx=function(fx){
  if(!fx) return;
  const [k,a,b,c]=fx.split(':');
  const rp=()=>G.ui&&G.ui.repaint&&G.ui.repaint();
  switch(k){
    case 'warIraq': G.declareWar('IQ',{aggr:1,surprise:2.2}); break;
    case 'liberateKz': { const r=S.reg['ir-kz']; if(r.ctrl!=='IR'){ r.ctrl='IR'; G.ui.capture('ir-kz',true);} if(r.siege) r.siege=null; S.ir.morale=Math.min(1.2,S.ir.morale+0.1); rp(); break; }
    case 'offerPeaceIQ': if(Math.random()<0.5) G.endWar('IQ','white'); else G.news('عراق پیشنهاد آتش‌بس را نپذیرفت','r'); break;
    case 'peaceIQ': if(G.atWar('IQ')) G.endWar('IQ','white'); break;
    case 'iraqKuwait': if(S.reg.KW&&S.tags.IQ.alive){ S.reg.KW.ctrl='IQ'; G.news('عراق کویت را اشغال کرد','r'); rp(); } break;
    case 'kuwaitFree': if(S.reg.KW){ S.reg.KW.ctrl='KW'; rp(); } break;
    case 'ussrSplit': Object.values(S.reg).forEach(r=>{ if(r.ctrl==='SU'||r.o==='SU'){ const R=G.R[r.id]; r.o=R.o; r.ctrl=R.o; if(!S.tags[R.o]){ const K=D.TAGS[R.o]||{}; S.tags[R.o]={id:R.o,n:tagName(R.o),c:K.c||hsl2hex(hashHue(R.o),30,40),p:K.p?(K.p[1]||8):6,p0:6,rel:K.r?K.r[1]:10,b:K.b||'N',inf:{pol:0,sec:0,mil:0},alive:true,just:0,cool:0}; } } }); S.tags.SU.alive=false; rp(); G.ui.labels(); break;
    case 'sovietAfghan': G.startAiWar('SU','AF',{scripted:true,months:110}); break;
    case 'sanc1': case 'sanc2': S.sanc=Math.min(3,S.sanc+1); break;
    case 'unsanc': S.sanc=Math.max(0,S.sanc-2); break;
    case 'oilDown': S.oilShock-=0.3; break;
    case 'aiWar': G.startAiWar(a,b,{scripted:true,months:+c||3}); break;
    case 'unrest': if(S.reg[a]) S.reg[a].unrest=G.clamp(S.reg[a].unrest+(+b),0,100); break;
    case 'unrestWide': G.irRegs().forEach(r=>r.unrest=G.clamp(r.unrest+(+a)*(0.5+r.pop/8),0,100)); break;
    case 'isis': if(!S.tags.DA.alive){ S.tags.DA.alive=true; S.tags.DA.p=8; ['iq-ni','iq-an','iq-sd'].forEach(id=>{ if(S.reg[id]&&S.reg[id].ctrl==='IQ') S.reg[id].ctrl='DA'; }); G.startAiWar('IQ','DA',{scripted:true,months:42,revert:true}); rp(); G.ui.labels(); } break;
    case 'pandemic': S.ir.sat-=S.mod.medic?1:4; S.ir.mp*=S.mod.medic?0.97:0.9; break;
    case 'newCabinet': S.cabinet.head=G.mkPerson(D.SLOT_TRAITS.head); G.recalcMods(); break;
    case 'syriaFall': if(S.tags.SY){ S.tags.SY.rel=-20; S.tags.SY.inf={pol:0,sec:0,mil:0}; S.tags.SY.ally=false; S.tags.SY.puppet=false; } break;
    case 'airWar': { const n=S.mod.aa?1:2; for(let i=0;i<n;i++){ const r=G.pick(G.irRegs().filter(x=>x.mil>0)); if(r) r.mil--; } S.ir.air=Math.max(0,S.ir.air-(S.mod.aa?1:3)); G.news('حملات هوایی به تأسیسات نظامی','r'); break; }
    case 'drought': S.tempSat-=S.mod.water?2:6; break;
  }
};
})();
