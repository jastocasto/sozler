'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {quantityCheck}=await import('../dist/translator/quantity-checks.js');
 const {englishConsensus,preferDetails}=await import('../dist/translator/candidate-ranking.js');
 const {moneyReading}=await import('../dist/translator/money-readings.js');
 const {intervalReading}=await import('../dist/translator/interval-readings.js');
 const {translateDetailed}=await import('../dist/translator/engine.js');

 for(const [en,az] of [
  ['5 kg and 3 km','3 km və 5 kq'],['6:15 p.m.','18:15'],['7:00 AM','07:00'],
  ['12:00 AM','00:00'],['12 PM','12:00'],['09:30','9:30'],['five days','5 gün'],
  ['5 min','beş dəqiqə'],['5 thousand','5 min'],['23 minutes','iyirmi üç dəqiqə'],
  ['1,520.05 manats','1 520,05 manat'],['10.5 million','10,5 milyon'],
  ['AZN 7.10','7 manat 10 qəpik'],['€1,200.50','1 200,5 avro'],
  ['60 qapiks','0,60 manat'],['7%','7 faiz'],['4 hours and 3 nights','3 gecə və 4 saat'],
  ['100000000000000003','100000000000000003']
 ]){
  assert(quantityCheck(en,'en')(az),en);
  assert(quantityCheck(az,'az')(en),az);
 }
 for(const [en,az] of [
  ['2 days and 3 hours','2 saat və 3 gün'],['02:35 PM','02:35'],['1.5 kg','15 kq'],
  ['£95','95 dollar'],['14.05 manats','14 manat 50 qəpik'],['two weeks','iki ay'],
  ['8 tickets and 8 seats','8 bilet'],['8:45','845'],['60 manats','60 qəpik'],
  ['100000000000000003','100000000000000004']
 ])assert(!quantityCheck(en,'en')(az),en);
 const pick=(text,...options)=>preferDetails(text,options,{best:0,scores:options.map((_,i)=>1-i)});
 assert.equal(pick('I bought 4 tickets.','3 bilet aldım.','Dörd bilet aldım.'),1);
 assert.equal(pick('We waited 2 hours.','2 gün gözlədik.','İki saat gözlədik.'),1);
 assert.equal(pick('The teacher paid $7.','Müəllim 5 dollar ödədi.','Şagird 7 dollar ödədi.'),0);
 assert.equal(pick('The meeting is on Thursday.','İclas cümə günüdür.','İclas cümə axşamıdır.'),1);
 assert.equal(englishConsensus('Bazar ertəsi və çərşənbə axşamı.', ['Monday and Wednesday.','Monday and Tuesday.']),1);
 assert.equal(englishConsensus('Saat 21:30-da.', ['At 9:30 a.m.','At 9:30 p.m.']),1);
 assert.equal(englishConsensus('Qatar saat 14:30-da gələcək.', ['It arrives at 4:30.','It arrives at 3:30.']),0);
 assert.equal(englishConsensus('Cümə günü.', ['Dr. Evans arrives on Friday.','Dr. Evans arrives on Sunday.']),0);
 for(const [az,en] of [
  ['Mən biletlərə 15 manat 5 qəpik verdim.','I paid 15.05 manats for the tickets.'],
  ['Taksiyə 7 manat verdik.','We paid 7 manats for the taxi.'],
  ['Bizə hələ 19 manat borcun var.','You still owe us 19 manats.'],
  ['Sənə 20 manat borcum var.','I owe you 20 manats.'],
  ['Onlara 60 manat borcumuz var.','We owe them 60 manats.'],
  ['Cəmi 10 manatım qalıb.','I only have 10 manats left.'],
  ['2 manatımız qalıb.','We have 2 manats left.'],
  ['On manat xırdalaya bilərsiniz?','Can you give me change for 10 manats?'],
  ['50 manata xırdanız var?','Do you have change for 50 manats?'],
  ['Qatarda gediş haqqı 80 qəpikdir.','The train fare is 80 qəpik.'],
  ['Taksi mənə 30 manata başa gəldi.','The taxi cost me 30 manats.'],
  ['Kitab bizə 55 qəpiyə başa gəldi.','The book cost us 55 qəpik.']
 ]){
  assert.equal(moneyReading(az,'az'),en,az);
  assert.equal(moneyReading(moneyReading(en,'en'),'az'),en,en);
 }
 assert.equal(moneyReading('20 manat xirdalaya bilersiz?','az'),'Can you give me change for 20 manats?');
 assert.equal(moneyReading('I paid AZN 9.50 for the book.','en'),'Kitaba 9,50 manat ödədim.');
 for(const input of ['Mən sənə 5 manat verdim.','O, taksiyə 10 manat vermədi.','Biz 7 manat verdim.',
  '20 manat 150 qəpik ödədik.','Taksiyə 7 dollar verdim.','Mən 9,876 manat ödədim.']){
  assert.equal(moneyReading(input,'az'),undefined,input);
 }
 for(const input of ['I paid 6 manats and 3 euros.','I paid 01 manats.','Can you change my order for 8 manats?',
  'We paid €30 for the tickets.','They paid 5.0001 manats.','I paid 7 manats for the book yesterday.']){
  assert.equal(moneyReading(input,'en'),undefined,input);
 }
 assert.equal(intervalReading('İki gün, bir gecə qaldım.','az'),'I stayed for two days and one night.');
 assert.equal(intervalReading('We will stay for 6 days and 5 nights.','en'),'6 gün, 5 gecə qalacağıq.');
 assert.equal(intervalReading('I stayed for three days and worked two nights.','en'),undefined);
 assert.equal((await translateDetailed('Taksiyə 8 manat verdim.\n20 manat xırdalaya bilərsiniz?','az')).text,
  'I paid 8 manats for the taxi.\nCan you give me change for 20 manats?');
 console.log('PASS amounts, currencies, change, payments, debt, duration, weekdays, time and offline reading.');
})().catch(error=>{console.error(error);process.exitCode=1;});
