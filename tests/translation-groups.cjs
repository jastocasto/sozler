'use strict';
const assert=require('node:assert/strict');
const {cases,meets}=require('../scripts/evaluate_translation_groups.cjs');
(async()=>{
 const {groupReading}=await import('../dist/translator/group-readings.js');
 const {translateDetailed,translateParts,translateSelection,spelling}=await import('../dist/translator/engine.js');
 for(const [lang,items] of Object.entries(cases))for(const [input,...checks] of items){
  const text=groupReading(input,lang);
  assert(text&&meets(lang,text,checks),input+' → '+text);
 }
 for(const [az,en] of [
  ['İkimiz də məşqə getdik.','Both of us went to practice.'],
  ['İkimiz də dünən axşam evə getdik.','Both of us went home last night.'],
  ['Heç birimiz sualı başa düşmədik.','None of us understood the question.'],
  ['Üçünüz də oyuna baxdınız.','All three of you watched the game.'],
  ['İkisi də dünən evə qayıtdı.','Both of them returned home yesterday.'],
  ['Hər birimiz xəbəri eşitdik.','Each of us heard the news.'],
  ['Hər biriniz gecikdiniz.','Each of you was late.'],
  ['Bizdən biri gecikdi.','One of us was late.'],
  ['Sizdən yalnız biri sualı başa düşdü.','Only one of you understood the question.'],
  ['Onlardan biri sabah gələcək.','One of them will come tomorrow.'],
  ['Hamımız sabah məşqə gələcəyik.','All of us will come to practice tomorrow.'],
  ['Dördümüz də iştirak etdik.','All four of us participated.'],
  ['Beşiniz də xəbəri eşidəcəksiniz.','All five of you will hear the news.'],
  ['Heç biriniz məktuba cavab vermədiniz.','None of you answered the letter.'],
  ['Heç biri gecikmədi.','None of them were late.'],
  ['Hamısı gələn həftə işləyəcək.','All of them will work next week.'],
  ['Altımız da məktəbə getdik.','All six of us went to school.'],
  ['Yeddiniz də kitabı aldınız.','All seven of you bought the book.'],
  ['Səkkizimiz də razılaşdıq.','All eight of us agreed.'],
  ['Doqquzunuz da oyuna gəldiniz.','All nine of you came to the game.'],
  ['Onumuz da çimərliyə getdik.','All ten of us went to the beach.']
 ]){
  for(const [input,lang,expected] of [[az,'az',en],[en,'en',az]]){
   assert.equal(groupReading(input,lang),expected,input);
   const actual=await translateDetailed(input,lang);
   assert(actual.complete,input);
   assert.equal(actual.text,expected,input);
  }
 }
 for(const [input,en] of [
  ['Hər ikimiz dünən işə getdik.','Both of us went to work yesterday.'],
  ['Onların heç biri gəlmədi.','None of them came.'],
  ['Onlar hamısı oynadılar.','All of them played.'],
  ['Biz hamımız işə qayıtdıq.','All of us returned to work.']
 ])assert.equal(groupReading(input,'az'),en,input);
 for(const [typed,az,en] of [
  ['Bizden biri meshqe geldi.','Bizdən biri məşqə gəldi.','One of us came to practice.'],
  ['Ikimiz de mewqe getdik.','İkimiz də məşqə getdik.','Both of us went to practice.'],
  ['Hech birimiz suali basha dushmedik.','Heç birimiz sualı başa düşmədik.','None of us understood the question.'],
  ['Uchunuz de oyuna baxdiniz.','Üçünüz də oyuna baxdınız.','All three of you watched the game.']
 ]){
  assert.equal(await spelling(typed,'az'),az,typed);
  assert.equal((await translateDetailed(typed,'az')).text,en,typed);
  assert.equal(await translateSelection(typed,{before:'Dedi. ',after:' Getdi.'}),en,typed);
 }
 assert.deepEqual(await translateParts(['We both came home.','You all went to the game.'],'en'),
  ['İkimiz də evə gəldik.','Hamınız oyuna getdiniz.']);
 assert.equal((await translateDetailed('İkimiz də məşqə getdik. Heç birimiz gecikmədik.','az')).text,
  'Both of us went to practice. None of us were late.');
 for(const x of ['Bizdən biri evə getdilər.','İkimiz də məşqə getdiniz.','İkiniz də dərsə getmədiniz.','İkisi də gələn həftə işlədilər.',
   'Heç birimiz oxuduq.','Heç birimiz məktuba cavab verdik.','Üçümüz də kimə kömək etdik?',
   'İkimiz də getdik, amma geri qayıtdıq.','O, heç birimizə inanmadı.','Hamımızın kitabı var.'])
  assert.equal(groupReading(x,'az'),undefined,x);
 for(const x of ['Both of us will come yesterday.','Neither of them came.','Not all of us went.',
   'None of us did not leave.','Both of us went to practice or school.','All of us read the book.',
   'Both of you won?','Only three of them went home.','Both of them went to the gym in July.'])
  assert.equal(groupReading(x,'en'),undefined,x);
 console.log('PASS group size, person, events, negation, agreement, spelling, selections and scope.');
})().catch(e=>{console.error(e);process.exitCode=1;});
