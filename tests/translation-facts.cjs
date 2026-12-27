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
 for(const [lang,original,answer,expected=answer] of [
  ['az','12 500 tamaşaçı','12.500 spectators','12,500 spectators'],
  ['az','12\u202f500,25 manat','12.500,25 manats','12,500.25 manats'],
  ['en','1,350,070.25 kg','1.350.070,25 kq','1 350 070,25 kq'],
  ['en','7,500 tickets and 12,000 seats','12.000 oturacaq və 7.500 bilet','12 000 oturacaq və 7 500 bilet'],
  ['en','7,500, 8,500 and 9,500','7,500, 8,500 və 9,500','7 500, 8 500 və 9 500'],
  ['en','7,500.12 manat','7.500,21 manat'],
  ['en','7,500 people','7.501 nəfər'],
  ['az','7,500 kq','7.500 kg'],
  ['en','7.500 kg and 7,500 kg','7,500 kq və 7.500 kq'],
  ['az','12 500 ton və 12,500 ton','12.500 tons and 12,500 tons'],
  ['az','telefon nömrəsi 50 700 123 456','phone number 50 700 123 456'],
  ['az','12 500 nəfər','https://example.com/12.500'],
  ['en','https://example.com/7,500','7,500'],
  ['en','7,500 tickets','7,500,000 bilet'],
  ['en','7,500 tickets','v7,500 və 7,500.00'],
  ['az','12 500,75 manat','12,500.75 manats']
 ])assert.equal(restoreMeasurements(original,answer,lang),expected,original);
 assert.equal(translationChecks(source,'7,500 tickets were sold.','az').length,0);
 assert.ok(translationChecks(source,'7,000 tickets were sold.','az').length);
 console.log('Event order, time, participants, destinations and quantities passed.');
})().catch(error=>{console.error(error);process.exitCode=1});
