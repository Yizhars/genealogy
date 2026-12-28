// Saves Page of Testimony scans that Yad Vashem's public record pages display.
// Usage: node tools/yv-scans.mjs OUTDIR ID [ID...]   (needs: npm i playwright && npx playwright install chromium --only-shell, run from a folder that has it)
// Files are AVIF despite the .jpg URL. Convert: ffmpeg -i ID.src -frames:v 1 -vf scale=1300:-2 -q:v 5 yv-ID.jpg
import {createRequire} from 'module';import fs from 'fs';import path from 'path';
const {chromium}=createRequire(path.join(process.cwd(),'x.js'))('playwright');
const [out,...ids]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const b=await chromium.launch(),c=await b.newContext({viewport:{width:1300,height:1600}});await c.route(/google|gstatic/,r=>r.abort());
for(const id of ids){const p=await c.newPage();try{const w=p.waitForResponse(r=>/t_f_image.*remote_media/.test(r.url()),{timeout:20000});await p.goto('https://collections.yadvashem.org/en/names/'+id,{waitUntil:'domcontentloaded',timeout:20000});const r=await w;fs.writeFileSync(path.join(out,id+'.src'),await r.body());console.log(id,'ok',r.url().match(/remote_media\/(.*)\?/)[1])}catch(e){console.log(id,'FAIL',String(e).slice(0,100))}await p.close();await new Promise(r=>setTimeout(r,1500))}
await b.close();
