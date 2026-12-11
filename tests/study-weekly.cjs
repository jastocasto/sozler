const assert=require('node:assert/strict');
const {boot}=require('./galaxy-harness.cjs');
const h=boot({hash:'#study',reduced:false}),{$,window,model}=h;
const go=(hash)=>{window.location.hash=hash;window.dispatchEvent(new window.Event('hashchange'));};
const change=select=>select.dispatchEvent(new window.Event('change'));
const rate=grade=> $('studyVocab').querySelector('.vocab-rate[data-rating="'+grade+'"]').click();
// The home card opens the vocabulary page; the new-word choices live on the new-words page.
const openNew=()=>{$('studyToday').querySelector('.desk-vocab button').click();$('studyVocab').querySelector('.vocab-deck-tile[data-deck="new"]').click();};
openNew();
assert.equal($('studyHeading').textContent,'Yeni sözlər');
const picker=$('deckWordLevel');
assert.equal(picker.value,'auto');
assert.equal(picker.querySelectorAll('option').length,17);
for(let band=1;band<=10;band++){
 const select=$('deckWordLevel');select.value='rank-'+band;change(select);
 const key=$('studyVocab').querySelector('h2').textContent;
 const rank=model.frequency(model.byWord.get(key)).rank;
 assert.equal(rank,(band-1)*1000+1,'First rank in band '+band);
}
go('#study');openNew();
$('deckWordLevel').value='auto';change($('deckWordLevel'));model.ensureText();
const words=[];
for(let i=1;i<=10;i++){
 const key=$('studyVocab').querySelector('h2').textContent;words.push(key);
 assert.equal(model.frequency(model.byWord.get(key)).rank,i);rate(i%4);
}

assert.equal($('studyVocab').querySelector('.vocab-finish-title').textContent,'Afərin!');
assert($('studyVocab').querySelector('.vocab-fireworks'));assert.match($('studyVocab').textContent,/Daha 10 sözlə/);
$('studyVocab').querySelector('.vocab-card-actions .study-cta').click();
assert.equal(model.frequency(model.byWord.get($('studyVocab').querySelector('h2').textContent)).rank,11);
go('#study');assert.match($('studyToday').querySelector('.desk-vocab').textContent,/10 \/ 20/);

const schedule=window.SozWeeklyGrammar.schedule;
assert.equal(schedule('2026-11-30').topic.id,'progression');
assert.equal(schedule('2026-12-06').topic.id,'progression');
assert.equal(schedule('2026-12-07').topic.id,'until');
assert.equal(schedule('2026-12-14').topic.id,'as-soon');
assert.equal(new Set(Array.from({length:7},(_,i)=>schedule('2026-12-0'+(i+1)).examples[0][0])).size,7);
const store=window.SozStudyUI.createStore(model),day=store.day(),{topic,examples,week}=schedule(day);
const prefix='weekly:'+day+':'+topic.id+':';
const host=$('studyWeekly');go('#study/weekly');
assert.equal(host.querySelector('mark').textContent,examples[0][1]);assert(host.textContent.includes(topic.usage));
host.querySelector('.study-cta').click();
const gap=examples[1],choices=[...host.querySelectorAll('.weekly-options button')];
choices.find(b=>b.textContent!==gap[1]).click();choices.find(b=>b.textContent===gap[1]).click();
host.querySelector('.weekly-feedback button').click();
go('#study');go('#study/weekly');
assert.equal(host.querySelector('.weekly-work h3').textContent,'Tərcümə et');
const sample=examples[2][0].replace('___',examples[2][1]);
host.querySelector('textarea').value=sample;
host.querySelector('.weekly-work .study-button').click();assert.match(host.querySelector('.weekly-feedback').textContent,/Düzdür/);
host.querySelector('.weekly-feedback button').click();
const input=host.querySelector('textarea');input.value='Salam';
host.querySelector('.weekly-work .study-button').click();assert(!host.querySelector('.weekly-feedback button'));
const own=examples[0][0].replace('___',examples[0][1]);
input.value=own.replace(' ','\n');
host.querySelector('.weekly-work .study-button').click();host.querySelector('.weekly-feedback button').click();
assert.equal(host.querySelector('.weekly-own').textContent,own);
host.querySelector('.study-button').click();
store.refresh();
assert.equal(store.attempt(prefix+1).condition,'supported');
assert.equal(store.attempt(prefix+2).response,sample);assert.equal(store.attempt(prefix+3).selfReported,true);
assert(store.hasAttempt('weekly-use:'+week+':'+day));
go('#study');assert.match($('studyToday').querySelector('.desk-weekly').textContent,/4\/4/);
const saved=window.SozStudyModel.create({storage:null});saved.importJSON(store.exportJSON());assert.equal(saved.attempt(prefix+3).response,own);
console.log('PASS ranked vocabulary boundaries, ten-card celebration and continuation, weekly rotation, retries, writing and saved progress');
