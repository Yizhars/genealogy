#!/usr/bin/env node
/* Does the wheel (viewer/app.js) reach every generation in the data? Uses an invented line. No browser needed.   node tools/test-wheel.mjs */
import fs from 'node:fs';import path from 'node:path';import{fileURLToPath}from'node:url';
const src=fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)),'../viewer/app.js'),'utf8'),cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);if(i<0||j<0)throw Error('not found in app.js: '+a);return src.slice(i,j)};
const line=a=>cut(a,'\n');let bad=0;
for(const N of[1,4,7,9,12,25]){
  const people=Array.from({length:N},(_,i)=>({id:'g'+(i+1),parents:i+1<N?(i%2?[null,'g'+(i+2)]:['g'+(i+2),null]):[null,null],spouses:[]})),D={people,union:{parent:'g1',partners:[['g1',180]],flip:[]}};
  const T=new Function('D',`const P=Object.fromEntries(D.people.map(x=>[x.id,x])),state={hub:null};${line('const kids=')}\n${line('const same=')}\n${line('const unions=')}\n${cut('const R=','function tree()')};return{layout,depth,ring}`)(D);
  const gens=T.depth(),drawn=new Set(T.layout(gens).map(n=>n.id).filter(Boolean)),want=Math.max(3,N+1);
  if(gens!==want||drawn.size!==N){bad++;console.log(`WRONG: ${N} generations in the data, ${drawn.size} drawn, counter ${gens}`)}
  for(let g=1;g<=N;g++)if(!(T.ring(g+1)-T.ring(g)>50)){bad++;console.log(`WRONG: ring ${g} has no width`)}
}
console.log(bad?`${bad} wrong`:'ok: wheel, up to 25 generations');process.exit(bad?1:0);
