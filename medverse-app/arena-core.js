/* Shared, dependency-free study logic. No question content is generated here. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MedArena = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  function shuffle(items, random = Math.random) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
  function latestAttempts(attempts) {
    const result = new Map();
    for (const a of attempts) {
      const previous = result.get(a.question_id);
      if (!previous || Date.parse(a.attempted_at || '') >= Date.parse(previous.attempted_at || '') ||
          !Number.isFinite(Date.parse(previous.attempted_at || ''))) result.set(a.question_id, a);
    }
    return result;
  }
  function dueAt(attempt) {
    if (!attempt) return 0;
    const time = Date.parse(attempt.attempted_at || '');
    return Number.isFinite(time) ? time : 0;
  }
  function reviewSchedule(attempts, question) {
    const history=attempts.filter(a=>a.question_id===question.id)
      .sort((a,b)=>dueAt(b)-dueAt(a));
    if(!history.length)return null;
    let consecutive=0;
    for(const a of history){if(a.selected_answer!==question.answer_index)break;consecutive++}
    const days=[1,3,7,14,30][Math.min(consecutive,4)];
    return {due:dueAt(history[0])+days*86400000,days,consecutive};
  }
  function seededShuffle(items, seed) {
    let state=2166136261;
    for(const c of String(seed))state=Math.imul(state^c.charCodeAt(0),16777619)>>>0;
    return shuffle(items,()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296});
  }
  function selectQuestions(questions, options, context) {
    const { subject = 'all', chapter = 'all', mode = 'all', search = '', count = 'all' } = options;
    const last = latestAttempts(context.attempts || []);
    const saved = new Set((context.bookmarks || []).map(b => b.question_id));
    const visual = new Set(context.visualIds || []);
    const weak = new Set(context.weakChapterIds || []);
    const now = context.now ?? Date.now();
    const term = search.trim().toLowerCase();
    const histories=new Map();
    if(mode==='due')for(const a of context.attempts||[]){
      if(!histories.has(a.question_id))histories.set(a.question_id,[]);
      histories.get(a.question_id).push(a);
    }
    return questions.filter(q => {
      if (subject !== 'all' && String(context.subjectOf(q)) !== String(subject)) return false;
      if (chapter !== 'all' && q.chapter_id !== chapter) return false;
      if (!String(q.stem || '').toLowerCase().includes(term)) return false;
      const a = last.get(q.id);
      if (mode === 'unseen') return !a;
      if (mode === 'wrong') return !!a && a.selected_answer !== q.answer_index;
      if (mode === 'saved') return saved.has(q.id);
      if (mode === 'weak') return weak.has(q.chapter_id);
      if (mode === 'visual') return visual.has(q.id);
      if (mode === 'due') return !!a && reviewSchedule(histories.get(q.id)||[], q).due <= now;
      return true;
    }).slice();
  }
  function validSession(saved, userId, availableIds) {
    return !!saved && saved.version === 1 && saved.userId === userId &&
      Array.isArray(saved.ids) && saved.ids.length > 0 &&
      new Set(saved.ids).size === saved.ids.length && saved.ids.every(id => availableIds.has(id)) &&
      Array.isArray(saved.answers) && saved.answers.length === saved.ids.length &&
      Array.isArray(saved.attemptIds) && saved.attemptIds.length === saved.ids.length &&
      Number.isInteger(saved.index) && saved.index >= 0 && saved.index < saved.ids.length &&
      Number.isFinite(saved.started) && ['tutor', 'exam'].includes(saved.mode);
  }
  function remainingSeconds(deadline, now = Date.now()) {
    return deadline ? Math.max(0, Math.ceil((deadline - now) / 1000)) : null;
  }
  function summarize(answers, questions) {
    const answered = answers.filter(a => Number.isInteger(a)).length;
    const correct = answers.reduce((n, a, i) => n + (Number.isInteger(a) && a === questions[i]?.answer_index ? 1 : 0), 0);
    return { answered, correct, total: questions.length, accuracy: questions.length ? Math.round(100 * correct / questions.length) : 0 };
  }
  // Insert-only writes work with the existing RLS grants. Stable IDs make retries safe.
  async function insertOnce(client, table, records, identityFields) {
    const result=[];
    for(let offset=0;offset<records.length;offset+=50){
      const batch=records.slice(offset,offset+50);
      let pending=batch,found=[];
      for(let retry=0;pending.length&&retry<3;retry++){
        const write=await client.from(table).insert(pending).select();
        if(!write.error){found.push(...write.data);pending=[];break}
        if(write.error.code!=='23505')throw write.error;
        const read=await client.from(table).select().in('id',pending.map(r=>r.id)).eq('user_id',pending[0].user_id);
        if(read.error)throw read.error;
        const existing=new Map(read.data.map(r=>[r.id,r]));
        for(const r of pending){const old=existing.get(r.id);if(old){
          if(!identityFields.every(k=>old[k]===r[k]))throw Error('Saved record differs from this session.');
          found.push(old);
        }}
        pending=pending.filter(r=>!existing.has(r.id));
      }
      if(pending.length)throw Error('Could not save records after retrying.');
      result.push(...found);
    }
    return result;
  }
  return { shuffle, seededShuffle, latestAttempts, reviewSchedule, selectQuestions, validSession, remainingSeconds, summarize, insertOnce };
});
