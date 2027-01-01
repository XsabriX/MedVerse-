import {escapeHTML as e} from './study-engine.mjs';
import {localService,personas} from './study-service.mjs';
import {progression} from './progression.mjs';
import {readActivity,summarizeActivity} from './activity-store.mjs';
import {releaseReadiness} from './release-readiness.mjs';
export function mountCommunity(host,view,questions,scope){
  let actor=sessionStorage.getItem('mv-sandbox-persona')||'student-a',room=null,disposed=false;
  if(!personas.some(p=>p.id===actor))actor='student-a';
  const service=()=>localService(actor,questions);
  async function call(action,args={}){
    const r=await service()(action,args);if(r.error)throw Error(r.error);return r;
  }
  function header(){
    host.innerHTML=`<p class="notice">Local sandbox only · Personas and data are simulated in this browser. Do not enter personal or patient information.</p>
      <label>Sandbox identity<select id="sandbox-actor">${personas.map(p=>`<option value="${p.id}" ${p.id===actor?'selected':''}>${e(p.name)}</option>`).join('')}</select></label>
      <p id="community-error" role="status"></p><div id="community-body"></div>`;
    host.querySelector('#sandbox-actor').onchange=ev=>{actor=ev.target.value;sessionStorage.setItem('mv-sandbox-persona',actor);room=null;draw()};
  }
  const body=()=>host.querySelector('#community-body');
  const error=err=>{if(!disposed){const n=host.querySelector('#community-error');if(n)n.textContent=err.message}};
  async function run(action,args={},after=draw){
    try{await call(action,args);if(!disposed)await after()}catch(err){error(err)}
  }
  async function rooms(){
    const [list,friends,blocks]=await Promise.all([call('list'),call('friends'),call('blocked')]);
    if(disposed)return;
    if(room){await roomView();return}
    body().innerHTML=`<div class="card"><h2>Study rooms</h2>
      ${list.rooms.map(r=>`<button data-room="${e(r.id)}">${e(r.title)} ${r.owner?'· Owner':''}</button>`).join('')||'<p>No rooms yet.</p>'}
      <label>Room title<input id="room-title" maxlength="80"></label><label>Room alias<input id="room-alias" maxlength="40"></label>
      <button id="room-create">Create room</button><label>Invitation code<input id="room-code"></label><button id="room-join">Join room</button></div>
      <div class="card"><h2>Friends</h2>${friends.friends.map(f=>`<p>${e(f.id)} · ${e(f.status)}
        ${f.incoming&&f.status==='pending'?`<button data-accept="${e(f.id)}">Accept</button><button data-decline="${e(f.id)}">Decline</button>`:''}</p>`).join('')||'<p>No friend requests.</p>'}
      <h3>Blocked identities</h3>${blocks.targets.map(id=>`<p>${e(id)} <button data-unblock="${e(id)}">Unblock</button></p>`).join('')||'<p>None.</p>'}</div>`;
    const q=s=>body().querySelector(s);
    body().querySelectorAll('[data-room]').forEach(b=>b.onclick=()=>{room=b.dataset.room;draw()});
    q('#room-create').onclick=async()=>{
      try{const r=await call('create',{title:q('#room-title').value,alias:q('#room-alias').value});room=r.id;draw()}catch(err){error(err)}};
    q('#room-join').onclick=async()=>{
      try{const r=await call('join',{code:q('#room-code').value,alias:q('#room-alias').value});room=r.id;draw()}catch(err){error(err)}};
    for(const [attr,action] of [['accept','friend_accept'],['decline','friend_decline'],['unblock','unblock']])
      body().querySelectorAll('[data-'+attr+']').forEach(b=>b.onclick=()=>run(action,{target:b.dataset[attr]}));
  }
  async function roomView(){
    const r=await call('snapshot',{room});if(disposed)return;
    const z=r.quiz;
    body().innerHTML=`<section class="card"><div class="actions"><button id="room-list">Room list</button><button id="room-refresh">Refresh</button></div>
      <h2>${e(r.title)}</h2><p>Goal · ${e(r.goal||'No goal set')}</p><p>Meeting · ${r.scheduled_at?e(new Date(r.scheduled_at).toLocaleString()):'Not scheduled'}</p>
      ${r.owner?`<p>Invitation code · <code>${e(r.code)}</code></p><label>Group goal<input id="room-goal" maxlength="300"></label>
      <button id="save-goal">Save goal</button><label>Meeting time<input id="room-time" type="datetime-local"></label><button id="save-time">Save schedule</button>`:
      '<button id="room-leave">Leave room</button>'}
      <h3>Members</h3>${r.members.map(m=>`<div class="metric"><strong>${e(m.alias)}</strong>
        ${m.id!==actor?`<button data-friend="${e(m.id)}">Friend request</button><button data-block="${e(m.id)}">Block</button>
        <button data-report="${e(m.id)}">Report</button>`:''}</div>`).join('')}
      <h3>Discussion</h3>${r.notes.map(n=>`<p><strong>${e(n.alias)}</strong> · ${e(n.body)}
        ${r.owner?`<button data-hide="${e(n.id)}">Hide</button>`:''}</p>`).join('')||'<p>No notes yet.</p>'}
      <label>Message<textarea id="room-note" maxlength="2000" rows="3"></textarea></label><button id="post-note">Post note</button></section>
      <section class="card"><h3>Group quiz</h3>
      ${z?`<p>${e(z.stem)}</p><p>${z.closed?'Closed':'Ends '+e(new Date(z.ends_at).toLocaleTimeString())}</p>
      ${z.closed?`<p>Result · ${z.result===null?'No response':z.result?'Correct':'Incorrect'}</p>`:z.answered?'<p>Answer saved. Refresh after closing for your result.</p>':
      `<div class="study-options">${z.options.map((o,i)=>`<button data-quiz="${i}">${e(o)}</button>`).join('')}</div>`}
      ${r.owner&&!z.closed?'<button id="quiz-close">Close quiz</button>':''}`:'<p>No quiz started.</p>'}
      ${r.owner?'<button id="quiz-start">Start two-minute quiz</button>':''}</section>`;
    const q=s=>body().querySelector(s);
    q('#room-list').onclick=()=>{room=null;draw()};q('#room-refresh').onclick=draw;
    if(r.owner){
      q('#save-goal').onclick=()=>run('goal',{room,goal:q('#room-goal').value});
      q('#save-time').onclick=()=>{const v=q('#room-time').value;run('schedule',{room,time:v?new Date(v).toISOString():null})};
      q('#quiz-start').onclick=()=>run('quiz_start',{room});
      if(q('#quiz-close'))q('#quiz-close').onclick=()=>run('quiz_close',{room});
    }else q('#room-leave').onclick=()=>run('leave',{room},()=>{room=null;draw()});
    q('#post-note').onclick=()=>run('post',{room,body:q('#room-note').value});
    for(const [attr,action] of [['friend','friend_request'],['block','block'],['hide','remove_note']])
      body().querySelectorAll('[data-'+attr+']').forEach(b=>b.onclick=()=>run(action,attr==='hide'?{room,note:b.dataset.hide}:{room,target:b.dataset[attr]}));
    body().querySelectorAll('[data-report]').forEach(b=>b.onclick=()=>{
      const area=document.createElement('div');area.innerHTML='<label>Reason<textarea maxlength="500" rows="2"></textarea></label><button>Submit report</button>';
      b.after(area);area.querySelector('button').onclick=()=>run('report',{room,target:b.dataset.report,reason:area.querySelector('textarea').value});
    });
    body().querySelectorAll('[data-quiz]').forEach(b=>b.onclick=()=>run('quiz_answer',{room,selected:Number(b.dataset.quiz)}));
  }
  async function progress(){
    const s=await call('progress:summary'),p=progression(s);if(disposed)return;
    const key='mv-sandbox-cosmetic:'+actor,unlocked=p.level>=1;
    body().innerHTML=`<section class="card"><h2>${e(p.rank)}</h2><p>Educational rank · Level ${p.level+1}</p>
      <p>${p.xp} XP · ${s.unique} unique questions · ${s.correct} correct</p>
      <p>${p.next===null?'Highest rank reached':p.next+' XP for next rank'}</p>
      <h3>Daily mission</h3><p>${s.today}/5 new questions today (UTC)</p>
      <h3>Weekly challenge</h3><p>${s.week}/20 new questions this week</p>
      <h3>Badges</h3><p>${e(p.badges.join(' · ')||'No badges yet')}</p>
      <label><input id="cosmetic" type="checkbox" ${localStorage.getItem(key)==='on'?'checked':''} ${unlocked?'':'disabled'}> Unlock study frame</label>
      <p>Ranks are study milestones and do not represent professional qualifications.</p></section>`;
    const box=body().querySelector('#cosmetic');box.onchange=()=>{localStorage.setItem(key,box.checked?'on':'off');host.classList.toggle('study-frame',box.checked)};
    const rows=readActivity(scope);body().insertAdjacentHTML('beforeend',`<section class="card"><h2>Local study activity</h2>
      <p>Preview activities for the signed-in workspace. Self-marked and recall entries are separate from MCQ XP.</p>
      ${summarizeActivity(rows).map(r=>`<p>${e(r.kind)} · ${r.sessions} sessions · ${r.score}/${r.total} checks</p>`).join('')}
      <details><summary>Recent activity</summary>${rows.slice(0,20).map(r=>`<p>${e(r.kind)} · ${e(r.reference)} · ${r.score}/${r.total} · ${e(new Date(r.at).toLocaleDateString())}</p>`).join('')||'<p>No activity recorded.</p>'}</details></section>`);
    host.classList.toggle('study-frame',unlocked&&localStorage.getItem(key)==='on');
  }
  async function admin(){
    const a=await call('admin:overview');if(disposed)return;
    body().innerHTML=`<section class="card"><h2>Administration sandbox</h2>
      <h3>Feature controls</h3>${Object.entries(a.features).map(([k,v])=>`<label><input type="checkbox" data-feature="${e(k)}" ${v?'checked':''}> ${e(k)}</label>`).join('')}
      <h3>Workspace access</h3>${a.students.map(s=>`<label><input type="checkbox" data-access="${e(s.id)}" ${s.enabled?'checked':''} ${s.id===actor?'disabled':''}> ${e(s.name)}</label>`).join('')}
      <h3>Reports</h3>${a.reports.map(r=>`<p>${e(r.reason)} <button data-resolve="${e(r.id)}">Resolve</button></p>`).join('')||'<p>No pending reports.</p>'}
      <h3>Stage content for review</h3><label>Type<select id="review-kind"><option>question</option><option>image</option></select></label>
      <label>Original JSON<textarea id="review-original" rows="2" placeholder='{"stem":"..."}'></textarea></label>
      <label>Proposed JSON<textarea id="review-proposal" rows="2"></textarea></label>
      <label>Source<input id="review-source"></label><label>License or permission<input id="review-license"></label>
      <button id="stage-review">Stage review</button>
      <h3>Review queue</h3>${a.reviews.map(r=>`<details><summary>${e(r.kind)} · ${e(r.status)}</summary>
      <pre>${e(JSON.stringify({original:r.original,proposal:r.proposal,source:r.source,license:r.license},null,2))}</pre>
      ${r.status==='pending'?`<button data-approve="${e(r.id)}">Approve</button><button data-reject="${e(r.id)}">Reject</button>`:''}</details>`).join('')||'<p>No reviews.</p>'}
      <h3>Audit log</h3>${a.audit.map(x=>`<p>${e(x.action)} · ${e(x.created_at)}</p>`).join('')||'<p>No actions recorded.</p>'}</section>`;
    body().insertAdjacentHTML('beforeend',`<section class="card"><h2>Release readiness</h2><p>Local review checklist. Production remains locked until independent review and staging verification.</p>
      ${releaseReadiness.map(r=>`<details><summary>${e(r.name)} · ${e(r.status)}</summary><p>${e(r.requirement)}</p></details>`).join('')}</section>`);
    const q=s=>body().querySelector(s);
    body().querySelectorAll('[data-feature]').forEach(b=>b.onchange=()=>run('admin:feature',{target:b.dataset.feature,enabled:b.checked}));
    body().querySelectorAll('[data-access]').forEach(b=>b.onchange=()=>run('admin:access',{target:b.dataset.access,enabled:b.checked}));
    body().querySelectorAll('[data-resolve]').forEach(b=>b.onclick=()=>run('admin:resolve_report',{target:b.dataset.resolve}));
    for(const [attr,status] of [['approve','approved'],['reject','rejected']])
      body().querySelectorAll('[data-'+attr+']').forEach(b=>b.onclick=()=>run('admin:review_decision',{target:b.dataset[attr],status}));
    q('#stage-review').onclick=async()=>{
      try{await run('admin:stage_review',{kind:q('#review-kind').value,original:JSON.parse(q('#review-original').value),
        proposal:JSON.parse(q('#review-proposal').value),source:q('#review-source').value,license:q('#review-license').value})}
      catch(err){error(err)}};
  }
  async function draw(){
    if(disposed)return;host.classList.remove('study-frame');header();
    try{if(view==='rooms')await rooms();else if(view==='progress')await progress();else await admin()}catch(err){error(err)}
  }
  draw();return ()=>{disposed=true;host.classList.remove('study-frame')};
}
