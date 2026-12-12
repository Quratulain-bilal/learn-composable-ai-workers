const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
(async()=>{const b=await chromium.launch();const dir=process.argv[2],out=process.argv[3];
for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.svg'))){const svg=fs.readFileSync(path.join(dir,f),'utf8');
const m=svg.match(/width='(\d+)' height='(\d+)'/);const w=+m[1],h=+m[2];
const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:2});await p.setContent(`<html><body style="margin:0">${svg}</body></html>`);
await p.screenshot({path:path.join(out,f.replace('.svg','.png'))});await p.close();}
await b.close();})();
