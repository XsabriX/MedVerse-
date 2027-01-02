const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const R=require('../revision-core.js'),D=require('../revision-data.js');
const event=(id,at,correct=false,extra={})=>({id,kind:'answer',question:'q1',concepts:['appendicitis'],category:'diagnosis',correct,at,...extra});
test('concept intervals cover 10 minutes through 30 days and reset after mistakes',()=>{
  const events=[event('1',0)];let state=R.reduce(events);assert.equal(state.concepts.appendicitis.due,600000);
  for(let stage=1;stage<R.intervals.length;stage++){const due=state.concepts.appendicitis.due;events.push(event(String(stage+1),due,true,{question:'fresh-'+stage}));state=R.reduce(events);assert.equal(state.concepts.appendicitis.stage,stage);assert.equal(state.concepts.appendicitis.due,due+R.intervals[stage])}
  const at=state.concepts.appendicitis.due+1;events.push(event('reset',at));state=R.reduce(events);assert.equal(state.concepts.appendicitis.stage,0);assert.equal(state.concepts.appendicitis.due,at+600000);
  assert.deepEqual(R.reduce([...events,...events]),state);
});
test('correct answers before the review date do not advance the schedule',()=>{
  const s=R.reduce([event('wrong',1000),event('early',2000,true)]).concepts.appendicitis;
  assert.equal(s.stage,0);assert.equal(s.due,601000);
});
test('source explanations can supply exact option reasons without changing answer keys',()=>{
  const q={id:'q1',stem:'Which diagnosis?',options:['Alpha disease','Beta disease','Gamma disease'],answer_index:0,explanation:'ExplanationWhy correct: Source reason. Beta disease: Source beta reason. Gamma disease: Source gamma reason. Reference: Original reference'};
  const old=JSON.stringify(q),f=R.feedback(q,1,D,'c');assert.equal(f.rationale,'Source beta reason.');assert.equal(f.correctRationale,'Source reason.');assert.equal(f.originalRationales[2],'Source gamma reason.');assert.equal(JSON.stringify(q),old);
});
test('topic rules reject paediatric profile associations in adult pyloric disease',()=>{
  const q={id:'adult',stem:'A 50-year-old adult with pyloric stenosis.',options:['Fibrosis','Cancer'],answer_index:0};assert.ok(!R.identify(q,D,'c').ids.includes('pyloric-stenosis'));
  assert.equal(R.identify({...q,stem:'A 5-week infant with pyloric stenosis.'},D,'c').ids[0],'pyloric-stenosis');
});
test('personalized sessions prefer unseen original questions on the same concept',()=>{
  const make=id=>({id,chapter_id:'c',stem:'Appendicitis diagnosis?',options:['Appendicitis','Other'],answer_index:0});
  const qs=[make('seen'),make('unseen'),make('current')];const copy=JSON.stringify(qs);
  assert.deepEqual(R.related(qs,['appendicitis'],D,[{question_id:'seen'}],['current']).map(q=>q.id),['unseen','seen']);assert.equal(JSON.stringify(qs),copy);
});
test('revision storage is isolated by user and survives cloud failure',async()=>{
  const values=new Map(),storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
  const a=await R.createStore('a',storage,null,false).init();await a.add(event('one',100));
  const b=await R.createStore('b',storage,null,false).init();assert.equal(Object.keys(b.state().concepts).length,0);
  const reload=await R.createStore('a',storage,null,false).init();assert.equal(reload.events().length,1);
  const cloud=await R.createStore('a',storage,{from(){throw Error('offline')}},true).init();assert.match(cloud.status().warning,/Cloud/);assert.equal(cloud.events().length,1);
});
test('timed exams expose no explanation until submission',()=>{
  assert.equal(R.exposed('exam',false,1),false);assert.equal(R.exposed('exam',false,null),false);assert.equal(R.exposed('exam',true,1),true);assert.equal(R.exposed('tutor',false,1),true);
  const context={window:{MedRevision:R,MedRevisionData:D}};vm.createContext(context);vm.runInContext(fs.readFileSync(require.resolve('../revision-ui.js'),'utf8'),context);
  let cleared=false;context.window.MedRevisionUI.mount({replaceChildren(){cleared=true}},{mode:'exam',submitted:false,answer:1});assert.equal(cleared,true);
});
test('source-checked profiles and images include attribution and safe links',()=>{
  assert.ok(D.profiles.length>=6);for(const p of D.profiles){assert.equal(p.status,'source_checked');for(const s of p.sources)assert.equal(new URL(s.url).protocol,'https:');assert.ok(p.recall);assert.ok(p.mechanism.length>=3)}
  for(const i of D.images){assert.equal(i.verified,true);for(const key of ['url','source','licenseUrl'])assert.equal(new URL(i[key]).protocol,'https:');assert.ok(i.author&&i.license&&i.changes)}
});
test('unverified question bindings cannot override source keys or create clinical corrections',()=>{
  const q={id:'q',stem:'Unmapped',options:['Yes','No'],answer_index:1,clinical_correction:'Unverified correction'};
  const f=R.feedback(q,0,{...D,bindings:{q:{status:'pending',concepts:['appendicitis'],correction:{text:'No'}}}},'c');assert.equal(f.correction,null);assert.equal(q.answer_index,1);
});

test('renal enrichment keeps stone history stable and excludes contrast reactions',()=>{
  const q={id:'renal',stem:'Treatment of a renal stone greater than 2 cm?',options:['PCNL','Observation'],answer_index:0};
  const before=JSON.stringify(q);assert.ok(R.identify(q,D,'c').ids.includes('renal-stone'));assert.equal(JSON.stringify(q),before);
  const reaction={...q,stem:'A renal stone patient develops anaphylaxis immediately after injection of contrast.'};
  assert.ok(!R.identify(reaction,D,'c').profiles?.some(p=>p.id==='renal-stone'));
  assert.ok(!R.feedback(reaction,1,D,'c').profiles.some(p=>p.id==='renal-stone'));
  const p=D.profiles.find(p=>p.id==='renal-stone');assert.equal(p.images.length,2);assert.ok(p.rapidRows.length<=10);assert.match(p.initial,/pregnan/i);
});
