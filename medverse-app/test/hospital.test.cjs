const test=require('node:test'),assert=require('node:assert/strict');
test('hospital covers departments and scores first decisions with safety feedback',async()=>{
  const {cases}=await import('../hospital-cases.mjs');
  const {startCase,chooseCase,advanceCase,caseScore}=await import('../study-engine.mjs');
  assert.equal(new Set(cases.map(c=>c.department)).size,8);
  for(const c of cases){
    assert.equal(new URL(c.source).protocol,'https:');assert.equal(c.steps.length,7);
    let state=startCase(c);assert.equal(advanceCase(state,c),state);
    for(let i=0;i<c.steps.length;i++){
      assert.ok(c.steps[i].consequence);
      state=chooseCase(state,c,i===0?'unsafe':'action');
      assert.equal(chooseCase(state,c,'action'),state);
      state=advanceCase(state,c);
    }
    assert.equal(state.complete,true);
    const scores=caseScore(state);
    assert.equal(Object.values(scores).reduce((n,[v])=>n+v,0),6);
    assert.equal(Object.values(scores).reduce((n,[,v])=>n+v,0),7);
  }
});
