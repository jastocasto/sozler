'use strict';
const assert=require('node:assert/strict');
const {boot}=require('./galaxy-harness.cjs');
const h=boot({hash:'#study',width:390,height:790,reduced:true,configureWindow(w){w.URL=URL;w.Audio=class{play(){return Promise.resolve();}pause(){}};}});
const {window,model,$}=h;
const {keys,lessons,status,accepts}=window.SozStudyPath;
const doc=window.document,host=$('studyPath');
const find=s=>host.querySelector(s);
const click=s=>{const b=find(s);assert(b,s);assert(!b.disabled);b.click();};
function go(hash){window.location.hash=hash;window.dispatchEvent(new window.Event('hashchange'));}
function write(value){
 const field=find('.path-input');field.value=value;
 field.dispatchEvent(new window.Event('input',{bubbles:true}));
 check();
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
const {chapters,mount}=window.SozStudyPath;
const all=s=>Array.from(host.querySelectorAll(s));
const check=()=>click('.path-bottom>.path-primary');
const next=()=>click('.path-answer .path-primary');
const select=(text,selector='.path-option')=>{
 const b=all(selector).find(n=>(n.querySelector('.path-az')||n).textContent===text&&!n.disabled);
 assert(b,'Missing '+text+' from '+selector);b.click();
};
assert.equal(chapters.length,14);
assert.equal(lessons.length,50);
assert.equal(keys.length,332);
assert.equal(new Set(keys).size,keys.length);
assert.equal(new Set(lessons.map(l=>l.id)).size,lessons.length);
for(const c of chapters.slice(0,8)){
 assert.equal(c.items.length,4);assert(c.items[3].checkpoint);
}
for(const lesson of lessons){
 assert(lesson.note&&lesson.aim);
 if(!lesson.beginner||lesson.checkpoint)assert(lesson.sample&&lesson.say);
 for(const row of lesson.rows){
  assert(accepts(row,row.az)&&accepts(row,row.focus)&&!accepts(row,''),row.az);
  if(lesson.beginner)assert(row.en&&row.tip);
  else assert(model.byWord.has(row.anchor)||model.byWord.has(window.SozPhraseBook.find(row.anchor)?.anchor),row.anchor);
  assert(row.also.every(other=>accepts(row,other)));
 }
}
assert(accepts(lessons.find(l=>l.id==='ask').rows[4],'Nə yeyirsən?',true));
assert(accepts(lessons.find(l=>l.id==='order').rows[3],'Zəhmət olmasa, bir çay.',true));
const aile=lessons.find(l=>l.id==='aile');
assert(accepts(aile.rows[0],'AY NENE!'));
assert(!accepts(aile.rows[2],'ay baba',true));
assert(accepts(aile.rows[2],'ay baba haradasan',true));
assert(!accepts(aile.rows[2],'Ay baba, haradasan hardasan?'));
assert(accepts(lessons.find(l=>l.id==='catanda').rows[0],'chatan kimi'));
assert(!accepts(lessons.find(l=>l.id==='yon').rows[0],'səni'));
assert(!accepts(lessons.find(l=>l.id==='birlik').rows[0],'səndən'));

// Exercise the same routes as the phone, including a wrong answer and a reload.
const app=()=>window.SozStudyUI.createStore(model);
app().rateWord('alma',2);
doc.querySelector('.path-home').click();
assert.equal(all('.path-stop').length,4);
assert.equal(all('.path-stop:disabled').length,3);
click('.path-guide-btn');assert.match(host.textContent,/water/);
click('.path-guide>.path-link');click('.path-menu');assert.equal(all('.path-index-item').length,14);
click('.path-index-item');click('.path-stop[aria-current]');
assert.equal(all('.path-art').length,3);
assert.match(find('h2').textContent,/water/);
assert(find('.path-bottom>.path-primary').disabled);
select('çay');check();assert.equal(find('.path-answer').dataset.outcome,'again');next();
for(const word of ['çay','süd','su']){
 select(word);check();assert.equal(find('.path-answer').dataset.outcome,'right');next();
}
go('#study/path');assert.match(find('.path-stop').textContent,/Resume/);click('.path-stop');
assert(find('.path-pairs'));
select('su');select('milk');assert.match(host.textContent,/don’t match/);
for(const r of lessons[0].rows.slice(0,3)){select(r.en);select(r.az);}
check();assert.equal(find('.path-answer').dataset.outcome,'right');next();
assert(find('.path-audio'));click('.path-audio .path-link:last-child');
assert.match(find('h2').textContent,/water/);
select('su');check();next();
select('və','.path-gloss');assert.match(find('.path-gloss-note').textContent,/and/);
select('and','.path-pool button');click('.path-picked button');
for(const word of ['water','and','tea'])select(word,'.path-pool button');
check();next();click('.path-bottom>.path-link');
assert.equal(find('.path-answer').dataset.outcome,'again');next();
click('.path-input-area>.path-link');write('chay ve sud');next();
assert(find('.path-transfer details'));assert.equal(all('.path-week>span').length,7);
const saved=app(),first=status(saved);
assert.equal(first.finished,1);assert.equal(first.next.lesson.id,'snack');assert.equal(first.due,0);
assert.equal(first.xp,14);
assert.equal(saved.word('alma').rating,2);assert.equal(saved.words().length,1);
const helped=saved.lesson('path-drinks-build-4').evidence.recall;
assert.equal(helped.attempts,2);assert.equal(helped.unaided,0);
click('.path-primary');assert.match(find('h2').textContent,/bread/);
go('#study/phrases/'+encodeURIComponent('can nənə'));
const phrases=$('studyPhrases');
phrases.querySelector('.phrase-controls button').click();
assert.equal(phrases.querySelector('label').textContent,'Ay nənə! — _____?');

// Complete each exercise with the actual shuffled buttons, including repeated
// tiles and both directions of translation. Check every prompt has an answer.
let now=Date.parse('2026-10-03T09:00:00Z');
const create=()=>window.SozStudyModel.create({storage:null,now:()=>now,validLesson:id=>keys.includes(id)});
const journal=create();
const playerFor=study=>mount({host,model,study,onChange(){},navigate(){}});
const course=playerFor(journal);
for(const lesson of lessons){
 course.open(lesson.id);
 for(const {mode,row,key} of lesson.steps){
  if(mode==='discover'){
   assert.equal(find('.path-gloss-note').textContent,row.en);click('.path-bottom>.path-primary');
  }
  if(mode==='match'){
   for(const r of lesson.rows.slice(0,3)){
    select(r.az,'.path-pairs>div:first-child button');select(r.en,'.path-pairs>div:last-child button');
   }
  }else if(mode==='write'){write(row.focus);}
  else if(mode==='english'||mode==='build'){
   if(mode==='english'){
    // No unknown vocabulary in beginner reading prompts.
    const words=all('.path-gloss').map(b=>b.textContent).join(' ');
    assert.equal(words,row.az.replace(/[.,?!…]/gu,''),key);
   }
   const target=mode==='english'?row.en:row.az;
   for(const w of target.replace(/[.,?!…]/gu,'').split(/\s+/)){
    const lower=x=>x.toLocaleLowerCase(mode==='english'?'en':'az');
    const btn=all('.path-pool button').find(n=>!n.disabled&&lower(n.textContent)===lower(w));
    assert(btn,key+' cannot form '+w);btn.click();
   }
  }else select(['discover','meaning'].includes(mode)?row.en:row.az);
  if(mode!=='write')check();
  assert.equal(find('.path-answer').dataset.outcome,'right',key);next();
 }
 assert(find('.path-finish'),lesson.id);
}
assert.equal(status(journal).finished,lessons.length);assert.equal(status(journal).due,0);
const copy=create();copy.importJSON(journal.exportJSON());
assert.equal(status(copy).finished,lessons.length);
now+=86400000;
const round=status(copy);assert.equal(round.due,24+32+4*18);assert.equal(round.review.length,6);
assert(round.review.every((s,i)=>['write','build','match'].includes(s.mode)&&s.lesson!==round.review[i-1]?.lesson));
const record=(store,step,correct=true)=>store.record({kind:'lesson',key:step.key,
 channel:step.mode==='match'?'recognize':'recall',correct,condition:'independent'});
const [miss,hit]=round.review;
record(copy,miss,false);record(copy,hit);record(copy,hit);
assert.equal(copy.lesson(hit.key).evidence[hit.mode==='match'?'recognize':'recall'].due,'2026-10-07');
assert.equal(status(copy).due,round.due-2);
now+=86400000;assert.equal(status(copy).review[0].key,miss.key);
assert.equal(status(copy).finished,lessons.length);
// After two independent days, ask for a whole sentence. A requested cue
// must not push its next review out a week or count it as unaided.
const focused=create(),row=aile.steps[3];
record(focused,row);now+=86400000;record(focused,row);now+=3*86400000;
const player=playerFor(focused);
player.open('review');assert(!find('.path-blank-line'));
click('.path-scaffold');assert(find('.path-blank-line'));
write(row.row.focus);assert.equal(find('.path-answer').dataset.outcome,'right');
assert.equal(focused.lesson(row.key).evidence.recall.unaided,2);
now+=86400000;player.open('review');write(row.row.az);
assert.equal(focused.lesson(row.key).evidence.recall.unaided,3);
assert.equal(status(focused).due,0);
console.log('PASS 50 lessons, 332 exercises, audio fallback, feedback, saved progress, mixed reviews, spelling and dictionary links.');
