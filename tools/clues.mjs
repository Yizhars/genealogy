// Reads a family's DEAD-ENDS.md and tells which person each row is about, for the "Clues" tab. Used by build.mjs.
// A row belongs to someone if its name column has their id in `backticks`, their first name with a surname or known spelling,
// or a first name nobody else in the family has. Two people fit the same full name? Then only the id counts.
// A row that names someone who is or may be living is left out.
const KIND={1:'disproven',2:'namesake',3:'searched',4:'unreached'},WHO={1:0,2:0,3:2,4:1};
const plain=s=>s.replace(/\[([^\]]*)\]\([^)]*\)/g,'$1').replace(/\*\*|~~|`/g,'').trim(),words=s=>s.match(/[^\W\d_]+(?:['’׳״"-][^\W\d_]+)*|[\p{L}\p{M}]+(?:['’׳״"-][\p{L}\p{M}]+)*/gu)||[];
const unprefix=w=>/^[א-ת]{4,}/.test(w)?[w,w.slice(1)]:[w];
export function rows(md){
  const out=[];let kind=0,head=0;
  for(const line of md.split(/\r?\n/)){
    const h=/^##\s+(\d)\./.exec(line);if(h){kind=+h[1];head=0;continue}if(/^##\s/.test(line)){kind=0;continue}
    if(!KIND[kind]||!/^\s*\|/.test(line))continue;const cells=line.trim().replace(/^\||\|$/g,'').split(/(?<!\\)\|/).map(c=>c.trim().replace(/\\\|/g,'|'));
    if(/^[\s:|-]+$/.test(line)){head=1;continue}if(!head)continue;
    out.push({kind:KIND[kind],who:cells[WHO[kind]]||'',cells:cells.slice(0,-1).filter((c,i)=>kind!==4||i!==1).map(plain),round:parseInt(cells.at(-1))||null,links:[...line.matchAll(/\]\((https?:[^)\s]+)\)/g)].map(m=>m[1])})}
  return out;
}
export function clues(md,people,names={},rounds={},hidden=new Set()){
  const forms=p=>[p.he?.split(' לבית ')[0],p.lat?.split(/\s+n[ée]e\s+/)[0]].filter(Boolean).map(s=>words(s.replace(/\([^)]*\)/g,''))).filter(w=>w.length).map(w=>[w[0],w.length>1?w.at(-1):null]);
  const F=new Map(people.map(p=>[p.id,forms(p)])),count={};for(const f of F.values())for(const w of new Set(f.map(x=>x[0])))count[w]=(count[w]||0)+1;
  const alt=(p,s)=>[s,...(names[s]||[]),...(p.aka||[]).flatMap(words)].filter(Boolean).map(x=>x.toLowerCase());
  const about=text=>{const ids=new Set([...text.matchAll(/`([\w-]+)`/g)].map(m=>m[1]).filter(i=>F.has(i))),W=new Set(words(plain(text))),low=new Set([...W].flatMap(unprefix).map(w=>w.toLowerCase())),full=[],only=[];
    for(const p of people)for(const[a,s]of F.get(p.id)){const near=[...W].some(w=>unprefix(w).includes(a));if(near&&s&&alt(p,s).some(x=>low.has(x))){full.push(p.id);break}if(W.has(a)&&count[a]===1){only.push(p.id);break}}
    const same=i=>JSON.stringify(F.get(i));for(const i of full)if(full.filter(j=>same(j)===same(i)).length===1)ids.add(i);for(const i of only)ids.add(i);return ids};
  const out={};
  for(const r of rows(md)){const all=about(r.cells.join(' ; ')+' ; '+r.who);if([...all].some(i=>hidden.has(i)))continue;
    for(const i of about(r.who))(out[i]??=[]).push({kind:r.kind,cells:r.cells,links:r.links,round:r.round,date:rounds[r.round]||''})}
  return out;
}
