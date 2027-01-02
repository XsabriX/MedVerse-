import {adapter,inspectImport,validateProposal,kinds,canDecide} from './content-cms.mjs';
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const json=x=>e(JSON.stringify(x,null,2));
const entry=(p,role,user)=>`<details class="cms-entry"><summary>${e(p.kind)} · ${e(p.target||'New original')} · ${e(p.status)}</summary>
  <p>Reference · ${e(p.source)}</p><p>Rights · ${e(p.permission)}</p>
  <h4>Original snapshot</h4><pre>${json(p.original)}</pre>
  <h4>Proposed change</h4><pre>${json(p.proposal)}</pre>
  ${canDecide(role,user,p)?`<label>Independent review note<textarea data-note rows="2" maxlength="2000"></textarea></label>
  <div class="cms-actions"><button data-decision="approved" data-id="${e(p.id)}">Approve for staging</button>
  <button data-decision="rejected" data-id="${e(p.id)}">Reject proposal</button></div>`:
  `<p>${p.status==='pending'?'Awaiting independent review.':e(p.review_note)}</p>`}</details>`;

function adminPanels(){
 return `<details class="card"><summary>Update an explanation or chapter</summary>
 <p>Choose the original question. Its answer key stays fixed.</p>
 <label>Find by stem or ID<input type="search" data-search placeholder="Search available questions"></label>
 <label>Original question<select data-question></select></label><p data-current></p>
 <label>Change<select data-edit><option value="explanation">Explanation</option><option value="chapter">Chapter ID</option></select></label>
 <label>Suggested value<textarea rows="4" data-value></textarea></label>
 <label>Source URL<input data-ref type="url"></label><label>Content rights or permission<input data-right maxlength="500"></label>
 <button data-suggest>Submit for independent review</button></details>
 <details class="card"><summary>Import original questions</summary>
 <p>Check a JSON array against available questions and the latest review queue. Each row needs a stem, options, zero-based answer_index, explanation and HTTPS source_url. Stage up to 25 at a time.</p>
 <input data-import aria-label="Question file" type="file" accept="application/json">
 <label>Content rights or permission<input data-rights maxlength="500"></label>
 <button data-check>Check duplicates and completeness</button><p data-import-status></p>
 <button data-stage-import disabled>Stage checked originals</button></details>
 <details class="card"><summary>Propose an image, disease or workspace change</summary>
 <p>Include the image author, URL, licence and licence URL in image proposals. Workspace proposals require clinical review and test evidence.</p>
 <label>Content type<select data-kind>${kinds.filter(x=>['image','disease','workspace'].includes(x)).map(k=>`<option>${k}</option>`).join('')}</select></label>
 <label>Target ID<input data-target maxlength="160"></label>
 <label>Original JSON<textarea data-original rows="3">{}</textarea></label>
 <label>Proposed JSON<textarea data-proposal rows="4"></textarea></label>
 <label>Source URL<input data-source type="url"></label><label>Permission<input data-permission maxlength="500"></label>
 <button data-stage>Submit proposal</button></details>
 <details class="card"><summary>Student access review</summary>
 <p>Record a recommendation. This does not change anyone’s access. Keep private student information out of the note.</p>
 <label>Student user ID<input data-student></label><label>Reason<input data-reason maxlength="500"></label>
 <label class="check"><input data-enabled type="checkbox" checked> Access recommended</label><button data-flag>Save recommendation</button></details>`;
}

