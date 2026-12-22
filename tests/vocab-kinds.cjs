const assert=require('node:assert/strict');
const {boot}=require('./galaxy-harness.cjs');
const h=boot({hash:'#study',width:390,height:844,reduced:true});
const {$,model,window}=h,book=window.SozPhraseBook,catalog=window.SozStudyVocab.catalog(model);
const store=window.SozStudyUI.createStore(model),session=$('studyVocab');
function go(hash){window.location.hash=hash;window.dispatchEvent(new window.Event('hashchange'));}
function choose(id,value){const select=$(id);select.value=value;select.dispatchEvent(new window.Event('change',{bubbles:true}));}
function start(){ go('#study');$('studyToday').querySelector('.desk-vocab .desk-tile').click();session.querySelector('.vocab-deck-tile[data-deck="new"]').click(); }
function prompt(){return session.querySelector('.vocab-prompt h2')?.textContent;}
// A phrase can inherit its existing Kainat level when the lesson has no override.
function checkPhraseLevel(word,level){
 const entry=book.find(word);
 assert(entry,word);
 assert.equal(entry.level??model.learnerLevel(model.byWord.get(word)).level,level,word);
 assert.equal(session.querySelector('.vocab-word-level').textContent,level,word);
}
function rate(level){session.querySelector('.vocab-rate[data-rating="'+level+'"]').click();}
function updated(){store.refresh();window.dispatchEvent(new window.Event('pageshow'));}
const phrases=['göz kimi','bomba kimi','hər vaxtınız xeyir olsun','qismət olsa','nə olar','nə olur olsun','nə olsun ki','niyə olmur','toydan sonra nağara'];
for(const word of phrases){
 const entry=book.find(word);
 assert.equal(entry.phrase,word);
 assert(entry.az&&entry.english&&entry.translation&&entry.example);
 assert(catalog.phraseList('auto').includes(catalog.get(word,'phrases')));
}
assert.equal(book.find('hər vaxtınız xəyir olsun!').phrase,'hər vaxtınız xeyir olsun');
assert.equal(book.find('ne olursa olsun').phrase,'nə olur olsun');
assert.equal(catalog.phraseList('auto').filter(n=>n.w==='hər vaxtınız xeyir').length,0);
assert(!catalog.matches('kitab','phrases'));
assert(catalog.matches('nə üçün','phrases'));
assert(!catalog.matches('ölkə','verbs'));
assert(catalog.verbList().some(n=>n.w==='qərar vermək'),'Unranked compound verbs are reachable in automatic selection.');
assert.equal(catalog.get('axmaq','verbs').en,'to flow');
assert.equal(catalog.get('axmaq').pos,'adjective');
const rankedVerbs=model.commonWords().filter(n=>catalog.matches(n.w,'verbs'));
assert.deepEqual([...catalog.verbList()].slice(0,rankedVerbs.length).map(n=>n.w),Array.from(rankedVerbs,n=>n.w));
for(const track of ['A1','A2','B1','B2','C1','C2','rank-1','rank-2','rank-10']){
 const ranks=[...catalog.verbList(track)].map(n=>model.frequency(n)?.rank??Infinity);
 assert(ranks.every((rank,i)=>!i||ranks[i-1]<=rank),track+' must introduce the most frequent remaining verb first');
}

start();assert.equal($('studyHeading').textContent,'Yeni sözlər');
choose('deckVocabKind','verbs');choose('deckWordLevel','rank-2');
assert.equal($('deckWordLevel').value,'rank-2');
const newVerbs=[];
for(let i=0;i<2;i++){
 const word=prompt();newVerbs.push(word);
 const node=model.byWord.get(word),rank=model.frequency(node).rank;
 assert(catalog.matches(word,'verbs'));assert(rank>1000&&rank<=2000);rate(1);
}
choose('deckVocabKind','phrases');
const first=prompt();
assert.equal(first,'ab-hava');session.querySelector('.vocab-reveal').click();
assert.equal(session.querySelector('.vocab-answer h2').textContent,book.find(first).english);
assert.equal(session.querySelector('.vocab-answer .vocab-definition').textContent,book.find(first).az);rate(1);
start();assert.equal($('deckVocabKind').value,'phrases');
assert.equal($('deckWordLevel').value,'auto');
assert(!$('deckWordLevel').querySelector('option[value="rank-2"]'));
choose('deckWordLevel','A2');
const second=prompt();checkPhraseLevel(second,'A2');assert.notEqual(first,second);rate(2);
choose('deckVocabKind','verbs');assert.equal($('deckWordLevel').value,'rank-2');
choose('deckVocabKind','phrases');assert.equal($('deckWordLevel').value,'A2');

