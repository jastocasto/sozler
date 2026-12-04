const assert=require('node:assert/strict');
const {boot}=require('./galaxy-harness.cjs');

const h=boot({width:390,height:844,hash:'#w=g%C3%B6z%C9%99l',reduced:true,configureWindow(w){w.URL=URL;}});
const {$,window}=h,doc=window.document;
const screen=()=>window.SozApp.inspect().page;
function choose(id,value) {
 const control=$(id);control.value=String(value);
 control.dispatchEvent(new window.Event('change',{bubbles:true}));
}
function tab(id){doc.querySelector('[data-app-tab="'+id+'"]').click();}
function openVocabulary(app){
 const nav=app.$('appTabs');
 nav.querySelector('[data-app-tab="home"]').click();
 app.$('studyToday').querySelector('.desk-banks .desk-tile').click();
 assert.equal(nav.querySelector('[aria-current]').dataset.appTab,'home');
}
function go(hash){window.location.hash=hash;window.dispatchEvent(new window.Event('hashchange'));}

assert.equal(screen(),'map');
const mapRatings=$('mapStudyRatings'),mapButtons=[...mapRatings.querySelectorAll('button')];
assert.equal($('sheetToggle').getAttribute('aria-expanded'),'false');
assert(!mapRatings.closest('[hidden]'));
assert.deepEqual(mapButtons.map(b=>b.textContent),['Heç','Az','Babat','Rahat']);
assert(!mapRatings.hasAttribute('data-rated'));
mapButtons[0].click();
assert.equal(mapButtons[0].getAttribute('aria-pressed'),'true');
mapButtons[0].click();
assert.equal(mapButtons[0].getAttribute('aria-pressed'),'true');
mapButtons[2].click();
assert(mapRatings.hasAttribute('data-rated'));
assert.deepEqual(mapButtons.map(b=>b.getAttribute('aria-pressed')),['false','false','true','false']);
assert.equal(doc.querySelector('.word-node.selected .proficiency-mark').getAttribute('data-rating'),'2');
$('sheetToggle').click();
$('mapStudyLibrary').click();
assert.equal(screen(),'study');assert.equal($('studyHeading').textContent,'My words');
const row=$('studyLibraryContent').querySelector('[data-word="gözəl"]');
assert.equal(row.querySelector('select').value,'2');
row.querySelector('[data-action="practice"]').click();
assert.equal($('studyHeading').textContent,'gözəl');
assert($('studyPracticeContent').textContent.includes('What does this word mean?'));

tab('home');
assert.equal($('studyToday').querySelectorAll('.desk-tile').length,10);
$('studyToday').querySelector('.desk-media .desk-tile').click();
assert.equal($('studyMediaContent').querySelector('[target="_blank"]').rel,'noopener noreferrer');

go('#study/media/akinchi-heritage');
assert($('studyMediaContent').textContent.includes('Bakıda memarlıq irsinin taleyi'));
tab('settings');$('studyMinutes').value='15';$('studySpeaking').checked=false;
$('studySaveSettings').click();
assert($('studySettingsStatus').textContent.includes('updated'));
tab('home');assert($('studyToday').textContent.includes('15 dəqiqəlik plan'));
assert($('studyToday').textContent.includes('0 / 10'));
go('#study/resources');assert(!$('studyDaily').querySelector('[data-study-task="speaking"]'));

const store=window.SozStudyUI.createStore(h.model);
store.setContext('gözəl',{text:'Nə gözəl sualdır!',source:'https://www.youtube.com/watch?v=Y93NbcHsmHI',seconds:568});
window.dispatchEvent(new window.Event('pageshow'));
go('#study/word/g%C3%B6z%C9%99l');assert(!$('studyWordSource').hidden);$('studyWordSource').click();
assert($('studyMediaContent').textContent.includes('Nə gözəl sualdır!'));
go('#study/progress');assert($('studyLibraryContent').textContent.includes((h.model.nodes.length-1).toLocaleString('en-US')));
tab('kainat');assert.equal(screen(),'map');
assert.equal($('meaningEnglish').textContent,'beautiful');assert.equal($('mapFilterKeys').querySelectorAll('button').length,5);

