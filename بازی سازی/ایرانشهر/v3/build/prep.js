// گام ۱: گروه‌بندی استان‌ها (Natural Earth admin-1، دامنهٔ عمومی) و وزن جمعیت
const fs=require('fs');
const NE=process.argv[2]||'/tmp/ne';
const a1=JSON.parse(fs.readFileSync(NE+'/a1.json'));
const a0=JSON.parse(fs.readFileSync(NE+'/a0.json'));
const pp=JSON.parse(fs.readFileSync(NE+'/pp.json'));
const A0={};for(const f of a0.features){const p=f.properties;A0[p.ADM0_A3]=p;}
// حاکمیت وابسته‌ها
const sovMain={};for(const p of Object.values(A0)){ if(p.NAME===p.SOVEREIGNT||p.SOV_A3===p.ADM0_A3) sovMain[p.SOV_A3]=p.ADM0_A3; }
const FIX={ESB:'CYP',WSB:'CYP',USG:'CUB',KAB:'KAZ',GIB:'GBR',SOL:'SOM',SAH:'MAR',SDS:'SSD'};
const DROP=new Set(['ATA','UMI','CSI','PGA','CLP','ATF','HMD','SGS','IOA','BVT']);
function owner(a3){ if(FIX[a3]) return FIX[a3]; const p=A0[a3]; if(!p) return a3;
  if(['TWN','PSX','KOS','CYN'].includes(a3)) return a3;
  if(/Dependency|Lease|Indeterminate/.test(p.TYPE)||p.ADM0_A3!==sovMain[p.SOV_A3]&&sovMain[p.SOV_A3]){ return sovMain[p.SOV_A3]||a3; }
  return a3; }
// خوشه‌بندی ویژه
const EAST_DE=new Set(['Brandenburg','Mecklenburg-Vorpommern','Sachsen','Sachsen-Anhalt','Thüringen','Berlin']);
const SOUTH_YE=new Set(['Hadramawt','Al Mahrah','Lahij','`Adan','Abyan','Shabwah','Al Dali\'']);
function sub(f){const p=f.properties,o=owner(p.adm0_a3);
  if(p.adm0_a3==='HKG') return 'CHN-HK'; if(p.adm0_a3==='MAC') return 'CHN-MO';
  if(o==='DEU') return EAST_DE.has(p.name)?'DEU-E':'DEU-W';
  if(o==='YEM') return SOUTH_YE.has(p.name)?'YEM-S':'YEM-N';
  if(/Crimea|Sevastopol/.test(p.name)) return 'UKR-CR';
  if(o==='SDN'&&p.adm0_a3==='SDS') return 'SSD';
  return o;}
function ownerOf(f){const p=f.properties; if(/Crimea|Sevastopol/.test(p.name)) return 'UKR'; return owner(p.adm0_a3);}
// سقف تعداد منطقه
const CAP={IRN:99,IRQ:18,AFG:16,PAK:8,TUR:16,SAU:13,AZE:8,ARM:6,TKM:6,KWT:3,ARE:5,QAT:3,BHR:2,OMN:8,SYR:14,JOR:6,LBN:5,ISR:4,'YEM-N':9,'YEM-S':5,
 RUS:30,USA:30,CHN:31,IND:28,BRA:20,CAN:12,AUS:8,KAZ:12,UZB:8,TJK:4,KGZ:5,GEO:5,EGY:10,'DEU-W':8,'DEU-E':4,FRA:10,GBR:8,ITA:10,ESP:9,JPN:8,UKR:12,'UKR-CR':1,
 IDN:14,MEX:14,ARG:12,NGA:10,ZAF:9,DZA:10,LBY:6,SDN:8,SSD:4,ETH:8,IND:28,POL:8,KOR:6,PRK:6,VNM:8,THA:8,MMR:8,PHL:8,MYS:7,TWN:3,PSX:2,CYP:2,CYN:1,KOS:2};
function geomArea(g){let A=0;const ring=r=>{let s=0;for(let i=0,n=r.length-1;i<n;i++){s+=(r[i][0]*r[i+1][1]-r[i+1][0]*r[i][1])}return Math.abs(s)/2;};
 const polys=g.type==='Polygon'?[g.coordinates]:g.coordinates; for(const P of polys){A+=ring(P[0]);} return A;}
function bbox(g){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const polys=g.type==='Polygon'?[g.coordinates]:g.coordinates;for(const P of polys)for(const [x,y] of P[0]){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}return[x0,y0,x1,y1];}
function pip(pt,g){const polys=g.type==='Polygon'?[g.coordinates]:g.coordinates;for(const P of polys){let ins=false;for(const r of P){for(let i=0,j=r.length-1;i<r.length;j=i++){const [xi,yi]=r[i],[xj,yj]=r[j];if(((yi>pt[1])!==(yj>pt[1]))&&(pt[0]<(xj-xi)*(pt[1]-yi)/(yj-yi)+xi))ins=!ins;}}if(ins)return true;}return false;}
const feats=a1.features.filter(f=>f.geometry&&!DROP.has(f.properties.adm0_a3)&&!DROP.has(owner(f.properties.adm0_a3)));
feats.forEach((f,i)=>{f.i=i;f.bb=bbox(f.geometry);const p=f.properties;f.cx=(f.bb[0]+f.bb[2])/2;f.cy=(f.bb[1]+f.bb[3])/2;f.km=p.area_sqkm||geomArea(f.geometry)*12000;f.w=0;f.city=null;});
// وزن جمعیت از شهرها
for(const c of pp.features){const [x,y]=c.geometry.coordinates;const pm=c.properties.pop_max||0;
  for(const f of feats){const b=f.bb;if(x<b[0]||x>b[2]||y<b[1]||y>b[3])continue;if(pip([x,y],f.geometry)){f.w+=pm;if(!f.city||pm>f.city.pop)f.city={n:c.properties.name,pop:pm};break;}}}
