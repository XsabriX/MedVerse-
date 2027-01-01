const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
test('diagnostic patterns, station rubrics and review schedules are well formed',async()=>{
  const {labCases,heartRate}=await import('../lab-data.mjs');
  const {stations,stationResult}=await import('../station-workspace.mjs');
  const {nextDue}=await import('../library-store.mjs');
  assert.equal(labCases.length,9);assert.equal(heartRate(.8),75);assert.equal(heartRate(0),null);
  for(const c of labCases)assert.equal(new URL(c.source).protocol,'https:');
  for(const s of stations){assert.equal(stationResult(s,[0,0,999]).marked,1);assert.ok(s.seconds>0)}
  assert.equal(nextDue('good',0),3*86400000);
});
test('sandbox rooms enforce membership, ownership, blocking and quiz closure',async()=>{
  const {emptyStore,sandboxAction}=await import('../study-service.mjs');
  const s=emptyStore(),qs=[{id:'q',stem:'Fixture',options:['A','B'],answer_index:1}],now=100000;
  const call=(actor,action,args)=>sandboxAction(s,actor,action,args,qs,now);
  const {id}=call('student-a','create',{title:'Study',alias:'A'});
  assert.ok(call('student-b','snapshot',{room:id}).error);
  const code=call('student-a','snapshot',{room:id}).code;
  assert.equal(call('student-b','join',{code,alias:'B'}).id,id);
  assert.ok(call('student-b','goal',{room:id,goal:'x'}).error);
  call('student-a','friend_request',{target:'student-b'});
  call('student-b','friend_accept',{target:'student-a'});
  assert.equal(call('student-a','friends').friends[0].status,'accepted');
  call('student-a','quiz_start',{room:id});
  call('student-b','quiz_answer',{room:id,selected:1});
  assert.equal(call('student-b','snapshot',{room:id}).quiz.result,null);
  call('student-a','quiz_close',{room:id});
  assert.equal(call('student-b','snapshot',{room:id}).quiz.result,true);
  call('student-b','post',{room:id,body:'Fixture note'});
  call('student-a','block',{room:id,target:'student-b'});
  assert.equal(call('student-a','snapshot',{room:id}).notes.length,0);
  assert.ok(call('student-b','snapshot',{room:id}).error);
  call('student-a','unblock',{target:'student-b'});
  assert.equal(call('student-a','snapshot',{room:id}).notes.length,1);
});
test('sandbox admin controls and deduplicated progression',async()=>{
  const {emptyStore,sandboxAction}=await import('../study-service.mjs');
  const {progression}=await import('../progression.mjs');
  const s=emptyStore(),qs=[{id:'q',options:['A','B'],answer_index:1}];
  const call=(actor,action,args)=>sandboxAction(s,actor,action,args,qs,100000);
  assert.ok(call('student-a','admin:overview').error);
  call('student-a','progress:record',{question:'q',answer:0});
  call('student-a','progress:record',{question:'q',answer:1});
  const summary=call('student-a','progress:record',{question:'q',answer:1});
  assert.equal(summary.xp,15);assert.equal(summary.unique,1);
  assert.equal(progression({xp:150}).rank,'Clinical Trainee');
  call('admin-demo','admin:feature',{target:'progress',enabled:false});
  assert.ok(call('student-a','progress:summary').error);
  call('admin-demo','admin:stage_review',{kind:'image',original:{},proposal:{},source:'fixture'});
  const review=s.reviews[0];
  assert.ok(call('admin-demo','admin:review_decision',{target:review.id,status:'approved'}).error);
  assert.ok(s.audit.length>=2);
});
test('draft migrations and preview modules are excluded from static build',()=>{
  const files=require('../tools/public-files.cjs');
  assert.ok(!files.some(f=>f.startsWith('migrations/')||f==='community-workspace.mjs'));
  for(const name of ['001_study_rooms.sql','002_progress.sql','003_admin.sql']){
    const sql=fs.readFileSync(path.join(__dirname,'../migrations',name),'utf8');
    assert.match(sql,/begin;/i);assert.match(sql,/commit;/i);
    assert.match(sql,/security definer/i);assert.match(sql,/revoke all/i);
  }
});
