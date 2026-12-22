'use strict';
const assert=require('node:assert/strict');
const {boot}=require('./galaxy-harness.cjs');
const {window,model,$,input,errors}=boot({hash:'#w='+encodeURIComponent('qatılmaq'),reduced:true});
const go=h=>{window.location.hash=h;window.dispatchEvent(new window.Event('hashchange'));};
const panel=$('wordVerbCases');
assert.match($('meaningEnglish').textContent,/join/);
assert.equal(panel.querySelector('.case-suffix').textContent,'ə');
assert(panel.textContent.includes('Mən də məşqə qatıldım.'));
assert(!panel.textContent.includes('['));
assert(model.related(model.byWord.get('qatılmaq')).some(r=>r.node.w==='qoşulmaq'));
go('#w='+encodeURIComponent('evlənmək'));
assert.match($('meaningEnglish').textContent,/get married/);
assert(!/plural only/.test($('meaningEnglish').textContent));
assert(panel.textContent.includes('Qardaşım keçən il evləndi.'));
go('#w='+encodeURIComponent('qaytarmaq'));
const sentence=Array.from(panel.querySelectorAll('.verb-pattern-example p')).find(el=>el.textContent.includes('sabah qaytararam'));
assert.deepEqual(Array.from(sentence.querySelectorAll('b'),b=>b.textContent),['ı','ə']);
for(const [query,word,sense] of [
 ['oyunu udduq','udmaq',/win/i],['Həbi uddum.','udmaq',/swallow/i],
 ['Xemire bir az duz qatildi.','qatılmaq',/mixed/i],
 ['Men de mewqe qatildim.','qatılmaq',/join/],
 ['The film was shown at the festival.','etdirilmək',/done/],
 ['Sənə bənzəyirəm.','bənzəmək',/resemble/]
]){
 input('search',query);
 const hits=Array.from($('searchResults').children).slice(0,2);
 const hit=hits.find(el=>el.dataset.word===word);
 assert(hit,query+' '+hits.map(el=>el.dataset.word));
 hit.click();
 assert.match($('meaningEnglish').textContent,sense,query);
}
const forms=$('studyForms');
for(const [verb,answer,contrast] of [['qatılmaq','məşqdə','məşqdə iştirak etdim'],['iştirak etmək','məşqə','məşqə qatıldım']]){
 const item=window.SozFormPractice.items.find(r=>r.verb===verb&&r.base==='məşq');
 go('#study/forms/'+encodeURIComponent(item.key));
 assert.equal(forms.querySelector('.game-english').textContent,item.en);
 forms.querySelector('.game-tabs button:last-child').click();
 const field=forms.querySelector('input');field.value=answer;
 forms.querySelector('form').dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true}));
 assert(forms.querySelector('.game-contrast').textContent.includes(contrast));
}
assert.equal(window.SozStudyUI.createStore(model).summary(model.nodes.length).tracked,0);
assert.deepEqual(errors,[]);
console.log('Sense-aware lookup, inline suffixes, direct lesson links, contrasts and rating isolation passed.');
