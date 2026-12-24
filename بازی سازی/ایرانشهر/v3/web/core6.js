/* ایرانشهر ۱.۶ — پروژهٔ ملی، آب و برق و کار، رزمایش و بحران مرزی، رویدادهای زنجیره‌ای، دستاورد، هدف پژوهشی و پیشنهاد کار (بدون DOM) */
(function(){
const E=window.ENG, D=window.GD, _=E._, REG=E.REG, fa=E.fa, clamp=_.clamp, rnd=()=>_.rnd();
let S=null; const st=()=>(S=E.S()); const log=(t,c)=>_.log(t,c||'eco'), alert=(a,b)=>E.onAlert&&E.onAlert(a,b);
const o2=(t,e,tg,x)=>Object.assign({t,e:e||{},tg},x||{}); const yr=()=>E.jdate()[0]; const pick=a=>a[Math.floor(rnd()*a.length)];
const bud=()=>Math.max(500,S.stat.spend*365); const cnt=k=>S.R.reduce((a,x)=>a+(x.c===S.me?x.eb.concat(x.mb).filter(b=>b===k).length:0),0);
const HARDT={USA:1,ISR:1}; const wars=()=>E.wars4?E.wars4().length:0; const jn=()=>_.jnum(E.jdate()); const tmp=(k,m,d)=>{ S.xm['w_'+k]=m; S.tmpX=(S.tmpX||[]).filter(q=>q.k!=='w_'+k); S.tmpX.push({k:'w_'+k,u:S.day+d}); };

/* ───────── ۱. آب، برق، کار ───────── */
const CAP={pw:{n:'برق',on:'نیروگاه تازه',c:0.014,d:260,g:6},wt:{n:'آب',on:'سد و آب‌شیرین‌کن',c:0.013,d:300,g:6},jb:{n:'کار',on:'طرح اشتغال',c:0.012,d:200,g:3}}; const START={e57:[116,113,8],e84:[111,107,11],e01:[103,100,10],free:[101,99,12]};
function capInit(){ const a=START[S.era]||START.free; S.cp={pw:a[0],wt:a[1],jb:a[2],pop0:S.stat&&S.stat.irPop||S.R.reduce((q,x)=>q+(x.o===S.me?x.pop:0),0),f0:cnt('civ')+cnt('milf')*1.2+cnt('ref')*2,civ0:cnt('civ')+cnt('milf'),q:[],dry:1}; }
E.caps=function(){ st(); if(!S.cp) capInit(); const c=S.cp, pop=S.stat.irPop/Math.max(1,c.pop0), f=cnt('civ')+cnt('milf')*1.2+cnt('ref')*2-c.f0; const pd=100*pop+f*0.75, wd=100*pop+Math.max(0,f)*0.15; const pw=c.pw/pd, wt=c.wt*c.dry/wd;
  const un=clamp(c.jb+(pop-1)*22-(cnt('civ')+cnt('milf')-c.civ0)*0.22+S.sanc*0.7-(E.mod('jobs')||0),2.5,40);
  return {pw,wt,un,dry:c.dry,q:c.q}; };
E.capCost=k=>{ st(); return bud()*CAP[k].c; };
E.capCan=k=>{ st(); if(!S.cp) capInit(); if(S.cp.q.filter(x=>x.k===k).length>=2) return 'دو طرح در حال ساخت است'; return E.need(E.capCost(k)); };
E.capBuild=function(k){ st(); const e=E.capCan(k); if(e) return e; S.cash-=E.capCost(k); const d=Math.round(CAP[k].d/(1+E.mod('build'))); S.cp.q.push({k,t:d,t0:d}); S.actD=S.day; if(S.idle) S.idle=Math.max(0,S.idle-0.5); log(CAP[k].on+' آغاز شد'); return null; }; E.CAPN=CAP;
function capDay(){ if(!S.cp) capInit(); S.cp.q=S.cp.q.filter(x=>{ x.t--; if(x.t>0) return true; const c=CAP[x.k]; if(x.k==='jb') S.cp.jb-=c.g; else S.cp[x.k]+=c.g; S.capN=(S.capN||0)+1; log(c.on+' به بهره‌برداری رسید'); return false; }); }
// مردم به خوشی عادت می‌کنند: توقع با رضایت بالا می‌رود
function hopeMonth(){ S.hope=clamp((S.hope||0)+clamp((S.stat.sat-76)*0.09,-1,1.2),0,16); if(S.hope>0.3) S.xm.hope={sat:-S.hope}; else delete S.xm.hope; if(S.hope>7&&!S.hopeL){ S.hopeL=1; log('مردم به روزهای خوب عادت کرده‌اند و بیشتر می‌خواهند'); alert('توقع بالا رفته','چیزی که دیروز شادی می‌آورد، امروز عادی است. رضایت بالا بدون کار تازه نمی‌ماند.'); } }
function capMonth(){ const c=S.cp, m=E.jdate()[1]; c.pw*=1-0.012/12; c.wt*=1-0.012/12; if(m===7){ const r=rnd(); c.dry=r<0.22?0.86:r<0.5?0.94:r<0.85?1:1.05; if(c.dry<0.9) log('سال آبی خشک: ذخیرهٔ سدها کم است','nat'); }
  const a=E.caps(), sp=clamp(1-a.pw,0,0.35)*([3,4,5,6].includes(m)?1.35:0.8), sw=clamp(1-a.wt,0,0.35); S.xm.cap={sat:-Math.min(7,sp*40)-Math.min(7,sw*42)-clamp((a.un-13)*0.34,0,6)+clamp((8-a.un)*0.5,0,2),tax:-Math.min(0.14,sp*0.7)-clamp((a.un-12)*0.004,0,0.06),eqp:-Math.min(0.2,sp),unrest:-clamp((a.un-14)*0.008+sw*0.5,0,0.25)};
  const w=(k,t,x)=>{ S.cpA=S.cpA||{}; if(!(S.cpA[k]>S.day)){ S.cpA[k]=S.day+540; log(t); alert(t,x); } }; if(sp>0.05) w('pw','برق کم است','خاموشی به خانه و کارخانه رسیده. در برگهٔ اقتصاد نیروگاه بساز.'); if(sw>0.05) w('wt','آب کم است','کشاورزی و شهر سر آب می‌جنگند. در برگهٔ اقتصاد طرح آب را آغاز کن.'); if(a.un>17) w('jb','بیکاری بالا رفت','از هر '+fa(Math.round(100/a.un))+' نفر یکی بیکار است. کارخانه یا طرح اشتغال لازم است.'); }

/* ───────── ۲. پروژهٔ ملی: هزینهٔ روزانه، گره میان راه، یادگار ماندگار ───────── */
const PJ=[
 {id:'rail',n:'راه‌آهن جنوب به شمال',x:'بندر جنوب را به مرز شمال می‌دوزد.',c:0.10,d:900,m:{tax:0.045,build:0.04},y:0},
 {id:'home',n:'یک میلیون خانه',x:'خانهٔ ارزان برای جوان‌ها در حاشیهٔ شهرها.',c:0.12,d:800,m:{sat:4},jb:1.5,y:0},
 {id:'gas',n:'گاز برای همهٔ روستاها',x:'لولهٔ گاز تا آخرین روستا.',c:0.08,d:700,m:{sat:2.5},pw:7,y:1360},
 {id:'hosp',n:'بیمارستان در هر شهرستان',x:'هیچ‌کس برای درمان سیصد کیلومتر راه نرود.',c:0.09,d:650,m:{sat:3.5},y:0},
 {id:'sea',n:'آب دریا برای کویر',x:'آب شیرین‌شدهٔ جنوب به فلات مرکزی می‌رسد.',c:0.13,d:950,m:{sat:1},wt:15,y:1375},
 {id:'atom',n:'نیروگاه اتمی',x:'برق پایدار، با چشم نگران غرب.',c:0.14,d:1200,m:{research:0.05,westDrift:-0.2},pw:16,y:1370},
 {id:'sun',n:'مزرعهٔ خورشیدی کویر',x:'گرمای کویر به برق شهر تبدیل می‌شود.',c:0.10,d:600,m:{sat:0.5},pw:14,y:1388},
 {id:'port',n:'بندر بزرگ اقیانوسی',x:'راه تجارتی که از تنگه نمی‌گذرد.',c:0.10,d:800,m:{tax:0.05,eastDrift:0.1},jb:0.8,y:1365},
 {id:'metro',n:'مترو برای ده شهر',x:'هوای پاک‌تر و دو ساعت عمر بیشتر در روز.',c:0.12,d:900,m:{sat:3,tax:0.015},y:1366},
 {id:'space',n:'ماهوارهٔ ملی',x:'نخستین ماهواره‌ای که از خاک ایران بالا می‌رود.',c:0.07,d:750,m:{research:0.1,sup:3},y:1378},
 {id:'univ',n:'شهر دانش',x:'آزمایشگاه، دانشگاه و شرکت در یک شهر تازه.',c:0.08,d:700,m:{research:0.14},jb:0.5,y:1360},
 {id:'digi',n:'دولت بی‌کاغذ',x:'هیچ امضای طلایی باقی نمی‌ماند.',c:0.05,d:500,m:{tax:0.05,sat:1.5},y:1383},
 {id:'shld',n:'سپر یکپارچهٔ پدافند',x:'رادارهای پراکنده یک شبکه می‌شوند.',c:0.09,d:700,m:{def:0.08,ad:0.12},y:1372},
 {id:'green',n:'کمربند سبز کویر',x:'یک میلیارد درخت در برابر گردوغبار.',c:0.06,d:850,m:{sat:2},wt:6,y:0}];
const PI={}; PJ.forEach(p=>PI[p.id]=p); E.PJ=PJ;
E.pjList=function(){ st(); return PJ.filter(p=>!(S.pjD||{})[p.id]).map(p=>({p,no:E.pjCan(p.id),cost:bud()*p.c})); };
E.pjCan=function(id){ st(); const p=PI[id]; if(!p) return 'نامعتبر'; if((S.pjD||{})[id]) return 'ساخته شده'; if(S.pj) return 'یک پروژهٔ ملی در جریان است'; if(yr()<p.y) return 'از سال '+E.faD(p.y); if(S.pp<25) return '۲۵ قدرت سیاسی لازم است'; if(S.cash<bud()*p.c*0.12) return 'پیش‌پرداخت '+E.money(bud()*p.c*0.12)+' لازم است'; return null; };
E.pjStart=function(id){ const e=E.pjCan(id); if(e) return e; const p=PI[id], c=bud()*p.c; S.pp-=25; S.cash-=c*0.12; S.pj={id,p:0,d:Math.round(p.d/(1+E.mod('build')*0.6)),pay:c*0.88/p.d,q:1,ev:0,d0:S.day}; S.actD=S.day; if(S.idle) S.idle=Math.max(0,S.idle-1); log('پروژهٔ ملی آغاز شد: '+p.n); return null; };
E.pjStop=function(){ st(); if(!S.pj) return 'پروژه‌ای در جریان نیست'; log('پروژهٔ «'+PI[S.pj.id].n+'» نیمه‌کاره رها شد'); S.pj=null; S.satAdj-=3; return null; };
E.pjNow=function(){ st(); const q=S.pj; return q?{id:q.id,n:PI[q.id].n,p:q.p/q.d,left:q.d-q.p,pay:q.pay,stop:S.cash<0,q:q.q}:null; };
const MID=[
 ()=>({t:'هزینهٔ «{n}» بالا زد',x:'پیمانکارها می‌گویند با پول فعلی فقط نیمی از کار تمام می‌شود.',o:[o2('پول بیشتر، کیفیت کامل',{},'build',{fx2:'pj:cost:0.25',note:'هزینهٔ روزانهٔ پروژه ‎+۲۵٪'}),o2('کوچک‌ترش کنید',{sat:-1},'save',{fx2:'pj:q:0.7',note:'اثر پایانی ۷۰٪'}),o2('سرمایهٔ خارجی',{sup:-2},'deal',{fx2:'pj:cost:-0.3',note:'هزینه ‎−۳۰٪، بخشی از سود می‌رود'})]}),
 ()=>({t:'فساد در «{n}»',x:'گزارشی می‌گوید یک‌چهارم پول پروژه به حساب چند نفر رفته است.',o:[o2('محاکمهٔ علنی و توقف کوتاه',{sat:3,sup:-2},'open',{fx2:'pj:late:120',note:'۱۲۰ روز دیرتر'}),o2('پیمانکار عوض شود، بی‌خبر',{pp:-15},'save',{fx2:'pj:late:45',note:'۴۵ روز دیرتر'}),o2('پروژه مهم‌تر است',{sat:-4},'firm',{fx2:'pj:q:0.85',note:'اثر پایانی ۸۵٪'})]}),
 ()=>({t:'روستای سر راه «{n}»',x:'سیصد خانواده باید جابه‌جا شوند. پیرمردی گفته از خانه‌اش بیرون نمی‌رود.',o:[o2('مسیر عوض شود',{sat:2},'open',{fx2:'pj:late:90',note:'۹۰ روز دیرتر'}),o2('خانهٔ نو و زمین',{cash:-0.4,sat:1},'bread'),o2('تخلیه با پلیس',{sat:-4,sup:1},'firm')]}),
 ()=>({t:'مهندس جوانی برای «{n}»',x:'نامه‌ای رسیده: «راهی بلدم که نصف زمان می‌خواهد، اگر کسی گوش کند.»',o:[o2('فرصتش بده',{rp:6},'sci',{fx2:'pj:young',note:'شش از ده شانس: خیلی زودتر. وگرنه دیرتر'}),o2('طبق نقشه پیش بروید',{},'save')]})];
function pjDay(){ const q=S.pj; if(!q) return; if(S.cash<0){ if(!q.w){ q.w=1; alert('پروژهٔ ملی ایستاد','تا خزانه منفی است، «'+PI[q.id].n+'» جلو نمی‌رود.'); } return; } q.w=0; S.cash-=q.pay; q.p++; const P=PI[q.id];
  if(!q.ev&&q.p>q.d*0.42){ q.ev=1; const e=pick(MID)(); e.t=e.t.replace('{n}',P.n); e.cat='eco'; E.queueEv(e); }
  if(q.p>=q.d){ S.pj=null; S.pjD=S.pjD||{}; S.pjD[q.id]={q:q.q,j:E.jdate().slice(0,2)}; pjMods(); if(P.pw) S.cp.pw+=P.pw*q.q; if(P.wt) S.cp.wt+=P.wt*q.q; if(P.jb) S.cp.jb-=P.jb*q.q; log('پروژهٔ ملی تمام شد: '+P.n);
    E.queueEv({t:'روز افتتاح: '+P.n,cat:'eco',big:1,x:P.x+' هزاران نفر آمده‌اند. چه کسی نوار را ببُرد؟',o:[o2('کارگری که از روز اول بود',{sat:5},'open'),o2('خودم، روبه‌روی دوربین‌ها',{sup:5,pp:20},'resist'),o2('سفیران و سرمایه‌گذارها',{sat:2,rel:{all:3},cash:0.6},'deal')]}); } }
function pjMods(){ const m={}; for(const id in S.pjD||{}){ const p=PI[id]; if(p) for(const k in p.m) m[k]=(m[k]||0)+p.m[k]*(S.pjD[id].q||1); } if(m.sat) m.sat=9*Math.tanh(m.sat/9); S.xm.pjs=m; }

/* ───────── ۳. رزمایش و بحران مرزی ───────── */
E.drillCan=k=>{ st(); if(wars()) return 'در جنگ رزمایش معنی ندارد'; if((S.drT||0)>S.day) return fa(S.drT-S.day)+' روز دیگر'; if(S.pp<15) return '۱۵ قدرت سیاسی لازم است'; return E.need(bud()*(k==='joint'?0.004:0.007)); };
E.drill=function(k){ const e=E.drillCan(k); if(e) return e; S.pp-=15; S.cash-=bud()*(k==='joint'?0.004:0.007); S.drT=S.day+270; S.actD=S.day; S.drN=(S.drN||0)+1; S.U.forEach(u=>{ if(u.o===S.me&&u.k==='div'){ u.org=100; u.str=Math.min(100,u.str+4); } });
  if(k==='joint'){ tmp('drill',{def:0.05,atk:0.03},300); Object.keys(S.C).forEach(t=>{ const c=S.C[t]; if(['ally','aligned'].includes(c.st)) _.relAdd(t,6); }); log('رزمایش مشترک با دوستان برگزار شد','mil'); }
  else { tmp('drill',{def:0.06,atk:0.1,sup:2},300); E.neighbors(S.me).forEach(t=>{ const c=S.C[t]; if(c&&!['ally','aligned','war'].includes(c.st)) _.relAdd(t,-5); }); S.agg=clamp((S.agg||0)+2,0,100); log('رزمایش بزرگ برگزار شد؛ همسایه‌ها نگاه می‌کنند','mil'); } return null; };
const borderT=()=>E.neighbors(S.me).filter(t=>{ const c=S.C[t]; return c&&!c.dead&&!HARDT[t]&&!['war','ally','aligned'].includes(c.st)&&c.rel<25; }).sort((a,b)=>S.C[a].rel-S.C[b].rel);
function crisis(){ if(wars()||S.day<(S.bcT||300)||S.sat<25) return null; const L=borderT(); S.bcT=S.day+520+Math.floor(rnd()*420); if(!L.length||(E.isClient&&E.isClient())) return null; const t=L[Math.floor(rnd()*Math.min(3,L.length))], n=E.name(t); return {t:'گلوله در مرز '+n,cat:'mil',big:1,x:'سه مرزبان ایرانی کشته شده‌اند. '+n+' می‌گوید اول شما زدید. ساعت از نیمه‌شب گذشته و همه منتظر تو هستند.',o:[
   o2('پاسخ محدود، همین امشب',{sup:3,sat:1},'arms',{fx2:'bc:hit:'+t,note:'شاید عقب بنشینند؛ شاید جنگ شود'}),o2('تلفن به پایتختشان',{pp:-25},'deal',{fx2:'bc:call:'+t,note:'اگر رابطه خیلی بد نباشد، کمیتهٔ مرزی می‌سازد'}),o2('خاکسپاری و سکوت',{sup:-5,sat:-2},'quiet',{fx2:'bc:sil:'+t,note:'جنگ نمی‌شود، ولی جسورتر می‌شوند'})]}; }

/* ───────── ۴. رویدادهای زنجیره‌ای و تازه ───────── */
// fx: ch:کلید:روز[:احتمال] رویداد بعدی زنجیره را در صف می‌گذارد
const EV=(cat,t,x,o,big)=>({cat,t,x,o,big});
const nx=(k,d,p)=>({fx2:'ch:'+k+':'+d+(p?':'+p:'')});
const CH={
 mine2:()=>EV('nat','سه روز زیر زمین','از معدن هنوز صدای ضربه می‌آید. مهندس‌ها می‌گویند کندن تونل دوم ممکن است همه‌چیز را فرو بریزد.',[o2('تونل را بکنید',{cash:-0.4},'bread',nx('mine3',12,0.7)),o2('از راه قدیمی آرام پیش بروید',{sat:-1},'save',nx('mine3',20,0.45)),o2('تیم خارجی با دستگاه تازه',{sup:-2,cash:-0.3},'deal',nx('mine3',15,0.85))]),
 mine3:()=>EV('nat','از زیر خاک بیرون آمدند','هر یازده معدنچی زنده‌اند. اولین حرف یکی‌شان این بود: «چای دارید؟»',[o2('قانون ایمنی کار به نام آن‌ها',{sat:4,cash:-0.3},'bread'),o2('جشن ملی',{sat:3,sup:3},'resist')],1),
 mine3x:()=>EV('nat','معدن ساکت شد','صدای ضربه‌ها قطع شده است. خانواده‌ها هنوز از جلوی معدن نمی‌روند.',[o2('عزای عمومی و محاکمه',{sat:-1,sup:-1},'open'),o2('غرامت و پلمب معدن',{sat:-3,cash:-0.4},'save')],1),
 girl2:()=>EV('sci','دختری که از المپیاد برگشت','با مدال طلا برگشته و دو دعوت‌نامه در کیف دارد: یکی از اینجا، یکی از آن سر دنیا.',[o2('آزمایشگاهی به نام خودش',{cash:-0.4,rp:15,sat:1},'sci',nx('girl3',900,0.75)),o2('برود و برگردد',{sat:1},'open',nx('girl3',1100,0.5)),o2('خروجش ممنوع',{sat:-4},'firm')]),
 girl3:()=>EV('sci','داروی ایرانی','همان دختر المپیادی حالا داروی تازه‌ای ساخته که جهان می‌خواهد بخرد.',[o2('ارزان برای همهٔ جهان',{sat:3,rel:{all:5}},'open'),o2('انحصار و صادرات',{cash:2.2,sat:1},'market')],1),
 girl3x:()=>EV('sci','نامه‌ای از دور','دختر المپیادی نوشته: «دلم برای کوه‌ها تنگ شده، ولی اینجا کار دارم.»',[o2('دعوت دوباره با شرط‌های خودش',{pp:-15,rp:10},'open'),o2('موفق باشد',{sat:-1},'quiet')]),
 cap2:()=>EV('eco','پایتخت نفس ندارد','گروه بررسی برگشته: دو شهر برای پایتخت اداری پیشنهاد شده است و تهران ناراضی است.',[o2('جابه‌جایی وزارتخانه‌ها',{cash:-2.2,sat:-1},'build',nx('cap3',800)),o2('فقط دانشگاه‌ها و صنایع',{cash:-0.8,sat:1},'save'),o2('تهران می‌ماند',{pp:-5},'quiet')],1),
 cap3:()=>EV('eco','شهر تازه زنده شد','چراغ‌های پایتخت اداری روشن شده. هوای تهران امروز پاک بود.',[o2('مدرسه پیش از وزارتخانه',{sat:5,cash:-0.4},'bread'),o2('شهر سرمایه‌گذارها',{cash:1.4,sat:1},'market')],1),
 jour2:()=>EV('pol','پرونده‌ای با مهر محرمانه','روزنامه‌نگار پروندهٔ پتروشیمی را کامل کرده. نام دو نفر از نزدیکان دولت در آن هست.',[o2('چاپ کن',{sat:4,sup:-4},'open',nx('jour3',160,0.7)),o2('اول دادستان ببیند',{pp:-15,sat:1},'save',nx('jour3',200,0.45)),o2('روزنامه را ببند',{sat:-5,sup:2},'firm')]),
 jour3:()=>EV('eco','پول برگشت','بخشی از پول پتروشیمی از سه حساب خارجی برگشته است.',[o2('به صندوق بازنشستگان',{sat:5},'bread'),o2('به خزانه',{cash:2.4,sat:1},'save')],1),
 jour3x:()=>EV('pol','پرونده گم شد','از اتاق دادستان فقط یک پوشهٔ خالی مانده است.',[o2('برکناری دادستان',{sat:2,sup:-3},'open'),o2('گم شده، چه کنیم',{sat:-4},'quiet')]),
 ship2:()=>EV('int','ملوان‌ها در بند','کشتی ایرانی در بندری دور توقیف است و دوازده ملوان سه ماه است خانه را ندیده‌اند.',[o2('مبادله با یک زندانی',{sat:3,sup:-2},'deal'),o2('توقیف کشتی آن‌ها',{sup:4},'resist',{fx2:'xrisk:oil'}),o2('وکیل بین‌المللی',{cash:-0.3,pp:-5},'save')]),
 lake2:()=>EV('nat','دریاچه برمی‌گردد','بعد از سه سال، پرنده‌ها به دریاچه برگشته‌اند.',[o2('پارک ملی',{sat:4},'build'),o2('سهم آب کشاورزها برگردد',{sat:1,sup:2},'bread')],1),
 lake2x:()=>EV('nat','نمک روی مزرعه‌ها','باد، نمک کف دریاچه را تا مزرعه‌ها آورده و روستاها خالی می‌شوند.',[o2('کوچ با کمک دولت',{cash:-0.9,sat:-1},'bread'),o2('بارورکردن ابرها',{cash:-0.3,sat:-3},'sci')]),
 trib2:()=>EV('int','پیام از آن سوی مرز','میانجی خبر آورده: حاضرند گفت‌وگو کنند، اگر هیچ دوربینی آنجا نباشد.',[o2('می‌روم',{pp:-20},'deal',nx('trib3',90,0.65)),o2('علنی یا هیچ',{sup:2},'resist')]),
 trib3:()=>EV('int','دست دادنی که دیده نشد','توافق پنهان جواب داد: مرز آرام است و دو زندان خالی شد.',[o2('حالا علنی‌اش کن',{sat:3,rel:{all:4},sup:-2},'open'),o2('بین خودمان بماند',{pp:25,rel:{all:2}},'reach')],1),
 trib3x:()=>EV('int','عکسی که نباید بیرون می‌آمد','عکس دیدار پنهان در همهٔ گوشی‌هاست.',[o2('بله، برای صلح رفتم',{sat:2,sup:-5},'open'),o2('عکس ساختگی است',{sat:-4,sup:1},'firm')])};
const N=(k,cat,w,t,x,o,on)=>({k,cat,w,t,x,o,on});
const NEW=[
 N('n_mine','nat',2,'ریزش معدن در {p}','یازده معدنچی در {p} زیر آوار مانده‌اند.',[o2('همهٔ امکانات کشور',{cash:-0.5,sat:1},'bread',nx('mine2',4)),o2('ارتش وارد شود',{mp:-3,sup:1},'arms',nx('mine2',5))]),
 N('n_girl','sci',1.6,'مدرسه‌ای در {p} و یک نابغه','معلمی از {p} نوشته شاگرد سیزده‌ساله‌اش مسئله‌ای را حل کرده که خودش نتوانسته.',[o2('بورس و معلم خصوصی',{cash:-0.1,rp:6},'sci',nx('girl2',600)),o2('معرفی به مسابقهٔ جهانی',{sat:1},'open',nx('girl2',450))]),
 N('n_capital','eco',1.3,'پایتخت را ببریم؟','تهران فرو می‌نشیند و هوا ندارد. گروهی می‌گویند وقت رفتن است.',[o2('گروه بررسی',{pp:-15,cash:-0.2},'build',nx('cap2',240)),o2('هزینه‌اش دیوانگی است',{},'save'),o2('همه‌پرسی',{sat:2,sup:-1},'open',nx('cap2',150))],()=>yr()>=1364),
 N('n_jour','pol',1.6,'سؤالی که کسی نپرسیده بود','روزنامه‌نگار جوانی پرسیده پول پتروشیمی کجا رفت. پدرش کارگر همان‌جاست.',[o2('به او دسترسی بده',{sat:2,sup:-1},'open',nx('jour2',140)),o2('جواب کوتاه رسمی',{},'save'),o2('هشدار دوستانه',{sat:-2,sup:1},'firm')]),
 N('n_ship','int',1.6,'کشتی گمشده','تماس با یک نفتکش ایرانی قطع شده است.',[o2('ناوگان جست‌وجو',{cash:-0.3,sup:1},'arms',nx('ship2',40)),o2('پیگیری از سفارت‌ها',{pp:-10},'deal',nx('ship2',60))],()=>S.sanc>=1),
 N('n_lake','nat',1.6,'دریاچه‌ای که عقب می‌رود','ساحل دریاچه هر سال یک کیلومتر عقب می‌رود. قایق‌ها در نمک مانده‌اند.',[o2('بستن چاه‌ها و باز کردن سدها',{sat:-2,cash:-0.6},'build',nx('lake2',1000,0.75)),o2('طرح آزمایشی',{cash:-0.2},'save',nx('lake2',1000,0.35)),o2('بعداً',{},'quiet',nx('lake2',900,0.05))],()=>yr()>=1374),
 N('n_trib','int',1.5,'مردی با پیام','تاجری پیر می‌گوید می‌تواند با گروهی که مرز را ناامن کرده حرف بزند.',[o2('گوش می‌دهم',{pp:-10},'deal',nx('trib2',70)),o2('با این‌ها فقط گلوله حرف می‌زند',{sup:2,mp:-3},'firm',{punrest:6})]),
 N('n_uni','pol',1.6,'صندلی خالی در کلاس','استادی اخراج شده و دانشجوها هر روز صندلی‌اش را پر از گل می‌کنند.',[o2('برگردد',{sat:3,sup:-2},'open'),o2('در دانشگاهی دیگر',{sat:1},'save'),o2('گل‌ها را جمع کنید',{sat:-3,sup:1},'firm')]),
 N('n_oil','eco',1.5,'سکوی گازی آتش گرفت','شعله از ساحل دیده می‌شود. هر روز توقف میلیون‌ها دلار است.',[o2('توقف کامل و نجات نفرات',{cash:-1.1,sat:3},'bread'),o2('مهار بدون توقف',{cash:-0.4,sat:-2},'market'),o2('شرکت خارجی متخصص',{cash:-0.7,sup:-1},'deal')]),
 N('n_food','eco',1.8,'صف مرغ و روغن','صف‌ها از سحر شروع می‌شود. انبارهایی پر پیدا شده که مالکشان معلوم نیست.',[o2('بازرسی و پخش',{sat:3,sup:-1},'firm'),o2('واردات فوری',{cash:-0.8,sat:2},'bread'),o2('آزادی قیمت',{sat:-4,cash:0.4},'market')],()=>S.infl>0.25),
 N('n_boom','eco',1.4,'سال خوب','باران آمده، نفت گران شده و کارخانه‌ها سه‌شیفته‌اند. همه از تو سهم می‌خواهند.',[o2('پاداش به کارگران',{cash:-1,sat:4},'bread'),o2('پس‌انداز برای سال بد',{cash:1},'save'),o2('نیروگاه و راه',{cash:-0.7,sat:1},'build',{fx2:'cpx:pw:5'})],()=>S.stat.net>S.stat.inc*0.1),
 N('n_blackout','eco',2.6,'بیمارستان در تاریکی','برق {p} رفته و ژنراتور بیمارستان روشن نمی‌شود. نوزادها را با چراغ گوشی جابه‌جا می‌کنند.',[o2('برق صنعت قطع شود',{cash:-0.7,sat:2},'bread'),o2('نیروگاه اضطراری',{cash:-1.2},'build',{fx2:'cpx:pw:4'}),o2('وزیر استعفا دهد',{sat:1,sup:-2},'open')],()=>S.cp&&E.caps().pw<0.97),
 N('n_thirst','nat',2.6,'تانکر آب در {p}','در {p} مردم با دبه پشت تانکر ایستاده‌اند. نوبت به نیمه‌شب کشیده است.',[o2('لولهٔ اضطراری',{cash:-0.9,sat:1},'build',{fx2:'cpx:wt:4'}),o2('آب صنایع به شهر',{cash:-0.5,sat:2},'bread',{punrest:-8}),o2('صبر کنید باران بیاید',{sat:-4},'quiet',{punrest:12})],()=>S.cp&&E.caps().wt<0.97),
 N('n_jobless','pol',2.4,'مدرک در قاب، دست خالی','پنج هزار نفر برای سه جای خالی آزمون داده‌اند.',[o2('وام به کارگاه‌های کوچک',{cash:-0.8,sat:2},'market',{fx2:'cpx:jb:1.5'}),o2('استخدام دولتی',{cash:-1.1,sat:3},'bread',{fx2:'cpx:jb:1'}),o2('کار هست، تنبلی نکنید',{sat:-5},'firm')],()=>S.cp&&E.caps().un>14),
 N('n_vet','mil',1.6,'سرباز قدیمی','مردی با یک پا هر روز جلوی وزارتخانه می‌ایستد. فقط می‌گوید: «یادتان نرود.»',[o2('با او قدم بزن',{sat:3,pp:-5},'open'),o2('حقوق دائمی برای همهٔ جانبازان',{cash:-0.7,sat:2,sup:3},'bread'),o2('نگهبان جایش را عوض کند',{sat:-4},'firm')],()=>(S.peaceL||[]).length>0||S.era!=='e57'),
 N('n_treaty','int',1.5,'نامهٔ کودکان آن سوی مرز','مدرسه‌ای در کشوری که با آن جنگیده بودی، برای مدرسه‌ای در {p} نامه فرستاده است.',[o2('جواب بدهید و دعوتشان کنید',{sat:3,rel:{all:2}},'deal'),o2('زود است',{sup:2},'resist')],()=>(S.peaceL||[]).length>0),
 N('n_smug','eco',1.4,'بندر بی‌نام','نیمی از واردات از بندرهایی می‌آید که روی هیچ نقشه‌ای نیستند.',[o2('همه را ببند',{cash:0.8,sup:-4},'open'),o2('مالیات بگیر و بگذار باشند',{cash:0.5,sat:-1},'market'),o2('به رو نیاور',{sup:1},'quiet')]),
 N('n_cyber','mil',1.5,'پمپ بنزین‌ها از کار افتاد','روی همهٔ نمایشگرها یک جمله آمده و کارت‌ها کار نمی‌کند.',[o2('پول نقد و صف منظم',{sat:-1,pp:-5},'save'),o2('پاسخ سایبری',{sup:3,sat:-2},'reach'),o2('شبکهٔ تازه',{cash:-0.7,rp:8},'sci')],()=>yr()>=1398),
 N('n_film','pol',1.2,'سریالی که خیابان را خالی می‌کند','ساعت پخش سریال، خیابان‌ها خلوت است. قهرمانش وزیری فاسد است.',[o2('ادامه بدهند',{sat:3,sup:-1},'open'),o2('پایانش را عوض کنند',{sat:-2,sup:2},'firm')]),
 N('n_gen','mil',1.4,'فرمانده‌ای که نه گفت','فرمانده‌ای از اجرای دستور سرکوب سر باز زده است.',[o2('مدال شجاعت',{sat:4,sup:-4},'open'),o2('انتقال بی‌سروصدا',{sat:1},'save'),o2('دادگاه نظامی',{sat:-4,sup:3},'firm')],()=>S.stat.sat<45),
 N('n_expat','int',1.5,'بلیت برگشت','ده هزار ایرانی خارج از کشور فرم «برمی‌گردم» را پر کرده‌اند.',[o2('بدون هیچ سؤالی',{sat:3,rp:15,sup:-2},'open'),o2('با کار تضمینی',{cash:-0.5,rp:20},'sci'),o2('با بررسی امنیتی',{sup:2,sat:-1},'firm')],()=>S.stat.sat>50),
 N('n_child','pol',1.5,'کودک سر چهارراه','عکس کودکی که زیر باران گل می‌فروشد همه‌جا پخش شده است.',[o2('هیچ کودکی سر چهارراه نماند',{cash:-0.7,sat:4},'bread'),o2('کارزار مردمی',{pp:-10,sat:2},'open'),o2('جمع‌آوری از خیابان',{sat:-2,sup:1},'firm')]),
 N('n_elder','eco',1.3,'کشوری که پیر می‌شود','مدرسه‌ها خالی‌تر و صف درمانگاه‌ها بلندتر شده است.',[o2('وام و مرخصی برای خانواده',{cash:-0.8,sat:2},'bread'),o2('پذیرش نیروی کار مهاجر',{sat:-2,cash:0.5},'market',{fx2:'cpx:jb:-1'}),o2('بالا بردن سن بازنشستگی',{sat:-4,cash:0.9},'save')],()=>yr()>=1395),
 N('n_train','nat',1.4,'قطار نیمه‌شب','قطار {p} از ریل خارج شده و جاده یخ زده است.',[o2('هر چه بالگرد هست',{cash:-0.4,sat:2},'bread'),o2('مردم روستا زودتر رسیده‌اند؛ تجهیزشان کن',{sat:3,sup:1},'open')]),
 N('n_poem','pol',1.1,'شعری روی دیوار','یک بیت روی دیوار وزارتخانه نوشته‌اند که همه از بر کرده‌اند. طنز است و تند.',[o2('قابش کنید',{sat:4,sup:-1},'open'),o2('رنگش بزنید',{sat:-3,sup:1},'firm')]),
 N('n_rich','eco',1.3,'مالیات بر ثروت','هزار خانواده به اندازهٔ نیمی از کشور دارند. لایحه‌ای روی میز است.',[o2('امضا',{cash:1.6,sat:3,sup:-4},'open'),o2('نیمه‌کاره و آرام',{cash:0.6,sat:1},'save'),o2('سرمایه فرار می‌کند، نه',{sat:-3,sup:2},'market')]),
 N('n_desertg','nat',1.4,'گردوغبار از مرز','آسمان {p} نارنجی است و منشأ خاک، آن سوی مرز.',[o2('مالچ و درخت با همسایه',{cash:-0.4,rel:{all:2}},'deal'),o2('ماسک و تعطیلی',{sat:-1,cash:-0.2},'save'),o2('شکایت جهانی',{sup:1,pp:-10},'resist')],()=>yr()>=1383),
 N('n_stad','pol',1.3,'دروازه‌های ورزشگاه','دخترها پشت در ورزشگاه مانده‌اند و جهان نگاه می‌کند.',[o2('درها باز',{sat:4,sup:-3,rel:{west:3}},'open'),o2('یک جایگاه جدا',{sat:1,sup:-1},'save'),o2('درها بسته',{sat:-4,sup:2,rel:{west:-3}},'firm')],()=>['ir','ref','rev'].includes(S.regime)&&yr()>=1384)];
NEW.forEach(e=>D.RANDOM.push(e)); E.RXN=(E.RXN||0)+NEW.length; E.CHN=Object.keys(CH).length; E.EVN={NEW,CH};
const fx6=E.fxExt; E.fxExt=function(k,a,b,c){ st();
  if(k==='ch'){ const p=c==null?1:+c; const ok=rnd()<p, key=ok?a:(CH[a+'x']?a+'x':null); if(key) (S.chq=S.chq||[]).push({k:key,at:S.day+(+b)}); return; }
  if(k==='cpx'){ if(!S.cp) capInit(); if(a==='jb') S.cp.jb-=+b; else S.cp[a]+=+b; return; }
  if(k==='pj'){ const q=S.pj; if(!q) return; if(a==='cost') q.pay*=1+(+b); if(a==='q') q.q*=+b; if(a==='late') q.d+=+b; if(a==='young'){ if(rnd()<0.6){ q.p=Math.min(q.d-1,q.p+Math.round(q.d*0.2)); alert('مهندس جوان درست می‌گفت','پروژه خیلی جلو افتاد.'); } else { q.d+=80; alert('راه تازه جواب نداد','پروژه ۸۰ روز عقب افتاد.'); } } return; }
  if(k==='bc'){ const C=S.C[b]; if(!C) return; if(a==='call'){ if(rnd()<clamp(0.75+C.rel/200,0.2,0.95)){ _.relAdd(b,18); alert('کمیتهٔ مرزی',E.name(b)+' پذیرفت؛ مرز آرام می‌شود.'); S.bcT=S.day+1100; } else { _.relAdd(b,-6); alert('تلفن بی‌جواب ماند',E.name(b)+' حاضر به گفت‌وگو نشد.'); } }
    if(a==='sil'){ _.relAdd(b,-4); S.bcT=S.day+260; } if(a==='hit'){ const n=S.U.filter(u=>u.o===S.me&&u.k==='div').length, p=clamp(0.12+(C.pow-n)*0.008-(S.xm.w_drill?0.08:0),0.04,0.5); _.relAdd(b,-12); if(rnd()<p){ log(E.name(b)+' به پاسخ محدود، با جنگ جواب داد','mil'); E.declareWar(b,S.me); } else { S.supAdj+=2; S.bcT=S.day+1000; alert('عقب نشستند','پاسخ حساب‌شده بود؛ '+E.name(b)+' نیروهایش را عقب برد.'); } } return; }
  return fx6(k,a,b,c); };
const ex6=E.extEvents; E.extEvents=function(){ st(); if(S.over) return false; const i=(S.chq||[]).findIndex(q=>q.at<=S.day); if(i>=0){ const q=S.chq.splice(i,1)[0]; if(CH[q.k]){ E.pendingEvent={ev:CH[q.k](),hist:0,rand:1}; return true; } } const c=S.day%7===0&&crisis(); if(c){ E.pendingEvent={ev:c,hist:0}; return true; } return ex6(); };

/* ───────── ۵. آمریکا و اسرائیل با نفوذ خریدنی نیستند ───────── */
const dp6=E.diplo; E.diplo=function(t,a){ st(); if(HARDT[t]&&['influence','improve','ally'].includes(a)&&!(E.isClient&&E.isClient())) return 'دولت '+E.name(t)+' در این بازی با نفوذ عوض نمی‌شود؛ فقط بازدارندگی، صلح یا تغییر نظام در ایران'; return dp6(t,a); };
if(E.op){ const op6=E.op; E.op=function(k,t){ if(k==='coup'&&HARDT[t]) return 'کودتا در '+E.name(t)+' ممکن نیست'; return op6.apply(this,arguments); }; }

/* ───────── ۶. هدف پژوهشی: راه تا یک فناوری دور ───────── */
E.resPath=function(id){ st(); const out=[], seen={}; (function go(i){ if(seen[i]||S.techs[i]) return; seen[i]=1; const T=E.TECH[i]; if(!T) return; (T.q||[]).forEach(go); out.push(i); })(id); return out; };
E.resGoal=function(id){ st(); if(id==='x'){ S.rgoal=null; return null; } if(!E.TECH[id]) return 'نامعتبر'; if(S.techs[id]) return 'این فناوری را داری'; S.rgoal=id; goalStep(); return null; };
function goalStep(){ if(!S.rgoal) return; if(S.techs[S.rgoal]){ alert('هدف پژوهشی رسید',E.TECH[S.rgoal].n+' به دست آمد. هدف تازه‌ای بگذار.'); S.rgoal=null; return; } if(S.rs.length>=E.rSlots()) return; for(const i of E.resPath(S.rgoal)){ if(S.rs.some(r=>r.id===i)) continue; if(!E.canStart(i)){ E.startRes(i); if(S.rs.length>=E.rSlots()) return; } } }

/* ───────── ۷. دستاوردها ───────── */
const war=()=>(S.peaceL||[]), AC=[
 ['first','اولین امضا','نخستین تصمیمت را گرفتی',()=>(S.dec||[]).length>=1],['ten','دفتر پر','پنجاه تصمیم در یک بازی',()=>(S.decN||0)>=50],['love','کشور راضی','رضایت ۸۰ یا بیشتر',()=>S.stat.sat>=80&&S.day>365],
 ['calmp','قیمت آرام','تورم زیر ۸٪ بعد از سال اول',()=>S.infl<0.08&&S.day>365],['rich','صندوق پر','خزانه بیشتر از یک سال بودجه',()=>S.cash>bud()],['back','از لبهٔ پرتگاه','با راه نجات از باخت گریختی',()=>Object.values(S.dg||{}).some(d=>d.rt&&!d.on)],
 ['word','مرد عمل','پنج قول عملی و هیچ قول شکسته',()=>(S.demOk||0)>=5&&!(S.demNo||0)],['pj1','یادگار','یک پروژهٔ ملی تمام شد',()=>Object.keys(S.pjD||{}).length>=1],['pj5','سازنده','پنج پروژهٔ ملی در یک بازی',()=>Object.keys(S.pjD||{}).length>=5],
 ['light','شب بی‌خاموشی','برق ۱۰٪ بیشتر از نیاز',()=>S.day>500&&E.caps().pw>=1.1],['work','همه سر کار','بیکاری زیر ۶٪',()=>S.day>500&&E.caps().un<6],['peace','امضای صلح','جنگی را سر میز تمام کردی',()=>war().length>=1],
 ['friend','دشمن دیروز','با کشوری که جنگیدی دوست شدی',()=>war().some(p=>S.C[p.t]&&!S.C[p.t].dead&&S.C[p.t].rel>=40)],['short','جنگ کوتاه','جنگی زیر شش ماه، بی‌ازدست‌دادن خاک',()=>war().some(p=>p.days<180&&!p.m)],['whole','یک وجب هم نه','پایان جنگ ایران و عراق با خاک کامل',()=>S.era==='e57'&&war().some(p=>p.t==='IRQ'&&!p.m)&&S.R.every((x,i)=>REG[i].o0!=='IRN'||x.c===S.me)],
 ['ally5','تنها نیستی','پنج متحد یا دولت همسو',()=>Object.values(S.C).filter(c=>!c.dead&&['ally','aligned'].includes(c.st)).length>=5],['free0','بی‌تحریم','همهٔ تحریم‌ها برداشته شد',()=>S.sanc===0&&S.gs&&S.gs.sanc>0],['sci50','کشور دانا','بیست‌وپنج فناوری تازه',()=>Object.keys(S.techs).length-(S.tc0||0)>=25],
 ['regime','فصل تازه','نظام سیاسی را عوض کردی',()=>S.regS!=null&&S.regime!==S.regS&&!(S.trans)],['vote','رأی مردم','در رأی سرنوشت بردی',()=>!!S.voteW],['legacy','میراث‌دار','میراثت به سرانجام رسید',()=>{ const l=E.legacy(); return !!(l&&(l.st==='done'||(l.p>=1&&E.eraP()>0.95))); }],
 ['fort','سپر','بیست پدافند سالم',()=>cnt('ad')>=20],['hard','کار سخت','پایان یک دوره روی «سخت»',()=>S.hard===2&&(S.ends&&S.ends.length||S.over&&S.over.k==='end')],['great','دولت ماندگار','کارنامهٔ ۸۲ یا بیشتر',()=>!!(S.over&&S.over.k!=='lose'&&E.score().total>=82)]];
E.ACH=AC.map(a=>({id:a[0],n:a[1],d:a[2]})); E.achCheck=function(){ st(); S.ach=S.ach||{}; const n=[]; AC.forEach(a=>{ if(S.ach[a[0]]) return; let ok=false; try{ ok=a[3](); }catch(e){} if(ok){ S.ach[a[0]]=S.day; n.push({id:a[0],n:a[1],d:a[2]}); } }); if(n.length&&E.onAch) E.onAch(n); return n; };

/* ───────── ۸. پیشنهاد کار برای هر برگه: حداکثر سه تا ───────── */
E.advise=function(tab){ st(); const o=[], add=(t,why,act,no)=>{ if(o.length<3&&!no) o.push({t,why,act}); }; const net=S.stat.net, c=E.caps(), w=wars();
  if(tab==='gov'){ if(S.stat.sat<40&&S.laws.subs<2) add('یارانهٔ بیشتر','رضایت '+fa(S.stat.sat)+'٪ است','law:subs:2',net<0&&S.cash<bud()*0.1); if(net<0&&S.laws.budget!==2) add('بودجهٔ ریاضتی','خرج از درآمد بیشتر است','law:budget:2',S.stat.sat<30); if(S.stat.sat<45&&S.laws.media!==0) add('رسانهٔ آزادتر','رضایت بالا می‌رود، حامیان کمی کم می‌شوند','law:media:0'); if(w&&S.laws.consc<1) add('سربازی اجباری','جنگ نیرو می‌خواهد','law:consc:1'); if(!w&&S.laws.consc===2) add('پایان بسیج عمومی','جنگی در کار نیست','law:consc:1'); add('دفتر تصمیم‌ها','ببین کدام تصمیم هنوز اثر دارد','book'); }
  if(tab==='eco'){ if(c.pw<1) add('نیروگاه تازه','برق '+fa(Math.round((1-c.pw)*100))+'٪ کم است','cap:pw',!!E.capCan('pw')); if(c.wt<1) add('طرح آب','آب '+fa(Math.round((1-c.wt)*100))+'٪ کم است','cap:wt',!!E.capCan('wt')); if(c.un>13) add('طرح اشتغال','بیکاری '+fa(Math.round(c.un))+'٪ است','cap:jb',!!E.capCan('jb')); if(S.infl>0.3) add('بالا بردن سود بانکی','تورم '+fa(S.infl*100)+'٪ است','mon:rate',S.pp<D.MON_ACTS.rate.pp||((S.monT||{}).rate||0)>S.day); if(E.svc()<0.97&&net>0) add('بودجهٔ خدمات','مدرسه و درمان عقب مانده','mon:up',S.pp<10); if(!S.pj){ const p=E.pjList().filter(x=>!x.no)[0]; if(p&&S.cash>p.cost*0.3&&net>0) add('پروژهٔ ملی: '+p.p.n,'خزانه جا دارد','pj:'+p.p.id); } }
  if(tab==='mil'){ const n=S.U.filter(u=>u.o===S.me&&u.k==='div').length; if(w) add('میز مذاکره','راه پایان جنگ را ببین','neg:'+E.wars4()[0]); else { add('رزمایش بزرگ','ارتش بیکار است؛ حمله ‎+۱۰٪ تا ده ماه','drill:solo',!!E.drillCan('solo')); add('رزمایش با دوستان','رابطه با متحدان بهتر می‌شود','drill:joint',!!E.drillCan('joint')||!Object.values(S.C).some(q=>['ally','aligned'].includes(q.st)&&!q.dead)); } if(E.milfN()-E.linesUsed()>=1) add('خط تولید بیکار است',fa(Math.floor(E.milfN()-E.linesUsed()))+' کارخانهٔ نظامی خط ندارد','milseg:prod'); }
  if(tab==='dip'){ const L=Object.keys(S.C).filter(t=>!S.C[t].dead&&S.C[t].st!=='war'&&!HARDT[t]); if(S.pp>=20){ const t=L.filter(t=>!S.C[t].trade&&S.C[t].rel>=10&&!(S.sanc>=2&&S.C[t].bloc==='W')).sort((a,b)=>S.C[b].gdp-S.C[a].gdp)[0]; if(t) add('قرارداد تجاری با '+E.name(t),'بزرگ‌ترین بازار آمادهٔ همکاری','dip:'+t+':trade'); } if(S.pp>=45){ const t=L.filter(t=>S.C[t].st!=='ally'&&S.C[t].rel>=60).sort((a,b)=>S.C[b].pow-S.C[a].pow)[0]; if(t) add('پیمان با '+E.name(t),'رابطه به حد اتحاد رسیده','dip:'+t+':ally'); } if(S.pp>=20){ const t=E.neighbors(S.me).filter(t=>L.includes(t)&&S.C[t].rel<20&&!(S.C[t].imp>0)).sort((a,b)=>S.C[a].rel-S.C[b].rel)[0]; if(t) add('بهبود رابطه با '+E.name(t),'همسایه‌ای که از ما دلگیر است','dip:'+t+':improve'); } }
  return o; };

/* ───────── چرخه و ذخیره ───────── */
E.hooks.day.push(()=>{ st(); if(S.over) return; if(!S.cp) capInit(); capDay(); pjDay(); if(S.day%6===0) goalStep(); });
E.hooks.month.push(()=>{ st(); if(S.over) return; if(!S.cp) capInit(); capMonth(); hopeMonth(); pjMods(); E.achCheck(); });
const ld6=E.load; E.load=function(o){ const s=ld6(o); S=s; if(!s.cp) capInit(); if(s.tc0==null) s.tc0=Object.keys(s.techs).length; if(s.bcT==null) s.bcT=s.day+300; return s; }; const ng6=E.newGame; E.newGame=function(){ const s=ng6.apply(this,arguments); S=s; capInit(); s.bcT=300; s.tc0=Object.keys(s.techs).length; return s; };
const rp6=E.report; E.report=function(){ const r=rp6(); st(); E.achCheck(); r.pj=Object.keys(S.pjD||{}).filter(k=>PI[k]).map(k=>PI[k].n); r.ach=Object.keys(S.ach||{}).length; return r; };
const pu6=E.score; E.score=function(){ const r=pu6(); st(); if(S&&S.pjD&&!(S.over&&S.over.k==='lose')) r.total=clamp(r.total+Math.min(4,Object.keys(S.pjD).length),0,100); return r; };
})();
