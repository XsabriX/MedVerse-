import {diseases} from './clinical-preview.js';
import {mountTreatment} from './treatment-workspace.mjs';
import {recordActivity,newActivityRun} from './activity-store.mjs';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function schematic(type,stage){
  const fill=['#d3a29a','#b87569','#994e46'][stage];
  const shapes={
    vessel:`<path d="M20 75 Q110 55 200 75 T380 75 L380 145 Q290 125 200 145 T20 145Z" fill="#c08078"/>
      <path d="M20 92 Q110 72 200 92 T380 92 L380 128 Q290 108 200 128 T20 128Z" fill="#f2d8cf"/>
      ${stage?'<ellipse cx="215" cy="100" rx="32" ry="19" fill="#a85d49"/>':''}`,
    airway:`<path d="M155 20 L155 95 Q95 110 65 180 M245 20 L245 95 Q305 110 335 180" fill="none" stroke="${fill}" stroke-width="${34-stage*8}" stroke-linecap="round"/>
      <path d="M155 20 L155 95 Q95 110 65 180 M245 20 L245 95 Q305 110 335 180" fill="none" stroke="#f0d6cc" stroke-width="${15-stage*4}" stroke-linecap="round"/>
      <g fill="${fill}">${[60,90,310,340].map((x,i)=>`<circle cx="${x}" cy="${170+(i%2)*18}" r="18"/>`).join('')}</g>`,
    pump:`<path d="M200 180 C145 143 90 105 110 60 Q140 15 200 55 Q260 15 290 60 C310 105 255 143 200 180Z" fill="${fill}"/>
      <path d="M200 60 Q170 100 200 160 M200 95 L263 87 M200 95 L138 87" fill="none" stroke="#f3d8cb" stroke-width="7"/>`,
    kidney:`<path d="M208 25 C120 5 95 95 130 150 Q170 205 217 167 Q244 145 211 121 Q184 101 220 79 Q252 45 208 25Z" fill="${fill}"/>
      <path d="M215 95 Q245 110 242 190" fill="none" stroke="#e2c5a8" stroke-width="12"/>`,
    glucose:`<rect x="25" y="72" width="350" height="76" rx="38" fill="#d9a29a"/>
      ${Array.from({length:4+stage*5},(_,i)=>`<circle cx="${46+(i*41)%305}" cy="${88+(i*19)%42}" r="5" fill="#925141"/>`).join('')}`,
    blood:`<g fill="${fill}" stroke="#9c554e" stroke-width="3">${[75,145,215,285,345].map((x,i)=>`<ellipse cx="${x}" cy="${85+(i%2)*54}" rx="${27-stage*3}" ry="${15-stage*2}"/>`).join('')}</g>`,
    liver:`<path d="M45 90 Q100 30 245 45 Q350 48 365 85 Q320 158 230 164 Q140 180 45 135Z" fill="${fill}"/>
      ${stage?'<path d="M90 108 Q155 70 215 100 T325 90 M100 140 Q180 110 260 135" stroke="#e7c1a6" stroke-width="7" fill="none"/>':''}`,
    gut:`<path d="M60 50 Q340 50 340 85 T60 120 Q60 160 340 160" stroke="${fill}" stroke-width="${28+stage*4}" stroke-linecap="round" fill="none"/>
      ${stage?'<path d="M220 62 L220 98" stroke="#915044" stroke-width="10"/>':''}`
  };
  const shape=shapes[type]||shapes.vessel;
  return `<svg viewBox="0 0 400 210" role="img" aria-label="Educational schematic, stage ${stage+1}">
    <defs><pattern id="clinical-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#ddd" stroke-width=".5"/></pattern></defs>
    <rect width="400" height="210" fill="#f5f1ed"/><rect width="400" height="210" fill="url(#clinical-grid)"/>
    <g class="schematic-shape">${shape}</g></svg>`;
}
export function mountClinical(host,workspace,scope){
  let timer=null,stage=0,playing=false,selected=diseases[0];
  const recalled=new Set();
  function stop(){if(timer)clearInterval(timer);timer=null;playing=false}
  function draw(){
    host.querySelector('.clinical-figure').innerHTML=schematic(selected.diagram,stage);
    host.querySelector('.stage-text').textContent=selected.stages[stage];
    host.querySelector('.stage-count').textContent=`Stage ${stage+1} of ${selected.stages.length}`;
    host.querySelectorAll('[data-stage]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.stage)===stage)));
    host.querySelector('#clinical-play').textContent=playing?'Pause':'Play';
  }
  function play(){
    if(playing){stop();draw();return}
    if(stage===selected.stages.length-1)stage=0;
    playing=true;draw();timer=setInterval(()=>{
      if(!host.isConnected){stop();return}
      if(stage<selected.stages.length-1)stage++;else stop();draw();
    },3500);
  }
  function disease(){
    stop();stage=0;
    host.innerHTML=`<div class="notice">Development preview · Clinical review pending. Schematics are illustrative.</div>
      <div class="row"><div><label for="disease-search">Find a disease</label><input id="disease-search" type="search" placeholder="Search disease or system"></div>
      <div><label for="disease-system">System</label><select id="disease-system"><option value="">All systems</option>${[...new Set(diseases.map(d=>d.system))].sort().map(s=>`<option>${esc(s)}</option>`).join('')}</select></div></div>
      <label for="disease-select">Disease</label><select id="disease-select">${diseases.map(d=>`<option value="${d.id}" ${d.id===selected.id?'selected':''}>${esc(d.name)}</option>`).join('')}</select>
      <p id="disease-count" role="status">${recalled.size} of ${diseases.length} recall checks completed this visit</p>
      <div class="clinical-layout"><section class="card"><div class="clinical-figure"></div>
      <div class="row"><small class="stage-count"></small><div class="actions"><button id="clinical-play">Play</button><button id="clinical-replay">Replay</button></div></div>
      <div class="actions">${selected.stages.map((_,i)=>`<button data-stage="${i}">${i+1}</button>`).join('')}</div><p class="stage-text" aria-live="polite"></p>
      </section><section class="card clinical-notes"><h2>${esc(selected.name)}</h2>
      ${[['Definition',selected.definition],['Normal physiology',selected.normal],['Clinical features',selected.features],['Investigations',selected.tests],
      ['Management overview',selected.management],['Complications',selected.complications],['Common trap',selected.trap],['Recall hook',selected.hook]].map(([k,v])=>`<h3>${k}</h3><p>${esc(v)}</p>`).join('')}
      <details><summary>Recall checkpoint</summary><p>Explain the mechanism and name one investigation from memory.</p><details><summary>Reveal reference</summary><p>${esc(selected.hook)} ${esc(selected.tests)}</p></details>
      <button id="recall-done" ${recalled.has(selected.id)?'disabled':''}>${recalled.has(selected.id)?'Recall recorded':'Mark recall complete'}</button></details>
      <a href="${esc(selected.source)}" target="_blank" rel="noopener noreferrer">Clinical source ↗</a></section></div>`;
    host.querySelector('#disease-select').onchange=e=>{selected=diseases.find(d=>d.id===e.target.value);disease()};
    function filter(){
      const q=host.querySelector('#disease-search').value.toLowerCase().trim(),system=host.querySelector('#disease-system').value;
      const matches=diseases.filter(d=>(!system||d.system===system)&&(!q||`${d.name} ${d.system}`.toLowerCase().includes(q)));
      const list=host.querySelector('#disease-select');list.innerHTML=matches.length?(matches.some(d=>d.id===selected.id)?'':'<option value="" selected>Choose a disease</option>')+matches.map(d=>`<option value="${d.id}" ${d.id===selected.id?'selected':''}>${esc(d.name)}</option>`).join(''):'<option value="">No matches</option>';
      list.disabled=!matches.length;
    }
    host.querySelector('#disease-search').oninput=filter;
    host.querySelector('#disease-system').onchange=filter;
    host.querySelector('#recall-done').onclick=()=>{recalled.add(selected.id);recordActivity(scope,{kind:'disease',reference:selected.id,run:newActivityRun(),score:1,total:1});host.querySelector('#recall-done').disabled=true;host.querySelector('#recall-done').textContent='Recall recorded';host.querySelector('#disease-count').textContent=`${recalled.size} of ${diseases.length} recall checks completed this visit`};
    host.querySelector('#clinical-play').onclick=play;
    host.querySelector('#clinical-replay').onclick=()=>{stop();stage=0;play()};
    host.querySelectorAll('[data-stage]').forEach(b=>b.onclick=()=>{stop();stage=Number(b.dataset.stage);draw()});
    draw();
  }
  if(workspace==='disease')disease();else return mountTreatment(host,scope);
  return stop;
}
