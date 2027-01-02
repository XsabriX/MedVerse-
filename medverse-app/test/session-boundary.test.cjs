const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
function workspace({rpc,from,arena}={}){
  const elements={app:{innerHTML:'',querySelectorAll:()=>[]},authform:{},toast:{style:{}},content:{innerHTML:'',querySelectorAll:()=>[]}};
  let change,removed=false;
  const db={rpc,from,auth:{onAuthStateChange:cb=>{change=cb}}};
  const config={enabled:true,cmsStaging:true};
  const ctx=vm.createContext({
    window:{MEDVERSE_CONFIG:config,supabase:{createClient:()=>db},MedArena:arena},
    document:{getElementById:id=>elements[id],addEventListener(){},
      querySelectorAll:()=>[{remove(){removed=true}}],body:{classList:{add(){}}}},
    localStorage:{getItem:()=>null},sessionStorage:{getItem:()=>null},setInterval(){},setTimeout(){},clearTimeout(){}
  });
  const run=s=>vm.runInContext(s,ctx);
  for(const f of ['arena.js','app.js'])run(fs.readFileSync(path.join(__dirname,'..',f),'utf8'));
  run(`session={user:{id:'old'}};profile={id:'old'};cmsRole='administrator';
    root.innerHTML='Old content';revisionStore={};revisionUser='old';view='admin';
    attempts=[{}];bookmarks=[{}];examSessions=[{}];questions=[{}];chapters=[{}]`);
  return {run,config,removed:()=>removed,change:(id,evt='SIGNED_IN')=>change(evt,id?{user:{id}}:null)};
}
test('a cross-tab switch clears the prior screen, modal, exam, revision and CMS privileges synchronously',()=>{
  const w=workspace();
  w.change('old','TOKEN_REFRESHED');
  assert.equal(w.run('cmsRole'),'administrator');
  w.change('different');
  assert.ok(w.removed());
  assert.ok(w.run(`session.user.id==='different'&&!profile&&!cmsRole&&!quiz&&!revisionUser&&!revisionStore&&
    !root.innerHTML&&view==='home'&&![questions,chapters,attempts,bookmarks,examSessions].flat().length`));
  w.change(null,'SIGNED_OUT');
  assert.match(w.run('root.innerHTML'),/Welcome back/);
});
test('complete account loads show administration only for a confirmed server role and retain the arena after role denial',async()=>{
  let account='one';
  const w=workspace({
    from:table=>({select(){return this},eq(){return this},order(){return this},
      maybeSingle:async()=>({data:{id:account,full_name:'Fixture',academic_year:5}}),
      range:async()=>({data:table==='questions'?[{id:'q',chapter_id:1}]:[]})}),
    rpc:async()=>account==='one'?{data:{role:'administrator',publishing_enabled:false}}:{data:{error:'Access required'}}
  });
  w.change(account);
  await w.run('enter()');
  assert.match(w.run('root.innerHTML'),/data-view="admin"/);
  assert.doesNotMatch(w.run('root.innerHTML'),/data-view="treatment"/);
  account='two';w.change(account);await w.run('enter()');
  assert.doesNotMatch(w.run('root.innerHTML'),/data-view="admin"/);
  assert.match(w.run('content().innerHTML'),/MCQ Arena/);
  assert.equal(w.run('profile.id'),'two');
});
test('an old profile result cannot overwrite a new session',async()=>{
  let resolve;
  const pending=new Promise(r=>{resolve=r});
  const w=workspace({from:()=>({select(){return this},eq(){return this},maybeSingle:()=>pending})});
  const loading=w.run('enter()');
  w.change('new');
  w.run("profile={id:'new'};root.innerHTML='New screen';loading=true");
  resolve({data:{id:'old'}});
  await loading;
  assert.ok(w.run("profile.id==='new'&&root.innerHTML==='New screen'&&loading"));
});
test('switching during exam save prevents old answers or a summary entering the next account',async()=>{
  let resolve;const writes=[];
  const w=workspace({arena:{remainingSeconds:()=>1,insertOnce:(_,table)=>{writes.push(table);return new Promise(r=>{resolve=r})}}});
  const finished=w.run(`quiz={mode:'exam',index:0,answers:[1],attemptIds:['a'],seconds:[2],qStarted:Date.now(),qs:[{id:'q'}]};finish()`);
  w.change('new');
  w.run('busy=true');
  resolve([{id:'a',user_id:'old'}]);
  await finished;
  assert.deepEqual(writes,['attempts']);
  assert.ok(w.run('busy&&!attempts.length&&!examSessions.length&&!quiz'));
});
test('CMS navigation only accepts explicit capabilities, and connection failures leave studying available',async()=>{
  for(const [reply,role] of [
    [{data:{role:'administrator',publishing_enabled:false}},'administrator'],
    [{data:{role:'clinical_reviewer',publishing_enabled:false}},'clinical_reviewer'],
    [{data:{role:'administrator'}},null],[{data:{role:'student',publishing_enabled:false}},null],
    [{data:{error:'denied'}},null],[{error:{}},null],[null,null]
  ]){
    const w=workspace({rpc:async(name,args)=>{
      assert.equal(name,'medverse_content_cms');assert.equal(args.p_action,'capabilities');
      if(!reply)throw Error('offline');return reply;
    }});
    assert.equal(await w.run('checkContentRole()'),role);
    w.config.cmsStaging=false;
    assert.equal(await w.run('checkContentRole()'),null);
  }
});
