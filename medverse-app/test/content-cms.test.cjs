const test=require('node:test'),assert=require('node:assert/strict');
test('import strips student and credential fields and rejects malformed or credential-bearing sources',async()=>{
  const {inspectImport}=await import('../content-cms.mjs');
  const source={stem:'Fixture',options:['A','B'],answer_index:0,explanation:'Fixture',source_url:'https://example.test/item',user_id:'foreign',token:'hidden',approved:true};
  const result=inspectImport([source,null,{...source,stem:'Fixture 2',source_url:'https://name:pass@example.test/'},{...source,stem:'Fixture 3',explanation:'  '},{...source,stem:'Fixture 4',id:{}}]);
  assert.equal(result.issues.length,4);
  assert.deepEqual(Object.keys(result.valid[0]).sort(),['answer_index','explanation','options','source_url','stem']);
});
test('decision controls respect authorship, clinical role and final status',async()=>{
  const {canDecide}=await import('../content-cms.mjs');
  const draft={author:'author',kind:'disease',status:'pending'};
  assert.equal(canDecide('administrator','second',draft),false);
  assert.equal(canDecide('clinical_reviewer','author',draft),false);
  assert.equal(canDecide('clinical_reviewer','second',draft),true);
  assert.equal(canDecide('clinical_reviewer','second',{...draft,status:'approved'}),false);
  assert.equal(canDecide('student','second',draft),false);
});
test('CMS renders a role-specific queue and escapes untrusted content without giving students access',async()=>{
  const {mountContentAdmin}=await import('../admin-content-workspace.mjs');
  for(const role of ['administrator','clinical_reviewer','student']){
    const calls=[],fields={},host={querySelector:k=>fields[k]??={value:''},querySelectorAll:()=>[],innerHTML:''};
    const db={rpc:async(name,args)=>{
      calls.push(args.p_action);
      return {data:args.p_action==='capabilities'?{role,publishing_enabled:false}:{proposals:[{kind:'image',status:'pending',target:'<img>',proposal:{title:'<script>'},author:'administrator',id:'test'}],audit:[]}};
    }};
    const dispose=await mountContentAdmin(host,db,[],role);
    if(role==='student'){
      assert.deepEqual(calls,['capabilities']);assert.match(host.textContent,/locked/);
    }else{
      assert.deepEqual(calls,['capabilities','overview']);
      assert.doesNotMatch(host.innerHTML,/<img>|<script>/);assert.match(host.innerHTML,/&lt;img&gt;/);
      assert.equal(host.innerHTML.includes('data-decision='),role==='clinical_reviewer');
      assert.equal(host.innerHTML.includes('data-import '),role==='administrator');
    }
    dispose();
  }
});
test('CMS import stages complete originals, rejects duplicates and preserves keys',async()=>{const {inspectImport}=await import('../content-cms.mjs');const q={stem:'Test fixture',options:['A','B'],answer_index:1,explanation:'Source fixture',source_url:'https://example.org/source'},before=JSON.stringify(q);const r=inspectImport([q,{...q,stem:'TEST fixture!'}, {...q,stem:'Missing key',answer_index:8}]);assert.equal(r.valid.length,1);assert.equal(r.issues.length,2);assert.equal(JSON.stringify(q),before);assert.equal(r.valid[0].answer_index,1)});
test('CMS blocks source key replacement and requires licensed images and review evidence',async()=>{const {validateProposal}=await import('../content-cms.mjs');const p={kind:'explanation',source:'https://example.org',permission:'User-provided source',original:{answer_index:1},proposal:{answer_index:0}};assert.match(validateProposal(p),/Preserve/);assert.match(validateProposal({...p,kind:'image'}),/Image author/);assert.match(validateProposal({...p,kind:'workspace'}),/test report/);assert.equal(validateProposal({...p,proposal:{explanation:'Proposed sourced explanation'}}),null)});
test('CMS adapter fails closed when protected RPC is unavailable or denies permission',async()=>{const {adapter}=await import('../content-cms.mjs');await assert.rejects(adapter({rpc:async()=>({error:{message:'not deployed'}})})('overview'),/locked/);await assert.rejects(adapter({rpc:async()=>({data:{error:'Administrator access required'}})})('overview'),/Administrator/)});
