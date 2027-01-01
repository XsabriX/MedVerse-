export const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function startCase(c){return {caseId:c.id,index:0,first:[],answered:false,complete:false}}
export function chooseCase(state,c,choice){
  if(state.complete||state.answered||!['action','unsafe'].includes(choice))return state;
  return {...state,first:[...state.first,{category:c.steps[state.index].category,correct:choice==='action'}],answered:true};
}
export function advanceCase(state,c){
  if(!state.answered||state.complete)return state;
  if(state.index===c.steps.length-1)return {...state,complete:true};
  return {...state,index:state.index+1,answered:false};
}
export function caseScore(state){
  const result={reasoning:[0,0],investigation:[0,0],treatment:[0,0],safety:[0,0]};
  for(const a of state.first){if(result[a.category]){result[a.category][1]++;if(a.correct)result[a.category][0]++}}
  return result;
}
