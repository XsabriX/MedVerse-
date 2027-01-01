const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
test('confirmation resend uses the current origin and never requests a password',async()=>{
  const elements={app:{innerHTML:'',querySelectorAll:()=>[]},authform:{},email:{value:'student@example.test'},message:{textContent:''}};
  let request;
  const context={window:{MEDVERSE_CONFIG:{enabled:true},supabase:{createClient:()=>({auth:{onAuthStateChange(){},resend:async a=>{request=a;return {error:null}}}})}},
    document:{getElementById:id=>elements[id],body:{classList:{add(){}}}},localStorage:{getItem:()=>null},location:{origin:'https://example.test'},setTimeout,clearTimeout};
  vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(__dirname,'../app.js'),'utf8'),context);
  vm.runInContext("auth('resend')",context);assert.match(elements.app.innerHTML,/Resend confirmation/);assert.doesNotMatch(elements.app.innerHTML,/id="password"/);
  await vm.runInContext('submitAuth({preventDefault(){},submitter:{disabled:false}})',context);
  assert.equal(request.type,'signup');assert.equal(request.email,'student@example.test');assert.equal(request.options.emailRedirectTo,'https://example.test/');
  assert.match(elements.message.textContent,/If confirmation is pending/);
});
