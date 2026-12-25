/* ایرانشهر — صفحهٔ گزارش، رویداد و خبر روی تختهٔ کاغذی؛ بعد از evopts.js و پیش از icons.js. هیچ فایل دیگری عوض نمی‌شود. */
(function(){
const E=window.ENG, U=window.UI; if(!E||!U||typeof document==='undefined') return; const ev=document.getElementById('ev'); if(!ev||ev.dataset.skin) return; ev.dataset.skin=1;
const S=()=>U.getS(), $=q=>ev.querySelector(q); const P='panel/', I3=n=>'ic3/'+n+'.webp', I1=n=>'ic/'+n+'.webp';
/* ───── رنگ دکمه همیشه یک معنا دارد: سبزآبی = مردم و گفت‌وگو، طلایی = پول، ساختن و دانش، سورمه‌ای = امنیت، ایستادگی یا کنار ماندن ───── */
const K={open:['t',I3('talk')],deal:['t',I3('treaty')],bread:['t',I3('subsidy')],
 build:['g',I3('project')],sci:['g',I3('micro')],market:['g',I3('register')],save:['g',I3('wallet')],east:['g',I3('cargo')],
 firm:['s',I3('police')],resist:['s',I3('fist')],arms:['s',I1('stargear')],reach:['s',I3('network')],quiet:['s',I3('hourglass')], ok:['t',I3('stamp')],go:['g',I1('dossier')]};
const FX=[[/^budget:cut/,'save'],[/^budget:keep/,'market'],[/^budget:up/,'bread'],[/^budget:print/,'market'],[/^oppd:.*yes$|^dem:yes/,'open'],[/^oppd:.*talk$/,'deal'],[/^dem:half/,'save'],[/^oppd:.*no$/,'firm'],[/^dem:no|^edev:.*no$/,'quiet'],[/^edev:.*(yes|wait)$/,'market'],[/^edev:.*deal$/,'deal'],
 [/^xec:.*keep$|^echo:1/,'resist'],[/^xec:.*drop$|^echo:0/,'deal'],[/^xec:.*none$/,'quiet'],[/^rescue/,'build'],[/^x?peace|^offerPeace|^mou:yes|^deal/,'deal'],[/^first:0/,'arms'],[/^first:1/,'bread'],[/^first:2/,'build'],[/^levy/,'arms'],[/:talk$|:call:|:back$/,'deal'],[/:hit|:city|:fort|:stand|:ready/,'arms'],[/:none$|:sil:/,'quiet']];
function kind(p,k){ const o=p.ev.o[k]; if(p.ev.rep||p.ev.o.length===1) return o.go?'go':'ok'; if(o.go) return 'go'; let d=null; try{ d=E.decOf&&E.decOf(p,k); }catch(_){} if(d&&K[d.tg]) return d.tg; if(o.tg&&K[o.tg]) return o.tg;
  if(o.fx2) for(const [r,t] of FX) if(r.test(o.fx2)) return t; const e=o.e||{};
  if(e.sat>0&&(e.cash||0)<0) return 'bread'; if(e.sat>0) return 'open'; if((e.sup||0)>0||e.eq>0||e.mp>0) return 'resist'; if(e.rp>0) return 'sci'; if(e.cash) return e.cash>0?'market':'build'; if(e.pp<0) return 'deal'; return 'quiet'; }
const CAT={dg:I3('tension'),ec:I3('news'),dm:I3('people'),pol:I1('parliament'),eco:I1('coins'),mil:I1('swords'),int:I1('globe'),sci:I1('atom'),nat:I3('storm'),rep:I3('news')};
/* ───── ساختار: همان گره‌های بازی جابه‌جا می‌شوند تا ui.js بی‌تغییر کار کند ───── */
const box=$('.box'), mk=(c,t)=>{ const d=document.createElement(t||'div'); d.className=c; return d; };
const bd=mk('rbd'), hd=mk('rhd'), pl=mk('rpl'), mt=mk('rmt'), ci=mk('rci','img'), tx=mk('rtx'), sc=mk('rsc'); ci.alt=''; ci.src='ic/globe.webp';
tx.append($('.cat'),$('.d')); mt.append(ci,tx); pl.append($('h2')); hd.append(pl,mt,$('p')); sc.append(hd,$('.opts')); bd.append(sc); box.append(bd,mk('rclip','i'));
const st=document.createElement('style'); st.textContent=`
#ev .box{--w:74px;box-sizing:border-box;width:100%;background:none;border:0;border-radius:0;padding:32px 0 0;box-shadow:none;max-width:420px;max-height:calc(100vh - 16px);max-height:calc(100dvh - 16px);overflow:visible;display:flex;flex-direction:column;position:relative}
#ev .rbd{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;box-sizing:border-box;border:1px solid transparent;border-image-source:url(${P}frame.webp);border-image-slice:155 162 155 162 fill;border-image-width:var(--w);border-image-repeat:stretch;padding:46px 40px 44px;filter:drop-shadow(0 14px 30px #000a)}
#ev .rclip{position:absolute;top:0;left:50%;width:78px;height:81px;margin-left:-39px;background:url(${P}clip.webp) center/100% 100% no-repeat;pointer-events:none}
#ev .rhd{flex:0 0 auto}
#ev .rpl{margin:2px -8px 0;min-height:100px;display:flex;align-items:center;justify-content:center;background:url(${P}plate.webp) center/100% 100% no-repeat;padding:0 17%;box-sizing:border-box}
#ev .rpl h2{margin:0;color:#fdf3d8;text-align:center;font-weight:800;font-size:17px;line-height:1.35;text-shadow:0 1px 2px #0009}
#ev .rpl.m h2{font-size:15px}#ev .rpl.l{padding:0 15%}#ev .rpl.l h2{font-size:13.5px;line-height:1.4}
#ev .rmt{display:flex;align-items:center;gap:9px;margin:4px 10px 2px}
#ev .rci{width:42px;height:42px;object-fit:contain;flex:0 0 auto;filter:drop-shadow(0 2px 2px #0005)}
#ev .rtx{min-width:0;line-height:1.5}
#ev .cat{display:inline-block;background:#1f6a70;color:#fdf3d8;border-radius:4px;padding:0 9px;font-size:12px;font-weight:800}
#ev .d{color:#7a5a33;font-size:12.5px!important;font-weight:600}
#ev.dg .cat{background:#a62a22}#ev.ec .cat{background:#8a5a1a}#ev.big .cat{background:#a8741a}
#ev.big .rbd{filter:drop-shadow(0 0 12px #ffcf5a99) drop-shadow(0 14px 30px #000a)}#ev.dg .rbd{filter:drop-shadow(0 0 12px #ff4a3a99) drop-shadow(0 14px 30px #000a)}
#ev.dg .box,#ev.big .box,#ev.ec .box{border:0;box-shadow:none;background:none}
#ev .rsc{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;margin:12px -14px 0;padding:0 8px 4px;scrollbar-width:thin;scrollbar-color:#a8793a #0000}
#ev .rsc.more{-webkit-mask-image:linear-gradient(#000 calc(100% - 26px),#0003);mask-image:linear-gradient(#000 calc(100% - 26px),#0003)}
#ev .rsc p{margin:4px 12px 10px;color:#3a2814;font-weight:500;font-size:14.5px;line-height:1.85;text-align:right}
#ev .opts{display:flex;flex-direction:column;flex-wrap:nowrap;gap:7px}
#ev .opts .b{position:relative;display:flex;flex-direction:column;justify-content:center;align-items:stretch;margin:0;min-height:52px;width:100%;box-sizing:border-box;padding:8px 58px 9px 20px;text-align:right;background:none;border:1px solid transparent;border-radius:0;border-image-slice:24 74 24 74 fill;border-image-width:12px 27px;border-image-repeat:stretch;color:#fff;font-size:14.5px;font-weight:800;line-height:1.5;text-shadow:0 1px 2px #0008}
#ev .opts .kt{border-image-source:url(${P}b-teal.webp)}#ev .opts .kg{border-image-source:url(${P}b-gold.webp);color:#331c00;text-shadow:0 1px 0 #ffe7a088}#ev .opts .ks{border-image-source:url(${P}b-slate.webp)}
#ev .opts .bi{position:absolute;right:18px;top:50%;margin-top:-17px;width:34px;height:34px;object-fit:contain;filter:drop-shadow(0 1px 2px #0008)}
#ev .opts .bt,#ev .opts small,#ev .opts em{display:block;font-style:normal;margin:0}
#ev .opts small{color:#e4f6f3;font-weight:600;font-size:12.5px!important;line-height:1.55}#ev .opts small:empty{display:none}
#ev .opts em{color:#ffe3a0;font-weight:600;font-size:12.5px!important;line-height:1.55}
#ev .opts .kg small{color:#3d2300}#ev .opts .kg em{color:#5a2500}#ev .opts .ks small{color:#dfe8f2}
#ev .opts .one{text-align:center;padding-left:58px}
#ev .opts .b:active{transform:scale(.97);filter:brightness(1.12)}#ev .opts .b:focus-visible{outline:2px solid #ffe08a;outline-offset:1px}#ev .opts .b:disabled{opacity:.55;filter:grayscale(.6)}
#ev:not([hidden]) .box{animation:rin .42s cubic-bezier(.2,1.25,.4,1)}#ev:not([hidden]) .rclip{animation:rcl .5s .12s cubic-bezier(.2,1.5,.4,1) backwards}
@keyframes rin{from{opacity:0;transform:translateY(26px) rotate(-1.2deg) scale(.95)}}@keyframes rcl{from{opacity:0;transform:translateY(-26px)}}
#ev:not([hidden]) .opts .b{animation:rop .34s calc(.16s + var(--i,0)*.06s) cubic-bezier(.2,1.1,.4,1) backwards}@keyframes rop{from{opacity:0;transform:translateY(12px)}}
@media (prefers-reduced-motion:reduce){#ev .box,#ev .rclip,#ev .opts .b{animation:none!important}}
@media (max-width:400px){#ev{padding:8px}#ev .box{--w:64px}#ev .rbd{padding:41px 34px 38px}#ev .rpl{min-height:94px}}
@media (max-height:430px) and (min-width:560px){#ev{padding:4px 16px}#ev .box{--w:50px;max-width:790px;padding-top:12px;max-height:calc(100vh - 8px);max-height:calc(100dvh - 8px)}#ev .rclip{width:50px;height:52px;margin-left:-25px}#ev .rbd{padding:29px 32px 27px}#ev .rsc,#ev .rsc.more{display:flex;gap:14px;overflow:hidden;margin:0 -8px;padding:0;-webkit-mask-image:none;mask-image:none}#ev .rhd{flex:0 0 304px;overflow-y:auto;scrollbar-width:none;padding-bottom:4px}#ev .rpl{margin:0;min-height:92px}#ev .rmt{margin:2px 8px 0}#ev .rsc p{margin:4px 10px 6px;font-size:14px;line-height:1.75}#ev .opts{flex:0 0 auto;width:calc(100% - 318px);box-sizing:border-box;overflow-y:auto;padding:14px 2px 4px;scrollbar-width:thin;scrollbar-color:#a8793a #0000}#ev .opts::before,#ev .opts::after{content:'';margin:auto 0}#ev .opts .b{flex:0 0 auto;min-height:48px}}
.toast.rp{pointer-events:auto;cursor:pointer}`;
document.head.appendChild(st);
const more=()=>sc.classList.toggle('more',sc.scrollHeight-sc.clientHeight-sc.scrollTop>10); sc.addEventListener('scroll',more,{passive:true}); window.addEventListener('resize',more);
function dress(){ const p=E.pendingEvent, L=[...ev.querySelectorAll('.opts [data-ev]')]; if(!p||!p.ev||!L.length||L[0].dataset.k) return; const e=p.ev, n=e.t.length;
  pl.className='rpl'+(n>36?' l':n>22?' m':''); ci.src=e.rep&&!e.cat?CAT.rep:(CAT[e.cat]||CAT.rep); if(e.rep) $('.cat').textContent='گزارش';
  const s=S(); L.forEach((b,i)=>{ const o=e.o[+b.dataset.ev]; if(!o) return; const k=kind(p,+b.dataset.ev); b.dataset.k=k; b.classList.add('k'+K[k][0]); if(L.length===1) b.classList.add('one'); b.style.setProperty('--i',i);
    const t=mk('bt','span'); while(b.firstChild&&!(b.firstChild.nodeType===1&&/^(SMALL|EM)$/.test(b.firstChild.tagName))) t.append(b.firstChild); b.querySelectorAll('small,em').forEach(q=>q.childNodes.forEach(c=>{ if(c.nodeType===3) c.data=c.data.replace(/ (?=[\u200e\u200f\u2066-\u2069+\-−٪]*[۰-۹])/g,'\u00a0'); })); const im=mk('bi','img'); im.alt=''; im.src=K[k][1]; b.prepend(im,t);
    const c=-((o.e||{}).pp||0); if(o.nw&&s&&c>0&&s.pp<c){ b.disabled=true; const q=mk('','em'); q.textContent='قدرت سیاسی کافی نیست ('+E.fa(c)+')'; b.append(q); } });
  sc.scrollTop=0; requestAnimationFrame(more); }
new MutationObserver(dress).observe($('.opts'),{childList:true});
/* ───── خبرهای مهم به‌جای پیام گذرا، گزارش می‌شوند ───── */
/* E.report1(عنوان، متن، {cat, go:'eco', goT:'برگهٔ اقتصاد'}) از هر جای بازی */
const TAB={gov:'دولت',eco:'اقتصاد',mil:'نظامی',dip:'دیپلماسی',res:'پژوهش',int:'اطلاعات'};
E.report1=function(t,x,q){ q=q||{}; const o=[{t:'متوجه شدم',e:{},tg:null}]; if(q.go) o.push({t:'رفتن به برگهٔ '+TAB[q.go],e:{},tg:null,go:q.go}); E.queueEv({t,x,cat:q.cat||'pol',nodec:1,rep:1,o}); };
const R=[[/^جنگ$/,'mil','mil'],[/^جنگ هوایی$/,'mil','mil'],[/^شورش در /,'mil','mil'],[/^پادگان کم است/,'mil','mil'],[/^پشتیبانی خارجی از عراق/,'mil','dip'],[/^صلح با |^آتش‌بس$/,'int'],[/^(پیمان شکست|همسویی پایان یافت)$/,'int','dip'],
 [/^ابرتورم$|^بحران مالی$|^خدمات عمومی عقب افتاده$/,'eco','eco'],[/^(تحریم تازه|دخالت آمریکا|تحریم به خاطر جنگ)$/,'int','dip'],[/^(کودتای نیمه‌تمام|نظام تازه ایستاد|تغییر نظام|دولت خوابیده)$/,'pol','gov'],[/^قول شکسته$/,'dm','gov'],[/^میراث تو$/,'pol']];
const oa=E.onAlert; E.onAlert=function(t,x){ const s=S(), r=s&&!s.over&&!s.gd&&E.queueEv&&R.find(q=>q[0].test(t)); if(!r) return oa&&oa(t,x);
  s.rpT=s.rpT||{}; if(s.rpT[t]>s.day-45||(s.evq||[]).filter(q=>q.rep).length>=2) return oa&&oa(t,x); s.rpT[t]=s.day; E.report1(t,x,{cat:r[1],go:r[2]}); if(U.skipStop) U.skipStop(); };
/* پس از انتخاب: متن درست در دفتر روزها و باز شدن برگه */
const ce=E.chooseEvent; E.chooseEvent=function(k){ const p=E.pendingEvent, o=p&&p.ev.o[k], rep=p&&p.ev.rep, r=ce.apply(this,arguments), s=S(); if(rep&&s&&s.log){ const l=s.log.find(q=>q.t.indexOf('تصمیم: '+p.ev.t)===0); if(l) l.t='گزارش: '+p.ev.t; }
  if(o&&o.go) setTimeout(()=>{ if(ev.hidden){ const b=document.querySelector('#tabs button[data-tab="'+o.go+'"]'); if(b&&!b.hidden&&!b.disabled) b.click(); } },0); return r; };
if(!ev.hidden) dress();
})();
