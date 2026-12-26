'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {clarify,restoreTerms,scheduleReading,translationChecks}=await import('../dist/translator/context.js');
 const {explicitTimes}=await import('../dist/translator/clock-readings.js');
 const {POST}=await import('../api/translate.mjs');
 for(const [en,az] of [
  ['The flight was moved from 16:30 to 18:45.','Uçuş saat 16:30-dan 18:45-ə keçirildi.'],
  ['The meeting has been moved from 12:00 to 13:10.','İclas saat 12:00-dən 13:10-a keçirilib.'],
  ['The exam will be moved from 09:30 to 14:15.','İmtahan saat 09:30-dan 14:15-ə keçiriləcək.'],
  ['The class was not moved from 15:00 to 16:02.','Dərs saat 15:00-dən 16:02-yə keçirilmədi.']
 ]){
  for(const [source,text,expected] of [['en',en,az],['az',az,en]]){
   assert.equal(scheduleReading(text,source),expected);
   const response=await POST(new Request('https://example.test/api/translate',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text,source})}));
   assert.equal((await response.json()).text,expected,text);
  }
 }
 assert.equal(scheduleReading('The appointment has been rescheduled from 12 AM to 12 PM.','en'),'Görüş saat 00:00-dan 12:00-yə keçirilib.');
 assert.equal(scheduleReading('The concert was moved from 33:00 to 15:00.','en'),'');
 assert.equal(scheduleReading('Konsert saat 12:00-dan 15:00-a qədər keçirildi.','az'),'');
 assert.equal(scheduleReading('The flight was delayed by 2 hours.','en'),'');
 assert.equal(clarify('At 9:45 p.m. on 23 June.','en'),'At 21:45 on 23 June.');
 assert.equal(explicitTimes('At 12:15 a.m. today and 12:05 PM tomorrow.'),'At 00:15 today and 12:05 tomorrow.');
 assert.equal(explicitTimes('At 8pm. At 9 a.m. Next day.'),'At 20:00. At 09:00. Next day.');
 assert.equal(explicitTimes('I am on 720 AM and 1050 AM.'),'I am on 720 AM and 1050 AM.');
 assert.equal(explicitTimes('13:50 pm. 0:30 am. 8:65 pm.'),'13:50 pm. 0:30 am. 8:65 pm.');
 const ids='Send https://example.org/at/9pm, @At7pm, #15kg and '+String.fromCharCode(96)+'90km/h'+String.fromCharCode(96);
 assert.equal(clarify(ids,'en'),ids);
 assert.equal(clarify('We walked 12km in 2h 15m.','en'),'We walked 12 km in 2 hours 15 minutes.');
 assert.equal(clarify('I drove at 90km/h.','en'),'I drove at a speed of 90 km/h.');
 assert.equal(clarify('It went from 4.5% to 6%.','en'),'It increased from 4.5% to 6%.');
 assert.equal(clarify('It went from 80% to 61%.','en'),'It decreased from 80% to 61%.');
 assert.equal(clarify('We went from 3 to 5.','en'),'We went from 3 to 5.');
 assert.equal(restoreTerms('23,50 manat ödədik.','We paid £23.50.','az'),'We paid 23.50 manats.');
 assert.equal(restoreTerms('12 manata aldım.','I bought it for $12.','az'),'I bought it for 12 manats.');
 assert.equal(restoreTerms('12 manata aldım.','I bought it for $121.','az'),'I bought it for $121.');
 assert.equal(restoreTerms('12 manat və 12 avro.','12 manats and €12.','az'),'12 manats and €12.');
 assert.equal(restoreTerms('23 manat.','See https://example.org/$23','az'),'See https://example.org/$23');
 assert.equal(restoreTerms('Heat to 70°C.','70 ° C-yə qədər qızdırın.','en'),'70 °C-yə qədər qızdırın.');
 assert.deepEqual(translationChecks('Start at 9:45 p.m.','Saat 21:45-də başlayın.','en'),[]);
 assert.ok(translationChecks('Start at 9:45 p.m.','Saat 09:45-də başlayın.','en').length);
 assert.equal(restoreTerms("NASA's office in Vienna.","NASA'nın Vienna'da ofisi.",'en'),'NASA-nın Viennada ofisi.');
 assert.equal(restoreTerms("I read Tom's book.","Tom's kitabı.",'en'),"Tom's kitabı.");
 assert.equal(restoreTerms('Şəkildə üç nəfər var.','There are three people.','az'),'There are three people in the picture.');
 assert.equal(restoreTerms('Bakıda və Banqkokda.','In Baku and Bangkok.','az'),'In Baku and Bangkok.');
 console.log('PASS clock conversion, rescheduling, measured quantities, protected names and money.');
})().catch(e=>{console.error(e);process.exitCode=1});