// The old word and picture games also contribute evidence to the same library.
$('quizButton').click();$('quizStart').click();
const choice=$('quizOptions').querySelector('button');choice.click();choice.click();store.refresh();
assert.equal(store.summary(h.model.nodes.length).today.attempts,1);
assert(store.words().some(w=>w.evidence.recognize.attempts));
$('quizDialog').close();
$('raceButton').click();$('raceStart').click();
assert(mapButtons.every(button=>button.disabled));
assert($('appTabs').hasAttribute('inert'));tab('home');assert.equal(screen(),'map');
$('raceExit').click();assert(mapButtons.every(button=>!button.disabled));
go('#study');assert.equal(screen(),'study');
assert.equal(h.errors.length,0);

// A bare URL opens Kainat even when an existing study backup is present.
store.setSettings({startPage:'atlas'});
const restored=boot({width:390,height:844,reduced:true,hash:'',configureWindow(w){
 w.URL=URL;
 const key='soz-toxumasi:study:v1:records';
 w.localStorage.setItem(key,h.storage.get(key));
}});
assert.equal(restored.window.SozApp.inspect().page,'map');
assert.equal(restored.$('appTabs').querySelector('[aria-current]').dataset.appTab,'kainat');
assert(!restored.$('search').disabled);
restored.$('appTabs').querySelector('[data-app-tab="home"]').click();
assert.equal(restored.window.SozApp.inspect().page,'study');
assert(restored.$('studyToday').textContent.includes('15 dəqiqəlik plan'));
const restoredDoc=restored.window.document;
assert.deepEqual([...restored.$('appTabs').querySelectorAll('a')].map(a=>a.textContent),['Kainat','Ana səhifə','Tərcümə','Ayarlar']);
assert.equal(restored.$('appTabs').querySelector('[aria-current]').dataset.appTab,'home');
restored.$('studyToday').querySelector('.desk-vocab .desk-tile').click();
assert.equal(restoredDoc.querySelector('.vocab-new').textContent,'Yeni');
assert.deepEqual([...restoredDoc.querySelectorAll('.vocab-drop-targets .vocab-rate .vocab-session-label')].map(b=>b.textContent),['Heç','Az','Babat','Rahat']);
restored.model.ensureText();
function reveal() {
 const card=restoredDoc.querySelector('.vocab-card');
 assert(!card.querySelector('textarea'));
 assert.equal(card.querySelector('.vocab-drop-targets'),card.lastElementChild);
 assert.equal(restoredDoc.querySelectorAll('.vocab-session [data-rating]').length,4);
 const flip=card.querySelector('.vocab-reveal'),front=card.querySelector('.vocab-prompt'),back=card.querySelector('.vocab-answer');
 const counts=()=>[...restoredDoc.querySelectorAll('.vocab-drop-targets .vocab-rate strong')].map(b=>b.textContent);
 const before=counts(), toolbar=card.querySelector('.vocab-card-tools');
 const menu=card.querySelector('.vocab-details-button'), dialog=card.querySelector('#vocab-word-details');
 const toolbarButtons=[...toolbar.querySelectorAll('button')];
 assert(!card.querySelector('.vocab-flip-scene').contains(dialog));
 assert.equal(front.textContent, (front.querySelector('.vocab-new')?.textContent||'')+front.querySelector('h2').textContent);
 assert(!/Azərbaycan dili|Tap to flip|Drag to rate/.test(back.textContent));
 assert(back.querySelector('h2').textContent);
 assert(back.querySelector('.vocab-answer-detail').contains(back.querySelector('.vocab-definition')));
 for(const face of [true,false,true]){
  flip.click();
  assert.equal(card.querySelector('.vocab-reveal'),flip);
  assert.equal(card.querySelector('.vocab-flip-rotor').classList.contains('is-flipped'),face);
  assert.equal(front.getAttribute('aria-hidden'),String(face));
  assert.equal(back.getAttribute('aria-hidden'),String(!face));
  assert.equal(flip.getAttribute('aria-pressed'),String(face));
  assert.deepEqual([...toolbar.querySelectorAll('button')],toolbarButtons);
  assert(toolbarButtons.every(b=>!b.hidden));
  assert.equal(menu.closest('.vocab-flip-scene'),flip.closest('.vocab-flip-scene'));
 }
 menu.click();
 assert(dialog.hasAttribute('open'));
 assert(dialog.querySelector('.vocab-definitions'));
 press('ArrowRight');
 dialog.querySelector('.close-button').click();
 assert(!dialog.hasAttribute('open'));
 assert.deepEqual(counts(),before,'Flipping the card or inspecting dictionary variants must never grade it');
 assert(card.querySelector('.vocab-definition[lang="az"]').textContent);
 assert.deepEqual([...card.querySelectorAll('.vocab-rate .vocab-session-label')].map(b=>b.textContent),['Heç','Az','Babat','Rahat']);
}
function press(key) {
 const event=new restored.window.Event('keydown',{bubbles:true,cancelable:true});
 event.key=key;restoredDoc.querySelector('.vocab-card h2').dispatchEvent(event);
}
function dragToBank(level) {
 const flip=restoredDoc.querySelector('.vocab-reveal');
 const target=restoredDoc.querySelector('.vocab-rate[data-rating="'+level+'"]');
 const hitTest=restoredDoc.elementFromPoint;
 restoredDoc.elementFromPoint=()=>target;
 function pointer(type,y) {
  const event=new restored.window.Event(type,{bubbles:true,cancelable:true});
  Object.assign(event,{pointerId:7,isPrimary:true,button:0,clientX:90,clientY:y});
  flip.dispatchEvent(event);
 }
 try {
  pointer('pointerdown',100);pointer('pointermove',240);
  assert(target.hasAttribute('data-over'));
  pointer('pointercancel',240);
  assert(!target.hasAttribute('data-over'));
  assert(restoredDoc.contains(flip),'A cancelled drag keeps the same card');
  pointer('pointerdown',100);pointer('pointermove',240);pointer('pointerup',240);
  assert(!restoredDoc.contains(flip),'Dropping advances to the next card');
 } finally { restoredDoc.elementFromPoint=hitTest; }
}
const taught=[];
for(let bank=1;bank<=3;bank++){
 for(let i=0;i<10;i++){
  const newWord=restoredDoc.querySelector('.vocab-prompt h2').textContent;
  if(bank===1)taught.push(newWord);
  else assert.equal(newWord,taught[i]);
  if(i%2)reveal();
  if(bank===1)assert.equal(restoredDoc.querySelector('.vocab-drop-targets [aria-current="true"]'),null);
  else assert.equal(restoredDoc.querySelector('.vocab-drop-targets [aria-current="true"]').dataset.rating,String(bank-1));
  if(bank===1&&i===2){
   // Touch browsers dispatch both events. A single tap must only rate one card.
   const control=restoredDoc.querySelector('.vocab-rate[data-rating="1"]');
   const up=new restored.window.Event('pointerup',{bubbles:true});
   Object.assign(up,{pointerType:'touch',isPrimary:true,clientX:1,clientY:1});
   control.dispatchEvent(up);assert(restoredDoc.contains(control));control.click();
  }
  else if(i===0)dragToBank(bank);
  else if(i%2)press('ArrowRight');
  else restoredDoc.querySelector('.vocab-rate[data-rating="'+bank+'"]').click();
  if(bank===1&&i===9)restoredDoc.querySelector('.vocab-repeat').click();
  const pile=restoredDoc.querySelector('.vocab-drop-targets .vocab-rate[data-rating="'+Math.min(2,bank)+'"] strong');
  assert(Number(pile.textContent)>=i+1||bank===3);
 }
}
assert(restoredDoc.querySelector('.vocab-prompt h2[lang="en"]'));
assert(!restoredDoc.querySelector('.vocab-new'));
reveal();
press('ArrowLeft');
assert.equal(restoredDoc.querySelector('.vocab-drop-targets .vocab-rate[data-rating="1"] strong').textContent,'1');
reveal();
press('y');
assert.equal(restoredDoc.querySelector('.vocab-drop-targets .vocab-rate[data-rating="3"] strong').textContent,'1');
openVocabulary(restored);
assert(restored.$('studyVocab').textContent.includes('10 / 10 yeni söz məşq etdin'));
restoredDoc.querySelector('.vocab-bank[data-rating="3"]').click();
assert(restoredDoc.querySelector(`[data-word="${taught[1]}"]`),'A successful final recall puts the word in the proficient bank');
assert(!restoredDoc.querySelector(`[data-word="${taught[0]}"]`),'A failed final recall keeps the word in the deck');
assert(!restoredDoc.querySelector('.study-word-row [data-action="practice"]'));
restored.window.location.hash='#w=g%C3%B6z%C9%99l';
restored.window.dispatchEvent(new restored.window.Event('hashchange'));
assert.equal(restored.window.SozApp.inspect().page,'map');
assert.equal(restored.window.document.querySelector('.galaxy-studio').dataset.mapView,'word');

