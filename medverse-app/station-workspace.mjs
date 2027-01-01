import {escapeHTML as e} from './study-engine.mjs';
import {recordActivity,newActivityRun} from './activity-store.mjs';
const stations=[
  {id:'history',type:'OSCE',title:'Breathlessness history',seconds:300,
   prompt:'Take a focused history from a fictional adult reporting breathlessness.',
   source:'https://www.nhs.uk/conditions/shortness-of-breath/',
   items:['Introduce yourself and obtain consent','Ask about onset and severity','Explore associated symptoms','Review relevant history and medicines','Recognise urgent warning signs','Summarise and agree next steps'],
   reference:'A focused history establishes severity, associated symptoms and relevant risks. Escalate urgent warning signs promptly.',
   viva:['What features would make this urgent?','How would you communicate your concerns to the clinical team?']},
  {id:'exam',type:'OSCE',title:'Structured initial assessment',seconds:300,
   prompt:'Describe an initial ABCDE assessment. The application cannot observe a physical examination.',
   source:'https://www.resus.org.uk/library/abcde-approach',
   items:['Call for appropriate help','Assess airway','Assess breathing','Assess circulation','Assess disability','Assess exposure and reassess'],
   reference:'Use a structured ABCDE assessment, address immediate threats and reassess with the team.',
   viva:['Why should you reassess after an intervention?','When would you escalate care?']},
  {id:'cbc',type:'OSPE',title:'Blood count interpretation',seconds:180,
   prompt:'A fictional report shows low haemoglobin and low MCV. Describe the pattern and further assessment.',
   source:'https://medlineplus.gov/lab-tests/complete-blood-count-cbc/',
   items:['Identify low haemoglobin','Recognise microcytosis','Consider iron deficiency among causes','Request relevant further assessment','Use clinical context'],
   reference:'This is a microcytic anaemia pattern. The cause requires clinical context and additional testing.',
   viva:['What other causes of microcytosis would you consider?','How might iron studies help?']},
  {id:'stroke',type:'Viva',title:'Sudden neurological symptoms',seconds:180,
   prompt:'Explain your initial approach to a fictional patient with sudden speech difficulty.',
   source:'https://www.nhs.uk/conditions/stroke/symptoms/',
   items:['Recognise possible stroke','Establish last known well time','Call for urgent assessment','Consider stroke mimics','Describe the specialist pathway'],
   reference:'Sudden speech difficulty can signal stroke. Urgent assessment and the local stroke pathway are important.',
   viva:['Why is the time last known well important?','Why can symptoms that resolve still need urgent assessment?']}
];
const guidance={
  history:['Severe breathlessness, inability to speak normally or signs of instability require urgent assessment.','Use a structured handover describing the situation, background, assessment and requested action.'],
  exam:['Reassessment checks whether an intervention worked and identifies new problems.','Call for help early when a life-threatening problem or deterioration is identified.'],
  cbc:['Consider causes such as iron deficiency, thalassaemia and chronic inflammation in context.','Iron studies can help distinguish iron deficiency from other causes.'],
  stroke:['The time last known well informs urgent specialist assessment and treatment eligibility.','Transient symptoms may represent a TIA and still need urgent assessment.']
};
export {stations};
export function stationResult(station,checked){
  const selected=new Set(checked);
  return {marked:station.items.filter((_,i)=>selected.has(i)).length,total:station.items.length};
}
export function mountStations(host,view='stations',scope){
  let station=null,timer=null,deadline=0,done=false,checks=new Set(),notes='',follow=0,followNotes='',run=null,saved=false;
  function stop(){if(timer)clearInterval(timer);timer=null}
  function list(){
    stop();station=null;
    host.innerHTML=`<p class="notice">Development preview · Self-assessment only. Physical skills cannot be observed here.</p>
      <div class="study-cards">${stations.filter(s=>view==='viva'?s.type==='Viva':s.type!=='Viva').map(s=>`<button class="card study-choice" data-station="${s.id}"><small>${e(s.type)}</small><strong>${e(s.title)}</strong><span>Start timed station →</span></button>`).join('')}</div>`;
    host.querySelectorAll('[data-station]').forEach(b=>b.onclick=()=>{
      station=stations.find(s=>s.id===b.dataset.station);checks=new Set();notes='';followNotes='';follow=0;done=false;saved=false;run=newActivityRun();
      deadline=Date.now()+station.seconds*1000;active();
    });
  }
  function active(){
    host.innerHTML=`<section class="card"><small>${e(station.type)} station · <span id="station-clock"></span></small>
      <h2>${e(station.title)}</h2><p>${e(station.prompt)}</p>
      <label>Your response<textarea id="station-response" rows="5" placeholder="Describe your approach"></textarea></label>
      <div class="actions"><button id="station-finish" class="primary">Finish station</button><button id="station-exit">Return to stations</button></div></section>`;
    host.querySelector('#station-response').oninput=ev=>{notes=ev.target.value};
    host.querySelector('#station-finish').onclick=finish;host.querySelector('#station-exit').onclick=list;
    function tick(){
      if(!host.isConnected){stop();return}
      const left=Math.max(0,Math.ceil((deadline-Date.now())/1000));
      const clock=host.querySelector('#station-clock');if(clock)clock.textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
      if(!left)finish();
    }
    stop();tick();if(!done)timer=setInterval(tick,250);
  }
  function finish(){
    stop();done=true;
    host.innerHTML=`<section class="card"><h2>Station review</h2><p>${e(station.reference)}</p>
      <p>Your response</p><blockquote>${e(notes||'No response recorded.')}</blockquote>
      <h3>Self-marking checklist</h3><p>Tick only actions you described or performed. This score is self-reported.</p>
      ${station.items.map((item,i)=>`<label class="check"><input type="checkbox" data-check="${i}" ${checks.has(i)?'checked':''} ${saved?'disabled':''}> ${e(item)}</label>`).join('')}
      <p id="station-score" role="status"></p><button id="station-save" ${saved?'disabled':''}>${saved?'Result saved':'Save self-marked result'}</button><h3>Viva follow-up</h3><p id="follow-question">${e(station.viva[follow])}</p>
      <label>Follow-up response<textarea id="follow-response" rows="3"></textarea></label>
      <button id="follow-reveal">Reveal guidance</button><p id="follow-guide" hidden></p>
      <button id="follow-next">Next follow-up</button><button id="station-back">Station list</button>
      <p><a href="${e(station.source)}" target="_blank" rel="noopener noreferrer">Reference ↗</a></p></section>`;
    function score(){const r=stationResult(station,checks);host.querySelector('#station-score').textContent=`Self-marked: ${r.marked}/${r.total}`}
    host.querySelectorAll('[data-check]').forEach(b=>b.onchange=()=>{const i=Number(b.dataset.check);b.checked?checks.add(i):checks.delete(i);score()});
    host.querySelector('#station-save').onclick=()=>{saved=true;const r=stationResult(station,checks);recordActivity(scope,{kind:station.type==='Viva'?'viva':'station',reference:station.id,run,score:r.marked,total:r.total});
      host.querySelector('#station-save').textContent='Result saved';host.querySelector('#station-save').disabled=true;host.querySelectorAll('[data-check]').forEach(b=>b.disabled=true)};
    host.querySelector('#follow-response').value=followNotes;
    host.querySelector('#follow-response').oninput=ev=>{followNotes=ev.target.value};
    host.querySelector('#follow-reveal').onclick=()=>{const p=host.querySelector('#follow-guide');p.textContent=guidance[station.id][follow];p.hidden=false};
    host.querySelector('#follow-next').onclick=()=>{follow=(follow+1)%station.viva.length;followNotes='';finish()};
    host.querySelector('#station-back').onclick=list;score();
  }
  list();return stop;
}
