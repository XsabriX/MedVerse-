(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MedRevision=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const intervals=[600000,86400000,259200000,604800000,1209600000,2592000000];
  const categories={diagnosis:'Incorrect diagnosis',clues:'Clinical clues',investigation:'Investigation',treatment:'Treatment',confusion:'Similar diseases',anatomy:'Anatomy',pathophysiology:'Pathophysiology',pharmacology:'Pharmacology',image:'Image interpretation',unclassified:'Not yet classified'};
  const normal=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  function fingerprint(q){let n=2166136261;for(const c of JSON.stringify([q.stem,q.options,q.answer_index]))n=Math.imul(n^c.charCodeAt(0),16777619)>>>0;return n.toString(16)}
  function includes(text,alias){return (' '+normal(text)+' ').includes(' '+normal(alias)+' ')}
  function task(q){const s=normal(q.stem);return /x ray|radiograph|mri|ct scan|histolog|blood smear|ecg|image shows/.test(s)?'image':/drug|pharmac|mechanism of action|adverse effect/.test(s)?'pharmacology':/investigation|diagnostic test|gold standard|confirm the diagnosis/.test(s)?'investigation':/treatment|management|next step|operation|surgical procedure/.test(s)?'treatment':/nerve|artery|anatomical|anatomy|ligament/.test(s)?'anatomy':/pathogenesis|pathophysiology|mechanism/.test(s)?'pathophysiology':/diagnosis|condition|disease/.test(s)?'diagnosis':'unclassified'}
  function identify(q,data,chapterId='unmapped'){
    const binding=data.bindings?.[q.id];
    if(binding?.status==='verified'&&binding.fingerprint===fingerprint(q))return {ids:binding.concepts.filter(id=>data.profiles.some(p=>p.id===id)),basis:'verified',binding};
    const answer=q.options?.[q.answer_index]||'';
    const applicable=p=>!(['pyloric-stenosis','intussusception'].includes(p.id)&&/\badult\b|\b(?:[2-9]\d|1[89])\s*(?:year|yr)/i.test(q.stem))&&(p.id!=='pyloric-stenosis'||/infant|baby|neonat|weeks?\b|months?\b/i.test(q.stem))&&(p.id!=='renal-stone'||!/immediately after|anaphyla|after injection of.*contrast/i.test(q.stem));
    const named=data.profiles.filter(p=>applicable(p)&&p.aliases.some(a=>includes(q.stem,a)));
    const answerNamed=data.profiles.filter(p=>applicable(p)&&p.aliases.some(a=>normal(answer)===normal(a)));
    const chosen=task(q)==='diagnosis'&&answerNamed.length===1?answerNamed:named.length===1?named:[];
    if(chosen.length)return {ids:chosen.map(p=>p.id),basis:'rule',binding:null};
    const topics=(data.topics||[]).filter(p=>applicable(p)&&p.aliases.some(a=>includes(q.stem,a)||normal(answer)===normal(a)));
    if(topics.length)return {ids:topics.slice(0,3).map(p=>p.id),basis:'rule',binding:null};
    const label=normal(answer);
    // A source-answer topic is a transparent fallback, not an inferred diagnosis.
    if(label.length>=5&&label.length<=90&&/[a-z]/.test(label)&&!/^(all|none|both|only|true|false|a and|b and|c and|above|below)\b/.test(label))return {ids:['source-topic:'+task(q)+':'+label.replace(/ /g,'-')],basis:'source_answer',binding:null};
    return {ids:['topic:'+chapterId+':'+task(q)],basis:'unmapped',binding:null};
  }
  function classify(q,a,data){
    const selected=data.profiles.find(p=>p.aliases.some(x=>normal(q.options?.[a])===normal(x)));
    const correct=data.profiles.find(p=>p.aliases.some(x=>normal(q.options?.[q.answer_index])===normal(x)));
    return selected&&correct&&selected.id!==correct.id?'confusion':task(q);
  }
  function feedback(q,a,data,chapterId){
    const match=identify(q,data,chapterId),profiles=match.ids.map(id=>data.profiles.find(p=>p.id===id)).filter(p=>p?.status==='source_checked');
    const binding=match.binding,original=sourceRationales(q);
    return {match,profiles,incorrect:Number.isInteger(a)&&a!==q.answer_index,category:classify(q,a,data),
      rationale:binding?.rationales?.[a]||original[a]||null,correctRationale:binding?.rationales?.[q.answer_index]||original[q.answer_index]||null,originalRationales:original,
      clue:binding?.clue||null,correction:binding?.correction||null,
      cues:profiles.flatMap(p=>p.clues.filter(c=>normal(q.stem).includes(normal(c))))};
  }
  function sourceRationales(q){
    const s=String(q.explanation||''),markers=[];
    q.options.forEach((option,index)=>{const label=String(option).replace(/^[A-E][.)]\s*/,'').trim();if(label.length<4)return;
      const at=s.toLowerCase().indexOf(label.toLowerCase()+':');if(at>=0)markers.push({at,start:at+label.length+1,index})});
    const correct=/why correct\s*:/i.exec(s);if(correct)markers.push({at:correct.index,start:correct.index+correct[0].length,index:q.answer_index});
    const end=/reference\s*:/i.exec(s);if(end)markers.push({at:end.index,start:end.index,index:null});
    markers.sort((a,b)=>a.at-b.at);const result={};
    markers.forEach((m,i)=>{if(m.index!==null){const text=s.slice(m.start,markers[i+1]?.at||s.length).trim();if(text)result[m.index]=text}});
    return result;
  }
  function exposed(mode,submitted,answer){return submitted===true||(mode==='tutor'&&Number.isInteger(answer))}
  function reduce(events,now=Date.now()){
    const concepts={},seen=new Set(),saved=new Set(),cards=new Set(),seenEvents=new Set(),labels=new Map();
    const sorted=[...events].filter(validEvent).sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id));
    for(const e of sorted){if(e.kind==='label')labels.set(e.question,e.category)}
    for(const e of sorted){
      if(seenEvents.has(e.id))continue;seenEvents.add(e.id);
      if(e.kind==='bookmark'){e.value?saved.add(e.question):saved.delete(e.question);continue}
      if(e.kind==='flashcard'){e.value?cards.add(e.question):cards.delete(e.question);continue}
      if(e.kind==='label')continue;
      if(e.kind==='answer')seen.add(e.question);
      for(const id of e.concepts){
        let s=concepts[id];
        if(e.kind==='queue'){if(!s)concepts[id]={id,stage:0,due:e.at,wrong:0,correct:0,questions:[e.question],category:labels.get(e.question)||e.category,at:e.at};continue}
        if(e.correct&&!s)continue;
        if(!s)s=concepts[id]={id,stage:0,due:e.at,wrong:0,correct:0,questions:[],category:e.category,at:e.at};
        if(!s.questions.includes(e.question))s.questions.push(e.question);
        s.category=labels.get(e.question)||e.category;s.at=e.at;
        if(!e.correct){s.wrong++;s.stage=0;s.due=e.at+intervals[0]}else{s.correct++;if(e.at>=s.due){s.stage=Math.min(s.stage+1,intervals.length-1);s.due=e.at+intervals[s.stage]}}
      }
    }
    return {concepts,seen,saved,cards,due:Object.values(concepts).filter(s=>s.due<=now).sort((a,b)=>a.due-b.due)};
  }
  function related(questions,concepts,data,attempts,exclude=[],subjectOf=()=>null,subject=null){
    const seen=new Set(attempts.map(a=>a.question_id)),excluded=new Set(exclude);
    const candidates=questions.filter(q=>!excluded.has(q.id)&&(subject===null||String(subjectOf(q))===String(subject))&&identify(q,data,q.chapter_id).ids.some(id=>concepts.includes(id)));
    return candidates.sort((a,b)=>Number(seen.has(a.id))-Number(seen.has(b.id))||String(a.id).localeCompare(String(b.id)));
  }
  function validEvent(e){return !!e&&typeof e.id==='string'&&e.id.length<=180&&typeof e.question==='string'&&e.question.length<=100&&Number.isFinite(e.at)&&['answer','queue','bookmark','flashcard','label'].includes(e.kind)&&Array.isArray(e.concepts)&&e.concepts.length<=5&&e.concepts.every(c=>typeof c==='string'&&c.length<=160)&&Object.hasOwn(categories,e.category)&&(e.kind!=='answer'||typeof e.correct==='boolean')&&(!['bookmark','flashcard'].includes(e.kind)||typeof e.value==='boolean')}
  function conceptTitle(id,data){return data.profiles.find(p=>p.id===id)?.name||data.topics?.find(p=>p.id===id)?.name||(id.startsWith('source-topic:')?'Source topic · '+id.split(':').slice(2).join(':').replace(/-/g,' '):'Unmapped chapter topic')}
  function merge(...lists){const m=new Map();for(const e of lists.flat())if(validEvent(e)&&!m.has(e.id))m.set(e.id,e);return [...m.values()].sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id))}
  function createStore(user,storage,client,cloud=false){
    const key='medverse-revision-v1:'+user;let events=[],warning='',cloudReady=false,loaded=false;
    const remoteIds=new Set();
    try{events=merge(JSON.parse(storage.getItem(key)||'[]'))}catch{warning='Local revision storage could not be read.'}
    const local=()=>{try{storage.setItem(key,JSON.stringify(events));return true}catch{warning='Revision changes could not be saved on this device.';return false}};
    async function sync(){
      if(!cloud)return;
      try{if(!loaded){let remote=[];for(let offset=0;;offset+=500){const r=await client.from('medverse_revision_events').select('*').eq('user_id',user).order('event_id').range(offset,offset+499);if(r.error)throw r.error;remote.push(...r.data.map(r=>r.payload));if(r.data.length<500)break}
          remote.forEach(e=>remoteIds.add(e.id));events=merge(remote,events);local();loaded=true}
        const pending=events.filter(e=>!remoteIds.has(e.id));
        for(let i=0;i<pending.length;i+=100){const batch=pending.slice(i,i+100);const r=await client.from('medverse_revision_events').upsert(batch.map(e=>({user_id:user,event_id:e.id,payload:e})),{onConflict:'user_id,event_id',ignoreDuplicates:true});if(r.error)throw r.error;batch.forEach(e=>remoteIds.add(e.id))}
        cloudReady=true;warning='';
      }catch{cloudReady=false;warning='Cloud revision sync is unavailable. Revision history is saved on this device.'}
    }
    return {async init(){await sync();return this},async addMany(list){if(!list.every(validEvent))throw Error('Invalid revision event');events=merge(events,list);local();await sync()},async add(e){if(!validEvent(e))throw Error('Invalid revision event');if(events.some(x=>x.id===e.id))return false;events=merge(events,[e]);local();await sync();return true},
      state:now=>reduce(events,now),events:()=>events.slice(),status:()=>({cloud:cloudReady,warning,local:!cloudReady}),sync};
  }
  return {intervals,categories,normal,fingerprint,identify,classify,feedback,sourceRationales,exposed,reduce,related,validEvent,merge,createStore,conceptTitle};
});
