'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {restoreScheduleDetails:restore}=await import('../dist/translator/schedule-details.js');
 const {weekdays}=globalThis.SozTimeLanguage;
 const en=(x,y)=>restore(x,y,"en");
 const az=(x,y)=>restore(x,y,"az");
 assert.equal(az('Şənbə günü gələcəyik.','We will come on the Sabbath day.'),'We will come on Saturday.');
 assert.equal(az('Şənbə günü sinaqoqa gedirlər.','They go to synagogue on the Sabbath.'),'They go to synagogue on the Sabbath.');
 assert.equal(az('Bir yerdə nahar yemək istəyirsən?','Do you want to eat lunch?'),'Do you want to have lunch together?');
 assert.equal(az('Birlikdə səhər yeməyi yemək istəyirsiniz?','Would you like to have breakfast?'),'Would you like to have breakfast together?');
 assert.equal(az('Bu gün səhər yeməyini kim hazırlayıb?', "Who's going to make breakfast this day?"),'Who made breakfast today?');
 assert.equal(az('Srağagün şam yeməyini kim bişirdi?', 'Who made it?'),'Who cooked dinner the day before yesterday?');
 assert.equal(az('Dünən naharı kim hazırladı?', 'Who will cook?'),'Who made lunch yesterday?');
 assert.equal(az('Sabah naharı kim hazırlayacaq?', 'Who will make lunch tomorrow?'),'Who will make lunch tomorrow?');
 assert.equal(az('Dünən naharı kim hazırladı və kim yedi?', 'Who made lunch yesterday and who ate it?'),'Who made lunch yesterday and who ate it?');
 assert.equal(az('Bu gün naharı kim bişirib?', "Who's going to cook lunch today?"),'Who cooked lunch today?');
 assert.equal(en('When we return, we can leave after lunch.', 'Geri qayıtdıqdan sonra nahardan sonra gedə bilərik.'),'Qayıdanda nahardan sonra gedə bilərik.');
 const {earlierEvent}=await import('../dist/translator/time-readings.js');
 const {hasScheduleDetails}=await import('../dist/translator/schedule-details.js');
 assert.equal(hasScheduleDetails('On Saturday we went out.','en'),true);
 assert.equal(hasScheduleDetails('Çərşənbə günü gələcəyəm.','az'),true);
 assert.equal(hasScheduleDetails('Yemək bişirir.','az'),false);
 assert.equal(en('We talked all evening.', 'Bütün gecə söhbət etdik.'),'Bütün axşam söhbət etdik.');
 assert.equal(az('Gecə boyu yağış yağdı.', 'It rained all evening.'),'It rained all night.');
 assert.equal(en('It snowed the whole night.', 'Gün boyu qar yağdı.'),'Gecə boyu qar yağdı.');
 assert.equal(az('Bütün gün işlədik.', 'We worked the entire evening.'),'We worked the entire day.');
 assert.equal(en('We slept all night and worked all day.', 'Bütün gün işlədik, bütün gecə yatdıq.'),'Bütün gün işlədik, bütün gecə yatdıq.');
 const orders=[
  ['By the time you arrived, I had already gone home.','Sən gələndə mən artıq evə getmişdim.'],
  ['By the time the lesson started, the guests had not yet arrived.','Dərs başlayanda qonaqlar hələ gəlməmişdilər.'],
  ['By the time I woke up, you had already sent the message.','Mən oyananda sən artıq mesajı göndərmişdin.'],
  ['By the time we got home, the rain had already stopped.','Biz evə çatanda yağış artıq dayanmışdı.'],
  ['By the time the train left, they had not yet bought the tickets.','Qatar yola düşəndə onlar hələ biletləri almamışdılar.'],
  ['By the time the meeting ended, I had already finished work.','İclas bitəndə mən artıq işi bitirmişdim.']
 ];
 for(const [english,azerbaijani] of orders){
  assert.equal(await earlierEvent(english,'en'),azerbaijani);
  assert.equal(await earlierEvent(azerbaijani,'az'),english);
 }
 assert.equal(await earlierEvent('I had already gone home by the time you arrived.','en'),orders[0][1]);
 assert.equal(await earlierEvent('When you arrived, I’d already gone home.','en'),orders[0][1]);
 assert.equal(await earlierEvent("The guests hadn't arrived yet when the lesson started.",'en'),orders[1][1]);
 assert.equal(await earlierEvent('Sən gələndə, mən evə artıq getmişdim.','az'),orders[0][0]);
 for(const text of ['When you arrive, I will already be there.','When you arrived, had I already gone home?','I wonder when you had already left.','When she arrived, the train had already left for Tbilisi.','When I arrived, you had already left and returned.']){
  assert.equal(await earlierEvent(text,'en'),null,text);
 }
 for(const text of ['Sən gələndə mən artıq evə getmişdim?','Gələndə artıq evdə idim.','Sən gələndə mən artıq çıxmalı idim.','Mən gələndə qatar hələ yola düşməmişdi, amma gecikirdim.']){
  assert.equal(await earlierEvent(text,'az'),null,text);
 }
 const names=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
 for(const [i,day] of weekdays.entries()){
  for(const [j,wrong] of weekdays.entries()){
   assert.equal(en('The bus arrives on '+names[i]+'.','Avtobus '+wrong+' günü gəlir.'),'Avtobus '+day+' günü gəlir.');
   assert.equal(az('Avtobus '+day+' günü gəlir.','The bus arrives on '+names[j]+'.'),'The bus arrives on '+names[i]+'.');
   assert.equal(en('They rest on '+names[i]+'s.','Onlar '+wrong+' günü dincəlirlər.'),'Onlar '+day+' günləri dincəlirlər.');
   for(const [part,azPart] of [['evening','axşam'],['morning','səhər'],['night','gecə'],['afternoon','günorta']]){
    const a='Qatar '+day+' günü '+azPart+' gəlir.';
    const e='The train arrives on '+names[i]+' '+part+'.';
    assert.equal(en(e,'Qatar '+wrong+' günü gəlir.'),a);
    assert.equal(az(a,'The train arrives on '+names[j]+' night.'),e);
    assert.equal(en(e,a),a);
   }
  }
 }
 for(const [compound,name] of [['çərşənbə axşamı','Tuesday'],['cümə axşamı','Thursday']]){
  for(const timing of ['evening','night']){
   const sentence='The registration deadline is '+name+' '+timing+'.';
   assert.equal(az('Qeydiyyat '+compound+' bitir.',sentence),'The registration deadline is '+name+'.');
   assert.equal(az('Qeydiyyat '+compound+' günü bitir.',sentence),'The registration deadline is '+name+'.');
   assert.equal(az('Qeydiyyat '+compound+' günləri bitir.',sentence),'The registration deadline is '+name+'s.');
   assert.equal(az('Qeydiyyat '+compound+' saat 21:00-da bitir.',sentence),sentence);
   assert.equal(az('Qeydiyyat '+compound+' '+(timing==='night'?'gecə':'axşam')+' bitir.',sentence),sentence);
   assert.equal(az('Axşam görüşü '+compound+' keçiriləcək.',sentence),sentence);
  }
 }
 assert.equal(az('Cümə axşamı gəl.', 'Come on Friday evening.'),'Come on Thursday.');
 assert.equal(az('Çərşənbə axşamı gəl.', 'Come on Wednesday evening.'),'Come on Tuesday.');
 assert.equal(en('Come on Friday evening.', 'Cümə axşamı gəl.'),'Cümə günü axşam gəl.');
 assert.equal(en('Come on Tuesday evenings.', 'Çərşənbə axşamı gəl.'),'Çərşənbə axşamı günləri axşam gəl.');
 assert.equal(az('Sən bazar ertəsi günləri işdəsən.', 'You work every Monday.'),'You work every Monday.');
 assert.equal(az('Nahardan sonra danışarıq.',"We'll talk after dinner."),"We'll talk after lunch.");
 assert.equal(en('What happened before dinner?', 'Nahardan əvvəl nə baş verdi?'),'Axşam yeməyindən əvvəl nə baş verdi?');
 assert.equal(en('They stayed for breakfast.', 'Onlar nahara qaldılar.'),'Onlar səhər yeməyinə qaldılar.');
 assert.equal(en('I ate dinner.', 'Nahar etdim.'),'Şam etdim.');
 assert.equal(en('We met during dinner.', 'Yemək zamanı görüşdük.'),'Axşam yeməyi zamanı görüşdük.');
 assert.equal(az('Nahar yeməyindən əvvəl zəng et.', 'Call before dinner.'),'Call before lunch.');
 assert.equal(az('Şam yeməyi hazırdır.', 'Supper is ready.'),'Supper is ready.');
 assert.equal(az("Dünən naharı kim bişirdi?", "Who ate dinner yesterday?"),"Who cooked lunch yesterday?");
 for(const [e,a] of [
  ['Friday and Wednesday','çərşənbə və cümə'],['Friday','bazar ertəsinə'],['The Friday market','bazar'],
  ['Black Friday','bazar günü'],['Come on Tuesday!','bazar ertəsi və bazar günü'],
  ['The URL is https://example.org/Monday','bazar günü'],['See @Monday','bazar günü'],
  ['Thursday','cümə axşamına'],['Dinner and lunch','nahar'],['Lunch','nahar və axşam yeməyi'],
  ['A school dinner','nahar'],['The dinner table','nahar masası'],['Good Friday','cümə günü'],
  ['Lunch break','nahar fasiləsi'],['I bought a candle.','Şam aldım.'],['A dinner party','nahar ziyafəti'],
  ['We waited. Dinner was ready.','Biz gözlədik. Nahar hazır idi.']
 ]){
  assert.equal(en(e,a),a,e);
  assert.equal(az(a,e),e,a);
 }
 console.log('Past events, weekdays, dayparts, recurring schedules, meal cases and ambiguous contexts passed.');
})().catch(error=>{console.error(error);process.exitCode=1});
