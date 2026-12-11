const assert=require('node:assert/strict');
const {boot}=require('./galaxy-harness.cjs');
const h=boot({width:390,height:844,hash:'#study',reduced:true});
const {window,$}=h;
function go(hash){window.location.hash=hash;window.dispatchEvent(new window.Event('hashchange'));}
const items=window.SozCloze.items;
assert.equal(new Set(items.map(i=>i.id)).size,items.length);
for(const item of items){
 assert.equal(item.sentence.split('___').length,2);
 assert.equal(new Set([item.answer,...item.others]).size,3);
}
const home=$('studyToday');
home.querySelector('.desk-vocab .desk-tile').click();
assert.equal(window.location.hash,'#study/vocab');
$('studyVocab').querySelector('.vocab-deck-tile[data-deck="new"]').click();
assert.equal(window.location.hash,'#study/vocab/new');
const picker=$('deckWordLevel');
picker.value='A2';picker.dispatchEvent(new window.Event('change'));
assert.match($('studyVocab').querySelector('.vocab-word-level').textContent,/A2/);
go('#study');go('#study/vocab/new');
assert.equal($('deckWordLevel').value,'A2');
const desk=$('studyCloze');
go('#study/grammar/until');
const data=()=>items.find(i=>i.cue===desk.querySelector('.cloze-cue').textContent);
function choose(right){
 const q=data(),options=[...desk.querySelectorAll('.cloze-options button')];
 options.find(x=>(x.textContent===q.answer)===right).click();
 assert.equal(desk.querySelector('[data-result=correct]').textContent,q.answer);
 desk.querySelector('.study-cta').click();
 return q.id;
}
const missed=choose(false);
go('#study');go('#study/grammar/until');
assert.notEqual(data().id,missed);
choose(true);choose(true);
assert.match(desk.textContent,/Retry/);
assert.equal(data().id,missed);choose(true);
assert.match(desk.textContent,/2 of 3 correct on the first try/);
desk.querySelector('.study-cta').click();assert.match(desk.textContent,/1 \/ 3/);
go('#study/signals/explain');
const topics=new Set();
for(let i=0;i<10;i++){topics.add(data().topic);choose(true);}
assert.equal(topics.size,5);assert.match(desk.textContent,/10 of 10 correct/);
const store=window.SozStudyUI.createStore(h.model);assert(store.lesson('cloze-'+missed));
console.log('PASS Home level selection, sentence choice, persisted mistakes, targeted retry, fresh rounds, and contrasts within a focus.');
