// وصل کردن ui.js، ui2.js و war.js به نقشهٔ نسخهٔ ۲. اجرا: node patch-v2.js <پوشهٔ web>
// هر جا متن بازی عوض شده باشد، هیچ فایلی نوشته نمی‌شود و همان مورد نام برده می‌شود. دوباره اجرا کردنش بی‌خطر است.
const fs=require('fs'),path=require('path'); const W=process.argv[2]; if(!W){ console.log('node patch-v2.js <web>'); process.exit(1); }
const P=[
 // ۱) مرز روی خشکی در نقشهٔ سه‌بعدی؛ خط ساحل دوبعدی درشت است و روی ساحل دقیق دوباره کشیده نشود
 ['ui.js',"function buildCountryBorders(){ CTRYB=new Path2D(); M.au.forEach((u,a)=>{ if(!u.length) return;","function buildCountryBorders(){ CTRYB=new Path2D(); UI.CTRYL=new Path2D(); M.au.forEach((u,a)=>{ if(!u.length) return; if(u.length===2 && S.R[u[0]].c!==S.R[u[1]].c) UI.CTRYL.addPath(ARCP[a]);"],
 ['ui.js',"UI.rebuildProvBorders=function(){ ALLB=new Path2D();","const landB=()=>{ if(!UI.ALLL){ UI.ALLL=new Path2D(); ARCP.forEach((p,a)=>{ const u=M.au[a]; if(!u||u.length!==2||(REG[u[0]].grp&&REG[u[0]].grp===REG[u[1]].grp)) return; UI.ALLL.addPath(p); }); } return UI.ALLL; };\nUI.rebuildProvBorders=function(){ UI.ALLL=null; ALLB=new Path2D();"],
 ['ui.js',"ctx.stroke(ALLB); }","ctx.stroke(on3d?landB():ALLB); }"],
 ['ui.js',"ctx.stroke(CTRYB);","ctx.stroke(on3d&&UI.CTRYL?UI.CTRYL:CTRYB);"],
 ['ui.js',"function buildIranBorder(){ const p=new Path2D();","function buildIranBorder(){ const p=new Path2D(); UI.IRL=new Path2D();"],
 ['ui.js',"if(A!==B) p.addPath(ARCP[a]); }); S._irB=p; }","if(A!==B){ p.addPath(ARCP[a]); if(u.length>1) UI.IRL.addPath(ARCP[a]); } }); S._irB=p; }"],
 ['ui.js',"if(S._irB){ ctx.lineWidth=2.2/zz; ctx.strokeStyle='#ffd766'; ctx.stroke(S._irB); }","if(S._irB){ const ib=on3d&&UI.IRL?UI.IRL:S._irB; if(on3d){ ctx.lineWidth=5/zz; ctx.strokeStyle='rgba(70,32,0,.6)'; ctx.stroke(ib); } ctx.lineWidth=(on3d?2.6:2.2)/zz; ctx.strokeStyle='#ffd766'; ctx.stroke(ib); }"],
 // خطای قدیمی: جدول دریاها فقط در نقشهٔ دوبعدی ساخته می‌شد، پس در نقشهٔ سه‌بعدی لمس دریا (فرستادن ناوگروه) کار نمی‌کرد
 ['ui.js',"const SE=D.SEA; if(!seaZ) return -1;","const SE=D.SEA; if(!seaZ&&SE) buildSea(); if(!seaZ) return -1;"],
 // ۲) نشان دوبعدی زیر مدل همان نیرو
 ['ui.js',"sx += (n%3-1)*26; sy += 16+Math.floor(n/3)*22;","sx += (n%3-1)*26; sy += 16+Math.floor(n/3)*22; { const q=UI.m3&&UI.m3.plate&&UI.m3.plate(s); if(q){ sx=q[0]; sy=q[1]; } }"],
 ['ui.js',"let [sx,sy]=toS(s.p[0],s.p[1]); sy+=6;","let [sx,sy]=toS(s.p[0],s.p[1]); sy+=6; { const q=UI.m3&&UI.m3.plate&&UI.m3.plate(s); if(q){ sx=q[0]; sy=q[1]; } }"],
 // ۳) حمله‌ای که سه‌بعدی نشان داده شد دوباره دوبعدی کشیده نشود
 ['ui2.js',"if(o.to==null||!REG[o.to]) return;\n  let from=o.from;","if(o.to==null||!REG[o.to]) return; if(U.m3&&U.m3.took) return;\n  let from=o.from;"],
 // ۴) گردوخاک دوبعدی زیر لشکرِ سه‌بعدی لازم نیست
 ['war.js',"{ const dx=Math.cos(ang), dy=Math.sin(ang); for(let k=0;k<5;k++){","if(!(U.m3&&U.m3.ready&&U.cam.z>=6)){ const dx=Math.cos(ang), dy=Math.sin(ang); for(let k=0;k<5;k++){"],
 ['war.js',"const sy=sy0+14; if(sx<-40","const sy=sy0+(U.m3&&U.m3.ready&&U.cam.z>=6?22:14); if(sx<-40"]
];
const F={}, bad=[]; let done=0, had=0;
for(const [f,a,b] of P){ if(F[f]==null) F[f]=fs.readFileSync(path.join(W,f),'utf8'); const s=F[f]; if(s.includes(b)){ had++; continue; } const n=s.split(a).length-1; if(n!==1){ bad.push(f+' ('+n+'): '+a.slice(0,80)); continue; } F[f]=s.replace(a,()=>b); done++; }
if(bad.length){ console.log('پیدا نشد؛ هیچ فایلی عوض نشد:\n'+bad.join('\n')); process.exit(1); }
for(const f in F) fs.writeFileSync(path.join(W,f),F[f]); console.log('انجام شد:',done,'از پیش بود:',had);
