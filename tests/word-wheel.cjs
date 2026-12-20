const assert=require('node:assert/strict');
const {boot}=require('./galaxy-harness.cjs');

let now=0;
const app=boot({hash:'#study',reduced:true,configureWindow(w){w.performance.now=()=>now;}});
const {window,$,model,intervals,storage,captures}=app;
const game=window.SozWordWheel,centers=game.centers;
assert.equal(game.shortMeaning({w:'taxt'}),'throne, platform bed');
assert.equal(game.shortMeaning({w:'çay',en:'tea; river',bilingualSenses:[{en:'tea; river'}, {en:'river'}]}),'tea, river');
assert.equal(game.shortMeaning({w:'ağac',en:'tree',bilingualSenses:[
 {en:'tree'}, {en:'wood, timber'}, {en:'stick, walking-stick, staff'}
]}),'tree, wood, stick');
const lower=s=>s.toLocaleLowerCase('az'),upper=s=>s.toLocaleUpperCase('az');
const signature=s=>[...s].sort().join('');
assert.equal(lower('IİƏŞÇÖÜĞ'),'ıiəşçöüğ');
assert(game.fits('ata','atab'));
assert(!game.fits('ata','atbb'));
assert(!game.fits('iti','ıtı'));
assert(game.fits('it','iti'));
assert(!game.fits('i','iti'));

// A jump to any other centre (including across the shuffle button) should
// never collect a neighbour or mistakenly backtrack through the last tile.
for(const [a,start] of centers.entries()){
 assert.equal(game.hit(start),a);
 for(const [b,middle] of centers.entries()){
  if(a===b)continue;
  for(const [c,end] of centers.entries()){
   if(b===c)continue;
   const path=[a];
   game.trace(path,start,middle);
   assert.deepEqual(path,[a,b]);
   game.trace(path,middle,end);
   assert.deepEqual(path,a===c?[a]:[a,b,c]);
  }
 }
}
const fast=[0];
game.trace(fast,centers[0],{x:200,y:425});
assert.deepEqual(fast,[0,4],'catch a crossed tile even when the sample lands beyond the wheel');
game.trace(fast,{x:170,y:175},{x:170,y:0});
assert.deepEqual(fast,[0,4],'brushing an earlier tile should not backtrack');
game.trace(fast,{x:200,y:175},centers[0]);
assert.deepEqual(fast,[0]);
assert.equal(game.hit({x:200,y:200}),-1);

