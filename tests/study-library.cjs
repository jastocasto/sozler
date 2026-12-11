const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {parseHTML}=require('linkedom');
const {fetchJSON}=require('./layers.cjs');
const WordWeb=require('../dist/model.js');
const Study=require('../dist/study-model.js');
require('../dist/time-language.js');

const model=WordWeb.restoreModel(fetchJSON('soz-core.json'),{fetchJSON});
const {window}=parseHTML('<main id="view"></main>');
window.WordWeb=WordWeb;
window.SozTimeLanguage=globalThis.SozTimeLanguage;
const host=window.document.getElementById('view');
window.HTMLElement.prototype.showModal=function(){this.setAttribute('open','');};
window.HTMLElement.prototype.close=function(){this.removeAttribute('open');this.dispatchEvent(new window.Event('close'));};
for(const source of ['study-library.js','study-vocab-progress.js']){
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../dist',source),'utf8'),{window,clearTimeout,setTimeout,URL});
}
const values=new Map(),storage={getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)};
let when=Date.parse('2026-11-26T19:59:00Z');
const createStudy=()=>Study.create({storage,now:()=>when,validWord:w=>model.byWord.has(w)});
const study=createStudy(),actions=[];
const mount=store=>window.SozStudyLibrary.mount({host,study:store,model,
 openWord:w=>actions.push(['map',w]),practiceWord:w=>actions.push(['practice',w]),
 onChange:()=>actions.push(['change'])});
const ui=mount(study);
const one=s=>host.querySelector(s),all=s=>[...host.querySelectorAll(s)];
const click=(label,scope=host)=>{const b=[...scope.querySelectorAll('button')].find(b=>b.textContent===label);assert(b,label);b.click();};
function select(control,value){
 for(const o of control.querySelectorAll('option'))if(o.value!==String(value))o.selected=false;
 control.querySelector('option[value="'+value+'"]').selected=true;
 control.dispatchEvent(new window.Event('change',{bubbles:true}));
}
function search(text){
 const input=one('input[type="search"]');
 input.value=text;input.dispatchEvent(new window.Event('input'));
 const key=new window.Event('keydown');key.key='Enter';input.dispatchEvent(key);
}
const tableRows=()=>all('.study-library-table tbody tr');
const tableRow=w=>tableRows().find(el=>el.dataset.word===w);
function details(w){
 tableRow(w).querySelector('.study-library-meaning').click();
 return one('.study-library-detail[open]');
}

ui.library();
assert.equal(study.words().length,0);
assert(!host.textContent.includes('Find words'));
study.trackWord('gözəl');ui.library();
const rated=details('gözəl');
select(rated.querySelector('select'),'3');
assert.equal(study.word('gözəl').rating,3);
assert(rated.querySelector('[data-action="practice"]'),'A green word still has its English check');
select(rated.querySelector('select'),'4');
assert.equal(study.word('gözəl').rating,4);
assert(!rated.querySelector('[data-action="practice"]'),'A blue word just needs a library entry');
select(rated.querySelector('select'),'2');
click('Practice',rated);rated.close();click('gözəl',tableRow('gözəl'));
assert.deepEqual(actions.slice(-2),[['practice','gözəl'],['map','gözəl']]);
const ownDetails=details('gözəl');
select(ownDetails.querySelector('select'),'');ownDetails.close();
assert.equal(study.word('gözəl').rating,null);
select(one('[aria-label="Filter your library"]'),'unrated');assert(tableRow('gözəl'));
const unrated=details('gözəl');
select(unrated.querySelector('select'),'0');unrated.close();
assert.equal(study.word('gözəl').rating,0);assert(!tableRow('gözəl'));
select(one('[aria-label="Filter your library"]'),'0');assert(tableRow('gözəl'));

