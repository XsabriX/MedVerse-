// Review helpers. Authorization is enforced by the database RPC, never by this module.
export const kinds=['question','explanation','chapter','image','disease','workspace'];
const https=s=>{try{const u=new URL(s);return typeof s==='string'&&s.startsWith('https://')&&!u.username&&!u.password}catch{return false}};
const normal=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const record=x=>x&&typeof x==='object'&&!Array.isArray(x);
const nonempty=x=>typeof x==='string'&&x.trim().length>0;
const originalFields=['id','chapter_id','subject_id','stem','options','answer_index','explanation','source_url'];
export function inspectImport(rows,existing=[]){
 if(!Array.isArray(rows)||rows.length>2000)throw Error('Import must contain at most 2,000 rows');
 const seen=new Set(existing.map(q=>normal(q.stem))),valid=[],issues=[];
 rows.forEach((q,index)=>{
   const key=normal(q?.stem);
   if(!record(q)||!nonempty(q.stem)||!key||!Array.isArray(q.options)||q.options.length<2||q.options.length>6||
      !q.options.every(nonempty)||!Number.isInteger(q.answer_index)||q.answer_index<0||q.answer_index>=q.options.length||
      !nonempty(q.explanation)||!https(q.source_url)||
      ['id','chapter_id','subject_id'].some(k=>Object.hasOwn(q,k)&&!nonempty(q[k])&&!Number.isSafeInteger(q[k]))){
     issues.push({index,reason:'Incomplete original or invalid reference'});return;
   }
   if(seen.has(key)){issues.push({index,reason:'Duplicate normalized stem'});return}
   const row=Object.fromEntries(originalFields.filter(k=>Object.hasOwn(q,k)).map(k=>[k,structuredClone(q[k])]));
   if(new TextEncoder().encode(JSON.stringify(row)).length>60000){issues.push({index,reason:'Record too large'});return}
   seen.add(key);valid.push(row);
 });
 return {valid,issues,received:rows.length};
}
export function canDecide(role,user,proposal){
 return Boolean(user&&proposal?.author&&proposal.author!==user&&proposal.status==='pending'&&
   (role==='clinical_reviewer'||(role==='administrator'&&proposal.kind==='chapter')));
}
export function validateProposal(p){if(!p||!kinds.includes(p.kind)||!https(p.source)||typeof p.permission!=='string'||!p.permission.trim()||!p.original||!p.proposal)return 'Source, content permission and immutable original snapshot are required';if(p.kind==='image'&&(!https(p.proposal.url)||!p.proposal.author||!https(p.proposal.licenseUrl)||!p.proposal.license))return 'Image author, HTTPS asset, license and license URL are required';if(p.kind==='question'&&inspectImport([p.proposal]).issues.length)return 'Question is incomplete';if(p.kind==='explanation'&&p.proposal.answer_index!==undefined&&p.proposal.answer_index!==p.original.answer_index)return 'Preserve the source answer key; record a separate sourced correction';if(p.kind==='workspace'&&(!p.proposal.test_report||!p.proposal.clinical_review))return 'Workspace requires a test report and independent clinical review';return null;}
export function adapter(db){return async(action,args={})=>{const r=await db.rpc('medverse_content_cms',{p_action:action,p_args:args});if(r.error)throw Error('Protected content management is unavailable. It remains locked.');if(r.data?.error)throw Error(r.data.error);return r.data;}}
