const assert=require('node:assert/strict');
const {boot}=require('./galaxy-harness.cjs');
const h=boot({hash:'#kainat',width:390,height:844,reduced:true}),{$,model,window}=h;
function change(id,value){
 $(id).value=String(value);$(id).dispatchEvent(new window.Event('change',{bubbles:true}));
}
const data=window.SozUsageEvidence;
const phraseBook=window.SozPhraseBook;
const rankSelect=$('atlasFrequency');
assert.deepEqual([...rankSelect.querySelectorAll('option')].slice(1,-1).map(o=>Number(o.value)),Array.from({length:10},(_,i)=>(i+1)*1000));
for(let top=1000;top<=10000;top+=1000){
 change('atlasFrequency',top);assert.equal(Number($('universeTotal').textContent.replace(/\D/g,'')),top);
 const at=model.commonWords()[top-1],next=model.commonWords()[top];h.input('search',at.w);
 assert([...$('searchResults').querySelectorAll('[data-word]')].some(b=>b.dataset.word===at.w),'at rank '+top);
 h.input('search',next.w);
 assert(![...$('searchResults').querySelectorAll('[data-word]')].some(b=>b.dataset.word===next.w),'beyond '+top);
}
const w=model.byWord.get('vüsət almaq'),entry=model.learnerLevel(w);assert.equal(entry.rank,null);assert.equal(entry.level,'C1');
assert(entry.sample[2]>=5 && Object.keys(entry.sample[3]).length>=2);assert(model.levelWords('C1').includes(w));
change('atlasFrequency','unranked');change('atlasPopularity',entry.band);change('atlasLevel','C1');
h.input('search',w.w);const hit=$('searchResults').querySelector('[data-word="vüsət almaq"]');assert(hit);hit.click();
assert($('usageEvidence').textContent.includes('mənbədə'));
change('atlasFrequency',1000);assert($('meaningCard').hidden);
$('atlasResetWords').click();assert.equal($('atlasPopularity').value,'');
for(const p of data.phrases){
 assert(model.byWord.has(p.anchor));assert(Object.keys(p.sources).length>=2);
 assert(Object.keys(p.sources).every(id=>data.sources[id]));assert(p.example.toLocaleLowerCase('az').includes(p.phrase));
}
h.input('search','mene ele gelir');
const shortcut=$('searchResults').firstElementChild;assert(shortcut.textContent.includes('İfadə kitabı'));shortcut.click();
const page=$('studyPhrases'),card=page.querySelector('.phrase-entry');assert(card.open);
const reply=card.querySelector(".phrase-reply");assert(reply&&!reply.open);assert.match(reply.textContent,/nobody’s here yet/i);
assert(card.textContent.includes('50:27'));assert.equal(page.querySelectorAll('.phrase-entry').length,1);
page.querySelector('.phrase-controls button').click();assert(page.querySelector('label').textContent.includes('_____'));
page.querySelector('#phrase-answer').value='mənə elə gəlir';
const submit=new window.Event('keydown',{bubbles:true,cancelable:true});submit.key='Enter';
page.querySelector('#phrase-answer').dispatchEvent(submit);assert(submit.defaultPrevented);
assert(page.querySelector('.weekly-feedback').textContent.includes('Düzdür!'));
page.querySelector('.weekly-feedback button').click();assert(page.textContent.includes('Afərin!'));
page.querySelector('.study-text-link').click();const box=page.querySelector('input');box.value='';box.dispatchEvent(new window.Event('input'));
const entries=phraseBook.entries();
assert.equal(page.querySelectorAll('.phrase-entry').length,entries.length);
assert.deepEqual([...page.querySelectorAll('.phrase-entry strong')].slice(0,3).map(node=>node.textContent),['ab-hava','tez-bazar','sən öl']);
assert.equal(new Set(entries.map(p=>phraseBook.key(p.phrase))).size,entries.length);
for(const p of entries){
 assert(model.byWord.has(p.anchor));
 const entry=[...page.querySelectorAll('.phrase-entry')].find(e=>e.querySelector('strong').textContent===p.phrase);
 const mark=entry.querySelector('.phrase-example mark');
 assert(mark,p.phrase);assert.equal(phraseBook.key(mark.textContent),phraseBook.key(p.phrase));
}
const genre=page.querySelector('select');genre.value='spoken';genre.dispatchEvent(new window.Event('change'));
assert.equal(page.querySelectorAll('.phrase-entry').length,data.phrases.filter(p=>Object.keys(p.sources).some(id=>data.sources[id].genre==='spoken')).length);
genre.value='topic:conversation';genre.dispatchEvent(new window.Event('change'));
assert(page.textContent.includes('sən öl'));assert(!page.textContent.includes('tez-bazar'));
for(const [id,, ,phrases] of phraseBook.intentions){
 genre.value='use:'+id;genre.dispatchEvent(new window.Event('change'));
 assert.deepEqual([...page.querySelectorAll('.phrase-entry strong')].map(item=>item.textContent).sort(),Array.from(phrases).sort());
}
genre.value='';genre.dispatchEvent(new window.Event('change'));
for(const [query,word] of [['ab hava','ab-hava'],['TEZ BAZAR','tez-bazar'],['sen ol','sən öl'],['toydan sonra nagara','toydan sonra nağara']]){
 assert.equal(phraseBook.find(query).phrase,word);
 h.input('search',query);
 const option=[...$('searchResults').querySelectorAll('.search-option')].find(node=>node.textContent.includes('İfadə kitabı'));
 assert(option);option.click();
 const entry=[...page.querySelectorAll('.phrase-entry')].find(card=>card.open);
 assert(entry);assert.equal(entry.querySelector('summary strong').textContent,word);
 assert.equal(entry.querySelector('mark').textContent.toLocaleLowerCase('az'),word);
 assert.equal(entry.querySelector('.phrase-meaning').textContent,phraseBook.find(query).az);
 if(word!=='toydan sonra nağara')assert(entry.querySelector('.phrase-references a'));
}
const late=phraseBook.find('Toydan sonra nagara!');
assert.equal(late.phrase,'toydan sonra nağara');
const node=model.byWord.get(late.phrase);
assert.match(node.en,/too late to be useful/);
const related=model.adjacency.get(node.id).map(link=>link.node.w);
for(const word of ['toy','nağara','gecikmək'])assert(related.includes(word),word);
console.log('PASS ten cumulative map and search boundaries, intersecting popularity and level filters, source counts, cross-linked phrase search and fill-in practice.');
