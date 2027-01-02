(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MedAccount=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';const select=(o,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(o,k)).map(k=>[k,o[k]]));
function personalExport(c,now=Date.now()){
 if(!c.user||c.profile?.id!==c.user)throw Error('The export must belong to the signed-in account.');
 const own=rows=>(rows||[]).filter(x=>x.user_id===c.user);
 return {format:'medverse-personal-progress',version:1,exported_at:new Date(now).toISOString(),profile:select(c.profile,['id','full_name','academic_year','created_at']),attempts:own(c.attempts).map(a=>select(a,['id','question_id','selected_answer','time_seconds','attempted_at'])),bookmarks:own(c.bookmarks).map(a=>select(a,['question_id','created_at'])),exam_sessions:own(c.examSessions).map(a=>select(a,['id','subject_id','total_questions','correct_answers','time_seconds','completed_at'])),revision_events:c.revisionEvents||[],learning_activity:c.learning||[],study_preferences:c.preferences||{},limits:['No authentication tokens or passwords are exported.','Original question-bank contents and other students are excluded.','Private library documents, notebooks and sandbox room data are outside this export.']};
}
function download(data){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='medverse-progress-'+data.exported_at.slice(0,10)+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
return {personalExport,download};
});
