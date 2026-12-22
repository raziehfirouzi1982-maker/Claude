// گام ۲: تبدیل TopoJSON به دادهٔ فشردهٔ بازی (تصویر میلر)
const fs=require('fs');
const NE=process.argv[2]||'/tmp/ne', OUT=process.argv[3];
const t=JSON.parse(fs.readFileSync(NE+'/topo.json'));
const groups=JSON.parse(fs.readFileSync(NE+'/groups.json'));const G={};groups.forEach(g=>G[g.id]=g);
const obj=Object.values(t.objects)[0];
const [sx,sy]=t.transform.scale,[tx,ty]=t.transform.translate;
const W=4000, R=W/(2*Math.PI), LATMAX=84, LATMIN=-57;
const my=lat=>1.25*Math.log(Math.tan(Math.PI/4+0.4*lat*Math.PI/180));
const Y0=my(LATMAX), H=Math.round((Y0-my(LATMIN))*R);
const proj=(lon,lat)=>{lat=Math.max(LATMIN,Math.min(LATMAX,lat));return [ (lon+180)*Math.PI/180*R, (Y0-my(lat))*R ];};
const arcs=t.arcs.map(a=>{let x=0,y=0;return a.map(([dx,dy])=>{x+=dx;y+=dy;const p=proj(x*sx+tx,y*sy+ty);return [Math.round(p[0]*2)/2,Math.round(p[1]*2)/2];});});
const arcUse=arcs.map(()=>[]);
const regs=[];
obj.geometries.forEach((g,ri)=>{
  const polys=g.type==='Polygon'?[g.arcs]:g.type==='MultiPolygon'?g.arcs:[];
  const rings=[];
  for(const P of polys) for(const ring of P){ rings.push(ring); for(const ai of ring){const a=ai<0?~ai:ai; if(!arcUse[a].includes(ri))arcUse[a].push(ri);} }
  regs.push({g:g.properties.g,rings});
});
// مختصات حلقه
function ringPts(ring){const pts=[];for(const ai of ring){const a=ai<0?arcs[~ai].slice().reverse():arcs[ai];for(let i=pts.length?1:0;i<a.length;i++)pts.push(a[i]);}return pts;}
function area(p){let s=0;for(let i=0,j=p.length-1;i<p.length;j=i++)s+=(p[j][0]+p[i][0])*(p[j][1]-p[i][1]);return s/2;}
function inside(pt,ps){let c=false;for(let i=0,j=ps.length-1;i<ps.length;j=i++){const [xi,yi]=ps[i],[xj,yj]=ps[j];if(((yi>pt[1])!==(yj>pt[1]))&&(pt[0]<(xj-xi)*(pt[1]-yi)/(yj-yi)+xi))c=!c;}return c;}
function segD(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1];let u=((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1);u=Math.max(0,Math.min(1,u));return Math.hypot(p[0]-a[0]-u*dx,p[1]-a[1]-u*dy);}
function label(ps){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const [x,y] of ps){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  let best=null,bd=-1;const N=24;const dist=p=>{let m=1e9;for(let i=0,j=ps.length-1;i<ps.length;j=i++)m=Math.min(m,segD(p,ps[j],ps[i]));return m;};
  for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){const p=[x0+(x1-x0)*i/N,y0+(y1-y0)*j/N];if(!inside(p,ps))continue;const d=dist(p);if(d>bd){bd=d;best=p;}}
  if(best){let step=Math.max(x1-x0,y1-y0)/N;for(let k=0;k<4;k++){step/=2;const c=best;for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const p=[c[0]+i*step,c[1]+j*step];if(!inside(p,ps))continue;const d=dist(p);if(d>bd){bd=d;best=p;}}}}
  if(!best){best=[(x0+x1)/2,(y0+y1)/2];bd=0;}
  return {x:Math.round(best[0]),y:Math.round(best[1]),r:Math.round(bd),bb:[Math.floor(x0),Math.floor(y0),Math.ceil(x1),Math.ceil(y1)]};}
const out=[];
regs.forEach((r,ri)=>{
  let big=null,ba=0,tot=0,bb=[1e9,1e9,-1e9,-1e9];
  for(const ring of r.rings){const ps=ringPts(ring);const A=area(ps);if(A>0)tot+=A;if(Math.abs(A)>ba){ba=Math.abs(A);big=ps;}for(const [x,y] of ps){bb[0]=Math.min(bb[0],x);bb[1]=Math.min(bb[1],y);bb[2]=Math.max(bb[2],x);bb[3]=Math.max(bb[3],y);}}
  const L=big?label(big):{x:0,y:0,r:0};
  const nb=new Set();let coast=0;
  for(const ring of r.rings)for(const ai of ring){const a=ai<0?~ai:ai;const u=arcUse[a];if(u.length===1)coast+=arcs[a].length;for(const o of u)if(o!==ri)nb.add(o);}
  const g=G[r.g];
  out.push({id:r.g,o:g.o,sub:g.sub,n:g.n,en:g.en,km:g.km,w:g.w,rings:r.rings,lx:L.x,ly:L.y,lr:L.r,bb:bb.map(Math.round),nb:[...nb],coast:coast>2?1:0});
});
// کدگذاری کمانها
const enc=arcs.map(a=>{const f=[];let px=0,py=0;for(const [x,y] of a){const X=Math.round(x*2),Y=Math.round(y*2);f.push(X-px,Y-py);px=X;py=Y;}return f;});
const au=arcUse.map(u=>u.length===1?[u[0]]:u.slice(0,2));
const data={w:W,h:H,s:2,arcs:enc,au,r:out.map(r=>[r.id,r.o,r.n,r.rings,r.lx,r.ly,r.lr,r.bb,r.nb,r.coast,r.km,r.w,r.sub,r.en])};
fs.writeFileSync(OUT,'window.MAPDATA='+JSON.stringify(data)+';');
console.log('W',W,'H',H,'regions',out.length,'arcs',arcs.length,'bytes',fs.statSync(OUT).size);
const ir=out.filter(r=>r.o==='IRN');console.log('iran',ir.length,ir.slice(0,4).map(r=>r.n+' nb'+r.nb.length+' coast'+r.coast).join(', '));
