const test=require('node:test'),assert=require('node:assert/strict');
test('preview activity is scoped, deduplicated, bounded and contains no free text',async()=>{
  const {recordActivity,readActivity,summarizeActivity}=await import('../activity-store.mjs');
  const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  const event={kind:'hospital',reference:'ed',run:'run-1',score:5,total:7,notes:'do not store'};
  assert.equal(recordActivity('student-a',event,storage,123),true);
  assert.equal(recordActivity('student-a',event,storage,124),false);
  assert.equal(readActivity('student-b',storage).length,0);
  assert.equal('notes' in readActivity('student-a',storage)[0],false);
  assert.equal(recordActivity('student-a',{...event,score:8},storage),false);
  assert.equal(recordActivity('student-a',{...event,reference:'free text'},storage),false);
  const row=summarizeActivity(readActivity('student-a',storage)).find(x=>x.kind==='hospital');
  assert.deepEqual(row,{kind:'hospital',sessions:1,score:5,total:7});
  assert.equal(recordActivity('student-a',{...event,run:'run-2'},{getItem:()=>null,setItem:()=>{throw Error('quota')}}),false);
});
test('release readiness remains locked and preview modules are excluded',async()=>{
  const {releaseReadiness}=await import('../release-readiness.mjs');
  assert.ok(releaseReadiness.every(r=>r.status==='Locked in production'&&r.requirement));
  const publicFiles=require('../tools/public-files.cjs');
  assert.ok(!publicFiles.includes('activity-store.mjs'));assert.ok(!publicFiles.includes('release-readiness.mjs'));
});