const reader=$('studyReadingContent');
tab('home');
const bookAction=$('studyToday').querySelector('.desk-book button');
assert(bookAction,'A fresh home screen offers the book directly');
bookAction.click();
assert(reader.querySelector('.reader-jacket-art').src.endsWith('/qaranliq-gunes-cover.jpg'));
reader.querySelector('.reader-cover-action').click();
assert.equal(reader.querySelector('.reader-folio').textContent,'162');
go('#study/read/glossary');
assert.deepEqual([...reader.querySelectorAll('.reader-glossary dt')].map(term=>term.textContent),['ekro','Üçlük','vidra','nakra','qazza','Kölgə']);
assert.equal(window.localStorage.getItem('soz-toxumasi:reader:v1'),undefined,'The built-in book is available without a local import');
go('#study/read');
assert.equal(reader.querySelector('.reader-editor input').value,'Qaranlıq günəş');
assert(reader.querySelector('.reader-book-count').textContent.includes('8 pages · 162–169'));
assert.deepEqual([...reader.querySelectorAll('.reader-shelf option')].slice(1).map(option=>option.value),
 Array.from({length:8},(_,i)=>'qaranliq-gunes-'+(162+i)));
const pageNumber=[...reader.querySelectorAll('.reader-field')].find(field=>field.querySelector('span').textContent==='Page number (optional)');
pageNumber.querySelector('input').value='17';
reader.querySelector('textarea').value='Nə var, nə yox? Geci tezi görüşərik.';
[...reader.querySelectorAll('button')].find(button=>button.textContent==='Open page').click();
assert.equal(reader.querySelector('.reader-folio').textContent,'17');
assert.equal(reader.querySelector('.reader-leaf').getAttribute('aria-label'),'Page 17');
assert(doc.documentElement.classList.contains('book-reader-open'));
const controls=reader.querySelector('.reader-top-target');
assert(reader.querySelector('#reader-toolbar').hidden);
controls.click();assert(!reader.querySelector('#reader-toolbar').hidden);
controls.click();assert(reader.querySelector('#reader-toolbar').hidden);
assert([...reader.querySelectorAll('.reader-word')].some(button=>button.textContent==='Nə var, nə yox'));
const phrase=[...reader.querySelectorAll('.reader-word')].find(button=>button.textContent==='Geci tezi');
assert(phrase,'A familiar spelling can be looked up as one expression');
phrase.click();
assert.equal(reader.querySelector('.reader-result h3').textContent,'geci-tezi');
assert(phrase.hasAttribute('data-reader-active'));
assert.equal(reader.querySelector('dialog[open]'),null);
reader.querySelector('.reader-ratings [data-rating="1"]').click();
store.refresh();
assert.equal(store.word('geci-tezi').rating,1);
assert.equal(store.word('geci-tezi').reading.page,'17');
assert.equal(store.word('geci-tezi').reading.excerpt,'Geci tezi görüşərik.');
const backup=window.SozStudyModel.create({storage:null,validWord:w=>h.model.byWord.has(w)});
backup.importJSON(store.exportJSON());
assert.equal(backup.word('geci-tezi').reading.title,'Qaranlıq günəş');
assert.equal(backup.word('gözəl').context.seconds,568);
const example={id:'sample-12',title:'Example',page:'12',text:'Bir nümunə.',updated:0,chapter:{number:'2',title:'Nümunə'}};
const [validated]=window.SozStudyReader.validatePages([example]);
assert.equal(JSON.stringify(validated),JSON.stringify(example));
go('#study/read');
assert(reader.querySelector('.reader-book').textContent.includes('9 pages'));
assert.equal(reader.querySelector('.reader-book .study-cta').textContent,'Open book · Page 17');
tab('home');
assert($('studyToday').textContent.includes('Qaranlıq günəş'));
$('studyToday').querySelector('.desk-book button').click();assert.equal(reader.querySelector('.reader-folio').textContent,'17');

