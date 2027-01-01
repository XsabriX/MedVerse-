export const ranks=['Medical Explorer','Medical Scholar','Clinical Trainee','Clinical Analyst','Diagnostic Expert','Clinical Master','MedVerse Legend'];
export const thresholds=[0,50,150,300,600,1000,1500];
export function progression(summary){
  const xp=Math.max(0,Number(summary.xp)||0);
  const level=thresholds.reduce((n,t,i)=>xp>=t?i:n,0);
  const badges=[summary.unique>=10?'Ten questions':null,summary.correct>=10?'Ten correct':null,
    summary.today>=5?'Daily mission':null,summary.week>=20?'Weekly challenge':null].filter(Boolean);
  return {xp,level,rank:ranks[level],next:thresholds[level+1]??null,badges};
}
export function summarizeRewards(records,now=Date.now()){
  const unique=new Map();
  for(const r of records){const old=unique.get(r.question);if(!old)unique.set(r.question,{...r});
    else old.correct=old.correct||r.correct}
  const list=[...unique.values()],date=new Date(now);
  const day=Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate());
  const week=day-((date.getUTCDay()+6)%7)*86400000;
  const correct=list.filter(r=>r.correct).length;
  return {unique:list.length,correct,xp:list.length*10+correct*5,today:list.filter(r=>r.at>=day).length,week:list.filter(r=>r.at>=week).length};
}
