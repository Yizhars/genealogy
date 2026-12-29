// Checks every family's data and builds the sites. No internet, no packages.
//   node tools/build.mjs                    check all families, build every view into sites/<view>/
//   node tools/build.mjs example            one view
//   node tools/build.mjs example --export DIR a complete folder that works on its own (for a server or a USB stick)
// A view (views/<name>.json) says which families appear and how much of each: "full", "names" or "hide".
// What a view leaves out is never written to its site. See MULTI-FAMILY.md.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {createHash} from 'node:crypto';import {clues} from './clues.mjs';
const ROOT=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),FAM=path.join(ROOT,'families'),PARTS=['meta','people','events','sources','places','leads','slots','summary','updates'];
const G=['Proven','Probable','Possible','Unresolved','Disproven'],read=f=>JSON.parse(fs.readFileSync(f,'utf8')),fail=m=>{console.error(m);process.exit(1)};

/* 1. read and check one family. dir holds site/data, site/images, site/originals */
function family(id,dir){
  const site=path.join(dir,'site'),D={};for(const k of PARTS)D[k]=read(path.join(site,'data',k+'.json'));
  const mv=path.join(site,'data','moves.json');D.moves=fs.existsSync(mv)?read(mv):[]; // optional: who moved where and when, for the map
  const err=[],m=D.meta,rules=m.rules||{},ids=k=>new Set(D[k].map(x=>x.id)),P=ids('people'),S=ids('sources'),L=ids('places');
  for(const k of['people','events','sources','places'])if(ids(k).size!==D[k].length)err.push(k+': two entries share an id');
  for(const k of['people','sources'])for(const x of D[k])if(!/^[\w-]+$/.test(x.id)||x.id.includes('--'))err.push(`${x.id}: ids use letters, digits, _ and single -`);
  const need=(set,a,w)=>{for(const x of a||[])if(x&&!set.has(x))err.push(`${w}: unknown id "${x}"`)},living=new Set(D.people.filter(p=>p.living).map(p=>p.id));
  need(P,rules.maybeLiving,'rules.maybeLiving');if(m.id!==id)err.push(`meta.json: id should be "${id}"`);if(!m.branches)err.push('meta.json: no branches');
  for(const p of D.people){need(P,p.parents,p.id);need(P,p.spouses,p.id);if(p.branch&&!m.branches[p.branch])err.push(`${p.id}: branch "${p.branch}" is not in meta.json`);
    if(p.link&&!G.includes(p.link.grade))err.push(p.id+': bad grade');if(p.link?.basis&&(p.link.basis!=='firsthand'||p.link.grade!=='Proven'||!p.link.why))err.push(p.id+': basis is "firsthand", only with Proven and a why that names the speaker');if((p.parents||[]).some(Boolean)&&!p.link&&!p.living)err.push(p.id+': parent link has no grade');
    if(rules.livingNameOnly&&p.living&&(p.years||p.story||(p.notes||[]).length))err.push(p.id+': living person must be name only')}
  for(const e of D.events){need(P,e.people,e.id);need(S,e.sources,e.id);need(L,e.place?[e.place]:[],e.id);if(!(e.sources||[]).length)err.push(e.id+': event has no source');if(!G.includes(e.grade))err.push(e.id+': no grade');if(e.date&&!/^\d{4}(-\d\d){0,2}$/.test(e.date))err.push(e.id+': bad date');
    if(rules.livingNameOnly)for(const i of e.people)if(living.has(i))err.push(`${e.id}: living person "${i}" in event`)}
  for(const s of D.sources){need(P,s.people,s.id);need(S,s.related,s.id);if(s.image&&!fs.existsSync(path.join(site,s.image)))err.push(s.id+': image missing');if(!s.url&&s.type!=='עדות משפחתית'&&!s.noUrl)err.push(s.id+': no url');for(const o of s.originals||[])if(!fs.existsSync(path.join(site,o.file)))err.push(s.id+': original missing '+o.file);
    if(rules.originals){if(!(s.originals||[]).length&&!s.noOriginal)err.push(s.id+': no original kept, and no noOriginal reason');if(!s.how)err.push(s.id+': no search directions (how)')}}
  for(const s of D.summary.sections)for(const b of s.body){if(typeof b==='string')for(const x of b.matchAll(/\[\^([\w-]+)\]/g))need(S,[x[1]],'summary');else need(S,[b.fig],'summary')}
  for(const l of D.leads){need(P,l.people,'lead');need(S,l.sources,'lead');if(!l.caution||!l.settle)err.push('lead without caution/settle: '+l.claim)}
  for(const s of D.slots)need(P,[s.child],'slot');need(P,[m.union?.parent,...(m.union?.partners||[]).map(x=>x[0])],'union');if(!m.union)err.push('meta.json: no union (who the wheel is drawn around)');
  /* what's new: the newest entry is this round's, and every person and source is listed as new exactly once */
  if(D.updates[0]?.round!==m.round)err.push(`updates.json: no entry for round ${m.round}`);
  D.updates.forEach((u,i)=>{const w='update '+u.round;if(i&&u.round>=D.updates[i-1].round)err.push(w+': wrong order');if(!u.title||!u.summary||!/^\d{4}-\d\d-\d\d$/.test(u.date))err.push(w+': needs title, summary, date');for(const c of u.changes){need(P,c.people,w);need(S,c.sources,w)}need(P,u.newPeople,w);need(S,u.newSources,w)});
  for(const[k,f]of[['people','newPeople'],['sources','newSources']]){const n={};for(const u of D.updates)for(const i of u[f])n[i]=(n[i]||0)+1;for(const x of D[k])if(n[x.id]!==1)err.push(`updates.json: ${k} "${x.id}" listed as new ${n[x.id]||0} times, not once`)}
  // what was already checked about each person, from DEAD-ENDS.md, for the Clues tab
  const ends=path.join(dir,'DEAD-ENDS.md'),nm=path.join(dir,'names.json'),hush=new Set([...living,...rules.maybeLiving||[]]);D.tried=fs.existsSync(ends)?clues(fs.readFileSync(ends,'utf8'),D.people,fs.existsSync(nm)?read(nm):{},Object.fromEntries(D.updates.map(u=>[u.round,u.date])),hush):{};
  err.push(...routes(D,need,P,S,L));if(rules.livingNameOnly&&D.moves.some(m=>(m.people||[]).some(i=>living.has(i))))err.push('moves.json: living people are name only here');
  if(rules.noIdNumbers&&/\b\d{9}\b/.test(JSON.stringify(D.people)+JSON.stringify(D.events)+JSON.stringify(D.moves)+JSON.stringify(Object.values(D.tried).flat().map(r=>r.cells))))err.push('9-digit number found (possible ID number)');
  if(err.length)fail(`${id}: not built\n  `+err.join('\n  '));
  console.log(`ok: ${id}, ${D.people.length} people, ${D.events.length} events, ${D.sources.length} sources, ${D.leads.length} leads`);
  return{id,site,...D};
}