// A browser with the previous bundle and a personal OCR scan of a now-published
// folio sees one corrected copy. Existing notes, other books and new edits survive.
const shelfKey='soz-toxumasi:reader:v1';
const savedBefore=JSON.parse(window.localStorage.getItem(shelfKey));
const oldPage={id:'qaranliq-gunes-158',title:'Qaranlıq günəş',page:'158',text:'The retired page.',updated:0};
const staleScan={...oldPage,id:'my-scan-165',page:'165',text:'Incorrect OCR.',updated:1234};
const staleOverride={...staleScan,id:'qaranliq-gunes-162',page:'162'};
const otherBook={...staleScan,id:'another-book-165',title:'Başqa kitab'};
window.localStorage.setItem(shelfKey,JSON.stringify([...savedBefore,oldPage,staleScan,staleOverride,otherBook]));
window.localStorage.setItem('soz-toxumasi:reader-place',staleScan.id);
go('#study/read');
const available=[...reader.querySelectorAll('.reader-shelf option')].map(option=>option.value);
assert(available.includes(otherBook.id)&&available.includes(savedBefore[0].id));
assert(!available.includes(oldPage.id)&&!available.includes(staleScan.id));
assert.equal(reader.querySelector('.reader-book .study-cta').textContent,'Open book · Page 165');
go('#study/read/'+staleScan.id);
assert([...reader.querySelectorAll('.reader-folio')].some(folio=>folio.textContent==='165'));
assert(!reader.textContent.includes(staleScan.text));
go('#study/read/qaranliq-gunes-162');
assert(!reader.querySelector('.reader-leaf').textContent.includes(staleOverride.text));
assert(JSON.parse(window.localStorage.getItem(shelfKey)).some(page=>page.text===staleScan.text),'Personal scans remain recoverable in backups');
reader.querySelector('.reader-top-target').click();
[...reader.querySelectorAll('button')].find(button=>button.textContent==='Edit').click();
reader.querySelector('textarea').value='Mənim düzəlişim.';
[...reader.querySelectorAll('button')].find(button=>button.textContent==='Open page').click();
go('#study/read');
go('#study/read/qaranliq-gunes-162');
assert(reader.querySelector('.reader-leaf').textContent.includes('Mənim düzəlişim.'),'A subsequent personal correction of a new printed page remains visible');

