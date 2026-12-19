/* فلات — رابط کاربری، نقشه و حلقهٔ بازی */
(function(){
const D=window.GD, W=window.WORLD, G=window.G, $=G.$, NS=G.NS, hasG=G.hasG;
const UI=G.ui={};
let S=null;
const el=(t,a,p)=>{const e=document.createElementNS(NS,t); for(const k in a) e.setAttribute(k,a[k]); if(p) p.appendChild(e); return e;};
const h=(s)=>{const d=document.createElement('div'); d.innerHTML=s.trim(); return d.firstChild;};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function tw(t,o){ if(hasG()) return gsap.to(t,o); applyEnd(t,o); }
function tf(t,f,o){ if(hasG()) return gsap.fromTo(t,f,o); applyEnd(t,o); }
function applyEnd(t,o){ const els=typeof t==='string'?document.querySelectorAll(t):(t.length!=null&&!t.nodeType?t:[t]); [...els].forEach(e=>{ if(!e||!e.style) return; if(o.opacity!=null) e.style.opacity=o.opacity; if(o.y!=null||o.yPercent!=null) e.style.transform=o.yPercent!=null?'translateY('+o.yPercent+'%)':'translateY('+o.y+'px)'; }); if(o.onComplete) setTimeout(o.onComplete,0); }

/* ---------- آیکون‌ها ---------- */
const IC={
 budget:'<svg viewBox="0 0 24 24" fill="none" stroke="#e9b85a" stroke-width="2"><ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/></svg>',
 mp:'<svg viewBox="0 0 24 24" fill="none" stroke="#8fd3ff" stroke-width="2"><circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.4"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M14.5 14.6c3.2-.8 6.5 1.2 6.5 5.4"/></svg>',
 sat:'<svg viewBox="0 0 24 24" fill="none" stroke="#5fd39b" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M8 14c1 1.6 2.4 2.4 4 2.4s3-.8 4-2.4M9 9.5h.01M15 9.5h.01"/></svg>',
 sup:'<svg viewBox="0 0 24 24" fill="none" stroke="#e3404f" stroke-width="2"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>',
 pc:'<svg viewBox="0 0 24 24" fill="none" stroke="#b48cff" stroke-width="2"><path d="M12 3l2.6 5.6L20 9.5l-4 4 1 5.8L12 16.6 7 19.3l1-5.8-4-4 5.4-.9z"/></svg>',
 pow:'<svg viewBox="0 0 24 24" fill="none" stroke="#f7dea0" stroke-width="2"><path d="M12 2l8 4v6c0 5-3.6 8.6-8 10-4.4-1.4-8-5-8-10V6z"/></svg>',
 eq:'<svg viewBox="0 0 24 24" fill="none" stroke="#ff9a6b" stroke-width="2"><path d="M4 18h16M6 18l2-6h8l2 6M9 12V8h6v4M15 9h5"/></svg>',
 map:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/></svg>',
 gov:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 10 12 4l9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18"/></svg>',
 res:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9V3"/></svg>',
 eco:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21V10l5 3V10l5 3V6l8 4v11z"/></svg>',
 mil:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20 18 6M14 4h6v6M6 14l4 4M3 21l3-3"/></svg>',
 wld:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/></svg>',
 pol:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
 dip:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 12l3 3 7-7"/><circle cx="12" cy="12" r="9"/></svg>',
 unr:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3c2 4 6 5 6 10a6 6 0 0 1-12 0c0-3 2-4 2-6 2 1 3 2 4-4z"/></svg>',
 dev:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/></svg>'
};

/* ---------- عنوان ---------- */
function drawWorld(svg,cls){
  svg.setAttribute('viewBox','0 0 '+W.w+' '+W.h);
  const g=el('g',{},svg);
  W.r.forEach(r=>{ el('path',{d:r.d,class:r.o==='IR'?'ir':''},g); });
  return g;
}
function titleScreen(){
  const tm=$('#tmap'); if(!tm.firstChild) drawWorld(tm);
  tm.setAttribute('viewBox','1260 330 560 420');
  show('#title');
  if(hasG()){
    gsap.fromTo(tm,{attr:{viewBox:'1100 250 900 680'}},{attr:{viewBox:'1300 360 460 360'},duration:14,ease:'sine.inOut',yoyo:true,repeat:-1});
    const tl=gsap.timeline();
    tl.fromTo('#logo span',{scale:1.6,opacity:0,filter:'blur(14px)'},{scale:1,opacity:1,filter:'blur(0px)',duration:1.3,ease:'expo.out'})
      .fromTo('#tsub span',{y:18,opacity:0},{y:0,opacity:1,duration:.6,ease:'back.out(2)',stagger:.12},'-=.6')
      .fromTo('#tline',{scaleX:0},{scaleX:1,duration:.8,ease:'power3.inOut'},'-=.3')
      .fromTo('.bigbtn',{y:30,opacity:0},{y:0,opacity:1,duration:.7,ease:'back.out(1.6)',stagger:.12},'-=.4');
  }
}
function show(id){ document.querySelectorAll('.scr').forEach(s=>s.classList.toggle('on','#'+s.id===id)); }

function selectScreen(){
  const box=$('#eras'); box.innerHTML='';
  ['e57','e84','e01'].forEach(k=>{
    const E=D.ERAS[k];
    const b=h(`<button class="era"><div class="yr">${E.label}</div><div class="nm">${esc(E.name)}</div><div class="sb">${esc(E.sub)}</div><span class="tag">آغاز ${E.label} · ${G.f(D.EVENTS[k].length)} رویداد تاریخی</span></button>`);
    b.onclick=()=>{ G.sfx.ok(); startGame(k); };
    box.appendChild(b);
  });
  show('#select');
  tf('.era',{x:-40,opacity:0},{x:0,opacity:1,duration:.6,ease:'back.out(1.7)',stagger:.1});
}

/* ---------- نقشه ---------- */
let map, cam, gR, gO, gL, gM, gFx, paths={}, over={}, labT={}, labP={}, vb, sel=null;
function buildMap(){
  map=$('#map'); map.innerHTML='';
  const defs=el('defs',{},map);
  const f=el('filter',{id:'glow',x:'-20%',y:'-20%',width:'140%',height:'140%'},defs);
  el('feGaussianBlur',{stdDeviation:'1.2',result:'b'},f); const m=el('feMerge',{},f); el('feMergeNode',{in:'b'},m); el('feMergeNode',{in:'SourceGraphic'},m);
  const pat=el('pattern',{id:'hatch',width:'2.4',height:'2.4',patternUnits:'userSpaceOnUse',patternTransform:'rotate(45)'},defs);
  el('rect',{width:'1.1',height:'2.4',fill:'rgba(0,0,0,.55)'},pat);
  const sea=el('radialGradient',{id:'seaG',cx:'62%',cy:'40%',r:'70%'},defs);
  el('stop',{offset:'0','stop-color':'#11414a'},sea); el('stop',{offset:'1','stop-color':'#061a1f'},sea);
  el('rect',{x:-4000,y:-4000,width:W.w+8000,height:W.h+8000,fill:'url(#seaG)'},map);
  cam=el('g',{},map);
  gR=el('g',{},cam); gO=el('g',{},cam); gFx=el('g',{},cam); gM=el('g',{},cam); gL=el('g',{},cam);
  W.r.forEach(r=>{
    const p=el('path',{d:r.d,class:'rg'+(r.k==='c'?' c':'')+(r.o==='IR'?' ir':''),'data-id':r.id},gR);
    paths[r.id]=p;
  });
  // برچسب استان‌ها
  W.r.forEach(r=>{ if(r.k!=='p') return; const t=el('text',{x:r.c[0],y:r.c[1],class:'pl','text-anchor':'middle','dominant-baseline':'middle'},gL); t.textContent=r.n; labP[r.id]=t; });
  vb={x:1380,y:330,w:340,h:340};
  fitVB(); setupPan();
}
function fitVB(){
  const rc=map.getBoundingClientRect(); const ar=(rc.width||400)/(rc.height||800);
  const cx=vb.x+vb.w/2, cy=vb.y+vb.h/2;
  vb.h=vb.w/ar; vb.x=cx-vb.w/2; vb.y=cy-vb.h/2;
  applyVB();
}
function applyVB(){
  vb.w=G.clamp(vb.w,40,W.w*1.1);
  map.setAttribute('viewBox',vb.x+' '+vb.y+' '+vb.w+' '+vb.h);
  scheduleLabels();
}
let labRaf=0;
function scheduleLabels(){ if(labRaf) return; labRaf=requestAnimationFrame(()=>{labRaf=0; sizeLabels();}); }
function pxPerUnit(){ const rc=map.getBoundingClientRect(); return (rc.width||400)/vb.w; }
function sizeLabels(){
  const k=pxPerUnit();
  for(const id in labT){ const t=labT[id]; const fs=+t.dataset.fs; const px=fs*k; t.style.display=(px<8||px>60)?'none':''; }
  const pfs=Math.max(0.9,11/k); const vis=k>3.4;
  for(const id in labP){ const t=labP[id]; t.setAttribute('font-size',pfs); t.setAttribute('stroke-width',pfs*0.18); t.style.display=vis?'':'none'; }
  for(const id in labT){ const t=labT[id]; t.setAttribute('stroke-width',(+t.dataset.fs)*0.16); if(vis && G.R[id] && G.R[id].k==='c'){} }
  // پنهان‌کردن برچسب کشورهای تقسیم‌شده وقتی برچسب استان‌ها پیداست
  ['IR','IQ','AF','PK','TM','SA'].forEach(t=>{ if(labT[t]&&vis) labT[t].style.display='none'; });
  // نشانگرهای محاصره
  gM.querySelectorAll('g.sg').forEach(g=>{ g.setAttribute('transform','translate('+g.dataset.x+','+g.dataset.y+') scale('+(Math.max(0.6,14/k/6))+')'); });
}
UI.labels=function(){
  gL.querySelectorAll('text.cl').forEach(t=>t.remove()); labT={};
  const acc={};
  G.RL.forEach(r=>{ const st=S.reg[r.id]; const t=st.ctrl; if(t==='DA'||t==='REB') return; const a=acc[t]||(acc[t]={x:0,y:0,a:0,max:0,bx:0,by:0}); a.x+=r.c[0]*r.a; a.y+=r.c[1]*r.a; a.a+=r.a; if(r.a>a.max){a.max=r.a;a.bx=r.c[0];a.by=r.c[1];} });
  for(const t in acc){
    const a=acc[t]; if(a.a<0.4) continue;
    const T=S.tags[t]; if(!T) continue;
    let x=a.x/a.a, y=a.y/a.a;
    if(t==='US'||t==='RU'||t==='SU'||t==='CA'||t==='FR'||t==='GB'||t==='NO'||t==='DK'||t==='NL') { x=a.bx; y=a.by; }
    const fs=G.clamp(Math.sqrt(a.a)*0.42,2.2,34);
    const tx=el('text',{x,y,class:'cl','text-anchor':'middle','dominant-baseline':'middle','font-size':fs},gL);
    tx.dataset.fs=fs; tx.textContent=T.n; labT[t]=tx;
  }
  sizeLabels();
};

/* ---------- رنگ‌آمیزی ---------- */
const MODES=[['pol','سیاسی'],['dip','روابط'],['unr','ناآرامی'],['dev','توسعه']];
function regColor(r){
  const st=S.reg[r.id], m=S.mode2;
  if(m==='pol'){ const T=S.tags[st.ctrl]; return T?T.c:'#333'; }
  if(m==='dip'){
    if(st.ctrl==='IR') return D.TAGS.IR.c;
    const T=S.tags[st.ctrl]; if(!T) return '#333';
    if(G.atWar(st.ctrl)) return '#b3202c';
    if(T.puppet) return '#2c8f73'; if(T.ally) return '#3fbf86';
    const v=T.rel; return v>=0?G.mix('#4a4f52','#58c48c',v/100):G.mix('#4a4f52','#d1453b',-v/100);
  }
  if(st.o!=='IR') return st.ctrl==='IR'?'#3b5f5a':'#23302f';
  if(m==='unr') return st.unrest>80?'#e3404f':G.mix('#2f6f5e',st.unrest>45?'#e88a3a':'#d8c25a',Math.min(1,st.unrest/(st.unrest>45?80:45)));
  if(m==='dev'){ const v=(st.dev-1)/4*0.6+Math.min(1,(st.civ+st.mil)/14)*0.4; return G.mix('#2a3c40','#f3cf7a',v); }
}
UI.repaint=function(){
  if(!S) return;
  G.RL.forEach(r=>{
    const st=S.reg[r.id]; const p=paths[r.id];
    p.style.fill=regColor(r);
    const occ=st.ctrl!==st.o && st.o!=='IR_OCC';
    if(occ&&!over[r.id]){ over[r.id]=el('path',{d:r.d,fill:'url(#hatch)','pointer-events':'none'},gO); }
    else if(!occ&&over[r.id]){ over[r.id].remove(); delete over[r.id]; }
  });
  UI.labels(); drawSieges();
};
function drawSieges(){
  gM.innerHTML='';
  const k=pxPerUnit();
  Object.values(S.reg).forEach(st=>{
    if(!st.siege||st.siege.p<1) return;
    const r=G.R[st.id]; const ours=st.siege.by==='IR';
    const g=el('g',{class:'sg'},gM); g.dataset.x=r.c[0]; g.dataset.y=r.c[1];
    g.setAttribute('transform','translate('+r.c[0]+','+r.c[1]+') scale('+(Math.max(0.6,14/k/6))+')');
    el('circle',{r:5.2,fill:'rgba(4,12,14,.85)',stroke:ours?'#5fd39b':'#ff6b5e','stroke-width':0.8},g);
    const a=st.siege.p/100*Math.PI*2, R=4.1;
    const x=Math.sin(a)*R, y=-Math.cos(a)*R;
    if(st.siege.p>=99.5) el('circle',{r:R,fill:'none',stroke:ours?'#5fd39b':'#ff6b5e','stroke-width':1.4},g);
    else el('path',{d:`M0 ${-R} A${R} ${R} 0 ${a>Math.PI?1:0} 1 ${x} ${y}`,fill:'none',stroke:ours?'#5fd39b':'#ff6b5e','stroke-width':1.4,'stroke-linecap':'round'},g);
    const tx=el('text',{'text-anchor':'middle','dominant-baseline':'central','font-size':3.6,fill:'#fff','stroke-width':0},g); tx.textContent=G.f(st.siege.p);
    if(S.focus===st.id) el('circle',{r:6.6,fill:'none',stroke:'#f7dea0','stroke-width':0.6,'stroke-dasharray':'1.4 1'},g);
  });
}
UI.capture=function(id,ours){
  if(!S||!paths[id]) return; const r=G.R[id]; const st=S.reg[id];
  paths[id].style.fill=regColor(r);
  if(ours) G.sfx.cap(); else G.sfx.bad();
  const c=el('circle',{cx:r.c[0],cy:r.c[1],r:2,fill:'none',stroke:ours?'#5fd39b':'#ff6b5e','stroke-width':1.2},gFx);
  const R=Math.max(10,Math.sqrt(r.a)*3);
  if(hasG()) gsap.fromTo(c,{attr:{r:1},opacity:1},{attr:{r:R},opacity:0,duration:1.4,ease:'expo.out',onComplete:()=>c.remove()}); else setTimeout(()=>c.remove(),800);
  if(hasG()) gsap.fromTo(paths[id],{filter:'brightness(2.2)'},{filter:'brightness(1)',duration:1.1,ease:'power2.out'});
  const occ=st.ctrl!==st.o;
  if(occ&&!over[id]) over[id]=el('path',{d:r.d,fill:'url(#hatch)','pointer-events':'none'},gO);
  if(!occ&&over[id]){ over[id].remove(); delete over[id]; }
  dirtyLabels=true;
};
let dirtyLabels=false;

/* ---------- جابه‌جایی و بزرگ‌نمایی ---------- */
function setupPan(){
  const pts=new Map(); let start=null, moved=0, pinch=null;
  const toUnits=(cx,cy)=>{ const rc=map.getBoundingClientRect(); return [vb.x+(cx-rc.left)/rc.width*vb.w, vb.y+(cy-rc.top)/rc.height*vb.h]; };
  map.addEventListener('pointerdown',e=>{
    try{ map.setPointerCapture(e.pointerId);}catch(x){}
    pts.set(e.pointerId,{x:e.clientX,y:e.clientY,t:e.target});
    if(pts.size===1){ start={x:e.clientX,y:e.clientY,vx:vb.x,vy:vb.y,t:e.target}; moved=0; }
    if(pts.size===2){ const [a,b]=[...pts.values()]; pinch={d:Math.hypot(a.x-b.x,a.y-b.y),w:vb.w,c:toUnits((a.x+b.x)/2,(a.y+b.y)/2)}; }
    if(hasG()) gsap.killTweensOf(vb);
  });
  map.addEventListener('pointermove',e=>{
    if(!pts.has(e.pointerId)) return;
    pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
    const rc=map.getBoundingClientRect();
    if(pts.size===1&&start){
      const dx=e.clientX-start.x, dy=e.clientY-start.y; moved=Math.max(moved,Math.hypot(dx,dy));
      if(moved>5){ vb.x=start.vx-dx/rc.width*vb.w; vb.y=start.vy-dy/rc.height*vb.h; applyVB(); }
    } else if(pts.size===2&&pinch){
      const [a,b]=[...pts.values()]; const d=Math.hypot(a.x-b.x,a.y-b.y); moved=99;
      const nw=G.clamp(pinch.w*pinch.d/Math.max(10,d),40,W.w*1.1);
      const mx=(a.x+b.x)/2, my=(a.y+b.y)/2;
      vb.w=nw; vb.h=nw*rc.height/rc.width;
      vb.x=pinch.c[0]-(mx-rc.left)/rc.width*vb.w; vb.y=pinch.c[1]-(my-rc.top)/rc.height*vb.h; applyVB();
    }
  });
  const up=e=>{
    const had=pts.has(e.pointerId); pts.delete(e.pointerId);
    if(pts.size<2) pinch=null;
    if(had&&pts.size===0&&start&&moved<=6){ const id=start.t&&start.t.getAttribute&&start.t.getAttribute('data-id'); tapRegion(id); }
    if(pts.size===0) start=null;
  };
  map.addEventListener('pointerup',up); map.addEventListener('pointercancel',up);
  map.addEventListener('wheel',e=>{ e.preventDefault(); zoomAt(e.deltaY>0?1.15:1/1.15,e.clientX,e.clientY); },{passive:false});
  window.addEventListener('resize',()=>{ if(S) fitVB(); });
}
function zoomAt(f,cx,cy){
  const rc=map.getBoundingClientRect(); if(cx==null){cx=rc.left+rc.width/2;cy=rc.top+rc.height/2;}
  const ux=vb.x+(cx-rc.left)/rc.width*vb.w, uy=vb.y+(cy-rc.top)/rc.height*vb.h;
  const nw=G.clamp(vb.w*f,40,W.w*1.1), nh=nw*rc.height/rc.width;
  const to={x:ux-(cx-rc.left)/rc.width*nw, y:uy-(cy-rc.top)/rc.height*nh, w:nw, h:nh};
  if(hasG()) gsap.to(vb,{...to,duration:.45,ease:'power3.out',onUpdate:applyVB}); else { Object.assign(vb,to); applyVB(); }
}
function flyTo(cx,cy,w){
  const rc=map.getBoundingClientRect(); const ar=(rc.width||400)/(rc.height||800);
  const h2=w/ar; const to={x:cx-w/2,y:cy-h2/2-h2*0.12,w,h:h2};
  if(hasG()) gsap.to(vb,{...to,duration:1.2,ease:'power3.inOut',onUpdate:applyVB}); else { Object.assign(vb,to); applyVB(); }
}

/* ---------- HUD ---------- */
function hudInit(){
  $('#modes').innerHTML=MODES.map(([k,n])=>`<button data-m="${k}" class="${k===S.mode2?'on':''}">${IC[k]}<span>${n}</span></button>`).join('');
  $('#modes').querySelectorAll('button').forEach(b=>b.onclick=()=>{ S.mode2=b.dataset.m; $('#modes').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b)); G.sfx.tap(); UI.repaint(); });
  document.querySelectorAll('.spd').forEach(b=>b.onclick=()=>{ setSpeed(+b.dataset.s); G.sfx.tap(); });
  $('#snd').onclick=()=>{ G.muted=!G.muted; $('#snd').style.opacity=G.muted?.4:1; };
  $('#zin').onclick=()=>zoomAt(1/1.5); $('#zout').onclick=()=>zoomAt(1.5);
  $('#zir').onclick=()=>flyTo(1555,440,260);
  const tabs=[['map','نقشه'],['gov','دولت'],['res','پژوهش'],['eco','اقتصاد'],['mil','ارتش'],['wld','جهان']];
  $('#nav').innerHTML=tabs.map(([k,n])=>`<button data-t="${k}" class="${k==='map'?'on':''}">${IC[k]}<span>${n}</span><i class="dot"></i></button>`).join('');
  $('#nav').querySelectorAll('button').forEach(b=>b.onclick=()=>{ G.sfx.tap(); openTab(b.dataset.t); });
  $('#pClose').onclick=()=>openTab('map');
  hud();
}
function setSpeed(s){ S.speed=s; document.querySelectorAll('.spd').forEach(b=>b.classList.toggle('on',+b.dataset.s===s)); }
let lastE=null;
function hud(){
  const ir=S.ir; const e=lastE||G.econ();
  $('#date').textContent=G.jstr(S.jal);
  const chips=[
    ['budget',G.f(ir.budget),(e.net>=0?'+':'−')+G.f1(Math.abs(e.net))+'/روز','store'],
    ['mp',G.f(ir.mp)+'هزار','نیروی انسانی','store'],
    ['sat',G.f(ir.sat)+'٪','رضایت مردم'],
    ['sup',G.f1(ir.sup)+'م','حامیان نظام'],
    ['pc',G.f(ir.pc),'قدرت سیاسی'],
    ['eq',G.f(ir.equip),'جنگ‌افزار'],
    ['pow',G.f(G.natPower()),'قدرت ملی']
  ];
  const box=$('#chips');
  if(!box.children.length){
    box.innerHTML=chips.map(c=>`<div class="chip" data-k="${c[0]}">${IC[c[0]==='eq'?'eq':c[0]]}<b></b><i></i>${c[3]?'<span class="plus">+</span>':''}</div>`).join('');
    box.querySelectorAll('.chip').forEach(c=>c.onclick=()=>{ G.sfx.tap(); if(c.querySelector('.plus')) openStore(); else if(c.dataset.k==='sat'||c.dataset.k==='sup'||c.dataset.k==='pc') openTab('gov'); else if(c.dataset.k==='eq') openTab('mil'); });
  }
  chips.forEach((c,i)=>{ const ch=box.children[i]; ch.querySelector('b').textContent=c[1]; ch.querySelector('i').textContent=c[2]; });
  const bud=box.children[0]; bud.style.borderColor=ir.budget<0?'rgba(255,107,94,.8)':'';
  const sat=box.children[2]; sat.querySelector('b').style.color=ir.sat<30?'#ff6b5e':ir.sat>60?'#5fd39b':'';
  // نقطهٔ پژوهش آزاد
  const dot=$('#nav [data-t="res"] .dot'); if(dot) dot.style.display=S.research.act.length<G.slots()?'block':'none';
}
UI.war=function(){
  const wb=$('#warbar'); wb.innerHTML='';
  S.wars.forEach(w=>{
    const T=S.tags[w.e];
    let score;
    if(w.e==='REB') score=1-G.ctrlRegs('REB').length/31;
    else { const theirs=G.regsOf(w.e), ours=G.irRegs(); const a=theirs.filter(r=>r.ctrl==='IR').length/Math.max(1,theirs.length), b=ours.filter(r=>r.ctrl===w.e).length/31; score=G.clamp(0.5+a*0.8-b*1.6,0,1); }
    const p=h(`<div class="warpill"><span>⚔ ${esc(T.n)}</span><span class="sc"><i style="width:${Math.round(score*100)}%"></i></span><span>${S.stance==='atk'?'تهاجمی':'پدافندی'}</span></div>`);
    p.onclick=()=>openTab('mil'); wb.appendChild(p);
  });
};

