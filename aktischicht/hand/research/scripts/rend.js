const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const [clip,n0,n1,port,outdir,table]=process.argv.slice(2);
const srv=http.createServer((q,res)=>{const f=path.join(__dirname,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{if(e){res.writeHead(404);res.end();return}res.writeHead(200,{'Content-Type':f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html':'application/octet-stream'});res.end(d)})}).listen(+port);
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:848,height:478}});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(`http://localhost:${port}/index.html?table=${table}&view=${process.env.VIEW||''}`);await p.waitForFunction('window.READY',null,{timeout:300000});
fs.mkdirSync(outdir,{recursive:true});
for(let i=+n0;i<+n1;i++){await p.evaluate(([c,t])=>window.render(c,t),[clip,i/30]);await p.locator('canvas').screenshot({path:`${outdir}/f_${String(i).padStart(4,'0')}.png`});}
await b.close();srv.close();})();
