import {escapeHTML as e} from './study-engine.mjs';
import {openLibrary,nextDue} from './library-store.mjs';
import {diseases} from './clinical-preview.js';
import {recordActivity,newActivityRun} from './activity-store.mjs';
export async function mountLibrary(host,view='library',scope){
  let db,items=[],url=null,disposed=false,selected=null,page=1;
  const release=()=>{if(url)URL.revokeObjectURL(url);url=null};
  const close=()=>{disposed=true;release();db?.close()};
  try{db=await openLibrary();items=await db.all()}catch(err){host.textContent='Local storage is unavailable. '+err.message;return close}
  if(!host.isConnected){close();return close}
  async function save(item){await db.put(item);items=await db.all()}
  function recordCreated(item){recordActivity(scope,{kind:'library',reference:item.kind,run:newActivityRun(),score:1,total:1})}
  function error(err){const n=host.querySelector('#library-status');if(n)n.textContent='Could not save locally. '+err.message}
  function list(){
    release();selected=null;
    const docs=items.filter(x=>x.kind==='document'),cards=items.filter(x=>x.kind==='card'),maps=items.filter(x=>x.kind==='map');
    host.innerHTML=`<p class="notice">Private browser-local preview · Import only materials you may use. Nothing is uploaded.</p>
      <div class="card"><h2>Study library</h2><button id="library-export">Export study notes, cards and maps</button><p>Downloads a local JSON file containing your saved text. Documents are excluded.</p><label>Search titles and notes<input id="library-search" type="search"></label>
      <div id="library-docs"></div><label>Open PDF, text or Markdown<input id="library-file" type="file" accept=".pdf,.txt,.md"></label>
      <label>Subject<input id="library-subject" placeholder="e.g. Medicine II" maxlength="80"></label>
      <button id="library-add">Add document locally</button></div>
      <div class="card"><h2>Flashcards</h2><label>Front<input id="card-front" maxlength="500"></label>
      <label>Back<textarea id="card-back" rows="3" maxlength="2000"></textarea></label><button id="card-add">Save card</button>
      <div id="card-review"></div></div>
      <div class="card"><h2>Mind maps</h2><label>Topic<input id="map-title" maxlength="100"></label>
      <label>Related ideas, one per line<textarea id="map-ideas" rows="3"></textarea></label><button id="map-add">Save map</button>
      <div id="maps"></div></div>
      <div class="card"><h2>Notes, glossary and study plans</h2>
      <label>Type<select id="entry-type"><option>Study note</option><option>Glossary</option><option>Study plan</option><option>Learning objective</option></select></label>
      <label>Title<input id="entry-title" maxlength="150"></label><label>Content<textarea id="entry-text" rows="3" maxlength="5000"></textarea></label>
      <button id="entry-add">Save entry</button><div id="entries"></div></div><p id="library-status" role="status"></p>`;
    const q=s=>host.querySelector(s);
    q('#library-export').onclick=()=>{
      const data=items.filter(x=>['card','map','entry'].includes(x.kind));
      const u=URL.createObjectURL(new Blob([JSON.stringify({version:1,items:data},null,2)],{type:'application/json'}));
      const a=document.createElement('a');a.href=u;a.download='medverse-study-notes.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
    };
    function drawDocs(term=''){
      const filtered=docs.filter(d=>[d.name,d.subject,d.text||'',...(d.notes||[]).map(n=>n.text)].join(' ').toLowerCase().includes(term.toLowerCase()));
      q('#library-docs').innerHTML=filtered.length?filtered.map(d=>`<button data-doc="${e(d.id)}">${e(d.name)} · ${e(d.subject)}</button>`).join(''):'<p>No matching documents.</p>';
      host.querySelectorAll('[data-doc]').forEach(b=>b.onclick=()=>{selected=docs.find(d=>d.id===b.dataset.doc);page=1;reader()});
    }
    q('#library-search').oninput=ev=>drawDocs(ev.target.value);drawDocs();
    q('#library-add').onclick=async()=>{
      const f=q('#library-file').files[0],subject=q('#library-subject').value.trim();
      if(!f||!subject||f.size>30*1024*1024||!(/\.(pdf|txt|md)$/i.test(f.name))){q('#library-status').textContent='Choose a PDF, text or Markdown file under 30 MB and enter a subject.';return}
      try{
        const pdf=/\.pdf$/i.test(f.name);
        if(pdf&&(await f.slice(0,5).text())!=='%PDF-')throw Error('Invalid PDF header');
        const item={id:crypto.randomUUID(),kind:'document',name:f.name,subject,blob:pdf?f:null,text:pdf?'':await f.text(),notes:[],bookmarks:[]};await save(item);recordCreated(item);
        list();
      }catch(err){error(err)}
    };
    q('#card-add').onclick=async()=>{
      const front=q('#card-front').value.trim(),back=q('#card-back').value.trim();if(!front||!back)return;
      try{const item={id:crypto.randomUUID(),kind:'card',front,back,due:Date.now()};await save(item);recordCreated(item);list()}catch(err){error(err)}
    };
    function review(){
      const due=cards.filter(c=>c.due<=Date.now()).sort((a,b)=>a.due-b.due)[0],area=q('#card-review');
      if(!due){area.innerHTML='<p>No cards due.</p>';return}
      area.innerHTML=`<h3>Due card</h3><p>${e(due.front)}</p><button id="card-reveal">Reveal</button><div id="card-answer" hidden></div>`;
      q('#card-reveal').onclick=()=>{const a=q('#card-answer');a.hidden=false;a.innerHTML=`<p>${e(due.back)}</p>
        ${['again','good','easy'].map(r=>`<button data-rate="${r}">${r}</button>`).join('')}`;
        a.querySelectorAll('[data-rate]').forEach(b=>b.onclick=async()=>{try{due.due=nextDue(b.dataset.rate);await save(due);list()}catch(err){error(err)}})};
    }review();
    q('#map-add').onclick=async()=>{
      const title=q('#map-title').value.trim(),ideas=q('#map-ideas').value.split('\n').map(s=>s.trim()).filter(Boolean);
      if(!title||!ideas.length)return;
      try{const item={id:crypto.randomUUID(),kind:'map',title,ideas:ideas.slice(0,30)};await save(item);recordCreated(item);list()}catch(err){error(err)}
    };
    q('#maps').innerHTML=maps.map(m=>`<details><summary>${e(m.title)}</summary><ul>${m.ideas.map(i=>`<li>${e(i)}</li>`).join('')}</ul></details>`).join('');
    q('#entry-add').onclick=async()=>{
      const title=q('#entry-title').value.trim(),text=q('#entry-text').value.trim(),type=q('#entry-type').value;if(!title||!text)return;
      try{const item={id:crypto.randomUUID(),kind:'entry',type,title,text};await save(item);recordCreated(item);list()}catch(err){error(err)}
    };
    q('#entries').innerHTML=items.filter(x=>x.kind==='entry').map(x=>`<details><summary>${e(x.type)} · ${e(x.title)}</summary><p>${e(x.text)}</p></details>`).join('');
  }
  function reader(){
    release();const d=selected;if(!d)return;
    if(d.blob)url=URL.createObjectURL(d.blob);
    host.innerHTML=`<section class="card"><button id="reader-back">← Library</button><h2>${e(d.name)}</h2>
      <label>Page number<input id="reader-page" type="number" min="1" max="9999" value="${page}"></label>
      <button id="reader-go">Go to page</button><button id="reader-bookmark">Bookmark page</button>
      <div id="reader-view"></div>
      <p>${d.blob?'PDF search and highlights depend on your browser viewer. Use its search control.':'Text is searchable in the library.'}</p>
      ${d.blob?`<a href="${e(url)}" target="_blank" rel="noopener">Open PDF in browser ↗</a>`:''}
      <label>Annotation for this page<textarea id="reader-note" rows="3"></textarea></label><button id="reader-save">Save annotation</button>
      ${d.blob?'':'<button id="reader-highlight">Highlight selected text</button>'}
      <div id="reader-saved"></div><p id="library-status" role="status"></p></section>`;
    const q=s=>host.querySelector(s);
    function draw(){
      const area=q('#reader-view');
      if(d.blob){area.innerHTML='';const f=document.createElement('iframe');f.title='Local PDF reader';f.src=url+'#page='+page;f.className='pdf-reader';area.append(f)}
      else{
        area.innerHTML='';const pre=document.createElement('pre');pre.className='text-reader';
        const ranges=(d.highlights||[]).filter(r=>r.start>=0&&r.end<=d.text.length&&r.end>r.start).sort((a,b)=>a.start-b.start);
        let pos=0;for(const r of ranges){if(r.start<pos)continue;pre.append(document.createTextNode(d.text.slice(pos,r.start)));
          const mark=document.createElement('mark');mark.textContent=d.text.slice(r.start,r.end);pre.append(mark);pos=r.end}
        pre.append(document.createTextNode(d.text.slice(pos)));area.append(pre);
      }
      q('#reader-saved').innerHTML='<h3>Bookmarks and annotations</h3>'+
        d.bookmarks.map(p=>`<button data-page="${p}">Page ${p}</button>`).join('')+
        d.notes.map(n=>`<p>Page ${n.page} · ${e(n.text)}</p>`).join('');
      host.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{page=Number(b.dataset.page);q('#reader-page').value=page;draw()});
    }
    q('#reader-back').onclick=list;
    q('#reader-go').onclick=()=>{page=Math.max(1,Math.min(9999,Math.floor(Number(q('#reader-page').value)||1)));draw()};
    q('#reader-bookmark').onclick=async()=>{try{d.bookmarks=[...new Set([...d.bookmarks,page])];await save(d);draw()}catch(err){error(err)}};
    q('#reader-save').onclick=async()=>{const text=q('#reader-note').value.trim();if(!text)return;
      try{d.notes.push({page,text});await save(d);q('#reader-note').value='';draw()}catch(err){error(err)}};
    if(!d.blob)q('#reader-highlight').onclick=async()=>{
      const selection=window.getSelection(),pre=q('.text-reader');
      if(!selection?.rangeCount||selection.isCollapsed||!pre.contains(selection.anchorNode)||!pre.contains(selection.focusNode)){
        q('#library-status').textContent='Select text inside the document first.';return;
      }
      const range=selection.getRangeAt(0),prefix=range.cloneRange();prefix.selectNodeContents(pre);prefix.setEnd(range.startContainer,range.startOffset);
      const start=prefix.toString().length,end=start+range.toString().length;
      try{d.highlights=[...(d.highlights||[]),{start,end}];await save(d);selection.removeAllRanges();draw()}catch(err){error(err)}
    };
    draw();
  }
  function tutor(){
    let c=diseases[0];
    function show(){
      host.innerHTML=`<p class="notice">Structured preview · Clinical review pending. Source-linked lessons, no AI service.</p>
        <section class="card"><label>Lesson<select id="lesson-select">${diseases.map(d=>`<option value="${e(d.id)}" ${d===c?'selected':''}>${e(d.name)}</option>`).join('')}</select></label>
        <h2>${e(c.name)}</h2><h3>Overview</h3><p>${e(c.definition)}</p>
        <h3>Normal physiology</h3><p>${e(c.normal)}</p><h3>Mechanism</h3><ol>${c.stages.map(s=>`<li>${e(s)}</li>`).join('')}</ol>
        <h3>⭐ Must know</h3><p>${e(c.features)}</p><h3>Investigations</h3><p>${e(c.tests)}</p>
        <h3>Management</h3><p>${e(c.management)}</p><h3>⚠ Common trap</h3><p>${e(c.trap)}</p>
        <h3>Ten-second recall</h3><button id="recall-reveal">Reveal memory hook</button><p id="recall-hook" hidden>${e(c.hook)}</p>
        <p><a href="${e(c.source)}" target="_blank" rel="noopener noreferrer">Clinical source ↗</a></p></section>`;
      host.querySelector('#lesson-select').closest('section').insertAdjacentHTML('beforeend','<button id="lesson-complete">Mark recall complete</button>');
      host.querySelector('#lesson-complete').onclick=ev=>{recordActivity(scope,{kind:'tutor',reference:c.id,run:newActivityRun(),score:1,total:1});ev.target.disabled=true;ev.target.textContent='Recall recorded'};
      host.querySelector('#lesson-select').onchange=ev=>{c=diseases.find(d=>d.id===ev.target.value);show()};
      host.querySelector('#recall-reveal').onclick=()=>{host.querySelector('#recall-hook').hidden=false};
    }show();
  }
  if(view==='tutor')tutor();else{list();if(view==='maps')host.querySelector('#map-title').focus()}
  return close;
}