/* ---------- خبر و اعلان ---------- */
const newsQ=[]; let tickBusy=false;
G.news=function(t,tone){
  if(!S) return;
  S.log.unshift({d:S.jal.slice(),t,tone}); if(S.log.length>80) S.log.pop();
  newsQ.push(t); runTicker();
  if(tone) toast(t,tone);
};
function toast(t,tone){
  const b=$('#toasts'); if(b.children.length>2) b.firstChild.remove();
  const d=h(`<div class="toast ${tone||''}">${esc(t)}</div>`); b.appendChild(d);
  tf(d,{y:-16,opacity:0,scale:.9},{y:0,opacity:1,scale:1,duration:.45,ease:'back.out(2)'});
  setTimeout(()=>tw(d,{opacity:0,y:-10,duration:.4,ease:'power2.in',onComplete:()=>d.remove()}),2800);
}
UI.toast=toast;
function runTicker(){
  if(tickBusy||!newsQ.length) return; tickBusy=true;
  const t=$('#tick'); t.textContent='◆ '+newsQ.shift();
  const wv=t.parentNode.getBoundingClientRect().width||400, tw0=t.getBoundingClientRect().width||300;
  if(hasG()) gsap.fromTo(t,{x:-wv},{x:tw0+20,duration:Math.max(6,(wv+tw0)/70),ease:'none',onComplete:()=>{tickBusy=false;runTicker();}});
  else setTimeout(()=>{tickBusy=false;runTicker();},3000);
}