/* moves.json: {people, from, to, via, date, dateLabel, grade, kind, until, text, sources}. No "from": known to live there from that date on.
   "to": null: left, and nobody knows where to. "until": the last year anything is known, for someone whose death year isn't.
   Every road must join up: a move starts where the last one ended, or where the person was born */
function routes(D,need,P,S,L){
  const err=[],at={},byId=Object.fromEntries(D.people.map(p=>[p.id,p])),whose=e=>['birth','death','burial'].includes(e.type)||e.people.length===1?e.people.slice(0,1):[];
  for(const e of D.events)if(e.type==='birth'&&e.date&&e.place)for(const i of whose(e))(at[i]??=[]).push({date:e.date,to:e.place});
  for(const m of D.moves){const w=`moves.json: ${(m.people||[]).join(', ')} ${m.date}`;need(P,m.people,w);need(S,m.sources,w);need(L,[m.from,m.to,...m.via||[]],w);
    if(!(m.people||[]).length||!m.dateLabel||!(m.sources||[]).length||!G.includes(m.grade)||!/^\d{4}(-\d\d){0,2}$/.test(m.date||''))err.push(w+': needs people, date, dateLabel, grade, sources');
    if(!m.from&&!m.to)err.push(w+': no place');if(m.kind&&!['deport','flight'].includes(m.kind))err.push(w+': bad kind');if(m.until&&!/^\d{4}$/.test(m.until))err.push(w+': until is a year');for(const i of m.people||[])(at[i]??=[]).push(m)}
  for(const[i,a]of Object.entries(at)){const p=byId[i];if(!p||!a.some(m=>m.people))continue;let here=null;
    for(const m of a.map((m,n)=>[m,n]).sort(([x,n],[y,k])=>x.date.slice(0,4)-y.date.slice(0,4)||!!x.from-!!y.from||x.date.localeCompare(y.date)||n-k).map(x=>x[0])){if(m.from&&here&&m.from!==here)err.push(`moves.json: ${i} leaves ${m.from} in ${m.date}, but was in ${here}`);if(m.to)here=m.to}
    const ends=D.events.some(e=>['death','burial'].includes(e.type)&&e.date&&whose(e).includes(i))||/(–|נפטר|נרצח).*\d{4}/.test(p.years||'');if(!p.living&&!ends&&!a.at(-1).until)err.push(`moves.json: ${i} has no known death year, so the last entry needs "until"`)}
  return err;
}

