/* Test fixtures only. These are not medical examination questions. */
(function(){
  const uid='fixture-student', chapterId='fixture-chapter';
  const initial={
    profiles:[{id:uid,full_name:'Test Student',academic_year:5}],
    chapters:[{id:chapterId,subject_id:3,name:'Test chapter'}],
    questions:window.MEDVERSE_TEST_QUESTIONS||Array.from({length:4},(_,i)=>({id:'fixture-'+i,chapter_id:chapterId,approved:true,
      stem:'Interface test fixture '+(i+1),options:['Option A','Option B','Option C','Option D'],
      answer_index:i%4,explanation:'Fixture explanation '+(i+1)})),
    attempts:[],bookmarks:[],question_images:[]
  };
  const fixtureKey=window.MEDVERSE_TEST_QUESTIONS?'mv-private-bank-fixture':'mv-fixture-db';
  let data;try{data=JSON.parse(sessionStorage.getItem(fixtureKey))||initial}catch{data=initial}
  const persist=()=>sessionStorage.setItem(fixtureKey,JSON.stringify(data));
  const session={user:{id:uid,user_metadata:{full_name:'Test Student',academic_year:5}}};
  class Query{
    constructor(table){this.table=table;this.filters=[];this.op='read';this.max=Infinity;this.start=0}
    select(){return this} eq(k,v){this.filters.push([k,v]);return this}
    order(k){this.sort=k;return this} range(a,b){this.start=a;this.max=b-a+1;return this}
    limit(n){this.max=n;return this} maybeSingle(){this.one=true;return this} single(){this.one=true;return this}
    insert(v){this.op='insert';this.value=v;return this}
    upsert(v){this.op='upsert';this.value=v;return this} delete(){this.op='delete';return this}
    async run(){
      const table=data[this.table]||(data[this.table]=[]);
      let result=table.filter(r=>this.filters.every(([k,v])=>r[k]===v));
      if(this.op==='insert'||this.op==='upsert'){
        result=[].concat(this.value).map(v=>{
          const row={...v,id:v.id||crypto.randomUUID(),attempted_at:v.attempted_at||new Date().toISOString()};
          const at=table.findIndex(r=>r.id===row.id);
          if(at>=0)table[at]={...table[at],...row};else table.push(row);
          return row;
        });persist();
      }else if(this.op==='delete'){
        for(const r of result){const i=table.indexOf(r);if(i>=0)table.splice(i,1)}persist();
      }else{
        if(this.sort)result.sort((a,b)=>String(a[this.sort]).localeCompare(String(b[this.sort])));
        result=result.slice(this.start,this.start+this.max);
      }
      return {data:this.one?(result[0]||null):result,error:null};
    }
    then(resolve,reject){return this.run().then(resolve,reject)}
  }
  window.supabase={createClient:()=>({from:t=>new Query(t),auth:{
    onAuthStateChange:cb=>queueMicrotask(()=>cb('INITIAL_SESSION',session)),
    signOut:async()=>({error:null})
  }})};
})();