go('#study/vocab/repeat');assert.equal(prompt(),first);
choose('deckVocabKind','verbs');assert.equal(prompt(),newVerbs[0]);
store.refresh();assert.equal(store.summary().today.newCards,4);
store.rateWord('qismət olsa',0);store.rateWord('axmaq',0);store.rateWord('kitab',0);
updated();
go('#study/vocab/review/0');assert.equal(window.location.hash,'#study/vocab/bank/0','Older bank links open the bank cards');
assert.equal($('studyHeading').textContent,'Heç');assert.equal(prompt(),'axmaq');
session.querySelector('.vocab-reveal').click();assert.equal(session.querySelector('.vocab-answer h2').textContent,'to flow');
choose('deckVocabKind','phrases');assert.equal(prompt(),'qismət olsa');
assert(session.querySelector('.vocab-word-meta').textContent.includes('Danışıq dili'));
session.querySelector('.vocab-reveal').click();
assert.match(session.querySelector('.vocab-answer h2').textContent,/if things work out/i);
session.querySelector('.vocab-details-button').click();assert(session.querySelector('dialog').textContent.includes(book.find('qismət olsa').example));
session.querySelector('dialog .close-button').click();
rate(2);assert(!prompt(),'Other word kinds stay out when the filtered bank is finished.');
store.refresh();assert.equal(store.word('qismət olsa').rating,2);assert.equal(store.word('qismət'),null);
go('#study/vocab/list/2');const row=$('studyLibraryContent').querySelector('[data-word="qismət olsa"]');assert(row);
row.querySelector('.study-word-name').click();
const phrasePage=$('studyPhrases');
const selected=[...phrasePage.querySelectorAll('.phrase-entry')].find(entry=>entry.open);
assert.equal(selected?.querySelector('strong').textContent,'qismət olsa');
go('#study/phrases/'+encodeURIComponent('nə olursa olsun'));
phrasePage.querySelector('.phrase-controls .study-button').click();
phrasePage.querySelector('#phrase-answer').value='Nə olursa olsun!';
phrasePage.querySelector('.phrase-drill .study-button').click();
assert(phrasePage.querySelector('.weekly-feedback').textContent.includes('Düzdür!'));
start();choose('deckVocabKind','verbs');
go('#study/phrases/'+encodeURIComponent('bomba kimi'));
phrasePage.querySelector('.phrase-flashcard').click();assert.equal(prompt(),'bomba kimi');
assert.equal($('studyHeading').textContent,'İfadə kartı');
session.querySelector('.vocab-reveal').click();
assert.match(session.querySelector('.vocab-answer h2').textContent,/awesome/i);
rate(1);assert(!phrasePage.hidden);store.refresh();
assert.equal(store.word('bomba kimi').rating,1);assert.equal(store.settings().vocabKind,'verbs');
assert.equal(store.summary().today.newCards,5);
go('#study');
$('studyToday').querySelector('.desk-phrases .desk-tile').click();
phrasePage.querySelector('.phrase-controls .study-text-link').click();
assert.equal($('deckVocabKind').value,'phrases');checkPhraseLevel(prompt(),'A2');
for(let i=0;i<5;i++){
 assert(catalog.matches(prompt(),'phrases'));rate(1);
}
assert.equal(session.querySelector('.vocab-finish-title').textContent,'Afərin!');
session.querySelector('.vocab-card-actions .study-cta').click();
assert(catalog.matches(prompt(),'phrases'));assert.equal($('deckVocabKind').value,'phrases');
const past=window.SozStudyModel.create({storage:null,now:()=>Date.now()-8*86400000});
for(const word of ['niyə olmur','yumaq','alma'])past.rateWord(word,1);
store.importJSON(past.exportJSON());updated();go('#study/vocab/review');
assert.equal(prompt(),'niyə olmur');choose('deckVocabKind','verbs');assert.equal(prompt(),'yumaq');
choose('deckVocabKind','phrases');
store.refresh();
const restored=window.SozStudyModel.create({storage:null,validWord:w=>model.byWord.has(w)||book.studyCards().has(w)});
restored.importJSON(store.exportJSON());
assert.equal(restored.settings().vocabKind,'phrases');assert.equal(restored.settings().phraseTrack,'A2');
assert.equal(restored.word('qismət olsa').rating,2);
assert.throws(()=>restored.setSettings({phraseTrack:'rank-2'}));
go('#kainat');
for(const query of [...phrases,'hər vaxtınız xəyir olsun','ne olursa olsun']){
 h.input('search',query);
 assert([...$('searchResults').querySelectorAll('.search-option')].some(option=>option.textContent.includes('İfadə kitabı')),query);
}
assert.equal(h.errors.length,0);
const fresh=boot({hash:'#study',width:390,height:844,reduced:true}),host=fresh.$('studyVocab');
const own=fresh.window.SozStudyUI.createStore(fresh.model);own.rateWord(rankedVerbs[1].w,2);
fresh.window.dispatchEvent(new fresh.window.Event('pageshow'));
fresh.$('studyToday').querySelector('.desk-vocab .desk-tile').click();
host.querySelector('.vocab-deck-tile[data-deck="new"]').click();
fresh.$('deckVocabKind').value='verbs';fresh.$('deckVocabKind').dispatchEvent(new fresh.window.Event('change'));
const expected=rankedVerbs.filter(n=>n.w!==rankedVerbs[1].w);
for(let i=0;i<12;i++){
 if(i===10)host.querySelector('.vocab-card-actions .study-cta').click();
 assert.equal(host.querySelector('.vocab-prompt h2').textContent,expected[i].w);
 host.querySelector('.vocab-rate[data-rating="1"]').click();
}
console.log('PASS word-type selection, rank and CEFR intersections, independent phrase ratings, homographs, repeats, bank review, phrasebook cloze and backup.');