/* ---------- برگهٔ ناحیه ---------- */
function tapRegion(id){
  if(!S) return;
  if(sel&&paths[sel]) paths[sel].classList.remove('sel');
  if(!id){ closeSheet(); return; }
  sel=id; paths[id].classList.add('sel'); paths[id].parentNode.appendChild(paths[id]);
  G.sfx.tap(); renderSheet(true);
}
function closeSheet(){ if(sel&&paths[sel]) paths[sel].classList.remove('sel'); sel=null; tw('#sheet',{yPercent:110,duration:.35,ease:'power3.in'}); }
function bar(v,c){ return `<div class="bar"><i style="width:${G.clamp(v,0,100)}%;background:${c}"></i></div>`; }
function st(l,v,extra){ return `<div class="st"><i>${l}</i><b>${v}</b>${extra||''}</div>`; }
function act(k,t,sm,cls,dis){ return `<button class="act ${cls||''}" data-a="${k}" ${dis?'disabled':''}>${t}<small>${sm}</small></button>`; }
function renderSheet(anim){
  const sh=$('#sheet'); const id=sel; if(!id) return;
  const r=G.R[id], s=S.reg[id];
  const ctrlT=S.tags[s.ctrl]; const ownT=S.tags[s.o]||ctrlT;
  let html=`<div class="grab"></div>`;
  if(s.o==='IR'){
    const occ=s.ctrl!=='IR';
    html+=`<div class="shh"><div class="flag" style="background:${D.TAGS.IR.c}"></div><div><h3>استان ${esc(r.n)}</h3><div class="mut">${occ?'در اشغال '+esc(ctrlT.n):'استاندار: '+esc(s.gov.n)+' · '+D.TRAITS[s.gov.tr].n}</div></div><button class="x" data-a="close">✕</button></div>`;
    html+=`<div class="stats">${st('جمعیت',G.f1(s.pop)+' میلیون')}${st('توسعه',G.f(s.dev)+' از ۵')}${st('راه و لجستیک',G.f(s.road)+' از ۵')}${st('کارخانهٔ اقتصادی',G.f(s.civ))}${st('کارخانهٔ نظامی',G.f(s.mil))}${st('پادگان',`<span title="زمینی">🪖${G.f(s.bar.l)}</span> <span>✈${G.f(s.bar.a)}</span> <span>⚓${G.f(s.bar.s)}</span>`)}</div>`;
    html+=`<div class="st" style="margin-bottom:6px"><i>ناآرامی ${s.rebel>0?'· خطر شورش مسلحانه':''}</i><b style="color:${s.unrest>70?'#ff6b5e':s.unrest>40?'#e9b85a':'#5fd39b'}">${G.f(s.unrest)}٪</b>${bar(s.unrest,s.unrest>70?'#e3404f':'#e9b85a')}</div>`;
    if(s.q.length){ html+=`<div class="sec">در حال ساخت</div>`+s.q.map(q=>`<div class="qitem"><span>${G.BUILD[q.k].n}</span>${bar(q.p/q.d*100,'#33c2ab')}<span class="mut">${G.f((q.d-q.p))} روز</span></div>`).join(''); }
    if(occ){
      html+=`<div class="sec">جبهه</div><div class="acts">${act('focus','تمرکز حمله برای آزادسازی','نیروها این استان را در اولویت می‌گیرند','war')}</div>`;
    } else {
      const B=G.BUILD, cb=k=>G.canBuild(s,k);
      html+=`<div class="sec">ساخت و توسعه</div><div class="acts">`+
        act('b:civ','🏭 '+B.civ.n,G.f(B.civ.c)+' بودجه · درآمد',cb('civ')?'':'hot',!!cb('civ'))+
        act('b:mil','⚙ '+B.mil.n,G.f(B.mil.c)+' بودجه · جنگ‌افزار','',!!cb('mil'))+
        act('b:road','🛣 '+B.road.n,G.f(B.road.c)+' · سرعت ساخت و تدارکات','',!!cb('road'))+
        act('b:dev','🏗 '+B.dev.n,G.f(B.dev.c)+' · توسعه و آرامش','',!!cb('dev'))+
        act('b:bl','🪖 '+B.bl.n,G.f(B.bl.c)+' · لشکر زمینی','',!!cb('bl'))+
        act('b:ba','✈ '+B.ba.n,G.f(B.ba.c)+' · نیروی هوایی','',!!cb('ba'))+
        (s.coast?act('b:bs','⚓ '+B.bs.n,G.f(B.bs.c)+' · نیروی دریایی','',!!cb('bs')):'')+`</div>`;
      html+=`<div class="sec">امنیت و جامعه</div><div class="acts">`+
        act('patrol','گشت امنیتی','۱۰ قدرت سیاسی · ناآرامی کم، رضایت کمی پایین','',S.ir.pc<10)+
        act('dialog','گفت‌وگوی محلی','۴۰ بودجه · ناآرامی و رضایت بهتر','',S.ir.budget<40)+
        act('gov','عزل و نصب استاندار','۱۵ قدرت سیاسی','',S.ir.pc<15)+`</div>`;
    }
  } else {
    const T=ctrlT; const isT=s.ctrl;
    const war=G.atWar(isT);
    const occ=s.ctrl!==s.o && s.o!=='IR';
    html+=`<div class="shh"><div class="flag" style="background:${T.c}"></div><div><h3>${esc(T.n)}</h3><div class="mut">${esc(r.n)}${occ?' · در تصرف '+esc(T.n)+' (اصل: '+esc(ownT.n)+')':''}</div></div><button class="x" data-a="close">✕</button></div>`;
    if(isT==='IR'){
      html+=`<div class="mut" style="margin:6px 0 10px">این منطقه در کنترل ایران است.</div>`;
    } else if(isT==='REB'||isT==='DA'){
      html+=`<div class="mut" style="margin:6px 0 10px">${isT==='REB'?'شورشیان مسلح کنترل این منطقه را دارند. ارتش می‌تواند آن را پس بگیرد.':'گروهی مسلح و افراطی این منطقه را در دست دارد.'}</div>`;
      if(war) html+=`<div class="acts">${act('focus','تمرکز حمله','آزادسازی این منطقه','war')}</div>`;
    } else {
      const relC=T.rel>=0?'#5fd39b':'#ff6b5e';
      const bl={W:'بلوک غرب',E:'بلوک شرق',N:'مستقل'}[T.b];
      html+=`<div class="stats">${st('رابطه با ایران',`<span style="color:${relC}">${G.sg(T.rel)}</span>`,bar((T.rel+100)/2,relC))}${st('قدرت',G.f(T.p))}${st('جهت‌گیری',bl)}</div>`;
      html+=`<div class="stats">${st('نفوذ سیاسی',G.f(T.inf.pol)+'٪',bar(T.inf.pol,'#b48cff'))}${st('نفوذ امنیتی',G.f(T.inf.sec)+'٪',bar(T.inf.sec,'#8fd3ff'))}${st('نفوذ نظامی',G.f(T.inf.mil)+'٪',bar(T.inf.mil,'#ff9a6b'))}</div>`;
      const status=[T.puppet?'دولت همسو':'',T.ally?'متحد':'',S.trade[isT]?'قرارداد تجاری':'',war?'در جنگ با ایران':'',T.just>0?'توجیه جنگ: '+G.f(T.just)+' روز':''].filter(Boolean);
      if(status.length) html+=`<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px">${status.map(x=>`<span class="pill">${x}</span>`).join('')}</div>`;
      const aw=S.aiw.filter(x=>x.a===isT||x.b===isT); if(aw.length) html+=`<div class="mut" style="margin-bottom:6px">⚔ در جنگ با ${aw.map(x=>esc(S.tags[x.a===isT?x.b:x.a].n)).join('، ')}</div>`;
      if(war){
        html+=`<div class="sec">جنگ</div><div class="acts">${act('focus','تمرکز حمله روی این منطقه','پیشروی استان‌به‌استان','war')}${act('peace','پیشنهاد صلح','بسته به وضع جبهه','',false)}</div>`;
      } else if(!T.puppet){
        const avgInf=(T.inf.pol+T.inf.sec+T.inf.mil)/3;
        const adj=G.ctrlRegs(isT).some(x=>G.R[x.id].nb.some(n=>S.reg[n]&&S.reg[n].ctrl==='IR')||(S.ir.navy>0&&(G.R[x.id].sea||[]).length));
        html+=`<div class="sec">دیپلماسی و اقتصاد</div><div class="acts">`+
          act('rel','بهبود روابط','۱۵ قدرت سیاسی'+(T.cool?' · '+G.f(T.cool)+' ماه صبر':''),'',S.ir.pc<15||T.cool>0)+
          act('trade',S.trade[isT]?'لغو قرارداد تجاری':'قرارداد تجاری',S.trade[isT]?'درآمد کم می‌شود':'۲۰ قدرت سیاسی · رابطه ۱۰+','',!S.trade[isT]&&(S.ir.pc<20||T.rel<10))+
          act('fdi','درخواست سرمایه‌گذاری','۲۵ قدرت سیاسی · رابطه ۳۰+','',S.ir.pc<25||T.rel<30)+
          act('ally','پیمان اتحاد','نفوذ ۶۰٪ و رابطه ۵۰+','hot',T.ally||avgInf<60||T.rel<50)+`</div>`;
        html+=`<div class="sec">نفوذ</div><div class="acts">`+
          act('inf:pol','نفوذ سیاسی','۶۰ بودجه · ۸ قدرت سیاسی','',S.ir.budget<60||S.ir.pc<8)+
          act('inf:sec','نفوذ امنیتی','۸۰ بودجه · ۱۰ قدرت سیاسی','',S.ir.budget<80||S.ir.pc<10)+
          act('inf:mil','نفوذ نظامی','۶۰ بودجه · ۴۰ جنگ‌افزار','',S.ir.budget<60||S.ir.equip<40)+
          act('puppet','تشکیل دولت همسو','نفوذ ۸۵٪ · ۸۰ قدرت سیاسی','hot',avgInf<85||S.ir.pc<80)+`</div>`;
        html+=`<div class="sec">نظامی</div><div class="acts">`+
          (T.just>0?act('x','در حال توجیه جنگ',G.f(T.just)+' روز مانده','',true):
           T.justDone?act('declare','اعلان جنگ','رضایت ۴− · روابط جهانی بدتر','war',!adj):
           act('justify','توجیه جنگ','۵۰ قدرت سیاسی · ۳۰ روز','',S.ir.pc<50||T.ally))+
          `</div>${!adj?'<div class="mut" style="margin-top:6px">برای جنگ مرز مشترک یا نیروی دریایی لازم است.</div>':''}`;
      } else {
        html+=`<div class="mut" style="margin:6px 0">دولت همسو: سالانه بخشی از درآمدش به ایران می‌رسد و در جنگ کمک می‌کند.</div>`;
      }
    }
  }
  sh.innerHTML=html;
  sh.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>sheetAct(b.dataset.a));
  if(anim){ tf(sh,{yPercent:110},{yPercent:0,duration:.55,ease:'back.out(1.2)'}); tf(sh.querySelectorAll('.act,.st'),{y:14,opacity:0},{y:0,opacity:1,duration:.35,ease:'power3.out',stagger:.02,delay:.12}); }
}
function sheetAct(a){
  const s=S.reg[sel]; const T=S.tags[s.ctrl]; const ir=S.ir;
  G.sfx.tap();
  if(a==='close') return closeSheet();
  if(a.startsWith('b:')){ const err=G.build(s,a.slice(2)); if(err) toast(err,'r'); else { G.sfx.ok(); toast(G.BUILD[a.slice(2)].n+' در صف ساخت','g'); } }
  else if(a==='patrol'){ ir.pc-=10; s.sec+=25; s.unrest=Math.max(0,s.unrest-8); ir.sat-=0.4; toast('گشت امنیتی در '+G.R[sel].n,'g'); }
  else if(a==='dialog'){ ir.budget-=40; s.unrest=Math.max(0,s.unrest-12); ir.sat+=0.4; toast('گفت‌وگو با معتمدان محلی','g'); }
  else if(a==='gov'){ return pickPerson('استاندار '+G.R[sel].n,['local','sec','plan','pop','tech'],p=>{ ir.pc-=15; s.gov=p; const TR=p.tr; if(TR==='local'||TR==='pop') s.unrest=Math.max(0,s.unrest-10); if(TR==='sec') s.sec+=20; if(TR==='plan'||TR==='tech') s.q.forEach(q=>q.p+=q.d*0.15); renderSheet(); }); }
  else if(a==='focus'){ S.focus=sel; if(S.stance!=='atk'){ S.stance='atk'; toast('ارتش به حالت تهاجمی رفت','g'); } else toast('تمرکز حمله روی '+G.R[sel].n,'g'); drawSieges(); UI.war(); }
  else if(a==='peace'){ peaceAsk(s.ctrl); return; }
  else if(a==='rel'){ ir.pc-=15; T.rel=Math.min(100,T.rel+10); T.cool=2; toast('روابط با '+T.n+' بهتر شد','g'); }
  else if(a==='trade'){ if(S.trade[T.id]){ delete S.trade[T.id]; T.rel-=5; } else { ir.pc-=20; S.trade[T.id]=1; T.rel+=4; toast('قرارداد تجاری با '+T.n,'g'); } }
  else if(a==='fdi'){ ir.pc-=25; G.queueFDI(T.id); T.rel+=2; G.checkEvents(); }
  else if(a==='ally'){ T.ally=true; T.rel+=8; G.applyRel(T.b==='W'?{east:-3}:T.b==='E'?{west:-3}:{}); toast('پیمان اتحاد با '+T.n,'g'); G.sfx.ok(); }
  else if(a.startsWith('inf:')){ const k=a.slice(4); const g=12*(1+S.mod.infl); if(k==='pol'){ir.budget-=60;ir.pc-=8;} else if(k==='sec'){ir.budget-=80;ir.pc-=10;} else {ir.budget-=60;ir.equip-=40;} T.inf[k]=Math.min(100,T.inf[k]+g); T.rel+=1; if(Math.random()<0.12){ T.rel-=12; toast('عملیات نفوذ در '+T.n+' لو رفت','r'); } else toast('نفوذ در '+T.n+' بیشتر شد','g'); }
  else if(a==='puppet'){ ir.pc-=80; T.puppet=true; T.ally=true; T.rel=Math.max(T.rel,50); G.applyRel({all:-3}); G.news(T.n+' به دولتی همسو با ایران تبدیل شد','g'); G.sfx.cap(); UI.repaint(); }
  else if(a==='justify'){ ir.pc-=50; T.just=1; T.justDays=30; toast('توجیه جنگ با '+T.n+' آغاز شد'); }
  else if(a==='declare'){ T.justDone=false; G.declareWar(T.id,{byUs:true,aggr:0.6}); S.stance='atk'; UI.repaint(); }
  hud(); renderSheet();
}

