// همسایگی مناطق و نقطهٔ مرکز، برای مسیریابی راه‌ها
global.window={};require(process.argv[2]+'/map.js');const M=window.MAPDATA;
const box=process.argv[3]?JSON.parse(process.argv[3]):[2483,798,2711,997];
const own={};M.r.forEach((r,i)=>r[3].forEach(ring=>ring.forEach(a=>{a=a<0?~a:a;(own[a]=own[a]||new Set()).add(i);})));
const inb=r=>{const b=r[7];return !(b[2]<box[0]||b[0]>box[2]||b[3]<box[1]||b[1]>box[3]);};
const R=[];M.r.forEach((r,i)=>{if(inb(r))R.push({i,id:r[0],o:r[1],n:r[2],x:r[4],y:r[5]});});
const S=new Set(R.map(r=>r.i)),E=new Set();
Object.values(own).forEach(s=>{const a=[...s];for(const p of a)for(const q of a)if(p<q&&S.has(p)&&S.has(q))E.add(p+','+q);});
require('fs').writeFileSync(process.argv[4]||'/tmp/m3/adj.json',JSON.stringify({R,E:[...E].map(e=>e.split(',').map(Number))}));
console.log(R.length,E.size);
