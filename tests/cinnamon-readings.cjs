'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {translateDetailed,spelling}=await import('../dist/translator/engine.js');
 const {everyday}=await import('../dist/translator/everyday.js');
 const {examples}=await import('../dist/translator/usage-data.js');
 const data=require('../scripts/content/verification/usage-supplement.json');
 let lessons=0;
 for(const entry of [...data.entries,...data.revisions]){
  for(const r of [entry,...entry.senses]){
   if(!r.example)continue;
   const [az,en]=r.example;
   assert(examples.some(([w,id,a,b])=>entry.word===w&&id===(r.id||null)&&a===az&&b===en),az);
   const m=everyday(az,'az');
   assert.equal(m?.en,en,az);
   assert.equal(m.word,entry.word,az);
   if(r.id)assert.equal(m.sense,r.id,az);
   lessons++;
  }
 }
 const cases=[
  ['Menimle elaqe saxla.','Contact me.'],
  ['Məni yox sayma!','Don’t ignore me!'],
  ['Məni niyə yox sayırsan?','Why are you ignoring me?'],
  ['Bu vaxt sənə uyğun gəlir?','Does this time work for you?'],
  ['Xanaya quş qoydum.','I ticked the box.'],
  ['Bu xanaya quş qoy.','Tick this box.'],
  ['Görüşü ləğv edəcəyəm.','I will cancel the meeting.'],
  ['Görüşü ləğv edirəm.','I cancel the meeting.'],
  ['Mən səni yox saymadım.','I did not ignore you.'],
  ['Şəkli sayta yüklədim.','I uploaded the photo to the website.'],
  ['Şəkli internetdən yüklədim.','I downloaded the photo from the internet.'],
  ['Tətbiqi yenilədin?','Did you update the app?'],
  ['Dəyişiklikləri yadda saxladıq.','We saved the changes.'],
  ['Bu sözü yadda saxladıq.','We remembered this word.'],
  ['Sabah sene uygun gelir?','Does tomorrow work for you?'],
  ['Bu axşam bizə uyğun gəlmir.','Tonight doesn’t work for us.'],
  ['5 deqiqe qalib.','There are 5 minutes left.'],
  ['Bir dəqiqə qalıb.','There is one minute left.'],
  ['İyirmi beş dəqiqə əvvəl zəng etdim.','I called twenty-five minutes ago.'],
  ['2 saat öncə gəldim.','I arrived 2 hours ago.'],
  ['İndicə gələcək.','They’ll be here any second.'],
  ['Məni yox sayma. İki dəqiqə qalıb.','Don’t ignore me. There are two minutes left.'],
  ['güncəllənmə','Update']
 ];
 for(const [az,en] of cases){
  const translation=await translateDetailed(az,'az');
  assert.equal(translation.text,en,az);
  assert(translation.complete,az);
 }
 for(const [en,az] of [
  ['Turkoman','türkman'],['Did you download the file?','Sən faylı endirdin?'],
  ['Contact me.','Mənimlə əlaqə saxla.'],['I saved the file.','Mən faylı yadda saxladım.'],
  ['I will cancel the meeting.','Mən görüşü ləğv edəcəyəm.'],
  ['I called two hours ago.','İki saat əvvəl zəng etdim.'],
  ['There are 12 minutes left.','12 dəqiqə qalıb.'],
  ['Does Sunday work for you?','Bazar günü sənə uyğun gəlir?'],
  ['Tonight does not work for me.','Bu axşam mənə uyğun gəlmir.'],
  ['Hello, friends!','Salam, dostlar!']
 ])assert.equal((await translateDetailed(en,'en')).text,az,en);
 assert.equal(await spelling('Menimle elaqe saxla.','az'),'Mənimlə əlaqə saxla.');
 for(const az of ['Mən bu sözü yadda saxladıq.','Dünən görüşü ləğv edəcəyəm.','İki gün öncə məktəbə getdim və qayıtdım.','5 dəqiqə qalıb, çatmırıq.','Saat beşə iki dəqiqə qalıb.'])assert(!everyday(az,'az'),az);
 for(const en of ['There is two minutes left.','Two minute ago.','I called five minutes ago and left.','We did downloaded the file.'])assert(!everyday(en,'en'),en);
 console.log(lessons+' sourced-entry examples, bidirectional commands, case and tense, number agreement, spelling, and clause boundaries passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