store.setSettings({newWords:10});
window.dispatchEvent(new window.Event('pageshow'));
openVocabulary(h);
choose('vocabNewWordLevel','A2');
assert.equal($('studyVocab').querySelector('.study-cta').textContent,'10 söz öyrən');
tab('home');
assert.equal($('homeNewWordLevel').value,'A2');
$('studyToday').querySelector('.desk-vocab .desk-tile').click();
h.model.ensureText();
const a2Words=new Set();
for(let i=0;i<10;i++){
 const card=$('studyVocab').querySelector('.vocab-card');
 const key=card.querySelector('h2').textContent;
 const {rank,level}=h.model.learnerLevel(h.model.byWord.get(key));
 assert.equal(level,'A2');
 assert.equal(card.querySelector('.vocab-word-level').textContent,'A2');
 assert(card.querySelector('.vocab-word-meta').textContent.includes('Usage rank #'+rank.toLocaleString('en')));
 card.querySelector('.vocab-reveal').click();
 assert.equal(card.querySelector('.vocab-word-level').textContent,'A2');
 assert(card.querySelector('.vocab-answer h2[lang="en"]').textContent);
 a2Words.add(key);
 card.querySelector('.vocab-rate[data-rating="3"]').click();
}
assert.equal(a2Words.size,10);
openVocabulary(h);
assert.equal($('vocabNewWordLevel').value,'A2');
choose('vocabNewWordLevel','A1');
$('studyVocab').querySelector('.vocab-repeat').click();
assert.equal($('studyVocab').querySelector('.vocab-word-level').textContent,'A2','Changing the level preserves the cards already in today’s drill');
console.log('PASS study navigation, daily card and bank flow, level-filtered decks, usage metadata, map mastery, and attached media and reading sources.');
