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
assert.equal(sentences.length,60);
assert.equal(dialogues.length,24);
assert.equal(new Set(game.lessonKeys).size,108);
assert(game.lessonKeys.every(key=>window.SozStudyGames.lessonKeys.includes(key)));
for(const card of [...sentences,...dialogues])assert(model.byWord.has(card.word),card.word);
for(const level of ['short','daily','long'])assert.equal(sentences.filter(c=>c.level===level).length,20);
for(const card of sentences){
 assert(card.why&&card.en&&card.parts.every(Boolean)&&'?.!'.includes(card.end));
 assert.equal(new Set(card.parts).size,card.parts.length);
 for(const order of card.orders){
  assert.equal([...order].sort().join(),card.orders[0].join());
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
fill('sənə');fill('sabah');fill('edəcəyəm');fill('zəng');
click(build,'.game-next');
assert.equal(progress().today.attempts,1);
assert.equal(text(build,'.guided'),'edəcəyəm');
click(build,'.game-next');
assert.equal(progress().today.attempts,1);
click(build,'.game-tabs button:last-child');
assert.equal(phrase().level,'long');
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
assert.match(text(build,'.builder-alternate'),/Sabah sənə zəng edəcəyəm/);
assert.equal(progress().tracked,0);
assert.equal(store.lesson(phrase().key).evidence.recall.conditions.supported.attempts,1);
click(build,'.game-link');
assert.equal($('meaningWord').textContent,'zəng etmək');
assert.equal($('mapReaderReturn').getAttribute('href'),'#study/build');
go('#study/build');
assert(build.querySelector('.builder-solved'));
click(build,'.game-next');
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
assert.equal(progress().today.attempts,14);
assert.equal(progress().tracked,0);
assert.equal(store.lesson(first.key).evidence.recognize.conditions.supported.attempts,2);
click(chat,'.lesson-note .game-save');assert.equal(progress().tracked,1);
assert.equal(progress().assessed,0);
click(chat,'.lesson-retry');assert.equal(text(chat,'.chat-goal'),first.goal);
assert.match(text(chat,'.game-count'),/1 \/ 2/);
assert.deepEqual(errors,[]);
console.log('PASS 60 sentence puzzles and 48 conversation turns, hints, alternate orders, scoring, review, Kainat and opt-in saves.');
