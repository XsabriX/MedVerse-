(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MedStudy=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const day=86400000,normal=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function dateKey(at=Date.now()){const d=new Date(at);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function prefs(p={}){return {minutes:Math.max(5,Math.min(240,Math.round(Number(p.minutes)||20))),exam:/^\d{4}-\d{2}-\d{2}$/.test(p.exam||'')?p.exam:'',subjects:Array.isArray(p.subjects)?[...new Set(p.subjects.map(Number).filter(x=>x>=1&&x<=7))]:[],objective:['balanced','revision','coverage','accuracy'].includes(p.objective)?p.objective:'balanced'}}
function daysUntil(date,now=Date.now()){if(!date)return null;const [y,m,d]=date.split('-').map(Number),today=new Date(now);const target=new Date(y,m-1,d);if(target.getFullYear()!==y||target.getMonth()!==m-1||target.getDate()!==d)return null;return Math.round((Date.UTC(y,m-1,d)-Date.UTC(today.getFullYear(),today.getMonth(),today.getDate()))/day)}
function latest(attempts){const m=new Map();for(const a of attempts){const old=m.get(a.question_id);if(!old||Date.parse(a.attempted_at)>=Date.parse(old.attempted_at))m.set(a.question_id,a)}return m}
function analyse(c){const map=new Map(c.questions.map(q=>[q.id,q])),last=latest(c.attempts),chapterMap=new Map(c.chapters.map(ch=>[ch.id,ch]));const groups=new Map();
 for(const q of c.questions){const ch=chapterMap.get(q.chapter_id),id=String(ch?.id||'unclassified');let s=groups.get(id);if(!s){s={id,name:ch?.name||ch?.title||'Unclassified chapter',subject:Number(ch?.subject_id)||null,total:0,seen:0,correct:0,mistakes:0};groups.set(id,s)}s.total++;const a=last.get(q.id);if(a){s.seen++;if(a.selected_answer===q.answer_index)s.correct++}s.mistakes+=c.attempts.filter(a=>a.question_id===q.id&&a.selected_answer!==q.answer_index).length}
 const measured=Array.from(last).filter(([id])=>map.has(id));return {chapters:[...groups.values()].map(s=>({...s,coverage:s.total?Math.round(s.seen*100/s.total):0,accuracy:s.seen?Math.round(s.correct*100/s.seen):null})),seen:measured.length,total:c.questions.length,correct:measured.filter(([id,a])=>a.selected_answer===map.get(id).answer_index).length,last};}
function plan(c,preferences={},now=Date.now()){
 const p=prefs(preferences),m=analyse(c),chapterMap=new Map(c.chapters.map(ch=>[ch.id,ch])),mistakes=new Map();for(const a of c.attempts){const q=c.questions.find(q=>q.id===a.question_id);if(q&&a.selected_answer!==q.answer_index)mistakes.set(q.id,(mistakes.get(q.id)||0)+1)}
 const candidates=c.questions.filter(q=>!p.subjects.length||p.subjects.includes(Number(chapterMap.get(q.chapter_id)?.subject_id))).map(q=>{
  const ids=c.identify(q),states=ids.map(id=>c.concepts[id]).filter(Boolean),due=states.filter(s=>s.due<=now),unseen=!m.last.has(q.id),prior=m.last.get(q.id),wrong=prior&&prior.selected_answer!==q.answer_index,ch=m.chapters.find(ch=>ch.id===String(q.chapter_id));
  // No examination frequency is inferred. Only externally verified priority metadata may contribute.
  const priority=q.exam_priority?.verified===true&&/^https:\/\//.test(q.exam_priority.source||'')?Math.max(0,Math.min(3,Number(q.exam_priority.weight)||0)):0;
  let score=due.length?100+Math.min(20,Math.max(...due.map(s=>(now-s.due)/day))):0;
  score+=(wrong?25:0)+Math.min(15,(mistakes.get(q.id)||0)*3)+(unseen?18:0)+(ch?.accuracy!==null&&ch?.accuracy<60?8:0)+priority*5;
  if(p.objective==='coverage')score+=unseen?65:0;if(p.objective==='accuracy')score+=wrong?40:0;if(p.objective==='revision')score+=states.length?25:0;
  return {q,ids,due:due.length>0,unseen,score,reason:due.length?'Overdue concept':wrong?'Latest answer incorrect':unseen?'Unseen original question':'Coverage reinforcement',priority};
 }).sort((a,b)=>b.score-a.score||String(a.q.id).localeCompare(String(b.q.id)));
 const target=Math.max(1,Math.floor(p.minutes/2)),chosen=[],used=new Set();
 // A fresh original on a due concept replaces an already seen stem when available.
 for(const item of candidates){if(chosen.length>=target)break;if(used.has(item.q.id))continue;const fresh=item.due&&!item.unseen?candidates.find(x=>x.unseen&&!used.has(x.q.id)&&x.ids.some(id=>item.ids.includes(id))):null;const pick=fresh||item;chosen.push({...pick,reason:fresh?'Fresh original on an overdue concept':pick.reason});used.add(pick.q.id)}
 for(const item of candidates){if(chosen.length>=target)break;if(!used.has(item.q.id)){chosen.push(item);used.add(item.q.id)}}
 const days=daysUntil(p.exam,now),remaining=candidates.filter(x=>x.unseen).length,perDay=days!==null&&days>=0?Math.ceil(remaining/Math.max(1,days)):null;
 return {preferences:p,items:chosen,target,estimatedMinutes:chosen.length*2,days,unseen:remaining,dailyCoverageTarget:perDay,shortfall:perDay!==null&&perDay>target,overdue:new Set(candidates.filter(x=>x.due).flatMap(x=>x.ids.filter(id=>c.concepts[id]?.due<=now))).size,available:candidates.length,metrics:m};
}
function progress(c,learning=[],now=Date.now()){
 const m=analyse(c),firstCorrect=new Set(),unique=new Set(),today=new Set();for(const a of c.attempts){const q=c.questions.find(q=>q.id===a.question_id);if(!q)continue;unique.add(q.id);if(a.selected_answer===q.answer_index)firstCorrect.add(q.id);if(dateKey(Date.parse(a.attempted_at))===dateKey(now))today.add(q.id)}
 const rows=[...new Map(learning.filter(validActivity).map(a=>[a.id,a])).values()],credited=new Set(rows.map(a=>a.kind+':'+a.reference)),xp=firstCorrect.size*10+credited.size*2;
 const coverage=m.total?Math.round(m.seen*100/m.total):0,accuracy=m.seen?Math.round(m.correct*100/m.seen):null;
 const reviewed=rows.filter(a=>a.kind==='recall'&&typeof a.value==='boolean'),todayReviews=reviewed.filter(a=>dateKey(a.at)===dateKey(now)).length;
 const badges=[...(unique.size>=1?['First original attempted']:[]),...(unique.size>=50?['50 originals explored']:[]),...(reviewed.length>=5?['Five recall checks']:[]),...(coverage>=50?['Half of available bank covered']:[])];
 const overdue=Object.values(c.concepts).filter(s=>s.due<=now).length;
 // Transparent planning indicator, not a validated readiness prediction or probability of passing.
 const indicator=accuracy===null?null:Math.round(.5*accuracy+.4*coverage+.1*(overdue===0?100:Math.max(0,100-overdue*5)));
 return {xp,level:Math.floor(xp/100)+1,next:100-xp%100,coverage,accuracy,indicator,seen:m.seen,total:m.total,badges,today:today.size,todayReviews,overdue,chapters:m.chapters,learning:rows.length};
}
function validActivity(a){return a&&typeof a.id==='string'&&a.id.length<=180&&['disease','rapid','flashcard','recall','treatment','hospital','diagnostics','station','tutor'].includes(a.kind)&&typeof a.reference==='string'&&a.reference.length<=160&&Number.isFinite(a.at)&&(a.value===undefined||typeof a.value==='boolean')}
function store(user,storage){const key='medverse-learning-v1:'+user,settings='medverse-study-settings-v1:'+user;function read(){try{const rows=JSON.parse(storage.getItem(key)||'[]');return Array.isArray(rows)?rows.filter(validActivity):[]}catch{return []}}
 return {read,preferences(){try{return prefs(JSON.parse(storage.getItem(settings)||'{}'))}catch{return prefs()}},save(p){storage.setItem(settings,JSON.stringify(prefs(p)))},add(a){if(!validActivity(a))throw Error('Invalid learning activity');const rows=read();if(!rows.some(x=>x.id===a.id))storage.setItem(key,JSON.stringify([...rows,a].slice(-1000)))}};
}
return {dateKey,prefs,daysUntil,latest,analyse,plan,progress,store,validActivity};
});
