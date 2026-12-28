#!/usr/bin/env node
/* Checks how the site words family relations (viewer/app.js), on an invented family. No browser needed.   node tools/test-relations.mjs */
import fs from 'node:fs';import path from 'node:path';import{fileURLToPath}from'node:url';
const src=fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)),'../viewer/app.js'),'utf8'),cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);if(i<0||j<0)throw Error('not found in app.js: '+a);return src.slice(i,j)};
const line=a=>cut(a,'\n'),p=(id,sex,parents=[],spouses=[],grade)=>({id,he:id,sex,parents,spouses,...(grade&&{link:{grade}})});
const people=[p('GF','m'),p('GM','f'),p('Dad','m',['GF','GM'],['Mum','Ex']),p('Mum','f',['MF','MM']),p('Ex','f'),p('MF','m'),p('MM','f'),p('Me','m',['Dad','Mum'],['Wife']),p('Half','m',['Dad','Ex']),p('Sis','f',['Dad','Mum'],['SisMan']),p('SisMan','m'),
 p('Kid',undefined,['Me','Wife']),p('Wife','f',['WF',null]),p('WF','m'),p('WBro','m',['WF',null]),p('Aunt','f',['GF','GM'],['AuntMan']),p('AuntMan','m'),p('Cuz','f',['AuntMan','Aunt'],[],'Probable'),p('CuzKid','m',['X','Cuz']),p('X','m'),p('Niece','f',['SisMan','Sis']),p('GGF','m'),p('GUncle','m',['GGF',null]),p('Lone','m')];
people[0].parents=['GGF',null];
const T=new Function('D',`const P=Object.fromEntries(D.people.map(x=>[x.id,x])),state={hub:null};${line('const kids=')}\n${line('const same=')}\n${line('const unions=')}\nconst bare=s=>s;${cut('const SEX=','/* panels */')};return{relTo,facts:i=>facts(P[i])}`)({people});
const want=[['Me','Half','אח מצד האב'],['Half','Me','אח מצד האב'],['Me','Sis','אחות'],['Me','Dad','אב'],['Me','GM','סבתא מצד האב'],['Me','MM','סבתא מצד האם'],['Me','GGF','סבא רבא מצד האב'],['Me','Aunt','דודה מצד האב'],['Me','Kid','בן/בת'],['GF','Kid','נין/נינה'],['Me','Niece','אחיינית'],
 ['Me','Cuz','כנראה בת דודה ראשונה מצד האב'],['Me','CuzKid','כנראה בן של בת דודה ראשונה מצד האב'],['CuzKid','Me','כנראה בן דוד ראשון של האם'],['Me','GUncle','אח של סבא מצד האב'],['Me','Wife','בת זוג'],['Me','WF','חם, אב של Wife'],['Me','WBro','גיס, אח של Wife'],['Me','SisMan','גיס, בן הזוג של Sis'],['Dad','Wife','כלה, בת הזוג של Me'],['Me','AuntMan','בן זוג של דודה מצד האב'],['Me','Ex','בת זוג (בהווה או בעבר) של האב'],['Half','WF','אב של Wife'],['Me','Lone',''],['Me','Me','במרכז הגלגל']];
let bad=0;for(const[a,b,w]of want){const g=T.relTo(a,b);if(g!==w){bad++;console.log(`WRONG ${b} to ${a}: "${g}", should be "${w}"`)}}
for(const[i,w]of[['Me','בן של Dad וMum'],['Cuz','כנראה בת של AuntMan וAunt'],['Kid','בן/בת של Me וWife'],['SisMan','בן זוג של Sis']]){const g=T.facts(i);if(g!==w){bad++;console.log(`WRONG facts ${i}: "${g}", should be "${w}"`)}}
console.log(bad?`${bad} wrong`:`ok: ${want.length+4} relations`);process.exit(bad?1:0);
