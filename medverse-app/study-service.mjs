// The sandbox is intentionally local and has no security boundary.
// The RPC adapter is for a separately reviewed staging deployment only.
import {summarizeRewards} from './progression.mjs';
export const personas=[{id:'student-a',name:'Student A'},{id:'student-b',name:'Student B'},{id:'admin-demo',name:'Demo administrator'}];
export function emptyStore(){return {rooms:[],friends:[],blocks:[],reports:[],reviews:[],audit:[],rewards:[],features:{rooms:true,progress:true},access:{}}}
export function sandboxAction(s,actor,action,a={},questions=[],now=Date.now()){
  const fail=error=>({error}),id=()=>crypto.randomUUID(),blocked=(x,y)=>s.blocks.some(b=>(b.user===x&&b.target===y)||(b.user===y&&b.target===x));
  if(!personas.some(p=>p.id===actor))return fail('Unknown sandbox identity');
  if(action.startsWith('admin:')){
    if(actor!=='admin-demo')return fail('Administrator access required');
    const op=action.slice(6);
    if(op==='overview')return {students:personas.map(p=>({...p,enabled:s.access[p.id]!==false})),features:{...s.features},
      reports:s.reports.filter(r=>!r.resolved),reviews:s.reviews,audit:s.audit};
    if(op==='feature'&&Object.hasOwn(s.features,a.target)&&typeof a.enabled==='boolean')s.features[a.target]=a.enabled;
    else if(op==='access'&&personas.some(p=>p.id===a.target)&&a.target!==actor&&typeof a.enabled==='boolean')s.access[a.target]=a.enabled;
    else if(op==='resolve_report'&&s.reports.some(r=>r.id===a.target))s.reports.find(r=>r.id===a.target).resolved=true;
    else if(op==='stage_review'&&['question','image'].includes(a.kind)&&a.source&&a.original&&a.proposal)
      s.reviews.unshift({id:id(),kind:a.kind,original:a.original,proposal:a.proposal,source:a.source,license:a.license||'',status:'pending'});
    else if(op==='review_decision'&&['approved','rejected'].includes(a.status)){
      const r=s.reviews.find(x=>x.id===a.target&&x.status==='pending');if(!r||(r.kind==='image'&&a.status==='approved'&&!r.license))return fail('Review unavailable or license missing');r.status=a.status;
    }else return fail('Invalid admin action');
    s.audit.unshift({action:op,target:a.target||'',created_at:new Date(now).toISOString()});return {ok:true};
  }
  const feature=action.startsWith('progress:')?'progress':'rooms';
  if(!s.features[feature]||s.access[actor]===false)return fail('Workspace disabled');
  if(action.startsWith('progress:')){
    if(action==='progress:record'){
      const q=questions.find(q=>q.id===a.question);
      if(!q||!Number.isInteger(a.answer)||a.answer<0||a.answer>=q.options.length)return fail('Invalid response');
      const old=s.rewards.find(r=>r.user===actor&&r.question===q.id);
      if(old)old.correct=old.correct||a.answer===q.answer_index;
      else s.rewards.push({user:actor,question:q.id,correct:a.answer===q.answer_index,at:now});
    }else if(action!=='progress:summary')return fail('Unknown action');
    return summarizeRewards(s.rewards.filter(r=>r.user===actor),now);
  }
  const mine=s.rooms.filter(r=>r.members.some(m=>m.id===actor)&&!blocked(actor,r.owner));
  const room=mine.find(r=>r.id===a.room);
  if(action==='list')return {rooms:mine.map(r=>({id:r.id,title:r.title,owner:r.owner===actor}))};
  if(action==='friends')return {friends:s.friends.filter(f=>(f.from===actor||f.to===actor)&&f.status!=='declined'&&!blocked(f.from,f.to)).map(f=>({id:f.from===actor?f.to:f.from,status:f.status,incoming:f.to===actor}))};
  if(action==='blocked')return {targets:s.blocks.filter(b=>b.user===actor).map(b=>b.target)};
  if(action==='unblock'){s.blocks=s.blocks.filter(b=>!(b.user===actor&&b.target===a.target));return {ok:true}}
  if(['friend_request','friend_accept','friend_decline'].includes(action)){
    if(!mine.some(r=>r.members.some(m=>m.id===a.target))||a.target===actor||blocked(actor,a.target))return fail('Member unavailable');
    const f=s.friends.find(f=>f.from===a.target&&f.to===actor&&f.status==='pending');
    if(action==='friend_request'){if(!s.friends.some(f=>(f.from===actor&&f.to===a.target||f.from===a.target&&f.to===actor)&&f.status!=='declined'))s.friends.push({from:actor,to:a.target,status:'pending'})}
    else if(f)f.status=action==='friend_accept'?'accepted':'declined';
    return {ok:true};
  }
  if(action==='create'){
    const title=String(a.title||'').trim(),alias=String(a.alias||'').trim();
    if(!title||title.length>80||!alias||alias.length>40||mine.length>=10)return fail('Invalid room or alias');
    const r={id:id(),code:id(),owner:actor,title,goal:'',scheduled_at:null,members:[{id:actor,alias}],notes:[],quiz:null};
    s.rooms.push(r);return {id:r.id};
  }
  if(action==='join'){
    const r=s.rooms.find(r=>r.code===String(a.code||'').trim().toLowerCase()),alias=String(a.alias||'').trim();
    if(!r||blocked(actor,r.owner)||!alias||alias.length>40)return fail('Invitation unavailable');
    if(!r.members.some(m=>m.id===actor)){if(r.members.length>=8||mine.length>=10)return fail('Room limit reached');r.members.push({id:actor,alias})}
    return {id:r.id};
  }
  if(!room)return fail('Room unavailable');
  if(action==='snapshot'){
    const quiz=room.quiz,q=questions.find(q=>q.id===quiz?.question);
    const closed=quiz&&(quiz.closed||quiz.ends<=now);
    return {id:room.id,title:room.title,owner:room.owner===actor,code:room.owner===actor?room.code:null,goal:room.goal,
      scheduled_at:room.scheduled_at,members:room.members.filter(m=>!blocked(actor,m.id)),
      notes:room.notes.filter(n=>!n.hidden&&!blocked(actor,n.user)).map(n=>({id:n.id,body:n.body,alias:room.members.find(m=>m.id===n.user)?.alias||'Former member'})),
      quiz:quiz&&q?{id:quiz.id,ends_at:quiz.ends,closed,stem:q.stem,options:q.options,answered:Object.hasOwn(quiz.answers,actor),
        result:closed?quiz.answers[actor]?.correct??null:null}:null};
  }
  if(action==='post'){
    const body=String(a.body||'').trim();if(!body||body.length>2000)return fail('Invalid note');
    room.notes.push({id:id(),user:actor,body});return {ok:true};
  }
  if(action==='block'||action==='report'){
    if(a.target===actor||!room.members.some(m=>m.id===a.target))return fail('Member unavailable');
    if(action==='block')s.blocks.push({user:actor,target:a.target});
    else{const reason=String(a.reason||'').trim();if(!reason||reason.length>500)return fail('Invalid report');
      s.reports.push({id:id(),room:room.id,target:a.target,reason,resolved:false})}
    return {ok:true};
  }
  if(action==='leave'){if(room.owner===actor)return fail('Owner cannot leave');room.members=room.members.filter(m=>m.id!==actor);return {ok:true}}
  if(['goal','schedule','remove_note','quiz_start','quiz_close'].includes(action)&&room.owner!==actor)return fail('Owner access required');
  if(action==='goal'){const goal=String(a.goal||'');if(goal.length>300)return fail('Invalid goal');room.goal=goal}
  else if(action==='schedule'){if(a.time&&!Number.isFinite(Date.parse(a.time)))return fail('Invalid schedule');room.scheduled_at=a.time||null}
  else if(action==='remove_note'){const n=room.notes.find(n=>n.id===a.note);if(n)n.hidden=true}
  else if(action==='quiz_start'){if(room.quiz&&!room.quiz.closed&&room.quiz.ends>now)return fail('Quiz already open');
    const q=questions[0];if(!q)return fail('No approved questions');room.quiz={id:id(),question:q.id,ends:now+120000,answers:{},closed:false}}
  else if(action==='quiz_close'){if(room.quiz)room.quiz.closed=true}
  else if(action==='quiz_answer'){
    const z=room.quiz,q=questions.find(q=>q.id===z?.question);
    if(!z||z.closed||z.ends<=now||!q||!Number.isInteger(a.selected)||a.selected<0||a.selected>=q.options.length)return fail('Invalid answer');
    if(!Object.hasOwn(z.answers,actor))z.answers[actor]={correct:a.selected===q.answer_index};
  }else return fail('Unknown action');
  return {ok:true};
}
export function localService(actor,questions,storage=localStorage){
  return async(action,args={})=>{
    const key='mv-collaboration-sandbox-v1';let state;
    try{state=JSON.parse(storage.getItem(key))||emptyStore()}catch{state=emptyStore()}
    const result=sandboxAction(state,actor,action,args,questions);
    storage.setItem(key,JSON.stringify(state));return result;
  };
}
export function rpcService(client){
  return async(action,args={})=>{
    let name='medverse_room_action',params={p_action:action,p_args:args};
    if(action.startsWith('admin:')){name='medverse_admin_action';params={p_action:action.slice(6),p_args:args}}
    if(action.startsWith('progress:')){name='medverse_progress';params={p_action:action.slice(9),p_question:args.question??null,p_answer:args.answer??null}}
    const {data,error}=await client.rpc(name,params);if(error)throw error;return data;
  };
}
