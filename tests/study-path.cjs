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
// A tap from submitted feedback must preserve the result, score, remaining
// retries and disabled state. Coming back cannot award an extra answer.
const pathApp=()=>window.SozStudyUI.createStore(model);
const {terms}=window.SozStudyPath;
let linked=0;
for(const l of lessons)for(const row of l.rows){
 if(l.beginner){
  const items=terms(row);assert(items.length,row.az);
  for(const item of items){
   assert(item.en,item.text);
   assert(model.byWord.has(item.word)||window.SozAzMapData.places.some(p=>p.n===item.word),item.text);
  }
 }else assert(model.byWord.has(row.anchor)||model.byWord.has(window.SozPhraseBook.find(row.anchor)?.anchor));
 linked++;
}
assert.equal(linked,240);
assert.equal(model.byWord.get('çay').en,'tea');
assert(model.byWord.get('çay').bilingualSenses.some(r=>r.id==='river'&&r.en==='river'));
assert(model.byWord.get('hələlik').bilingualSenses.some(r=>r.id==='farewell'));
assert.equal(window.SozPhraseBook.find('Hələlik!').sense,'farewell');
go('#study/path/eat');
click('.path-bottom>.path-primary');select('I am eating');check();
assert.equal(find('.path-answer').dataset.outcome,'again');
assert.match(find('.path-parts').textContent,/iç \+ ir/);
const journalAtMiss=pathApp().exportJSON(),sameResult=find('.path-answer');
click('.path-resources>.path-link');
assert.equal($('mapReaderReturn').hidden,false);
assert.equal($('mapReaderReturn').getAttribute('href'),'#study/path/eat');
go('#study/path/eat');
assert.equal(find('.path-answer'),sameResult);assert.equal(pathApp().exportJSON(),journalAtMiss);
assert.equal($('mapReaderReturn').hidden,true);next();
assert.match(find('.path-big').textContent,/yeyirəm/);
go('#study/path/greet');
click('.path-bottom>.path-primary');select('good morning');check();
click('.path-resources>.path-link:last-child');
assert.match(window.location.hash,/^#study\/phrases/);
assert.equal($('studyPathBack').hidden,false);
assert.equal($('studyPathBack').getAttribute('href'),'#study/path/greet');
go('#study/path/greet');
assert.equal(find('.path-answer').dataset.outcome,'right');
assert.equal($('studyPathBack').hidden,true);
go('#study/phrases');assert.equal($('studyPathBack').hidden,true);

// The most recent attempt wins even for the very first miss, two answers
// recorded at the same instant and a journal restored from another device.
const recent=create();
recent.record({kind:'lesson',key:lessons[0].steps[0].key,channel:'recognize',correct:true});
recent.record({kind:'lesson',key:aile.steps[0].key,channel:'recognize',correct:false});
assert.equal(status(recent).next.lesson.id,'aile');
const imported=create();imported.importJSON(recent.exportJSON());
assert.equal(status(imported).next.lesson.id,'aile');

// A fresh mount simulates a reload. Save queue keys and assistance, never
// field contents. A failed daily review can have no more items due today.
const values=new Map(),tabStorage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
const reload=study=>mount({host,study,model,onChange(){},navigate(){},tabStorage});
const interrupted=create();
let savedRun=reload(interrupted);
savedRun.open('drinks');
select('çay');check();next();select('çay');check();next();
savedRun.close();savedRun=reload(interrupted);savedRun.open('drinks');
assert.match(find('h2').textContent,/milk/);
select('süd');check();assert.match(find('.path-nav').textContent,/4 XP/);next();
assert.match(find('h2').textContent,/water/);assert.match(find('.path-work').textContent,/Try again/);
select('su');check();next();assert(find('.path-pairs'));
savedRun.close();
const repeat=create();
record(repeat,row);now+=86400000;
savedRun=reload(repeat);savedRun.open('review');write('invented private text');
assert(![...values.values()].join('').includes('invented private text'));
assert.equal(status(repeat).due,0);
savedRun.close();savedRun=reload(repeat);savedRun.open();
assert.match(find('.path-review').textContent,/Resume review · 1 left/);
savedRun.open('review');assert.match(find('.path-work').textContent,/Try again/);
write(row.row.focus);next();assert.match(find('.path-finish').textContent,/1 tricky question/);
assert.equal(repeat.lesson(row.key).evidence.recall.unaided,1);
assert(!values.has('soz-path-run-v1:review'));
savedRun.close();
const drafted=create();savedRun=reload(drafted);savedRun.open('aile');
select('Grandma!');check();next();click('.path-input-area>.path-link');
find('.path-input').value='Can, nənə';savedRun.close();savedRun.open('aile');
assert.equal(find('.path-input').value,'Can, nənə');
savedRun.close();assert(![...values.values()].join('').includes('Can, nənə'));
drafted.record({kind:'lesson',key:aile.steps[1].key,channel:'recognize',correct:true});
savedRun.open('aile');assert(find('.path-blank-line'),'newer journal invalidates stale draft');
savedRun.close();
values.set('soz-path-run-v1:drinks','{"steps":[null],"todo":[null],"missed":[],"start":1}');
reload(interrupted).open('drinks');assert(find('.path-pairs'),'invalid checkpoint falls back to saved answers');
const denied={getItem(){throw Error();},setItem(){throw Error();},removeItem(){throw Error();}};
const limited=mount({host,study:create(),model,tabStorage:denied,onChange(){},navigate(){}});
limited.open('drinks');select('su');check();next();limited.close();limited.open('drinks');
assert.match(find('h2').textContent,/tea/);
console.log('PASS all 240 lesson rows linked, exact lesson returns, interrupted retries, same-day resume, stale data and denied storage.');
