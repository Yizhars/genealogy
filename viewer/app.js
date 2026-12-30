'use strict';
const D=window.DATA,$=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const idx=a=>Object.fromEntries(a.map(x=>[x.id,x]));
const P=idx(D.people),S=idx(D.sources),L=idx(D.places);
const GR={Proven:'מוכח',Probable:'סביר',Possible:'אפשרי',Unresolved:'לא הוכרע',Disproven:'הופרך'};
const grade=(g,basis)=>g?`<span class="grade g-${g}">${g==='Proven'&&basis==='firsthand'?'ידוע מעדות ישירה':GR[g]}</span>`:'';
const BR=Object.fromEntries(Object.entries(D.branches).map(([k,b])=>[k,b.he]));for(const[k,b]of Object.entries(D.branches))document.documentElement.style.setProperty('--'+k,b.color);
const color=p=>`var(--${p.branch||'other'})`;
/* the card colours are pale, so a line takes a stronger tone of the same colour */
const deep=p=>{const v=getComputedStyle(document.documentElement).getPropertyValue(`--${p.branch||'other'}`).trim(),c=/^#[0-9a-f]{6}$/i.test(v)?[1,3,5].map(i=>parseInt(v.slice(i,i+2),16)):null;if(!c)return color(p);const m=(c[0]+c[1]+c[2])/3;return`rgb(${c.map(x=>Math.max(0,Math.min(255,Math.round((m+(x-m)*2.4)*.72))))})`};
const when=t=>`<bdi>${esc(t)}</bdi>`; // a range of dates keeps its order inside Hebrew text
const kids=id=>D.people.filter(p=>!p.synthetic&&(p.parents||[]).includes(id));
const sibs=p=>D.people.filter(q=>q!==p&&(q.parents||[]).some(x=>x&&(p.parents||[]).includes(x)));
const evOf=id=>D.events.filter(e=>e.people.includes(id)).sort((a,b)=>(a.date||'9').localeCompare(b.date||'9'));
const srcOf=id=>D.sources.filter(s=>(s.people||[]).includes(id));
const pbtn=id=>P[id]?`<button class="chip" data-p="${id}"><span class="dot" style="background:${color(P[id])}"></span>${esc(P[id].he)}</button>`:'';
/* beside a fact: a ? when it isn't proven, and an icon for each source */
const mark=e=>`<span class="mk">${e.grade==='Proven'?'':`<b class="q" title="${GR[e.grade]}" aria-label="${GR[e.grade]}">?</b>`}${(e.sources||[]).filter(i=>S[i]).slice(0,3).map(i=>`<button class="si" data-s="${i}" title="${esc(S[i].title)}" aria-label="מקור: ${esc(S[i].title)}"><svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M4 1.5h5.5L13 5v9.5H4zM9.5 1.5V5H13M6 8h5M6 11h5" fill="none" stroke="currentColor" stroke-width="1.3"/></svg></button>`).join('')}</span>`;
const written=e=>e.asWritten?`<div class="small asw"><span class="mute">כפי שכתוב:</span> <q dir="auto">${esc(e.asWritten)}</q></div>`:'';
const told=s=>s.informant?'מפי '+s.informant:'';
const sbtns=ids=>`<div class="srcs">${(ids||[]).filter(i=>S[i]).map(i=>`<button data-s="${i}">${esc(S[i].title)}${told(S[i])?` <span class="mute small">· ${esc(told(S[i]))}</span>`:''}</button>`).join('')||'<span class="mute small">אין מקור</span>'}</div>`;
/* the copy we keep of a source: the files listed for it, or else its scan. A profile always shows it next to the source; not for the living, who are name only */
const saved=s=>(s.originals||[]).length?s.originals:s.image?[{file:s.image,label:s.type==='תצלום'?'התמונה':'הסריקה'}]:[];
const keptLinks=(s,max=3)=>{const k=saved(s),out=(o,w)=>`<a href="${esc(o.file)}" target="_blank" rel="noopener noreferrer">${esc(w)}</a>`;return!k.length?'':`<div class="kept small"><span class="mute">העותק השמור:</span> ${max===1&&k.length===1?out(k[0],'פתיחה'):k.length>max?`${max===1?'':k.slice(0,max).map(o=>out(o,o.label)).join(' · ')+' · '}<button data-s="${s.id}">${max===1?`${k.length} קבצים`:`ועוד ${k.length-max}`}</button>`:k.map(o=>out(o,o.label)).join(' · ')}</div>`};
/* sources inside a profile. big: with a small picture and every file by name; otherwise one short line */
const psrc=(ids,big)=>{const a=(ids||[]).filter(i=>S[i]);return a.length?a.map(i=>`<div class="ps">${big&&S[i].image?`<button class="pt" data-s="${i}" tabindex="-1" aria-hidden="true"><img loading="lazy" src="${esc(S[i].image)}" alt=""></button>`:''}<div>${sbtns([i])}${keptLinks(S[i],big?3:1)}</div></div>`).join(''):sbtns(a)};
const yrs=p=>p.years||'';
const same=(a,b)=>[0,1].every(i=>((a.parents||[])[i]||null)===((b.parents||[])[i]||null));
/* children grouped by the other parent, so every marriage is its own group */
const unions=id=>{const m=new Map((P[id].spouses||[]).map(s=>[s,[]]));for(const k of kids(id)){const o=k.parents.find(x=>x&&x!==id)||'';m.has(o)||m.set(o,[]);m.get(o).push(k)}return[...m]};
/* the families shown in full: the main one first. Timeline, documents, places, story, hypotheses and news show one family at a time:
   the family of whoever is in the middle of the wheel, until someone picks another with the buttons. state.feed is that choice */
const FEEDS=[{id:'',title:D.title,round:D.round,updates:D.updates,summary:D.summary},...(D.guests||[])],ALL={id:'*',title:'הכול'};
/* whose family someone belongs to. A person two families share belongs to the guest family if all known parents are there */
const feedOf=id=>{const own=i=>FEEDS.find(f=>f.id&&i.startsWith(f.id+'--')),ps=(P[id]?.parents||[]).filter(Boolean),f=id&&(own(id)||(ps.length&&own(ps[0])));return f&&(own(id)||ps.every(i=>own(i)===f))?f:FEEDS[0]};
/* what belongs to a family: its own records, and records of the main family about its people */
const guestOf=x=>FEEDS.find(f=>f.id&&(x.fam===f.id||(x.id||'').startsWith(f.id+'--')));
const inFeed=(x,F)=>F===ALL||(F.id?guestOf(x)===F||(!guestOf(x)&&(x.people||[]).some(i=>feedOf(i)===F)):!guestOf(x));
const feed=all=>all&&state.feed==='*'?ALL:FEEDS.find(f=>f.id===state.feed)||feedOf(state.hub);
const feedBar=(F,all,dot=()=>'')=>FEEDS.length<2?'':`<div class="feeds" role="group" aria-label="של איזו משפחה">${[...FEEDS,...(all?[ALL]:[])].map(f=>`<button class="chip" data-feed="${f.id}" aria-pressed="${f===F}">${esc(f.title)}${dot(f)}</button>`).join('')}</div>`;
const nothing=t=>`<p class="none">${t}</p>`;
const VIEWS=[['tree','אילן'],['family','כל המשפחה'],['artifacts','מסמכים'],['timeline','ציר זמן'],['places','מקומות'],['summary','סיפור'],['news','מה חדש']].filter(([k])=>({artifacts:D.sources,timeline:D.events,places:D.events,summary:D.summary.sections,news:FEEDS.flatMap(f=>f.updates)})[k]?.length!==0);
let view='',Z=null,state={gens:0,leads:true,gal:'gallery',tl:'stories',year:null,sel:null,type:'',br:null,hub:null};

/* pan+zoom shared by tree and map */
function panzoom(svg,g,t,on){
  let raf;const put=()=>{g.setAttribute('transform',`translate(${t.x},${t.y}) scale(${t.k})`);on&&on(t)};
  const go=(n,ms=450)=>{cancelAnimationFrame(raf);if(matchMedia('(prefers-reduced-motion:reduce)').matches)ms=0;const a={...t},s=performance.now();
    const f=now=>{const u=ms?Math.min(1,(now-s)/ms):1,e=1-(1-u)**3;t.k=a.k*(n.k/a.k)**e;const r=n.k===a.k?e:(t.k-a.k)/(n.k-a.k);t.x=a.x+(n.x-a.x)*r;t.y=a.y+(n.y-a.y)*r;put();if(u<1)raf=requestAnimationFrame(f)};f(s)};
  const at=(f,x,y,ms)=>{const k=Math.max(t.min,Math.min(t.max,t.k*f));go({k,x:x-(x-t.x)*k/t.k,y:y-(y-t.y)*k/t.k},ms)};
  svg.addEventListener('wheel',e=>{e.preventDefault();const b=svg.getBoundingClientRect();at(Math.exp(-e.deltaY*.0016),e.clientX-b.left,e.clientY-b.top,0)},{passive:false});
  const pt=new Map();let moved=0;
  svg.addEventListener('pointerdown',e=>{pt.set(e.pointerId,[e.clientX,e.clientY]);moved=0});
  svg.addEventListener('pointermove',e=>{const o=pt.get(e.pointerId);if(!o)return;const n=[e.clientX,e.clientY];
    if(pt.size===1){moved+=Math.abs(n[0]-o[0])+Math.abs(n[1]-o[1]);if(moved>4){t.x+=n[0]-o[0];t.y+=n[1]-o[1];put()}}
    else{const q=[...pt].find(([i])=>i!==e.pointerId)[1],b=svg.getBoundingClientRect();moved=9;at(Math.hypot(n[0]-q[0],n[1]-q[1])/Math.max(1,Math.hypot(o[0]-q[0],o[1]-q[1])),(n[0]+q[0])/2-b.left,(n[1]+q[1])/2-b.top,0)}
    pt.set(e.pointerId,n)});
  for(const v of['pointerup','pointercancel','pointerleave'])svg.addEventListener(v,e=>pt.delete(e.pointerId));
  svg.addEventListener('click',e=>{if(moved>4){e.stopPropagation();e.preventDefault()}},true);
  put();return{go,by:f=>at(f,svg.clientWidth/2,svg.clientHeight/2,300),reset:null};
}

/* 1. tree: one circle. Upper half: the partners side by side with their ancestors. Lower half: all their children, partners, grandchildren. */
const R=[0,92,205,330,480,650,820,990],ring=i=>R[i]??R.at(-1)+170*(i-R.length+1),LOW=[92,186,232,336],LOWH=[92,232,292,440],low=()=>state.hub?LOWH:LOW,bare=s=>s.replace(/,? (כנראה )?לבית .*/,'').replace(/ \([^)]*\)/g,'').replace(/^(ד״ר|פרופ׳) /,'').replace(/,.*/,'');
/* the wheel can be drawn around any person: partners share the upper half, children go below */
const hub=id=>{if(!id||id===D.union.parent)return D.union;const s=P[id].spouses||[],w=180/(s.length+1),a=s.map(x=>[x,w]);a.splice(Math.ceil(s.length/2),0,[id,w]);return{parent:id,partners:a,flip:[]}};
function layout(gens,U=hub(state.hub)){
  const rad=x=>x*Math.PI/180,out=[];let a=0,row=[];
  for(const[id,w]of U.partners){row.push({id,a0:rad(a),a1:rad(a+w),gen:1,flip:U.flip.includes(id)});a+=w}
  for(let g=1;g<gens&&row.length;g++){out.push(...row);const next=[];
    for(let i=0;i<row.length;i++){const n=row[i];if(!n.id)continue;const q=P[n.id].parents||[],m=row[i+1],shared=m?.id&&q[1]&&q[1]===P[m.id].parents?.[1];
      const c=shared?m.id:n.id,a1=shared?m.a1:n.a1,mid=(n.a0+a1)/2,ids=n.flip&&!shared?[1,0]:[0,1];
      ids.forEach((side,j)=>next.push({id:q[side]||null,child:c,side,mate:q[1-side]||null,a0:j?mid:n.a0,a1:j?a1:mid,gen:g+1}));if(shared)i++}
    row=next}
  const born=p=>+(/\d{4}/.exec(p.years||'')||[9999])[0],sib=kids(U.parent).sort((x,y)=>born(x)-born(y)),W=s=>Math.max(2,kids(s.id).length),sum=sib.reduce((n,s)=>n+W(s),0);let b=0;
  for(const s of sib){const u=Math.PI/sum,w=W(s);out.push({id:s.id,low:0,a0:-b-u*w,a1:-b,mother:s.parents.find(x=>x!==U.parent)});let c=b;
    for(const[o,ks]of unions(s.id)){const z=ks.length||w;if(o)out.push({id:o,low:1,a0:-c-u*z,a1:-c});for(const k of ks){out.push({id:k.id,low:2,a0:-c-u,a1:-c});c+=u}}b+=u*w}
  return out;
}
/* how many generations the data has around this wheel, the middle included. There is no upper limit */
const depth=U=>Math.max(3,1+Math.max(...layout(Infinity,U).filter(n=>n.id&&n.gen).map(n=>n.gen)));
const opening=()=>D.gens||depth(D.union); // meta.json may set "gens" to open with fewer rings
function tree(){
  state.gens||=opening();const most=Math.max(depth(),state.hub?0:D.gens||0);
  const V=$('#view'),home=!state.hub,LOW=low(),drawn=new Set(layout(state.gens).map(n=>P[n.id]?.branch));V.innerHTML=`<div id="tree"><svg role="group" aria-label="אילן יוחסין"><defs>${[...Object.keys(BR),'other'].map(b=>`<pattern id="h-${b}" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="#f6f1e7"/><rect width="4" height="9" fill="var(--${b})"/></pattern>`).join('')}</defs><g></g></svg>
  <div class="treeTop"><h1 style="font-size:24px">${esc(home?D.title:P[state.hub].he)}</h1>${home?'':`<button class="chip" data-hub="">חזרה לגלגל המשפחה</button>`}<span class="chip gens" role="group" aria-label="מספר דורות">דורות <button data-gen="-1" aria-label="פחות דורות" ${state.gens<=3?'disabled':''}>−</button><b>${state.gens}</b><button data-gen="1" aria-label="יותר דורות" ${state.gens>=most?'disabled':''}>+</button></span><button class="chip" id="leads" aria-pressed="${state.leads}">קישורים לא מוכחים</button><button class="chip" data-panel="leads">השערות ומשבצות פתוחות</button><span class="small">${Object.entries(BR).filter(([k])=>drawn.has(k)).map(([k,v])=>`<span style="margin-inline-end:12px;white-space:nowrap"><span class="dot" style="background:var(--${k})"></span>${v}</span>`).join('')}</span></div></div>`;
  const svg=$('svg',V),g=$('svg>g',V),pol=(r,a)=>[Math.cos(a)*r,-Math.sin(a)*r];let h='';const size={};
  const arc=(r0,r1,a0,a1)=>{const[x0,y0]=pol(r0,a0),[x1,y1]=pol(r1,a0),[x2,y2]=pol(r1,a1),[x3,y3]=pol(r0,a1),L=a1-a0>Math.PI?1:0;return`M${x0},${y0}L${x1},${y1}A${r1},${r1} 0 ${L} 0 ${x2},${y2}L${x3},${y3}A${r0},${r0} 0 ${L} 1 ${x0},${y0}Z`};
  for(const n of layout(state.gens)){
    const low=n.low!=null,p=n.id&&P[n.id],[r0,r1]=low?[LOW[n.low],LOW[n.low+1]-2]:[ring(n.gen),ring(n.gen+1)-2],{a0,a1}=n,m=(a0+a1)/2,deg=m*180/Math.PI,rm=(r0+r1)/2,[cx,cy]=pol(rm,m);
    const cl=low?p.link:P[n.child]?.link,lead=!!p&&!!cl&&cl.grade!=='Proven',show=p&&(state.leads||!lead),hatch=lead&&state.leads;
    h+=`<path d="${arc(r0,r1,a0,a1)}" class="w ${show?'':'empty'} ${n.low===1?'mate':''}" ${show?`fill="${hatch?`url(#h-${p.branch||'other'})`:color(p)}" data-p="${p.id}"`:`data-slot="${n.child}|${n.side}"`} ${rm*(a1-a0)<16?`style="stroke-width:${(rm*(a1-a0)/10).toFixed(2)}"`:''} tabindex="0" role="button" aria-label="${show?esc(p.he):'משבצת פתוחה'}"/>`;
    if(n.mother)h+=`<path d="${arc(r0,r0+9,a0,a1)}" fill="${color(P[n.mother])}" pointer-events="none"/>`;
    const chord=2*rm*Math.sin((a1-a0)/2),radial=low?n.low===2||chord<(home?0:74):chord<92,rot=radial?(Math.abs(deg)>90?180-deg:-deg):low?-90-deg:90-deg,max=radial?r1-r0-14:chord-12,thick=radial?chord:r1-r0;
    if(show){const W=low?(home?(D.dropSurname&&p.he.endsWith(' '+D.dropSurname)?p.he.slice(0,-D.dropSurname.length-1):p.he):bare(p.he)):p.short||p.he,lines=!radial&&W.length*9>max?W.split(' ').reduce((a,w)=>{const l=a[a.length-1];l&&(l+' '+w).length*8.5<max?a[a.length-1]=l+' '+w:a.push(w);return a},[]):[W];
      let fs=Math.min(low?17:Math.max(11,21-n.gen),max/(Math.max(...lines.map(l=>l.length))*.52));if(radial)fs=Math.min(fs,thick/2.6);size[p.id]=fs;
      const sub=n.low===1?'':yrs(p),sn=low||radial?0:sibs(p).filter(q=>same(p,q)).length,oth=!low&&n.gen>1?kids(p.id).filter(k=>!k.parents.includes(n.mate)).length:0;
      const all=[...lines.map(l=>[l,'',fs]),...(sub?[[sub,'d',Math.min(fs*.8,max/(sub.length*.5))]]:[]),...(sn?[[`ועוד ${sn===1?'אח/ות':sn+' אחים ואחיות'}`,'d',Math.min(fs*.72,12)]]:[]),...(oth&&!radial?[['נישואים קודמים:','d',11],[`${oth} בנים`,'d',11]]:[])];
      const lh=Math.min(fs*1.2,(thick-Math.min(8,thick*.2))/all.length),top=-(all.length-1)*lh/2+fs*.33;
      if(hatch){const w=Math.min(max+6,Math.max(...all.map(([s,,f])=>s.length*f*.55))+10);h+=`<rect x="${-w/2}" y="${top-fs}" width="${w}" height="${all.length*lh+4}" rx="4" fill="#f6f1e7dd" pointer-events="none" transform="translate(${cx},${cy}) rotate(${rot})"/>`}
      h+=`<g transform="translate(${cx},${cy}) rotate(${rot})">${all.map(([s,c,f],j)=>`<text class="${c}" y="${top+j*lh}" font-size="${f}" ${c?'':'font-weight="700"'}>${esc(s)}</text>`).join('')}</g>`}
    else h+=`<g class="et" transform="translate(${cx},${cy}) rotate(${rot})"><text class="d" y="4" font-size="${Math.min(12,max/5,thick*.6)}" opacity=".75">לא ידוע</text></g>`;
  }
  const mid=(home?D.title:P[state.hub].he).replace(/,? (כנראה )?לבית .*/,'').split(' ').reduce((a,w)=>{const l=a[a.length-1];l&&(l+' '+w).length<14?a[a.length-1]=l+' '+w:a.push(w);return a},[]),lines=home?['הורים למעלה','ילדים למטה']:[P[state.hub].years,kids(state.hub).length?'':'אין ילדים באילן'].filter(Boolean);
  h+=`<circle class="w" r="88" fill="${home?'var(--self)':color(P[state.hub])}" tabindex="0" role="button" data-union aria-label="${esc(mid.join(' '))}"/>${mid.map((s,n)=>`<text y="${-4-(mid.length-1-n)*22}" font-size="${home?20:18}" font-weight="700">${esc(s)}</text>`).join('')}${lines.map((s,n)=>`<text class="d" y="${18+n*17}" font-size="13">${esc(s)}</text>`).join('')}`;
  g.innerHTML=h;
  /* fits what is really drawn. In snapshot mode the open slots are hidden, so the people fill the screen */
  const fit=()=>{const w=svg.clientWidth,H=svg.clientHeight,wide=w>760,sn=document.body.classList.contains('snap'),b=g.getBBox(),top=sn?12:wide?74:120,bot=sn?12:wide?20:120,side=sn?24:wide?60:16,av=H-top-bot,k=Math.min((w-side)/b.width,av/b.height);return{k,x:w/2-(b.x+b.width/2)*k,y:top+av/2-(b.y+b.height/2)*k}};
  const f0=fit(),t={...f0,min:Math.min(.15,f0.k/2),max:Math.max(6,16/Math.min(...Object.values(size)))};Z=panzoom(svg,g,t);Z.reset=()=>Z.go(fit());
  Z.focus=id=>{const e=$(`[data-p="${id}"]`,g);if(!e)return false;$$('.hit',g).forEach(x=>x.classList.remove('hit'));e.classList.add('hit');const b=e.getBBox(),k=Math.max(1.7,12/size[id]||0);Z.go({k,x:svg.clientWidth*.6-(b.x+b.width/2)*k,y:svg.clientHeight/2-(b.y+b.height/2)*k});return true};
  $('#leads').onclick=()=>{state.leads=!state.leads;tree()};$$('[data-gen]').forEach(b=>b.onclick=()=>{state.gens+=+b.dataset.gen;tree()});
}