/* ---------- انتخاب فرد (عزل و نصب) ---------- */
function pickPerson(title,traits,cb){
  const c=[0,1,2].map(()=>G.mkPerson(traits));
  modal(`<div class="ev"><div class="band" style="background:#6b4fb8"><b>عزل و نصب</b></div><h4>${esc(title)}</h4><p>یکی از نامزدها را منصوب کن.</p><div class="opts">${c.map((p,i)=>`<button class="opt" data-i="${i}">${esc(p.n)}<div class="fx"><em class="g">${D.TRAITS[p.tr].n}: ${esc(D.TRAITS[p.tr].d)}</em></div></button>`).join('')}<button class="opt" data-i="-1">انصراف</button></div></div>`,i=>{ if(i>=0){ cb(c[i]); G.sfx.ok(); } });
}

/* ---------- مدال رویداد ---------- */
let mOpen=false, mPrevSpeed=1;
UI.modalOpen=()=>mOpen;
function modal(html,onPick){
  const m=$('#modal'); m.innerHTML=html; m.classList.add('on'); mOpen=true;
  if(S&&S.speed){ mPrevSpeed=S.speed; }
  const card=m.querySelector('.ev');
  if(hasG()){
    gsap.fromTo(m,{opacity:0},{opacity:1,duration:.25});
    gsap.fromTo(card,{y:60,scale:.86,rotation:-2,opacity:0},{y:0,scale:1,rotation:0,opacity:1,duration:.7,ease:'back.out(1.5)'});
    const ws=card.querySelectorAll('h4 span'); if(ws.length) gsap.fromTo(ws,{y:16,opacity:0},{y:0,opacity:1,duration:.45,ease:'back.out(2.2)',stagger:.06,delay:.25});
    gsap.fromTo(card.querySelectorAll('.opt'),{x:30,opacity:0},{x:0,opacity:1,duration:.45,ease:'power3.out',stagger:.08,delay:.45});
  }
  m.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{
    const i=+b.dataset.i;
    const done=()=>{ m.classList.remove('on'); m.innerHTML=''; mOpen=false; onPick&&onPick(i); if(S) { hud(); if(sel) renderSheet(); refreshPanel(); } setTimeout(()=>{ if(S&&S.evq.length&&!mOpen) UI.showEvent(S.evq.shift()); },350); };
    if(hasG()){ gsap.to(b,{scale:1.04,duration:.12,yoyo:true,repeat:1}); gsap.to(card,{y:-30,opacity:0,scale:.95,duration:.35,delay:.18,ease:'power2.in',onComplete:done}); } else done();
  });
}
const FXN={budget:'بودجه',mp:'نیروی انسانی',sat:'رضایت',sup:'حامیان',pc:'قدرت سیاسی',div:'لشکر',air:'هوایی',navy:'دریایی',equip:'جنگ‌افزار',morale:'روحیه',rp:'پژوهش',civ:'کارخانه',sanc:'تحریم',infl:'نفوذ',oilShock:'قیمت نفت',oilPerm:'درآمد نفت',navyLoss:'ناوگان',unrestEast:'ناآرامی شرق'};
function fxChips(o){
  const out=[]; const e=o.e||{};
  for(const k in e){
    const v=e[k];
    if(k==='rel'){ for(const t in v){ const n=t==='west'?'روابط غرب':t==='east'?'روابط شرق':t==='all'?'روابط جهانی':'روابط '+(S.tags[t]?S.tags[t].n:t); out.push([n+' '+G.sg(v[t]),v[t]>0]); } continue; }
    if(k==='infl'){ for(const t in v) out.push(['نفوذ در '+(S.tags[t]?S.tags[t].n:t)+' '+G.sg(v[t]),v[t]>0]); continue; }
    if(k==='law'){ const [a,b]=v.split(':'); out.push([(a==='consc'?'خدمت اجباری: ':'یارانه: ')+['کم','عادی','گسترده'][+b],a==='subs']); continue; }
    if(k==='prov'){ for(const id in v){ const p=v[id]; if(p.dev) out.push(['توسعهٔ '+G.R[id].n+' '+G.sg(p.dev),p.dev>0]); if(p.unrest) out.push(['ناآرامی '+G.R[id].n+' '+G.sg(p.unrest),p.unrest<0]); } continue; }
    if(!FXN[k]||!v) continue;
    const good=(k==='sanc'||k==='navyLoss'||k==='unrestEast')?v<0:v>0;
    const val=k==='morale'?G.sg(Math.round(v*100))+'٪':(k==='oilShock'||k==='oilPerm')?G.sg(Math.round(v*100))+'٪':G.sg(v);
    out.push([FXN[k]+' '+val,good]);
  }
  if(o.pdev) out.push(['توسعهٔ استان '+G.sg(o.pdev),o.pdev>0]);
  if(o.punrest) out.push(['ناآرامی استان '+G.sg(o.punrest),o.punrest<0]);
  if(o.fx==='offerPeaceIQ') out.push(['پیشنهاد آتش‌بس به عراق',true]);
  if(o.fx==='peaceIQ') out.push(['پایان جنگ',true]);
  if(o.fx==='unsanc') out.push(['کاهش تحریم',true]);
  return out.map(([t,g])=>`<em class="${g?'g':'b'}">${esc(t)}</em>`).join('');
}
UI.showEvent=function(item){
  const ev=item.ev; const C=D.CAT[ev.cat]||['رویداد','#555'];
  const pn=item.p?G.R[item.p].n:''; const sn=item.src&&S.tags[item.src]?S.tags[item.src].n:'';
  const sub=s=>String(s).replace(/\{p\}/g,pn).replace(/\{s\}/g,sn);
  const words=sub(ev.t).split(/\s+/).map(w=>`<span>${esc(w)}</span>`).join(' ');
  S.stats.events++;
  G.sfx.ev();
  const html=`<div class="ev"><div class="band" style="background:linear-gradient(90deg,${C[1]},${G.mix(C[1],'#000000',.35)})"><b>${C[0]}</b><span>${G.jstr(S.jal)}</span></div><h4>${words}</h4><p>${esc(sub(ev.x))}</p><div class="opts">${ev.o.map((o,i)=>`<button class="opt" data-i="${i}">${esc(sub(o.t))}<div class="fx">${fxChips(o)}</div></button>`).join('')}</div></div>`;
  modal(html,i=>{
    const o=ev.o[i];
    G.applyEffects(o.e,{p:item.p,pdev:o.pdev,punrest:o.punrest});
    if(o.fx) G.runFx(o.fx);
    if(o.fn) o.fn();
    if(ev.fx) G.runFx(ev.fx);
    G.recalcMods();
    G.news(sub(ev.t)+' — '+sub(o.t));
    UI.repaint(); UI.war();
  });
};
UI.capitulate=function(t){
  const T=S.tags[t];
  const html=`<div class="ev"><div class="band" style="background:linear-gradient(90deg,#2c8f73,#0f4d3c)"><b>پیروزی</b><span>${G.jstr(S.jal)}</span></div><h4>${`${esc(T.n)} تسلیم شد`.split(' ').map(w=>`<span>${w}</span>`).join(' ')}</h4><p>نیروهای ایران بخش بزرگی از ${esc(T.n)} یا پایتختش را در دست دارند. دربارهٔ آیندهٔ این کشور تصمیم بگیر.</p><div class="opts">
  <button class="opt" data-i="0">الحاق مناطق تصرف‌شده<div class="fx"><em class="g">استان‌های تازه</em><em class="b">روابط جهانی ۱۵−</em><em class="b">ناآرامی بالا</em></div></button>
  <button class="opt" data-i="1">تشکیل دولت همسو<div class="fx"><em class="g">نفوذ کامل</em><em class="g">سهم از درآمد</em><em class="b">روابط جهانی ۶−</em></div></button>
  <button class="opt" data-i="2">صلح و بازگشت به مرزها<div class="fx"><em class="g">رضایت ۵+</em><em class="g">روابط جهانی ۵+</em></div></button></div></div>`;
  modal(html,i=>{
    if(i===0){ G.endWar(t,'annex'); G.applyRel({all:-15}); }
    else if(i===1){ G.endWar(t,'puppet'); G.applyRel({all:-6}); }
    else { G.endWar(t,'white'); S.ir.sat+=5; G.applyRel({all:5}); }
    UI.labels(); UI.repaint();
  });
};
UI.peaceOffer=function(t){
  const T=S.tags[t];
  modal(`<div class="ev"><div class="band" style="background:linear-gradient(90deg,#8aa0ff,#3b4c9a)"><b>بین‌المللی</b><span>${G.jstr(S.jal)}</span></div><h4>${`${esc(T.n)} پیشنهاد آتش‌بس داد`.split(' ').map(w=>`<span>${w}</span>`).join(' ')}</h4><p>میانجی‌ها پیشنهاد صلح بدون تغییر مرز را آورده‌اند. جنگ فرسایشی شده است.</p><div class="opts"><button class="opt" data-i="0">پذیرش صلح<div class="fx"><em class="g">پایان جنگ</em><em class="g">رضایت ۴+</em></div></button><button class="opt" data-i="1">ادامهٔ جنگ<div class="fx"><em class="g">حامیان ۱+</em><em class="b">رضایت ۲−</em></div></button></div></div>`,i=>{
    if(i===0){ G.endWar(t,'white'); S.ir.sat+=4; } else { S.ir.sup+=1; S.ir.sat-=2; }
  });
};
function peaceAsk(t){
  const w=G.atWar(t); if(!w) return;
  const theirs=G.regsOf(t), held=theirs.filter(r=>r.ctrl==='IR').length/Math.max(1,theirs.length), lost=G.irRegs().filter(r=>r.ctrl===t).length;
  const ch=G.clamp(0.15+held*1.2+w.fat-lost*0.12,0.03,0.95);
  if(Math.random()<ch){ G.endWar(t,held>0.3?'puppet':'white'); toast(S.tags[t].n+' صلح را پذیرفت','g'); }
  else { S.ir.pc-=10; toast(S.tags[t].n+' پیشنهاد صلح را رد کرد','r'); }
  closeSheet();
}

