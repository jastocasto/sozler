'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {reportFrame}=await import('../dist/translator/context.js');
 const frame=s=>reportFrame(s,'az');
 const delayed=frame('Hava limanında gözləyən sərnişinlərə uçuşun hava şəraitinə görə təxirə salındığı bildirildi.');
 assert.equal(delayed.input,'Hava limanında gözləyən sərnişinlərə bildirildi ki, uçuş hava şəraitinə görə təxirə salınıb.');
 assert.ok(!delayed.review('Passengers waiting at the airport were reported to have been delayed because of the weather.'));
 const correct='Passengers waiting at the airport were told that the flight was delayed due to weather conditions.';
 assert.equal(delayed.review(correct),correct);
 assert.equal(delayed.render(correct),correct);
 for(const bad of ['Passengers were delayed.','The flight has been delayed.','Passengers were told that the flight had not been delayed.',
  'Passengers were told that the flight was delayed 2 hours.','Passengers were waiting for a flight.']){
  assert.ok(!delayed.render(bad),bad);
 }
 const train=frame('Sərnişinlərə qatarın 2 saat gecikəcəyi bildirildi.');
 assert.equal(train.input,'Sərnişinlərə bildirildi ki, qatar 2 saat gecikəcək.');
 assert.ok(train.render('Passengers were told the train would be delayed by 2 hours.'));
 assert.ok(!train.render('Passengers were told the train would be delayed by 3 hours.'));
 assert.ok(!train.render('Passengers were told the train was delayed by 2 hours.'));
 const news=frame('Qəza nəticəsində iki nəfərin həlak olduğu bildirilib.');
 assert.ok(!news.review('Two people were killed in the accident.'));
 assert.ok(news.render('Two people were reportedly killed in the accident.'));
 const cancellation=frame('Jurnalistlərə qərarın hələ qəbul edilmədiyi bildirildi.');
 assert.match(cancellation.input,/qərar hələ qəbul edilməyib/u);
 assert.ok(!cancellation.render('Reporters were told the decision had been made.'));
 assert.ok(cancellation.render('Reporters were told the decision had not yet been made.'));
 const closure=frame('Valideynlərə məktəbin sabah bağlanmayacağı bildirilib.');
 assert.match(closure.input,/məktəb sabah bağlanmayacaq/u);
 assert.ok(closure.review('The parents were told the school would not close tomorrow.'));
 const bus=frame('Qonaqlara avtobusun artıq getdiyi bildirildi.');
 assert.match(bus.input,/avtobus artıq yola düşüb/u);
 assert.ok(!bus.review('Guests were told that the bus was already on.'));
 assert.ok(!bus.render('Guests were told that the bus had already arrived.'));
 assert.ok(bus.render('The guests were told that the bus had already departed.'));
 for(const text of ['Havanın necə olacağı məlum deyil.','Qonaqlara avtobusun Bakıya getdiyi bildirildi.',
  'Tələbələrə imtahanın vaxtının dəyişdirildiyi bildirildi.','Qatarın gəldiyini dedim.',
  'Oyunçulara məşqin təxirə salındığı bildirilmədi.','Sakinlərə yolun sabah açılacağı bildirildi?',
  'O, “Yolun bağlandığı bildirildi” dedi.','Qatarın gecikdiyini bilirdik.']){
  assert.equal(frame(text),undefined,text);
 }
 assert.equal(reportFrame('Qatarın gecikdiyi bildirildi.','en'),undefined);
 console.log('Embedded reports retain their subject, listener, qualification, figures and negation');
})().catch(error=>{console.error(error);process.exitCode=1;});