/* 1b. whole family: every person as a card, one row per generation. Siblings, partners, cousins, every marriage. */
const CW=146,CH=62;let famCache=null;
/* people of the other families (names only) start hidden here, so the map stays about this family */
const isGuest=p=>p.brief&&p.id.includes('--'),GUESTS=D.people.some(isGuest);
function famLayout(){
  if(famCache)return famCache;if(state.guests||!GUESTS)return famDraw();
  const all=D.people,keep=all.filter(p=>!isGuest(p)),old=keep.map(p=>[p,p.parents,p.spouses]),there=new Set(keep.map(p=>p.id));
  try{for(const p of keep){p.parents=p.parents.map(i=>there.has(i)?i:null);p.spouses=p.spouses.filter(i=>there.has(i))}D.people=keep;return famDraw()}
  finally{D.people=all;for(const[p,a,s]of old){p.parents=a;p.spouses=s}}
}
function famDraw(){
  const root=D.union.parent,gen={[root]:0},q=[root];
  while(q.length){const i=q.shift(),g=gen[i],p=P[i];for(const[a,d]of[[p.parents||[],1],[p.spouses||[],0],[kids(i).map(k=>k.id),-1],[sibs(p).map(s=>s.id),0]])for(const x of a)if(x&&P[x]&&gen[x]==null){gen[x]=g+d;q.push(x)}}
  /* order: a block is {generation:[ids left to right]}; blocks are joined side by side, so lines rarely cross */
  const seen=new Set(),born=i=>+(/\d{4}/.exec(P[i].years||'')||[9999])[0],join=(...b)=>{const o={};for(const r of b)for(const g in r)(o[g]=o[g]||[]).push(...r[g]);return o},one=i=>({[gen[i]]:[i]});
  const under=i=>[...new Set(kids(i).map(k=>k.id))].reduce((n,k)=>n+1+under(k),0),weight=i=>sibs(P[i]).reduce((n,s)=>n+under(s.id),0),known=i=>(P[i].parents||[]).some(Boolean);
  const partner=(s,side)=>{if(seen.has(s))return{};if(known(s))return up(s,side);seen.add(s);return one(s)};
  const down=i=>{ // a person, partners on both sides, and all descendants
    if(seen.has(i))return{};seen.add(i);const u=unions(i).filter(([o])=>o),two=u.length>1,free=u.map(([s])=>!seen.has(s)),L=two&&free[0]?partner(u[0][0],-1):{},K=unions(i).flatMap(([,ks])=>[...ks].sort((a,b)=>born(a.id)-born(b.id))).map(k=>k.id),kd=K.map(down),R=u.slice(two?1:0).map(([s])=>partner(s,1));
    return join(L,one(i),...kd,...R)};
  const up=(i,side)=>{ // a person at the inner end, brothers and sisters outwards, and everything above
    seen.add(i);const p=P[i],pr=(p.parents||[]).filter(Boolean),full=s=>same(p,s);
    const S=sibs(p).sort((a,b)=>(full(b)-full(a))||born(a.id)-born(b.id)).map(s=>s.id).sort((a,b)=>under(a)-under(b)&&(kids(a).some(k=>(k.spouses||[]).includes(root))-kids(b).some(k=>(k.spouses||[]).includes(root))));
    const own=[one(i),...S.map(s=>down(s))];if(!pr.length)return side<0?join(...own.reverse()):join(...own);
    const lean=pr.find(a=>sibs(P[a]).some(s=>kids(s.id).some(k=>(p.spouses||[]).includes(k.id)))); // partners who are cousins: keep the shared side between them
    const[out,inn]=pr.length<2?[pr[0],null]:(lean?lean===pr[1]:weight(pr[0])>=weight(pr[1]))?pr:[pr[1],pr[0]];
    const others=(a,b)=>a?(P[a].spouses||[]).filter(s=>s!==b&&!seen.has(s)):[],e1=others(out,inn),e2=others(inn,out),o=seen.has(out)?{}:up(out,side),n=inn&&!seen.has(inn)?up(inn,-side):{},x=e1.map(s=>partner(s,side)),z=e2.map(s=>partner(s,-side));const g0=gen[i],hi=[],lo=own.map(b=>{const l={},h={};for(const g in b)(+g>g0?h:l)[g]=b[g];hi.push(h);return l});if(side<0){lo.reverse();hi.reverse()} // parents of a brother's wife go outside, not between his own parents
    
    return side<0?join(...hi,...x,o,...lo,n,...z):join(...z,n,...lo,o,...x,...hi)};
  seen.add(root);const pt=D.union.partners.map(x=>x[0]).filter(x=>x!==root),shares=s=>(P[root].parents||[]).some(a=>a&&(P[a].parents||[]).some(g=>g&&(P[s].parents||[]).some(b=>b&&(P[b].parents||[]).includes(g)))),far=pt.filter(s=>!shares(s));
  const left=far.map(s=>{seen.add(s);return up(s,-1)}),kl=kids(root).filter(k=>far.some(s=>k.parents.includes(s))).sort((a,b)=>born(a.id)-born(b.id)).map(k=>down(k.id)),mid=up(root,-1),rest=pt.filter(s=>!seen.has(s)).map(s=>partner(s,1));
  const rows=join(...left,...kl,mid,...rest),miss=[];
  /* anyone the walk above didn't reach (a partner's other partner, or a person with no link): next to a partner, else at the end of the row */
  for(const p of D.people){if(p.synthetic||seen.has(p.id))continue;seen.add(p.id);gen[p.id]??=0;const r=rows[gen[p.id]]=rows[gen[p.id]]||[],n=r.findIndex(i=>(P[p.id].spouses||[]).includes(i));if(n<0)r.push(p.id);else if(n<r.length/2)r.splice(n,0,p.id);else r.splice(n+1,0,p.id)}
  /* marriages and their children */
  const U=new Map(),key=a=>a.join('+');
  for(const p of D.people){if(p.synthetic)continue;const a=(p.parents||[]).filter(Boolean);if(a.length){const k=key([...a].sort());U.has(k)||U.set(k,{a,ks:[]});U.get(k).ks.push(p.id)}for(const s of p.spouses||[]){const k=key([p.id,s].sort());U.has(k)||U.set(k,{a:[p.id,s],ks:[]})}}
  const G=Object.keys(rows).map(Number).sort((a,b)=>b-a),X={},pair=(a,b)=>(P[a].spouses||[]).includes(b),gap=(a,b)=>CW+(pair(a,b)?18:same(P[a],P[b])&&known(a)?14:40);
  for(const g of G){let x=0;rows[g].forEach((i,n)=>{x+=n?gap(rows[g][n-1],i):0;X[i]=x});for(const i of rows[g])X[i]-=x/2}
  /* pull parents and children over each other while keeping the order and the gaps (pool-adjacent-violators) */
  const mean=a=>a.reduce((n,i)=>n+X[i],0)/a.length,US=[...U.values()];
  for(let it=0;it<900;it++){const F={},add=(i,v,w)=>{const f=F[i]=F[i]||[0,0];f[0]+=v*w;f[1]+=w};
    for(const i in X)add(i,-X[i]*.045,.6); // keep the whole map compact
    for(const u of US){if(u.a.length>1){const m=mean(u.a);for(const i of u.a)add(i,(m-X[i])*.8,1)}if(!u.ks.length)continue;const d=mean(u.a)-mean(u.ks);for(const k of u.ks)add(k,d,1);for(const a of u.a)add(a,-d,1)}
    for(const g of G){const r=rows[g],off=[0];for(let n=1;n<r.length;n++)off[n]=off[n-1]+gap(r[n-1],r[n]);const B=[];
      r.forEach((i,n)=>{const f=F[i],v=X[i]+(f?f[0]/f[1]*.5:0)-off[n];B.push([v,1]);while(B.length>1&&B.at(-2)[0]>B.at(-1)[0]){const[b,c]=B.pop(),[a,d]=B.pop();B.push([(a*d+b*c)/(c+d),c+d])}});
      let n=0;for(const[v,c]of B)for(let j=0;j<c;j++,n++)X[r[n]]=v+off[n]}}
  /* each marriage gets its own lane under the parents, so two lines never lie on each other */
  const at={};for(const g of G)rows[g].forEach((i,n)=>at[i]=n);
  const lanes={};for(const u of US){u.g=gen[u.a[0]];u.next=u.a.length>1&&Math.abs(at[u.a[0]]-at[u.a[1]])===1;u.top=u.next?[mean(u.a)]:u.a.map(i=>X[i]);if(!u.ks.length&&u.next)continue;const xs=[...u.top,...u.ks.map(k=>X[k])];u.x0=Math.min(...xs);u.x1=Math.max(...xs);(lanes[u.g]=lanes[u.g]||[]).push(u)}
  const Y={};let y=0;for(const g of G){Y[g]=y;const E=[];for(const u of(lanes[g]||[]).sort((a,b)=>(a.x1-a.x0)-(b.x1-b.x0))){let l=E.findIndex(r=>r.every(([a,b])=>u.x1<a-10||u.x0>b+10));if(l<0){l=E.length;E.push([])}E[l].push([u.x0,u.x1]);u.lane=l}y+=CH+44+Math.max(0,E.length-1)*13;for(const u of lanes[g]||[])u.y=Y[g]+CH+16+u.lane*13}
  return famCache={rows,X,Y,gen,US,miss};
}
/* parents, brothers and sisters, partners, children, and the direct line up and down */
function famNear(id){const s=new Set([id]),go=(i,f)=>{for(const x of f(i))if(x&&P[x]&&!s.has(x)){s.add(x);go(x,f)}};go(id,i=>P[i].parents||[]);const d=new Set([id]),dn=i=>{for(const k of kids(i))if(!d.has(k.id)){d.add(k.id);dn(k.id)}};dn(id);for(const x of[...d,...sibs(P[id]).map(q=>q.id),...(P[id].spouses||[])])s.add(x);for(const k of kids(id))for(const x of k.parents)x&&s.add(x);return s}
function family(){
  const V=$('#view'),{rows,X,Y,US}=famLayout(),here=Object.entries(BR).filter(([k])=>D.people.some(p=>p.branch===k&&X[p.id]!=null));
  V.innerHTML=`<div id="tree" class="fam"><svg role="group" aria-label="כל המשפחה"><g></g></svg><div class="treeTop"><h1 style="font-size:24px">כל המשפחה</h1>${here.map(([k,v])=>`<button class="chip" data-branch="${k}" aria-pressed="${state.br===k}"><span class="dot" style="background:var(--${k})"></span>${v}</button>`).join('')}${GUESTS?`<button class="chip" data-guests aria-pressed="${!!state.guests}">${state.guests?'הסתרת המשפחות הנוספות':'הצגת משפחות נוספות (שמות)'}</button>`:''}<span class="small mute">קו מקווקו: קשר שלא הוכח</span></div></div>`;
  const svg=$('svg',V),g=$('svg>g',V);let h='';
  for(const u of US){const id=u.a.concat(u.ks).join(' '),c=color(P[u.ks[0]||u.a[0]]),y0=Y[u.g]+CH,ln=(d,k,dash)=>`<path class="ln ${dash?'dash':''}" d="${d}" stroke="${c}" data-u="${u.a.join(' ')}" ${k?`data-k="${k}"`:''}/>`;
    if(u.next){const[a,b]=[...u.a].sort((m,n)=>X[m]-X[n]);h+=ln(`M${X[a]+CW/2},${y0-CH/2}H${X[b]-CW/2}`,'')}
    if(u.y==null)continue;
    if(u.next)h+=ln(`M${u.top[0]},${y0-CH/2}V${u.y}`,'');else for(const x of u.top)h+=ln(`M${x},${y0}V${u.y}`,'');
    if(!u.next&&u.a.length>1)h+=ln(`M${u.top[0]},${u.y}H${u.top[1]}`,'');
    const m=u.top.reduce((n,x)=>n+x,0)/u.top.length;
    for(const k of u.ks)h+=ln(`M${m},${u.y}H${X[k]}V${Y[famCache.gen[k]]}`,k,P[k].link&&P[k].link.grade!=='Proven')}
  for(const r in rows)for(const i of rows[r]){const p=P[i],wrap=s=>s.split(' ').reduce((a,w)=>{const l=a[a.length-1];l&&(l+' '+w).length<=18?a[a.length-1]=l+' '+w:a.push(w);return a},[]);let w=wrap(p.he);if(w.length>2)w=wrap(p.short||p.he.replace(/,? (כנראה )?לבית .*/,''));if(w.length>2)w=[w[0],w.slice(1).join(' ').slice(0,17)+'…'];
    const t=[...w.map(s=>[s,'',14.5]),...(p.years?[[p.years,'d',12]]:[])],lh=17,y=CH/2-(t.length-1)*lh/2+5;
    h+=`<g class="pc" data-p="${i}" tabindex="0" role="button" aria-label="${esc(p.he)}" transform="translate(${X[i]-CW/2},${Y[r]})"><title>${esc([p.he,relation(p),p.years].filter(Boolean).join(' · '))}</title><rect width="${CW}" height="${CH}" rx="8"/><rect class="tone" width="${CW}" height="${CH}" rx="8" fill="${color(p)}"/>${t.map(([s,c,f],n)=>`<text class="${c}" x="${CW/2}" y="${y+n*lh}" font-size="${f}" ${c?'':'font-weight="700"'}>${esc(s)}</text>`).join('')}</g>`}
  h+=here.map(([k,v])=>{const c=D.people.filter(p=>p.branch===k&&X[p.id]!=null).map(p=>p.id).sort((a,b)=>X[a]-X[b]),m=c[c.length>>1],ys=c.map(i=>Y[famCache.gen[i]]);return`<g class="bl" data-x="${X[m]}" data-y="${(Math.min(...ys)+Math.max(...ys))/2+CH/2}"><text font-size="17" font-weight="700">${v}</text></g>`}).join('');
  g.innerHTML=h;
  const box=ids=>{const x=ids.map(i=>X[i]),y=ids.map(i=>Y[famCache.gen[i]]);return[Math.min(...x)-CW/2,Math.min(...y),Math.max(...x)+CW/2,Math.max(...y)+CH]},all=Object.values(rows).flat();
  const fit=(ids,cap=1.1)=>{const[a,b,c,d]=box(ids),W=svg.clientWidth,H=svg.clientHeight,wide=W>760,pl=wide&&!$('#panel').hidden?450:12,top=wide?76:150,bot=wide?76:118,w=W-pl-12,hh=H-top-bot,k=Math.min(cap,w/(c-a),hh/(d-b));return{k,x:pl+w/2-(a+c)/2*k,y:top+hh/2-(b+d)/2*k}};
  const lab=$$('.bl',g),zoomed=t=>{const o=t.k<.36;const at=[];for(const l of[...lab].sort((a,b)=>a.dataset.x-b.dataset.x)){l.style.display=o?'':'none';if(!o)continue;const x=l.dataset.x*t.k,w=l.textContent.length*9;let y=l.dataset.y*t.k;while(at.some(([a,b,v])=>Math.abs(b-y)<24&&Math.abs(a-x)<(v+w)/2+6))y+=24;at.push([x,y,w]);l.setAttribute('transform',`translate(${l.dataset.x},${y/t.k}) scale(${1/t.k})`)}};
  const mark=ids=>{const s=ids&&new Set(ids);$$('.pc',g).forEach(e=>e.classList.toggle('dim',!!s&&!s.has(e.dataset.p)));$$('.ln',g).forEach(e=>{const a=e.dataset.u.split(' ');e.classList.toggle('dim',!!s&&!(a.some(i=>s.has(i))&&(!e.dataset.k||s.has(e.dataset.k))))})};
  const sel=id=>{$$('.hit',g).forEach(e=>e.classList.remove('hit'));$(`[data-p="${id}"]`,g)?.classList.add('hit')};
  const start=()=>{const W=svg.clientWidth,k=W>760?.8:.62,c=X[state.hub]!=null?state.hub:D.union.parent,x=X[c],y=Y[famCache.gen[c]]+CH/2;return{k,x:W/2-x*k,y:svg.clientHeight/2-y*k}};
  const t={...start(),min:.06,max:3};Z=panzoom(svg,g,t,zoomed);
  const clear=()=>{state.br=null;$$('[data-branch]').forEach(b=>b.setAttribute('aria-pressed',false));sel();mark()};
  Z.reset=()=>{clear();Z.go(fit(all))};
  Z.pick=id=>{clear();sel(id);mark(famNear(id))};
  Z.focus=id=>{if(X[id]==null)return false;Z.pick(id);const k=Math.max(.85,Math.min(t.k,1.2)),W=svg.clientWidth;Z.go({k,x:(W>760&&!$('#panel').hidden?450+(W-450)/2:W/2)-X[id]*k,y:svg.clientHeight*(W>760?.5:.28)-(Y[famCache.gen[id]]+CH/2)*k});return true};
  Z.branch=k=>{const on=state.br!==k;clear();$('#panel').hidden=true;if(!on)return Z.go(start());state.br=k;$(`[data-branch="${k}"]`).setAttribute('aria-pressed',true);const ids=D.people.filter(p=>p.branch===k&&X[p.id]!=null).map(p=>p.id);mark([...ids,...ids.flatMap(i=>P[i].spouses||[])]);const f=fit(ids);if(f.k<.32){const s=ids.sort((a,b)=>X[a]-X[b]),m=s[s.length>>1];f.k=.4;f.x=svg.clientWidth/2-X[m]*f.k;f.y=svg.clientHeight*.45-(Y[famCache.gen[m]]+CH/2)*f.k}Z.go(f)};
  if(state.br){const k=state.br;state.br=null;Z.branch(k)}
}

