const assert=require('node:assert/strict');
const {boot}=require('./galaxy-harness.cjs');
const {model,window,$,input}=boot({hash:'#kainat',width:390,height:844,reduced:true});
const {chatReading}=window.WordWeb;
for(const [variant,word] of [['yaxwi','yaxşı'],['YAXWI','yaxşı'],['yaxshi','yaxşı'],['chox','çox'],['bawqa','başqa'],['axsham','axşam']]){
 assert.equal(chatReading(variant),word);
 assert.equal(model.search(variant)[0].w,word);
 input('search',variant);
 assert.equal($('searchResults').querySelector('[data-word]').dataset.word,word);
}
for(const word of ['which','show','chat','Washington','nece','məndə','__proto__'])assert.equal(chatReading(word),null);
input('search','uwaqlar');assert.match($('searchResults').textContent,/uşaq/u);

input('search','bash uste');
// The chat spelling finds the headword first, as the standard spelling does, and keeps the phrase-book entry.
assert.equal($('searchResults').firstElementChild.dataset.word,'baş üstə');
const shortcut=[...$('searchResults').children].find(option=>/İfadə kitabı/u.test(option.textContent));assert.match(shortcut.textContent,/baş üstə/u);shortcut.click();
const page=$('studyPhrases');
const card=page.querySelector('.phrase-entry');
assert(card.open);assert.match(card.textContent,/bash uste/u);
const select=page.querySelector('.phrase-controls select');
const change=()=>select.dispatchEvent(new window.Event('change'));
select.value='chat';change();
page.querySelector('.phrase-controls button').click();
const answer=page.querySelector('#phrase-answer');answer.value='bash uste';
page.querySelector('.phrase-drill button.study-button').click();
assert.match(page.querySelector('.weekly-feedback').textContent,/Standart yazılış «baş üstə»/u);
const data=window.SozUsageEvidence;
const sources=data.sources.map((s,i)=>s.genre==='chat'?i:null).filter(i=>i!==null);
assert.deepEqual(Array.from(sources,i=>data.sources[i].title),['WhatsApp yazışması 1','WhatsApp yazışması 2','Telegram yazışması']);
assert.equal(chatReading('yaxwiyam'),'yaxşıyam');
input('search','deyesen');assert.equal($('searchResults').querySelector('[data-word]').dataset.word,'deyəsən');
const polite=data.phrases.find(p=>p.phrase==='zəhmət olmasa');
assert(polite.sources[sources[2]]>0&&polite.textings.includes('zehmet olmasa'));
const entry=data.phrases.find(p=>p.phrase==='saat neçədə');
assert(entry.sources[sources[0]]>0&&entry.sources[sources[1]]>0);
assert(!data.phrases.find(p=>p.phrase==='mən də').textings.includes('məndə'));
