'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {spelling,translate}=await import('../dist/translator/engine.js');
 const {repairWord}=await import('../dist/translator/typos.js');
 const {scheduleReading}=await import('../dist/translator/context.js');
 for(const [input,expected] of [
  ['documetns','documents'],['aircaft','aircraft'],['meetng','meeting'],
  ['musem','museum'],['experinece','experience'],['competiton','competition'],
  ['bicylce','bicycle'],['tickte','ticket']
 ])assert.equal(repairWord(input,'en'),expected,input);
 for(const word of [
  'casual','causal','adventuress','singer','signer','advisee','relied','replied',
  'indicted','indicated','behaviors','behaviours','garnet','busing','liners','marinas',
  'formatting','cancelling','anaemia','anemia','calibre','colour','commuter','computer',
  'unlisted','capsule','caping','meres','Garnett','ABORT','invented_name','play42'
 ])assert.equal(repairWord(word,'en'),word,word);
 const literal='@meetng https://example.org/documetns documetns.txt `aircaft` test@musem.org';
 assert.equal(await spelling(literal,'en'),literal);
 assert.equal(await spelling('I work here and this is mine.','az'),'I work here and this is mine.');
 assert.equal(await spelling('Mənə yaz. Her book is here and mine is there.','az'),
  'Mənə yaz. Her book is here and mine is there.');

 const pairs=[
  ['Men ve sen sabah gedirik.','Mən və sən sabah gedirik.'],
  ['Sen oz kitabini getir.','Sən öz kitabını gətir.'],
  ['Her gun en az uch kitab oxuyuram.','Hər gün ən az üç kitab oxuyuram.'],
  ['Mene de ki, ne vaxt geleceksen.','Mənə de ki, nə vaxt gələcəksən.'],
  ['Men de isleyirem.','Mən də işləyirəm.'],
  ['O ise hele gelmeyib.','O isə hələ gəlməyib.'],
  ['Bu seher seherde idim.','Bu səhər şəhərdə idim.'],
  ['Men Bakidan Wekiye gedirem.','Mən Bakıdan Şəkiyə gedirəm.'],
  ['Men ve anam Azerbaycan Dovlet Universitetinde isleyirik.',
   'Mən və anam Azərbaycan Dövlət Universitetində işləyirik.'],
  ['Iclasi sabaha kechirin.','İclası sabaha keçirin.'],
  ['Burada yasadiginizi ve iwlediyinizi bilmirdim.','Burada yaşadığınızı və işlədiyinizi bilmirdim.'],
  ['Qayidanda ona yazdigimi de.','Qayıdanda ona yazdığımı de.'],
  ['Goruwun ne vaxt bawlayacagini hele de bilmirem.','Görüşün nə vaxt başlayacağını hələ də bilmirəm.'],
  ['Men bunun niye iwlemediyini bilmirem.','Mən bunun niyə işləmədiyini bilmirəm.'],
  ['Menimle birlikde yashadiginizdan xeberim yox idi.','Mənimlə birlikdə yaşadığınızdan xəbərim yox idi.']
 ];
 for(const [input,standard] of pairs){
  assert.equal(await spelling(input,'az'),standard,input);
  assert.equal(await spelling(standard,'az'),standard,standard);
 }
 for(const literal of ['Ali Cox met Will at the show.', 'ABŞ və NATO razılaşdı.', 'Şəhər çox böyükdür.',
   'Mənə de ki, o nə dedi.', '12 oz', 'en route', 've', 'de', 'öz', 'uc', 'mine@example.com'])
  assert.equal(await spelling(literal,'az'),literal,literal);

 for(const [en,az] of [
  ['Please move the meeting to tomorrow.','Zəhmət olmasa, iclası sabaha keçirin.'],
  ['Could you move our practice to next Thursday?','Məşqimizi gələn cümə axşamına keçirə bilərsinizmi?'],
  ['Can we move my appointment to next week?','Görüşümü gələn həftəyə keçirə bilərikmi?'],
  ["Please don't move our interview to Monday!",'Zəhmət olmasa, müsahibəmizi bazar ertəsinə keçirməyin!'],
  ['They moved my appointment to next Monday.','Görüşümü gələn bazar ertəsinə keçirdilər.'],
  ["Let's move the meeting to Tuesday.",'İclası çərşənbə axşamına keçirək.'],
  ['Shall we move the exam to Saturday?','İmtahanı şənbəyə keçirək?'],
  ['The flight was moved to next Friday.','Uçuş gələn cüməyə keçirildi.'],
  ['The concert will be moved to this Sunday.','Konsert bu bazar gününə keçiriləcək.'],
  ['The appointment was moved to 16:30.','Görüş saat 16:30-a keçirildi.'],
  ['Could you please move the class to 18:15?','Zəhmət olmasa, dərsi saat 18:15-ə keçirə bilərsinizmi?']
 ]){
  assert.equal(scheduleReading(en,'en'),az,en);
  assert.equal(scheduleReading(az,'az'),en,az);
 }
 for(const text of ['Move the meeting to my office.', 'Please extend the meeting until tomorrow.',
    'Move the flight to 24:30.', 'She asked me to move the class to Friday.',
    "We didn't move the flight to Monday because of the storm."])
  assert.equal(scheduleReading(text,'en'),'',text);
 for(const text of ['Dünən iclas keçirdik.', 'Məşqi sabaha qədər davam etdirin.',
   'İclası saat 18:15-da keçirin.', 'Dərsi saat 20:00-dan 21:00-a qədər keçirdik.'])
  assert.equal(scheduleReading(text,'az'),'',text);
 assert.equal(await translate('Please move the meetng to tomorrow.','en'),'Zəhmət olmasa, iclası sabaha keçirin.');
 assert.equal(await translate('Iclasi sabaha kechirin.','az'),'Move the meeting to tomorrow.');
 assert.equal(await translate('Please do not reschedule our interview to Monday!','en'),
  'Zəhmət olmasa, müsahibəmizi bazar ertəsinə keçirməyin!');
 assert.equal(await translate('Can you please reschedule the appointment to 6:15 PM?','en'),
  'Zəhmət olmasa, görüşü saat 18:15-ə keçirə bilərsinizmi?');
 console.log('PASS English typo protection, Azerbaijani keyboard and participles, rescheduling requests and dates.');
})().catch(error=>{console.error(error);process.exitCode=1;});