/* 2. artifacts */
const thumb=s=>s.image?`<div class="ph"><img loading="lazy" src="${esc(s.image)}" alt="${esc(s.title)}"></div>`:`<div class="ph"><div class="q" dir="auto">${esc((s.quote||s.summary||s.title).slice(0,150))}</div></div>`;
const TYPES=[...new Set(D.sources.map(s=>s.type))];
let order=D.sources.map(s=>s.id);
function artifacts(){
  const F=feed(true),mine=D.sources.filter(s=>inFeed(s,F)),types=TYPES.filter(t=>mine.some(s=>s.type===t));if(!types.includes(state.type))state.type='';const list=mine.filter(s=>!state.type||s.type===state.type);order=list.map(s=>s.id);
  $('#view').innerHTML=`<div class="page"><h1>מסמכים ומקורות</h1>${feedBar(F,true)}<p class="mute">${list.length} מקורות${(n=>n?`, ${n} עם עותק מקורי שמור`:'')(list.filter(s=>saved(s).length).length)}</p><div class="bar"><button class="chip" data-gal="gallery" aria-pressed="${state.gal==='gallery'}">גלריה</button><button class="chip" data-gal="list" aria-pressed="${state.gal==='list'}">רשימה</button><select class="chip" id="type" aria-label="סוג מקור"><option value="">כל הסוגים</option>${types.map(t=>`<option ${t===state.type?'selected':''}>${esc(t)}</option>`).join('')}</select></div>
  ${state.gal==='gallery'?`<div class="gal">${list.map(s=>`<button data-s="${s.id}">${thumb(s)}<div class="serif">${esc(s.title)}</div><div class="mute small">${esc([s.type,s.date,told(s)].filter(Boolean).join(' · '))}</div></button>`).join('')}</div>`:`<div style="overflow:auto"><table><tr><th>מסמך</th><th>סוג</th><th>תאריך</th><th>ארכיון וסימול</th></tr>${list.map(s=>`<tr><td><button data-s="${s.id}">${esc(s.title)}</button></td><td>${esc(s.type)}</td><td>${esc(s.date)}</td><td>${esc([s.archive,s.ref].filter(Boolean).join(', '))}</td></tr>`).join('')}</table></div>`}</div>`;
  $$('[data-gal]').forEach(b=>b.onclick=()=>{state.gal=b.dataset.gal;artifacts()});$('#type').onchange=e=>{state.type=e.target.value;artifacts()};
}
let cur=null;
function openSrc(id){
  const s=S[id];if(!s)return;cur=id;let i=order.indexOf(id);if(i<0){order=D.sources.map(x=>x.id);i=order.indexOf(id)}
  let q=esc(s.quote);for(const u of s.uncertain||[])if(u)q=q.split(esc(u)).join(`<mark title="קריאה לא ודאית">${esc(u)}</mark>`);
  const rel=D.sources.filter(x=>x!==s&&((s.related||[]).includes(x.id)||(x.people||[]).some(p=>(s.people||[]).includes(p)))).slice(0,8);
  const v=$('#viewer');v.innerHTML=`<section class="stage"><div class="vbar"><button data-close>סגירה</button><button data-nav="-1">הקודם</button><button data-nav="1">הבא</button><span class="mute" dir="ltr">${i+1} / ${order.length}</span></div><div class="im">${s.image?`<img src="${esc(s.image)}" alt="${esc(s.title)}">`:`<div style="max-width:52ch;text-align:center">${(s.originals||[]).length?`<p class="serif" style="font-size:22px">העותק השמור</p>${s.originals.map(o=>`<p><a href="${esc(o.file)}" target="_blank" rel="noopener noreferrer">${esc(o.label)}</a></p>`).join('')}`:`<p class="serif" style="font-size:22px">${s.noOriginal?'אין עדיין עותק שמור':'אין תמונה'}</p><p class="mute">${esc(s.noOriginal||s.readFrom||'')}</p>`}</div>`}</div><div class="cap"><div class="serif">${esc(s.title)}</div><div class="mute small">${esc([s.date,s.archive,s.ref,s.imageNo&&'תמונה '+s.imageNo].filter(Boolean).join(' · '))}</div></div></section>
  <section class="side"><h2>${esc(s.title)}</h2>${s.titleOrig?`<p class="mute" dir="auto">${esc(s.titleOrig)}</p>`:''}${s.informant?`<p><strong>מי סיפר/ה:</strong> ${esc(s.informant)}</p>`:''}<h3>בקצרה</h3><p>${esc(s.summary)}</p>${(s.facts||[]).length?`<h3>פרטים עיקריים</h3><ul>${s.facts.map(f=>`<li>${esc(f)}</li>`).join('')}</ul>`:''}
  ${s.quote?`<h3>תעתיק</h3><div class="orig" dir="auto">${q}</div>${(s.uncertain||[]).length?'<p class="mute small">מילים מסומנות: קריאה לא ודאית</p>':''}`:''}${s.translation?`<h3>תרגום</h3><p>${esc(s.translation)}</p>`:''}
  ${s.readFrom?`<p class="mute small">נקרא מתוך: ${esc(s.readFrom)}</p>`:''}${saved(s).length?`<h3>המקור השמור אצלנו</h3><ul>${saved(s).map(o=>`<li><a href="${esc(o.file)}" target="_blank" rel="noopener noreferrer">${esc(o.label)}</a> <span class="mute small" dir="ltr">${esc(o.file.split('.').pop().toUpperCase())}</span></li>`).join('')}</ul>`:s.noOriginal?`<h3>המקור השמור אצלנו</h3><p class="mute">${esc(s.noOriginal)}</p>`:''}${s.how?`<h3>איך מוצאים אותו</h3><p>${esc(s.how)}</p>`:''}${/^https?:/.test(s.url||'')?`<p><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">פתיחה באתר המקור</a></p>`:''}
  ${(s.people||[]).length?`<h3>אנשים</h3><div class="who">${s.people.map(pbtn).join('')}</div>`:''}${rel.length?`<h3>מסמכים קשורים</h3>${sbtns(rel.map(r=>r.id))}`:''}</section>`;
  if(!v.open)v.showModal();const im=$('.stage img',v);if(im)im.onclick=()=>im.classList.toggle('big');
}

/* 3. timeline */
function timeline(){
  const F=feed(true),dated=D.events.filter(e=>e.date&&inFeed(e,F)),told=dated.some(e=>e.story&&(!F.id||F===ALL||guestOf(e)===F)),tl=told?state.tl:'all'; // a family with no stories of its own yet: show every event
  const ev=dated.filter(e=>tl==='all'||e.story).sort((a,b)=>a.date.localeCompare(b.date)),by={};for(const e of ev)(by[e.date.slice(0,4)]??=[]).push(e);
  $('#view').innerHTML=`<div class="page"><h1>ציר זמן</h1>${feedBar(F,true)}${told?`<div class="bar"><button class="chip" data-tl="stories" aria-pressed="${tl==='stories'}">סיפורים</button><button class="chip" data-tl="all" aria-pressed="${tl==='all'}">כל האירועים</button></div>`:dated.length?'<p class="mute">כל האירועים הידועים. סיפורים עוד לא נכתבו כאן.</p>':nothing('עוד אין אירועים עם תאריך למשפחה הזאת.')}${Object.entries(by).map(([y,es])=>`<section class="yr"><h2>${y}</h2><div>${es.map(e=>{const im=(e.sources||[]).map(i=>S[i]).find(s=>s&&s.image);return`<div class="story"><div><h3>${esc(e.title)} ${grade(e.grade,e.basis)}</h3><div class="mute small">${esc([e.dateLabel,L[e.place]?.he].filter(Boolean).join(' · '))}</div>${e.text?`<p>${esc(e.text)}</p>`:''}<div class="who">${e.people.map(pbtn).join('')}</div>${sbtns(e.sources)}</div>${im?`<button class="im" data-s="${im.id}"><img loading="lazy" src="${esc(im.image)}" alt="${esc(im.title)}"></button>`:''}</div>`}).join('')}</div></section>`).join('')}</div>`;
  $$('[data-tl]').forEach(b=>b.onclick=()=>{state.tl=b.dataset.tl;timeline()});
}

/* 4. places */
const mer=(lon,lat)=>[lon*10,-Math.log(Math.tan(Math.PI/4+lat*Math.PI/360))*573];
/* the playback speed of the moves. ×1 stays 2.4 seconds on each year */
let geo,playing,flying;const SPEEDS=[.5,1,2,4],pace=()=>state.speed||1;
function places(){
  const F=feed(true),any=()=>movesIn(F).some(m=>m.from&&m.to);let moves=any(),none=false;
  if(!moves&&kin()){state.feed=F.id;none=moves=any();if(!moves)state.feed=null}
  if(moves&&state.map!=='events')return journeys(F,none);if(none)state.feed=null;
  geo??=window.GEO.map(c=>`<path d="${c.r.map(r=>'M'+r.map(([x,y])=>mer(x,y).map(v=>v.toFixed(1)).join(',')).join('L')+'Z').join('')}"/>`).join('');
  const EV=D.events.filter(e=>e.place&&inFeed(e,F)),PL=D.places.filter(p=>EV.some(e=>e.place===p.id));
  if(!PL.length){$('#view').innerHTML=`<div class="page"><h1>מקומות</h1>${feedBar(F,true)}${nothing('עוד אין מקומות על המפה למשפחה הזאת. מקום מופיע כאן כשיש אירוע שידוע היכן קרה.')}</div>`;return}
  const Y=EV.filter(e=>e.date).map(e=>+e.date.slice(0,4)),hi=Math.max(...Y,0)||new Date().getFullYear(),lo=Math.min(...Y,hi);state.year=Math.min(hi,Math.max(lo,state.year??hi));
  $('#view').innerHTML=`<div id="map"><svg role="group" aria-label="מפה"><g class="land">${geo}</g><g class="marks"></g></svg>${feedBar(F,true)}<div class="years">${moves?mapTabs():''}<label class="yl">עד שנת <input type="range" min="${lo}" max="${hi}" value="${state.year}" dir="ltr"><output>${state.year}</output></label></div></div>`;
  const svg=$('#map svg'),marks=$('.marks',svg);let T;
  const draw=t=>{T=t;const pts=PL.map(p=>{const n=EV.filter(e=>e.place===p.id&&(!e.date||+e.date.slice(0,4)<=state.year)).length,[x,y]=mer(p.lon,p.lat);return{p:[p],n,x:x*t.k+t.x,y:y*t.k+t.y}}).filter(a=>a.n).sort((a,b)=>b.n-a.n),cl=[];
    for(const a of pts){const c=cl.find(c=>Math.hypot(c.x-a.x,c.y-a.y)<46);if(c){c.p.push(...a.p);c.n+=a.n}else cl.push(a)}
    const box=svg.getBoundingClientRect(),hits=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1],rad=c=>14+Math.min(12,Math.sqrt(c.n)*2);
    const used=[...cl.map(c=>{const r=rad(c);return[c.x-r,c.y-r,c.x+r,c.y+r]}),...$$('.years,#map .feeds,#searchBtn').map(e=>{const b=e.getBoundingClientRect();return[b.left-box.left,b.top-box.top,b.right-box.left,b.bottom-box.top]})];
    /* below, above, beside; then the first name alone; a label with no room is left out until you zoom in */
    const label=c=>{const r=rad(c),one=c.p[0].he;for(const s of c.p.length>1?[`${one} ועוד ${c.p.length-1}`,one]:[one]){const w=s.length*7.4+6;for(const[x,y]of[[0,r+17],[0,-r-7],[r+5+w/2,5],[-r-5-w/2,5]]){const b=[c.x+x-w/2,c.y+y-13,c.x+x+w/2,c.y+y+5];if(!used.some(u=>hits(u,b))){used.push(b);return`<text class="l" x="${x}" y="${y}">${esc(s)}</text>`}}}return''};
    marks.innerHTML=cl.map(c=>{const t=esc(c.p.map(p=>p.he).join(', '));return`<g class="m" tabindex="0" role="button" transform="translate(${c.x},${c.y})" data-place="${c.p.map(p=>p.id)}" aria-label="${t}: ${c.n} אירועים"><title>${t}</title><circle r="${rad(c)}"/><text y="5">${c.n}</text>${label(c)}</g>`}).join('')};
  const t0=.2,fit=(ps=PL)=>{const q=ps.map(p=>mer(p.lon,p.lat)),xs=q.map(a=>a[0]),ys=q.map(a=>a[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),w=svg.clientWidth,h=svg.clientHeight,wide=w>760,k=Math.max(t0,Math.min(60,(w-(wide?260:110))/Math.max(3,x1-x0),(h-(wide?240:300))/Math.max(3,y1-y0)));return{k,x:w/2-(x0+x1)/2*k,y:h/2-(y0+y1)/2*k}};
  const t={...fit(),min:.2,max:200};Z=panzoom(svg,$('.land',svg),t,draw);Z.reset=()=>Z.go(fit());
  Z.place=v=>{const ids=v.split(',');if(ids.length>1)Z.go(fit(ids.map(i=>L[i])));else placePanel(ids[0])};
  $('.years input').oninput=e=>{state.year=+e.target.value;$('.years output').value=state.year;draw(T)};
}
/* 4b. the family's moves, from moves.json. The wheel decides whose moves: with a person in the middle, their extended family (kin); on the family's own wheel, the whole family. The buttons can pick a whole family instead.
   Each arc has the colour of a branch; the number in a circle is how many relatives are known to have lived there that year */
/* the extended family of whoever is in the middle of the wheel: the ancestors of the couple there, everyone descended from those ancestors, and their partners. It can cross from one family to another, as the wheel does */
let kinOf={};
const kin=()=>{const id=state.hub;if(!id||state.feed!=null)return null;if(kinOf.id!==id){const s=new Set(hub(id).partners.map(x=>x[0]).filter(i=>P[i])),mates=[];
  for(const i of s)for(const a of P[i].parents||[])if(P[a])s.add(a);
  for(const i of s)for(const k of kids(i))s.add(k.id);
  for(const i of s){mates.push(...P[i].spouses||[]);for(const k of kids(i))mates.push(...k.parents)}
  for(const i of mates)if(P[i])s.add(i);kinOf={id,s}}return kinOf.s};
const MOVES=(D.moves||[]).map((m,i)=>({...m,i,y:+m.date.slice(0,4)})),movesIn=(F,K=kin())=>K?MOVES.map(m=>({...m,people:m.people.filter(i=>K.has(i))})).filter(m=>m.people.length):MOVES.filter(m=>inFeed(m,F)),inScope=(e,F,K=kin())=>K?e.people.some(i=>K.has(i)):inFeed(e,F);
/* whose moves these are, above the branch buttons */
const scopeBar=(F,K)=>!state.hub?feedBar(F,true):`<div class="feeds" role="group" aria-label="של מי המעברים"><button class="chip" data-root aria-pressed="${!!K}">המשפחה של ${esc(plain(state.hub))}</button>${[...FEEDS,...(FEEDS.length>1?[ALL]:[])].map(f=>`<button class="chip" data-feed="${f.id}" aria-pressed="${!K&&f===F}">${esc(f.title)}</button>`).join('')}</div>`;
const mapTabs=()=>`<span class="mt" role="group" aria-label="מה מציגים על המפה"><button class="chip" data-map="moves" aria-pressed="${state.map!=='events'}">נדידה</button><button class="chip" data-map="events" aria-pressed="${state.map==='events'}">אירועים</button></span>`;
const famOf=id=>P[id].branch||(P[id].spouses||[]).map(i=>P[i]?.branch).find(Boolean)||'other';
const tone=b=>b==='other'?'#8b8171':deep({branch:b});
/* who an event is about. A birth, death or burial also names parents and witnesses */
const whose=e=>['birth','death','burial'].includes(e.type)||e.people.length===1?e.people.slice(0,1):[];
/* where each person is known to live, year by year: from the birth and the moves until the death, or the last year anything is known */
const roads=(F,K=kin())=>{const m={};for(const e of D.events)if(inScope(e,F,K)&&e.type==='birth'&&e.date&&e.place)for(const i of whose(e))if(!K||K.has(i))(m[i]??=[]).push({y:+e.date.slice(0,4),to:e.place,born:1});
  for(const x of movesIn(F))for(const i of x.people)(m[i]??=[]).push(x);
  return Object.entries(m).filter(([i])=>P[i]).map(([id,a])=>{const p=P[id],d=D.events.filter(e=>['death','burial'].includes(e.type)&&e.date&&whose(e).includes(id)).map(e=>+e.date.slice(0,4)),t=/(–|נפטר|נרצח).*?(\d{4})(?!.*\d{4})/.exec(p.years||''),sure=d.length||(t&&!/לפני|אחרי|בערך|כנראה/.test(t[0]));
    a.sort((x,y)=>x.y-y.y||!!x.from-!!y.from||(x.date||'').localeCompare(y.date||'')||(x.i??-1)-(y.i??-1));
    /* nobody is counted for ever: with no known death, the last year with any record of them is the end */
    const last=Math.max(...a.map(x=>x.y),...evOf(id).filter(e=>e.date).map(e=>+e.date.slice(0,4)));return{id,a,dead:!!sure,end:d.length?Math.min(...d):t&&!p.living?+t[2]:p.living?1/0:last}})};
/* a camp or a place of deportation gets an arc and a mark, but nobody is counted as living there */
const livesAt=(r,y)=>{if(y>r.end)return null;let l=null;for(const x of r.a)if(x.y<=y)l=x;return l&&l.kind!=='deport'&&!(l.until&&y>+l.until)?l.to:null};
const moveWord=m=>m.kind==='deport'?'<span class="tag">גירוש</span>':m.kind==='flight'?'<span class="tag">בריחה</span>':'';
const city=i=>(L[i]?.he||'').split(',')[0];
/* names inside a sentence: not real buttons, because a browser never breaks a button over two lines */
const names=a=>a.filter(i=>P[i]).map(i=>`<span class="nm" role="button" tabindex="0" data-p="${i}">${esc(P[i].he)}</span>`).join(', ');
const moveHtml=(m,src)=>`<div class="mv"><div><span class="dots">${[...new Set(m.people.map(famOf))].map(b=>`<span class="dot" style="background:var(--${b})"></span>`).join('')}</span><strong>${esc(m.from?`${city(m.from)} ← ${m.to?city(m.to):'לא ידוע לאן'}`:city(m.to))}</strong> ${moveWord(m)} ${m.grade==='Proven'?'':grade(m.grade)}</div><div class="mute small">${when(m.dateLabel)}${m.via?` · דרך ${esc(m.via.map(city).join(', '))}`:''}</div>${src?`${m.text?`<p class="small">${esc(m.text)}</p>`:''}<div class="who">${m.people.map(pbtn).join('')}</div>${sbtns(m.sources)}`:`<p class="small run-on">${m.text?esc(m.text)+' ':''}${names(m.people)}</p>`}</div>`;
/* relatives who made the same move together are kept apart in the data (a site may hide one of them), and shown as one */
const together=a=>{const m=new Map();for(const x of a){const k=[x.from,x.to,x.date,x.grade].join(),o=m.get(k);if(o){o.people=[...o.people,...x.people];o.sources=[...new Set([...o.sources,...x.sources])]}else m.set(k,{...x})}return[...m.values()].sort((x,y)=>x.date.localeCompare(y.date))};
function movesPanel(ids){const a=together(movesIn(feed(true)).filter(m=>ids.includes(m.i))),f=new Set(a.map(m=>m.from+m.to));panel(`<h2>${f.size===1?esc(`${city(a[0].from)} ← ${city(a[0].to)}`):'המעברים בקו הזה'}</h2>${a.map(m=>moveHtml(m,true)).join('')}`)}
function journeys(F,none){
  const MV=movesIn(F),GO=MV.filter(m=>m.from&&m.to),ROAD=roads(F);
  geo??=window.GEO.map(c=>`<path d="${c.r.map(r=>'M'+r.map(([x,y])=>mer(x,y).map(v=>v.toFixed(1)).join(',')).join('L')+'Z').join('')}"/>`).join('');
  const YS=[...new Set(MV.filter(m=>m.from).map(m=>m.y))].sort((a,b)=>a-b),lo=Math.min(...ROAD.map(r=>r.a[0].y)),hi=Math.max(...YS,...D.events.filter(e=>e.date&&inScope(e,F)).map(e=>+e.date.slice(0,4))),scope=kin()?state.hub:F.id;if(state.scope!==scope){state.scope=scope;state.year=hi;state.mbr=null}state.year=Math.max(lo,Math.min(hi,state.year??hi));
  const fams=[...Object.keys(BR),'other'].filter(b=>ROAD.some(r=>famOf(r.id)===b));if(state.mbr&&!fams.includes(state.mbr))state.mbr=null;
  $('#view').innerHTML=`<div id="map" class="jr"><svg role="group" aria-label="מפת הנדידה של המשפחה"><g class="land">${geo}</g><g class="marks"></g></svg>
  <div class="years">${mapTabs()}<span class="step"><button class="chip" data-step="-1" aria-label="המעבר הקודם">הקודם</button><button class="chip play" data-play>הפעלה</button><button class="chip" data-step="1" aria-label="המעבר הבא">הבא</button></span><label class="yl"><output>${state.year}</output><input type="range" min="${lo}" max="${hi}" value="${state.year}" dir="ltr" aria-label="שנה"></label><span class="chip gens spd" role="group" aria-label="מהירות ההפעלה">מהירות <button data-speed="-1" aria-label="לאט יותר" title="לאט יותר">−</button><b dir="ltr" aria-live="polite"></b><button data-speed="1" aria-label="מהר יותר" title="מהר יותר">+</button></span></div>
  <button class="chip trails" data-trails aria-pressed="${state.trails!==false}" title="הצגה או הסתרה של מעברים משנים קודמות">מעברים קודמים</button>
  <section class="cap" aria-live="polite">${scopeBar(F,kin())}${none?`<p class="mute small">לא ידועים מעברים במשפחה של ${esc(plain(state.hub))}. מוצגת המשפחה כולה.</p>`:''}<div class="fams">${fams.map(b=>`<button class="chip" data-mbr="${b}" aria-pressed="${state.mbr===b}"><span class="dot" style="background:var(--${b})"></span>${esc(BR[b]||'אחרים')}</button>`).join('')}</div><div class="now"></div><p class="mute small key">המספר בעיגול: כמה קרובים ידוע לנו שגרו שם באותה שנה, לפי המקום האחרון הידוע. במקום גירוש אין מספר. קו מקווקו: לא הוכח. קו אפור: מעבר משנה קודמת. לחיצה על קו פותחת את המקורות. המפה חלקית: רק מעברים שיש להם מקור.</p></section></div>`;
  const svg=$('#map svg'),marks=$('.marks',svg),inp=$('.yl input'),pt=Object.fromEntries(D.places.map(p=>[p.id,mer(p.lon,p.lat)]));let T,fly=false;
  const mine=i=>!state.mbr||famOf(i)===state.mbr;
  /* once a year is chosen, by playing, stepping or sliding, older moves step back: two fading steps in their colour, then thin grey. The opening view shows every move in colour */
  let chosen=state.year<hi;const age=y=>{if(!chosen)return 0;const Y=state.year,a=[...new Set(GO.filter(m=>m.y<=Y&&m.people.some(mine)).map(m=>m.y))],now=a.includes(Y);return!now&&Y>=hi?3:Math.min(3,a.filter(v=>v>y).length+(now?0:1))};
  const draw=t=>{T=t;const Y=state.year,here={},ends={},ages={};
    for(const r of ROAD)if(mine(r.id)){const w=livesAt(r,Y);if(w)(here[w]??=[]).push(r.id)}
    const done=GO.filter(m=>(state.trails===false?m.y===Y:m.y<=Y)&&m.people.some(mine));for(const m of done){const g=ages[m.y]??=age(m.y);for(const i of[m.from,m.to])ends[i]=Math.min(ends[i]??3,g)}
    /* places too close to tell apart share one circle */
    const cl=[],of={};for(const id of Object.keys({...here,...ends}).sort((a,b)=>(here[b]||[]).length-(here[a]||[]).length)){const x=pt[id][0]*t.k+t.x,y=pt[id][1]*t.k+t.y,n=here[id]||[];let c=cl.find(c=>Math.hypot(c.x-x,c.y-y)<(n.length?34:22));if(!c)cl.push(c={x,y,p:[],who:[]});c.p.push(id);c.who.push(...n);of[id]=c}
    for(const c of cl)c.old=!c.who.length&&c.p.every(i=>ends[i]===3);
    const rad=c=>c.who.length?11+Math.min(13,Math.sqrt(c.who.length)*3):5;
    /* one arc for each family between two circles; several families run side by side */
    const arcs=new Map();for(const m of done)for(const b of new Set(m.people.filter(mine).map(famOf))){const a=of[m.from],z=of[m.to];if(a===z)continue;const k=[cl.indexOf(a),cl.indexOf(z),(m.via||[]).join('+')].join('|'),g=arcs.get(k)||arcs.set(k,{a,z,via:m.via||[],b:new Map()}).get(k),q=g.b.get(b)||g.b.set(b,{ids:[],n:new Set(),now:false,sure:false,age:3}).get(b);q.age=Math.min(q.age,ages[m.y]);q.ids.push(m.i);for(const i of m.people)if(famOf(i)===b)q.n.add(i);q.now||=m.y===Y;q.sure||=m.grade==='Proven'}
    let h='',past='',heads='',run='';
    for(const g of arcs.values()){const stops=[];for(const v of g.via){const x=pt[v][0]*t.k+t.x,y=pt[v][1]*t.k+t.y,c=cl.find(c=>Math.hypot(c.x-x,c.y-y)<22);if(c!==g.a&&c!==g.z)stops.push(c||{x,y,s:1})}
      const line=[g.a,...stops,g.z];let n=0;for(const[b,q]of g.b){const off=(n++-(g.b.size-1)/2)*7,old=q.age===3,col=old?'#8f897d':tone(b);let d='',last;
        for(let i=1;i<line.length;i++){const A=line[i-1],B=line[i],dx=B.x-A.x,dy=B.y-A.y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len,bow=Math.min(70,len*.16)*(stops.length?.5:1),o=p=>[p.x+nx*off,p.y+ny*off],[x0,y0]=o(A),[x1,y1]=o(B),cx=(x0+x1)/2+nx*bow,cy=(y0+y1)/2+ny*bow;d+=`${i===1?`M${x0.toFixed(1)},${y0.toFixed(1)}`:`L${x0.toFixed(1)},${y0.toFixed(1)}`}Q${cx.toFixed(1)},${cy.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`;last=[(x0+2*cx+x1)/4,(y0+2*cy+y1)/4,Math.atan2(y1-y0,x1-x0)*180/Math.PI,len]}
        const w=old?1.2:(q.now?3.5:2)+Math.min(3,(q.n.size-1)*.6),arc=`<g class="arc${chosen?['',' f1',' f2',' old'][q.age]:''}${q.now?' now':''}" data-mv="${q.ids}" tabindex="0" role="button" aria-label="${esc(`${g.a.p.map(city).join(', ')} ← ${g.z.p.map(city).join(', ')}: ${[...q.n].map(i=>P[i].he).join(', ')}`)}"><path class="hitl" d="${d}"/><path d="${d}" stroke="${col}" stroke-width="${w}"${q.sure?'':' stroke-dasharray="7 5"'}/>${last[3]>34&&!old?`<path class="head" d="M-6,-5L6,0L-6,5Z" fill="${col}" transform="translate(${last[0].toFixed(1)},${last[1].toFixed(1)}) rotate(${last[2].toFixed(0)}) scale(${1+w*.08})"/>`:''}</g>`;if(q.age)past=old?arc+past:past+arc;else h+=arc;
        if(q.now&&fly)run+=`<circle class="run" r="6" fill="${col}"><animateMotion dur="${1.3/pace()}s" begin="indefinite" fill="freeze" path="${d}"/></circle>`}
      heads+=stops.filter(s=>s.s).map(s=>`<circle class="via${[...g.b.values()].every(q=>q.age===3)?' old':''}" cx="${s.x}" cy="${s.y}" r="3.5"/>`).join('')}
    const box=svg.getBoundingClientRect(),hits=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1],used=[...cl.map(c=>{const r=rad(c);return[c.x-r,c.y-r,c.x+r,c.y+r]}),...$$('.years,.cap,.trails,#searchBtn,#switch,#zoom').map(e=>{const b=e.getBoundingClientRect();return[b.left-box.left,b.top-box.top,b.right-box.left,b.bottom-box.top]})];
    const label=c=>{const r=rad(c),one=city(c.p[0]);for(const s of c.p.length>1?[`${one} ועוד ${c.p.length-1}`,one]:[one]){const w=s.length*7.4+6;for(const[x,y]of[[0,r+17],[0,-r-7],[r+5+w/2,5],[-r-5-w/2,5]]){const b=[c.x+x-w/2,c.y+y-13,c.x+x+w/2,c.y+y+5];if(!used.some(u=>hits(u,b))){used.push(b);return`<text class="l" x="${x}" y="${y}">${esc(s)}</text>`}}}return''};
    /* a circle is cut like a pie when more than one family lives there */
    const pie=c=>{const r=rad(c),N=c.who.length;if(!N)return`<circle class="was" r="${r}"/>`;const n={};for(const i of c.who)n[famOf(i)]=(n[famOf(i)]||0)+1;const e=fams.filter(b=>n[b]);let a=-Math.PI/2;return(e.length===1?`<circle r="${r}" style="fill:var(--${e[0]})"/>`:e.map(b=>{const z=a+n[b]/N*2*Math.PI,s=`<path class="pie" style="fill:var(--${b})" d="M0,0L${r*Math.cos(a)},${r*Math.sin(a)}A${r},${r} 0 ${n[b]/N>.5?1:0} 1 ${r*Math.cos(z)},${r*Math.sin(z)}Z"/>`;a=z;return s}).join(''))+`<circle class="rim" r="${r}"/><text y="5">${N}</text>`};
    /* names of places in use get the room first */
    const labels=new Map([...cl].reverse().sort((a,b)=>!!a.old-!!b.old).map(c=>[c,label(c)]));
    marks.innerHTML=past+h+heads+run+[...cl].reverse().sort((a,b)=>!!b.old-!!a.old).map(c=>{const t=esc(c.p.map(i=>L[i].he).join(' · '));return`<g class="m${c.old?' old':''}" tabindex="0" role="button" transform="translate(${c.x},${c.y})" data-place="${c.p}" aria-label="${t}: ${c.who.length} קרובים"><title>${t}${c.who.length?'\n'+esc(c.who.map(i=>P[i].he).join(', ')):''}</title>${pie(c)}${labels.get(c)}</g>`}).join('');
    if(run)$$('.run animateMotion',marks).forEach(a=>a.beginElement?.())};
  const caption=()=>{const Y=state.year,f=m=>m.from&&m.people.some(mine),now=MV.filter(m=>f(m)&&m.y===Y),was=MV.filter(m=>f(m)&&m.y<Y),ly=was.length?Math.max(...was.map(m=>m.y)):null,a=together(now.length?now:was.filter(m=>m.y===ly)),gone=ROAD.filter(r=>r.dead&&r.end===Y&&mine(r.id)).map(r=>r.id),lost=gone.length?`<div class="mv"><p class="small run-on">מתו או נרצחו בשנה הזאת: ${names(gone)}</p></div>`:'';
    $('.cap .now').innerHTML=Y===hi&&!now.length?`<h2>${when(`${YS[0]}–${YS.at(-1)}`)}</h2><p>כל המעברים הידועים, ${together(GO.filter(f)).length} במספר. ״הפעלה״ מראה אותם לפי הסדר, שנה אחרי שנה.</p>`:now.length?`${a.map(m=>moveHtml(m)).join('')}${lost}`:a.length?`<p class="mute small">אין מעבר ידוע בשנה הזאת. האחרון לפניה, ב־${ly}:</p>${a.map(m=>moveHtml(m)).join('')}${lost}`:`<p class="mute small">עוד אין מעברים ידועים.</p>${lost}`;$('.cap').scrollTop=0};
  /* the part of the map that the controls leave free */
  const fit=(ids,least=3,most=60)=>{const q=ids.map(i=>pt[i]),xs=q.map(a=>a[0]),ys=q.map(a=>a[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),w=svg.clientWidth,h=svg.clientHeight,wide=w>760,l=wide?70:40,ri=wide?400:40,t=wide?130:180,b=wide?120:h*.34+150,k=Math.max(.2,Math.min(most,(w-l-ri)/Math.max(least,x1-x0),(h-t-b)/Math.max(least,y1-y0)));return{k,x:l+(w-l-ri)/2-(x0+x1)/2*k,y:t+(h-t-b)/2-(y0+y1)/2*k}};
  const all=()=>[...new Set(GO.filter(m=>m.people.some(mine)).flatMap(m=>[m.from,m.to]))],seen=()=>all().length?all():[...new Set(ROAD.filter(r=>mine(r.id)).flatMap(r=>r.a.map(x=>x.to)).filter(Boolean))];
  const set=(y,move)=>{chosen=true;state.year=y;inp.value=y;$('.yl output').value=y;caption();const now=GO.filter(m=>m.y===y&&m.people.some(mine));const go=move&&now.length>0;clearTimeout(flying);fly=false;if(go)Z.go(fit(now.flatMap(m=>[m.from,m.to,...m.via||[]]),45),700/pace());else draw(T);if(go&&!matchMedia('(prefers-reduced-motion:reduce)').matches)flying=setTimeout(()=>{if(!svg.isConnected)return;fly=true;draw(T);fly=false},720/pace())};
  /* while it plays, only the story of the year stays in the box (.quiet): the family and branch buttons and the key come back when it stops */
  const quiet=on=>{const c=svg.parentElement.classList;if(c.contains('quiet')===on)return;c.toggle('quiet',on);if(svg.isConnected)draw(T)};
  const stop=()=>{clearTimeout(playing);clearTimeout(flying);playing=null;quiet(false);const b=$('[data-play]');if(b){b.textContent='הפעלה';b.setAttribute('aria-pressed',false)}};
  const next=(y,s)=>{const a=YS.filter(v=>MV.some(m=>m.y===v&&m.from&&m.people.some(mine)));return s>0?a.find(v=>v>y):a.filter(v=>v<y).at(-1)};
  const t={...fit(seen()),min:.2,max:200};Z=panzoom(svg,$('.land',svg),t,draw);caption();
  Z.reset=()=>{stop();Z.go(fit(seen()))};
  Z.place=v=>{stop();const ids=v.split(',');if(ids.length>1)Z.go(fit(ids));else placePanel(ids[0])};
  Z.step=s=>{stop();const y=next(state.year,s);if(y!=null)set(y,true)};
  Z.fam=b=>{stop();state.mbr=state.mbr===b?null:b;$$('[data-mbr]').forEach(e=>e.setAttribute('aria-pressed',e.dataset.mbr===state.mbr));caption();Z.go(fit(seen()))};
  Z.play=()=>{if(playing)return stop();$('#panel').hidden=true;const b=$('[data-play]');b.textContent='עצירה';b.setAttribute('aria-pressed',true);quiet(true);
    if(state.year>=YS.at(-1))state.year=lo-1;Z.tick(0)};
  Z.tick=ms=>{const go=y=>{if(!svg.isConnected)return stop();if(y==null){stop();set(hi);return Z.go(fit(seen()),900)}set(y,true);Z.tick(2400/pace())};clearTimeout(playing);playing=setTimeout(()=>go(next(state.year,1)),ms)};
  /* a new speed counts at once: the year on the screen gets its time at the new speed */
  Z.speed=s=>{const i=SPEEDS.indexOf(pace())+s;if(SPEEDS[i])state.speed=SPEEDS[i];$('.spd b').textContent='×'+pace();$$('[data-speed]').forEach(b=>b.disabled=!SPEEDS[SPEEDS.indexOf(pace())+ +b.dataset.speed]);if(s&&playing)Z.tick(2400/pace())};Z.speed(0);
  Z.trails=()=>{state.trails=state.trails===false;$('[data-trails]').setAttribute('aria-pressed',state.trails);draw(T)};
  Z.stop=stop;inp.oninput=e=>{stop();set(+e.target.value)};
}
function placePanel(id){
  const p=L[id],F=feed(true),ev=D.events.filter(e=>e.place===id&&inFeed(e,F)),pp=[...new Set(ev.flatMap(e=>e.people))],ys=ev.filter(e=>e.date).map(e=>e.date.slice(0,4)).sort(),im=[...new Set(ev.flatMap(e=>e.sources||[]))].filter(i=>S[i]?.image),mv=together(movesIn(F).filter(m=>m.from===id||m.to===id||(m.via||[]).includes(id))),none=!ev.length;
  const K={birth:'נולד/ה',marriage:'נישא/ה',death:'נפטר/ה או נרצח/ה',burial:'קבורה',residence:'חי/ה כאן',occupation:'עבד/ה כאן'};
  panel(`<h2>${esc(p.he)}</h2><p class="mute" dir="auto">${esc(p.orig)}</p>${p.note?`<p>${esc(p.note)}</p>`:''}${none?'':`<p>${ys.length?`<span dir="ltr">${ys[0]}–${ys.at(-1)}</span> · `:''}${pp.length} אנשים · ${ev.length} אירועים · ${im.length} תמונות</p><input type="search" class="chip" style="width:100%" placeholder="חיפוש ברשימה" id="pf"><div class="plist">${pp.filter(i=>P[i]).map(i=>`<button data-p="${i}"><span class="dot" style="background:${color(P[i])}"></span><span>${esc(P[i].he)} <span class="mute small">${[...new Set(ev.filter(e=>e.people.includes(i)).map(e=>K[e.type]).filter(Boolean))].join(', ')}</span></span></button>`).join('')}</div>`}${im.length?`<div class="thumbs">${im.map(i=>`<button data-s="${i}"><img src="${esc(S[i].image)}" alt="${esc(S[i].title)}"></button>`).join('')}</div>`:''}${mv.length?`<h3>מי בא ומי עזב</h3>${mv.map(m=>moveHtml(m,true)).join('')}`:''}`);
  if(!none)$('#pf').oninput=e=>$$('#panel .plist button').forEach(b=>b.hidden=!b.textContent.includes(e.target.value));
}

/* 5. summary */
function summary(){
  const fn=[],ref=i=>{let n=fn.indexOf(i);if(n<0)n=fn.push(i)-1;return`<sup><button data-s="${i}" aria-label="הערה ${n+1}">${n+1}</button></sup>`};
  const F=feed(),M=F.summary||{},SEC=D.summary.sections.filter(s=>(s.fam||'')===F.id);
  if(!SEC.length){$('#view').innerHTML=`<div class="page"><h1>סיפור</h1>${feedBar(F)}${nothing('עוד לא נכתב סיפור למשפחה הזאת.')}</div>`;return}
  const body=SEC.map((s,j)=>`<h2 id="s${j}">${esc(s.title)}</h2>${s.body.map(b=>typeof b==='string'?`<p>${esc(b).replace(/\[\^([\w-]+)\]/g,(m,i)=>S[i]?ref(i):'')}</p>`:S[b.fig]?.image?`<figure><button data-s="${b.fig}"><img src="${esc(S[b.fig].image)}" alt="${esc(S[b.fig].title)}"></button><figcaption>${esc(b.cap||S[b.fig].title)}${ref(b.fig)}</figcaption></figure>`:'').join('')}`).join('');
  const cite=i=>[S[i].title,told(S[i]),S[i].archive,S[i].ref,S[i].date].filter(Boolean).join(', ');
  $('#view').innerHTML=`<div class="page book"><nav class="rail" aria-label="פרקים">${SEC.map((s,j)=>`<a href="#s${j}" data-sec="s${j}">${esc(s.title)}</a>`).join('')}</nav><article>${feedBar(F)}<h1>${esc(M.title)}</h1><p class="mute">${esc(M.sub)}</p><div class="bar noprint"><button class="chip" id="pdf">הדפסה או שמירה כ-PDF</button><button class="chip" id="dl">הורדה כטקסט</button></div>${body}<h2>הערות</h2><ol class="notes">${fn.map(i=>`<li>${esc(cite(i))}${S[i].url?` <a dir="ltr" href="${esc(S[i].url)}" target="_blank" rel="noopener noreferrer">${esc(S[i].url)}</a>`:''}</li>`).join('')}</ol></article></div>`;
  $$('[data-sec]').forEach(a=>a.onclick=e=>{e.preventDefault();$('#'+a.dataset.sec).scrollIntoView({behavior:'smooth'})});
  $('#pdf').onclick=()=>print();
  $('#dl').onclick=()=>{const md=`# ${M.title}\n\n${M.sub}\n\n`+SEC.map(s=>`## ${s.title}\n\n`+s.body.filter(b=>typeof b==='string').map(b=>b.replace(/\[\^([\w-]+)\]/g,(m,i)=>fn.includes(i)?`[^${fn.indexOf(i)+1}]`:'')).join('\n\n')).join('\n\n')+'\n\n'+fn.map((i,n)=>`[^${n+1}]: ${cite(i)} ${S[i].url||''}`).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([md],{type:'text/markdown'}));a.download=(F.id||D.id)+'-family-story.md';a.click()};
}

/* 6. what's new: one entry per research round. #news-6 opens round 6, #news-<family>-2 round 2 of another family.
*/
const seen={key:f=>D.id+(f?'-'+f:'')+'-seen',get:(f='')=>{try{return+localStorage.getItem(seen.key(f))||0}catch{return 0}},set:(n,f='')=>{try{localStorage.setItem(seen.key(f),n)}catch{}}};
const unseen=f=>f.updates.length>0&&seen.get(f.id)<f.round,NEWDOT='<span class="new" aria-label="יש עדכון חדש"></span>';
function news(){
  const link=/^#news-(?:([\w-]+)-)?(\d+)$/.exec(location.hash),linked=link&&FEEDS.find(f=>f.id===(link[1]||'')&&f.updates.length);if(linked)state.feed=linked.id;
  const F=[feed(),...FEEDS].find(f=>f.updates.length),U=F.updates,at=r=>`news-${F.id?F.id+'-':''}${r}`,want=linked?+link[2]:U[0].round,old=seen.get(F.id),before=old||(F.id&&seen.get());seen.set(F.round,F.id);
  /* news of the whole project sits among the rounds, above the round it followed */
  const proj=f=>(F.id?[]:D.project||[]).filter(f).map(n=>`<details class="up"><summary><span class="ver">האתר</span><span class="ut"><strong class="serif">${esc(n.title)}</strong><span class="mute small">${esc(n.date.split('-').reverse().map(Number).join('.'))}</span></span></summary><div class="ub"><p>${esc(n.text)}</p>${n.docs.length?`<p class="mute small">לשותפים במחקר ולעוזרי AI, במאגר הפרויקט: ${n.docs.map(d=>d.file?`<a href="${esc(d.file)}" dir="ltr">${esc(d.name)}</a>`:`<span dir="ltr">${esc(d.name)}</span>`).join(' · ')}</p>`:''}</div></details>`).join('');
  const fold=(t,n,h)=>n?`<details class="sub"${n<=8?' open':''}><summary>${t} (${n})</summary>${h}</details>`:'';
  $('#view').innerHTML=`<div class="page"><h1>מה חדש</h1><p class="mute">כל סבב מחקר הוא גרסה. לחיצה על גרסה פותחת את הפרטים.</p>${D.input?'<p><button class="chip" data-note>הוספת מידע לעדכון הבא</button></p>':''}${feedBar(F,false,f=>unseen(f)?NEWDOT:'')}${proj(u=>u.after>=U[0].round)}${U.map((u,i,a)=>`<details class="up" id="${at(u.round)}"${u.round===want?' open':''}><summary><span class="ver">גרסה ${u.round}</span><span class="ut"><strong class="serif">${esc(u.title)}</strong>${before&&u.round>old?' <span class="fresh">חדש</span>':''}<span class="mute small">${esc(u.date.split('-').reverse().map(Number).join('.'))} · ${u.newPeople.length} אנשים חדשים · ${u.newSources.length} מסמכים חדשים</span><span>${esc(u.summary)}</span></span></summary>
  <div class="ub"><h3>מה השתנה</h3>${u.changes.map(c=>`<div class="ev"><p>${esc(c.text)}</p>${c.people.length?`<div class="who">${c.people.map(pbtn).join('')}</div>`:''}${c.sources.length?sbtns(c.sources):''}</div>`).join('')}
  ${u.notFound.length?`<h3>נבדק ולא נמצא</h3><ul>${u.notFound.map(n=>`<li>${esc(n)}</li>`).join('')}</ul>`:''}${fold('כל האנשים שנוספו',u.newPeople.length,`<div class="who">${u.newPeople.map(pbtn).join('')}</div>`)}${fold('כל המסמכים שנוספו',u.newSources.length,sbtns(u.newSources))}<p><a href="#${at(u.round)}">קישור לגרסה הזאת</a></p></div></details>${proj(n=>n.after<u.round&&n.after>=(a[i+1]?.round??-1))}`).join('')}</div>`;
  if(!FEEDS.some(unseen))$('#switch .new')?.remove();if(linked)$('#'+at(want))?.scrollIntoView();
}

/* how two people are related, worked out from parents and marriages, so it fits whoever stands in the middle of the wheel.
   Sex comes from the data or from being listed as father or mother. If neither says, both forms are shown. */
const SEX={};for(const p of D.people)(p.parents||[]).forEach((x,i)=>{if(x&&P[x])SEX[x]??='mf'[i]});
const sx=(id,m,f,u)=>({m,f})[P[id]?.sex||SEX[id]]||u||`${m}/${f}`;
const RANK={Proven:0,Probable:1,Possible:2,Unresolved:2,Disproven:2},SURE=['','כנראה ','ייתכן: '];
/* every ancestor of a person: how far up, by which road, and how sure the weakest link is */
function up(id){const m=new Map([[id,{d:0,road:[id],w:0}]]),q=[id];while(q.length){const i=q.shift(),a=m.get(i);for(const x of P[i].parents||[])if(x&&P[x]&&!m.has(x)){m.set(x,{d:a.d+1,road:[...a.road,x],w:Math.max(a.w,RANK[P[i].link?.grade]||0)});q.push(x)}}return m}
const ORD=[,['ראשון','ראשונה','ראשונים'],['שני','שנייה','שניים'],['שלישי','שלישית','שלישיים'],['רביעי','רביעית','רביעיים'],['חמישי','חמישית','חמישיים'],['שישי','שישית','שישיים']];
const cousin=(id,n)=>{const o=ORD[n]||['רחוק','רחוקה','רחוקים'];return sx(id,'בן דוד '+o[0],'בת דודה '+o[1],'בן דוד או בת דודה '+o[2])};
const elder=(id,n)=>n<4?sx(id,...[,['אב','אם'],['סבא','סבתא'],['סבא רבא','סבתא רבתא']][n]):`${sx(id,'אב קדום','אם קדומה')} (${n} דורות למעלה)`;
const younger=(id,n)=>n<4?sx(id,...[,['בן','בת'],['נכד','נכדה'],['נין','נינה']][n]):`${sx(id,'צאצא','צאצאית')} (${n} דורות למטה)`;
/* what q is to f by blood */
function blood(f,q){
  const A=up(f),B=up(q);let c=null;for(const[i,b]of B){const a=A.get(i);if(a&&(!c||a.d+b.d<c.a.d+c.b.d))c={a,b}}if(!c)return null;
  const a=c.a.d,b=c.b.d,side=a>1&&(P[f].parents||[]).filter(Boolean).length?({0:' מצד האב',1:' מצד האם'})[P[f].parents.indexOf(c.a.road[1])]||'':'',w=Math.max(c.a.w,c.b.w),out=(t,n=side)=>({t:t+n,w,a,b}),of=n=>(n===1?'ה':'')+elder(c.a.road[n],n)+(n===1?'':side);
  if(!b)return a?out(elder(q,a)):null;if(!a)return out(younger(q,b));
  const sib=i=>sx(i,'אח','אחות','אח/ות');
  if(a===1&&b===1)return out(sib(q),same(P[f],P[q])?'':P[f].parents[0]&&P[f].parents[0]===P[q].parents[0]?' מצד האב':' מצד האם');
  if(a===1)return b===2?out(sx(q,'אחיין','אחיינית')):out(`${younger(q,b-1)} של ${sib(c.b.road[b-1])}`);
  if(b===1)return a===2?out(sx(q,'דוד','דודה')):out(`${sib(q)} של ${of(a-1)}`,'');
  if(a===b)return out(cousin(q,a-1));
  return a>b?out(`${cousin(q,b-1)} של ${of(a-b)}`,''):out(`${younger(q,b-a)} של ${cousin(c.b.road[b-a],a-1)}`)}
const mates=id=>[...new Set([...(P[id].spouses||[]),...unions(id).map(([o])=>o)])].filter(i=>i&&P[i]);
const plain=id=>bare(P[id].he).trim(),past=i=>mates(i).length>1?' (בהווה או בעבר)':'',mate=(q,of)=>sx(q,'בן זוג','בת זוג')+past(of),the=x=>x.b===0&&x.a===1?'ה'+x.t:x.t;
/* by blood, by marriage to a relative, or a relative of someone who married in */
function relTo(f,q){
  if(f===q)return'במרכז הגלגל';if(!P[f]||!P[q]||P[q].synthetic||P[f].synthetic)return'';
  const say=x=>x&&SURE[x.w]+x.t,r=blood(f,q);if(r)return say(r);if(mates(f).includes(q))return mate(q,f);
  const by=mates(q).map(m=>[m,blood(f,m)]).filter(x=>x[1]).sort((x,y)=>x[1].t.length-y[1].t.length)[0];if(by){const[m,x]=by,s=x.a===1&&x.b===1?sx(q,'גיס','גיסה'):x.a===0&&x.b===1?sx(q,'חתן','כלה'):'';return SURE[x.w]+(s?`${s}, ${sx(q,'בן הזוג','בת הזוג')}${past(m)} של ${plain(m)}`:`${mate(q,m)} של ${the(x)}`)}
  for(const m of mates(f)){const x=blood(m,q);if(x){const s=x.b===0&&x.a===1?sx(q,'חם','חמות'):x.a===1&&x.b===1?sx(q,'גיס','גיסה'):'';return SURE[x.w]+(s?`${s}, ${x.t} של ${plain(m)}`:`${x.t} של ${plain(m)}`)}}
  const near=D.people.filter(p=>p.id!==f&&!p.synthetic&&mates(p.id).some(m=>blood(f,m)||m===f)).map(p=>[p,blood(p.id,q)]).filter(x=>x[1]).sort((x,y)=>x[1].t.length-y[1].t.length)[0];
  return near?`${SURE[near[1].w]}${near[1].t} של ${plain(near[0].id)}`:''}
/* the same for every reader: whose child, or whose partner or parent */
function facts(p){if(p.synthetic)return'';const n=a=>a.map(plain).join(' ו'),a=(p.parents||[]).filter(i=>i&&P[i]),s=mates(p.id),k=kids(p.id);
  if(a.length)return SURE[RANK[p.link?.grade]||0]+`${sx(p.id,'בן','בת')} של ${n(a)}`;
  if(s.length)return`${mate(p.id,s[0])} של ${n(s)}`;if(k.length)return`${sx(p.id,'אב','אם')} של ${n(k.slice(0,2).map(x=>x.id))}`;return p.relation||''}
const relation=p=>(state.hub&&relTo(state.hub,p.id))||facts(p);

/* panels */
const own=(id,t)=>evOf(id).find(e=>e.type===t&&e.people[0]===id);
/* birth and death with their own marks; without such events, the years as written */
function lifeline(p){const f=[['birth','נולד/ה'],['death','נפטר/ה']].map(([t,l])=>[own(p.id,t),l]).filter(x=>x[0]);return f.length?(f.length<2&&p.years?`<span class="lf">${esc(p.years)}</span> `:'')+f.map(([e,l])=>`<span class="lf">${l} ${esc(e.dateLabel||e.date||'')} ${mark(e)}</span>`).join(' '):esc(yrs(p))}
/* what is open about one person. Built from slots, leads, sources, grades and DEAD-ENDS.md; nothing is written for it by hand */
const TRIED={searched:'חיפשנו ולא מצאנו',disproven:'נבדק והופרך',namesake:'אדם אחר בשם דומה',unreached:'לא הצלחנו להגיע לחומר'};
function clues(p){
  if(p.living||p.brief||p.synthetic)return'';const id=p.id,item=(t,a='')=>`<div class="ev"><strong>${t}</strong>${a}</div>`,sm=t=>t?`<p class="small">${t}</p>`:'',sec=(t,a)=>a.length?`<h3>${t}</h3>${a.join('')}`:'';
  const open=[0,1].filter(i=>!(p.parents||[])[i]).map(i=>{const s=D.slots.find(s=>s.child===id&&s.parent===i);return item(esc(s?.slot||(i?'האם לא ידועה':'האב לא ידוע')),sm(s&&`<b>איפה לחפש:</b> ${esc(s.next)}`))});
  for(const[t,l]of[['birth','תאריך הלידה'],...(p.maybe?[]:[['death','תאריך הפטירה']])])if(!own(id,t)?.date)open.push(item(p.years?`ל${l.replace('תאריך ה','')} אין עדיין מקור`:l+' לא ידוע',p.years?sm('שנים שרשומות אצלנו: '+esc(p.years)):''));
  const known=evOf(id).filter(e=>e.grade!=='Disproven').map(e=>`<li>${esc([e.title,e.dateLabel].filter(Boolean).join(', '))} ${mark(e)}</li>`);
  const seen=srcOf(id).filter(s=>s.notOpened),stuck=[...((p.parents||[]).some(Boolean)&&p.link&&p.link.grade!=='Proven'?[item(`הקשר להורים ${grade(p.link.grade,p.link.basis)}`,sm(esc(p.link.why)))]:[]),...seen.map(s=>item('ראינו רק מפתח, לא את הרישום עצמו',sm(esc([s.archive,s.ref].filter(Boolean).join(', ')))+psrc([s.id])))];
  const leads=D.leads.filter(l=>(l.people||[]).includes(id)).map(l=>item(`${esc(l.claim)} ${grade(l.grade)}`,sm(`<b>למה זה תקוע:</b> ${esc(l.caution)}<br><b>מה יכריע:</b> ${esc(l.settle)}`)+psrc(l.sources)));
  const log=[...p.tried||[]].sort((a,b)=>(b.round||0)-(a.round||0)).map(r=>item(TRIED[r.kind],`<div class="mute small">${[r.date&&r.date.split('-').reverse().map(Number).join('.'),r.round&&'סבב '+r.round].filter(Boolean).join(' · ')}</div>`+r.cells.filter(Boolean).map(c=>`<div class="small cell" dir="auto">${esc(c)}</div>`).join('')+r.links.map(u=>`<a class="small" dir="ltr" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(u)}</a>`).join(' ')));
  return sec('מה עוד לא ידוע',open)+(known.length?`<h3>מה כבר ידוע</h3><ul>${known.join('')}</ul>`:'')+sec('למה זה תקוע',stuck)+sec('השערות',leads)+sec('מה כבר נבדק',log)}
function panel(h){const p=$('#panel');p.innerHTML=`<button class="x" data-xpanel aria-label="סגירה">×</button>${h}`;p.hidden=false;p.scrollTop=0}
function person(id,tab='story'){
  const p=P[id];if(!p)return;if(p.brief)tab='family';if(p.synthetic)return panel(`<h2>${esc(p.he)}</h2><p>${esc(p.story)}</p><div class="who">${p.parents.map(pbtn).join('')}</div>`);const ini=p.he.split(' ').slice(0,2).map(w=>w[0]).join(''),ev=evOf(id),life=ev.filter(e=>!['residence','occupation'].includes(e.type)),hist=(t,k)=>{const a=ev.filter(e=>e.type===k);return a.length?`<h3>${t}</h3>${a.map(e=>`<div class="ev"><strong>${esc(k==='residence'&&L[e.place]?.he||e.title)}</strong> ${mark(e)}<div class="mute small">${esc([e.dateLabel||'תאריך לא ידוע',k==='occupation'&&L[e.place]?.he].filter(Boolean).join(' · '))}</div>${e.text?`<div class="small">${esc(e.text)}</div>`:''}${written(e)}</div>`).join('')}`:''},pics=srcOf(id).filter(s=>s.image);
  const row=(t,a)=>a.length?`<h3>${t}</h3><div class="plist">${a.map(q=>`<button data-p="${q.id}"><span class="dot" style="background:${color(q)}"></span><span>${esc(q.he)} <span class="mute small">${esc(yrs(q))}</span></span></button>`).join('')}</div>`:'';
  const T={story:()=>`<p>${esc(p.story||(p.brief?'בתצוגה הזאת מוצגים רק השם והקשרים המשפחתיים.':p.living?'מוצג שם בלבד, מטעמי פרטיות.':'עוד לא נכתב סיפור.'))}</p>${pics.length?`<div class="thumbs">${pics.map(s=>`<button data-s="${s.id}"><img src="${esc(s.image)}" alt="${esc(s.title)}"></button>`).join('')}</div>`:''}${hist('איפה חי/ה','residence')}${hist('במה עבד/ה','occupation')}${life.length?`<h3>אירועי חיים</h3>${life.map(e=>`<div class="ev"><strong>${esc(e.title)}</strong> ${mark(e)} ${grade(e.grade,e.basis)}<div class="mute small">${esc([e.dateLabel||'תאריך לא ידוע',L[e.place]?.he].filter(Boolean).join(' · '))}</div>${written(e)}${(p.living?sbtns:psrc)(e.sources)}</div>`).join('')}`:''}`,
    clues:()=>clues(p),
    family:()=>(p.brief?`<p class="mute">בתצוגה הזאת מוצגים רק השם והקשרים המשפחתיים.</p>`:'')+row('הורים',(p.parents||[]).filter(Boolean).map(i=>P[i]))+(p.link?`<p class="small">${grade(p.link.grade,p.link.basis)} ${esc(p.link.why)}</p>`:'')+unions(id).map(([o,ks],i,a)=>`<div class="union">${o?row(a.length>1?`נישואים, משפחה ${i+1} מתוך ${a.length}`:'בן או בת הזוג',[P[o]]):''}${row(o?'הילדים שלהם':'ילדים',ks)}</div>`).join('')+row('אחים ואחיות',sibs(p).filter(q=>same(p,q)))+row('אחים מצד האב',sibs(p).filter(q=>!same(p,q)&&q.parents[0]&&q.parents[0]===p.parents[0]))+row('אחים מצד האם',sibs(p).filter(q=>!same(p,q)&&q.parents[1]&&q.parents[1]===p.parents[1])),
    sources:()=>srcOf(id).length?(p.living?sbtns:psrc)(srcOf(id).map(s=>s.id),true):'<p class="mute">אין מקורות להצגה.</p>',
    notes:()=>(p.notes||[]).map(n=>`<p>${esc(n)}</p>`).join('')||'<p class="mute">אין הערות.</p>'};
  panel(`<div class="phead"><div class="av" style="background:${color(p)}">${esc(ini)}</div><div><h2>${esc(p.he)}</h2><div class="mute small" dir="auto">${esc(p.lat)}</div>${state.hub&&relTo(state.hub,id)?`<div class="rel">${id===state.hub?'':`<span class="mute">ביחס ל${esc(plain(state.hub))}:</span> `}${esc(relTo(state.hub,id))}</div>`:''}<div>${esc(facts(p))}</div><div class="mute">${lifeline(p)}</div></div></div><div class="bar3"><button class="chip" data-hub="${id}">גלגל סביב המשפחה הזאת</button><button class="chip" data-fam="${id}">הצגה בכל המשפחה</button>${D.input?`<button class="chip" data-note="${id}">הוספת מידע</button>`:''}${layout(Infinity,D.union).some(n=>n.id===id)?`<button class="chip" data-show="${id}">סימון באילן</button>`:''}</div><div class="tabs" role="tablist">${[['story','סיפור'],['family','משפחה'],['sources','מקורות'],['clues','רמזים'],['notes','הערות']].filter(([k])=>k==='clues'?clues(p):!p.brief||k==='family').map(([k,v])=>`<button role="tab" aria-selected="${k===tab}" data-tab="${k}" data-id="${id}">${v}</button>`).join('')}</div>${T[tab]()}`);
}
function leadsPanel(){const F=feed(),leads=D.leads.filter(l=>inFeed(l,F)),slots=D.slots.filter(s=>inFeed({id:s.child},F));panel(`<h2>השערות</h2>${FEEDS.length>1?`<p><strong>${esc(F.title)}</strong></p>`:''}<p class="mute">מועמדים שלא הוכחו. הם לא חלק מהאילן עד שיימצא מסמך שמכריע.</p>${leads.map(l=>`<div class="ev"><strong>${esc(l.claim)}</strong> ${grade(l.grade)}<p class="small"><b>זהירות:</b> ${esc(l.caution)}<br><b>מה יכריע:</b> ${esc(l.settle)}</p>${(l.people||[]).length?`<div class="who">${l.people.map(pbtn).join('')}</div>`:''}${sbtns(l.sources)}</div>`).join('')}<h2 style="margin-top:24px">משבצות פתוחות</h2>${slots.length?'':'<p class="mute">אין כרגע.</p>'}${slots.map(s=>`<div class="ev"><strong>${esc(s.slot)}</strong><p class="small">${esc(s.next)}</p></div>`).join('')}`)}
/* draw the wheel around this person; '' goes back to the family's own wheel */
function wheel(id){state.feed=null;state.hub=id&&id!==D.union.parent?id:null;state.gens=state.hub?depth():opening();location.hash='tree';render('tree')}
/* mark someone in the wheel; if they are not in it, move to their own */
function show(id){
  const n=layout(Infinity,D.union).find(n=>n.id===id);if(!n)return wheel(id);state.hub=state.feed=null;
  state.gens=Math.max(state.gens||opening(),n.gen?n.gen+1:0);location.hash='tree';render('tree');requestAnimationFrame(()=>Z.focus(id));
}
/* search */
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f"'׳״]/g,'').replace(/ł/g,'l');
function search(){const q=norm($('#q').value.trim()),W=q.split(/\s+/),m=(...a)=>{const t=norm(a.join(' '));return W.every(w=>t.includes(w))};
  $('#hits').innerHTML=!q?'':`<div class="plist">${[...D.people.filter(p=>m(p.he,p.lat,(p.aka||[]).join(' '))).slice(0,12).map(p=>`<button data-p="${p.id}"><span class="dot" style="background:${color(p)}"></span>${esc(p.he)} <span class="mute small">${esc(relation(p))}</span></button>`),...D.places.filter(p=>m(p.he,p.orig)).map(p=>`<button data-goplace="${p.id}">${esc(p.he)} <span class="mute small">מקום</span></button>`),...D.sources.filter(s=>m(s.title,s.titleOrig,s.ref,s.quote,s.informant)).slice(0,10).map(s=>`<button data-s="${s.id}">${esc(s.title)} <span class="mute small">מסמך</span></button>`)].join('')||'<p class="mute">לא נמצא. אפשר לנסות כתיב אחר.</p>'}</div>`}
const openSearch=()=>{$('#search').showModal();$('#q').select()};

/* shell */
function render(v){v=v.replace(/^news-(?:[\w-]+-)?\d+$/,'news');view=VIEWS.some(x=>x[0]===v)?v:'tree';Z?.stop?.();Z=null;document.body.dataset.v=view;$('#switch').innerHTML=VIEWS.map(([k,l])=>`<button data-view="${k}" aria-pressed="${k===view}">${l}${k==='news'&&FEEDS.some(unseen)?NEWDOT:''}</button>`).join('');({tree,family,artifacts,timeline,places,summary,news})[view]();
  $('#zoom').innerHTML=(Z?`<button data-z="1.4" aria-label="הגדלה">+</button><button data-z=".71" aria-label="הקטנה">−</button><button data-zr>התאמה</button><button data-snap title="מסתיר את כל הכפתורים. לחיצה או Esc מחזירה אותם">צילום</button>`:'')+'<button data-fs>מסך מלא</button>';if(!Z&&!/^#news-/.test(location.hash))$('#view').scrollTop=0}
/* relatives send a fact or a photo; the server keeps it for the next update (share/server.py). Nothing on the site changes by itself */
const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const kept={get:()=>{try{return localStorage.noteName||''}catch{return''}},set:v=>{try{localStorage.noteName=v}catch{}}};
let noteSent=null;
function noteForm(id){
  const g=$('#note');if(g.dataset.draft&&$('form',g)){if(id&&P[id]&&!$('[name=about]',g).value)$('[name=about]',g).value=P[id].he;return g.showModal()}
  noteSent=null;g.dataset.draft='1';
  g.innerHTML=`<form novalidate><button type="button" class="x" data-xnote aria-label="סגירה">×</button><h2 id="noteT">הוספת מידע</h2><p class="mute">המידע לא מופיע באתר מיד. הוא ייבדק וייכנס בעדכון הבא.</p>
  <label>השם שלך<input name="name" maxlength="80" autocomplete="name" value="${esc(kept.get())}"></label>
  <label>על מי או על מה <i>לא חובה</i><input name="about" maxlength="120" list="noteP" value="${esc(P[id]?.he||'')}"></label><datalist id="noteP">${[...new Set(D.people.filter(p=>!p.synthetic).map(p=>p.he))].map(n=>`<option value="${esc(n)}">`).join('')}</datalist>
  <label>הפרטים<textarea name="details" rows="5" maxlength="8000"></textarea><small>בתמונה: מי מופיע בה, באיזה צד, ומתי צולמה.</small></label>
  <label>תמונות או מסמכים <i>לא חובה</i><input name="photos" type="file" multiple accept="image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf"><small>עד 10 קבצים, עד 20 מגה־בייט כל אחד.</small></label>
  <label>תאריך<input name="date" type="date" value="${today()}"><small>היום שבו המידע נמסר. תאריך של אירוע כותבים בפרטים.</small></label>
  <fieldset><legend>כמה זה בטוח, או מה המקור</legend><small>צריך למלא לפחות אחד מהשניים.</small><label>מידת הביטחון<select name="sure"><option value="">לא נבחר</option><option value="sure">בטוח, מידיעה אישית</option><option value="told">כך סיפרו לי</option><option value="probably">כנראה</option><option value="guess">השערה</option></select></label>
  <label>המקור<input name="source" maxlength="500" placeholder="מי סיפר, או באיזה מסמך זה כתוב"></label></fieldset>
  <p class="msg" role="alert"></p><button class="go">שליחה</button></form>`;
  g.showModal();$('form',g).onsubmit=sendNote;$('form',g).oninput=()=>$('.msg',g).textContent='';
}
async function sendNote(e){
  e.preventDefault();const f=e.target,v=n=>f.elements[n].value.trim(),msg=(t,n)=>{$('.msg',f).textContent=t;if(n)f.elements[n].focus()},go=$('.go',f),files=[...f.elements.photos.files];
  for(const[n,t]of[['name','חסר השם שלך.'],['details','חסרים הפרטים.'],['date','חסר תאריך.']])if(!v(n))return msg(t,n);
  if(!v('sure')&&!v('source'))return msg('צריך לבחור מידת ביטחון או לכתוב מקור.','sure');
  if(files.length>10)return msg('אפשר לצרף עד 10 קבצים.','photos');const big=files.find(x=>x.size>20*2**20);if(big)return msg(`הקובץ ${big.name} גדול מ־20 מגה־בייט.`,'photos');
  if(location.protocol==='file:')return msg('השליחה עובדת רק באתר המקוון.');
  const post=async(u,b)=>{let r;try{r=await fetch(u,{method:'POST',headers:{'X-Note':'1'},body:b})}catch{throw'אין חיבור לאתר. הטקסט נשאר כאן, ואפשר לנסות שוב.'}
    if(r.status===401)throw'צריך להיכנס לאתר מחדש. פותחים את האתר בלשונית נוספת, נכנסים, וחוזרים לכאן לשלוח. הטקסט נשאר כאן.';if(r.status===415)throw'type';if(!r.ok)throw'השליחה נכשלה. הטקסט נשאר כאן, ואפשר לנסות שוב.';return r.json()};
  go.disabled=true;kept.set(v('name'));
  try{
    const about=v('about'),body={name:v('name'),about,person:D.people.filter(p=>p.he===about).length===1?D.people.find(p=>p.he===about).id:'',details:v('details'),date:v('date'),sure:v('sure'),source:v('source')};
    // after a failed photo, a second click goes on from there and does not send the text twice
    const key=JSON.stringify(body);if(noteSent?.key!==key){msg('שולח…');noteSent={key,id:(await post('note',key)).id,done:new Set()}}
    const bad=[];for(const[i,x]of files.entries()){const k=x.name+x.size+x.lastModified;if(noteSent.done.has(k))continue;msg(`שולח קובץ ${i+1} מתוך ${files.length}…`);try{await post(`note/${noteSent.id}/photo`,x)}catch(t){if(t!=='type')throw t;bad.push(x.name)}noteSent.done.add(k)}
    delete $('#note').dataset.draft;$('#note').innerHTML=`<h2 id="noteT">המידע נשמר, תודה</h2><p>הוא ייבדק וייכנס בעדכון הבא של האתר.</p>${bad.length?`<p>הקבצים האלה לא נשמרו, כי הסוג שלהם לא נתמך: ${bad.map(esc).join(', ')}. אפשר לשלוח אותם שוב כתמונת JPG.</p>`:''}<button class="go" data-xnote>סגירה</button>`;
  }catch(t){msg(typeof t==='string'?t:'השליחה נכשלה. הטקסט נשאר כאן, ואפשר לנסות שוב.')}finally{go.disabled=false}
}
$('#note').addEventListener('click',e=>{if(e.target.closest('[data-xnote]'))$('#note').close()});$('#addBtn').hidden=!D.input;document.body.classList.toggle('hasNote',!!D.input);
/* snapshot mode: only the picture, no buttons. A click or Esc brings them back */
const snapOn=()=>document.body.classList.contains('snap');
function snap(on){document.body.classList.toggle('snap',on);$('#panel').hidden=true;if(view==='tree')Z?.reset()}
document.addEventListener('click',e=>{if(snapOn())return snap(false);const b=e.target.closest('[data-guests],[data-union],[data-hub],[data-branch],[data-p],[data-s],[data-view],[data-z],[data-zr],[data-fs],[data-snap],[data-slot],[data-panel],[data-place],[data-goplace],[data-tab],[data-show],[data-fam],[data-xpanel],[data-close],[data-nav],[data-note],[data-feed],[data-root],[data-map],[data-mbr],[data-step],[data-play],[data-speed],[data-trails],[data-mv]');if(!b)return;const d=b.dataset;if('note'in d)return noteForm(d.note);
  if('root'in d){state.feed=null;$('#panel').hidden=true;return render('places')}if(d.map){state.map=d.map;$('#panel').hidden=true;return render('places')}if(d.mbr)return Z.fam(d.mbr);if(d.step)return Z.step(+d.step);if('play'in d)return Z.play();if(d.speed)return Z.speed(+d.speed);if('trails'in d)return Z.trails();if(d.mv){Z.stop();return movesPanel(d.mv.split(',').map(Number))}
  if('guests'in d){state.guests=!state.guests;famCache=null;state.br=null;render('family')}
  else if('union'in d)person(state.hub||D.union.parent,'family');
  else if(d.feed!=null){state.feed=d.feed;$('#panel').hidden=true;if(/^#news-/.test(location.hash))location.hash='news';else render(view)}
  else if(d.hub!=null){wheel(d.hub)}
  else if(d.p){$('#viewer').close();$('#search').close();person(d.p);if(view==='family'){if(b.matches('.pc'))Z.pick(d.p);else Z.focus(d.p)}}
  else if(d.branch)Z.branch(d.branch);
  else if(d.s){$('#search').close();openSrc(d.s)}
  else if(d.view){$('#panel').hidden=true;location.hash=d.view;render(d.view)}
  else if(d.z)Z.by(+d.z);else if('zr'in d)Z.reset();
  else if('snap'in d)snap(true);
  else if('fs'in d)document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
  else if(d.slot!=null){const[c,f]=d.slot.split('|'),sl=D.slots.find(s=>s.child===c&&s.parent===+f);panel(`<h2>משבצת פתוחה</h2>${P[c]?`<p>${f==='0'?'האב':'האם'} של ${esc(P[c].he)}: לא ידוע.</p>${sl?`<h3>המסמך הבא לחפש</h3><p>${esc(sl.next)}</p>`:''}<div class="who">${pbtn(c)}</div>`:'<p>דור שעוד לא הגענו אליו.</p>'}`)}
  else if(d.panel)leadsPanel();else if(d.place)Z.place(d.place);
  else if(d.goplace){$('#search').close();if(!D.events.some(e=>e.place===d.goplace&&inFeed(e,feed(true)))&&!movesIn(feed(true)).some(m=>[m.from,m.to,...m.via||[]].includes(d.goplace)))state.feed=FEEDS.length>1?'*':null;location.hash='places';render('places');placePanel(d.goplace)}
  else if(d.tab)person(d.id,d.tab);else if(d.show)show(d.show);else if(d.fam){const g=GUESTS&&!state.guests&&isGuest(P[d.fam]);if(g){state.guests=true;famCache=null}location.hash='family';if(g||view!=='family')render('family');requestAnimationFrame(()=>Z.focus(d.fam))}else if('xpanel'in d)$('#panel').hidden=true;
  else if('close'in d)$('#viewer').close();else if(d.nav)openSrc(order[(order.indexOf(cur)+ +d.nav+order.length)%order.length])});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.code==='KeyK'){e.preventDefault();openSearch()}
  else if((e.key==='Enter'||e.key===' ')&&e.target.closest?.('svg [role=button],.nm')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}
  else if($('#viewer').open&&(e.key==='ArrowLeft'||e.key==='ArrowRight'))openSrc(order[(order.indexOf(cur)+(e.key==='ArrowLeft'?1:-1)+order.length)%order.length]);
  else if(e.key==='Escape'&&snapOn())snap(false);
  else if(e.key==='Escape'&&!$('dialog[open]'))$('#panel').hidden=true});
$('#searchBtn').onclick=openSearch;$('#q').oninput=search;
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(h!==view)render(h)});
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>Z&&render(view),200)});
/* bars that scroll sideways on a phone show an arrow on each side that has more */
const hint=()=>$$('.treeTop,#switch').forEach(e=>{const more=e.scrollWidth-e.clientWidth,at=Math.abs(e.scrollLeft);e.classList.toggle('moreL',more>4&&at<more-4);e.classList.toggle('moreR',more>4&&at>4)});
document.addEventListener('scroll',hint,true);addEventListener('resize',hint);new MutationObserver(hint).observe(document.body,{childList:true,subtree:true});document.fonts?.ready.then(hint);
render(location.hash.slice(1));hint();
