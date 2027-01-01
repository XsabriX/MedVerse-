import {treatmentPlans,evaluateTreatment,treatmentOrder} from './treatment-plans.mjs';
import {escapeHTML as esc} from './study-engine.mjs';
import {recordActivity,newActivityRun} from './activity-store.mjs';
export function mountTreatment(host,scope){
  let plan=treatmentPlans[0],index=0,errors=0,run=newActivityRun();
  const missed=new Set();
  const completed=new Set();
  function show(){
    const finished=index===plan.steps.length,s=plan.steps[index];
    host.innerHTML=`<div class="notice">Development preview · Clinical review pending. Fictional learning cases. Do not use for patient care.</div>
      <label for="treatment-case">Case</label><select id="treatment-case">${treatmentPlans.map(c=>`<option value="${c.id}" ${c===plan?'selected':''}>${esc(c.title)}</option>`).join('')}</select>
      <section class="card"><p>${completed.size} of ${treatmentPlans.length} cases completed this visit</p><h2>${esc(plan.title)}</h2><p>${esc(plan.context)}</p>
      ${finished?`<h3>Case complete</h3><p>${errors} choices to review in this run.</p><button id="case-restart">Restart case</button>`:
        `<p>Decision ${index+1} of ${plan.steps.length}</p><h3>${esc(s.prompt)}</h3>
        <div class="treatment-options">${treatmentOrder(plan,index).map(i=>`<button draggable="true" data-choice="${i}">${esc(s.options[i].label)}</button>`).join('')}</div>
        <div id="patient-drop" class="patient-drop">Choose an option or drag it here</div>
        <div id="treatment-feedback" role="status"></div><button id="case-next" disabled>Continue</button>`}
      <p><a href="${esc(plan.source)}" target="_blank" rel="noopener noreferrer">Clinical reference ↗</a></p></section>`;
    host.querySelector('#treatment-case').onchange=e=>{plan=treatmentPlans.find(c=>c.id===e.target.value);index=0;errors=0;missed.clear();run=newActivityRun();show()};
    if(finished){host.querySelector('#case-restart').onclick=()=>{index=0;errors=0;missed.clear();run=newActivityRun();show()};return}
    const next=host.querySelector('#case-next'),drop=host.querySelector('#patient-drop');let accepted=false;
    function choose(i){
      if(accepted)return;const result=evaluateTreatment(plan,index,i);if(!result)return;
      host.querySelector('#treatment-feedback').innerHTML=`<h3>${result.preferred?'Preferred action':'Review this choice'}</h3><p>${esc(result.reason)}</p>${result.preferred?`<p>${esc(result.next)}</p>`:''}`;
      if(result.preferred){accepted=true;next.disabled=false;host.querySelectorAll('[data-choice]').forEach(b=>b.disabled=true)}else{errors++;missed.add(index)};
    }
    host.querySelectorAll('[data-choice]').forEach(b=>{b.onclick=()=>choose(Number(b.dataset.choice));b.ondragstart=e=>e.dataTransfer.setData('text/plain',b.dataset.choice)});
    drop.ondragover=e=>e.preventDefault();drop.ondrop=e=>{e.preventDefault();const v=e.dataTransfer.getData('text/plain');if(/^\d+$/.test(v))choose(Number(v))};
    next.onclick=()=>{if(!accepted)return;index++;if(index===plan.steps.length){completed.add(plan.id);recordActivity(scope,{kind:'treatment',reference:plan.id,run,score:plan.steps.length-missed.size,total:plan.steps.length})}show()};
  }
  show();return ()=>{};
}