const tile=$('studyToday').querySelector('.desk-wheel button');
const makeDeck=game.makeDeck;
game.makeDeck=()=>['devrilmə','incitmək'];
tile.click();
game.makeDeck=makeDeck;
assert.equal(window.location.hash,'#study/wheel');
assert.equal($('studyHeading').textContent,'Söz halqası');
const host=$('studyWheel'),dial=host.querySelector('.wheel-dial');
const letters=()=>[...dial.querySelectorAll('.wheel-letter')].map(b=>lower(b.textContent)).join('');
const middle=dial.querySelector('.wheel-middle'),dialog=host.querySelector('dialog');
const before=letters();
middle.click();
const board=letters();
assert.notEqual(board,before);
assert.equal(signature(board),signature(before));
assert.equal($('wheelTime').textContent,'2:00');
assert($('wheelPause').disabled);
const seeds=game.makeDeck(model);
const firstRounds=seeds.slice(-24).reverse();
for(let start=0;start<firstRounds.length;start+=6){
 const boards=firstRounds.slice(start,start+4).join('');
 assert(boards.includes('ö')&&boards.includes('ü'),'Ö and Ü recur within short groups of rounds');
}
const seed=seeds.find(s=>signature(s)===signature(board));
assert(model.frequency(model.byWord.get(seed)).rank<=10000);
const answerIndex=game.answerIndex(model);
const round=game.deal(seed,answerIndex);
const examples=['it','kimə','kimin',...[...round.words].filter(w=>w.length>=3&&w.length<6&&!['kimə','kimin'].includes(w))];
assert(['it','kimə','kimin'].every(word=>round.words.has(word)));
assert(!round.words.has('im'),'Two tiles still need a dictionary word');
const nounRound=game.deal('devrilmə',answerIndex);
assert(nounRound.words.has('ev'));
for(const word of ['evə','evdə','evlər']) {
 assert(game.fits(word,nounRound.seed));
 assert(!nounRound.words.has(word),word+' is a generated noun form');
}
const pomegranate=game.deal(seeds.find(word=>game.fits('nara',word)),answerIndex);
assert(pomegranate.words.has('nar'));
assert(game.scoreWord(pomegranate,'nara').error);
for(const code of ['th','kq','kat','aq']){
 const board=seeds.find(word=>game.fits(code,word));
 assert(!game.deal(board,answerIndex).words.has(code),code+' is notation');
 assert(!answerIndex.headword(code),code+' must stay out of the results');
}
for(const word of ['at','al','as','bor','əliaşağı','əliyuxa']){
 assert(answerIndex.headword(word),word+' has a lexical meaning');
}
const points=()=>Number($('wheelPoints').textContent);
const live=()=>$('wheelLive').textContent;
const effect=()=>$('wheelScoreEffects').firstElementChild;
const gloss=()=>$('wheelGloss').querySelector('span[lang=en]');
function reward(word,amount){
 assert.equal(effect()?.querySelector('strong').textContent,'+'+amount);
 assert.equal($('wheelGloss').querySelector('strong')?.textContent,word);
 assert(gloss()?.textContent&&gloss().textContent!=='…');
}
function typeWord(word){
 for(const key of [...word,'Enter']){
  const event=new window.Event('keydown',{bubbles:true,cancelable:true});
  Object.assign(event,{key});
  window.document.body.dispatchEvent(event);
 }
}
const indices=word=>{
 const available=[...board];
 return [...word].map(c=>{
  const index=available.indexOf(c);
  assert(index>=0);
  available[index]='';
  return index;
 });
};
dial.getBoundingClientRect=()=>({left:8,top:180,width:320,height:320});
function finger(type,index,id=5){
 const {x,y}=centers[index];
 app.pointer('pointer'+type,id,8+x*.8,180+y*.8,dial);
}
function stroke(word){
 const path=indices(word);
 finger('down',path.shift());
 const end=path.pop();
 for(const i of path)finger('move',i);
 finger('up',end); // last move coalesced into the lift
}
function tap(i){finger('down',i);finger('up',i);}
function advance(ms){
 now+=ms;
 intervals.slice().forEach(tick=>tick());
}
function resume(){
 dialog.querySelector('.wheel-dialog-top button').click();
 dialog.dispatchEvent(new window.Event('close')); // linkedom has no native dialog close event
}
finger('down',0);finger('move',1);
assert.equal(captures.get(5),dial);
finger('down',3,6);finger('move',4,6);finger('up',5,6);
assert.equal(live(),upper(board.slice(0,2)));
finger('move',4);finger('move',1);
assert.equal(live(),upper(board.slice(0,2)));
finger('cancel',1);finger('up',2);
assert.equal(points(),0);assert.equal(captures.size,0);
assert(!dial.querySelector('.selected'));
assert.equal(board.length,8);
finger('down',0);
const coalesced=new window.Event('pointermove');
const sample=i=>({clientX:8+centers[i].x*.8,clientY:180+centers[i].y*.8});
Object.assign(coalesced,sample(4),{pointerId:5,getCoalescedEvents:()=>[sample(1),sample(3)]});
dial.dispatchEvent(coalesced);
assert.equal(live(),upper(board[0]+board[1]+board[3]+board[4]));
finger('cancel',4);
tap(0);tap(1);tap(2);tap(0);
assert.equal(live(),upper(board.slice(0,3)),'tapping an already used tile never submits a word');
tap(1);tap(1);tap(0);
assert(!dial.querySelector('.selected'));
tap(0);middle.click();
assert.equal(points(),0);assert.match(live(),/2 hərf/);

const [word,second]=examples;
stroke(word);
assert.equal(points(),word.length);
reward(word,word.length);
assert.equal(gloss().textContent,'dog, cop (slang)');
effect().dispatchEvent(new window.Event('animationend'));
assert(!effect(),'Points are cleared after their fade');
stroke(word);assert.equal(points(),word.length);assert.match(live(),/tapmısan/);
assert(!effect(),'A repeat is never awarded a second pop-up');
assert.equal($('wheelGloss').querySelector('strong').textContent,word);
indices(second).forEach(tap);
assert.equal(middle.getAttribute('aria-label'),'Sözü yoxla');
middle.click();
assert.equal(points(),word.length+second.length);
reward(second,second.length);
assert.equal(gloss().textContent,'to whom');
const typed=examples[2];
typeWord(typed);
reward(typed,typed.length);
assert.equal(gloss().textContent,'whose');
for(const w of examples.slice(3,5))stroke(w);
assert.equal($('wheelHint').textContent,upper(seed[0])+' _ _ _ _ _ _ '+upper(seed.at(-1)));
const sum=examples.slice(0,5).reduce((s,w)=>s+w.length,0);
assert.equal(points(),sum);
stroke(seed);assert.equal(points(),sum+16);
reward(seed,16);
assert(effect().classList.contains('wheel-score-bonus'));
assert.equal($('wheelFound').firstElementChild.textContent,upper(seed));
assert.equal($('wheelCount').textContent,'6 / '+round.words.size);