/* ---------- پنل‌ها ---------- */
let curTab='map', subTab=null;
function openTab(t){
  curTab=t;
  $('#nav').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));
  const P=$('#panel');
  if(t==='map'){ P.classList.remove('on'); return; }
  closeSheet();
  P.classList.add('on'); subTab=null;
  renderPanel(true);
}
function refreshPanel(){ if(curTab!=='map') renderPanel(false); }
const TITLES={gov:'دولت و حکمرانی',res:'پژوهش و اصلاحات',eco:'اقتصاد و صنعت',mil:'ارتش و جنگ',wld:'جهان و روابط',store:'خزانه'};
function renderPanel(anim){
  const P=$('#pBody'); const sc=P.scrollTop;
  $('#pTitle').textContent=TITLES[curTab];
  let tabs=[], html='';
  if(curTab==='gov') html=panGov();
  if(curTab==='res'){ tabs=D.TREES.map(t=>[t.id,t.n]); subTab=subTab||'pol'; html=panRes(); }
  if(curTab==='eco') html=panEco();
  if(curTab==='mil') html=panMil();
  if(curTab==='wld'){ tabs=[['rel','کشورها'],['wars','جنگ‌های جهان'],['log','گزارش رویدادها']]; subTab=subTab||'rel'; html=panWld(); }
  if(curTab==='store') html=panStore();
  $('#pTabs').innerHTML=tabs.map(([k,n])=>`<button data-s="${k}" class="${k===subTab?'on':''}">${n}</button>`).join('');
  $('#pTabs').querySelectorAll('button').forEach(b=>b.onclick=()=>{ subTab=b.dataset.s; G.sfx.tap(); renderPanel(true); });
  P.innerHTML=html; if(!anim) P.scrollTop=sc; else P.scrollTop=0;
  P.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{ G.sfx.tap(); panelAct(b.dataset.a,b); });
  if(anim) tf(P.querySelectorAll('.card,.tnode,.slot'),{y:16,opacity:0},{y:0,opacity:1,duration:.4,ease:'power3.out',stagger:.015});
}
function panGov(){
  const ir=S.ir, sk=G.structKey();
  let h=`<div class="card"><div class="row"><div style="flex:1"><div class="mut">نظام سیاسی</div><b style="font-size:16px">${esc(G.sysLabel())}</b></div><button class="btn" data-a="goRes">شکل‌دادن در پژوهش</button></div></div>`;
  h+=`<div class="stats">${st('رضایت مردم',G.f(ir.sat)+'٪',bar(ir.sat,ir.sat<30?'#e3404f':'#5fd39b'))}${st('حامیان نظام',G.f1(ir.sup)+' میلیون',bar(ir.sup/60*100,'#e3404f'))}${st('قدرت سیاسی',G.f(ir.pc))}</div>`;
  h+=`<div class="mut" style="margin-bottom:8px">حامیان بیشتر یعنی نیروی انسانی، قدرت سیاسی و قدرت ملی بیشتر. رضایت پایین، حامیان را کم و استان‌ها را ناآرام می‌کند.</div>`;
  h+=`<div class="sec">قانون‌ها</div>`;
  const lawRow=(k,n,labels,desc)=>`<div class="card"><div class="row"><b style="flex:1">${n}</b>${labels.map((l,i)=>`<button class="btn ${S.laws[k]===i?'p':''}" data-a="law:${k}:${i}">${l}</button>`).join('')}</div><div class="mut" style="margin-top:6px">${desc}</div></div>`;
  h+=lawRow('subs','یارانه‌ها',['کم','عادی','گسترده'],'یارانهٔ بیشتر رضایت را بالا می‌برد و بودجه را می‌خورد.');
  h+=lawRow('consc','خدمت سربازی',['داوطلبانه','عادی','بسیج عمومی'],'نیروی انسانی بیشتر، ولی رضایت کمتر و ناآرامی بیشتر.');
  h+=`<div class="sec">کابینه · عزل و نصب</div>`;
  D.SLOTS.forEach(sl=>{
    const p=S.cabinet[sl.id]; const n=typeof sl.n==='string'?sl.n:(sl.n[sk]||sl.n['']);
    h+=`<div class="card"><div class="row"><div style="flex:1"><div class="mut">${n}</div><b>${esc(p.n)}</b> <span class="pill">${D.TRAITS[p.tr].n}</span><div class="mut" style="font-size:11px">${esc(D.TRAITS[p.tr].d)}</div></div><button class="btn" data-a="cab:${sl.id}" ${ir.pc<20?'disabled':''}>عزل و نصب<br><small>۲۰ قدرت</small></button></div></div>`;
  });
  return h;
}
function panRes(){
  const R=S.research, tr=D.TREES.find(t=>t.id===subTab);
  let h=`<div class="slots">`;
  for(let i=0;i<G.slots();i++){ const a=R.act[i]; const t=a&&D.TECH.find(x=>x.id===a); h+=`<div class="slot" style="${t?'border-style:solid;border-color:'+D.TREES.find(x=>x.id===t.t).c:''}">${t?`<b>${esc(t.n)}</b>${bar(R.prog[a]/t.c*100,D.TREES.find(x=>x.id===t.t).c)}<span class="mut">${G.f((t.c-R.prog[a])/(1+S.mod.research))} روز</span>`:'<span class="mut">جایگاه پژوهش آزاد است — یک گره را انتخاب کن</span>'}</div>`; }
  h+=`</div>`;
  const nodes=D.TECH.filter(t=>t.t===subTab); const tiers=[...new Set(nodes.map(t=>t.r))].sort((a,b)=>a-b);
  h+=`<div class="tree" style="--tc:${tr.c}">`;
  tiers.forEach(ti=>{
    h+=`<div class="tier">`+nodes.filter(t=>t.r===ti).map(t=>{
      const s=G.techState(t); const prog=R.prog[t.id]?R.prog[t.id]/t.c*100:0;
      const gx=t.g?`<span class="gx">${{struct:'ساختار حکومت',cent:'تمرکز قدرت',dipl:'سیاست خارجی',media:'رسانه',econ:'الگوی اقتصاد',doct:'دکترین'}[t.g]} · یکی</span>`:'';
      const yl=t.y&&S.jal[0]<t.y?` · از ${G.fy(t.y)}`:'';
      return `<button class="tnode ${s==='ac'?'av':s}" data-a="tech:${t.id}" style="--tc:${tr.c}">${gx}${esc(t.n)}<small>${esc(t.d)}<br>${G.f(t.c)} روز${yl}</small>${s==='ac'?`<span class="pr"><i style="width:${prog}%"></i></span>`:''}</button>`;
    }).join('')+`</div>`;
  });
  return h+`</div>`;
}
function panEco(){
  const e=G.econ(); const ir=S.ir;
  const line=(n,v,c)=>`<div class="qitem"><span style="flex:1">${n}</span><b style="color:${c}">${G.sg(Math.round(v*10)/10)}</b></div>`;
  let h=`<div class="stats">${st('بودجه',G.f(ir.budget))}${st('تراز روزانه',`<span style="color:${e.net>=0?'#5fd39b':'#ff6b5e'}">${G.sg(Math.round(e.net*10)/10)}</span>`)}${st('تحریم',['ندارد','سبک','سنگین','فلج‌کننده'][S.sanc])}</div>`;
  h+=`<div class="card"><b>درآمد روزانه</b>${line('کارخانه‌های اقتصادی',e.inc.civ,'#5fd39b')}${line('نفت و گاز',e.inc.oil,'#5fd39b')}${line('مالیات',e.inc.tax,'#5fd39b')}${line('تجارت خارجی',e.inc.trade,'#5fd39b')}${line('دولت‌های همسو',e.inc.puppet,'#5fd39b')}</div>`;
  h+=`<div class="card"><b>هزینهٔ روزانه</b>${line('ارتش',-e.exp.army,'#ff6b5e')}${line('یارانه‌ها',-e.exp.subs,'#ff6b5e')}${line('سهم سرمایه‌گذاران خارجی',-e.exp.fdi,'#ff6b5e')}</div>`;
  h+=`<div class="sec">سرمایه‌گذاری خارجی</div>`;
  h+=S.fdi.length?S.fdi.map(f=>`<div class="card"><div class="row"><b style="flex:1">${esc(S.tags[f.t].n)}</b><span>${G.f(f.n)} کارخانه در ${esc(G.R[f.r].n)}</span></div></div>`).join(''):`<div class="mut">هنوز سرمایه‌گذاری نشده. با کشورهای دوست قرارداد ببند یا از برگهٔ کشورها درخواست بده.</div>`;
  h+=`<div class="sec">استان‌ها · بزن تا روی نقشه برود</div>`;
  h+=G.irRegs().slice().sort((a,b)=>(b.civ+b.mil)-(a.civ+a.mil)).map(r=>`<div class="card" data-a="go:${r.id}"><div class="row"><b style="flex:1">${esc(G.R[r.id].n)}${r.ctrl!=='IR'?' <span class="pill">اشغال</span>':''}</b><span class="mut">🏭${G.f(r.civ)} ⚙${G.f(r.mil)} · توسعه ${G.f(r.dev)} · راه ${G.f(r.road)}${r.oil?' · نفت':''}</span></div></div>`).join('');
  return h;
}
function panMil(){
  const ir=S.ir; let L=0,A=0,Sx=0; G.ctrlRegs('IR').forEach(r=>{ if(r.bar){L+=r.bar.l;A+=r.bar.a;Sx+=r.bar.s;} });
  let h=`<div class="stats">${st('لشکر زمینی',G.f(ir.div))}${st('اسکادران هوایی',G.f(ir.air))}${st('ناوگروه دریایی',G.f(ir.navy))}${st('نیروی انسانی',G.f(ir.mp)+' هزار')}${st('جنگ‌افزار',G.f(ir.equip),bar(G.eqRatio()*100,'#ff9a6b'))}${st('روحیه',G.f(ir.morale*100)+'٪',bar(ir.morale/1.2*100,'#5fd39b'))}</div>`;
  h+=`<div class="card"><div class="row"><b style="flex:1">وضعیت ارتش</b><button class="btn ${S.stance==='def'?'p':''}" data-a="stance:def">پدافندی</button><button class="btn ${S.stance==='atk'?'p':''}" data-a="stance:atk">تهاجمی</button></div><div class="mut" style="margin-top:6px">در حالت تهاجمی نیروها استان‌به‌استان پیش می‌روند؛ تلفات و مصرف جنگ‌افزار بیشتر است.</div></div>`;
  h+=`<div class="card"><div class="row"><b style="flex:1">آموزش خودکار در پادگان‌ها</b><button class="btn ${S.autoTrain?'p':''}" data-a="train">${S.autoTrain?'روشن':'خاموش'}</button></div><div class="mut" style="margin-top:6px">پادگان‌ها: زمینی ${G.f(L)} · هوایی ${G.f(A)} · دریایی ${G.f(Sx)}. هر لشکر ۱۰ هزار نیرو و ۶۰ جنگ‌افزار می‌خواهد. برای پادگان تازه روی استان بزن.</div>${bar(S.train.l/1*100,'#8fd3ff')}</div>`;
  h+=`<div class="acts" style="margin-bottom:8px">${act('rec:l','🪖 تشکیل فوری لشکر','۱۰ هزار نیرو · ۶۰ جنگ‌افزار · ۳۰ بودجه','hot',ir.mp<10||ir.equip<60||ir.budget<30)}${act('rec:a','✈ خرید اسکادران','۲ هزار نیرو · ۱۲۰ جنگ‌افزار · ۸۰ بودجه','',ir.mp<2||ir.equip<120||ir.budget<80)}</div>`;
  h+=`<div class="sec">جبهه‌ها</div>`;
  if(!S.wars.length) h+=`<div class="mut">ایران در جنگ نیست.</div>`;
  S.wars.forEach(w=>{
    const T=S.tags[w.e]; const fp=G.frontPairs(w);
    h+=`<div class="card"><div class="row"><b style="flex:1">⚔ ${esc(T.n)}</b><span class="pill">${G.f(w.days)} روز</span><button class="btn r" data-a="peaceT:${w.e}">پیشنهاد صلح</button></div><div class="mut" style="margin:6px 0">نقطه‌های تماس: ${G.f(fp.pairs.length)} · تمرکز حمله: ${S.focus?esc(G.R[S.focus].n):'همهٔ جبهه'}</div><div style="display:flex;flex-wrap:wrap;gap:5px">${fp.theirs.slice(0,12).map(id=>`<button class="btn ${S.focus===id?'p':''}" data-a="fo:${id}">${esc(G.R[id].n)}${S.reg[id].siege&&S.reg[id].siege.by==='IR'?' '+G.f(S.reg[id].siege.p)+'٪':''}</button>`).join('')}</div></div>`;
  });
  h+=`<div class="sec">قانون خدمت</div><div class="card"><div class="row">${['داوطلبانه','عادی','بسیج عمومی'].map((l,i)=>`<button class="btn ${S.laws.consc===i?'p':''}" data-a="law:consc:${i}">${l}</button>`).join('')}</div></div>`;
  return h;
}
function panWld(){
  if(subTab==='log') return S.log.map(l=>`<div class="qitem"><span class="mut" style="min-width:90px">${G.jstr(l.d)}</span><span style="color:${l.tone==='r'?'#ff9a90':l.tone==='g'?'#9be8c0':''}">${esc(l.t)}</span></div>`).join('')||'<div class="mut">هنوز خبری نیست.</div>';
  if(subTab==='wars'){ const a=S.aiw.map(w=>`<div class="card"><b>${esc(S.tags[w.a].n)} ⚔ ${esc(S.tags[w.b].n)}</b><div class="mut">${G.f(w.m)} ماه</div></div>`).join(''); return a||'<div class="mut">جهان فعلاً در آرامش است.</div>'; }
  const list=Object.values(S.tags).filter(t=>t.alive&&t.id!=='IR'&&G.ctrlRegs(t.id).length&&(t.p>=8||D.TAGS[t.id]||t.puppet||t.ally||G.atWar(t.id))).sort((a,b)=>b.p-a.p);
  return list.map(t=>`<div class="card" data-a="cty:${t.id}"><div class="row"><div class="flag" style="background:${t.c};width:26px;height:26px;flex:0 0 26px"></div><b style="flex:1">${esc(t.n)}</b>${G.atWar(t.id)?'<span class="pill" style="color:#ff9a90">جنگ</span>':''}${t.puppet?'<span class="pill">همسو</span>':t.ally?'<span class="pill">متحد</span>':''}<span class="mut">قدرت ${G.f(t.p)}</span><b style="color:${t.rel>=0?'#5fd39b':'#ff6b5e'};min-width:40px;text-align:left">${G.sg(t.rel)}</b></div></div>`).join('');
}
function panStore(){
  return `<div class="mut" style="margin-bottom:10px">در نسخهٔ نهایی، این بسته‌ها با پرداخت درون‌برنامه‌ای کافه‌بازار یا مایکت خریده می‌شوند. اینجا فقط نمایش است و پولی جابه‌جا نمی‌شود.</div>`+
   D.STORE.map(p=>`<div class="card pk" style="display:flex;align-items:center;gap:10px"><div style="font-size:28px">${p.k==='budget'?'💰':'🪖'}</div><div style="flex:1"><b>${esc(p.n)}</b><div class="mut">${G.f(p.v)} ${p.k==='budget'?'بودجه':'هزار نیروی انسانی'}</div></div><button class="btn p" data-a="buy:${p.id}">${esc(p.p)}</button></div>`).join('')+
   `<div class="mut" style="margin-top:10px">پیشنهاد طراحی: سقف خرید روزانه و نسخهٔ بدون خرید برای رقابت منصفانه.</div>`;
}
function openStore(){ curTab='store'; $('#panel').classList.add('on'); closeSheet(); renderPanel(true); }
function panelAct(a,b){
  const [k,x,y]=a.split(':'); const ir=S.ir;
  if(k==='goRes'){ openTab('res'); subTab='pol'; renderPanel(true); return; }
  if(k==='law'){ S.laws[x]=+y; G.recalcMods(); toast('قانون تغییر کرد','g'); }
  if(k==='cab'){ const sl=D.SLOTS.find(s=>s.id===x); pickPerson(typeof sl.n==='string'?sl.n:'رئیس دولت',D.SLOT_TRAITS[x],p=>{ ir.pc-=20; S.cabinet[x]=p; G.recalcMods(); G.news('انتصاب '+p.n+' در کابینه'); renderPanel(); }); return; }
  if(k==='tech'){ const t=D.TECH.find(q=>q.id===x); const s=G.techState(t);
    if(s==='av'){ if(G.startTech(x)){ G.sfx.ok(); if(hasG()) gsap.fromTo(b,{scale:.9},{scale:1,duration:.5,ease:'elastic.out(1,.4)'}); } else toast('همهٔ جایگاه‌های پژوهش پر است','r'); }
    else if(s==='ac'){ S.research.act=S.research.act.filter(q=>q!==x); toast('پژوهش متوقف شد (پیشرفت می‌ماند)'); }
    else if(s==='ex') toast('با انتخاب دیگری در همین گروه ناسازگار است','r');
    else if(s==='lk') toast(t.y&&S.jal[0]<t.y?'این فناوری از سال '+G.fy(t.y)+' در دسترس است':'پیش‌نیاز تمام نشده','r');
  }
  if(k==='stance'){ S.stance=x; UI.war(); }
  if(k==='rec'){ if(x==='l'){ ir.mp-=10; ir.equip-=60; ir.budget-=30; ir.div++; toast('لشکر تازه تشکیل شد','g'); } else { ir.mp-=2; ir.equip-=120; ir.budget-=80; ir.air++; toast('اسکادران تازه آماده شد','g'); } G.sfx.ok(); }
  if(k==='train'){ S.autoTrain=!S.autoTrain; }
  if(k==='fo'){ S.focus=x; S.stance='atk'; drawSieges(); UI.war(); }
  if(k==='peaceT'){ peaceAsk(x); }
  if(k==='go'||k==='cty'){ const id=k==='go'?x:(G.ctrlRegs(x).sort((p,q)=>G.R[q.id].a-G.R[p.id].a)[0]||{}).id; if(!id) return; openTab('map'); const r=G.R[id]; flyTo(r.c[0],r.c[1],k==='go'?120:Math.max(150,Math.sqrt(r.a)*12)); setTimeout(()=>tapRegion(id),300); return; }
  if(k==='buy'){ const p=D.STORE.find(q=>q.id===x); ir[p.k]+=p.v; G.sfx.ok(); toast('نمایشی: '+p.n+' افزوده شد','g'); }
  hud(); renderPanel();
}
UI.techDone=function(){ if(curTab==='res') renderPanel(); };

