const test=require('node:test'),assert=require('node:assert/strict');
const A=require('../arena-core.js');
test('insert-only writes retry safely without UPDATE privileges',async()=>{
  const stored=new Map(),calls=[];
  const client={from:()=>({insert:rows=>({select:async()=>{
    calls.push('insert');if(rows.some(r=>stored.has(r.id)))return {error:{code:'23505'}};
    rows.forEach(r=>stored.set(r.id,{...r}));return {data:rows};
  }}),select:()=>({in:(_,ids)=>({eq:async()=>({data:ids.map(id=>stored.get(id)).filter(Boolean)})})})})};
  const a={id:'a',user_id:'u',question_id:'q',selected_answer:1},b={id:'b',user_id:'u',question_id:'r',selected_answer:0};
  const fields=['user_id','question_id','selected_answer'];
  assert.deepEqual(await A.insertOnce(client,'attempts',[a],fields),[a]);
  assert.deepEqual((await A.insertOnce(client,'attempts',[a,b],fields)).sort((x,y)=>x.id.localeCompare(y.id)),[a,b]);
  await assert.rejects(A.insertOnce(client,'attempts',[{...a,selected_answer:0}],fields),/differs/);
  assert.ok(calls.every(c=>c==='insert'));
});
const qs=[{id:'a',chapter_id:'c',stem:'Alpha',answer_index:0},{id:'b',chapter_id:'d',stem:'Beta',answer_index:1}];
const attempts=[{question_id:'a',selected_answer:1,attempted_at:'2026-01-01T00:00:00Z'},
  {question_id:'a',selected_answer:0,attempted_at:'2026-01-02T00:00:00Z'}];
const context={attempts,bookmarks:[{question_id:'b'}],subjectOf:q=>q.chapter_id==='c'?1:2,weakChapterIds:['c'],visualIds:['b'],now:Date.parse('2026-01-10')};
test('filters preserve original questions and use latest attempts',()=>{
  assert.deepEqual(A.selectQuestions(qs,{mode:'unseen'},context).map(q=>q.id),['b']);
  assert.deepEqual(A.selectQuestions(qs,{mode:'wrong'},context),[]);
  assert.deepEqual(A.selectQuestions(qs,{mode:'saved'},context).map(q=>q.id),['b']);
  assert.deepEqual(A.selectQuestions(qs,{mode:'weak',subject:'1'},context).map(q=>q.id),['a']);
  assert.deepEqual(A.selectQuestions(qs,{mode:'visual',search:'beta'},context).map(q=>q.id),['b']);
  assert.deepEqual(A.selectQuestions(qs,{mode:'due'},context).map(q=>q.id),['a']);
});
test('review interval resets after mistakes and increases with correct streaks',()=>{
  assert.equal(A.reviewSchedule(attempts,qs[0]).days,3);
  assert.equal(A.reviewSchedule([...attempts,{question_id:'a',selected_answer:1,attempted_at:'2026-01-03'}],qs[0]).days,1);
  assert.equal(A.reviewSchedule([],qs[0]),null);
});
test('daily order is stable and shuffle does not mutate input',()=>{
  assert.deepEqual(A.seededShuffle(qs,'day'),A.seededShuffle(qs,'day'));
  A.shuffle(qs);assert.deepEqual(qs.map(q=>q.id),['a','b']);
});
test('draft validation rejects other users and missing questions',()=>{
  const s={version:1,userId:'u',ids:['a'],answers:[null],attemptIds:['id'],index:0,started:1,mode:'exam'};
  assert.equal(A.validSession(s,'u',new Set(['a'])),true);
  assert.equal(A.validSession(s,'other',new Set(['a'])),false);
  assert.equal(A.validSession(s,'u',new Set()),false);
  assert.equal(A.validSession({...s,ids:['a','a']},'u',new Set(['a'])),false);
});
test('timers and scores handle unanswered questions',()=>{
  assert.equal(A.remainingSeconds(null),null);
  assert.equal(A.remainingSeconds(2500,1000),2);
  assert.equal(A.remainingSeconds(1000,2000),0);
  assert.deepEqual(A.summarize([0,null],qs),{answered:1,correct:1,total:2,accuracy:50});
});
