// گام ۳: دادهٔ کشورها + رنگ‌آمیزی گراف (همسایه‌ها رنگ متفاوت)
const fs=require('fs');const NE=process.argv[2],OUT=process.argv[3];
const a0=JSON.parse(fs.readFileSync(NE+'/a0.json'));
global.window={};eval(fs.readFileSync(process.argv[4],'utf8'));const M=window.MAPDATA;
const owners={};M.r.forEach((r,i)=>{(owners[r[1]]=owners[r[1]]||[]).push(i);});
const A0={};for(const f of a0.features){A0[f.properties.ADM0_A3]=f.properties;}
const nbC={};for(const [o,list] of Object.entries(owners)){const s=new Set();for(const i of list)for(const j of M.r[i][8]){const oo=M.r[j][1];if(oo!==o)s.add(oo);}nbC[o]=[...s];}
// پالت خاکی/مات برای نقشهٔ سیاسی
const PAL=['#8f6f4e','#6f8a5b','#7a6a96','#a3784a','#5f7f8f','#9a5f5f','#7f8f4a','#5a6f9a','#a08a5a','#6a9a8a','#8a5a7a','#9a7a6a','#5f8a6f','#7a7a8f'];
const order=Object.keys(owners).sort((a,b)=>nbC[b].length-nbC[a].length);
const col={};
for(const o of order){const used=new Set(nbC[o].map(n=>col[n]).filter(x=>x!=null));let k=0;const seed=[...o].reduce((s,c)=>s+c.charCodeAt(0),0);
  for(let t=0;t<PAL.length;t++){const c=(seed+t)%PAL.length;if(!used.has(c)){k=c;break;}}col[o]=k;}
const C={};
for(const o of Object.keys(owners)){const p=A0[o]||{};
  let n=(p.NAME_FA||p.NAME||o).replace(/ي/g,'ی').replace(/ك/g,'ک');
  C[o]=[n,Math.round((p.POP_EST||0)/1e5)/10,Math.round((p.GDP_MD||0)/1000),p.ISO_A2_EH||'',PAL[col[o]],nbC[o]];}
fs.writeFileSync(OUT,'window.COUNTRYDATA='+JSON.stringify(C)+';');
console.log(Object.keys(C).length, ['IRN','IRQ','USA','RUS','TUR','PSX','KOS','TWN','CYN','SSD'].map(k=>k+':'+(C[k]&&C[k][0])).join(' '));
