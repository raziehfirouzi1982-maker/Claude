/* ایرانشهر ۱.۶ — نمایش پیشنهاد کار، پروژهٔ ملی، آب و برق و کار، رزمایش، دستاورد، هدف پژوهشی، موسیقی و خوانایی گوشی */
(function(){
const E=window.ENG, D=window.GD, U=window.UI, fa=E.fa, btn=U.btn, row=U.row; const S=()=>U.getS(); const $=q=>document.querySelector(q);
const ls={get:k=>{ try{ return localStorage.getItem(k); }catch(e){ return null; } }, set:(k,v)=>{ try{ localStorage.setItem(k,v); }catch(e){} }};
const pbar=(p,c)=>'<span class="bar"><i style="width:'+Math.round(Math.max(0,Math.min(1,p))*100)+'%;background:'+c+'"></i></span>'; const days=d=>d<60?fa(Math.max(1,Math.ceil(d)))+' روز':d<720?fa(Math.round(d/30))+' ماه':fa(Math.round(d/36.5)/10,1)+' سال';
const wrap=(k,f)=>{ const o=U.sheets[k]; if(o) U.sheets[k]=function(){ const r=o.apply(this,arguments); try{ return f(r)||r; }catch(e){ return r; } }; };
const act=(n,f)=>{ U.acts[n]=f; };

/* ───── کار پیشنهادی بالای هر برگه ───── */
const adv=k=>{ const L=E.advise(k); return L.length?'<div class="card adv6"><b>کار پیشنهادی</b>'+L.map(a=>'<button class="av" data-act="'+a.act+'"><b>'+a.t+'</b><small>'+a.why+'</small></button>').join('')+'</div>':''; };
['gov','mil','dip'].forEach(k=>wrap(k,r=>[r[0],adv(k)+r[1]]));

/* ───── آب، برق، کار و پروژهٔ ملی ───── */
function caps(){ const c=E.caps(); const g=(k,v,lab,ok,bad)=>{ const q=c.q.filter(x=>x.k===k), no=E.capCan(k); return '<div class="cp"><div class="row"><b>'+E.CAPN[k].n+'</b><span class="'+(ok?'pos':bad?'neg':'')+'">'+lab+'</span></div>'+pbar(v,ok?'#3fae7a':bad?'#d23b3b':'#d6a72c')+btn('cap:'+k,E.CAPN[k].on+' · '+E.money(E.capCost(k)),'sm',!!no)+(q.length?'<small>در دست ساخت: '+q.map(x=>days(x.t)).join('، ')+'</small>':no?'<small>'+no+'</small>':'')+'</div>'; };
  const p=v=>v>=1?'کافی، '+fa(Math.round((v-1)*100))+'٪ بیشتر':fa(Math.round((1-v)*100))+'٪ کمبود'; return '<h3>آب، برق و کار</h3><div class="card cps">'+g('pw',c.pw/1.25,p(c.pw),c.pw>=1,c.pw<0.95)+g('wt',c.wt/1.25,p(c.wt)+(c.dry<0.9?' · خشک‌سالی':''),c.wt>=1,c.wt<0.95)+g('jb',1-c.un/25,'بیکاری '+fa(Math.round(c.un))+'٪',c.un<9,c.un>15)+'<p class="mut">جمعیت و کارخانه هر سال بیشتر می‌خواهند. کمبود، رضایت و درآمد را پایین می‌آورد؛ کارخانهٔ تازه کار می‌سازد و برق می‌خورد.</p></div>'; }
function pjCard(){ const q=E.pjNow(), n=Object.keys(S().pjD||{}).length; return '<div class="card pjc"><div class="row"><b>پروژهٔ ملی'+(q?': '+q.n:'')+'</b><span>'+(q?(q.stop?'<span class="neg">ایستاده؛ خزانه خالی</span>':days(q.left)+' مانده'):n?fa(n)+' یادگار ساخته‌ای':'')+'</span></div>'+(q?pbar(q.p,'#5db0e8')+'<p class="mut">هزینهٔ روزانه '+E.money(q.pay)+'</p>':'<p class="mut">سال‌های آرام را به چیزی بدل کن که صد سال بماند.</p>')+btn('pjs',q?'پروژه‌ها':'انتخاب پروژه','sm')+'</div>'; }
wrap('eco',r=>[r[0],adv('eco')+pjCard()+caps()+r[1]]);
const MN={sat:'رضایت',tax:'درآمد',build:'سرعت ساخت',research:'پژوهش',sup:'حامیان',def:'دفاع',ad:'پدافند'};
const eff=p=>Object.keys(p.m).filter(k=>MN[k]).map(k=>MN[k]+' ‎+'+(p.m[k]<1&&k!=='sat'?fa(Math.round(p.m[k]*1000)/10,p.m[k]*100%1?1:0)+'٪':fa(p.m[k],p.m[k]%1?1:0))).concat(p.pw?['برق ‎+'+fa(p.pw)]:[],p.wt?['آب ‎+'+fa(p.wt)]:[],p.jb?['بیکاری ‎−'+fa(p.jb,p.jb%1?1:0)]:[]).join('، ');
U.sheets.pj=function(){ const s=S(), q=E.pjNow(); let h=q?'<div class="card act"><div class="row"><b>'+q.n+'</b><span>'+fa(Math.round(q.p*100))+'٪ · '+days(q.left)+' مانده</span></div>'+pbar(q.p,'#5db0e8')+btn('pjx','رها کردن پروژه','sm danger')+'</div>':''; const D1=Object.keys(s.pjD||{}); if(D1.length) h+='<div class="card"><b>یادگارهای تو</b>'+D1.map(k=>{ const p=E.PJ.find(x=>x.id===k), d=s.pjD[k]; return p?row(p.n,(D.MONTHS?'':'')+(d.j?E.faD?E.faD(d.j[0]):d.j[0]:'')):''; }).join('')+'</div>';
  const L=E.pjList(); h+=L.sort((a,b)=>!!a.no-!!b.no).map(x=>'<div class="card"><div class="row"><b>'+x.p.n+'</b><span>'+E.money(x.cost)+' · '+days(x.p.d)+'</span></div><p class="mut">'+x.p.x+'</p><p class="ef">'+eff(x.p)+'</p>'+btn('pj:'+x.p.id,x.no||'آغاز پروژه',x.no?'ghost':'',!!x.no)+'</div>').join(''); return ['پروژهٔ ملی',h]; };
act('pjs',()=>{ U.openSheet('pj',U.sheets.pj); return true; }); act('pj',p=>{ const e=E.pjStart(p[1]); if(!e){ U.toast('کلنگ پروژه زده شد'); U.snd&&U.snd('big',30); } return e; });
act('pjx',()=>{ U.ask({t:'پروژه رها شود؟',x:'پولی که خرج شده برنمی‌گردد و رضایت مردم کم می‌شود.',b:[['رها کن','danger',()=>{ E.pjStop(); U.renderSheet(); }],['برگرد','ghost']]}); return true; });
act('cap',p=>{ const e=E.capBuild(p[1]); if(!e) U.toast(E.CAPN[p[1]].on+' آغاز شد'); return e; });

/* ───── رزمایش ───── */
wrap('mil',r=>{ const a=E.drillCan('solo'), b=E.drillCan('joint'); return [r[0],r[1]+'<h3>رزمایش</h3><div class="card">'+btn('drill:solo','رزمایش بزرگ','',!!a)+btn('drill:joint','رزمایش با دوستان','ghost',!!b)+'<p class="mut">'+(a?a+'. ':'')+'رزمایش بزرگ تا ده ماه حمله و دفاع را بالا می‌برد و همسایه‌ها را نگران می‌کند؛ رزمایش با دوستان رابطه می‌سازد.</p></div>']; });
act('drill',p=>{ const e=E.drill(p[1]); if(!e){ U.toast('رزمایش برگزار شد'); U.snd&&U.snd('war',40); } return e; });

/* ───── هدف پژوهشی ───── */
wrap('res',r=>{ const s=S(), g=s.rgoal; if(!g||!E.TECH[g]) return [r[0],'<p class="mut">روی فناوری قفل‌شده «هدف من» را بزن تا مسیرش خودکار پژوهش شود.</p>'+r[1]]; const L=E.resPath(g); return [r[0],'<div class="card adv6"><div class="row"><b>هدف پژوهشی: '+E.TECH[g].n+'</b><span>'+fa(L.length)+' گام مانده</span></div><p class="mut">'+L.slice(0,4).map(i=>E.TECH[i].n).join(' ← ')+(L.length>4?' ← …':'')+'</p>'+btn('rgoal:x','برداشتن هدف','sm ghost')+'</div>'+r[1]]; });
act('rgoal',p=>{ const e=E.resGoal(p[1]); if(!e&&p[1]!=='x') U.toast('جای خالی پژوهش خودکار به سوی این هدف پر می‌شود'); return e; });

/* ───── دستاوردها ───── */
const AK='iranshahr-ach'; const ach=()=>{ try{ return JSON.parse(ls.get(AK))||{}; }catch(e){ return {}; } };
const pop=document.createElement('div'); pop.id='ach'; pop.hidden=true; document.body.appendChild(pop); let aq=[]; function show(){ const ov=$('#over'); if(ov&&!ov.hidden) aq=[]; if(!aq.length){ pop.hidden=true; return; } const a=aq.shift(); pop.innerHTML='<i>★</i><span><small>دستاورد تازه</small><b>'+a.n+'</b>'+a.d+'</span>'; pop.hidden=true; void pop.offsetWidth; pop.hidden=false; U.snd&&U.snd('good',[20,30,20]); setTimeout(show,3600); }
E.onAch=n=>{ const A=ach(), f=n.filter(a=>!A[a.id]); f.forEach(a=>A[a.id]=1); if(!f.length) return; ls.set(AK,JSON.stringify(A)); const idle=!aq.length&&pop.hidden; aq.push(...f); if(idle) show(); };
U.sheets.ach=function(){ const A=ach(), n=E.ACH.filter(a=>A[a.id]).length; return ['دستاوردها','<div class="card"><div class="row"><b>'+fa(n)+' از '+fa(E.ACH.length)+'</b></div>'+pbar(n/E.ACH.length,'#d6a72c')+'</div><div class="acg">'+E.ACH.map(a=>'<div class="ac'+(A[a.id]?' on':'')+'"><i>★</i><span><b>'+a.n+'</b><small>'+a.d+'</small></span></div>').join('')+'</div>']; };
act('achs',()=>{ U.openSheet('ach',U.sheets.ach); return true; });
wrap('goals',r=>[r[0],r[1]+'<div class="card">'+btn('achs','دستاوردها: '+fa(E.ACH.filter(a=>ach()[a.id]).length)+' از '+fa(E.ACH.length),'')+'</div>']);
const oe=U.overExtra; U.overExtra=R=>{ const h=oe?oe(R):''; return h+(R.pj&&R.pj.length?'<div class="fx">یادگارها: <b>'+R.pj.join('، ')+'</b></div>':'')+'<div class="fx">دستاوردهای این بازی: '+fa(R.ach||0)+'</div>'; };

/* ───── موسیقی: سه حال، ساختهٔ همان لحظه ───── */
const MK='iranshahr-mus'; let mus=ls.get(MK)!=='0', ac=null, out=null, wet=null, nt=0, bar=0, mood='calm', tm=null, ph=0;
// فاصله‌ها بر پایهٔ شور و همایون با ربع‌پرده (سنت)
const SC={calm:[0,150,300,500,700,800,1000,1200],tense:[0,100,400,500,700,800,1000,1200],war:[0,100,400,500,700,800,1100,1200]}, BPM={calm:50,tense:58,war:92}, ROOT=146.83;
const hz=(c,o)=>ROOT*Math.pow(2,(c+1200*(o||0))/1200);
function start(){ if(!mus||ac) return; const A=window.AudioContext||window.webkitAudioContext; if(!A) return; try{ ac=new A(); out=ac.createGain(); out.gain.value=0.0001; out.gain.exponentialRampToValueAtTime(0.32,ac.currentTime+4); const lp=ac.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=3200; out.connect(lp); lp.connect(ac.destination); wet=ac.createDelay(1.2); wet.delayTime.value=0.42; const fb=ac.createGain(); fb.gain.value=0.36; const wg=ac.createGain(); wg.gain.value=0.45; wet.connect(fb); fb.connect(wet); wet.connect(wg); wg.connect(out); nt=ac.currentTime+0.3; tm=setInterval(sched,240); }catch(e){ ac=null; } }
function stop(){ if(!ac) return; clearInterval(tm); const a=ac; ac=null; try{ out.gain.cancelScheduledValues(a.currentTime); out.gain.setTargetAtTime(0.0001,a.currentTime,0.3); }catch(e){} setTimeout(()=>{ try{ a.close(); }catch(e){} },1400); }
function pluck(f,t,g,d){ [1,1.004,2.01].forEach((m,i)=>{ const o=ac.createOscillator(), v=ac.createGain(); o.type=i===2?'sine':'triangle'; o.frequency.value=f*m; const G=g*(i===2?0.28:0.5); v.gain.setValueAtTime(0.0001,t); v.gain.exponentialRampToValueAtTime(G,t+0.006); v.gain.exponentialRampToValueAtTime(0.0001,t+d*(i===2?0.5:1)); o.connect(v); v.connect(out); if(i===0) v.connect(wet); o.start(t); o.stop(t+d+0.05); }); }
function pad(f,t,d,g){ [1,1.5,2.003].forEach((m,i)=>{ const o=ac.createOscillator(), v=ac.createGain(), l=ac.createBiquadFilter(); o.type='sawtooth'; o.frequency.value=f*m*(1+(i-1)*0.0015); l.type='lowpass'; l.frequency.setValueAtTime(260,t); l.frequency.linearRampToValueAtTime(620,t+d*0.5); l.frequency.linearRampToValueAtTime(240,t+d); v.gain.setValueAtTime(0.0001,t); v.gain.exponentialRampToValueAtTime(g/(i+1.4),t+d*0.35); v.gain.exponentialRampToValueAtTime(0.0001,t+d*1.08); o.connect(l); l.connect(v); v.connect(out); o.start(t); o.stop(t+d*1.1); }); }
function drum(t,g,lo){ const o=ac.createOscillator(), v=ac.createGain(); o.frequency.setValueAtTime(lo?120:210,t); o.frequency.exponentialRampToValueAtTime(lo?46:130,t+0.16); v.gain.setValueAtTime(g,t); v.gain.exponentialRampToValueAtTime(0.0001,t+(lo?0.5:0.16)); o.connect(v); v.connect(out); o.start(t); o.stop(t+0.55); }
function sched(){ if(!ac||ac.state!=='running') return; if(nt<ac.currentTime) nt=ac.currentTime+0.1; while(nt<ac.currentTime+0.9){ const b=60/BPM[mood], T=nt, sc=SC[mood], R=Math.random; const prog=[0,0,3,4][Math.floor(bar/2)%4]; if(bar%2===0) pad(hz(sc[prog],-1),T,b*8.2,mood==='calm'?0.075:0.1);
    let k=ph; for(let i=0;i<8;i++){ const t=T+i*b/2+(R()-0.5)*0.02; const p=mood==='calm'?(i%4===0?0.8:0.3):mood==='tense'?(i%2===0?0.55:0.2):(i%2===0?0.7:0.35); if(R()<p){ k+=[-2,-1,-1,1,1,2][Math.floor(R()*6)]; if(k<0) k=1; if(k>9) k=7; const c=k>7?sc[k-7]+1200:sc[k]; pluck(hz(c,0),t,0.15*(i===0?1.2:0.8+R()*0.3),mood==='war'?0.8:1.9); if(mood==='calm'&&R()<0.14) pluck(hz(c,1),t+b/4,0.05,1.2); } } ph=bar%4===3?0:k;
    if(mood==='war') [[0,.42,1],[1,.16,0],[1.5,.2,0],[2,.36,1],[3,.18,0],[3.5,.24,0]].forEach(d=>drum(T+d[0]*b,d[1],d[2])); else if(mood==='tense'&&bar%2===1) [[0,.26,1],[2.5,.12,0],[3,.2,1]].forEach(d=>drum(T+d[0]*b,d[1],d[2]));
    nt+=b*4; bar++; if(bar%2===0) mood=want(); } }
function want(){ const s=S(); if(!s||!$('#start').hidden) return 'calm'; if(E.wars4&&E.wars4().length) return 'war'; if((E.dangers&&E.dangers().length)||(s.stat&&s.stat.sat<32)||(s.riv&&s.riv.on&&s.riv.p>58)) return 'tense'; return 'calm'; }
document.addEventListener('pointerdown',()=>{ if(mus&&!ac) start(); else if(ac&&ac.state==='suspended') ac.resume(); },true);
document.addEventListener('visibilitychange',()=>{ if(!ac) return; if(document.hidden) ac.suspend(); else ac.resume(); });
act('must',()=>{ mus=!mus; ls.set(MK,mus?'1':'0'); if(mus) start(); else stop(); U.renderSheet(); return true; });
wrap('menu',r=>[r[0],r[1].replace('<div class="btns col">'+btn('book','دفتر تصمیم‌ها',''),'<div class="btns col">'+btn('book','دفتر تصمیم‌ها','')+btn('achs','دستاوردها','')+btn('must','موسیقی: '+(mus?'روشن':'خاموش'),'ghost'))]);

/* ───── خوانایی: نوشتهٔ دست‌کم ۱۳ و دکمهٔ دست‌کم ۴۴ ───── */
const css=document.createElement('style'); css.textContent=`
.adv6{border-color:#2fb58f;background:#10291f}.adv6>b{display:block;margin-bottom:4px;color:#a8f0d0}.av{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:44px;text-align:right;border:1px solid #2c6b56;background:#143a2d;border-radius:10px;padding:7px 11px;margin-top:5px}.av b{display:block;font-size:14px;font-weight:700;color:#fff}.av small{font-size:13px;color:#a9d8c5;text-align:left;line-height:1.5}
.cps{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px 14px}.cps>.mut{grid-column:1/-1}.cp .b{width:100%;margin:3px 0}.cp small{display:block;font-size:13px;color:#9fb0c4}.pjc{border-color:#2f6d9a}.ef{margin:0 2px 6px;font-size:13px;color:#ffd98a}
.acg{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:7px}.ac{display:flex;gap:9px;align-items:center;border:1px solid #1f3147;background:#101c29;border-radius:12px;padding:9px 10px;opacity:.62}.ac i{font-style:normal;font-size:22px;color:#3b5470}.ac b{display:block;font-size:14px}.ac small{font-size:13px;color:#a9b8c9;line-height:1.5}.ac.on{opacity:1;border-color:#d6a72c;background:#2c2410}.ac.on i{color:#ffd24a}
#ach{position:fixed;z-index:35;top:calc(10px + env(safe-area-inset-top));left:27%;transform:translateX(-50%);max-width:46vw;display:flex;gap:11px;align-items:center;background:#2c2410f7;border:1px solid #ffd24a;border-radius:16px;padding:9px 18px 9px 14px;box-shadow:0 14px 40px #000b;font-size:13px;color:#e8dcc0;animation:ach 3.6s cubic-bezier(.2,1.1,.3,1) both;pointer-events:none}#ach i{font-style:normal;font-size:30px;color:#ffd24a;animation:achs .9s cubic-bezier(.2,1.6,.4,1) .15s both}#ach small{display:block;color:#ffd98a;font-size:13px}#ach b{display:block;font-size:16px;color:#fff}
@keyframes ach{0%{opacity:0;transform:translate(-50%,-26px) scale(.94)}14%{opacity:1;transform:translate(-50%,3px) scale(1.02)}20%,86%{opacity:1;transform:translate(-50%,0)}100%{opacity:0;transform:translate(-50%,-14px)}}@keyframes achs{0%{transform:scale(0) rotate(-120deg)}100%{transform:none}}
#sheet .body,#sheet .row,#ev p,#dlg p,#dlg ul{font-size:14px}.mut,.actc .ad,.off em,.off small,.gl2 em,.gl2 small,.log,.log small,.crow i,.crow small,.crow em,.row small,.slot,.seg button,.legend,.tier,.eqg span,.ad2,.hsel small,#ev .d,#ev .opts small,#ev .opts em,.dc em,.dc small,.nb small,.tech em,.tech small,.card.tech .mut,.edn,.fx,.sc span,#over td,#over th,.gl3,.pill,.relb .lb,#toasts .toast,#tour p,.lg,.lg small,.mm small{font-size:13px!important}
.b,.seg button,.era,#dlg .bt .b,#over .bt .b,#tour .tb .b{min-height:44px}.b.sm{padding:8px 13px}.b.xs{min-height:40px;font-size:13px;padding:4px 11px}.b{font-size:14px}.row.clk{min-height:44px}#sheet .x{width:44px;height:44px}.slot{min-height:56px}.crow{min-height:56px}
@media (max-height:520px) and (min-width:560px){#sheet .x{height:40px;width:44px}#tabs button{font-size:13px}#sheet .hd{padding:4px 12px 2px}#modes button{font-size:12px}.chip span,#legend{font-size:12px}#speed button,#menuBtn,#goal{height:38px}#top .l1{padding:2px 10px 1px}}
@media (max-width:559px){#ach{left:50%;max-width:88vw}}
`; document.head.appendChild(css);
})();
