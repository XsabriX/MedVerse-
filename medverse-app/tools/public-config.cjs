'use strict';
function publicConfig(url,key) {
  let u;try{u=new URL(url)}catch{throw Error('A Supabase project URL is required')}
  if(u.protocol!=='https:'||!u.hostname.endsWith('.supabase.co')||u.pathname!=='/'||u.search||u.hash)
    throw Error('Expected an HTTPS Supabase project origin');
  let role='';try{role=JSON.parse(Buffer.from((key||'').split('.')[1]||'','base64url').toString()).role}catch{}
  if(!(key||'').startsWith('sb_publishable_')&&role!=='anon')
    throw Error('A publishable or anon key is required. Service-role keys are forbidden.');
  return {enabled:true,url:u.origin,publishableKey:key};
}
module.exports={publicConfig};
