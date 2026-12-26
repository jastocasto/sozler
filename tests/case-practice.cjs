'use strict';
const assert=require('node:assert/strict');
const {boot}=require('./galaxy-harness.cjs');
const cases=require('../dist/case-sentences.js');
const conjugation=require('../dist/conjugation-engine.js');
const {window,model,$,errors}=boot({hash:'#study/forms',reduced:true});
const host=$('studyForms'),get=selector=>host.querySelector(selector);
const go=hash=>{window.location.hash=hash;window.dispatchEvent(new window.Event('hashchange'));};
const store=window.SozStudyUI.createStore(model);
const progress=()=>{store.refresh();return store.summary(model.nodes.length);};
const sentences=new Set();
for(const verb of cases.verbs){
 const entry=window.SozVerbCases.forWord(model.byWord.get(verb));
 for(const [i,subject] of cases.subjects.entries())for(const object of cases.objects){
  if(!cases.allowed(subject,object))continue;
  const {slot}=cases.build(verb,subject,object);
  assert(entry?.frames.some(f=>f.split('+').includes(slot==='action'?'dat':slot)),verb+' '+slot);
  for(const action of slot==='action'?cases.actions:['danışmaq']){
   const item=cases.build(verb,subject,object,action);
   const stem=verb.slice(0,-3);
   const vowelStem=stem.endsWith(' et')?stem.slice(0,-1)+'d':undefined;
   assert.equal(item.predicate,conjugation.make({stem,vowelStem},'present',i,false),item.az);
   assert.equal(item.choices.filter(x=>x===item.answer).length,1);
   assert.equal(item.parts.join(''),item.answer);
   assert(item.az.includes(' '+item.answer+' ')&&item.en&&!item.en.includes('undefined'));
   sentences.add(item.az);
  }
 }
}
assert.equal(sentences.size,1848);
assert.equal(cases.build('sual vermək','mən','sən').en,'I am asking you a question');
assert.equal(cases.build('dərs almaq','biz','sən').az,'Biz səndən dərs alırıq');
assert.equal(cases.build('dərs vermək','biz','sən').az,'Biz sənə dərs veririk');
assert.equal(cases.build('bənzəmək','mən','sən').az,'Mən sənə bənzəyirəm');
assert.equal(cases.build('qarşılaşmaq','siz','mən').az,'Siz mənimlə qarşılaşırsınız');
assert.equal(cases.build('fərqlənmək','biz','onlar').az,'Biz onlardan fərqlənirik');
assert.equal(cases.build('dəstəkləmək','mən','sən').az,'Mən səni dəstəkləyirəm');
assert.equal(cases.build('görmək','o','o'),undefined);
assert.equal(cases.build('icazə vermək','o','mən','getmək').az,'O mənim getməmə icazə verir');
assert.equal(cases.build('imkan vermək','mən','o').az,'Mən onun danışmasına imkan verirəm');
assert.equal(cases.build('imkan vermək','onlar','biz','gəlmək').answer,'gəlməmizə');
assert.equal(cases.build('görmək','biz','siz').az,'Biz sizi görürük');
assert.equal(cases.build('qorxmaq','siz','dostum').az,'Siz dostumdan qorxursunuz');
function choose(name,word){
 const field=get('select[name="'+name+'"]');
 assert(field,name);
 field.value=word;
 field.dispatchEvent(new window.Event('change'));
}
const sentence=()=>get('.game-sentence').textContent;
get('.case-open').click();
assert.equal(sentence(),'Mən səninlə fəxr edirəm.');
choose('subject','sən');
assert.equal(sentence(),'Sən mənimlə fəxr edirsən.');
choose('object','qızım');
choose('verb','kömək etmək');
assert.equal(sentence(),'Sən qızıma kömək edirsən.');
choose('verb','icazə vermək');choose('action','gəlmək');
assert.match(sentence(),/qızımın gəlməsinə/);
go('#study/forms/change/'+['imkan vermək','biz','o','danışmaq'].map(encodeURIComponent).join('/'));
assert.equal(sentence(),'Biz onun danışmasına imkan veririk.');
assert.match(get('.game-split').textContent,/danış \+ ma \+ sı \+ na/);
get('.case-toggle').click();
choose('verb','güvənmək');
assert.match(sentence(),/___/);
const option=s=>Array.from(host.querySelectorAll('.game-option')).find(b=>b.textContent===s);
const wrong=option('onu');
wrong.click();wrong.click();
assert.match(get('.game-incorrect').textContent,/onu → ona/);
assert.equal(progress().today.attempts,1);
get('.case-next').click();choose('verb','görmək');option('onu').click();
assert(get('.game-correct'));
assert.equal(progress().today.attempts,2);
get('.case-next').click();choose('verb','danışmaq');
get('.game-tabs button:last-child').click();
function type(answer){
 const field=get('input');
 field.value=answer;
 get('form').dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true}));
}
type('onun ilə');
assert(get('.game-correct'));
assert.equal(progress().today.attempts,3);
assert.equal(store.lesson('case-change:danışmaq').evidence.recall.unaided,0);
get('.case-next').click();choose('verb','imkan vermək');choose('object','qızım');choose('action','oynamaq');
type('qızımın');
assert(get('.game-incorrect'));
assert.match(get('.game-incorrect').textContent,/oynamasına/);
get('.case-next').click();choose('verb','icazə vermək');choose('object','biz');choose('action','gəlmək');
type('GƏLMƏMİZƏ');
assert(get('.game-correct'));
assert.equal(progress().today.attempts,5);
assert.equal(store.lesson('case-change:icazə vermək').evidence.recall.unaided,1);
assert.equal(progress().tracked,0);
go('#study/forms');
assert(!host.classList.contains('case-practice'));
assert(get('.game-option'));
go('#w='+encodeURIComponent('fəxr etmək'));
assert($('wordVerbCases').querySelector('[href*="forms/change/"]'));
assert.deepEqual(errors,[]);
console.log(sentences.size+' participant and case combinations, quiz, navigation and isolated progress passed.');
