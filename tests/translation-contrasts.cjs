'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const engine=await import('../dist/translator/engine.js');
 const rules=await import('../dist/translator/rule-engine.js');
 const {restoreTerms}=await import('../dist/translator/context.js');
 const {quantityContrast}=await import('../dist/translator/money-readings.js');
 const {desireReading}=await import('../dist/translator/requests.js');
 const {rescheduled}=await import('../dist/translator/clock-readings.js');
 const pairs=[
  ['Mən 150 manat ödədim, onlar isə cəmi 50 manat ödədilər.','I paid 150 manats, but they paid only 50 manats.'],
  ['Onlar 15,50 manat ödədilər, biz isə 10,25 manat ödədik.','They paid 15.50 manats, but we paid 10.25 manats.'],
  ['Aysel 2 saat işlədi, Leyla isə 5 saat işlədi.','Aysel worked for 2 hours, but Leyla worked for 5 hours.'],
  ['Biz 20 bilet satdıq, onlar isə cəmi 7 bilet satdılar.','We sold 20 tickets, but they sold only 7 tickets.'],
  ['Mən 30 məktub yazdım, onlar isə 7 məktub yazdılar.','I wrote 30 letters, but they wrote 7 letters.'],
  ['Biz 15 kilometr qaçdıq, onlar isə 10 kilometr qaçdılar.','We ran 15 kilometers, but they ran 10 kilometers.'],
  ['Konsert gələn həftəyə təxirə salınıb.','The concert has been postponed until next week.'],
  ['Anam mənim evə qayıtmağımı istəyir.','My mother wants me to go back home.'],
  ['Sənin mənə kömək etməyini istəyirəm.','I want you to help me.'],
  ['Sənin gəlməyini istəmirəm.','I do not want you to come.'],
  ['Sənin gəlməməyini istəyirəm.','I want you not to come.'],
  ['Məndən nə istəyirsən?','What do you want from me?'],
  ['Nə müəllim, nə də məşqçi bizim getməyimizi istəyirdi.','Neither the teacher nor the coach wanted us to leave.'],
  ['Nə Aysel, nə də Murad mənim getməyimi istəyir.','Neither Aysel nor Murad wants me to leave.'],
  ['Sən mənim sənə zəng etməyimi istəyirsən?','Do you want me to call you?']
 ];
 for(const [az,en] of pairs){
  for(const [lang,input,expected] of [['az',az,en],['en',en,az]]){
   for(const api of [engine,rules]){
    const r=await api.translateDetailed(input,lang);
    assert.equal(r.text,expected,input);
    assert.ok(r.complete,input);
   }
  }
 }
 assert.deepEqual(await engine.translateParts(pairs.map(x=>x[0]),'az'),pairs.map(x=>x[1]));
 assert.equal(await engine.translateSelection(pairs[12][0],{before:'',after:' '}),pairs[12][1]);
 assert.equal(await engine.translate(pairs[0][1]+'\n'+pairs[10][1],'en'),pairs[0][0]+'\n'+pairs[10][0]);
 assert.equal(await engine.translate("I don't want you to come.",'en'),pairs[9][0]);
 assert.equal(await engine.translate('I paid 150 manats, but they only 50 manats.','en'),pairs[0][0]);
 assert.equal(await engine.translate('Mən 150 manat ödədim, onlar isə cəmi 50 manat.','az'),pairs[0][1]);
 assert.equal(await engine.translate('What do you want me to do?','en'),'Sən mənim nə etməyimi istəyirsən?');
 assert.equal(await engine.translate('They cleared the table and washed the dishes.','en'),'Onlar süfrəni yığışdırıb qabları yudular.');
 assert.equal(rescheduled('Konsert cümə gününə keçirildi.','az'),'The concert was moved to Friday.');
 assert.ok(!rescheduled('Konsert cümə günü keçirildi.','az'));
 assert.equal(rescheduled('The flight was not canceled.','en'),'Uçuş ləğv edilmədi.');
 for(const [name,event] of [['Uçuş','flight'],['İmtahan','exam'],['İclas','meeting'],['Müsahibə','interview'],['Dərs','class']]){
  for(const [status,action] of [
   ['ləğv edildi','was canceled'],['ləğv edilmədi','was not canceled'],
   ['ləğv edilib','has been canceled'],['ləğv edilməyib','has not been canceled'],
   ['ləğv ediləcək','will be canceled'],['ləğv edilməyəcək','will not be canceled'],
   ['təxirə salındı','was postponed'],['təxirə salınmadı','was not postponed'],
   ['təxirə salınıb','has been postponed'],['təxirə salınmayıb','has not been postponed'],
   ['təxirə salınacaq','will be postponed'],['təxirə salınmayacaq','will not be postponed']
  ]){
   const az=name+' '+status+'.',en='The '+event+' '+action+'.';
   assert.equal(rescheduled(az,'az'),en,az);
   assert.equal(rescheduled(en,'en'),az,en);
  }
 }
 const people=[['Mən','I','ödədim'],['Sən','you','ödədin'],['Biz','we','ödədik'],['Onlar','they','ödədilər']];
 for(const [first,a,paid] of people)for(const [second,b,other] of people){
  if(first===second)continue;
  const az=first+' 8 manat '+paid+', '+second.toLocaleLowerCase('az')+' isə cəmi 1 manat '+other+'.';
  const en=a[0].toUpperCase()+a.slice(1)+' paid 8 manats, but '+b+' paid only 1 manat.';
  assert.equal(quantityContrast(az,'az')?.en,en,az);
  assert.equal(quantityContrast(en,'en')?.az,az,en);
 }
 assert.equal(restoreTerms('The flight was canceled due to bad weather.','Pis hava şəraitinə görə reys təxirə salındı.','en'),
  'Pis hava şəraitinə görə reys ləğv olundu.');
 assert.equal(restoreTerms('The event has been postponed.','Tədbir ləğv edilib.','en'),'Tədbir təxirə salınıb.');
 assert.equal(restoreTerms('Tədbir əvvəlcə iyunun 12-nə planlaşdırılmışdı, lakin iyunun 15-nə keçirildi.',
  'The event was originally scheduled for June 12, but was held on June 15.','az'),
  'The event was originally scheduled for June 12, but was moved to June 15.');
 assert.equal(restoreTerms('Süfrəni yığışdırma, hələ yemək yeyirik.',"Don't pick up the table, we're still eating.",'az'),
  "Don't clear the table, we're still eating.");
 for(const [input,answer,lang] of [
  ['Konsert cümə günü keçirildi.','The concert was held on Friday.','az'],
  ['Masanı qaldırdım.','I picked up the table.','az'],
  ['Wipe the table after dinner.','Şam yeməyindən sonra masanı silin.','en'],
  ['The concert was postponed and the flight was canceled.','Konsert təxirə salındı və uçuş ləğv edildi.','en'],
  ['Tədbir təxirə salındı, ləğv edilmədi.','The event was postponed, not canceled.','az']
 ])assert.equal(restoreTerms(input,answer,lang),answer);
 for(const input of ['I paid 5 manats, but they only 3 hours.', 'I spent 4 manats, but they lost.',
  'You worked 2 hours, but I slept 5 hours yesterday.', 'I paid 10 manats, but I earned 10 manats.'])
  assert.ok(!quantityContrast(input,'en'),input);
 assert.ok(!quantityContrast('Mən 10 manat ödədin, o isə 5 manat ödədi.','az'));
 for(const input of ['He want me to go','I want her leave','I want you to come and help me','We want us to leave'])
  assert.ok(!desireReading(input,'en','.'),input);
 for(const input of ['Mən sənin gəlməyimi istəyirəm','Gəlməyini istəyirəm','Nə Aysel, nə də Murad mənim getməyimi istəmir'])
  assert.ok(!desireReading(input,'az','.'),input);
 console.log('Translation checks passed for contrasting amounts, intentions, changes of plan and meal context');
})().catch(e=>{console.error(e);process.exitCode=1;});
