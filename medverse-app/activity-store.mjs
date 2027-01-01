// Local preview activity only. Never store answers, free text or patient information here.
export const activityKinds=['hospital','diagnostics','station','viva','tutor','library','treatment','disease'];
const validId=x=>typeof x==='string'&&/^[a-zA-Z0-9:_-]{1,100}$/.test(x);
const key=scope=>'medverse-preview-activity-v1:'+scope;
export function readActivity(scope,storage=globalThis.localStorage){
  if(!validId(scope))return [];
  try{const a=JSON.parse(storage.getItem(key(scope))||'[]');return Array.isArray(a)?a.filter(valid):[]}catch{return []}
}
function valid(a){return a&&activityKinds.includes(a.kind)&&validId(a.reference)&&validId(a.run)&&
  Number.isInteger(a.score)&&Number.isInteger(a.total)&&a.total>0&&a.score>=0&&a.score<=a.total&&Number.isFinite(a.at)}
export function recordActivity(scope,event,storage=globalThis.localStorage,now=Date.now()){
  const row={kind:event.kind,reference:event.reference,run:event.run,score:event.score,total:event.total,at:now};
  if(!validId(scope)||!valid(row))return false;
  try{const rows=readActivity(scope,storage);if(rows.some(x=>x.run===row.run))return false;
    storage.setItem(key(scope),JSON.stringify([row,...rows].slice(0,500)));return true}catch{return false}
}
export function summarizeActivity(rows){
  return activityKinds.map(kind=>{const group=rows.filter(r=>r.kind===kind);
    return {kind,sessions:group.length,score:group.reduce((n,r)=>n+r.score,0),total:group.reduce((n,r)=>n+r.total,0)}});
}
export function newActivityRun(){return crypto.randomUUID()}