/* 2. one family at the level the view asks for. Ids of guest families get "<family>--" in front, so two people with the same id never mix */
const NAMES=['id','he','lat','living','parents','spouses','sex','branch','years','link','relation','brief'];
function cut(F,show,guest){
  const pre=x=>x&&(guest?F.id+'--'+x:x),lv=p=>typeof show==='string'?show:show[p.branch]||show['*']||'hide',lvl=Object.fromEntries(F.people.map(p=>[p.id,lv(p)]));
  for(const l of typeof show==='string'?[show]:Object.values(show))if(!['full','names','hide'].includes(l))fail(`view: unknown level "${l}" for ${F.id}`);
  if(typeof show!=='string')for(const b of Object.keys(show))if(b!=='*'&&!F.meta.branches[b])fail(`view: ${F.id} has no branch "${b}"`);
  const all=F.people.every(p=>lvl[p.id]==='full'),on=i=>lvl[i]&&lvl[i]!=='hide',full=a=>(a||[]).every(i=>lvl[i]==='full'),ref=i=>i&&on(i)?pre(i):null;
  const people=F.people.filter(p=>on(p.id)).map(p=>{const kin={parents:(p.parents||[]).map(ref),spouses:(p.spouses||[]).map(ref).filter(Boolean)};
    if(lvl[p.id]==='full')return{...p,...(all&&F.tried[p.id]&&{tried:F.tried[p.id]}),...((F.meta.rules?.maybeLiving||[]).includes(p.id)&&{maybe:true}),id:pre(p.id),branch:p.branch&&(guest?F.id+'--'+p.branch:p.branch),...kin};
    // names only: who they are and how they connect. Living people: no years either.
    const q={id:pre(p.id),he:p.he,lat:p.lat,living:!!p.living||(F.meta.rules?.maybeLiving||[]).includes(p.id),...kin,branch:p.branch&&(guest?F.id+'--'+p.branch:p.branch),relation:guest?F.meta.title:'',brief:true};
    if(p.sex)q.sex=p.sex;if(!q.living&&p.years)q.years=p.years;if(p.link)q.link={grade:p.link.grade,...(p.link.basis?{basis:p.link.basis}:{}),why:''};return q});
  // a document, event or lead is shown only if everyone in it is shown in full
  const src=F.sources.filter(s=>full(s.people)&&((s.people||[]).length||all)),SS=new Set(src.map(s=>s.id)),sr=a=>(a||[]).filter(i=>SS.has(i)).map(pre),file=f=>f&&F.id+'/'+f;
  const sources=src.map(s=>({...s,id:pre(s.id),people:(s.people||[]).map(pre),...(s.related&&{related:sr(s.related)}),...(s.image&&{image:file(s.image)}),...(s.originals&&{originals:s.originals.map(o=>({...o,file:file(o.file)}))})}));
  const events=F.events.filter(e=>full(e.people)&&e.sources.some(i=>SS.has(i))).map(e=>({...e,id:pre(e.id),people:e.people.map(pre),sources:sr(e.sources),place:pre(e.place)||null}));
  const leads=F.leads.filter(l=>full(l.people)&&l.sources.every(i=>SS.has(i))&&((l.people||[]).length||all)).map(l=>({...l,people:(l.people||[]).map(pre),sources:sr(l.sources)}));
  const moves=F.moves.filter(m=>full(m.people)&&m.sources.some(i=>SS.has(i))).map(m=>({...m,people:m.people.map(pre),from:pre(m.from)||null,to:pre(m.to)||null,...(m.via&&{via:m.via.map(pre)}),sources:sr(m.sources)}));
  const used=new Set([...events.map(e=>e.place),...moves.flatMap(m=>[m.from,m.to,...m.via||[]])]),places=F.places.map(x=>({...x,id:pre(x.id)})).filter(x=>all||used.has(x.id));
  // the written story and the news speak about everyone, so they need the whole family in full
  const note=t=>guest?t.replace(/\[\^([\w-]+)\]/g,(m,i)=>`[^${pre(i)}]`):t,summary=all?F.summary.sections.map(s=>({...s,body:s.body.map(b=>typeof b==='string'?note(b):{...b,fig:pre(b.fig)})})):[];
  const branches=Object.fromEntries(Object.entries(F.meta.branches).filter(([k])=>F.people.some(p=>p.branch===k&&on(p.id))).map(([k,b])=>[guest?F.id+'--'+k:k,b]));
  return{people,sources,events,leads,places,moves,summary,branches,slots:F.slots.filter(s=>full([s.child])).map(s=>({...s,child:pre(s.child)})),updates:all?F.updates.map(u=>({...u,changes:u.changes.map(c=>({...c,people:(c.people||[]).map(pre),sources:sr(c.sources)})),newPeople:u.newPeople.map(pre),newSources:sr(u.newSources)})):[],n:{full:people.filter(p=>!p.brief).length,names:people.filter(p=>p.brief).length}};
}

