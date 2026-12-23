/* ایرانشهر ۱.۵ — جنگ و صلح: هشدار پیش از جنگ، هدف جنگ، تصمیم‌های میان جنگ، میز مذاکره، صلحی که می‌ماند، هزینهٔ اشغال و ائتلاف در برابر فاتح (بدون DOM) */
(function(){
const E=window.ENG, D=window.GD, _=E._, REG=E.REG, fa=E.fa; const clamp=_.clamp, rnd=()=>_.rnd();
let S=null; const st=()=>(S=E.S()); const log=(t,c,i)=>_.log(t,c||'mil',i); const alert=(a,b)=>E.onAlert&&E.onAlert(a,b);
const IR=_.IRIDX, jn=()=>_.jnum(E.jdate()), jd=d=>_.jnum(d), pick=a=>a[Math.floor(rnd()*a.length)];
const o2=(t,e,tg,x)=>Object.assign({t,e:e||{},tg},x||{});
const val=x=>1+x.pop*0.3;
const landWars=()=>Object.keys(S.C).filter(t=>S.C[t].st==='war'&&t!=='REB'&&t!=='ISIS'&&!S.C[t].noLand);
const yearly=()=>Math.max(1,S.stat.spend*365);

/* ───────── ۱. تدارکات: هر دو طرف با دور شدن از خاک خود کند می‌شوند ───────── */
let DC={}, DCd=-1;
function depth(r,tag){ if(DCd!==Math.floor(S.day/30)){ DC={}; DCd=Math.floor(S.day/30); } const k=r+tag; if(DC[k]!=null) return DC[k]; if(S.R[r].o===tag) return DC[k]=0; let b=1e9; for(let i=0;i<S.R.length;i++){ if(S.R[i].o===tag){ const d=E.dist(i,r); if(d<b) b=d; } } return DC[k]=b; }
const MARSH=/بصره|میسان|العماره|ذی‌قار|ناصریه/;
const tm0=E.tm; E.tm=function(u,role){ st(); let v=tm0(u,role); if(u.k!=='div'||role==='s') return v;
  if(role==='a'){ const d=depth(u.r,u.o); if(d>0) v*=clamp(1-(d-60)/620,0.42,1);
    if(u.atk>=0){ const m=E.jdate()[1]; const g=REG[u.atk]; if(m>=10&&g.lat>33.5&&S.R[u.atk].ter>1.15) v*=0.8; if(MARSH.test(g.n)) v*=0.72; } }
  if(u.o!==S.me) v*=E.hard?E.hard().q:1; return v; };
E.supply=u=>{ st(); return clamp(1-(depth(u.r,u.o)-60)/620,0.42,1); };

/* ───────── ۲. پیش از جنگ ۱۳۵۹: سه راه ───────── */
function warnEv(){ return {t:'بوی جنگ در غرب', cat:'mil', big:1, x:'لشکرهای عراق کنار اروند و قصرشیرین چادر زده‌اند. فرماندهان می‌گویند تا پاییز وقت داری.', o:[
  {t:'استحکامات و لشکر به غرب',e:{cash:-1.6,sat:-1},tg:'arms',fx2:'xw:fort',note:'پنج استان غربی سنگر می‌گیرند و غافلگیری دشمن کم می‌شود'},
  {t:'آخرین تلاش دیپلماتیک',e:{pp:-30,sup:-2},tg:'deal',fx2:'xw:talk',note:'شاید جنگ چند ماه عقب بیفتد؛ شاید هم نه'},
  {t:'این هم یک مانور است',e:{sat:2},tg:'quiet',fx2:'xw:none',note:'هزینه‌ای ندارد، اگر درست حدس زده باشی'}]}; }
const WESTP=['خوزستان','ایلام','کرمانشاه','کردستان','آذربایجان غربی'];
/* ───────── ۳. هدف جنگ ───────── */
function aimEv(t){ const n=E.name(t); return {t:'هدف جنگ با '+n+' چیست؟', cat:'mil', x:'سربازها و جهان می‌پرسند برای چه می‌جنگی. جواب تو، هم روحیهٔ جنگ را می‌سازد و هم صلحش را.', o:[
  {t:'گرفتن خاک',e:{sup:2},tg:'arms',fx2:'xw:aim:'+t+':land',note:'الحاق در صلح آسان‌تر؛ نگرانی همسایه‌ها دو برابر'},
  {t:'تغییر دولت آن کشور',e:{pp:-15},tg:'reach',fx2:'xw:aim:'+t+':gov',note:'دولت همسو با نیمی از خاک هم ممکن است؛ مردمش سخت‌تر می‌جنگند'},
  {t:'تنبیه و غرامت',e:{sat:1},tg:'resist',fx2:'xw:aim:'+t+':pun',note:'جهان کمتر نگران می‌شود و غرامت آسان‌تر؛ الحاق تقریباً ناممکن'}]}; }

/* ───────── ۴. تصمیم‌های میان جنگ ───────── */
const W=[
 {k:'med',t:'میانجی در راه است',x:'یک کشور بی‌طرف پیشنهاد آتش‌بس یک‌ماهه داده تا مجروح‌ها جابه‌جا شوند.',o:t=>[{t:'آتش‌بس انسانی',e:{sat:3,morale:0.15},tg:'deal',fx2:'xw:truce:'+t,note:'هر دو طرف نیرو تازه می‌کنند و راه مذاکره نرم‌تر می‌شود'},{t:'فقط با پس دادن خاک',e:{pp:-10},tg:'resist',fx2:'xw:press:'+t,note:'خستگی دشمن بیشتر، خستگی ما هم'}]},
 {k:'city',t:'موشک روی شهرها',x:'موشک‌های دشمن حالا به شهرها می‌خورد. مردم جواب می‌خواهند.',on:t=>S.C[t].msls>0,o:t=>[{t:'جواب به شهرهای دشمن',e:{sup:3,msl:-12},tg:'arms',fx2:'xw:city:'+t,note:'دشمن خسته‌تر، ولی جنگ شهرها بالا می‌گیرد'},{t:'فقط هدف نظامی',e:{msl:-6,pp:10},tg:'deal',fx2:'xw:hit:'+t,note:'جهان با ما همدل‌تر'},{t:'پناهگاه و تخلیه',e:{cash:-1.2,sat:1},tg:'bread',note:'تلفات کمتر'}]},
 {k:'ammo',t:'انبار مهمات خالی می‌شود',x:'توپخانه جیره‌بندی شده است. دلالی در بندر، مهمات دارد؛ گران و بی‌سند.',o:t=>[{t:'بخر',e:{cash:-1.8,eq:1800},tg:'arms',note:'فوری می‌رسد'},{t:'کارخانه‌ها را سه‌شیفته کن',e:{sat:-3,eq:900},tg:'build',fx2:'xw:prod',note:'تولید سلاح ‎+۲۰٪ تا یک سال'},{t:'صرفه‌جویی در جبهه',e:{eq:200},tg:'save',fx2:'xw:slow',note:'حمله ‎−۱۰٪ تا شش ماه'}]},
 {k:'tired',t:'نامه‌هایی از جبهه',x:'سربازی نوشته: «نه می‌ترسم، نه پشیمانم؛ فقط خسته‌ام.» نامه‌اش در همه‌جا خوانده می‌شود.',on:t=>S.day-S.C[t].warStart>300,o:t=>[{t:'چرخش یگان‌ها و مرخصی',e:{sat:3,morale:0.2,mp:-20},tg:'bread',note:'خط مقدم چند هفته نازک‌تر'},{t:'فراخوان نیروی تازه',e:{mp:60,sat:-4},tg:'firm',note:'نیرو می‌رسد، خانه‌ها خالی‌تر'},{t:'روایت قهرمان‌ها',e:{sup:4,sat:-1},tg:'resist',note:'حامیان گرم‌تر'}]},
 {k:'pow',t:'هزاران اسیر',x:'اردوگاه‌های اسیران پر شده است. غذا و پزشک کم است.',o:t=>[{t:'مبادلهٔ اسیران',e:{mp:25,sat:4},tg:'deal',fx2:'xw:soft:'+t,note:'نیروهای خودمان هم برمی‌گردند'},{t:'رفتار خوب و نمایش به جهان',e:{cash:-0.4,rel:{all:3}},tg:'open',note:'همدلی جهان'},{t:'کار اجباری در راه‌سازی',e:{rel:{all:-4},cash:0.5},tg:'firm',note:'جهان خشمگین می‌شود'}]},
 {k:'arms',t:'فروشندهٔ سلاح به دو طرف',x:'یک قدرت بزرگ به هر دو طرف سلاح می‌فروشد و می‌پرسد مشتری بهتر کیست.',o:t=>[{t:'پول بیشتر از دشمن',e:{cash:-2.4,eq:1200},tg:'arms',fx2:'xw:cut:'+t,note:'تقویت دشمن شش ماه قطع می‌شود'},{t:'افشا کن',e:{sup:2,rel:{west:-4}},tg:'resist',note:'رابطه با غرب بدتر'},{t:'بی‌جواب بگذار',e:{},tg:'quiet',fx2:'xw:aid:'+t,note:'دشمن قوی‌تر می‌شود'}]},
 {k:'winter',t:'زمستان زودتر رسید',x:'گردنه‌ها بسته شده و کامیون‌ها در گل مانده‌اند. دشمن هم همین وضع را دارد.',on:()=>[9,10,11].includes(E.jdate()[1]),o:t=>[{t:'خط را نگه دار تا بهار',e:{morale:0.15},tg:'save',fx2:'xw:slow',note:'حمله ‎−۱۰٪ تا شش ماه، روحیه بهتر'},{t:'حملهٔ غافلگیرکننده در برف',e:{mp:-25,morale:0.05},tg:'arms',fx2:'xw:snow:'+t,note:'نیمی شانس: دشمن سنگین آسیب می‌بیند یا ما'}]},
 {k:'jihad',t:'مهندس‌های داوطلب',x:'گروهی از مهندس‌ها آمده‌اند پل بسازند و خاکریز بزنند.',o:t=>[{t:'همه به جبهه',e:{sup:2},tg:'arms',fx2:'xw:dig',note:'استان‌های مرزی سنگر تازه می‌گیرند'},{t:'اول شهرهای ویران',e:{sat:3,cash:-0.4},tg:'build',fx2:'xw:heal',note:'خرابی‌ها زودتر ترمیم می‌شود'}]},
 {k:'peaceq',t:'صدای «بس است»',x:'مادرها جلوی مجلس نشسته‌اند. می‌گویند این جنگ پایان می‌خواهد.',on:t=>S.day-S.C[t].warStart>500,o:t=>[{t:'مذاکره را شروع کن',e:{sat:3,sup:-2},tg:'deal',fx2:'xw:open:'+t,note:'میز مذاکره باز می‌شود و دشمن نرم‌تر است'},{t:'تا پیروزی',e:{sup:4,sat:-5},tg:'resist',fx2:'xw:press:'+t,note:'روحیهٔ حمله بیشتر تا یک سال'}]}];
function warEv(){ const L=landWars().filter(t=>S.day-S.C[t].warStart>70); if(!L.length){ S.wevT=0; return null; } if(!S.wevT) S.wevT=S.day+20; if(S.day<S.wevT) return null; S.wevT=S.day+120+Math.floor(rnd()*80);
  const t=L.sort((a,b)=>S.C[b].pow-S.C[a].pow)[0]; S.wcd=S.wcd||{}; const C=W.filter(e=>(S.wcd[e.k]||-1)<S.day&&(!e.on||e.on(t))); if(!C.length) return null; const e=pick(C); S.wcd[e.k]=S.day+700; return {t:e.t,cat:'mil',x:e.x+' (جنگ با '+E.name(t)+')',o:e.o(t)}; }
const tmpM=(k,m,days)=>{ S.xm['w_'+k]=m; (S.tmpX=S.tmpX||[]).push({k:'w_'+k,u:S.day+days}); };
const fx3=E.fxExt;
E.fxExt=function(k,a,b,c){ st();
  if(k==='xpeace'||k==='xpeaceA'){ const C=S.C[a]; if(!C||C.st!=='war') return; if(k==='xpeaceA') settle(a,{land:'annex',pay:0}); else evPeace(a); return; }
  if(k!=='xw') return fx3(k,a,b,c); const C=S.C[b];
  switch(a){
   case 'fort': WESTP.forEach(n=>{ const x=S.R[IR[n]]; if(x) x.fort+=2; }); for(let q=0;q<3;q++){ const u=_.addUnit('div',S.me,IR[WESTP[q]],85); u.tpl='inf'; u.eqf=0.8; } S.wpre='fort'; break;
   case 'talk': S.wpre='talk'; if(rnd()<0.5) S.wDelay=1; break;
   case 'none': S.wpre='none'; break;
   case 'aim': if(C){ C.aim=c; if(c==='land') S.agg=clamp((S.agg||0)+6,0,100); if(c==='gov') C.pow*=1.08; if(c==='pun') S.agg=clamp((S.agg||0)-2,0,100); } break;
   case 'truce': if(C){ C.weary=(C.weary||0)+8; C.soft=(C.soft||0)+1.5; S.U.forEach(u=>{ if(u.o===b) u.org=100; }); S.weary=Math.max(0,S.weary-3); } break;
   case 'press': if(C) C.weary=(C.weary||0)+6; S.weary=Math.min(20,S.weary+1.5); tmpM('press',{atk:0.08},365); break;
   case 'city': if(C){ C.weary=(C.weary||0)+12; C.pow*=0.97; S.satAdj-=2; } break;
   case 'hit': if(C) C.pow*=0.95; _.relSpec({all:1}); break;
   case 'prod': tmpM('prod',{eqp:0.2},365); break;
   case 'slow': tmpM('slow',{atk:-0.1,recover:0.2},180); break;
   case 'soft': if(C) C.soft=(C.soft||0)+1; break;
   case 'cut': if(C) C.cutT=S.day+180; break;
   case 'aid': if(C){ C.pow+=4; C.pow0+=4; } break;
   case 'snow': if(C){ if(rnd()<0.5){ S.U.forEach(u=>{ if(u.o===b){ u.str*=0.82; u.org*=0.6; } }); alert('ضربه در برف','دشمن غافلگیر شد و خط‌هایش به هم ریخت.'); } else { S.U.forEach(u=>{ if(u.o===S.me&&u.k==='div'&&S.R[u.r].nbW!==0){ u.str*=0.9; u.org*=0.6; } }); alert('حمله در گل ماند','یگان‌ها پیش از رسیدن به خط دشمن از نفس افتادند.'); } } break;
   case 'dig': S.R.forEach((x,i)=>{ if(x.c===S.me&&REG[i].nb.some(j=>E.enemy(S.R[j].c))) x.fort+=1; }); break;
   case 'heal': S.R.forEach(x=>{ if(x.c===S.me) x.dmg*=0.6; }); break;
   case 'open': if(C) C.soft=(C.soft||0)+1.5; E.onNeg&&E.onNeg(b); break;
   case 'neg': E.onNeg&&E.onNeg(b); break;
   case 'rev': if(c==='ready'){ S.revR=1; WESTP.forEach(n=>{ const x=S.R[IR[n]]; if(x) x.fort+=1; }); } if(c==='pay'){ const T=(S.treaty||{})[b]; if(T){ T.g=Math.max(0,T.g-3); } } break;
   case 'coal': if(c==='back'){ S.agg=clamp((S.agg||0)-25,0,100); } if(c==='stand'){ S.coalF=1; } break;
  } };

/* ───────── ۵. میز مذاکره ───────── */
// خواسته‌ها: land = back مرز پیشین | line خط فعلی | annex الحاق | cede واگذاری | puppet دولت همسو ؛ pay از ‎−۲ (می‌دهیم) تا ‎+۲ (می‌گیریم) ؛ x = none | demil | pact
E.negInfo=function(t){ st(); const c=S.C[t]; if(!c||c.st!=='war') return null; let a=0,b=0,na=0,nb=0,tot=0; S.R.forEach(x=>{ if(x.o===t){ tot++; if(x.c===S.me){ a+=val(x); na++; } } if(x.o===S.me&&x.c===t){ b+=val(x); nb++; } });
  const days=S.day-c.warStart; const F=(c.weary||0)*0.07+(c.pow0-c.pow)*0.12+days/550-(c.pow/Math.max(1,c.pow0))*0.8+(c.soft||0)-S.weary*0.12-(S.stat.sat<25?1:0);
  return {t,a,b,na,nb,tot,F,days,air:!!c.noLand,aim:c.aim||'',cd:Math.max(0,(c.negT||0)-S.day)}; };
E.negCan=function(t,land){ const I=E.negInfo(t); if(!I) return 'جنگی در کار نیست'; if(I.air&&land!=='back') return 'در جنگ هوایی خاکی جابه‌جا نشده'; if(land==='annex'&&!I.na) return 'خاکی از او نگرفته‌ای'; if(land==='cede'&&!I.nb) return 'خاکی از ما دست او نیست'; if(land==='line'&&!I.na&&!I.nb) return 'خط با مرز یکی است'; if(land==='puppet'&&I.na<I.tot*(I.aim==='gov'?0.4:0.55)) return 'دست‌کم '+fa(I.aim==='gov'?40:55)+'٪ خاکش لازم است'; return null; };
E.negP=function(t,q){ const I=E.negInfo(t); if(!I||E.negCan(t,q.land)) return 0; let v=I.F-1.2;
  if(q.land==='back') v+=I.a*0.9-I.b*0.75; if(q.land==='line') v+=I.b*0.35-I.a*0.3; if(q.land==='annex') v+=-I.b*0.75-I.a*(I.aim==='land'?0.3:I.aim==='pun'?0.8:0.45); if(q.land==='cede') v+=I.b*0.9+I.a*0.9+2; if(q.land==='puppet') v+=-1+I.F*0.3-(I.aim==='gov'?0:2);
  v-=q.pay*(q.pay>0?(I.aim==='pun'?1.1:1.9):2.1); if(q.x==='demil') v-=1.2; if(q.x==='pact') v+=0.4; return clamp(1/(1+Math.exp(-v*0.95)),0.02,0.97); };
E.negBest=t=>{ const L=['back','line','annex','cede','puppet'].filter(l=>!E.negCan(t,l)); return L; };
E.offer=function(t,q){ st(); const c=S.C[t]; if(!c||c.st!=='war') return 'در جنگ نیستی'; if(t==='REB'||t==='ISIS') return 'با این گروه صلح ممکن نیست؛ باید شکستش دهی'; const n=E.negCan(t,q.land); if(n) return n; if(S.day-c.warStart<45) return 'هنوز زود است؛ دست‌کم ۴۵ روز از جنگ بگذرد'; if((c.negT||0)>S.day) return E.name(t)+' '+fa(c.negT-S.day)+' روز دیگر پای میز می‌آید'; if(S.pp<15) return 'قدرت سیاسی کافی نیست (۱۵)';
  S.pp-=15; const p=E.negP(t,q); if(rnd()<p){ settle(t,q); return null; } c.negT=S.day+40; c.soft=(c.soft||0)+0.5; log(E.name(t)+' پیشنهاد صلح را رد کرد','int'); return E.name(t)+' نپذیرفت؛ ۴۰ روز دیگر می‌توانی دوباره پیشنهاد بدهی'; };
const ew=E.endWar;
function settle(t,q){ const c=S.C[t]; const mineH=[],his=[]; S.R.forEach((x,i)=>{ if(x.o===t&&x.c===S.me) mineH.push(i); if(x.o===S.me&&x.c===t) his.push(i); }); const days=S.day-c.warStart, I=E.negInfo(t)||{a:0,b:0}, nl=c.noLand;
  ew(t,q.land==='annex'?'annex':q.land==='puppet'?'puppet':'white',true);
  if(q.land==='line'){ mineH.forEach(i=>{ S.R[i].c=S.me; S.R[i].un=Math.max(S.R[i].un,50); }); his.forEach(i=>{ S.R[i].c=t; }); }
  if(q.land==='cede') his.forEach(i=>{ S.R[i].o=t; S.R[i].c=t; });
  S._reach={}; const M=yearly()*0.012; if(q.pay) (S.rep=S.rep||[]).push({t,m:Math.round(M*q.pay*(q.pay>0?0.8:1)),u:S.day+365*4});
  if(q.x==='demil'){ c.pow0*=0.85; c.pow=Math.min(c.pow,c.pow0); }
  S.treaty=S.treaty||{}; const hard=(q.land==='annex'?2+mineH.length*0.4:q.land==='line'?1.5:0)+(q.pay>0?q.pay:0)+(q.x==='demil'?1:0)-(q.x==='pact'?1.5:0)-(q.pay<0?1:0);
  if(!nl) S.treaty[t]={k:q.land,d:S.day,pay:q.pay||0,x:q.x||'none',g:Math.max(0,hard),n:q.land==='annex'?mineH.length:0,at:S.day+(q.x==='pact'?1300:760)+Math.floor(rnd()*400)};
  if(q.land==='annex') S.agg=clamp((S.agg||0)+mineH.length*(c.aim==='land'?4:3)+3,0,100); if(q.land==='puppet') S.agg=clamp((S.agg||0)+10,0,100);
  const out={back:['مرزها همان مرزهای پیش از جنگ شد',nl?1:3],line:['سلاح‌ها در خط فعلی خاموش شد',his.length?-3:2],annex:['خاک تازه به ایران پیوست',3],cede:['بخشی از خاک واگذار شد',-9],puppet:['دولتی همسو در '+E.name(t)+' سر کار آمد',3]}[q.land];
  S.satAdj+=out[1]+(days>700?3:0); S.supAdj+=q.land==='cede'?-8:q.land==='annex'?4:0; c.aim=''; c.soft=0; c.mine=0; c.wK=null;
  (S.peaceL=S.peaceL||[]).push({t,k:q.land,j:E.jdate().slice(0,2),days,n:mineH.length,m:his.length}); log('صلح با '+E.name(t)+': '+out[0]+(q.pay>0?'؛ غرامت می‌گیریم':q.pay<0?'؛ غرامت می‌دهیم':''),'int'); alert('صلح با '+E.name(t),out[0]+'.'); E.recalc(); E.onMapChange&&E.onMapChange(); }
E.settle=(t,q)=>{ st(); settle(t,q); };
E.evPeace=1;
function evPeace(t){ // صلحی که با رویداد یا پیشنهاد دشمن می‌آید: خاک مجانی و یک‌جا برنمی‌گردد
  const his=S.R.map((x,i)=>i).filter(i=>S.R[i].o===S.me&&S.R[i].c===t); if(his.length<=1){ settle(t,{land:'back',pay:0}); return; }
  his.sort((a,b)=>S.R[a].pop-S.R[b].pop); const now=his.slice(0,Math.ceil(his.length/3)), later=his.slice(now.length); settle(t,{land:'line',pay:0}); now.forEach(i=>S.R[i].c=S.me); later.forEach((i,k)=>{ (S.wd=S.wd||[]).push({t,i,at:S.day+150+k*110}); });
  log(E.name(t)+' پذیرفت مرحله‌به‌مرحله عقب بنشیند؛ '+fa(later.length)+' منطقه هنوز در دست اوست','int'); alert('عقب‌نشینی مرحله‌ای',fa(now.length)+' منطقه برگشت و '+fa(later.length)+' منطقه طی ماه‌های بعد. ارتش ضعیف، عقب‌نشینی را متوقف می‌کند.'); E.onMapChange&&E.onMapChange(); }
const pc0=E.peace; E.peace=function(t,k){ st(); const c=S.C[t]; if(!c||c.st!=='war') return 'در جنگ نیستی'; return E.offer(t,{land:{white:'back',annex:'annex',puppet:'puppet'}[k]||'back',pay:0,x:'none'}); };
E.peaceOfferEv=function(t){ st(); const I=E.negInfo(t); if(!I) return null; const n=E.name(t); const O=[{t:I.nb>1?'پذیرش، با عقب‌نشینی مرحله‌ای':'پذیرش و بازگشت به مرزها',e:{sat:3},tg:'deal',fx2:'xpeace:'+t,note:I.nb>1?'یک‌سوم خاک همین حالا، بقیه طی ماه‌ها':I.na?'خاکی که گرفته‌ای پس می‌رود':'جنگ تمام می‌شود'}]; if(I.na&&E.negP(t,{land:'annex',pay:0})>0.4) O.push({t:'فقط با الحاق خاک گرفته‌شده',e:{sup:2},tg:'arms',fx2:'xpeaceA:'+t,note:'همسایه‌ها نگران می‌شوند و خاک تازه ناآرام است'});
  O.push({t:'خودم سر میز می‌نشینم',e:{pp:-5},tg:null,fx2:'xw:neg:'+t,note:'خاک، غرامت و شرط را خودت می‌چینی'},{t:'جنگ ادامه دارد',e:{sup:1},tg:'resist',note:'دشمن فرصت بازسازی پیدا می‌کند'}); return {t:n+' صلح می‌خواهد',cat:'int',x:'فرستادهٔ '+n+' می‌گوید هر دو طرف خسته‌اند. '+(I.nb?fa(I.nb)+' منطقهٔ ما دست اوست. ':'')+(I.na?fa(I.na)+' منطقهٔ او دست ماست. ':'')+'جواب تو؟',o:O}; };

/* ───────── ۶. صلحی که می‌ماند: غرامت، عقب‌نشینی، انتقام یا دوستی ───────── */
function treatyDay(){ if((S.wd||[]).length) S.wd=S.wd.filter(w=>{ if(w.at>S.day) return true; const x=S.R[w.i]; if(x.o!==S.me||x.c!==w.t) return false; const ar=S.U.filter(u=>u.o===S.me&&u.k==='div').length; if(ar<10&&!(S.C[w.t]&&S.C[w.t].dead)){ w.at=S.day+180; if(!w.s){ w.s=1; log(E.name(w.t)+' عقب‌نشینی از '+REG[w.i].n+' را متوقف کرد؛ ارتش ما کم‌شمار است','int'); } return true; } x.c=S.me; log(REG[w.i].n+' پس گرفته شد','int',w.i); E.onMapChange&&E.onMapChange(); return false; });
  if(S.day%10) return null; const T=S.treaty||{}; for(const t in T){ const q=T[t], c=S.C[t]; if(q.e||q.at>S.day||!c||c.dead||c.st==='war') continue; q.e=1; const n=E.name(t);
    if(q.g>=2.2){ const strong=S.U.filter(u=>u.o===S.me&&u.k==='div').length*3>c.pow; return {t:n+' صلح تو را فراموش نکرده',cat:'mil',big:1,x:'نسل تازهٔ افسران '+n+' با نقشهٔ خاک ازدست‌رفته بزرگ شده است. جاسوس‌ها از آماده‌باش خبر می‌دهند.',o:[{t:'سبک کردن شرط‌های صلح',e:{sup:-3,sat:1},tg:'deal',fx2:'xw:rev:'+t+':pay',note:'کینه کم می‌شود'+(q.pay>0?' و غرامت قطع':'')},{t:'آماده‌باش در مرز',e:{cash:-1,sat:-1},tg:'arms',fx2:'xw:rev:'+t+':ready',note:strong?'احتمال حمله کم است':'شاید کافی نباشد'},{t:'جدی نگیر',e:{},tg:'quiet',note:'خطر حملهٔ دوباره'}]}; }
    if(q.g<=0.5){ c.rel=clamp(c.rel+25,-100,100); return {t:'دشمن دیروز، بازرگان امروز',cat:'int',x:'صلحی که با '+n+' بستی دو طرف را سر پا نگه داشت. حالا هیئتی آمده و بازار مشترک مرزی می‌خواهد.',o:[o2('بازار مشترک',{sat:2,cash:0.8},'deal'),o2('فقط رابطهٔ عادی',{pp:10,sup:1},'save')]}; } }
  return null; }
function treatyMonth(){ (S.rep||[]).forEach(r=>{ if(r.u<=S.day||!S.C[r.t]) return; if(S.C[r.t].st==='war'||S.C[r.t].dead){ r.u=0; return; } const T=(S.treaty||{})[r.t]; if(r.m>0&&T&&T.g===0&&T.e){ r.u=0; return; } S.cash+=r.m/12; }); if(S.rep) S.rep=S.rep.filter(r=>r.u>S.day);
  for(const t in (S.treaty||{})){ const q=S.treaty[t], c=S.C[t]; if(!c||c.dead||c.st==='war'||!q.e||q.r||q.g<2.2) continue; if(S.day-q.at<90) continue; q.r=1; const nd=S.U.filter(u=>u.o===S.me&&u.k==='div').length; const p=clamp(0.25+q.g*0.09+(c.pow-nd*2)*0.012-(S.revR?0.25:0),0.05,0.85); S.revR=0; if(rnd()<p){ c.pow=Math.max(c.pow,c.pow0); log(E.name(t)+' پیمان صلح را پاره کرد','mil'); E.declareWar(t,S.me); } else log('آماده‌باش '+E.name(t)+' به جنگ نرسید','int'); } }

/* ───────── ۷. جنگ ایران و عراق حد وسط دارد ───────── */
const wq=()=>S.C.IRQ&&S.C.IRQ.st==='war'&&!S.C.IRQ.noLand;
function iraqMonth(){ let his=0,ours=0; const L=landWars(); L.forEach(t=>S.R.forEach(x=>{ if(x.o===S.me&&x.c===t) his++; if(x.o===t&&x.c===S.me) ours++; }));
  // خانه‌به‌خانه: هرچه خاک بیشتری اشغال شود، دفاع سخت‌تر
  if(his>0) S.xm.home={def:Math.min(0.9,0.09*his),morale:Math.min(0.25,0.03*his)}; else delete S.xm.home; if(his>=4&&!S.homeL){ S.homeL=1; log('شهرهای اشغالی مقاومت می‌کنند و داوطلب‌ها به جبهه می‌آیند','mil'); alert('مقاومت مردمی','دفاع در خاک خودی قوی‌تر شده است.'); }
  if(his>=6&&S.day%60<31){ const own=S.R.map((x,i)=>i).filter(i=>S.R[i].c===S.me&&REG[i].nb.some(j=>E.enemy(S.R[j].c))); if(own.length){ const u=_.addUnit('div',S.me,pick(own),60); u.tpl='inf'; u.eqf=0.5; S.mp=Math.max(0,S.mp-5); } }
  if(S.era==='e57'&&wq()){ const c=S.C.IRQ, q=S.R.filter(x=>x.o==='IRQ'&&x.c===S.me).length, cut=(c.cutT||0)>S.day;
    if(q>=1&&!cut){ c.pow0=Math.min(92,c.pow0+1.1+q*0.5); c.pow=Math.min(c.pow0,c.pow+2.2+q*0.7); if(!S.aidL){ S.aidL=1; log('پول و سلاح خارجی به عراق سرازیر شد','int'); alert('پشتیبانی خارجی از عراق','با ورود جنگ به خاک عراق، قدرت‌ها و همسایه‌ها به بغداد پول و سلاح می‌دهند. پیشروی گران‌تر می‌شود.'); }
      const fr=S.R.map((x,i)=>i).filter(i=>S.R[i].c==='IRQ'&&REG[i].nb.some(j=>S.R[j].c===S.me)); const have=S.U.filter(u=>u.o==='IRQ'&&u.k==='div').length; for(let k=0;k<1+Math.floor(q/2)&&fr.length&&have+k<34;k++){ const u=_.addUnit('div','IRQ',pick(fr),100); u.q=0.95+q*0.03; } fr.forEach(i=>{ if(S.R[i].fort<4&&rnd()<0.35) S.R[i].fort+=1; }); } } }
// پیش از آغاز رویداد حملهٔ عراق
const ex4=E.extEvents; E.extEvents=function(){ st(); if(S.over) return false;
  if(S.era==='e57'&&!S.wWarn&&jn()>=jd([1359,3,10])&&jn()<jd([1359,6,31])&&S.C.IRQ&&!E.evGone({cs:['IRQ']})){ S.wWarn=1; E.pendingEvent={ev:warnEv(),hist:0}; return true; }
  if(S.wDelay===1&&S.era==='e57'){ const k=D.EVENTS.e57.findIndex(e=>e.fx==='warIraq'); if(!S.evDone[k]&&jn()>=jd([1359,6,31])){ if(jn()<jd([1360,1,20])) S.evDone[k]=2; else { S.wDelay=2; S.evDone[k]=0; } if(S.evDone[k]===2&&!S.wDl){ S.wDl=1; log('گفت‌وگوی مرزی، حملهٔ عراق را عقب انداخت','int'); } } if(S.evDone[k]===2&&jn()>=jd([1360,1,20])){ S.wDelay=2; S.evDone[k]=0; } }
  const w=warEv(); if(w){ E.pendingEvent={ev:w,hist:0}; return true; }
  return ex4(); };
/* ───────── ۸. خاک گرفتن هزینه دارد: پادگان، شورش، نگرانی همسایه‌ها، ائتلاف ───────── */
const occL=()=>S.R.map((x,i)=>i).filter(i=>S.R[i].c===S.me&&REG[i].o0!=='IRN');
E.occNeed=()=>{ st(); return Math.ceil(occL().length*0.6); };
E.occHave=()=>{ st(); const s=new Set(occL()); return S.U.filter(u=>u.o===S.me&&u.k==='div'&&s.has(u.r)).length; };
function occMonth(){ const L=occL(); if(!L.length){ delete S.xm.occ; return; } const need=E.occNeed(), have=E.occHave(), sh=clamp(1-have/Math.max(1,need),0,1), soft=(S.occS||0)>S.day?0.5:1; S.xm.occ={spend:Math.min(0.25,L.length*0.006),sat:-Math.min(8,L.length*0.18)*soft}; let lost=0;
  L.forEach(i=>{ const x=S.R[i]; const g=S.U.some(u=>u.o===S.me&&u.k==='div'&&u.r===i); x.un=clamp(x.un+(g?-3:4+sh*6)*soft,0,100); if(!g&&x.un>70&&rnd()<0.05+sh*0.09){ E.rebellion(i); lost++; } });
  if(sh>0.4&&(S.occW||0)<S.day){ S.occW=S.day+240; alert('پادگان کم است','برای نگه داشتن '+fa(L.length)+' منطقهٔ گرفته‌شده '+fa(need)+' لشکر در همان خاک لازم است؛ '+fa(have)+' داری. شورش نزدیک است.'); } }
function aggMonth(){ S.agg=clamp((S.agg||0)-0.55,0,100); const a=S.agg; if(a>12) for(const t of E.neighbors(S.me)){ const c=S.C[t]; if(c&&c.st!=='war'&&c.st!=='ally') _.relAdd(t,-a/28); }
  if(a>=38&&!(S.aggS>S.day)&&S.sanc<3){ S.aggS=S.day+900; S.sanc++; log('جهان در برابر پیشروی ایران تحریم تازه گذاشت','int'); alert('تحریم به خاطر جنگ','پیشروی ایران جهان را نگران کرده و تحریم تازه‌ای آمده است.'); }
  if(a>=55&&!(S.coalT>S.day)){ S.coalT=S.day+720; S.coalF=0; E.queueEv({t:'ائتلاف در برابر ایران',cat:'mil',big:1,x:'همسایه‌ها و قدرت‌ها پیمان بسته‌اند: یا ایران می‌ایستد، یا با هم می‌آیند.',o:[{t:'پیشروی را متوقف می‌کنم',e:{sup:-5,pp:-30},tg:'deal',fx2:'xw:coal:0:back',note:'نگرانی جهان زیاد کم می‌شود'},{t:'بیایند',e:{sup:5},tg:'resist',fx2:'xw:coal:0:stand',note:'تا سه ماه دیگر چند کشور با هم وارد جنگ می‌شوند'}]}); S.coalA=S.day+90; }
  if(S.coalA&&S.day>=S.coalA){ S.coalA=0; if(S.coalF){ const near=t=>S.R.some((x,i)=>x.c===t&&REG[i].nb.some(j=>S.R[j].c===S.me)); const L=Object.keys(S.C).filter(t=>{ const c=S.C[t]; return !c.dead&&t!=='REB'&&t!=='ISIS'&&c.st!=='war'&&c.st!=='ally'&&c.st!=='aligned'&&c.rel<20&&c.pow>=8&&near(t); }).sort((p,q)=>S.C[q].pow-S.C[p].pow).slice(0,3); L.forEach(t=>E.declareWar(t,S.me)); if(S.C.USA&&S.C.USA.st!=='war'&&!(E.isClient&&E.isClient())) E.applyFx('airWar:USA:60'); log('ائتلاف به ایران حمله کرد: '+L.map(E.name).join('، '),'mil'); } } }
/* سقف ارتش */
E.divCap=()=>{ st(); const b=S.R.reduce((a,x)=>a+(x.c===S.me?x.mb.filter(z=>z==='bar').length:0),0); return Math.round((S.divC0||(S.divC0=Math.max(30,Math.round(S.U.filter(u=>u.o===S.me&&u.k==='div').length*1.15))))+b*1.5+[0,4,10][S.laws.consc||0]+(landWars().length?8:0)); };
const ct4=E.canTrainT; E.canTrainT=function(t,i){ st(); const e=ct4(t,i); if(e) return e; const n=S.U.filter(u=>u.o===S.me&&u.k==='div').length+S.train.filter(x=>x.k==='div').length, c=E.divCap(); return n>=c?'سقف ارتش پر است ('+fa(n)+' از '+fa(c)+' لشکر)؛ پادگان تازه بساز':null; };

/* ───────── چرخه ───────── */
E.hooks.day.push(()=>{ st(); if(S.over) return;
  for(const t in S.C){ const c=S.C[t]; if(c.st==='war'&&t!=='REB'&&t!=='ISIS'){ if(c.wK!==c.warStart){ c.wK=c.warStart; c.soft=0; c.negT=0; if(c.mine&&!c.noLand) E.queueEv(aimEv(t)); if(t==='IRQ'&&S.era==='e57'&&c.warDef){ const p=S.wpre; c.surprise=p==='fort'?0:p==='talk'?14:30; if(p==='fort') S.U.forEach(u=>{ if(u.o==='IRQ') u.q=Math.min(u.q||1,0.88); }); } } } }
  if(S.tmpX) S.tmpX=S.tmpX.filter(q=>{ if(q.u>S.day) return true; delete S.xm[q.k]; return false; });
  const e=treatyDay(); if(e) E.queueEv(e); });
E.hooks.month.push(()=>{ st(); if(S.over) return; treatyMonth(); iraqMonth(); occMonth(); aggMonth(); });
const dp0=E.diplo; E.diplo=function(t,a){ st(); if(a==='war'&&E.isClient&&E.isClient()&&(t==='USA'||t==='ISR')) return 'حکومت وابسته به آمریکا نمی‌تواند با متحدانش بجنگد'; if(a==='war'){ const T=(S.treaty||{})[t]; if(T&&T.x==='pact'&&S.day-T.d<1825){ S.satAdj-=4; S.agg=clamp((S.agg||0)+15,0,100); } } const before=S.C[t]&&S.C[t].st; const cb=E.cbWhy?E.cbWhy(t):1; const e=dp0(t,a); if(!e&&a==='war'&&before!=='war'){ S.C[t].mine=1; S.agg=clamp((S.agg||0)+(cb?5:12),0,100); } return e; };
if(E.onPeaceOffer===undefined||true) E.onPeaceOffer=t=>{ st(); const c=S.C[t]; if((c.ofT||0)>S.day) return; c.ofT=S.day+170; const e=E.peaceOfferEv(t); if(e) E.pendingEvent={ev:e,hist:0}; };
const ld4=E.load; E.load=function(o){ const s=ld4(o); S=s; for(const t in s.C){ const c=s.C[t]; if(c.st==='war'&&c.wK==null) c.wK=c.warStart; } return s; };
E.wars4=()=>{ st(); return landWars(); };
})();
