/* ایرانشهر — دریاها: مرز دریاها، خط آب‌های کشورها و شبکهٔ راه‌های تجاری دریایی (۱.۹)
   راه تجارت ایران هر بار از وضعیت بازی حساب می‌شود: دشمنی، تنگه‌های بسته، تنگهٔ هرمز و محاصره. */
(function(){
const U=window.UI, E=window.ENG, D=window.GD, M3=window.MAP3D, N=D&&D.SEANET, REG=E&&E.REG; if(!N||!M3||!REG) return;
const dec=q=>{ const p=[]; let x=0,y=0; for(let i=0;i<q.length;i+=2){ x+=q[i]; y+=q[i+1]; p.push(x/10,y/10); } return p; };
/* گوشه‌های تیز خط با یک خم کوتاه نرم می‌شود */
function soft(p){ const n=p.length/2; if(n<3) return p; const o=[p[0],p[1]]; for(let i=1;i<n-1;i++){ const x=p[i*2],y=p[i*2+1], ax=p[i*2-2]-x,ay=p[i*2-1]-y,bx=p[i*2+2]-x,by=p[i*2+3]-y, la=Math.hypot(ax,ay)||1, lb=Math.hypot(bx,by)||1; if((ax*bx+ay*by)/(la*lb)<-.994){ o.push(x,y); continue; } const h=Math.min(la,lb)*.45, X=x+ax/la*h,Y=y+ay/la*h,Z=x+bx/lb*h,W=y+by/lb*h, at=t=>[(1-t)*(1-t)*X+2*t*(1-t)*x+t*t*Z,(1-t)*(1-t)*Y+2*t*(1-t)*y+t*t*W], q=[0,.25,.5,.75,1].map(at); if(q.some((z,i)=>{ const w=q[i+1]||z; return M3.isLand((z[0]+4000)%4000,z[1])||M3.isLand((z[0]/2+w[0]/2+4000)%4000,(z[1]+w[1])/2); })){ o.push(x,y); continue; } q.forEach(z=>o.push(z[0],z[1])); } o.push(p[n*2-2],p[n*2-1]); return o; }
let G=null; function net(){ if(G) return G; const e=N.e.map(q=>({a:q[0],b:q[1],st:q[2],L:q[3],p:soft(dec(q[4])),cn:q[5]})), ad=Array.from({length:N.n},()=>[]); e.forEach((q,i)=>{ ad[q.a].push([q.b,i]); ad[q.b].push([q.a,i]); });
  const by={}; N.p.forEach((p,i)=>(by[p[0]]=by[p[0]]||[]).push(i)); G={e,ad,by}; /* راهی که فقط به بندر کوچک می‌رسد در زوم نزدیک‌تر پیدا می‌شود */
  const T=paths(N.p.map((p,i)=>p[5]?[p[1],0]:null).filter(Boolean),()=>false), main=new Set(); N.p.forEach(p=>{ if(p[2]) walk(T,p[1],i=>main.add(i)); }); const end=new Set(); N.p.forEach(p=>{ if(!p[2]) walk(T,p[1],i=>{ if(!main.has(i)) end.add(i); }); }); e.forEach((q,i)=>q.z0=end.has(i)?3:.01); return G; }
function paths(src,shut){ const n=N.n,d=new Float64Array(n).fill(1e9),pv=new Int32Array(n).fill(-1),B=[]; const push=(k,v)=>{ const b=v/8|0; (B[b]||(B[b]=[])).push(k); }; src.forEach(([k,v])=>{ if(v<d[k]){ d[k]=v; push(k,v); } });
  for(let b=0;b<B.length;b++){ const q=B[b]; if(!q) continue; for(let z=0;z<q.length;z++){ const k=q[z]; if((d[k]/8|0)<b) continue; for(const [m,i] of G.ad[k]){ if(shut(G.e[i])) continue; const v=d[k]+G.e[i].L; if(v<d[m]-1e-6){ d[m]=v; pv[m]=i; push(m,v); } } } } return {d,pv}; }
function walk(T,k,f){ let g=0; const o=[]; while(T.pv[k]>=0&&g++<2000){ const i=T.pv[k], e=G.e[i]; k=e.b===k?e.a:e.b; o.push([i,e.a===k?1:-1]); } for(let j=o.length-1;j>=0;j--) if(f(o[j][0],o[j][1])===false) break; }
/* ارزش تجارت با هر کشور؛ صفر یعنی دشمن یا رابطهٔ بریده */
function worth(t){ const c=U.getS().C[t]; if(!c||c.dead||t==='REB'||t==='ISIS'||E.enemy(t)||c.st==='war'||c.st==='hostile'||c.rel<-35) return 0; return 1+(c.trade?4:0)+(c.edev||0)*1.5+(c.st==='ally'?2:c.st==='aligned'?1.5:0); }
const shutF=()=>{ const st=D.SEA.str, hz=E.hormuzClosed(), sh=st.map(s=>E.straitShut(s[0],s[1])); return q=>q.st===5?hz:q.st>=0?sh[q.st]:false; };
U.seaTrade=function(){ const S=U.getS(); net(); const me=S.me||'IRN', src=[]; N.p.forEach(p=>{ if(p[2]===2&&S.R[p[0]].c===me) src.push([p[1],p[5]==='شهید رجایی'||p[5]==='انزلی'?0:420]); }); const shut=shutF(), A=paths(src,shut), F=paths(src,()=>false), W=new Float32Array(G.e.length), DR=new Int8Array(G.e.length), cut=new Set(), to={};
  const own={}; N.p.forEach((p,i)=>{ const c=S.R[p[0]].c; (own[c]=own[c]||[]).push(i); }); const pick=(T,L)=>{ let b=-1,m=1e8; for(const i of L){ const v=T.d[N.p[i][1]]+(N.p[i][2]?0:150); if(v<m){ m=v; b=i; } } return b; };
  const ship=(L,w)=>{ const a=pick(A,L), f=pick(F,L); if(a>=0) walk(A,N.p[a][1],(i,d)=>{ W[i]+=w; DR[i]=d; }); if(f>=0){ let any=0; walk(F,N.p[f][1],i=>{ if(shut(G.e[i])) any=1; }); if(any) walk(F,N.p[f][1],i=>{ cut.add(i); if(shut(G.e[i])) return false; }); } return a; };
  for(const t in own) if(t!==me){ const w=worth(t); if(w) to[t]=ship(own[t],w); }
  const land=N.ll.map(q=>{ const c=S.R[q[1]].c; if(c===me||own[c]) return null; const w=worth(c), pc=S.R[N.p[q[2]][0]].c; if(!w) return {q,on:0}; if(pc!==me&&E.enemy(pc)) return {q,on:-1}; const ok=pc===me?1:ship([q[2]],w)>=0; to[c]=ok?q[2]:-1; return {q,on:ok?1:-1}; });
  return {W,DR,cut,land,to,own}; };
/* ───── کشیدن ───── */
const GOLD=[1,.80,.33], RED=[.95,.30,.24], ICE=[.74,.89,.97]; let sigO='', sigT='', lim=false, tk=0;
function limits(){ M3.ribbon('lim',N.lim.map(q=>({p:dec(q),c:[.62,.84,1,.62],w:1.7,d:11,z0:.01}))); lim=true; }
let MED=null; function medians(S){ if(!MED) MED=N.med.map(q=>[q[0],q[1],soft(dec(q[2]))]); const o=[]; for(const [a,b,p] of MED){ const x=S.R[a].c, y=S.R[b].c; if(x===y||(REG[a].grp&&REG[a].grp===REG[b].grp)) continue; const ir=x==='IRN'||y==='IRN'; o.push({p,c:ir?[.90,1,.93,.80]:[1,1,1,.36],w:ir?1.5:1.1,d:ir?6:5,z0:ir?1.6:2.6}); } M3.ribbon('med',o); }
function landLine(q){ if(q._p) return q._p; const J=window.M3J['roads.json'].E; let k=q[4]!=null?q[4]:q[1]; const p=q[4]!=null?[REG[q[1]].lx,REG[q[1]].ly]:[]; for(const i of q[3]){ const e=J[i]; let g=M3.edgeGeo(e).pt; if(e.a!==k) g=g.slice().reverse(); k=e.a===k?e.b:e.a; g.forEach((z,n)=>{ if(n%3===0||n===g.length-1) p.push(z[0],z[1]); }); } return q._p=p; }
function lanes(S){ const T=U.seaTrade(), bl=E.blockade?E.blockade():0, o=[]; U.seaT=T; const mx=bl/.85, gold=GOLD.map((v,i)=>v+(RED[i]-v)*mx*.8);
  G.e.forEach((e,i)=>{ const w=T.W[i], c=T.cut.has(i); if(w>0&&!(c&&(E.hormuzClosed()&&e.st===5))) o.push({p:e.p,c:[...gold,.92],w:Math.min(4.6,1.5+Math.log2(1+w)*.42),d:22,f:T.DR[i]||1,z0:e.z0}); else if(c) o.push({p:e.p,c:[...RED,.95],w:2.6,d:9,z0:e.z0}); else o.push({p:e.p,c:[...ICE,.30],w:1.2,z0:e.z0}); });
  T.land.forEach(l=>{ if(!l) return; const p=landLine(l.q); if(p.length>3) o.push({p,land:1,c:l.on>0?[...gold,.9]:l.on<0?[...RED,.85]:[...ICE,.35],w:l.on>0?2:1.5,d:l.on?10:0,f:0,z0:1.3}); });
  N.p.forEach(p=>{ const t=S.R[p[0]].c, ir=t==='IRN', on=ir||T.to[t]!=null; o.push({dot:1,p:[p[3]/10,p[4]/10],c:ir?[1,.84,.4,1]:on?[.98,.92,.76,.95]:E.enemy(t)?[.95,.45,.4,.9]:[.72,.84,.92,.8],w:p[2]===2?4.4:p[2]?3.4:2.4,z0:p[2]===2?1.4:p[2]?1.9:4}); });
  M3.ribbon('lane',o); }
U.seaTick=function(S){ const m=U.getMode(); if(!lim) limits(); M3.ribbonShow('lane',m!==2); if(++tk%15&&sigO) return; let own=''; for(let i=0;i<S.R.length;i++) own+=S.R[i].c; if(own!==sigO){ sigO=own; medians(S); sigT=''; }
  let t=E.hormuzClosed()?'h':''; D.SEA.str.forEach(s=>t+=E.straitShut(s[0],s[1])?1:0); t+=Math.round((E.blockade?E.blockade():0)*8); for(const c in S.C) t+=Math.round(worth(c)*2); if(t!==sigT){ sigT=t; lanes(S); } };
const L0=E.hooks; L0.newGame.push(()=>{ sigO=sigT=''; }); L0.load.push(()=>{ sigO=sigT=''; });
U.net=net;
})();
