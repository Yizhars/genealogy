#!/usr/bin/env node
/* Tests which person each DEAD-ENDS.md row goes to (tools/clues.mjs), on invented rows.   node tools/test-clues.mjs */
import{clues}from'./clues.mjs';
const p=(id,he,lat,x={})=>({id,he,lat,...x}),people=[p('dan1','נתיב דוגמאי','Nativ Dugmai'),p('dan2','נתיב דוגמאי','Nativ Dugmai'),p('gal','גל דוגמאי','Gal Dugmai née Mashal'),p('gal2','גל אגדי','Gal Agadi'),p('ziv','זיו משל','Ziv Mashal'),p('live','אור דוגמאי','Orr Dugmai',{living:true})];
const md=`# x
| not | a | row |
|---|---|---|
| Ziv | outside | 1 |
## 1. Disproven
| Thread | Evidence | Seen in | Round |
|---|---|---|---|
| Ziv was a sailor | [list](https://example.org/a) says **no** | image | 1 |
| Nativ Dugmai born 1900 | two people have this name | image | 1 |
| \`dan2\` born 1901 | the register | image | 2 |
## 2. Similar
| Person | Why | Seen in | Round |
|---|---|---|---|
| Gal Dugmay, baker | other parents | index | 2 |
## 3. Searched
| Where | Years | Names | Control | Round |
|---|---|---|---|---|
| Village | 1900 | Gal | Ziv was found | 2 |
| Village | 1901 | זיו משל | Orr Dugmai was found | 2 |
## 4. Could not reach
| Material | For whom | Where | Years | Why | Round |
|---|---|---|---|---|---|
| Births | לזיו משל | Fond 7 | 1880 | closed | 3 |
## Other
| Ziv | x | 9 |
`;
const r=clues(md,people,{Dugmai:['Dugmay']},{1:'2026-01-01',3:'2026-01-03'},new Set(['live'])),got=Object.fromEntries(Object.entries(r).map(([k,v])=>[k,v.map(x=>x.kind).join()]));
const want={ziv:'disproven,unreached',dan2:'disproven',gal:'namesake'},key=o=>JSON.stringify(Object.entries(o).sort());let bad=0;const no=t=>{bad++;console.log('WRONG clues: '+t)};
if(key(got)!==key(want))no(JSON.stringify(got));if(r.ziv?.[0].date!=='2026-01-01'||r.ziv?.[0].links[0]!=='https://example.org/a'||r.ziv?.[0].cells[1]!=='list says no')no('date, link or text: '+JSON.stringify(r.ziv));
console.log(bad?`${bad} wrong`:'ok: clues');process.exit(bad?1:0);
