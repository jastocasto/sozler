'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {boot}=require('./galaxy-harness.cjs');
const {window,$,model,input,errors}=boot({hash:'#study',reduced:true});
const {sentences,dialogues,printed}=window.SozSentenceGamesData;
const {search}=window.SozReadingMatches;
const {match,links}=window.SozLessonLinks;
const go=hash=>{window.location.hash=hash;window.dispatchEvent(new window.Event('hashchange'));};
const rows=name=>fs.readFileSync('scripts/content/verification/'+name+'.tsv','utf8').trim().split('\n')
 .filter(row=>row&&!row.startsWith('#')).map(row=>row.split('|'));
model.ensureText();
for(const [word,base,ref,slot,az,en,marked,translation] of rows('verb-uses')){
 const node=model.byWord.get(word);
 assert(node,word);
 model.ensureCardSenses(node);
 const meaning=base.startsWith('@')?node.bilingualSenses.find(item=>item.id===base.slice(1)):node;
 assert.equal(meaning?.en,en,word);
 assert.equal(meaning.az,az,word);
 assert(window.SozVerbCaseData.citations[ref]?.[1].startsWith('https://'),word);
 const sentence=marked.replace(/[\[\]]/gu,'');
 assert(window.SozVerbCaseData.examples[word].some(([frame,a,e])=>frame===slot&&a===sentence&&e===translation),word);
 for(const t of [sentence,translation])assert.equal(search(t)?.word,word,t);
 if(base==='-'||base.startsWith('@'))continue;
 assert(links(base).some(link=>link.target===word),word);
 for(const part of [base,word.split(' ').at(-1)])assert(model.related(node).some(r=>r.node.w===part),word+' → '+part);
}
for(const [word,,other] of rows('verb-links')){
 assert(model.related(model.byWord.get(word)).some(r=>r.node.w===other),word+' → '+other);
}
const neighbors=model.related(model.byWord.get('vaxt ayırmaq'));
const nearby=window.ConnectionLayout.relationships(neighbors);
assert.equal(nearby.find(r=>r.node.w==='vaxt tapmaq').edge.type,'topic');
assert(nearby.findIndex(r=>r.node.w==='vaxt tapmaq')<nearby.findIndex(r=>r.node.w==='hər vaxt'));
assert.equal(window.ConnectionLayout.relationships(neighbors.filter(r=>r.edge.type==='root')).find(r=>r.node.w==='vaxt tapmaq').edge.type,'root');
let orderCount=0;
for(const card of sentences){
 const route='build/'+card.key.slice(6);
 for(const order of card.orders){
  const az=printed(card,order);
  assert.equal(search(az)?.word,card.word,az);
  assert.equal(match(az,'az').route,route);
  assert.equal(search(az.slice(0,-1))?.word,card.word,az);
  orderCount++;
 }
 assert.equal(search(card.en)?.word,card.word,card.en);
}
for(const scene of dialogues){
 for(const lang of ['az','en'])assert.equal(match(scene.turns[0][lang],lang)?.route,'chat/'+scene.id);
}
for(const item of [...sentences,...dialogues]){
 const route=item.turns?'chat/'+item.id:'build/'+item.key.slice(6);
 for(const word of [item.word,...window.SozLessonLinks.companions(item)]){
  assert(model.byWord.has(word),word);
  assert(links(word).some(link=>link.route===route),word+' '+route);
 }
}
assert.equal(match('Mən kitab oxuyuram?','az'),undefined);
assert.equal(match('Fikrini dəyişsən','az'),undefined);
assert.equal(match('Fikrini deyissen, mene evvelceden xeber ver.','az').word,'dəyişmək');
const build=$('studyBuild'),chat=$('studyChat');
go('#study/build');
build.querySelector('.builder-tray button').click();
const draft=build.querySelector('.builder-answer button').textContent;
const first=build.querySelector('.builder-prompt').textContent;
go('#w='+encodeURIComponent('xəbər vermək'));
const box=$('wordPracticeLinks');
const pick=(host,selector,label)=>Array.from(host.querySelectorAll(selector)).find(el=>el.textContent.includes(label)).click();
pick(box,'button','Fikrini');
assert.equal(build.querySelector('.builder-prompt').textContent,sentences.find(s=>s.key==='build:plan').en);
const plan=sentences.find(s=>s.key==='build:plan');
for(const index of plan.orders[0]){
 Array.from(build.querySelectorAll('.builder-tray button')).find(b=>!b.disabled&&b.textContent===plan.parts[index]).click();
}
build.querySelector('.game-next').click();
pick(build,'.lesson-related','xəbər vermək');
assert.equal($('meaningWord').textContent,'xəbər vermək');
go('#study/build');
assert.equal(build.querySelector('.builder-answer button').textContent,draft);
assert.equal(build.querySelector('.builder-prompt').textContent,first);
go('#study/chat');
const previous=chat.querySelector('.chat-bubble').textContent;
go('#w='+encodeURIComponent('çay'));
pick(box,'button','çay süzmək');
assert.equal($('meaningWord').textContent,'çay süzmək');
pick(box,'button','Çay süfrəsi');
assert(chat.textContent.includes('Bir stəkan da çay süzüm?'));
go('#study/chat');
assert.equal(chat.querySelector('.chat-bubble').textContent,previous);
go('#kainat');
for(const [text,word] of [
 ['Fikrini deyissen, mene evvelceden xeber ver.','dəyişmək'],
 ['I borrowed money from my sister.','borc almaq'],['Muəllimə sual verdim.','sual vermək'],
 ['Mən iclasda sənə söz verdim.','söz vermək']
]){
 input('search',text);
 const hit=Array.from($('searchResults').children).slice(0,2).find(el=>el.dataset.word===word);
 assert(hit,text);hit.click();
 assert.equal($('meaningWord').textContent,word);
}
assert.match($('meaningEnglish').textContent,/floor/);
assert.equal(errors.length,0,errors.join('\n'));
(async()=>{
 const {readMessage}=await import('../dist/translator/everyday.js');
 const {translateDetailed}=await import('../dist/translator/engine.js');
 const clean=s=>s.toLowerCase().replaceAll('’',"'").replace("i'll ",'i will ').replace("i'm ","i am ").replace(/[,!.?]/gu,'');
 for(const [word,,,,,,marked,en] of rows('verb-uses')){
  const az=marked.replace(/[\[\]]/gu,'');
  for(const [input,lang,expected] of [[az,'az',en],[en,'en',az]]){
   const result=await translateDetailed(input,lang);
   assert(result.complete,input);
   assert.equal(clean(result.text),clean(expected),word+' · '+input);
  }
 }
 for(const [input,expected] of [['Men seni sual verirem.','Mən sənə sual verirəm.'],['Mən sənə işə götürürəm.','Mən səni işə götürürəm.']]){
  const row=readMessage(input,'az');
  assert(row?.caseSuggestion,input);assert.equal(row.az,expected);
 }
 for(const card of sentences){
  const az=printed(card,card.orders[0]);
  for(const [lang,line,expected] of [['az',az,card.en],['en',card.en,az]]){
   const result=await translateDetailed(line,lang);
   assert(result.complete,line);
   // The general reader explicitly spells out both possible genders of 'o'.
   assert.equal(clean(result.text),clean(expected).replace("whether he's at home","whether he or she is at home"),line);
  }
 }
 for(const scene of dialogues)for(const lang of ['az','en']){
  const line=scene.turns[0][lang];
  const row=match(line,lang);
  assert.equal((await translateDetailed(line,lang)).text,row[lang==='az'?'en':'az'],line);
 }
 for(const [lang,text,expected] of [
  ['az','Dunen muellime sual verdim.','I asked the teacher a question yesterday.'],
  ['az','Sene xeber vereceyem.','I will let you know.'],
  ['az','Uşağa dərs verirəm.','I teach the child.'],
  ['az','İclasda sənə söz verdim.','I gave you the floor at the meeting.'],
  ['az','Sənə söz verdim.','I promised you.'],
  ['az','Sənə pul borc verdim.\nSəndən pul borc aldım.','I lent you money.\nI borrowed money from you.'],
  ['en','I will let you know.','Sənə xəbər verəcəyəm.'],
  ['en','I lent you money.','Mən sənə pul borc verdim.'],
  ['en','I borrowed money from you.','Mən səndən pul borc aldım.']
 ]){
  const result=await translateDetailed(text,lang);
  assert(result.complete,text);assert.equal(clean(result.text),clean(expected),text);
 }
 console.log('PASS bilingual builder, '+orderCount+' tile orders, dialogues, references, map links, forms and draft isolation.');
})().catch(e=>{console.error(e);process.exitCode=1;});
