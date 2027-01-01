const test=require('node:test'),assert=require('node:assert/strict');
test('all draft treatment cases have safe, complete and source-linked decision paths',async()=>{
  const {treatmentPlans,evaluateTreatment,treatmentOrder}=await import('../treatment-plans.mjs');
  assert.equal(treatmentPlans.length,7);
  assert.equal(new Set(treatmentPlans.map(p=>p.id)).size,7);
  for(const p of treatmentPlans){
    assert.equal(new URL(p.source).protocol,'https:');assert.ok(p.context);assert.equal(p.steps.length,2);
    p.steps.forEach((s,i)=>{
      assert.equal(s.options.filter(o=>o.preferred).length,1);
      assert.deepEqual([...treatmentOrder(p,i)].sort(),s.options.map((_,n)=>n));
      s.options.forEach((o,n)=>{
        const r=evaluateTreatment(p,i,n);assert.ok(r.reason);assert.equal(r.preferred,o.preferred);
        assert.equal(r.complete,o.preferred&&i===p.steps.length-1);if(o.preferred)assert.ok(r.next);
      });
    });
    assert.equal(evaluateTreatment(p,99,0),null);assert.equal(evaluateTreatment(p,0,-1),null);
  }
});
test('treatment and disease drafts stay out of the public release',()=>{
  const files=require('../tools/public-files.cjs');
  assert.ok(!files.some(f=>/clinical-|treatment-/.test(f)));
});