// The RPC checks the authenticated identity and role on every operation.
export async function mountContentAdmin(host,db,questions=[],user){
 let disposed=false,busy=false;
 const active=()=>!disposed&&host.isConnected!==false;
 const call=adapter(db),q=s=>host.querySelector(s),val=s=>q(s).value.trim();
 const status=text=>{if(active()&&q('[data-status]'))q('[data-status]').textContent=text};
 const dispose=()=>{disposed=true};
 try {
   const caps=await call('capabilities');
   if(!active())return dispose;
   if(!user||!['administrator','clinical_reviewer'].includes(caps?.role)||caps.publishing_enabled!==false)throw Error('Protected administration is locked.');
   const admin=caps.role==='administrator';
   async function draw(){
     const data=await call('overview');
     if(!active())return;
     if(!Array.isArray(data?.proposals)||!Array.isArray(data?.audit))throw Error('The review queue is unavailable.');
     const proposals=data.proposals;
     host.innerHTML=`<div class="row"><span class="pill">${admin?'Administrator':'Clinical reviewer'}</span><button data-refresh>Refresh queue</button></div>
     <div class="notice">Changes stay in review. Approval cannot publish questions, unlock clinical modules or change student access.</div>
     <p data-status role="status"></p>
     <section class="card"><h2>Review queue</h2><p class="muted">${proposals.filter(p=>p.status==='pending').length} pending among the latest ${proposals.length} proposals</p>
     ${proposals.map(p=>entry(p,caps.role,user)).join('')||'<p>There are no proposals to review.</p>'}</section>
     ${admin?adminPanels():''}
     <details class="card"><summary>Recent activity</summary>${data.audit.map(a=>`<p>${e(a.action)} · ${e(a.target)} · ${e(a.at)}</p>`).join('')||'<p>No recorded changes.</p>'}</details>`;
     async function save(action,items){
       if(busy||!active())return;
       busy=true;let completed=0;
       try{
         for(const item of items){
           if(!active())return;
           if(action==='stage'){const error=validateProposal(item);if(error)throw Error(error)}
           const result=await call(action,item);
           if(result?.ok!==true||result.publishing_enabled!==false)throw Error('Check the queue before retrying.');
           completed++;
         }
         if(active())await draw();
         status('Saved for review. Live content is unchanged.');
       }catch(err){status((completed?completed+' already saved. Refresh the queue. ':'')+err.message)}
       finally{busy=false}
     }
     q('[data-refresh]').onclick=()=>{if(!busy)draw().catch(err=>status(err.message))};
     host.querySelectorAll('[data-decision]').forEach(b=>b.onclick=()=>{
       const note=b.closest('details').querySelector('[data-note]').value.trim();
       if(!note)return status('Add a review note first.');
       save('review',[{id:b.dataset.id,status:b.dataset.decision,note}]);
     });
     if(!admin)return;
     const current=()=>questions.find(x=>String(x.id)===val('[data-question]'));
     function selectQuestion(){
       const row=current(),kind=val('[data-edit]');
       q('[data-current]').textContent=row?row.stem+' · Original key '+String.fromCharCode(65+row.answer_index):'No matching original.';
       q('[data-value]').value=row?(kind==='explanation'?row.explanation:row.chapter_id):'';
       q('[data-suggest]').disabled=!row;
     }
     function search(){
       const term=val('[data-search]').toLowerCase();
       q('[data-question]').innerHTML=questions.filter(x=>(x.id+' '+x.stem).toLowerCase().includes(term)).slice(0,30)
         .map(x=>`<option value="${e(x.id)}">${e(x.stem.slice(0,92))}</option>`).join('');
       selectQuestion();
     }
     q('[data-search]').oninput=search;
     q('[data-question]').onchange=q('[data-edit]').onchange=selectQuestion;
     search();
     q('[data-suggest]').onclick=()=>{
       const row=current(),kind=val('[data-edit]'),key=kind==='chapter'?'chapter_id':'explanation',value=val('[data-value]');
       if(!row||!value||value===String(row[key]))return status('Choose an original and enter a change.');
       if(kind==='chapter'&&!questions.some(x=>String(x.chapter_id)===value))return status('Use an existing chapter ID.');
       save('stage',[{kind,target:String(row.id),original:{[key]:row[key],answer_index:row.answer_index},proposal:{[key]:value},source:val('[data-ref]'),permission:val('[data-right]')}]);
     };
     let staged=[],generation=0;
     const reset=()=>{generation++;staged=[];q('[data-stage-import]').disabled=true;q('[data-import-status]').textContent=''};
     q('[data-import]').onchange=reset;
     q('[data-check]').onclick=async()=>{
       reset();const token=generation;
       try{
         const f=q('[data-import]').files[0];
         if(!f||f.size>10*1024*1024)throw Error('Choose a JSON file up to 10 MB.');
         const rows=JSON.parse(await f.text());
         if(!active()||token!==generation)return;
         const existing=proposals.filter(p=>p.kind==='question'&&p.status!=='rejected').map(p=>p.proposal);
         const result=inspectImport(rows,[...questions,...existing]);
         staged=result.valid.slice(0,25);
         q('[data-import-status]').textContent=`${result.received} rows · ${result.valid.length} complete new originals · ${result.issues.length} duplicates or incomplete rows. Next batch contains ${staged.length}.`;
         q('[data-stage-import]').disabled=!staged.length;
       }catch(err){status(err.message)}
     };
     q('[data-stage-import]').onclick=()=>{
       const permission=val('[data-rights]');
       if(!permission||!staged.length)return status('Check the file and record content permission first.');
       if(busy)return;
       const batch=staged.map(row=>({kind:'question',target:String(row.id||''),source:row.source_url,permission,original:{new:true},proposal:row}));
       reset();save('stage',batch);
     };
     q('[data-stage]').onclick=()=>{
       try{
         const target=val('[data-target]');if(!target)return status('Enter the target ID.');
         save('stage',[{kind:val('[data-kind]'),target,original:JSON.parse(val('[data-original]')),proposal:JSON.parse(val('[data-proposal]')),source:val('[data-source]'),permission:val('[data-permission]')}]);
       }catch{status('Enter valid JSON objects for the original and proposal.')}
     };
     q('[data-flag]').onclick=()=>{
       const user_id=val('[data-student]'),reason=val('[data-reason]');
       if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(user_id)||!reason)return status('Enter a valid student ID and reason.');
       save('student_flag',[{user_id,reason,enabled:q('[data-enabled]').checked}]);
     };
   }
   await draw();
 }catch(err){if(active())host.textContent=err.message}
 return dispose;
}
