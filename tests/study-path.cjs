'use strict';
const assert=require('node:assert/strict');
const {boot}=require('./galaxy-harness.cjs');
const h=boot({hash:'#study',width:390,height:790,reduced:true,configureWindow(w){w.URL=URL;}});
const {window,model,$}=h;
const {keys,lessons,status,accepts}=window.SozStudyPath;
const doc=window.document,host=$('studyPath');
const find=s=>host.querySelector(s);
const click=s=>{const b=find(s);assert(b,s);assert(!b.disabled);b.click();};
function go(hash){window.location.hash=hash;window.dispatchEvent(new window.Event('hashchange'));}
function write(value){
 const field=find('.path-input');field.value=value;
 field.dispatchEvent(new window.Event('input',{bubbles:true}));
 find('.path-form').dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true}));
}
model.ensureText();
for(const alias of ['bismillah','bismila','bismilla','bismilah']){
 assert.equal(model.resolveWord(alias)?.w,'bismillah');
 assert.equal(window.SozPhraseBook.find(alias)?.phrase,'bismillah');
}
assert.equal(model.byWord.get('bismillah').bilingualSenses.length,4);
for(const who of ['nənə','baba']){
 const call=model.byWord.get('ay '+who),reply=model.byWord.get('can '+who);
 assert(call.en&&reply.en&&call.az&&reply.az);
 assert(model.related(call).some(r=>r.node.w===reply.w));
 for(const [entry,part] of [[call,'ay'],[reply,'can']]){
  const neighbors=model.related(entry).map(r=>r.node.w);
  assert(neighbors.includes(part)&&neighbors.includes(who));
 }
 assert.equal(window.SozPhraseBook.find('Can, '+who+'?').phrase,reply.w);
}
assert.equal(new Set(keys).size,lessons.length*6);
assert.equal(new Set(lessons.map(l=>l.chapter)).size,6);
for(const lesson of lessons){
 assert(lesson.sample&&lesson.say&&lesson.note);
 for(const row of lesson.rows){
  assert(accepts(row,row.az)&&accepts(row,row.focus)&&!accepts(row,''),row.az);
  assert(model.byWord.has(row.anchor)||model.byWord.has(window.SozPhraseBook.find(row.anchor)?.anchor),row.anchor);
  assert(row.also.every(other=>accepts(row,other)));
 }
}
assert(accepts(lessons[0].rows[0],'AY NENE!'));
assert(!accepts(lessons[0].rows[2],'ay baba',true));
assert(accepts(lessons[0].rows[2],'ay baba haradasan',true));
assert(!accepts(lessons[0].rows[2],'Ay baba, haradasan hardasan?'));
assert(accepts(lessons.find(l=>l.id==='catanda').rows[0],'chatan kimi'));
assert(!accepts(lessons.find(l=>l.id==='yon').rows[0],'səni'));
assert(!accepts(lessons.find(l=>l.id==='birlik').rows[0],'səndən'));

// Complete one lesson through the same route as the phone. A revealed answer
// must come back later, and reloading must not reset completed turns.
const app=()=>window.SozStudyUI.createStore(model);
app().rateWord('alma',2);
doc.querySelector('.path-home').click();
assert.equal(host.querySelectorAll('.path-chapter').length,6);
click('.path-primary');assert.equal(host.querySelectorAll('.path-example').length,3);
click('.path-primary');
[...host.querySelectorAll('.path-option')].find(b=>b.textContent==='Grandma!').click();
assert.equal(find('.path-answer').dataset.outcome,'right');
go('#study/path');click('.path-primary');
const token=w=>[...host.querySelectorAll('.path-pieces:not(.path-picked) button')].find(b=>b.textContent===w);
token('olub').click();click('.path-picked button');
assert(!token('olub').disabled);
for(const w of ['Can','nənə','nə','olub'])token(w).click();
click('.path-primary');assert.equal(find('.path-answer').dataset.outcome,'right');
assert.match(find('.path-resources').textContent,/can nənə/);
click('.path-primary');click('.path-question>.path-link');
assert.equal(find('.path-answer').dataset.outcome,'again');
for(const answer of ['ay baba','can nene','ay nene','can baba']){
 click('.path-primary');write(answer);
 assert.equal(find('.path-answer').dataset.outcome,'right',answer);
}
click('.path-primary');assert(find('.path-transfer details'));assert.equal(host.querySelectorAll('.path-week>span').length,7);
const saved=app(),first=status(saved);
assert.equal(first.finished,1);assert.equal(first.next.lesson.id,'sufre');assert.equal(first.due,0);
assert.equal(saved.word('alma').rating,2);assert.equal(saved.words().length,1);
const helped=saved.lesson('path-aile-write-0').evidence.recall;
assert.equal(helped.attempts,2);assert.equal(helped.unaided,0);
click('.path-primary');assert.equal(find('h2').textContent,'Süfrə başında');
go('#study/phrases/'+encodeURIComponent('can nənə'));
const phrases=$('studyPhrases');
phrases.querySelector('.phrase-controls button').click();
assert.equal(phrases.querySelector('label').textContent,'Ay nənə! — _____?');

// Fast-forward the Baku calendar. Saving and restoring, replaying a lesson
// today and getting a review wrong must all leave other skills intact.
let now=Date.parse('2026-10-03T09:00:00Z');
const create=()=>window.SozStudyModel.create({storage:null,now:()=>now,validLesson:id=>keys.includes(id)});
const journal=create();
const record=(store,step,correct=true)=>store.record({kind:'lesson',key:step.key,
 channel:step.mode==='write'?'recall':'recognize',correct,condition:'independent'});
for(const l of lessons)for(const step of l.steps)record(journal,step);
assert.equal(status(journal).finished,lessons.length);assert.equal(status(journal).due,0);
const copy=create();copy.importJSON(journal.exportJSON());
assert.equal(status(copy).finished,lessons.length);
now+=86400000;
const round=status(copy);assert.equal(round.due,4*lessons.length);assert.equal(round.review.length,6);
assert(round.review.every((s,i)=>s.mode==='write'&&s.lesson!==round.review[i-1]?.lesson));
const [miss,hit]=round.review;
record(copy,miss,false);record(copy,hit);record(copy,hit);
assert.equal(copy.lesson(hit.key).evidence.recall.due,'2026-10-07');
assert.equal(status(copy).due,round.due-2);
now+=86400000;assert.equal(status(copy).review[0].key,miss.key);
assert.equal(status(copy).finished,lessons.length);
// After two independent days, ask for a whole sentence. A requested cue
// must not push its next review out a week or count it as unaided.
const focused=create(),row=lessons[0].steps[3];
record(focused,row);now+=86400000;record(focused,row);now+=3*86400000;
const player=window.SozStudyPath.mount({host,model,study:focused,onChange(){},navigate(){}});
player.open('review');assert(find('.path-sentence').hidden);
click('.path-scaffold');assert(!find('.path-sentence').hidden);
write(row.row.focus);assert.equal(find('.path-answer').dataset.outcome,'right');
assert.equal(focused.lesson(row.key).evidence.recall.unaided,2);
now+=86400000;player.open('review');write(row.row.az);
assert.equal(focused.lesson(row.key).evidence.recall.unaided,3);
assert.equal(status(focused).due,0);
console.log('PASS lesson navigation, feedback, saved progress, mixed reviews, spelling, phrase practice and dictionary links.');
