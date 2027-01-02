'use strict';
const root=document.getElementById('app');
const cfg=window.MEDVERSE_CONFIG||{};
const db=cfg.enabled&&window.supabase?window.supabase.createClient(cfg.url,cfg.publishableKey):null;
const subjects=['Medicine I','Medicine II','Surgery I','Surgery II','Paediatrics','Obstetrics','Gynaecology'];
const locks=['Anatomy explorer','Disease laboratory','Treatment arena','Virtual hospital','Diagnostics','OSPE / OSCE','AI tutor','Mind maps','Viva examiner','Medical library','Study rooms','Progression','Administration'];
let session=null,profile=null,questions=[],chapters=[],attempts=[],bookmarks=[],examSessions=[],quiz=null,view='home',authMode='login',recovery=false,loading=false;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeURL=v=>{try{const u=new URL(v);return u.protocol==='https:'?esc(u.href):''}catch{return ''}};
const yr=n=>Number(n)===6?'Graduate / Doctor':Number(n)===5?'Final year MBBS':`Year ${n} MBBS`;
const yearOptions=()=>[1,2,3,4,5,6].map(n=>`<option value="${n}">${yr(n)}</option>`).join('');
const brand='<div class="brand"><span class="logo">✚</span> MedVerse</div>';
function toast(t){const e=document.getElementById('toast');e.textContent=t;e.style.display='block';clearTimeout(toast.timer);toast.timer=setTimeout(()=>e.style.display='none',5000)}
function err(e){return e?.message||String(e)}
function msg(t){const e=document.getElementById('message');if(e)e.textContent=t;else toast(t)}
function theme(){document.body.classList.toggle('dark');localStorage.setItem('mv-theme',document.body.classList.contains('dark')?'dark':'light')}
if(localStorage.getItem('mv-theme')==='dark')document.body.classList.add('dark');
function auth(mode=authMode){authMode=mode;const signup=mode==='signup',reset=mode==='reset',resend=mode==='resend',change=mode==='change';root.innerHTML=`<div class="auth"><section class="authhero">${brand}<div><div class="eyebrow" style="color:#a6c2b2">The medical learning studio</div><h1>Make every question count.</h1><p>Seven examination papers. Focused practice. A personal path to clinical mastery.</p><svg viewBox="0 0 420 220" fill="none" stroke="#8ab69b"><circle cx="210" cy="110" r="100"/><circle cx="210" cy="110" r="75"/><circle cx="210" cy="110" r="50"/><path d="M0 110h120l20-30 20 70 25-105 25 125 25-60h185" stroke-width="3"/><path d="M210 0v220M110 35l200 150M110 185L310 35" opacity=".35"/></svg></div><div class="foot">MEDVERSE / MCQ FOCUS EDITION</div></section><section class="authmain"><div class="form"><div class="eyebrow">Your personal workspace</div><h1>${change?'New password':resend?'Resend confirmation':reset?'Recover account':signup?'Create account':'Welcome back'}</h1><p class="muted">${signup?'Start your own medical study journey.':change?'Choose a new password of at least 12 characters.':'Your progress follows you across devices.'}</p>${change?'':`<div class="switch"><button data-auth="login" class="${mode==='login'?'active':''}">Log in</button><button data-auth="signup" class="${signup?'active':''}">Sign up</button></div>`}<form id="authform">${signup?`<label for="name">Full name</label><input id="name" required maxlength="100" autocomplete="name"><label for="year">Academic year</label><select id="year">${yearOptions()}</select>`:''}${change?'':`<label for="email">Email</label><input id="email" type="email" required autocomplete="email">`}${reset||resend?'':`<label for="password">${change?'New password':'Password'}</label><input id="password" type="password" required ${signup||change?'minlength="12"':''} autocomplete="${signup||change?'new-password':'current-password'}">`}${signup||change?'<label for="confirm">Confirm password</label><input id="confirm" type="password" required minlength="12" autocomplete="new-password">':''}<button class="primary" type="submit">${change?'Set password':resend?'Send confirmation':reset?'Send reset link':signup?'Create account':'Log in'}</button></form>${mode==='login'?'<button data-auth="reset" style="margin-top:12px">Forgot password?</button>':''}${mode==='login'||signup?'<button data-auth="resend" style="margin-top:12px">Resend confirmation email</button>':''}<p class="message" id="message" role="status"></p><small>Educational use only. Medical answers are not a substitute for clinical judgment.</small></div></section></div>`;root.querySelectorAll('[data-auth]').forEach(b=>b.onclick=()=>auth(b.dataset.auth));document.getElementById('authform').onsubmit=submitAuth;}
async function submitAuth(e){e.preventDefault();const b=e.submitter;b.disabled=true;const get=id=>document.getElementById(id)?.value;try{let r;const email=get('email')?.trim(),password=get('password');if(authMode==='signup'||authMode==='change'){if(password!==get('confirm'))throw Error('Passwords do not match.')}if(authMode==='signup'){if(!get('name').trim())throw Error('Enter your full name.');r=await db.auth.signUp({email,password,options:{data:{full_name:get('name').trim(),academic_year:Number(get('year'))},emailRedirectTo:location.origin+'/'}});if(r.error)throw r.error;if(r.data.session){await acceptLogin(r.data.session)}else msg('Check your inbox and spam folder for the confirmation link. You can resend it below.');}else if(authMode==='resend'){r=await db.auth.resend({type:'signup',email,options:{emailRedirectTo:location.origin+'/'}});if(r.error)throw r.error;msg('If confirmation is pending, a new email has been requested. Check your spam folder too.');}else if(authMode==='reset'){r=await db.auth.resetPasswordForEmail(email,{redirectTo:location.origin+'/'});if(r.error)throw r.error;msg('If the account exists, a recovery link has been sent.');}else if(authMode==='change'){r=await db.auth.updateUser({password});if(r.error)throw r.error;recovery=false;await db.auth.signOut();auth('login');msg('Password updated. Please log in.');}else{r=await db.auth.signInWithPassword({email,password});if(r.error)throw r.error;await acceptLogin(r.data.session);}}catch(e){msg(err(e))}finally{b.disabled=false}}
async function rows(table,build){let all=[];for(let from=0;;from+=500){let q=db.from(table).select('*');if(build)q=build(q);const {data,error}=await q.order(table==='bookmarks'?'question_id':'id').range(from,from+499);if(error)throw error;all.push(...data);if(data.length<500)return all;}}
// Discard stale work after a sign-out, recovery link or cross-tab identity change.
let accountEpoch=0, cmsRole=null;
function clearAccount(){
  ++accountEpoch;
  root.innerHTML='';
  const message=document.getElementById('toast');
  if(message){message.textContent='';message.style.display='none'}
  if(typeof resetArena==='function')resetArena();
  session=profile=quiz=cmsRole=null;
  questions=[];chapters=[];attempts=[];bookmarks=[];examSessions=[];
  loading=false;recovery=false;view='home';
}
function setIdentity(s){
  if(session?.user.id && session.user.id!==s?.user.id)clearAccount();
  session=s;
}
async function acceptLogin(s){
  if(!s||session&&session.user.id!==s.user.id)return;
  setIdentity(s);
  if(!profile)await enter();
}
async function checkContentRole(){
  if(cfg.cmsStaging!==true||!session)return null;
  try{
    const {data,error}=await db.rpc('medverse_content_cms',{p_action:'capabilities',p_args:{}});
    return !error&&!data?.error&&data?.publishing_enabled===false&&
      ['administrator','clinical_reviewer'].includes(data.role)?data.role:null;
  }catch{return null}
}
async function enter(){if(loading||recovery||!session)return;loading=true;const uid=session.user.id,epoch=accountEpoch;root.innerHTML='<main class="main"><h2>Opening your study space…</h2></main>';try{let r=await db.from('profiles').select('*').eq('id',uid).maybeSingle();if(epoch!==accountEpoch)return;if(r.error)throw r.error;if(r.data&&r.data.id!==uid)throw Error('Account mismatch. Sign in again.');profile=r.data;if(!profile){const m=session.user.user_metadata||{};if(!m.full_name||!Number.isInteger(Number(m.academic_year))||Number(m.academic_year)<1||Number(m.academic_year)>6){showProfile();return;}await createProfile(m.full_name,Number(m.academic_year));}if(epoch!==accountEpoch)return;const [,role]=await Promise.all([refresh(),checkContentRole()]);if(epoch!==accountEpoch||session?.user.id!==uid)return;cmsRole=role;view='home';render()}catch(e){if(epoch!==accountEpoch)return;root.innerHTML=`<main class="main"><h2>Could not load your account</h2><p>${esc(err(e))}</p><button id="retry">Retry</button> <button id="exit">Log out</button></main>`;document.getElementById('retry').onclick=()=>enter();document.getElementById('exit').onclick=logout;}finally{if(epoch===accountEpoch)loading=false}}
async function createProfile(name,year){const epoch=accountEpoch;const {data,error}=await db.from('profiles').insert({id:session.user.id,full_name:name,academic_year:year}).select().single();if(epoch!==accountEpoch)return;if(error)throw error;profile=data}
function showProfile(){root.innerHTML=`<main class="main setup">${brand}<h1>Complete your profile</h1><form id="profileform"><label>Full name</label><input id="pn" required maxlength="100"><label>Academic year</label><select id="py">${yearOptions()}</select><button class="primary">Continue</button></form><p id="message" class="message"></p><button id="exit">Log out</button></main>`;document.getElementById('exit').onclick=logout;document.getElementById('profileform').onsubmit=async e=>{e.preventDefault();try{await createProfile(document.getElementById('pn').value.trim(),Number(document.getElementById('py').value));await enter()}catch(e){msg(err(e))}}}
async function refresh(){const uid=session.user.id,epoch=accountEpoch;const result=await Promise.all([rows('questions',q=>q.eq('approved',true)),rows('chapters'),rows('attempts',q=>q.eq('user_id',uid)),rows('bookmarks',q=>q.eq('user_id',uid)),rows('exam_sessions',q=>q.eq('user_id',uid))]);if(epoch!==accountEpoch)return;[questions,chapters,attempts,bookmarks,examSessions]=result;try{await initialiseRevision()}catch{if(epoch!==accountEpoch)return;toast('Revision history could not be loaded. Your MCQ progress is still available.')} }
async function logout(){const {error}=await db.auth.signOut();if(error){toast(err(error));return}clearAccount();auth('login')}
const chapter=q=>chapters.find(c=>c.id===q.chapter_id);const sid=q=>chapter(q)?.subject_id;const qmap=()=>new Map(questions.map(q=>[q.id,q]));
if(!db){root.innerHTML='<main class="main"><h1>MedVerse</h1><p>Connection is not configured for this environment.</p></main>'}else{db.auth.onAuthStateChange((event,s)=>{
  if(event==='SIGNED_OUT'||!s){
    clearAccount();auth('login');return;
  }
  if(event==='PASSWORD_RECOVERY'){
    clearAccount();session=s;recovery=true;auth('change');return;
  }
  setIdentity(s);
  if(!profile&&!recovery){
    const epoch=accountEpoch;
    setTimeout(()=>{if(epoch===accountEpoch&&!profile)enter()},0);
  }
});}
