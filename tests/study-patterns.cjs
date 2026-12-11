const assert = require('node:assert/strict');
const {boot} = require('./galaxy-harness.cjs');

const h = boot({width:390,height:844,hash:'#study/resources',reduced:true});
const {window,$} = h;
const desk = $('studyDaily'), host = $('studyGrammarPatterns');
const {patterns,lessonKey,compose} = window.SozStudyPatterns;
const engines = {
 engine:window.ConjugationEngine.create(window.ConjugationEngine.withDictionary(window.WORD_CONJUGATIONS,h.model)),
 english:window.ConjugationEnglish, harmony:window.ConjugationEngine.harmony
};
const pattern = id => patterns.find(item => item.id === id);
const build = (id,example,person,tense) => compose(engines,pattern(id),pattern(id).examples[example],person,tense);

for (const item of patterns) for (const example of item.examples) {
 for (const tense of ['past','present','future']) for (let person=0;person<6;person++) {
  const sentence = compose(engines,item,example,person,tense);
  assert(sentence.before && sentence.phrase && sentence.after && sentence.translation);
  assert.doesNotMatch(sentence.translation,/undefined|pending/u);
 }
}
assert.equal(build('as-soon-as',0,3,'future').phrase,'çatan kimi');
assert.equal(build('as-soon-as',0,3,'future').translation,'We will open the window as soon as we get home.');
assert.equal(build('until',0,0,'past').translation,'I listened to music until I got home.');
assert.equal(build('while-doing',0,0,'present').phrase,'gedə-gedə');
assert.equal(build('while-doing',1,3,'future').phrase,'danışa-danışa');
assert.equal(build('while-doing',1,3,'future').after,'evə gedəcəyik');
assert.deepEqual([0,1,2,3,4,5].map(person=>build('whether',0,person,'present').phrase),[
 'olub-olmadığımı','olub-olmadığını','olub-olmadığını','olub-olmadığımızı','olub-olmadığınızı','olub-olmadıqlarını'
]);
assert.equal(build('whether',1,2,'present').phrase,'olub-olmadığı');
assert.equal(build('whether',3,2,'past').phrase,'gəlib-gəlməyəcəyini');
assert.equal(build('whether',3,2,'past').translation,'Aysel asked whether he would come to class.');
assert.equal(build('the-thing-i-did',0,3,'present').phrase,'oxuduğumuz');

desk.querySelector('.grammar-pattern-intro button').click();
assert.equal($('studyHeading').textContent,'Grammar patterns');
const sentence = () => host.querySelector('.pattern-sentence').textContent;
const controls = () => host.querySelectorAll('select');
function choose(index,value) {
 const control = controls()[index];control.value = value;
 control.dispatchEvent(new window.Event('change',{bubbles:true}));
}
assert.equal(sentence(),'Mən gedə-gedə kitab oxuyuram.');
const wheel = host.querySelector('.pattern-wheel');
h.pointer('pointerdown',1,230,160,wheel);h.pointer('pointerup',1,140,160,wheel);
assert.equal(sentence(),'Sən gedə-gedə kitab oxuyursan.');
h.pointer('pointerdown',2,215,200,wheel);h.pointer('pointerup',2,218,110,wheel);
assert.equal(sentence(),'Sən gedə-gedə kitab oxuyacaqsan.');
const earlier = host.querySelector('[aria-label="Earlier tense"]');
h.pointer('pointerdown',3,25,125,earlier);h.pointer('pointerup',3,25,125,earlier);
const tapClick = new window.Event('click',{bubbles:true});tapClick.detail = 1;
earlier.dispatchEvent(tapClick);
assert.equal(sentence(),'Sən gedə-gedə kitab oxuyursan.');
host.querySelector('[aria-label="Later tense"]').click();
choose(1,'1');
assert.equal(sentence(),'Sən telefonda danışa-danışa evə gedəcəksən.');
choose(0,'whether');
assert.equal(window.location.hash,'#study/patterns/whether');
assert.equal(sentence(),'Aysel onun evdə olub-olmadığını yoxlayır.');
assert.match(host.querySelector('.pattern-breakdown').textContent,/accusative ending here is -nı/);
choose(1,'1');
assert.equal(sentence(),'Onun evdə olub-olmadığı məlum deyil.');
assert.match(host.querySelector('.pattern-breakdown').textContent,/nominative/);
host.querySelector('.pattern-people').children[4].click();
assert.equal(sentence(),'Sizin evdə olub-olmadığınız məlum deyil.');
host.querySelector('.pattern-quiz-options button').click();
assert.match(host.querySelector('.pattern-quiz-feedback').textContent,/^Correct/);
const store = window.SozStudyUI.createStore(h.model);
assert.equal(store.lesson(lessonKey('whether')).evidence.recognize.correct,1);
window.location.hash = '#study/progress';
window.dispatchEvent(new window.Event('hashchange'));
assert.equal($('studyHeading').textContent,'Söz ehtiyatı');
assert.match($('studyVocab').querySelector('.vocab-week-summary').textContent,/1 cavab/);
assert.equal(h.errors.length,0);
console.log('PASS all grammar frames, both swipe axes, person and verb changes, case breakdowns, and recorded practice.');
