#!/usr/bin/env node
/* A profile always links to the copy we keep of a source (viewer/app.js), on invented sources and on every built site. No browser needed.   node tools/test-saved.mjs [site folder ...] */
import fs from 'node:fs';import path from 'node:path';import{fileURLToPath}from'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),src=fs.readFileSync(path.join(root,'viewer/app.js'),'utf8'),cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);if(i<0||j<0)throw Error('not found in app.js: '+a);return src.slice(i,j)};
const load=S=>new Function('S',`const esc=x=>String(x??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'),told=()=>'';${cut('const sbtns=','\n')}\n${cut('const saved=','/* sources inside a profile')}${cut('const psrc=','\n')};return{psrc,esc,saved}`)(S);
let bad=0;const must=(ok,w)=>{if(!ok){bad++;console.log('WRONG '+w)}};
const f=n=>Array.from({length:n},(_,i)=>({file:`o/${i}.jpg`,label:`file ${i}`})),S={scan:{id:'scan',title:'a',image:'i/a.jpg'},one:{id:'one',title:'b',image:'i/b.jpg',originals:f(1)},five:{id:'five',title:'c',originals:f(5)},none:{id:'none',title:'d'}},T=load(S);
for(const big of[true,false]){must(T.psrc(['scan'],big).includes('href="i/a.jpg"'),'a scan with no listed file');must(T.psrc(['one'],big).includes('href="o/0.jpg"'),'one listed file');must(!T.psrc(['none'],big).includes('class="kept'),'no copy, no link')}
must(T.psrc(['five'],true).includes('o/2.jpg')&&T.psrc(['five'],true).includes('ועוד 2'),'five files, long');must(T.psrc(['five']).includes('5 קבצים'),'five files, short');
must(/psrc\)\(e\.sources\)/.test(src)&&/psrc\)\(srcOf\(id\)\.map\(s=>s\.id\),true\)/.test(src),'the profile uses the rule');
const dirs=process.argv.length>2?process.argv.slice(2):fs.existsSync(path.join(root,'sites'))?fs.readdirSync(path.join(root,'sites')).map(d=>path.join(root,'sites',d)).filter(d=>fs.existsSync(path.join(d,'data.js'))):[];
for(const d of dirs){const w={};new Function('window',fs.readFileSync(path.join(d,'data.js'),'utf8'))(w);const D=Object.values(w).find(x=>x&&x.sources);if(!D){must(false,path.basename(d)+': no data found');continue}
  const by=Object.fromEntries(D.sources.map(s=>[s.id,s])),t=load(by);let n=0;for(const s of D.sources){if(!s.image&&!(s.originals||[]).length)continue;n++;const h=t.psrc([s.id],true);must(h.includes(`href="${t.esc(t.saved(s)[0].file)}"`),`${path.basename(d)}: ${s.id}`)}
  console.log(`${path.basename(d)}: ${n} of ${D.sources.length} sources have a saved copy, all linked`)}
console.log(bad?`${bad} wrong`:'ok: saved copies in profiles');process.exit(bad?1:0);
