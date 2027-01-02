/* MedVerse study workspace. Questions and accounts come from Supabase. */
'use strict';
const A = window.MedArena;
const sessionKey = () => 'medverse-session-v1:' + session.user.id;
const uuid = () => crypto.randomUUID();
let busy = false, reviewIndex = 0;
let anatomyDispose=null,anatomyRequest=0,clinicalDispose=null;
let revisionStore=null,revisionUser=null,revisionDispose=null;
function resetArena(){
  anatomyRequest++;busy=false;reviewIndex=0;
  for(const dialog of document.querySelectorAll('dialog.revision-lightbox'))dialog.remove();
  for(const dispose of [revisionDispose,clinicalDispose,anatomyDispose]){
    try{dispose?.()}catch{/* Always clear account state. */}
  }
  revisionDispose=clinicalDispose=anatomyDispose=revisionUser=revisionStore=null;
}
async function initialiseRevision(){
  if(!window.MedRevision)return;
  const epoch=accountEpoch,uid=session.user.id;
  if(revisionUser!==uid||!revisionStore){
    const store=await window.MedRevision.createStore(uid,localStorage,db,cfg.revisionSync===true).init();
    if(epoch!==accountEpoch)return;
    revisionUser=uid;revisionStore=store;
  }
  await revisionStore.addMany(attempts.map(a=>{const q=questions.find(q=>q.id===a.question_id);if(!q||!Number.isInteger(a.selected_answer))return null;return {id:'answer:'+a.id,kind:'answer',question:String(q.id),concepts:window.MedRevision.identify(q,window.MedRevisionData,q.chapter_id).ids,category:window.MedRevision.classify(q,a.selected_answer,window.MedRevisionData),correct:a.selected_answer===q.answer_index,at:Date.parse(a.attempted_at)||Date.now()}}).filter(Boolean));
}
function showSmartStudy(selected){
 content().innerHTML='<div id="smart-study-host"></div>';
 clinicalDispose=window.MedStudyUI.mount(byId('smart-study-host'),selected,{user:session.user.id,profile,bookmarks,examSessions,questions,chapters,attempts,subjects,revision:revisionStore,start:startReinforcement});
}
function showRevision(){
  content().innerHTML='<div class="eyebrow">Your study space</div><h1>Personal revision</h1><div id="revision-host"></div>';
  if(revisionStore)window.MedRevisionUI.mountQueue(byId('revision-host'),{store:revisionStore,questions,attempts,start:startReinforcement});
}
function startReinforcement(qs,message){
  if(busy||!qs.length)return;
  if(quiz&&!quiz.submitted&&quiz.mode==='exam')return;
  const now=Date.now();quiz={qs,index:0,answers:qs.map(()=>null),attemptIds:qs.map(uuid),sessionId:uuid(),subject:'all',seconds:qs.map(()=>0),flags:[],started:now,qStarted:now,deadline:null,mode:'tutor',submitted:false};
  saveDraft();view='quiz';render();toast(message);
}
const previewNav=[['disease','◉','Disease laboratory'],['treatment','✚','Treatment arena'],['hospital','▥','Virtual hospital'],['labs','⌁','Diagnostics'],['stations','◷','OSPE / OSCE'],['viva','◷','Viva examiner'],['library','▤','Medical library'],['tutor','◇','Structured tutor'],['maps','◇','Mind maps'],['rooms','♧','Study rooms'],['progress','☆','Progression'],['admin','⚙','Administration']];
const byId = id => document.getElementById(id);
const bind = (id, fn) => { if (byId(id)) byId(id).onclick = fn; };
const content = () => byId('content');
const dayKey = (d = new Date()) => [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
function statsFor(qs = questions) {
  const ids = new Set(qs.map(q => q.id)), map = new Map(qs.map(q => [q.id,q]));
  const a = attempts.filter(x => ids.has(x.question_id));
  const unique = new Set(a.map(x => x.question_id)).size;
  const correct = a.filter(x => x.selected_answer === map.get(x.question_id)?.answer_index).length;
  return { total: qs.length, unique, attempts: a.length, correct,
    accuracy: a.length ? Math.round(correct*100/a.length) : null,
    coverage: qs.length ? Math.round(unique*100/qs.length) : 0 };
}
function saveDraft() {
  if (!quiz || !session || quiz.submitted) return;
  const { qs, ...rest } = quiz;
  try { sessionStorage.setItem(sessionKey(), JSON.stringify({ ...rest, version:1, userId:session.user.id, ids:qs.map(q=>q.id) })); }
  catch { toast('Session recovery is unavailable in this browser.'); }
}
function readDraft() {
  if (!session) return null;
  try {
    const s = JSON.parse(sessionStorage.getItem(sessionKey()) || 'null'), map=qmap();
    if (!A.validSession(s, session.user.id, new Set(map.keys()))) return null;
    if (!s.answers.every((a,i)=>a===null || (Number.isInteger(a) && a>=0 && a<map.get(s.ids[i]).options.length))) return null;
    return { ...s, qs:s.ids.map(id=>map.get(id)) };
  } catch { return null; }
}
function clearDraft() { if (session) try { sessionStorage.removeItem(sessionKey()); } catch {} }
function render() {
  if (!session || !profile || profile.id!==session.user.id) return;
  if(revisionDispose){revisionDispose();revisionDispose=null}
  anatomyRequest++;if(anatomyDispose){anatomyDispose();anatomyDispose=null}
  if(clinicalDispose){clinicalDispose();clinicalDispose=null}
  const collapsed = localStorage.getItem('mv-sidebar') === 'collapsed';
  root.innerHTML = `<div class="shell ${collapsed?'collapsed':''}">
    <aside class="side"><div class="sidebrand">${brand}<button id="collapse" aria-label="Toggle sidebar">☰</button></div>
    <div class="eyebrow">Workspace</div>
    ${[['home','◫','MCQ Arena'],['setup','◎','New session'],['stats','↗','Performance'],['revision','↻','Personal revision'],['study','+','Smart Study Engine'],['encyclopedia','+','Disease index'],['learning','+','Learning progression'],...(cfg.accountSettings===false?[]:[['account','+','Account settings']]),...(cmsRole&&cfg.preview!==true?[['admin','+','Administration']]:[]),...(cfg.preview===true?[['anatomy','◇','Anatomy explorer'],...previewNav]:[])].map(([v,icon,label])=>`<button title="${label}" data-view="${v}" class="${view===v||(v==='setup'&&view==='quiz')?'active':''}"><span aria-hidden="true">${icon}</span><span class="navlabel">${label}</span></button>`).join('')}
    <div class="eyebrow">Planned workspaces</div>
    ${locks.filter(x=>!(x==='Administration'&&cmsRole)&&!(cfg.preview===true&&(x==='Anatomy explorer'||x==='AI tutor'||previewNav.some(n=>n[2]===x)))).map(x=>`<div class="locked"><span>${esc(x)}</span><small>Locked</small></div>`).join('')}</aside>
    <main class="main"><header class="top"><div><div class="eyebrow">MedVerse / Study space</div><strong>${esc(profile.full_name)} · ${yr(profile.academic_year)}</strong></div>
    <div class="actions"><button id="theme">◐ Theme</button><button id="logout">Log out</button></div></header><section id="content"></section></main></div>`;
  root.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>navigate(b.dataset.view));
  bind('collapse',()=>{localStorage.setItem('mv-sidebar',collapsed?'expanded':'collapsed');render()});
  bind('theme',theme); bind('logout',logout);
  if(view==='home') home(); else if(view==='setup') setup(); else if(view==='stats') stats(); else if(view==='revision')showRevision(); else if(['study','encyclopedia','learning','account'].includes(view))showSmartStudy(view);
  else if(view==='quiz') showQuestion(); else if(view==='results') results(); else if(cfg.preview===true&&view==='anatomy')showAnatomy();
  else if(cfg.preview===true&&['disease','treatment'].includes(view))showClinical(view);
  else if(cfg.preview===true&&view==='hospital')showHospital();
  else if(cfg.preview===true&&view==='labs')showLabs();
  else if(cfg.preview===true&&['stations','viva'].includes(view))showStations(view);
  else if(cfg.preview===true&&['library','tutor','maps'].includes(view))showLibrary(view);
  else if(view==='admin'&&cmsRole&&cfg.cmsStaging===true)showCommunity(view);
  else if(cfg.preview===true&&['rooms','progress','admin'].includes(view))showCommunity(view);
}
async function showCommunity(view){
  if(view==='admin'&&cfg.cmsStaging===true){content().innerHTML='<h1>Content administration</h1><div id="cms-host"></div>';const host=byId('cms-host');try{const m=await import('./admin-content-workspace.mjs');if(host.isConnected){const dispose=await m.mountContentAdmin(host,db,questions,session.user.id);if(host.isConnected)clinicalDispose=dispose;else dispose()}}catch{host.textContent='Protected administration is unavailable and remains locked.'}return;}

  const title={rooms:'Study rooms',progress:'Study progression',admin:'Administration'}[view];
  content().innerHTML='<div class="eyebrow">Study workspace</div><h1>'+title+'</h1><div id="community-host"></div>';
  const host=byId('community-host');
  try{const m=await import('./community-workspace.mjs');if(host.isConnected)clinicalDispose=m.mountCommunity(host,view,questions,session.user.id)}
  catch(e){if(host.isConnected)host.textContent='The sandbox could not load. '+err(e)}
}
async function showLibrary(view){
  const title={library:'Medical library',tutor:'Structured tutor',maps:'Mind maps'}[view];
  content().innerHTML='<div class="eyebrow">Learning workspace</div><h1>'+title+'</h1><div id="library-host"></div>';
  const host=byId('library-host');
  try{const m=await import('./library-workspace.mjs');if(!host.isConnected)return;
    const dispose=await m.mountLibrary(host,view,session.user.id);if(host.isConnected)clinicalDispose=dispose;else dispose();
  }catch(e){if(host.isConnected)host.textContent='The library preview could not load. '+err(e)}
}
async function showStations(view){
  content().innerHTML='<div class="eyebrow">Practical examination</div><h1>'+(view==='viva'?'Viva examiner':'OSCE / OSPE stations')+'</h1><div id="stations-host"></div>';
  const host=byId('stations-host');
  try{const m=await import('./station-workspace.mjs');if(host.isConnected)clinicalDispose=m.mountStations(host,view,session.user.id)}
  catch(e){if(host.isConnected)host.textContent='The station preview could not load. '+err(e)}
}
async function showLabs(){
  content().innerHTML='<div class="eyebrow">Diagnostic workspace</div><h1>Diagnostic laboratory</h1><div id="labs-host"></div>';
  const host=byId('labs-host');
  try{const m=await import('./lab-workspace.mjs');if(host.isConnected)clinicalDispose=m.mountLabs(host,session.user.id)}
  catch(e){if(host.isConnected)host.textContent='The laboratory preview could not load. '+err(e)}
}
async function showHospital(){
  content().innerHTML='<div class="eyebrow">Clinical simulation</div><h1>Virtual hospital</h1><div id="hospital-host"></div>';
  const host=byId('hospital-host');
  try{const m=await import('./hospital-workspace.mjs');if(host.isConnected)clinicalDispose=m.mountHospital(host,session.user.id)}
  catch(e){if(host.isConnected)host.textContent='The hospital preview could not load. '+err(e)}
}
async function showClinical(workspace){
  content().innerHTML='<div class="eyebrow">Clinical workspace</div><h1>'+(workspace==='disease'?'Disease laboratory':'Treatment arena')+'</h1><div id="clinical-host"></div>';
  const host=byId('clinical-host');
  try{
    const module=await import('./clinical-workspaces.js');
    if(!host.isConnected)return;
    clinicalDispose=module.mountClinical(host,workspace,session.user.id);
  }catch(e){if(host.isConnected)host.textContent='The preview could not load. '+err(e)}
}
async function showAnatomy(){
  const request=anatomyRequest;
  content().innerHTML='<div class="eyebrow">Anatomy workspace</div><h1>3D anatomy explorer</h1><div id="anatomy-host"><p class="muted">Opening the explorer…</p></div>';
  const host=byId('anatomy-host');
  try{
    const module=await import('./anatomy-viewer.js');
    if(request!==anatomyRequest||!host.isConnected)return;
    const dispose=await module.mountAnatomy(host);
    if(request!==anatomyRequest){dispose();return}
    anatomyDispose=dispose;
  }catch(e){if(host.isConnected)host.textContent='The anatomy explorer could not load. '+err(e)}
}
function navigate(v) {
  if (busy) return;
  if (view==='quiz' && quiz && !quiz.submitted && !confirm('Leave this session? You can resume it from the dashboard.')) return;
  if (view==='quiz' && quiz && !quiz.submitted) saveDraft();
  quiz=null; view=v; render();
}
function stat(label,value) { return `<div class="card stat"><small>${esc(label)}</small><strong>${esc(value)}</strong></div>`; }
function streak() {
  const days=new Set(attempts.filter(x=>x.attempted_at).map(x=>dayKey(new Date(x.attempted_at))));
  const d=new Date(); if(!days.has(dayKey(d))) d.setDate(d.getDate()-1);
  let n=0; while(days.has(dayKey(d))){n++;d.setDate(d.getDate()-1)} return n;
}
function home() {
  const m=statsFor(), draft=readDraft();
  content().innerHTML=`<div class="eyebrow">Your study space / MCQs</div><h1>MCQ Arena</h1>
    <div class="hero"><div><div class="eyebrow">Question bank</div><h2>${m.total.toLocaleString()} questions</h2>
    <p>${chapters.length} chapters · ${m.unique} questions attempted</p><button id="start">Start a session →</button></div>
    <div class="ring" style="--coverage:${m.coverage}%"><strong>${m.coverage}%</strong><small>Covered</small></div></div>
    ${draft&&!draft.submitted?'<div class="notice row"><span>You have an unfinished session.</span><button id="resume">Resume session</button><button id="discard">Discard</button></div>':''}
    <div class="grid stats">${stat('Accuracy',m.accuracy===null?'—':m.accuracy+'%')}${stat('Total XP',m.correct*10)}${stat('Day streak',streak())}${stat('Bookmarks',bookmarks.length)}</div>
    <h2>Quick practice</h2><div class="grid quick">
    ${[['wrong','Mistakes'],['saved','Bookmarks'],['weak','Weak chapters'],['unseen','Unseen'],['due','Due for review']].map(([mode,label])=>`<button class="card quickbtn" data-mode="${mode}">${label} <span>↗</span></button>`).join('')}</div>
    <h2>Practice by chapter</h2><p class="muted">Choose a chapter to configure your session.</p>
    <div class="grid chapters">${chapters.filter(c=>questions.some(q=>q.chapter_id===c.id)).map(c=>{
      const s=statsFor(questions.filter(q=>q.chapter_id===c.id));
      return `<button class="card subject" data-chapter="${esc(c.id)}"><span class="eyebrow">${esc(subjects[c.subject_id-1]||'Unclassified')}</span><h3>${esc(c.name)}</h3>
      <div class="progress"><i style="width:${s.coverage}%"></i></div><footer>${s.unique} / ${s.total} covered <span>↗</span></footer></button>`;
    }).join('')}</div>`;
  bind('start',()=>navigate('setup'));
  bind('resume',()=>{quiz=draft;quiz.qStarted=Date.now();view='quiz';render()});
  bind('discard',()=>{if(confirm('Discard this unfinished session? Saved attempts remain.')){clearDraft();home()}});
  content().querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{view='setup';render();byId('mode').value=b.dataset.mode});
  content().querySelectorAll('[data-chapter]').forEach(b=>b.onclick=()=>{const c=chapters.find(x=>x.id===b.dataset.chapter);view='setup';render();byId('subject').value=String(c.subject_id);updateChapters();byId('chapter').value=c.id});
}
function setup() {
  content().innerHTML=`<div class="eyebrow">MCQ Arena / Setup</div><h1>New session</h1>
    <form id="setup" class="card setup">
    <label for="subject">Examination paper</label><select id="subject"><option value="all">All papers</option>
    ${subjects.map((s,i)=>`<option value="${i+1}">${s}</option>`).join('')}</select>
    <label for="chapter">Chapter</label><select id="chapter"></select>
    <label for="mode">Question selection</label><select id="mode">
    ${[['all','All questions'],['unseen','Unseen'],['wrong','Latest mistakes'],['saved','Bookmarks'],['weak','Weak chapters'],['due','Spaced review'],['visual','Verified image questions'],['daily','Daily challenge']].map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</select>
    <label for="length">Session length</label><select id="length">${[10,20,40,50,100,'All'].map(n=>`<option>${n}</option>`).join('')}</select>
    <label for="format">Answer format</label><select id="format"><option value="tutor">Tutor · feedback after each answer</option><option value="exam">Exam practice · feedback on submission</option></select>
    <label class="check"><input id="timed" type="checkbox"> Timed session</label>
    <label for="search">Search stems</label><input id="search" placeholder="Optional search">
    <p class="muted">Exam practice hides feedback in the interface. This is self-study, not a secure assessment.</p>
    <button class="primary" type="submit" id="begin">Start session →</button><p id="message" class="message" role="status"></p></form>`;
  byId('subject').onchange=updateChapters;updateChapters();
  byId('setup').onsubmit=e=>{e.preventDefault();startSession()};
}
function updateChapters() {
  const s=byId('subject').value;
  byId('chapter').innerHTML='<option value="all">All chapters</option>'+chapters.filter(c=>s==='all'||String(c.subject_id)===s).map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
}
async function startSession() {
  const epoch=accountEpoch;
  if(busy)return;
  if(readDraft() && !readDraft().submitted && !confirm('Replace your unfinished session? Saved attempts remain.')) return;
  busy=true;byId('begin').disabled=true;
  try {
    const mode=byId('mode').value;
    const weak=chapters.filter(c=>{const m=statsFor(questions.filter(q=>q.chapter_id===c.id));return m.accuracy!==null&&m.accuracy<70}).map(c=>c.id);
    let visualIds=[];
    if(mode==='visual') visualIds=(await rows('question_images',q=>q.eq('verified',true))).map(x=>x.question_id);
    if(epoch!==accountEpoch)return;
    let qs=A.selectQuestions(questions,{subject:byId('subject').value,chapter:byId('chapter').value,mode:mode==='daily'?'all':mode,search:byId('search').value},
      {attempts,bookmarks,visualIds,weakChapterIds:weak,subjectOf:sid});
    if(mode==='due'&&revisionStore){
      const ids=revisionStore.state().due.map(x=>x.id);
      const filtered=A.selectQuestions(questions,{subject:byId('subject').value,chapter:byId('chapter').value,mode:'all',search:byId('search').value},{subjectOf:sid});
      qs=window.MedRevision.related(filtered,ids,window.MedRevisionData,attempts);
    }
    qs=mode==='daily'?A.seededShuffle(qs,dayKey()+'|'+byId('subject').value+'|'+byId('chapter').value):mode==='due'?qs:A.shuffle(qs);
    const n=byId('length').value;if(n!=='All')qs=qs.slice(0,Number(n));
    if(!qs.length){msg('No approved questions match these filters.');return}
    const now=Date.now();
    quiz={qs,index:0,answers:qs.map(()=>null),attemptIds:qs.map(uuid),sessionId:uuid(),subject:byId('subject').value,seconds:qs.map(()=>0),flags:[],started:now,qStarted:now,
      deadline:byId('timed').checked?now+qs.length*90000:null,mode:byId('format').value,submitted:false};
    saveDraft();view='quiz';busy=false;render();
  } catch(e){if(epoch===accountEpoch)msg(err(e))} finally{if(epoch===accountEpoch){busy=false;if(byId('begin'))byId('begin').disabled=false}}
}
function accountTime() {
  if(!quiz||quiz.submitted)return;
  const now=Date.now();quiz.seconds[quiz.index]+=Math.max(0,Math.round((now-quiz.qStarted)/1000));quiz.qStarted=now;
}
function showQuestion() {
  if(!quiz)return;
  if(revisionDispose){revisionDispose();revisionDispose=null}
  const q=quiz.qs[quiz.index], a=quiz.answers[quiz.index], reveal=quiz.submitted||(quiz.mode==='tutor'&&a!==null);
  const saved=bookmarks.some(b=>b.question_id===q.id), flagged=quiz.flags.includes(quiz.index);
  content().innerHTML=`<div class="question"><div class="row"><span class="pill">${esc(chapter(q)?.name||'Unclassified')}</span>
    <span>${quiz.index+1} / ${quiz.qs.length}</span><div class="actions"><button id="flag">${flagged?'⚑ Flagged':'⚐ Flag'}</button><button id="mark">${saved?'★ Bookmarked':'☆ Bookmark'}</button></div></div>
    <div class="progress"><i style="width:${100*quiz.answers.filter(Number.isInteger).length/quiz.qs.length}%"></i></div>
    <p id="timer" class="muted" role="timer"></p>${quiz.submitFailed?'<div class="notice"><p>Submission failed. Your answers remain in this session.</p><button id="retry-submit">Retry submission</button></div>':''}<div class="card"><div class="eyebrow">Original question</div><h2 class="stem">${esc(q.stem)}</h2>
    ${q.options.map((o,i)=>`<button class="option ${reveal&&i===q.answer_index?'good':reveal&&a===i?'bad':a===i?'selected':''}" data-option="${i}" aria-pressed="${a===i}" ${reveal||busy?'disabled':''}><span class="letter">${String.fromCharCode(65+i)}</span><span>${esc(o)}</span></button>`).join('')}
    ${reveal?explanation(q,a):'<p class="muted">Select an answer. Use A–E or 1–5 on a keyboard.</p>'}
    </div><div class="row quiznav"><button id="prev" ${quiz.index===0?'disabled':''}>← Previous</button><button id="next">${quiz.index===quiz.qs.length-1?(quiz.submitted?'Results':'Finish session'):'Next →'}</button></div>
    <div class="card"><div class="eyebrow">Question navigation</div><div class="numbergrid">
    ${quiz.qs.map((_,i)=>`<button data-index="${i}" class="${i===quiz.index?'current':''} ${quiz.answers[i]!==null?'answered':''}" aria-label="Question ${i+1}${quiz.flags.includes(i)?', flagged':''}">${i+1}${quiz.flags.includes(i)?' ⚑':''}</button>`).join('')}</div></div></div>`;
  bind('flag',()=>{if(busy)return;quiz.flags=flagged?quiz.flags.filter(i=>i!==quiz.index):[...quiz.flags,quiz.index];saveDraft();showQuestion()});
  bind('retry-submit',()=>finish());
  bind('mark',()=>toggleMark(q.id));bind('prev',()=>goTo(quiz.index-1));
  bind('next',()=>quiz.index===quiz.qs.length-1?(quiz.submitted?(view='results',render()):finish()):goTo(quiz.index+1));
  content().querySelectorAll('[data-index]').forEach(b=>b.onclick=()=>goTo(Number(b.dataset.index)));
  content().querySelectorAll('[data-option]').forEach(b=>b.onclick=()=>answer(Number(b.dataset.option)));
  if(reveal)mountExplanation(q,a);
  tick();
}
function explanation(q,a) { return '<div id="advanced-explanation"></div>'; }
function mountExplanation(q,a){
  if(revisionDispose)revisionDispose();
  const host=byId('advanced-explanation');if(!host||!revisionStore)return;
  revisionDispose=window.MedRevisionUI.mount(host,{user:session.user.id,question:q,answer:a,mode:quiz.mode,submitted:quiz.submitted,store:revisionStore,questions,attempts,start:startReinforcement});
  // Existing verified, attributed database images can supplement the curated catalogue.
  db.from('question_images').select('*').eq('question_id',q.id).eq('verified',true).limit(3).then(({data,error})=>{
    if(error||!host.isConnected||!data?.length)return;
    const images=data.filter(i=>i.license&&i.attribution&&safeURL(i.source_url)&&safeURL(i.image_url)&&safeURL(i.license_url)).map(i=>({verified:true,url:i.image_url,source:i.source_url,author:i.attribution,license:i.license,licenseUrl:i.license_url,caption:i.caption,annotation:i.identification_clue,modality:i.modality,labels:[],changes:i.changes||'Source image'}));
    if(images.length){const gallery=document.createElement('details');gallery.innerHTML='<summary>Verified question images</summary><div></div>';host.append(gallery);window.MedRevisionUI.gallery(gallery.querySelector('div'),images)}
  }).catch(()=>{});
}
function goTo(i) {
  if(busy||!quiz||i<0||i>=quiz.qs.length)return;
  accountTime();quiz.index=i;quiz.qStarted=Date.now();saveDraft();showQuestion();
}
async function persistAnswers(indices) {
  const epoch=accountEpoch,uid=session.user.id, records=indices.map(i=>({id:quiz.attemptIds[i],user_id:uid,question_id:quiz.qs[i].id,
    selected_answer:quiz.answers[i],time_seconds:quiz.seconds[i]}));
  if(!records.length)return;
  const data=await A.insertOnce(db,'attempts',records,['user_id','question_id','selected_answer']);
  if(epoch!==accountEpoch)return;
  if(cfg.preview===true){
    try{
      const {localService}=await import('./study-service.mjs');
      const reward=localService(sessionStorage.getItem('mv-sandbox-persona')||'student-a',questions);
      for(const r of records)await reward('progress:record',{question:r.question_id,answer:r.selected_answer});
    }catch{/* Local sandbox rewards must not interrupt saving an attempt. */}
  }
  if(epoch!==accountEpoch)return;
  for(const row of data||[]) {const at=attempts.findIndex(a=>a.id===row.id);if(at<0)attempts.push(row);else attempts[at]=row}
  if(revisionStore)await initialiseRevision();
}
async function answer(i) {
  const epoch=accountEpoch;
  if(busy||!quiz||quiz.submitted)return;
  if(A.remainingSeconds(quiz.deadline)===0){await finish();return}
  const q=quiz.qs[quiz.index], ix=quiz.index;
  if(i<0||i>=q.options.length||(quiz.mode==='tutor'&&quiz.answers[ix]!==null))return;
  accountTime();quiz.answers[ix]=i;busy=true;
  try {
    if(quiz.mode==='tutor')await persistAnswers([ix]);
    if(epoch===accountEpoch)saveDraft();
  } catch(e){if(epoch!==accountEpoch)return;quiz.answers[ix]=null;toast('Answer could not be saved: '+err(e))}
  finally{if(epoch===accountEpoch){busy=false;showQuestion()}}
}
async function toggleMark(id) {
  const epoch=accountEpoch;
  if(busy)return;busy=true;
  try {
    const saved=bookmarks.some(b=>b.question_id===id);
    const r=saved?await db.from('bookmarks').delete().eq('user_id',session.user.id).eq('question_id',id):
      await db.from('bookmarks').insert({user_id:session.user.id,question_id:id}).select().single();
    if(epoch!==accountEpoch)return;
    if(r.error)throw r.error;
    if(saved)bookmarks=bookmarks.filter(b=>b.question_id!==id);else bookmarks.push(r.data);
  }catch(e){if(epoch===accountEpoch)toast(err(e))}finally{if(epoch===accountEpoch){busy=false;if(view==='quiz')showQuestion()}}
}
async function finish() {
  const epoch=accountEpoch;
  if(busy||!quiz||quiz.submitted)return;
  const unanswered=quiz.answers.filter(a=>a===null).length;
  const expired=A.remainingSeconds(quiz.deadline)===0;
  if(unanswered&&!expired&&!confirm(`Finish with ${unanswered} unanswered questions?`))return;
  accountTime();busy=true;
  try {
    if(quiz.mode==='exam')await persistAnswers(quiz.answers.flatMap((a,i)=>a===null?[]:[i]));
    if(epoch!==accountEpoch)return;
    const score=A.summarize(quiz.answers,quiz.qs);
    quiz.sessionId=quiz.sessionId||uuid();
    const summary={id:quiz.sessionId,user_id:session.user.id,subject_id:quiz.subject&&quiz.subject!=='all'?Number(quiz.subject):null,
      total_questions:score.total,correct_answers:score.correct,
      time_seconds:Math.max(0,Math.round((Math.min(Date.now(),quiz.deadline||Infinity)-quiz.started)/1000)),
      completed_at:new Date().toISOString()};
    const [saved]=await A.insertOnce(db,'exam_sessions',[summary],['user_id','subject_id','total_questions','correct_answers']);
    if(epoch!==accountEpoch)return;
    const existing=examSessions.findIndex(x=>x.id===summary.id);
    if(existing<0)examSessions.push(saved);else examSessions[existing]=saved;
    quiz.submitted=true;clearDraft();view='results';reviewIndex=0;render();
  }catch(e){if(epoch!==accountEpoch)return;quiz.submitFailed=true;toast('Submission could not be saved. Retry: '+err(e));saveDraft()}
  finally{if(epoch===accountEpoch){busy=false;if(quiz?.submitFailed&&view==='quiz')showQuestion()}}
}
function results() {
  const m=A.summarize(quiz.answers,quiz.qs);
  content().innerHTML=`<div class="eyebrow">Session report</div><h1>Session completed</h1>
    <div class="grid stats">${stat('Score',m.accuracy+'%')}${stat('Correct',m.correct)}${stat('Answered',m.answered)}${stat('Total',m.total)}</div>
    <div class="actions"><button id="review">Review answers</button><button id="again" class="primary">New session</button><button id="dashboard">Dashboard</button></div>`;
  const sheet=document.createElement('div');content().append(sheet);window.MedRevisionUI.mountSheet(sheet,{submitted:quiz.submitted,questions:quiz.qs,answers:quiz.answers});
  bind('review',()=>{quiz.index=0;view='quiz';render()});bind('again',()=>navigate('setup'));bind('dashboard',()=>navigate('home'));
}
function stats() {
  const m=statsFor(), recent=attempts.filter(a=>a.attempted_at).sort((a,b)=>Date.parse(b.attempted_at)-Date.parse(a.attempted_at));
  const week=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return {day:dayKey(d),label:d.toLocaleDateString(undefined,{weekday:'short'})}});
  content().innerHTML=`<div class="eyebrow">Personal analytics</div><h1>Performance</h1>
    <div class="grid stats">${stat('Attempts',m.attempts)}${stat('Unique attempted',m.unique)}${stat('Accuracy',m.accuracy===null?'—':m.accuracy+'%')}${stat('Average answer time',m.attempts?Math.round(attempts.reduce((n,a)=>n+(a.time_seconds||0),0)/m.attempts)+' sec':'—')}</div>
    <div id="goal-panel" class="card"></div><div id="calendar-panel" class="card calendar-panel"></div>
    <h2>Session history</h2><div class="card">${[...examSessions].sort((a,b)=>Date.parse(b.completed_at)-Date.parse(a.completed_at)).slice(0,50)
      .map(s=>`<div class="metric"><strong>${esc(s.subject_id?subjects[s.subject_id-1]||'Unclassified':'Mixed papers')}</strong>
      <small> · ${esc(new Date(s.completed_at).toLocaleDateString())} · ${s.correct_answers}/${s.total_questions} · ${s.time_seconds}s</small></div>`).join('')||'<p>No completed sessions yet.</p>'}</div>
    <div class="card"><h2>Last 7 days</h2><div class="week">${week.map(d=>{const n=recent.filter(a=>dayKey(new Date(a.attempted_at))===d.day).length;return `<div><strong>${n}</strong><span style="height:${Math.min(120,n*8)}px"></span><small>${d.label}</small></div>`}).join('')}</div></div>
    <h2>By examination paper</h2><div class="card">${subjects.map((s,i)=>{const x=statsFor(questions.filter(q=>sid(q)===i+1));return `<div class="metric"><div class="row"><strong>${s}</strong><small>${x.unique}/${x.total} covered · ${x.accuracy===null?'No attempts':x.accuracy+'% accuracy'}</small></div><div class="progress"><i style="width:${x.coverage}%"></i></div></div>`}).join('')}</div>
    <h2>Chapter performance</h2><div class="card">${chapters.map(c=>{const x=statsFor(questions.filter(q=>q.chapter_id===c.id));return `<div class="metric row"><strong>${esc(c.name)}</strong><small>${x.unique}/${x.total} covered · ${x.accuracy===null?'No attempts':x.accuracy+'%'}</small></div>`}).join('')}</div>`;
  renderGoal();calendarMonth=new Date(new Date().getFullYear(),new Date().getMonth(),1);renderCalendar();
}
let calendarMonth;
const goalKey=()=> 'medverse-daily-goal:'+session.user.id;
function goalValue(){const n=Number(localStorage.getItem(goalKey()));return Number.isInteger(n)&&n>=1&&n<=500?n:20}
function renderGoal(){
  const panel=byId('goal-panel');if(!panel)return;
  const goal=goalValue(),today=attempts.filter(a=>a.attempted_at&&dayKey(new Date(a.attempted_at))===dayKey()).length;
  panel.innerHTML=`<h2>Daily goal</h2><p class="muted">${today} of ${goal} answers today</p>
    <div class="progress"><i style="width:${Math.min(100,today*100/goal)}%"></i></div>
    <form id="goal-form" class="row"><label for="goal">Daily answer target</label><input id="goal" type="number" min="1" max="500" required value="${goal}" style="width:100px"><button>Save goal</button></form><small>Goal is stored on this device.</small>`;
  byId('goal-form').onsubmit=e=>{e.preventDefault();const n=Number(byId('goal').value);if(Number.isInteger(n)&&n>=1&&n<=500){localStorage.setItem(goalKey(),String(n));renderGoal();toast('Daily goal saved.')}};
}
function renderCalendar(){
  const panel=byId('calendar-panel');if(!panel)return;
  const y=calendarMonth.getFullYear(),m=calendarMonth.getMonth(),days=new Date(y,m+1,0).getDate(),first=new Date(y,m,1).getDay();
  const counts=new Map();for(const a of attempts)if(a.attempted_at){const k=dayKey(new Date(a.attempted_at));counts.set(k,(counts.get(k)||0)+1)}
  panel.innerHTML=`<div class="row"><h2>${calendarMonth.toLocaleDateString(undefined,{month:'long',year:'numeric'})}</h2>
    <div class="actions"><button id="month-prev" aria-label="Previous month">←</button><button id="month-next" aria-label="Next month">→</button></div></div>
    <div class="calendar-grid">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=>`<small>${d}</small>`).join('')}
    ${'<span></span>'.repeat(first)}${Array.from({length:days},(_,i)=>{
      const key=dayKey(new Date(y,m,i+1)),n=counts.get(key)||0;
      return `<button class="${n?'activity':''}" data-day="${key}" aria-label="${key}, ${n} answers">${i+1}<small>${n?n+' ans':''}</small></button>`;
    }).join('')}</div><p class="muted" id="day-detail">Select a day to inspect activity.</p>`;
  bind('month-prev',()=>{calendarMonth=new Date(y,m-1,1);renderCalendar()});
  bind('month-next',()=>{calendarMonth=new Date(y,m+1,1);renderCalendar()});
  panel.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>{byId('day-detail').textContent=b.dataset.day+' · '+(counts.get(b.dataset.day)||0)+' answers'});
}
function tick() {
  if(view!=='quiz'||!quiz||quiz.submitted||!quiz.deadline)return;
  const n=A.remainingSeconds(quiz.deadline), el=byId('timer');
  if(el)el.textContent='Time remaining '+Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
  if(n===0&&!busy&&!quiz.submitFailed)finish();
}
setInterval(tick,1000);
document.addEventListener('keydown',e=>{
  if(view!=='quiz'||!quiz||busy||e.repeat||e.ctrlKey||e.metaKey||e.altKey||/INPUT|SELECT|TEXTAREA|BUTTON/.test(document.activeElement?.tagName))return;
  const k=e.key.toLowerCase();if(/^[a-e]$/.test(k))answer(k.charCodeAt(0)-97);else if(/^[1-5]$/.test(k))answer(Number(k)-1);
});
