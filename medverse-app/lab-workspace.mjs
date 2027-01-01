import {labCases,heartRate} from './lab-data.mjs';
import {escapeHTML as e} from './study-engine.mjs';
import {recordActivity,newActivityRun} from './activity-store.mjs';
export function mountLabs(host,scope){
  let imageURL=null,points=[],drag=null,zoom=1,pan=[0,0],mark=null;
  const release=()=>{if(imageURL)URL.revokeObjectURL(imageURL);imageURL=null};
  function tabs(active){
    host.innerHTML=`<p class="notice">Development preview · Synthetic teaching data. Clinical review pending.</p>
      <div class="actions lab-tabs">${['ECG','Clinical tests','Radiology','Pathology'].map(t=>`<button data-tab="${t}" aria-pressed="${active===t}">${t}</button>`).join('')}</div><div id="lab-body"></div>`;
    host.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{release();points=[];zoom=1;pan=[0,0];mark=null;tabs(b.dataset.tab)});
    const body=host.querySelector('#lab-body');
    if(active==='ECG')ecg(body);else if(active==='Clinical tests')clinical(body);else images(body,active);
  }
  function ecg(body){
    // A mathematical teaching waveform, deliberately labelled synthetic.
    const rr=.8,scale=125,baseline=95;
    const wave=Array.from({length:625},(_,x)=>{
      const t=(x/scale)%rr;
      const g=(mu,s,a)=>a*Math.exp(-((t-mu)**2)/(2*s*s));
      return `${x},${baseline-g(.12,.025,7)+g(.22,.012,12)-g(.25,.009,58)+g(.28,.012,16)-g(.47,.055,14)}`;
    }).join(' ');
    body.innerHTML=`<section class="card"><h2>ECG measurement practice</h2>
      <p>Mathematical waveform · 25 mm/s equivalent · 5 seconds across the strip. Click two adjacent R peaks.</p>
      <svg id="ecg-strip" viewBox="0 0 625 170" role="img" aria-label="Synthetic regular ECG teaching waveform">
      <defs><pattern id="ecg-small" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M5 0H0V5" fill="none" stroke="#e9b8b8" stroke-width=".5"/></pattern>
      <pattern id="ecg-large" width="25" height="25" patternUnits="userSpaceOnUse"><rect width="25" height="25" fill="url(#ecg-small)"/><path d="M25 0H0V25" fill="none" stroke="#cf8080" stroke-width="1"/></pattern></defs>
      <rect width="625" height="170" fill="#fff5f5"/><rect width="625" height="170" fill="url(#ecg-large)"/>
      <polyline points="${wave}" stroke="#222" stroke-width="2" fill="none"/><g id="ecg-marks"></g></svg>
      <p id="ecg-result" role="status">Select two points on the strip.</p>
      <div class="actions"><button id="ecg-reset">Reset measurements</button><button id="ecg-reveal">Reveal rhythm explanation</button></div>
      <p id="ecg-explain" hidden>Regular synthetic rhythm at 75 beats/min. Rate = 60 ÷ R-R interval in seconds. This is a measurement exercise, not a clinical ECG.</p>
      <a href="https://www.nhlbi.nih.gov/health/heart-tests" target="_blank" rel="noopener noreferrer">ECG reference ↗</a></section>`;
    body.insertAdjacentHTML('beforeend','<section class="card"><label>Estimated R–R interval (seconds)<input id="rr-input" type="number" min="0.01" step="0.01"></label><button id="rr-check">Check estimate</button><p id="rr-feedback" role="status"></p></section>');
    const run=newActivityRun();body.querySelector('#rr-check').onclick=()=>{
      const n=Number(body.querySelector('#rr-input').value);if(!Number.isFinite(n)||n<=0){body.querySelector('#rr-feedback').textContent='Enter a positive interval.';return}
      const correct=Math.abs(n-rr)<=0.05;body.querySelector('#rr-feedback').textContent=correct?'Within 0.05 s of the reference.':'Reference interval is 0.80 s.';
      recordActivity(scope,{kind:'diagnostics',reference:'ecg-rr',run,score:Number(correct),total:1});body.querySelector('#rr-check').disabled=true;
    };
    const svg=body.querySelector('svg'),marks=body.querySelector('#ecg-marks'),result=body.querySelector('#ecg-result');
    function refresh(){
      marks.innerHTML=points.map(x=>`<path d="M${x} 0V170" stroke="#1265bd" stroke-width="2"/>`).join('');
      result.textContent=points.length===2?`R–R estimate: ${(Math.abs(points[1]-points[0])/scale).toFixed(2)} s · ${Math.round(heartRate(Math.abs(points[1]-points[0])/scale)||0)} beats/min`:'Select two points on the strip.';
    }
    svg.onclick=ev=>{const p=svg.createSVGPoint();p.x=ev.clientX;p.y=ev.clientY;const x=p.matrixTransform(svg.getScreenCTM().inverse()).x;
      if(points.length===2)points=[];points.push(Math.max(0,Math.min(625,x)));refresh()};
    body.querySelector('#ecg-reset').onclick=()=>{points=[];refresh()};
    body.querySelector('#ecg-reveal').onclick=()=>{const p=body.querySelector('#ecg-explain');p.hidden=!p.hidden};
  }
  function clinical(body){
    let c=labCases[0];
    function show(){
      const other=labCases[(labCases.indexOf(c)+1)%labCases.length];
      const run=newActivityRun();let answered=false;
      body.innerHTML=`<section class="card"><label for="lab-select">Investigation</label>
        <select id="lab-select">${labCases.map(x=>`<option ${x===c?'selected':''}>${e(x.type)}</option>`).join('')}</select>
        <h2>Interpret the findings</h2><p>${e(c.findings)}</p>
        <div class="study-options">${[c,other].sort((a,b)=>a.id-b.id).map(x=>`<button data-answer="${x.id}">${e(x.interpretation)}</button>`).join('')}</div>
        <div id="lab-feedback" role="status"></div><a href="${e(c.source)}" target="_blank" rel="noopener noreferrer">Reference ↗</a></section>`;
      body.querySelector('#lab-select').onchange=ev=>{c=labCases.find(x=>x.type===ev.target.value);show()};
      body.querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>{
        if(!answered){answered=true;recordActivity(scope,{kind:'diagnostics',reference:'lab-'+c.id,run,score:Number(Number(b.dataset.answer)===c.id),total:1})}
        body.querySelector('#lab-feedback').innerHTML=`<div class="notice"><strong>${Number(b.dataset.answer)===c.id?'Appropriate interpretation':'Review the pattern'}</strong><p>${e(c.interpretation)}. ${e(c.reason)}</p></div>`;
      });
    }show();
  }
  function images(body,kind){
    const modalities=kind==='Radiology'?['X-ray','CT','MRI','Ultrasound']:['Histology','Blood smear','Gross specimen'];
    body.innerHTML=`<section class="card"><h2>${kind} image viewer</h2>
      <p>Open an image you are authorized to use. Images stay in this browser session. No clinical images are bundled.</p>
      <label>Modality<select id="modality">${modalities.map(m=>`<option>${m}</option>`).join('')}</select></label>
      <label>Image<input id="local-image" type="file" accept="image/png,image/jpeg,image/webp"></label>
      <label>Source and license<input id="image-credit" placeholder="Source URL and permission or license"></label>
      <div class="image-stage" tabindex="0"><img id="clinical-image" alt="User-provided teaching image" hidden><span id="image-placeholder">No image loaded</span><i id="image-mark" hidden></i></div>
      <div class="actions"><button id="zoom-in">Zoom in</button><button id="zoom-out">Zoom out</button><button id="image-reset">Reset view</button><button id="mark-mode">Annotate</button></div>
      <p>Drag to pan. Enable annotation and click the image to mark a finding.</p>
      <label>Your interpretation<textarea id="image-notes" rows="3"></textarea></label>
      <label>Reference interpretation (optional)<textarea id="image-reference" rows="3"></textarea></label>
      <button id="reveal-image">Reveal supplied reference</button><p id="image-feedback" role="status"></p></section>`;
    const stage=body.querySelector('.image-stage'),img=body.querySelector('img'),dot=body.querySelector('#image-mark');
    let annotating=false;
    function update(){img.style.transform=`translate(${pan[0]}px,${pan[1]}px) scale(${zoom})`;
      dot.hidden=!mark;if(mark){dot.style.left=mark[0]+'px';dot.style.top=mark[1]+'px'}}
    body.querySelector('#local-image').onchange=ev=>{
      const f=ev.target.files[0];if(!f)return;
      if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>20*1024*1024){body.querySelector('#image-feedback').textContent='Choose a PNG, JPEG or WebP under 20 MB.';return}
      release();imageURL=URL.createObjectURL(f);img.src=imageURL;img.hidden=false;body.querySelector('#image-placeholder').hidden=true;
      zoom=1;pan=[0,0];mark=null;update();
    };
    body.querySelector('#zoom-in').onclick=()=>{zoom=Math.min(4,zoom*1.25);update()};
    body.querySelector('#zoom-out').onclick=()=>{zoom=Math.max(.5,zoom/1.25);update()};
    body.querySelector('#image-reset').onclick=()=>{zoom=1;pan=[0,0];mark=null;update()};
    body.querySelector('#mark-mode').onclick=ev=>{annotating=!annotating;ev.target.setAttribute('aria-pressed',String(annotating))};
    stage.onpointerdown=ev=>{if(img.hidden)return;const r=stage.getBoundingClientRect();
      if(annotating){mark=[ev.clientX-r.left,ev.clientY-r.top];annotating=false;body.querySelector('#mark-mode').setAttribute('aria-pressed','false');update();return}
      drag=[ev.clientX,ev.clientY,...pan];stage.setPointerCapture(ev.pointerId)};
    stage.onpointermove=ev=>{if(!drag)return;pan=[drag[2]+ev.clientX-drag[0],drag[3]+ev.clientY-drag[1]];mark=null;update()};
    stage.onpointerup=stage.onpointercancel=()=>{drag=null};
    body.querySelector('#reveal-image').onclick=()=>{body.querySelector('#image-feedback').textContent=body.querySelector('#image-reference').value.trim()||'No reference interpretation was supplied.'};
  }
  tabs('ECG');return release;
}