study.setContext('gözəl',{text:'Hava necə də gözəldir! <img src=x>',source:'https://example.com/talk',seconds:0});
study.record({id:'rec-1',kind:'word',key:'gözəl',channel:'recognize',correct:true});
study.record({id:'listen-slow',kind:'word',key:'eşitmək',channel:'listen',condition:'slower',correct:true});
study.record({id:'use-model',kind:'word',key:'eşitmək',channel:'use',condition:'supported',correct:true});
study.record({id:'listen-first',kind:'word',key:'gözəl',channel:'listen',condition:'normal',correct:true});
when=Date.parse('2026-11-26T20:01:00Z');
study.record({id:'use-alone',kind:'word',key:'gözəl',channel:'use',condition:'independent',correct:true});
study.record({id:'use-again',kind:'word',key:'gözəl',channel:'use',condition:'independent',correct:true});
study.record({id:'grammar-cloze',kind:'lesson',key:'why-it-happened',channel:'recall',correct:true});
study.record({id:'clip-gist',kind:'lesson',key:'radio-clip',channel:'listen',condition:'normal',correct:true});
study.rateWord('gözəl',3);
const common=model.commonWords().slice(0,90);
for(const n of common)study.trackWord(n.w);
const restored=mount(createStudy());
restored.library();assert.equal(tableRows().length,72);
const names=tableRows().map(el=>el.dataset.word);
click('Next');assert(tableRows().every(el=>!names.includes(el.dataset.word)));
select(one('[aria-label="Filter your library"]'),'both');assert.deepEqual(tableRows().map(r=>r.dataset.word),['gözəl']);
const withContext=details('gözəl');
assert(withContext.querySelector('.study-word-phrase').textContent.includes('<img'));
assert.equal(withContext.querySelector('.study-word-phrase img'),null);
assert.equal(withContext.querySelector('.study-word-source a').getAttribute('rel'),'noopener noreferrer');
assert(withContext.querySelector('.study-word-source').textContent.includes('0:00'));
assert(withContext.querySelector('.study-word-evidence').textContent.includes('2 independent uses'));
withContext.close();
search('beautiful');assert.deepEqual(tableRows().map(r=>r.dataset.word),['gözəl']);
let shown=[];
window.SozLibraryMap={mount({document,records}){
 assert.equal(records.length,study.words().length);
 return {element:document.createElement('div'),update(entries){shown=entries.map(r=>r.key);},dispose(){}};
}};
click('Personal Kainat');assert.deepEqual(shown,['gözəl']);
click('List');assert.equal(one('input[type="search"]').value,'beautiful');
assert.deepEqual(tableRows().map(r=>r.dataset.word),['gözəl']);
restored.close();
host.replaceChildren(window.SozVocabProgress.render({document:window.document,study,model,
 summary:study.summary(model.nodes.length),openWord:word=>actions.push(['recent',word])}));
assert(one('.vocab-progress-count').textContent.endsWith(model.nodes.length.toLocaleString('en-US')));
assert.equal(all('.vocab-week-day').length,7);
assert.deepEqual(all('.vocab-week-date').slice(-2).map(n=>n.getAttribute('datetime')),['2026-11-26','2026-11-27']);
assert.equal(all('.vocab-day-answers').at(-1).textContent,'4');
assert.match(one('.vocab-week-summary').textContent,/8 cavab · 2 fəal gün/);
assert(one('.vocab-week-gains').textContent.includes('+1 yaxşı bildiyin söz'));
assert.equal(one('[aria-label="Növbəti həftə"]').disabled,true);
one('[aria-label="Əvvəlki həftə"]').click();
assert.equal(all('.vocab-week-date').at(-1).getAttribute('datetime'),'2026-11-20');
assert.match(one('.vocab-week-summary').textContent,/0 cavab · 0 fəal gün/);
one('[aria-label="Növbəti həftə"]').click();
assert.equal(all('.vocab-week-date').at(-1).getAttribute('datetime'),'2026-11-27');
click('Son sözlər');
const recent=study.words().slice(-10).reverse().map(r=>r.key);
assert.deepEqual(all('.vocab-recent-word span').map(n=>n.textContent),recent);
one('.vocab-recent-word').click();assert.deepEqual(actions.at(-1),['recent',recent[0]]);
click('Kainatda yerim');assert.equal(all('.vocab-atlas-band').length,2);
assert(!host.textContent.includes('Grammar in context'));
console.log('PASS personal library, shared map and list search, ratings, safe notes, Baku week navigation, recent additions, and atlas placement.');
