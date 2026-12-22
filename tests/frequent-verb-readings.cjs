'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const read=file=>fs.readFileSync('scripts/content/verb-cases/'+file,'utf8').split(/\r?\n/u)
 .filter(line=>line&&!line.startsWith('#')).map(line=>line.split('|'));
require('../dist/form-practice.js');
require('../dist/verb-case-data.js');

(async()=>{
 const {translateDetailed,spelling}=await import('../dist/translator/engine.js');
 const {everyday,readMessage}=await import('../dist/translator/everyday.js');
 const {search}=globalThis.SozReadingMatches;
 const {examples}=globalThis.SozVerbCaseData;
 const sentences=read('frequent-examples.tsv').map(([verb,frame,marked,en])=>{
  const az=marked.replace(/[\[\]]/gu,'');
  const row=examples[verb]?.find(r=>r[0]===frame&&r[1]===az&&r[2]===en);
  assert(row,verb+' '+az);
  assert.deepEqual((row[4]||[]).map(([at,n])=>az.slice(at,at+n)),
   [...marked.matchAll(/\[([^\]]+)\]/gu)].map(m=>m[1]),marked);
  return {verb,az,en};
 });
 const drills=globalThis.SozFormPractice.items;
 for(const {verb,az,en} of [...sentences,...drills]){
  const plain=s=>s.replace(/^I’m /u,'I am ').replaceAll('’',"'");
  for(const [input,lang,expected] of [[az,'az',en],[en,'en',az]]){
   const hit=everyday(input,lang);
   assert.equal(hit?.word,verb,input);
   assert.equal(search(input)?.word,verb,input);
   const result=await translateDetailed(input,lang);
   assert(result.complete,input);
   assert.equal(plain(result.text),plain(expected),input);
  }
 }
 for(const [input,expected] of [
  ['Men sene fexr edirem.','Mən səninlə fəxr edirəm.'],
  ['Mən səndən fəxr edirəm.','Mən səninlə fəxr edirəm.'],
  ['Seni fexr edirem!','Səninlə fəxr edirəm!'],
  ['Biz sizi güvənirik.','Biz sizə güvənirik.'],
  ['Sən məni bənzəyirsən.','Sən mənə bənzəyirsən.'],
  ['Mən səni qulaq asıram.','Mən sənə qulaq asıram.'],
  ['Mən səni fərqlənirəm.','Mən səndən fərqlənirəm.']
 ]){
  const match=readMessage(input,'az');
  assert(match?.caseSuggestion,input);
  assert.equal(match.az,expected);
  assert(match.exercise,input);
  assert.equal((await translateDetailed(input,'az')).text,match.en);
  assert.equal(await spelling(input,'az'),expected);
  assert(!readMessage(expected,'az').caseSuggestion);
 }
 for(const input of ['Mən səninlə fəxr edirəm.','Sənə qulaq asıram.','Mən səni görürəm.',
  'Mən sənə baxıram.', 'Mən səni bənzəyirəm, amma bilmirəm.', 'Leyla sənə fəxr edirəm.',
  'Sən məni fəxr edirəm.', 'Mən sənə fəxr edirdim.', 'Biz sizə fəxr edirəm.',
  'Sənə fəxr edirəm?','Sənə fəxr edirəm. Başqa söz.', 'https://test.test/seni']){
  assert(!readMessage(input,'az')?.caseSuggestion,input);
 }
 for(const [az,en,word] of [
  ['Məşqdə iştirak edə bilmədik.','We couldn’t take part in practice.','iştirak etmək'],
  ['Sən dünən məşqə qatıldın?','Did you join practice yesterday?','qatılmaq'],
  ['Sabah məşqə qatıla biləcəksən?','Will you be able to join practice tomorrow?','qatılmaq'],
  ['Sənə rast gəldim.','I bumped into you.','rast gəlmək'],
  ['Mən səninlə qarşılaşmadım.','I did not run into you.','qarşılaşmaq'],
  ['Dünən sənə yaxınlaşdım.','I approached you yesterday.','yaxınlaşmaq'],
  ['Məni dəstəkləmədilər.','They did not support me.','dəstəkləmək'],
  ['Dostumdan gizləndim.','I hid from my friend.','gizlənmək'],
  ['Oyunu udduq.','We won the game.','udmaq'],
  ['Həbi uddum.','I swallowed the pill.','udmaq'],
  ['İşığı söndürdüm.','I turned off the light.','söndürmək']
 ]){
  assert.equal(everyday(az,'az')?.en,en,az);
  assert.equal(everyday(en,'en')?.word,word,en);
  assert.equal(search(az)?.word,word,az);
 }
 for(const [word,predicate] of [['qoşulmaq','qoşulduq'],['qatılmaq','qatıldıq']]){
  const source='Biz görüşə '+predicate+'.';
  const hit=everyday(source,'az');
  assert.equal(hit.word,word);
  assert.equal(hit.en,'We joined the meeting.');
  assert.equal(search(source).word,word);
 }
 assert.equal(everyday('We joined the meeting.','en').word,'qoşulmaq');
 assert.equal(search('Oyunu udduq.').sense,'win');
 assert.equal(search('Həbi uddum.').sense,null);
 for(const s of ['Mən məşqə iştirak etdim.','Mən məşqdə qatıldım.','Biz sənə bənzəyirəm.',
  'Dünən oyunu udacağıq.', 'Səninlə qarşılaşdım və sənə dedim.'])assert(!everyday(s,'az'),s);
 const chat='Men de mewqe qatildim.\nOyunu udduq.';
 assert.equal(await spelling(chat,'az'),'Mən də məşqə qatıldım.\nOyunu udduq.');
 assert.equal((await translateDetailed(chat,'az')).text,'I joined in the practice too.\nWe won the game.');
 console.log(sentences.length+' teaching examples and '+drills.length+' case drills in both directions, grammar suggestions and clause boundaries passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});
