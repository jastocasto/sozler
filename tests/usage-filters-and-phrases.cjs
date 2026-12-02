const assert=require('node:assert/strict');
const {boot}=require('./galaxy-harness.cjs');
const h=boot({hash:'#kainat',width:390,height:844,reduced:true}),{$,model,window}=h;
function change(id,value){
 $(id).value=String(value);$(id).dispatchEvent(new window.Event('change',{bubbles:true}));
}
const data=window.SozUsageEvidence;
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
const shortcut=$('searchResults').firstElementChild;assert(shortcut.textContent.includes('Gündəlik ifadələr'));shortcut.click();
const page=$('studyPhrases'),card=page.querySelector('.phrase-entry');assert(card.open);
assert(card.textContent.includes('50:27'));assert.equal(page.querySelectorAll('.phrase-entry').length,1);
page.querySelector('.phrase-controls button').click();assert(page.querySelector('label').textContent.includes('_____'));
page.querySelector('#phrase-answer').value='mənə elə gəlir';
const submit=new window.Event('keydown',{bubbles:true,cancelable:true});submit.key='Enter';
page.querySelector('#phrase-answer').dispatchEvent(submit);assert(submit.defaultPrevented);
assert(page.querySelector('.weekly-feedback').textContent.includes('Düzdür!'));
page.querySelector('.weekly-feedback button').click();assert(page.textContent.includes('Afərin!'));
page.querySelector('.study-text-link').click();const box=page.querySelector('input');box.value='';box.dispatchEvent(new window.Event('input'));
assert.equal(page.querySelectorAll('.phrase-entry').length,data.phrases.length);
const genre=page.querySelector('select');genre.value='spoken';genre.dispatchEvent(new window.Event('change'));
assert.equal(page.querySelectorAll('.phrase-entry').length,data.phrases.filter(p=>Object.keys(p.sources).some(id=>data.sources[id].genre==='spoken')).length);
console.log('PASS ten cumulative map and search boundaries, intersecting popularity and level filters, source counts, cross-linked phrase search and fill-in practice.');