/* ---------- پایان ---------- */
UI.end=function(kind){
  S.speed=0; setSpeed(0);
  const ir=S.ir;
  const title={lost:'تهران سقوط کرد',collapse:'فروپاشی از درون',season:'پایان فصل'}[kind];
  const sub={lost:'ارتش دشمن پایتخت را گرفت.',collapse:'رضایت و حامیان آن‌قدر پایین آمد که نظام از هم پاشید.',season:'دورهٔ تاریخی این روایت به پایان رسید. می‌توانی همین جهان را در حالت آزاد ادامه دهی.'}[kind];
  const lands=G.ctrlRegs('IR').length;
  $('#endw').innerHTML=`<h1>${title}</h1><div class="mut" style="margin-top:6px">${sub}</div><div class="kv">${st('تاریخ',G.jstr(S.jal))}${st('قدرت ملی',G.f(G.natPower()))}${st('رضایت',G.f(ir.sat)+'٪')}${st('حامیان',G.f1(ir.sup)+'م')}${st('مناطق در کنترل',G.f(lands))}${st('رویدادهای پاسخ‌داده',G.f(S.stats.events))}${st('مناطق تصرف‌شده',G.f(S.stats.caps))}${st('ساختار نظام',esc(G.sysLabel()))}</div>
  ${kind==='season'?'<button class="bigbtn" id="eCont">ادامه در حالت آزاد</button>':''}<button class="bigbtn ghost" id="eMenu">منوی اصلی</button>`;
  show('#end');
  tf('#endw > *',{y:24,opacity:0},{y:0,opacity:1,duration:.6,ease:'back.out(1.6)',stagger:.08});
  const c=$('#eCont'); if(c) c.onclick=()=>{ S.mode='free'; S.E=Object.assign({},S.E,{end:null}); show('#game'); setSpeed(1); };
  $('#eMenu').onclick=()=>{ S.over=true; titleScreen(); };
};

