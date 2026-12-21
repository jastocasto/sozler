'use strict';
const assert=require('node:assert/strict');
const {boot}=require('./galaxy-harness.cjs');
const {window,model,$,errors}=boot({hash:'#study',reduced:true});
const game=window.SozSentenceGames,{sentences,dialogues}=window.SozSentenceGamesData;
const build=$('studyBuild'),chat=$('studyChat');
const store=window.SozStudyUI.createStore(model);
function progress(){store.refresh();return store.summary(model.nodes.length);}
const go=hash=>{window.location.hash=hash;window.dispatchEvent(new window.Event('hashchange'));};
const all=(host,q)=>Array.from(host.querySelectorAll(q));
const click=(host,q)=>host.querySelector(q).click();
const text=(host,q)=>host.querySelector(q).textContent;
const phrase=()=>sentences.find(card=>card.en===text(build,'.builder-prompt'));
const fill=tile=>all(build,'.builder-tray button').find(b=>!b.disabled&&b.textContent===tile).click();
const answer=()=>all(build,'.builder-answer button').map(b=>b.textContent);
const reply=line=>all(chat,'.chat-options button').find(b=>b.textContent===line.az).click();
assert.equal(sentences.length,140);
assert.equal(new Set(sentences.map(s=>s.en)).size,sentences.length);
assert.equal(new Set(sentences.map(s=>game.printed(s,s.orders[0]))).size,sentences.length);
assert.equal(dialogues.length,24);
assert.equal(new Set(game.lessonKeys).size,188);
assert(game.lessonKeys.every(key=>window.SozStudyGames.lessonKeys.includes(key)));
for(const card of [...sentences,...dialogues])assert(model.byWord.has(card.word),card.word);
for(const [level,count] of Object.entries({short:20,daily:20,long:40,advanced:60})){
 assert.equal(sentences.filter(c=>c.level===level).length,count,level);
}
for(const card of sentences){
 assert(card.why&&card.en&&card.parts.every(Boolean)&&'?.!'.includes(card.end));
 assert(card.parts.every(part=>part===','||!/[.,!?:;]/.test(part)),card.key);
 if(card.level==='advanced')assert(card.parts.length>=7);
 assert(!/^,| ,|,,|,[.?!]/.test(game.printed(card,card.orders[0])));

 for(const order of card.orders){
  assert.equal([...order].sort((a,b)=>a-b).join(),card.orders[0].join());
  assert(game.prefix(card,order).solved);
  assert.equal(game.prefix(card,order.slice(0,2)).size,2);
 }
 for(let i=0;i<10;i++)assert(!game.prefix(card,game.scramble(card)).solved);
}
for(const scene of dialogues){
 assert.equal(scene.turns.length,2);
 assert(scene.title&&scene.person&&scene.ending.every(Boolean));
 for(const turn of scene.turns){
  assert(turn.az&&turn.en&&turn.goal);
  assert.equal(new Set(turn.choices.map(c=>c.az)).size,3);
  assert(turn.choices.every(c=>c.az&&c.en&&c.reason));
 }
}
const rects=[
 {top:0,bottom:44,left:0,right:180,width:180},
 {top:0,bottom:44,left:188,right:232,width:44},
 {top:52,bottom:96,left:44,right:120,width:76}
];
assert.equal(game.dropAt(rects,2,175,36).index,0,'respect a long word on the selected row');
assert.equal(game.dropAt(rects,0,210,18).to,1,'drop on the next word to swap');
assert.equal(game.dropAt(rects,1,90,18).to,0,'swap backwards');
assert.equal(game.dropAt(rects,-1,184,25).to,1,'insert from the tray into a gap');
assert.equal(game.dropAt(rects,-1,0,70).to,2,'insert before a wrapped row');
assert.equal(game.dropAt(rects,-1,220,90).to,3,'append after the last row');
assert.equal(game.dropAt([],-1,25,18).to,0);
// A missed due exercise outranks due, unseen and future cards. Avoid
// repeating the previous hand when another hand is available.
const short=sentences.filter(c=>c.level==='short');
const history={
 day:()=> '2026-10-15',
 lesson:key=>{
  const index=short.findIndex(c=>c.key===key);
  if(index>2)return null;
  return {due:index===0?'2026-10-16':'2026-10-14',evidence:{recall:{lastCorrect:index!==2}}};
 }
};
const hand=game.deal(short,history,[short[3]],5);
assert.equal(hand[0],short[2]);assert.equal(hand[1],short[1]);
assert(!hand.includes(short[0])&&!hand.includes(short[3]));
click($('studyToday'),'.desk-build button');
assert.equal(phrase(),sentences[0]);
assert(build.querySelector('.game-next').disabled);
const englishVisible=visible=>{
 const toggle=build.querySelector('.builder-english');
 assert.equal(toggle.getAttribute('aria-pressed'),String(visible));
 assert.equal($(toggle.getAttribute('aria-controls')).hidden,!visible);
};
englishVisible(true);
fill('sənə');fill('sabah');
const draft=build.querySelector('.builder-answer button');
click(build,'.builder-english');
englishVisible(false);
assert.equal(window.localStorage.getItem('soz-toxumasi:builder-english'),'off');
assert.equal(build.querySelector('.builder-answer button'),draft);
assert.deepEqual(answer(),['sənə','sabah']);
assert.equal(progress().today.attempts,0);
fill('edəcəyəm');fill('zəng');
// Drag across a neighbour, return it, and release outside without removing it.
function drag(from,x,release='pointerup'){
 const tiles=all(build,'.builder-answer button');
 build.querySelector('.builder-panel').getBoundingClientRect=()=>({left:0,right:340,top:0,bottom:68});
 tiles.forEach((t,i)=>t.getBoundingClientRect=()=>({left:10+80*i,right:80+80*i,top:10,bottom:54,width:70,height:44}));
 for(const type of ['pointerdown','pointermove',release]){
  const e=new window.Event(type,{bubbles:true,cancelable:true});
  Object.assign(e,{pointerId:7,button:0,pointerType:'mouse',clientX:type==='pointerdown'?45+80*from:x,clientY:32});
  tiles[from].dispatchEvent(e);
 }
 assert(!build.querySelector('.builder-lift'));
}
drag(0,125);assert.deepEqual(answer(),['sabah','sənə','edəcəyəm','zəng']);
drag(1,45);drag(0,285,'pointercancel');drag(0,400);
assert.deepEqual(answer(),['sənə','sabah','edəcəyəm','zəng']);
click(build,'.game-next');
assert.equal(progress().today.attempts,1);
assert.equal(text(build,'.guided'),'edəcəyəm');
click(build,'.game-next');
assert.equal(progress().today.attempts,1);
click(build,'.game-tabs button:nth-child(3)');
assert.equal(phrase().level,'long');
englishVisible(false);
click(build,'.builder-hint');
assert.equal(answer()[0],phrase().parts[0]);
click(build,'.game-tabs button:first-child');
assert.deepEqual(answer(),['sənə','sabah','edəcəyəm','zəng']);
click(build,'.builder-hint');
assert.deepEqual(answer(),['sənə','sabah','zəng','edəcəyəm']);
const arrow=key=>{
 const event=new window.Event('keydown',{cancelable:true});
 event.key=key;
 build.querySelector('.builder-answer button:nth-child(2)').dispatchEvent(event);
};
arrow('ArrowLeft');assert.deepEqual(answer(),['sabah','sənə','zəng','edəcəyəm']);
arrow('ArrowLeft');assert.deepEqual(answer(),['sənə','sabah','zəng','edəcəyəm']);
click(build,'.builder-answer button:last-child');
assert.equal(answer().length,3);
fill('edəcəyəm');
click(build,'.game-next');
assert.equal(text(build,'.game-sentence'),'Sənə sabah zəng edəcəyəm.');
englishVisible(false);
assert.match(text(build,'.builder-alternate'),/Sabah sənə zəng edəcəyəm/);
assert.equal(progress().tracked,0);
assert.equal(store.lesson(phrase().key).evidence.recall.conditions.supported.attempts,1);
click(build,'.game-link');
assert.equal($('meaningWord').textContent,'zəng etmək');
assert.equal($('mapReaderReturn').getAttribute('href'),'#study/build');
go('#study/build');
assert(build.querySelector('.builder-solved'));
click(build,'.game-next');
englishVisible(false);
click(build,'.builder-english');
englishVisible(true);
assert.equal(window.localStorage.getItem('soz-toxumasi:builder-english'),'on');
const seen=new Set([sentences[0].key]);
for(let i=1;i<5;i++){
 const card=phrase();seen.add(card.key);card.parts.forEach(fill);
 click(build,'.game-next');assert(build.querySelector('.game-correct'));click(build,'.game-next');
}
assert.equal(seen.size,5);
assert.match(text(build,'.game-title'),/4 \/ 5/);
assert.equal(all(build,'.lesson-note').length,5);
assert.equal(all(build,'.needs-practice').length,1);
click(build,'.lesson-retry');
assert.equal(phrase(),sentences[0]);
phrase().parts.forEach(fill);click(build,'.game-next');click(build,'.game-next');
assert.equal(build.querySelector('.lesson-retry'),null);
click(build,'.game-next');assert(!seen.has(phrase().key));
// Identical comma tiles are interchangeable even if a hint is used next.
const advanced=sentences.filter(s=>s.level==='advanced');
const double=advanced.find(s=>s.key==='build:weather');
const original=sentences.indexOf(double),start=sentences.indexOf(advanced[0]);
[sentences[start],sentences[original]]=[double,advanced[0]];
click(build,'.game-tabs button:last-child');
assert.equal(phrase(),double);
const comma=double.parts.indexOf(','),last=double.parts.lastIndexOf(',');
const take=id=>click(build,'.builder-tray [data-piece="'+id+'"]');
for(let i=0;i<last;i++)take(i===comma?last:i);
click(build,'.builder-hint');
assert.deepEqual(answer(),Array.from(double.parts).slice(0,last+1));
for(let i=last+1;i<double.parts.length;i++)take(i);
assert.deepEqual(answer(),Array.from(double.parts));
assert(!build.querySelector('.game-next').disabled);
click(build,'.game-next');
assert.equal(text(build,'.game-sentence'),'Dedilər ki, günortadan sonra yağış yağacaq, amma göy üzü hələ də açıqdır.');
go('#study');click($('studyToday'),'.desk-chat button');
const first=dialogues[0].turns[0];
assert.equal(text(chat,'.chat-goal'),first.goal);
click(chat,'.chat-translate');assert.equal(text(chat,'.chat-en'),first.en);
reply(first.choices[1]);assert.equal(text(chat,'.game-reason'),first.choices[1].reason);
assert.equal(all(chat,'.chat-reply').filter(x=>x.disabled).length,1);
go('#study/build');go('#study/chat');
assert.equal(text(chat,'.game-incorrect'),first.choices[1].en);
const scenes=new Set();
for(let i=0;i<6;i++){
 const task=dialogues.find(s=>s.title===text(chat,'.game-label'));
 scenes.add(task.id);const turn=task.turns[i%2];
 assert.equal(text(chat,'.chat-goal'),turn.goal);
 if(i%2)assert.equal(text(chat,'.outgoing p'),task.turns[0].choices[0].az);
 reply(turn.choices[0]);assert.equal(text(chat,'.game-reason'),turn.choices[0].reason);
 if(i%2)assert(chat.textContent.includes(task.ending[0]));
 click(chat,'.game-next');
}
assert.equal(scenes.size,3);
assert.match(text(chat,'.game-title'),/5 \/ 6/);
assert.equal(all(chat,'.lesson-note').length,3);
assert.equal(progress().today.attempts,15);
assert.equal(progress().tracked,0);
assert.equal(store.lesson(first.key).evidence.recognize.conditions.supported.attempts,2);
click(chat,'.lesson-note .game-save');assert.equal(progress().tracked,1);
assert.equal(progress().assessed,0);
click(chat,'.lesson-retry');assert.equal(text(chat,'.chat-goal'),first.goal);
assert.match(text(chat,'.game-count'),/1 \/ 2/);
assert.deepEqual(errors,[]);
console.log('PASS 140 sentence puzzles and 48 conversation turns, hints, alternate orders, scoring, review, Kainat and opt-in saves.');
