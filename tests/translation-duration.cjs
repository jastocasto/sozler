'use strict';
const assert=require('node:assert/strict');
const examples=require('../scripts/evaluate_translation_duration.cjs');
(async()=>{
 const {ongoing}=await import('../dist/translator/ongoing.js');
 const {numberNames}=await import('../dist/translator/clock-readings.js');
 const engine=await import('../dist/translator/engine.js');
 const rules=await import('../dist/translator/rule-engine.js');
 const en=input=>ongoing(input,'en')?.az,az=input=>ongoing(input,'az')?.en;
 for(const [lang,rows] of Object.entries(examples)){
  for(const [input,...checks]of rows){
   const answer=lang==='en'?en(input):az(input);
   assert.ok(answer&&checks.every(re=>re.test(answer)),input+' → '+answer);
   for(const api of [engine,rules]){
    const r=await api.translateDetailed(input,lang);
    assert.equal(r.complete,true,input);
    assert.equal(r.text,answer,input);
   }
  }
 }
 for(const [input,expected] of [
  ['Nece ildi Bakida yasayirsan?', 'How many years have you lived in Baku?'],
  ['İki ildir ki, mən burada işləyirəm.', 'I have been working here for two years.'],
  ['Sizi neçə dəqiqədir gözləyirəm?', 'How many minutes have I been waiting for you?'],
  ['Biz 3 aydır ki, Bakıda yaşayırıq.', 'We have lived in Baku for 3 months.'],
  ['Onlar bir neçə aydır məşq edirlər.', 'They have been training for a few months.'],
  ['Bir həftədir buradayam.', 'I have been here for a week.'],
  ['Səhərdən yoldayıq.', 'We have been on the road since this morning.'],
  ['Bir saatdır oyaqsan.', 'You have been awake for an hour.'],
  ['Sentyabrdan bəri evdən işləyirsiniz.', 'You have been working from home since September.'],
  ['Cümə günündən bəri işləyirəm.', 'I have been working since Friday.'],
  ['Günlərdir yaxşı yatmıram.', "I haven't slept well in days."],
  ['Neçə ildir bir-birimizi tanıyırıq?', 'How many years have we known each other?'],
  ['Neçə gündür onu görmürsən?', 'How many days have you not seen them?'],
  ['Neçə ildir bir-birinizi tanıyırsınız?', 'How many years have you known each other?'],
  ['Üç ildir bir-birini tanıyırlar.', 'They have known each other for three years.'],
  ['2021-ci ildən bəri Gəncədə işləyirəm.', 'I have been working in Ganja since 2021.'],
  ['1999-cu ildən bəri Bakıda yaşayıram.', 'I have lived in Baku since 1999.'],
  ['2020-dən bəri Azərbaycanda yaşayıram.', 'I have lived in Azerbaijan since 2020.'],
  ['Səni səhərdən bəri gözləyirəm.', 'I have been waiting for you since this morning.']
 ])assert.equal(az(input),expected,input);
 for(const [input,expected] of [
  ["How long have you been at home?",'Nə qədər vaxtdır evdəsən?'],
  ["How long have you known each other?",'Nə qədər vaxtdır bir-birinizi tanıyırsınız?'],
  ["It’s been raining since Monday.",'Bazar ertəsindən bəri yağış yağır.'],
  ['They have lived here since 2003.','2003-cü ildən bəri burada yaşayırlar.'],
  ['She has been studying English for the past 4 months.','O, son 4 aydır ingilis dilini öyrənir.'],
  ['We have worked here for a few months.','Bir neçə aydır burada işləyirik.'],
  ["I haven't seen her in years.",'İllərdir onu görmürəm.'],
  ["We have been waiting for the train since last night.",'Dünən axşamdan bəri qatarı gözləyirik.'],
  ["I haven't heard from them since August.",'Avqustdan bəri onlardan xəbər almıram.'],
  ["He's been living in Istanbul for 6 years.",'O, 6 ildir İstanbulda yaşayır.']
 ])assert.equal(en(input),expected,input);
 for(const [day,name]of ['Bazar','Bazar ertəsi','Çərşənbə axşamı','Çərşənbə','Cümə axşamı','Cümə','Şənbə'].entries()){
  const english='It has been raining since '+['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][day]+'.';
  assert.equal(az(name+' günündən bəri yağış yağır.'),english);
  assert.equal(az(en(english)),english);
 }
 let roundtrips=0;
 for(const [unit,period] of [['day','gündür'],['hour','saatdır'],['week','həftədir'],['month','aydır'],['year','ildir']]){
  for(let n=2;n<100;n++){
   const span=numberNames[n],english='We have been waiting for you for '+span.en+' '+unit+'s.';
   const standard=span.az+' '+period+' səni gözləyirik.';
   const sentence=standard[0].toLocaleUpperCase('az')+standard.slice(1);
   assert.equal(en(english),sentence,english);
   assert.equal(az(sentence),english,sentence);
   roundtrips++;
  }
 }
 for(const input of ['I worked here for years.','I had worked here for years.',"I'll be here in two hours.",
  'I have lived here for the last week or two.','We have been waiting for two days and three nights.',
  'Since we arrived, it has rained.','He have worked here for two years.','I have worked here for one years.',
  'I have lived there in two weeks.','They have been playing for two months but have now stopped.',
  'I have not been waiting for six days.','He has been snowing for an hour.','It has known us for years.',
  'I have been waiting for two months for an answer.','I have worked here since May 2011.'])
  assert.equal(en(input),undefined,input);
 for(const input of ['Mən iki ildir işləyirsən.','İki il əvvəl burada işləyirdim.','İki saat idi ki, işləyirdim.',
 'Bir həftədir ki, yağış yağmır.','Neçə ildir?','İki ay sonra görüşürük.',
 'İki aydır gözləyirəm, amma gəlmirsən.','2023-ci ildən bəri işləyirəm.','Sən iki ildir işləyirdin.'])
  assert.equal(az(input),undefined,input);
 for(const city of ['Şəhərdən','Sheherden','Weherden'])assert.equal(az(city+' işləyirəm.'),undefined);
 assert.equal(az('Seherden isleyirem.'),'I have been working since this morning.');
 const comma='O, son iki gündür xəstədir.';
 assert.equal(ongoing(comma,'az').az,comma);
 for(const [symbol,school] of [['BDU-da','Baku State University'],['UNEC-də','Azerbaijan State University of Economics'],
  ['ADU-da','Azerbaijan University of Languages'],['AzTU-da','Azerbaijan Technical University']]){
  const source='İki ildir '+symbol+' oxuyuram.';
  const gloss='I have been studying at '+school+' for two years.';
  assert.equal(az(source),gloss);
  assert.equal(await engine.translate(source,'az'),gloss);
  assert.equal(en('I have been studying at '+symbol.split('-')[0]+' for two years.'),source);
  assert.equal(az(en(gloss)),gloss);
 }
 assert.equal(en('We have been working at Baku State University since 2020.'),'2020-ci ildən bəri Bakı Dövlət Universitetində işləyirik.');
 const typed='Nece ildi Bakida yasayirsan?',english='How many years have you lived in Baku?';
 assert.equal(await engine.spelling(typed,'az'),'Neçə ildi Bakıda yaşayırsan?');
 assert.equal((await engine.translateDetailed(typed,'az')).text,english);
 assert.equal(await engine.translateSelection(typed,{before:'Salam. ',after:' Sağ ol.'}),english);
 assert.deepEqual(await engine.translateParts([typed,'Səhərdən yoldayıq.'],'az'),[english,'We have been on the road since this morning.']);
 assert.equal(await engine.translate(typed+'\nİki ildir Bakıda yaşayıram.','az'),english+'\nI have lived in Baku for two years.');
 console.log('Ongoing spans, agreement, spelling, reader, offline and '+roundtrips+' duration round trips passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
