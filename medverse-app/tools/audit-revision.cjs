'use strict';
// Input is a private normalized question export. Output contains aggregate counts only.
const fs=require('node:fs'),R=require('../revision-core.js'),D=require('../revision-data.js');
const path=process.argv[2];if(!path)throw Error('Supply a private normalized question JSON file.');
const questions=JSON.parse(fs.readFileSync(path,'utf8')),original=JSON.stringify(questions);
const report={questions:questions.length,sourceExplanations:0,sourceOptionRationales:0,clinicalProfileMatches:0,namedConceptMatches:0,sourceAnswerTopics:0,unmapped:0,curatedImageMatches:0,byConcept:{}};
for(const q of questions){const f=R.feedback(q,(q.answer_index+1)%q.options.length,D,q.chapter_id);
  if(q.explanation)report.sourceExplanations++;
  if(Object.keys(f.originalRationales).length)report.sourceOptionRationales++;
  if(f.profiles.length)report.clinicalProfileMatches++;
  if(f.match.basis==='unmapped')report.unmapped++;else if(f.match.basis==='source_answer')report.sourceAnswerTopics++;else report.namedConceptMatches++;
  if(f.profiles.some(p=>p.images.length))report.curatedImageMatches++;
  for(const id of f.match.ids)report.byConcept[id]=(report.byConcept[id]||0)+1;
}
if(original!==JSON.stringify(questions))throw Error('Question data changed during audit.');
console.log(JSON.stringify(report,null,2));
