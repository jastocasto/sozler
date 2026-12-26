'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {translateDetailed}=await import('../dist/translator/engine.js');
 const {locationReading}=await import('../dist/translator/location-readings.js');
 const {relativeEvents}=await import('../dist/translator/relative-readings.js');
 const {restoreMeasurements}=await import('../dist/translator/measurements.js');
 const {translationChecks}=await import('../dist/translator/context.js');
 const cases=require('../scripts/evaluate_translation_relative.cjs');
 const bad=[];
 for(const [lang,rows] of Object.entries(cases)){
  for(const [input,...checks] of rows){
   const result=relativeEvents(input,lang);
   if(!result||checks.some(check=>typeof check==='string'?!result.toLocaleLowerCase('az').includes(check):!check.test(result)))bad.push({input,result});
  }
 }
 assert.equal(bad.length,0,JSON.stringify(bad.slice(0,3)));
 assert.equal(relativeEvents('Üç gün əvvəl aldığı bileti bu gün qaytardı.','az'),'Today, they returned the ticket they had bought three days ago.');
 assert.equal(relativeEvents('Mən dünən yazdığın məktubu bu gün göndərdim.','az'),'Today, I sent the letter you had written yesterday.');
 assert.equal(relativeEvents('Today I opened the document she had sent last month.','en'),'Mən onun keçən ay göndərdiyi sənədi bu gün açdım.');
 assert.equal(relativeEvents('He returned the book I had bought yesterday.','en'),undefined);
 assert.equal(relativeEvents('Sənin dünən aldığım bileti bu gün qaytardım.','az'),undefined);
 assert.equal(relativeEvents('Dünən aldığım bileti bu gün qaytarmadım.','az'),undefined);
 for(const [lang,input,expected] of [
  ['az','O, dərsdən sonra məşqə getdiyini dedi.','They said they went to practice after class.'],
  ['az','Biz işdən sonra evə getdiyimizi dedik.','We said we went home after work.'],
  ['en','She said that she had gone to practice after school.','O, məktəbdən sonra məşqə getdiyini dedi.'],
  ['en','I said I went to the library before lunch.','Mən nahardan əvvəl kitabxanaya getdiyimi dedim.']
 ]){
  const answer=await translateDetailed(input,lang);
  assert.equal(answer.text,expected,input);
  assert.ok(answer.complete);
 }
 for(const text of ['I said she went to work after lunch.','She said she never went home after class.','I said I went home after class yesterday.']){
  assert.equal(locationReading(text,'en'),undefined,text);
 }
 const source='7 min 500 bilet satılıb.';
 assert.equal(restoreMeasurements(source,'7 thousand 500 tickets were sold.','az'),'7,500 tickets were sold.');
 assert.equal(restoreMeasurements(source,'8 thousand 500 tickets were sold.','az'),'8 thousand 500 tickets were sold.');
 assert.equal(restoreMeasurements('2,501 people','2,501 nəfər','en'),'2 501 nəfər');
 assert.equal(restoreMeasurements('3.000 kg','3,000 kq','en'),'3,000 kq');
 assert.equal(restoreMeasurements('A 5 min walk','5 dəqiqə','en'),'5 dəqiqə');
 assert.equal(restoreMeasurements('7,500','https://example.org/7,500','en'),'https://example.org/7,500');
 assert.equal(translationChecks(source,'7,500 tickets were sold.','az').length,0);
 assert.ok(translationChecks(source,'7,000 tickets were sold.','az').length);
 console.log('Event order, time, participants, destinations and quantities passed.');
})().catch(error=>{console.error(error);process.exitCode=1});