/* ---------- آغاز و حلقه ---------- */
function startGame(era){
  S=G.newGame(era);
  show('#game');
  if(!map||!map.firstChild) buildMap(); else { gO.innerHTML=''; for(const k in over) delete over[k]; }
  $('#chips').innerHTML=''; $('#toasts').innerHTML=''; $('#warbar').innerHTML='';
  if(hasG()){ gsap.killTweensOf($('#tmap')); gsap.set('#sheet',{y:0,yPercent:110}); }
  sel=null; curTab='map'; $('#panel').classList.remove('on');
  hudInit(); fitVB(); UI.repaint(); UI.war(); setSpeed(0);
  const E=D.ERAS[era];
  vb={x:900,y:120,w:1300,h:1300}; fitVB();
  setTimeout(()=>flyTo(1555,440,300),200);
  if(hasG()){ gsap.fromTo('#hud,#nav,#modes,#zoombtns',{opacity:0,y:(i)=>i===1?40:-20},{opacity:1,y:0,duration:.8,ease:'power3.out',stagger:.1,delay:.4}); }
  G.news(era==='free'?'حالت آزاد: جهان زنده و اتفاق‌های تصادفی':'آغاز روایت '+E.label+' — '+E.name);
  setTimeout(()=>{ intro(era); },1500);
}
function intro(era){
  const E=D.ERAS[era];
  modal(`<div class="ev"><div class="band" style="background:linear-gradient(90deg,#c38c2c,#6b4a12)"><b>${era==='free'?'حالت آزاد':'حالت داستانی'}</b><span>${G.jstr(S.jal)}</span></div><h4>${(era==='free'?'جهان زنده، سرنوشت باز':E.name).split(' ').map(w=>`<span>${esc(w)}</span>`).join(' ')}</h4><p>${era==='free'?'هر اتفاقی ممکن است: جنگ میان قدرت‌ها، بحران، کشف علمی. کشورهای هوش مصنوعی خودشان تصمیم می‌گیرند.':esc(E.sub)+'. رویدادهای واقعی سر وقت خودشان می‌رسند.'}<br><br>روی هر استان یا کشور بزن تا بسازی، نفوذ کنی یا بجنگی. زمان را با دکمه‌های بالا راه بینداز.</p><div class="opts"><button class="opt" data-i="0">آغاز<div class="fx"><em class="g">پخش زمان با سرعت ۱</em></div></button></div></div>`,()=>{ setSpeed(1); });
}
let acc=0, last=performance.now(), dayCount=0;
function loop(now){
  const dt=Math.min(250,now-last); last=now;
  if(S&&!S.over&&document.querySelector('#game.on')&&!mOpen&&S.speed>0){
    const ms=[0,420,200,70][S.speed]; acc+=dt;
    let n=0;
    while(acc>=ms&&n<4&&!mOpen&&S.speed>0){ acc-=ms; n++; G.day(); dayCount++; lastE=G.econ();
      if(dayCount%2===0) drawSieges();
    }
    if(n){ hud(); if(dirtyLabels){ dirtyLabels=false; UI.labels(); } if(S.jal[2]===1){ UI.repaint(); UI.war(); refreshPanel(); if(sel) renderSheet(); } else if(dayCount%5===0){ UI.war(); if(sel) renderSheet(); if(curTab==='res'||curTab==='mil') refreshPanel(); } }
  } else acc=0;
  requestAnimationFrame(loop);
}
// پوشش برای توجیه جنگ (شمارش روزانه)
const _day=G.day;
G.day=function(){ _day(); if(!S) return; Object.values(S.tags).forEach(t=>{ if(t.justDays>0){ t.justDays--; t.just=t.justDays; if(t.justDays===0){ t.justDone=true; G.news('توجیه جنگ با '+t.n+' آماده است','g'); } } }); };
G._sync=()=>{ S=G.S(); };
const _ng=G.newGame; G.newGame=function(e){ const s=_ng(e); S=s; return s; };

/* ---------- شروع ---------- */
$('#bStory').onclick=()=>{ G.sfx.tap(); selectScreen(); };
$('#bFree').onclick=()=>{ G.sfx.ok(); startGame('free'); };
$('#selBack').onclick=()=>titleScreen();
titleScreen();
requestAnimationFrame(loop);
})();
