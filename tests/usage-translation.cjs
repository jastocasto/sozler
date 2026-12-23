'use strict';
const assert=require('node:assert/strict');
const cases=require('../dist/case-sentences.js');
(async()=>{
 const {translateDetailed,spelling}=await import('../dist/translator/engine.js');
 const {everyday}=await import('../dist/translator/everyday.js');
 const {examples}=await import('../dist/translator/usage-data.js');
 for(const verb of cases.verbs)for(const subject of cases.subjects)for(const object of cases.objects){
  if(!cases.allowed(subject,object))continue;
  const first=cases.build(verb,subject,object);
  for(const action of first.slot==='action'?cases.actions:[first.action]){
   const {az,en}=cases.build(verb,subject,object,action);
   const match=everyday(az+'.','az');
   assert.equal(match?.en,en+'.',az);
   assert.deepEqual(match.exercise,[verb,subject,object,action]);
   // Neutral “they” and “you” have several readings. The selected sentence
   // must agree with the English input even where a unique inverse is impossible.
   const reverse=everyday(en,'en');
   assert.equal(cases.build(...reverse.exercise).en,en);
  }
 }
 const batch=new Set(require('node:fs').readFileSync('scripts/content/verification/usage-review.tsv','utf8')
  .trim().split('\n').slice(1).map(row=>row.split('\t')[1]));
 // This batch covers the original readings. Later reviews also supply
 // examples for the previously held words, tested by ranked-readings.
 const later=new Set(require('node:fs').readFileSync('scripts/content/verification/ranked-usage.tsv','utf8')
  .split('\n').map(row=>row.split('|')[4]).filter(Boolean));
 const added=examples.filter(row=>!later.has(row[2])).filter(row=>batch.has(row[0]));
 // Keep the original readings and verify the additional senses separately.
 const additions=new Set(['liqa|face','şi|shea','şi|surname']);
 const original=added.filter(([w,id])=>w!=='san'&&!additions.has(w+'|'+id));
 assert.equal(original.length,87);
 for(const key of additions)assert(added.some(([w,id])=>w+'|'+id===key),key);
 assert.deepEqual(added.filter(([w])=>w==='san').map(row=>row[2]),['O, sənəti ilə ad-san qazandı.']);
 for(const [,,az,en] of added){
  assert.equal(everyday(az,'az')?.en,en,az);
  assert.equal(everyday(en,'en')?.az,az,en);
 }
 for(const [az,en] of [
  ['Mən sənə güvənirəm.','I trust you.'],
  ['Biz səni görürük.','We see you.'],
  ['Mən dostumdan qorxuram.','I am afraid of my friend.'],
  ['Mən qızımın gəlməsinə icazə verirəm.','I am allowing my daughter to come.'],
  ['Biz açarları tapdıq.','We found the keys.'],
  ['Çox sayda oyunçu gəldi.','A lot of players came.'],
  ['Az sayda uşaq qaldı.','Few children stayed.'],
  ['Qalın palto.','A thick coat.'],
  ['Evdə qalın.','Stay at home.'],
  ['Parka baxan otaq istəyirəm.','I’d like a room overlooking the park.'],
  ['Çay dənizə axır.','The river flows into the sea.'],
  ['Bu, axmaq bir fikir idi.','That was a foolish idea.'],
  ['Belə eləmə!','Don’t do that!']
 ]){
  for(const [s,target,lang] of [[az,en,'az'],[en,az,'en']]){
   const result=await translateDetailed(s,lang);
   assert(result.complete,s);assert.equal(result.text,target,s);
  }
 }
 assert.equal(everyday('Seni gozleyirem.','az')?.en,'I am waiting for you.');
 assert.equal(everyday('Men sene qulaq asiram.','az')?.en,'I am listening to you.');
 assert.equal(everyday('Onun daniwmasina imkan ver.','az')?.en,'Let them speak.');
 assert.equal(everyday('Biz acari tapdiq','az').sense,'found');
 assert.equal(everyday('Qalın kitab','az').sense,'thickness');
 assert.equal(everyday('Burda qalın','az').sense,'stay');
 assert.equal(everyday('Mən səninlə fəxr edirəm.','az').sense,'pride');
 assert.equal(await spelling('Men sene guvenirem.','az'),'Mən sənə güvənirəm.');
 assert.equal(await spelling('Biz acari tapdiq.','az'),'Biz açarı tapdıq.');
 for(const s of ['Mən səni güvənirəm.','Biz ona baxıram.', 'Biz açarı tapdıq?', 'Bir az qalın kitab istəyirəm.', 'Evdə qalın. Sonra danışarıq.', 'Men acari tapdiq.', 'Mən səni görmürəm.'])assert(!everyday(s,'az'),s);
 assert.equal((await translateDetailed('Men sene guvenirem. Biz acari tapdiq.\n\nOrada qalın.','az')).text,'I trust you. We found the key.\n\nStay there.');
 console.log('Both directions, participant agreement, contextual senses, spelling and whole-message boundaries passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