/* every branch in a view gets its own colour. The main family keeps the colours of its meta.json; another family's branch changes only if it is too close to one already used */
const lab=h=>{const[r,g,b]=[1,3,5].map(i=>{const v=parseInt(h.slice(i,i+2),16)/255;return v>.04045?((v+.055)/1.055)**2.4:v/12.92}),f=t=>t>.008856?Math.cbrt(t):7.787*t+16/116,x=f((.4124*r+.3576*g+.1805*b)/.9505),y=f(.2126*r+.7152*g+.0722*b),z=f((.0193*r+.1192*g+.9505*b)/1.089);return[116*y-16,500*(x-y),200*(y-z)]};
const hsl=(h,s,l)=>'#'+[0,8,4].map(n=>{const k=(n+h/30)%12;return Math.round(255*(l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')}).join('');
const TINTS=[];for(let h=0;h<360;h+=12)for(const[s,l]of[[.32,.7],[.5,.82],[.34,.6]])TINTS.push(hsl(h,s,l));
const apart=(c,used)=>Math.min(...used.map(u=>Math.hypot(...lab(c).map((v,i)=>v-lab(u)[i]))));
function recolour(branches){const used=['#f6f1e4','#d5cfc4'];for(const[k,b]of Object.entries(branches)){let color=b.color;if(k.includes('--')&&apart(color,used)<17)color=TINTS.reduce((a,c)=>apart(c,used)>apart(a,used)?c:a);used.push(color);branches[k]={...b,color}}}

/* 3. a view: the main family first, the others joined to it through families/links.json */
function assemble(name,V,FAMS){
  const main=FAMS[V.main];if(!main)return null;
  const D={...main.meta,view:name,title:V.title||main.meta.title,people:[],events:[],sources:[],places:[],leads:[],slots:[],moves:[],summary:{...main.summary,sections:[]},updates:[],guests:[],branches:{}},say=[];
  for(const id of[V.main,...Object.keys(V.show).filter(k=>k!==V.main)]){const F=FAMS[id];if(!F){say.push(`${id}: not on this computer, left out`);continue}if(!V.show[id])fail(`${name}: no level for ${id}`);
    const c=cut(F,V.show[id],id!==V.main);if(id!==V.main)for(const m of c.moves)m.fam=id;for(const k of['people','events','sources','places','leads','slots','moves'])D[k].push(...c[k]);if(id===V.main)D.updates=c.updates;else if(c.updates.length){D.guests.push({id,title:F.meta.title,round:F.meta.round,updates:c.updates,summary:{title:F.summary.title,sub:F.summary.sub}});for(const x of[...c.summary,...c.leads])x.fam=id}D.summary.sections.push(...c.summary);Object.assign(D.branches,c.branches);say.push(`${id}: ${c.n.full} in full, ${c.n.names} by name`)}
  const has=new Set(D.people.map(p=>p.id)),key=x=>{const[f,i]=x.split(':');return f===V.main?i:f+'--'+i};
  for(const{same}of read(path.join(FAM,'links.json'))){const ks=same.map(key).filter(k=>has.has(k)).sort((a,b)=>a.includes('--')-b.includes('--'));if(ks.length<2)continue;const[keep,...rest]=ks,K=D.people.find(p=>p.id===keep);
    for(const r of rest){const X=D.people.find(p=>p.id===r);if(!(K.parents||[]).some(Boolean)&&(X.parents||[]).some(Boolean)){K.parents=X.parents;if(X.link)K.link=X.link}K.spouses=[...new Set([...K.spouses||[],...X.spouses||[]])].filter(i=>i!==keep);
      const fix=a=>[...new Set((a||[]).map(i=>i===r?keep:i))];D.people=D.people.filter(p=>p!==X);for(const p of D.people){p.parents=(p.parents||[]).map(i=>i===r?keep:i);p.spouses=fix(p.spouses)}for(const k of['events','sources','leads','moves'])for(const x of D[k])x.people=fix(x.people);for(const g of D.guests)for(const u of g.updates){u.newPeople=fix(u.newPeople);for(const c of u.changes)c.people=fix(c.people)}for(const s of D.slots)if(s.child===r)s.child=keep;has.delete(r)}}
  for(const k of Object.keys(D.branches))if(!D.people.some(p=>p.branch===k))delete D.branches[k];recolour(D.branches);
  if(V.input)D.input=true; // signed-in relatives can send a note: share/server.py
  if(fs.existsSync(path.join(FAM,'news.json')))D.project=read(path.join(FAM,'news.json')).map(({after,...n})=>({...n,after:after?.[V.main]??0})); // the round it followed; 0: older than this family's rounds
  if(V.wheel){const w=key(V.wheel),p=D.people.find(x=>x.id===w);if(!p)fail(`${name}: the wheel is drawn around "${V.wheel}", who is not in this view`);const s=p.spouses.slice(0,1);D.union={parent:w,partners:[w,...s].map(i=>[i,180/(1+s.length)]),flip:[]}}
  /* last check: nobody shown by name carries anything more */
  const brief=new Set(D.people.filter(p=>p.brief).map(p=>p.id)),err=[];
  for(const p of D.people)if(p.brief){for(const k of Object.keys(p))if(!NAMES.includes(k))err.push(`${p.id}: "${k}" in a names-only entry`);if(p.living&&p.years)err.push(p.id+': years of a living person');if(p.link?.why)err.push(p.id+': reasoning in a names-only entry')}
  for(const k of['events','sources','leads','moves'])for(const x of D[k])for(const i of x.people||[]){if(brief.has(i))err.push(`${k}: ${x.id||x.claim} is about ${i}, who is names-only`);if(!has.has(i))err.push(`${k}: ${x.id} unknown person ${i}`)}
  for(const p of D.people)for(const i of[...p.parents,...p.spouses])if(i&&!has.has(i))err.push(`${p.id}: unknown relative ${i}`);
  const kin=new Map(D.people.map(p=>[p.id,p.parents.filter(Boolean)])),done=new Set(),climb=(i,road)=>{if(road.has(i)){err.push(`${i}: is listed as their own ancestor`);return}if(done.has(i))return;road.add(i);for(const x of kin.get(i)||[])climb(x,road);road.delete(i);done.add(i)};for(const i of kin.keys())climb(i,new Set());
  if(err.length)fail(`${name}: not built\n  `+err.join('\n  '));
  delete D.rules;for(const u of[...D.updates,...D.guests.flatMap(g=>g.updates)])delete u.shareSummary;return{D,say};
}

/* 4. write: sites/<view>/ points at the shared files; --export copies everything the view uses, and nothing else */
function write(name,D,FAMS,out,alone){
  fs.mkdirSync(out,{recursive:true});const V=path.join(ROOT,'viewer'),files=['fonts.css','style.css','geo.js','app.js'],at=f=>{const[id,...r]=f.split('/');return[FAMS[id].site,r.join('/')]};
  const each=f=>{for(const s of D.sources){if(s.image)s.image=f(s.image);for(const o of s.originals||[])o.file=f(o.file)}};
  if(alone){each(f=>{const[site,r]=at(f),to=path.join(out,'files',f);fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(path.join(site,r),to);return'files/'+f});for(const f of files)fs.copyFileSync(path.join(V,f),path.join(out,f));fs.cpSync(path.join(V,'fonts'),path.join(out,'fonts'),{recursive:true})}
  else each(f=>{const[site,r]=at(f);return path.relative(out,path.join(site,r)).split(path.sep).join('/')});
  for(const n of D.project||[])n.docs=(n.docs||[]).map(f=>({name:f,...(!alone&&{file:path.relative(out,path.join(ROOT,f)).split(path.sep).join('/')})}));
  const js='window.DATA='+JSON.stringify(D).replace(/</g,'\\u003c')+';';fs.writeFileSync(path.join(out,'data.js'),js);
  // stamp each file with its content, so browsers never show an old version after an update
  const v=f=>createHash('sha1').update(f==='data.js'?js:fs.readFileSync(path.join(V,f))).digest('hex').slice(0,8),base=alone?'':path.relative(out,V).split(path.sep).join('/')+'/';
  const html=fs.readFileSync(path.join(V,'index.html'),'utf8').replace('{{TITLE}}',(D.siteTitle||D.title).replace(/[<&]/g,'')).replace(/(src|href)="([\w-]+\.(?:js|css))"/g,(m,a,f)=>`${a}="${f==='data.js'?'':base}${f}?v=${v(f)}"`);fs.writeFileSync(path.join(out,'index.html'),html);
}

const args=process.argv.slice(2),x=args.indexOf('--export'),dest=x>=0?args.splice(x,2)[1]:null,o=args.indexOf('--family-dir'),swap=o>=0?args.splice(o,2)[1]:null; // --family-dir id=DIR: read this family from another folder (used by family filters)
if(x>=0&&(!dest||args.length!==1))fail('Use: node tools/build.mjs VIEW --export DIR');
const over=swap?Object.fromEntries([swap.split('=')]):{},FAMS={};
for(const id of fs.readdirSync(FAM).sort())if(fs.existsSync(path.join(FAM,id,'site','data','meta.json')))FAMS[id]=family(id,over[id]?path.resolve(over[id]):path.join(FAM,id));
const names=args.length?args:fs.readdirSync(path.join(ROOT,'views')).filter(f=>f.endsWith('.json')).map(f=>f.slice(0,-5)).sort();
for(const n of names){const f=path.join(ROOT,'views',n+'.json');if(!fs.existsSync(f))fail(`No view called "${n}" in views/`);const V=read(f);
  if(V.filter&&!swap){console.log(`skip: ${n}, built by ${V.filter}`);continue}
  const r=assemble(n,V,FAMS);if(!r){console.log(`skip: ${n}, needs the family "${V.main}"`);if(dest)process.exit(1);continue}
  if(dest&&fs.existsSync(dest)&&fs.readdirSync(dest).length)fail(`${dest} is not empty`);
  write(n,r.D,FAMS,dest?path.resolve(dest):path.join(ROOT,'sites',n),!!dest);console.log(`built: ${dest||'sites/'+n} | ${r.say.join(' | ')}`)}
