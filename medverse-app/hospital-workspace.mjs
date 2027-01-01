import {cases} from './hospital-cases.mjs';
import {escapeHTML as e,startCase,chooseCase,advanceCase,caseScore} from './study-engine.mjs';
import {recordActivity,newActivityRun} from './activity-store.mjs';
export function mountHospital(host,scope){
  let state=null,current=null,run=null;
  function draw(){
    if(!state){
      host.innerHTML='<p class="notice">Fictional educational cases · Clinical review pending.</p><div class="study-cards">'+
        cases.map(c=>`<button class="card study-choice" data-case="${c.id}"><small>${e(c.department)}</small><strong>${e(c.title)}</strong><span>Start case →</span></button>`).join('')+'</div>';
      host.querySelectorAll('[data-case]').forEach(b=>b.onclick=()=>{current=cases.find(c=>c.id===b.dataset.case);run=newActivityRun();state=startCase(current);draw()});return;
    }
    if(state.complete){
      recordActivity(scope,{kind:'hospital',reference:current.id,run,score:state.first.filter(a=>a.correct).length,total:state.first.length});
      host.innerHTML=`<div class="card"><h2>Case review</h2><p>First-choice scores</p>
        ${Object.entries(caseScore(state)).map(([k,[n,total]])=>`<p>${e(k)} · ${n}/${total}</p>`).join('')}
        <details><summary>Review decisions</summary>${current.steps.map(s=>`<p><strong>${e(s.stage)}</strong> · ${e(s.action)}. ${e(s.reason)}</p>`).join('')}</details>
        <a href="${e(current.source)}" target="_blank" rel="noopener noreferrer">Source ↗</a>
        <div class="actions"><button id="hospital-back">Case list</button><button id="hospital-retry">Repeat case</button></div></div>`;
      host.querySelector('#hospital-back').onclick=()=>{state=null;draw()};
      host.querySelector('#hospital-retry').onclick=()=>{run=newActivityRun();state=startCase(current);draw()};return;
    }
    const s=current.steps[state.index],order=(state.index+cases.indexOf(current))%2?['unsafe','action']:['action','unsafe'];
    host.innerHTML=`<p class="notice">Fictional educational case · Clinical review pending.</p>
      <section class="card"><small>${e(current.department)} · Step ${state.index+1}/${current.steps.length}</small>
      <progress value="${state.index+1}" max="${current.steps.length}"></progress>
      <h2>${e(current.title)}</h2><p>${e(current.story)}</p><h3>${e(s.stage)}</h3>
      <div class="study-options">${order.map(k=>`<button data-choice="${k}" ${state.answered?'disabled':''}>${e(s[k])}</button>`).join('')}</div>
      ${state.answered?`<div role="status" class="notice"><strong>${state.first.at(-1).correct?'Appropriate decision':'Review the consequence'}</strong>
      <p>${e(state.first.at(-1).correct?s.reason:s.consequence)}</p>
      ${state.first.at(-1).correct?'':`<p>Preferred approach: ${e(s.action)}. ${e(s.reason)}</p>`}</div>
      <button id="hospital-next" class="primary">Continue →</button>`:''}
      <button id="hospital-exit">Leave case</button></section>`;
    host.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{state=chooseCase(state,current,b.dataset.choice);draw()});
    if(state.answered)host.querySelector('#hospital-next').onclick=()=>{state=advanceCase(state,current);draw()};
    host.querySelector('#hospital-exit').onclick=()=>{state=null;draw()};
  }
  draw();return ()=>{};
}
