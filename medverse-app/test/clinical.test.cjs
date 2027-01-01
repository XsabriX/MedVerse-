const test=require('node:test'),assert=require('node:assert/strict');
test('clinical previews have source links and are excluded from the public build',async()=>{
  const {diseases}=await import('../clinical-preview.js');
  assert.ok(diseases.length>=14);
  assert.equal(new Set(diseases.map(d=>d.id)).size,diseases.length);
  for(const d of diseases){
    assert.equal(new URL(d.source).protocol,'https:');
    assert.ok(d.stages.length>=3);
    for(const key of ['definition','normal','features','tests','management','complications','trap','hook'])assert.ok(d[key],d.id+' '+key);
  }
  assert.ok(!require('../tools/public-files.cjs').some(f=>f.startsWith('clinical-')));
});