// گروه‌ها
// جدا کردن سرزمین‌های دوردست
const NOFAR=new Set(['RUS','CHN','CAN','KAZ','BRA','IDN','ARG','CHL','IND','MNG','DZA']);
const oc={};for(const f of feats){const o=ownerOf(f);if(f.properties.adm0_a3!==o&&oc[o])continue;if(['Alaska','Hawaii'].includes(f.properties.name))continue;const c=oc[o]=oc[o]||{x:0,y:0,w:0};c.x+=f.cx*f.km;c.y+=f.cy*f.km;c.w+=f.km;}
for(const f of feats){f.sub=sub(f);const o=ownerOf(f);if(NOFAR.has(o))continue;const c=oc[o];const cx=c.x/c.w,cy=c.y/c.w;
  const d=Math.hypot((f.cx-cx)*Math.cos((f.cy+cy)/2*Math.PI/180),f.cy-cy);
  if(d>34||f.properties.adm0_a3==='GRL'||['Alaska','Hawaii'].includes(f.properties.name)){f.sub=o+'~'+(f.properties.adm0_a3!==o?f.properties.adm0_a3:(Math.round(f.cx/12)+'_'+Math.round(f.cy/12)));}}
CAP['DNK~GRL']=3;
const bySub={};for(const f of feats){(bySub[f.sub]=bySub[f.sub]||[]).push(f);}
const groups=[];
for(const [k,fs_] of Object.entries(bySub)){ if(k.includes('~')&&fs_.reduce((s,f)=>s+f.km,0)<2500&&!k.startsWith('CHN')) delete bySub[k]; }
const clean=s=>(s||'').replace(/^(استان|ناحیه|شهر|ایالت|منطقه|شهرستان|بخش|کانتی|ولایت|استان‌های|استانی)\s+/,'').replace(/ي/g,'ی').replace(/ك/g,'ک').trim();
for(const [k,fs_] of Object.entries(bySub)){
  const totKm=fs_.reduce((s,f)=>s+f.km,0);
  let cap=CAP[k]; if(cap==null&&k.includes('~'))cap=1; if(cap==null){ cap=Math.round(Math.sqrt(totKm)/110); cap=Math.max(totKm>9000?2:1,Math.min(12,cap)); }
  cap=Math.min(cap,fs_.length);
  let assign;
  if(cap>=fs_.length){assign=fs_.map((f,i)=>i);}
  else{ // k-means با شروع دورترین نقطه
    const lat0=fs_.reduce((s,f)=>s+f.cy,0)/fs_.length, kx=Math.cos(lat0*Math.PI/180);
    const P=fs_.map(f=>[f.cx*kx,f.cy]); const W=fs_.map(f=>Math.max(1,f.km));
    let C=[P[W.indexOf(Math.max(...W))].slice()];
    while(C.length<cap){let best=-1,bd=-1;P.forEach((p,i)=>{const d=Math.min(...C.map(c=>(c[0]-p[0])**2+(c[1]-p[1])**2))*Math.sqrt(W[i]);if(d>bd){bd=d;best=i;}});C.push(P[best].slice());}
    assign=new Array(P.length).fill(0);
    for(let it=0;it<40;it++){P.forEach((p,i)=>{let b=0,bd=1e18;C.forEach((c,j)=>{const d=(c[0]-p[0])**2+(c[1]-p[1])**2;if(d<bd){bd=d;b=j;}});assign[i]=b;});
      C=C.map((c,j)=>{let sx=0,sy=0,sw=0;P.forEach((p,i)=>{if(assign[i]===j){sx+=p[0]*W[i];sy+=p[1]*W[i];sw+=W[i];}});return sw?[sx/sw,sy/sw]:c;});}
  }
  const gm={};fs_.forEach((f,i)=>{(gm[assign[i]]=gm[assign[i]]||[]).push(f);});
  Object.values(gm).forEach((mem,j)=>{
    const big=mem.slice().sort((a,b)=>(b.w-a.w)||(b.km-a.km))[0];
    const p=big.properties;
    let n=clean(p.name_fa)||clean(p.name_ar)||p.name;
    const id=(k+'-'+(j+1)).toLowerCase();
    const o=ownerOf(mem[0]);
    groups.push({id,o,sub:k,n,en:p.name,iso:p.iso_3166_2,km:Math.round(mem.reduce((s,f)=>s+f.km,0)),w:Math.round(mem.reduce((s,f)=>s+f.w,0)),members:mem.length});
    mem.forEach(f=>f.g=id);
  });
}
const out={type:'FeatureCollection',features:feats.filter(f=>f.g).map(f=>({type:'Feature',properties:{g:f.g},geometry:f.geometry}))};
fs.writeFileSync(NE+'/grp.json',JSON.stringify(out));
fs.writeFileSync(NE+'/groups.json',JSON.stringify(groups));
const own={};for(const g of groups){own[g.o]=(own[g.o]||0)+1;}
console.log('features',feats.length,'groups',groups.length,'owners',Object.keys(own).length);
console.log(groups.filter(g=>['IRN','IRQ','TUR','RUS','GBR','ARE'].includes(g.o)).map(g=>g.o+':'+g.n).join(' | '));
