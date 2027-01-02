(function(root){
  'use strict';
  const R=root.MedRevision,D=root.MedRevisionData;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const https=s=>{try{return new URL(s).protocol==='https:'?esc(s):''}catch{return ''}};
  const unavailable=text=>`<p class="revision-empty">${esc(text)}</p>`;
  const sources=p=>`<details class="revision-sources"><summary>Sources and review status</summary><p>Source-checked ${esc(p.checked)}. Supplementary teaching summary. Question-specific clinical adjudication requires a verified binding.</p>${p.sources.map(s=>`<p><a href="${https(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)} ↗</a></p>`).join('')}</details>`;
  const fields=[['Definition','definition'],['⭐ MUST KNOW','features'],['🎯 EXAM FOCUS','exam'],['Signs and findings','signs'],['Initial investigation','initial'],['Confirmatory / gold-standard test','gold'],['First-line approach','first'],['Definitive management','definitive'],['Complications','complications'],['⚠️ COMMON TRAPS','trap'],['Memory hook','hook'],['Ten-second recall','recall']];
  function rapid(p){
    const rows=p.rapidRows||fields.map(([title,key])=>[title,p[key]||'Verified content unavailable.']);
    return `<article class="rapid-profile"><h3>${esc(p.name)}</h3><p class="muted">Source-checked supplementary review. About 30–60 seconds.</p><div class="rapid-table-wrap"><table class="rapid-table"><thead><tr><th scope="col">Feature</th><th scope="col">High-yield fact</th></tr></thead><tbody>${rows.map(([title,value])=>`<tr><th scope="row">${esc(title)}</th><td>${esc(value)}</td></tr>`).join('')}</tbody></table></div><details class="rapid-more"><summary>Understand the mechanism and review all key points</summary><ol class="cause-chain">${p.mechanism.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>${p.rapidRows?`<dl class="rapid-grid">${fields.map(([title,key])=>`<div><dt>${esc(title)}</dt><dd>${esc(p[key]||'Verified content unavailable.')}</dd></div>`).join('')}</dl>`:''}</details>${sources(p)}</article>`;
  }
  function gallery(host,images){
    const valid=images.filter(i=>i.verified===true&&https(i.url)&&https(i.source)&&https(i.licenseUrl)&&i.author&&i.license).slice(0,3);
    host.innerHTML=valid.length?`<div class="revision-gallery">${valid.map((i,n)=>`<figure><button class="image-open" data-image="${n}" aria-label="Enlarge ${esc(i.caption)}"><img loading="lazy" referrerpolicy="no-referrer" src="${https(i.url)}" alt="${esc(i.caption)}"></button><figcaption><strong>${esc(i.modality||'Reference image')}</strong><p>${esc(i.caption)}</p><p>${esc(i.annotation||'')}</p><small>${esc(i.author)} · <a href="${https(i.licenseUrl)}" target="_blank" rel="noopener noreferrer">${esc(i.license)}</a> · <a href="${https(i.source)}" target="_blank" rel="noopener noreferrer">Source</a></small><p><small>${esc(i.changes||'Unmodified reference image.')}</small></p></figcaption></figure>`).join('')}</div>`:unavailable('No verified, freely licensed image is available for this concept yet.');
    host.querySelectorAll('img').forEach(img=>img.onerror=()=>{img.hidden=true;const p=document.createElement('p');p.textContent='The image could not load. Use the source link below.';img.after(p)});
    host.querySelectorAll('[data-image]').forEach(b=>b.onclick=()=>viewer(valid[Number(b.dataset.image)],b));
  }
  function viewer(i,trigger){
    const dialog=document.createElement('dialog');dialog.className='revision-lightbox';let zoom=1,labels=true;
    dialog.innerHTML=`<div class="row"><h2>${esc(i.modality||'Medical image')}</h2><button data-close>Close image</button></div><div class="actions"><button data-out aria-label="Zoom out">−</button><output aria-live="polite">100%</output><button data-in aria-label="Zoom in">+</button><button data-reset>Reset</button><button data-labels aria-pressed="true">Labels and notes</button><button data-full>Fullscreen</button></div><div class="lightbox-scroll"><img src="${https(i.url)}" alt="${esc(i.caption)}"></div><div data-notes><p>${esc(i.caption)}</p><ul>${(i.labels||[]).map(s=>`<li>${esc(s)}</li>`).join('')}</ul><p>${esc(i.annotation||'')}</p></div><p>${esc(i.author)} · <a href="${https(i.licenseUrl)}" target="_blank" rel="noopener noreferrer">${esc(i.license)}</a> · <a href="${https(i.source)}" target="_blank" rel="noopener noreferrer">Source</a></p>`;
    document.body.append(dialog);dialog.showModal();const q=s=>dialog.querySelector(s),img=q('img');
    function update(){img.style.width=zoom*100+'%';img.style.maxWidth='none';q('output').textContent=Math.round(zoom*100)+'%'}
    q('[data-in]').onclick=()=>{zoom=Math.min(5,zoom+.25);update()};q('[data-out]').onclick=()=>{zoom=Math.max(.5,zoom-.25);update()};q('[data-reset]').onclick=()=>{zoom=1;update()};
    q('[data-labels]').onclick=e=>{labels=!labels;q('[data-notes]').hidden=!labels;e.target.setAttribute('aria-pressed',String(labels))};
    q('[data-full]').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(dialog.requestFullscreen)await dialog.requestFullscreen();else q('[data-full]').textContent='Fullscreen unavailable'}catch{q('[data-full]').textContent='Fullscreen unavailable'}};
    q('[data-close]').onclick=()=>dialog.close();dialog.onclose=()=>{dialog.remove();trigger?.focus()};
  }
  function comparison(profiles,category){
    if(profiles.length<2)return unavailable('A verified comparison for these exact answer choices is not available.');
    const rows=[['Presentation','features','diagnosis'],['Clinical clues','signs','clues'],['Investigations','initial','investigation'],['Diagnostic findings','gold','image'],['Management','definitive','treatment']];
    return `<label>Highlight the concept to compare<select class="compare-category">${Object.entries(R.categories).map(([id,label])=>`<option value="${id}" ${id===category?'selected':''}>${esc(label)}</option>`).join('')}</select></label><div class="comparison-scroll"><table class="revision-comparison"><thead><tr><th>Feature</th>${profiles.map(p=>`<th>${esc(p.name)}</th>`).join('')}</tr></thead><tbody>${rows.map(([label,key,c])=>`<tr data-compare-row="${c}" class="${c===category?'concept-highlight':''}"><th scope="row">${label}</th>${profiles.map(p=>`<td>${esc(p[key])}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="muted">General disease comparison. The original answer key remains unchanged.</p>`;
  }
  function mount(host,c){
    if(!R.exposed(c.mode,c.submitted,c.answer)){host.replaceChildren();return ()=>{}}
    const f=R.feedback(c.question,c.answer,D,c.question.chapter_id),q=c.question,a=c.answer;
    const isWrong=f.incorrect,p=f.profiles[0],selectedProfile=D.profiles.find(p=>p.aliases.some(alias=>R.normal(q.options[a])===R.normal(alias)));
    const compare=[...new Map([...f.profiles,...(selectedProfile?[selectedProfile]:[])].map(p=>[p.id,p])).values()];
    const state=c.store.state(),name=p?.name||'This question';
    function trackLearning(kind){try{if(root.MedStudy&&c.user){const store=root.MedStudy.store(c.store.user,localStorage);store.add({id:crypto.randomUUID(),kind,reference:p?.id||String(q.id),at:Date.now()})}}catch{}}

    let active='quick',disposed=false,mechanismTimer=null;
    const event=(kind,value)=>({id:crypto.randomUUID(),kind,question:String(q.id),concepts:f.match.ids,category:f.category,at:Date.now(),value});
    async function action(kind,value){await c.store.add(event(kind,value));if(!disposed)render()}
    function render(){
      if(mechanismTimer){clearInterval(mechanismTimer);mechanismTimer=null}
      const state=c.store.state();host.innerHTML=`<section class="revision-panel" aria-label="Answer explanation"><header><span class="eyebrow">Learn from this answer</span><h3>${a===null?'Unanswered':isWrong?'❌ Review this choice':'✅ Correct by the source key'}</h3></header>
        <div class="answer-pair">${Number.isInteger(a)?`<p><strong>${isWrong?'❌ Your answer':'Your answer'}</strong><span>${esc(q.options[a])}</span></p>`:''}<p><strong>✅ Original source answer</strong><span>${esc(q.options[q.answer_index])}</span></p></div>
        <div class="revision-tabs" role="group" aria-label="Learning view">${[['quick','Quick explanation'],['rapid','Rapid review'],['detail','Detailed learning'],['visual','Visual learning']].map(([id,title])=>`<button data-learning="${id}" aria-pressed="${id===active}">${title}</button>`).join('')}</div>
        <div data-content></div>
        ${isWrong?`<details class="rapid-toggle" ${p&&active==='quick'?'open':''} ${active!=='quick'?'hidden':''}><summary>&#9889; 60-second rapid review · ${esc(name)}</summary>${p?rapid(p):unavailable('A source-checked disease profile has not been linked to this question. The original explanation is available above.')}</details>`:''}
        <div class="reinforce-actions actions">${[['again','Test me again'],['disease','Review this disease'],['card',state.cards.has(String(q.id))?'Flashcard saved':'Save as flashcard'],['save',state.saved.has(String(q.id))?'Explanation bookmarked':'Bookmark explanation'],['queue','Add to revision queue'],['images','View related clinical images'],['anatomy','Explore relevant anatomy'],['related','Practise related original MCQs']].map(([id,title])=>`<button data-reinforce="${id}">${title}</button>`).join('')}</div>
        <label>Mistake category<select data-mistake>${Object.entries(R.categories).map(([id,title])=>`<option value="${id}" ${id===f.category?'selected':''}>${esc(title)}</option>`).join('')}</select></label><p class="muted">Suggested from the question task. Choose the category that describes your mistake.</p>
        <p data-action-status role="status"></p><p class="muted">${c.store.status().cloud?'Revision history synced to your account.':'Revision history is saved on this device.'}</p><p role="status">${esc(c.store.status().warning)}</p></section>`;
      host.querySelectorAll('[data-learning]').forEach(b=>b.onclick=()=>{active=b.dataset.learning;render()});
      const body=host.querySelector('[data-content]');
      if(active==='quick')body.innerHTML=`<details ${String(q.explanation||'').length<600?'open':''}><summary>Original source explanation</summary><p class="original-explanation">${esc(q.explanation||'No original explanation supplied.')}</p>${https(q.source_url)?`<a href="${https(q.source_url)}" target="_blank" rel="noopener noreferrer">Original question source ↗</a>`:''}</details>
        ${isWrong&&p?.images.length?'<div data-quick-gallery></div>':''}
        ${isWrong?`<h4>Why you got it wrong</h4>${f.rationale?`<p>${esc(f.rationale)}</p><small>${f.match.binding?'Verified question note':'From the original source explanation'}</small>`:unavailable('A verified rationale for this exact option is unavailable.')}<h4>Why the correct answer is correct</h4>${f.correctRationale?`<p>${esc(f.correctRationale)}</p><small>${f.match.binding?'Verified question note':'From the original source explanation'}</small>`:unavailable('Use the original source explanation. A separately verified option rationale is unavailable.')}`:''}
        ${f.correction?`<aside class="notice"><strong>Independently verified clinical correction</strong><p>${esc(f.correction.text)}</p><a href="${https(f.correction.source)}" target="_blank" rel="noopener noreferrer">Correction source</a></aside>`:''}
        ${p?`<p class="topic-link">Related topic · ${esc(p.name)}${f.match.basis==='rule'?' · rule-based topic match':''}</p>`:''}${p?.imagingNote?`<aside class="imaging-context"><h4>Imaging context</h4><p>${esc(p.imagingNote)}</p><small>General source-checked teaching note. The original question rationale is shown above.</small>${sources(p)}</aside>`:''}${f.category==='confusion'&&compare.length>1?`<details open><summary>Distinguish these diseases</summary>${comparison(compare,'clues')}</details>`:''}`;
      if(active==='quick'&&host.querySelector('[data-quick-gallery]'))gallery(host.querySelector('[data-quick-gallery]'),p.images.map(id=>D.images.find(i=>i.id===id)).filter(Boolean));
      if(active==='quick')body.querySelector('.compare-category')?.addEventListener('change',e=>body.querySelectorAll('[data-compare-row]').forEach(r=>r.classList.toggle('concept-highlight',r.dataset.compareRow===e.target.value)));
      if(active==='rapid'){body.innerHTML=p?rapid(p):unavailable('Verified rapid review content is not yet available for this topic.');if(p)trackLearning('rapid');}
      if(active==='detail'){
        const rationales=f.match.binding?.rationales||f.originalRationales;
        body.innerHTML=`<h4>Option-by-option review</h4>${q.options.map((o,i)=>`<details><summary>${esc(String.fromCharCode(65+i)+'. '+o)}</summary><p>${esc(rationales[i]||'A verified explanation for this option is unavailable.')}</p></details>`).join('')}
          <h4>Key clinical clue</h4>${f.clue?`<p>${esc(f.clue)}</p>`:unavailable('The specific missed clue has not been independently adjudicated.')}${f.cues.length?`<p>Topic cues present in the stem · ${f.cues.map(esc).join(', ')}</p>`:''}
          <h4>Differential diagnoses</h4>${p?`<p>${p.differentials.map(esc).join(' · ')}</p><h4>Common examination traps</h4><p>${esc(p.trap)}</p>${sources(p)}`:unavailable('Verified differential and trap notes are unavailable.')}<details ${f.category==='confusion'?'open':''}><summary>Compare similar diseases</summary>${comparison(compare,f.category)}</details>`;
        body.querySelector('.compare-category')?.addEventListener('change',e=>body.querySelectorAll('[data-compare-row]').forEach(r=>r.classList.toggle('concept-highlight',r.dataset.compareRow===e.target.value)));
      }
      if(active==='visual'){
        body.innerHTML='<div data-gallery></div>'+(p?`<details><summary>Pathophysiology sequence</summary><p>Illustrative teaching sequence from the linked source.</p><div class="mechanism-player"><ol class="cause-chain">${p.mechanism.map((s,i)=>`<li data-mechanism="${i}" class="${i===0?'mechanism-active':''}">${esc(s)}</li>`).join('')}</ol><p data-stage>${esc(p.mechanism[0])}</p><button data-previous>Previous stage</button><button data-next>Next stage</button><button data-play>Play sequence</button><output data-stage-count>1 / ${p.mechanism.length}</output></div></details><details><summary>Relevant anatomy</summary><p>${esc(p.anatomy)}</p><p>The full 3D anatomy module remains locked pending review.</p></details>`:'');
        gallery(body.querySelector('[data-gallery]'),p?p.images.map(id=>D.images.find(i=>i.id===id)).filter(Boolean):[]);
        let step=0;const change=n=>{step=(step+n+p.mechanism.length)%p.mechanism.length;body.querySelector('[data-stage]').textContent=p.mechanism[step];body.querySelector('[data-stage-count]').textContent=`${step+1} / ${p.mechanism.length}`;body.querySelectorAll('[data-mechanism]').forEach(li=>li.classList.toggle('mechanism-active',Number(li.dataset.mechanism)===step))};
        body.querySelector('[data-next]')?.addEventListener('click',()=>change(1));body.querySelector('[data-previous]')?.addEventListener('click',()=>change(-1));
        body.querySelector('[data-play]')?.addEventListener('click',e=>{if(mechanismTimer){clearInterval(mechanismTimer);mechanismTimer=null;e.target.textContent='Play sequence'}else{mechanismTimer=setInterval(()=>{if(!host.isConnected){clearInterval(mechanismTimer);return}change(1)},3000);e.target.textContent='Pause sequence'}});
      }
      host.querySelector('[data-mistake]').onchange=async e=>{await c.store.add({...event('label'),category:e.target.value});host.querySelector('[data-action-status]').textContent='Mistake category saved.'};
      host.querySelectorAll('[data-reinforce]').forEach(b=>b.onclick=async()=>{
        const actionId=b.dataset.reinforce;
        if(actionId==='card'){await action('flashcard',true);trackLearning('flashcard');}else if(actionId==='save')await action('bookmark',true);else if(actionId==='queue')await action('queue',true);
        else if(['disease','images','anatomy'].includes(actionId)){active=actionId==='disease'?'rapid':'visual';render();if(actionId==='anatomy')host.querySelector('[data-action-status]').textContent=p?`Relevant anatomy — ${p.anatomy}. The reviewed 3D module is not yet available.`:'Verified anatomy links are unavailable.'}
        else {
          const related=R.related(c.questions,f.match.ids,D,c.attempts,[q.id]);const fresh=related.filter(x=>!c.attempts.some(a=>a.question_id===x.id));
          if(fresh.length)c.start(fresh.slice(0,10),'Fresh original questions on the related topic');
          else if(actionId==='again')c.start([q],'Repeat of this original question. No unseen related question was available.');
          else host.querySelector('[data-action-status]').textContent='No unseen original question on this topic is currently available.';
        }
      });
    }
    render();return ()=>{disposed=true;if(mechanismTimer)clearInterval(mechanismTimer)};
  }
  function mountQueue(host,c){
    const state=c.store.state(),events=c.store.events();let category='all';
    const title=id=>R.conceptTitle(id,D);
    function draw(){const list=Object.values(state.concepts).filter(x=>category==='all'||x.category===category).sort((a,b)=>a.due-b.due);
      host.innerHTML=`<section class="card revision-queue"><h2>Personal revision</h2><p>${state.due.length} concepts due · ${Object.keys(state.concepts).length} concepts tracked · ${state.cards.size} flashcards</p><p class="muted">10 minutes → 1 day → 3 days → 7 days → 14 days → 30 days. A new mistake returns the concept to 10 minutes.</p>
      <label>Focus category<select data-category><option value="all">All mistake categories</option>${Object.entries(R.categories).map(([id,label])=>`<option value="${id}" ${category===id?'selected':''}>${esc(label)}</option>`).join('')}</select></label>
      <div class="actions"><button data-due>Review due concepts</button><button data-weak>Practise weak topics</button></div>
      ${list.map(x=>`<details><summary>${esc(title(x.id))} · ${x.due<=Date.now()?'Due now':esc(new Date(x.due).toLocaleString())}</summary><p>${esc(R.categories[x.category])} · ${x.wrong} mistakes · ${x.correct} subsequent correct answers</p>${D.profiles.find(p=>p.id===x.id)?rapid(D.profiles.find(p=>p.id===x.id)):unavailable('A checked disease profile is not linked. This item uses the source answer topic or chapter task group.')}<button data-practice="${esc(x.id)}">Practise this concept</button></details>`).join('')||'<p>No concepts in this category yet.</p>'}
      <h3>Saved flashcards</h3>${[...state.cards].map(id=>{const q=c.questions.find(q=>String(q.id)===id);return q?`<details><summary>${esc(q.stem)}</summary><p>${esc(q.options[q.answer_index])}</p><p>${esc(q.explanation||'No original explanation supplied.')}</p><button data-card-review="${esc(id)}">Test original question</button></details>`:''}).join('')||'<p>No flashcards saved.</p>'}
      <h3>Bookmarked explanations</h3>${[...state.saved].map(id=>{const q=c.questions.find(q=>String(q.id)===id);return q?`<details><summary>${esc(q.stem)}</summary><p>${esc(q.explanation||'No original explanation supplied.')}</p></details>`:''}).join('')||'<p>No explanations bookmarked.</p>'}<p role="status" data-queue-status>${esc(c.store.status().warning)}</p><p class="muted">${c.store.status().cloud?'Synced to your account.':'Saved on this device.'}</p></section>`;
      const practise=ids=>{const qs=R.related(c.questions,ids,D,c.attempts);if(qs.length)c.start(qs.slice(0,10),'Concept revision · unseen original questions first');else host.querySelector('[data-queue-status]').textContent='No linked original questions are available.'};
      host.querySelector('[data-category]').onchange=e=>{category=e.target.value;draw()};host.querySelector('[data-due]').onclick=()=>practise(list.filter(x=>x.due<=Date.now()).map(x=>x.id));host.querySelector('[data-weak]').onclick=()=>practise([...list].sort((a,b)=>b.wrong-a.wrong).map(x=>x.id));
      host.querySelectorAll('[data-practice]').forEach(b=>b.onclick=()=>practise([b.dataset.practice]));host.querySelectorAll('[data-card-review]').forEach(b=>b.onclick=()=>c.start(c.questions.filter(q=>String(q.id)===b.dataset.cardReview),'Original question flashcard review'));
    }draw();
  }
  function mountSheet(host,c){
    if(!c.submitted){host.replaceChildren();return}
    const wrong=c.questions.filter((q,i)=>Number.isInteger(c.answers[i])&&c.answers[i]!==q.answer_index);
    const ids=[...new Set(wrong.flatMap(q=>R.identify(q,D,q.chapter_id).ids))];
    host.innerHTML=`<section class="card revision-sheet"><h2>Your rapid revision sheet</h2><p>${wrong.length} incorrect answers · ${ids.length} concepts</p>${ids.map(id=>{const p=D.profiles.find(p=>p.id===id);return `<details><summary>${esc(R.conceptTitle(id,D))}</summary>${p?rapid(p):unavailable('A verified disease profile is unavailable. Review the original explanations for the questions below.')}<ul>${wrong.filter(q=>R.identify(q,D,q.chapter_id).ids.includes(id)).map(q=>`<li>${esc(q.stem)}<details><summary>Source answer and explanation</summary><p>${esc(q.options[q.answer_index])}</p><p>${esc(q.explanation||'No source explanation supplied.')}</p></details></li>`).join('')}</ul></details>`}).join('')||'<p>No incorrect answers to revise.</p>'}</section>`;
  }
  root.MedRevisionUI={mount,mountQueue,mountSheet,gallery,rapid};
})(window);
