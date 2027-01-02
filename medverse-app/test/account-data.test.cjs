const test=require('node:test'),assert=require('node:assert/strict'),A=require('../account-data.js');
test('supplemental records omit foreign owners and unknown fields',()=>{
  const rows=[{id:'mine',access_token:'private',stem:'private'},{id:'private',user_id:'different'}];
  const data=A.personalExport({user:'one',profile:{id:'one'},revisionEvents:rows,learning:rows,preferences:{minutes:25,unrelated:'private'}});
  assert.deepEqual(data.revision_events,[{id:'mine'}]);
  assert.deepEqual(data.learning_activity,[{id:'mine'}]);
  assert.deepEqual(data.study_preferences,{minutes:25});
});
test('personal export strictly filters ownership and excludes auth and bank content',()=>{const c={user:'a',profile:{id:'a',full_name:'Fixture',academic_year:5,password:'secret',access_token:'secret'},attempts:[{user_id:'a',id:'own',question_id:'q',selected_answer:0,answer_index:1,stem:'Restricted stem'},{user_id:'b',id:'other'},{id:'missing-owner'}],bookmarks:[{user_id:'b',question_id:'secret'},{user_id:'a',question_id:'own'}],examSessions:[{user_id:'b',id:'hidden'},{user_id:'a',id:'own'}],revisionEvents:[],learning:[]};const before=JSON.stringify(c),out=A.personalExport(c,0);assert.equal(out.attempts.length,1);assert.equal(out.bookmarks.length,1);assert.equal(out.exam_sessions.length,1);assert.equal(out.exported_at,'1970-01-01T00:00:00.000Z');assert.ok(!JSON.stringify(out).includes('secret'));assert.ok(!JSON.stringify(out).includes('Restricted stem'));assert.equal(JSON.stringify(c),before);assert.throws(()=>A.personalExport({...c,user:'b'}),/signed-in account/)});