advance(3500);
assert.equal($('wheelTime').textContent,'1:57');
// Mobile browsers can omit the native click after the preceding swipe.
const pause=$('wheelPause'),touch={identifier:7,clientX:180,clientY:702};
window.document.elementFromPoint=()=>pause;
for(const type of ['touchstart','touchend']){
 const event=new window.Event(type,{bubbles:true,cancelable:true});
 Object.assign(event,{touches:type==='touchstart'?[touch]:[],changedTouches:[touch]});
 pause.dispatchEvent(event);
 if(type==='touchend')assert(event.defaultPrevented);
}
assert(dialog.hasAttribute('open'));
advance(45000);
assert.equal($('wheelTime').textContent,'1:57');resume();
advance(2000);assert.equal($('wheelTime').textContent,'1:55');
$('studyHome').click();advance(180000);
assert(window.document.querySelector('.wheel-sound').hidden);
assert(!effect());
$('studyToday').querySelector('.desk-wheel button').click();
assert(dialog.hasAttribute('open'));resume();
assert.equal(letters(),board);assert.equal(points(),sum+16);
finger('down',0);advance(115000);finger('up',1);
assert.equal(captures.size,0);
assert(!host.querySelector('.wheel-results').hidden);
assert.equal(host.querySelector('.wheel-total').textContent,(sum+16)+' xal');
assert.equal(JSON.parse(storage.get('soz-toxumasi:wheel-scores'))[0].score,sum+16);

// Every playable spelling has a bilingual headword or links to a grammar form.
model.ensureText();
const checked=new Set();
let addedVowelBoards=0;
assert.equal(new Set(seeds.map(signature)).size,seeds.length);
for(const seed of seeds){
 const {words}=game.deal(seed,answerIndex);
 const headwords=[...words].filter(w=>w.length>=3&&answerIndex.headword(w));
 const vowelBoard=/[öü]/u.test(seed);
 assert(headwords.length>=(vowelBoard?16:20)&&headwords.length<=100,seed);
 assert(seed.length===8&&words.has(seed));
 let common=0;
 for(const w of words){
  const node=answerIndex.headword(w),form=answerIndex.forms.get(w);
  if(w.length>=3&&w.length<=5&&model.frequency(node)?.rank<=5000)common++;
  if(checked.has(w))continue;
  if(form){
   assert(form.base.az&&form.base.en&&form.en&&form.az,w);
  }else{
   const info=window.WordInfo.describeWord(node,model.byWord);
   assert(info.definition&&info.definitionEnglish,w);
  }
  checked.add(w);
 }
 assert(common>=(vowelBoard?7:10),seed);
 if(vowelBoard&&(headwords.length<20||common<10))addedVowelBoards++;
}
assert(addedVowelBoards>0,'The build adds real boards with the less represented vowels');
assert.equal(checked.size,window.SozWheelData.wordCount);
assert(checked.size>=20000);
const pair=game.deal('danışmaq',answerIndex);
assert.equal(game.scoreWord(pair,'danışmaq').points,16);
assert.equal(pair.clue,'daşınmaq');
assert.equal(game.scoreWord(pair,'daşınmaq').points,16);
assert.equal(pair.bonus,32);assert(!pair.clue);
assert.equal(game.scoreWord(pair,'daşınmaq').error,'Bu sözü tapmısan');
assert.equal($('wheelAnswers').children.length,6);
$('wheelAnswers').firstElementChild.click();
assert.equal($('wheelDialogTitle').textContent,word);
assert(dialog.querySelector('.wheel-meaning p[lang=en]').textContent);
resume();
$('wheelAnswers').children[1].click();
assert.equal($('wheelDialogTitle').textContent,'kimə');
assert.equal(dialog.querySelector('.wheel-meaning p[lang=en]').textContent,'to whom');
dialog.querySelector('.wheel-main').click();
assert.equal($('meaningWord').textContent,'kim');
window.location.hash='#study/wheel';window.dispatchEvent(new window.Event('hashchange'));
$('wheelMisses').click();
assert.equal($('wheelAnswers').children.length,round.words.size-6);
const missed=lower($('wheelAnswers').firstElementChild.textContent);
$('wheelAnswers').firstElementChild.click();
assert.equal($('wheelDialogTitle').textContent,missed);
dialog.querySelector('.wheel-main').click();
assert.equal($('mapReaderReturn').getAttribute('href'),'#study/wheel');
window.location.hash='#study/wheel';window.dispatchEvent(new window.Event('hashchange'));
assert.equal($('wheelMisses').getAttribute('aria-pressed'),'true');
$('wheelReplay').click();
assert.notEqual(signature(letters()),signature(board));
assert.equal(points(),0);assert.equal($('wheelTime').textContent,'2:00');
assert.equal($('wheelGloss').textContent,'');
assert.equal(Number($('wheelRecord').textContent),sum+16);
assert.equal(app.errors.length,0);
console.log('PASS Söz halqası, swipes, tap entry, timers, Kainat and '+checked.size+' bilingual words on '+seeds.length+' wheels.');
