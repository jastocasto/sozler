'use strict';
const assert=require('node:assert/strict');
const cases=require('../scripts/evaluate_translation_concessions.cjs');
(async()=>{
 const {concession}=await import('../dist/translator/concessions.js');
 const {worthReading}=await import('../dist/translator/worth-readings.js');
 const {translateDetailed,translateSelection,translateParts,spelling}=await import('../dist/translator/engine.js');
 for(const [src,rows] of Object.entries(cases)){
  for(const [text,...checks] of rows){
   const answer=concession(text,src);
   for(const expect of checks){
    if(typeof expect==='string')assert(answer.toLocaleLowerCase('az').includes(expect),text+' -> '+answer);
    else assert.match(answer,expect,text);
   }
  }
 }
 for(const [source,text,expected] of [
  ['az','Yorulsam da, məşqə getdim.','Although I was tired, I went to practice.'],
  ['az','İstəməsəm də, məşqə getməli oldum.',"Although I didn't want to, I had to go to practice."],
  ['az','Yağış yağsa da, oynamağa davam etdik.','Although it was raining, we kept playing.'],
  ['az','Xəstə olsa da, işə getmədi.',"Although they were sick, they didn't go to work."],
  ['az','Sən məşğul olsan da, biz görüşə gəldik.','Although you were busy, we came to the meeting.'],
  ['az','Vaxtımız olmasa belə, səni gözləyəcəyik.',null],
  ['az','Siz yorulsanız da, işə qayıtdınız.','Although you were tired, you returned to work.'],
  ['az','Mənim vaxtım olmasa belə, gələcəyəm.',"Even if I don't have time, I will come."],
  ['az','Vaxtımız olmasa belə evə qayıdacağıq.',"Even if we don't have time, we will return home."],
  ['en',"I'll come even if it rains.",'Yağış yağsa belə, mən gələcəyəm.'],
  ['en','We kept playing even though it was raining.','Yağış yağsa da, biz oynamağa davam etdik.'],
  ['az','Yağış yağsa belə, kitabxanaya getməyəcəyəm.',"Even if it rains, I won't go to the library."],
  ['en',"Although I didn't want to, I had to work.",'İstəməsəm də, işləməli oldum.'],
  ['en',"Even if we don't have time, we'll go to the park.",'Vaxtımız olmasa belə, parka gedəcəyik.'],
  ['en','Although we were busy, we did not go to the game.','Məşğul olsaq da, oyuna getmədik.'],
  ['en','Even though she was busy, I had to go to school.','Məşğul olsa da, mən məktəbə getməli oldum.'],
  ['en','Even if it snows, they will go to practice.','Qar yağsa belə, onlar məşqə gedəcəklər.'],
  ['az','Mən yorulsan da, evə getdim.',null],
  ['az','Mən yorulsam da, sən evə getdim.',null],
  ['az','Hava yaxşı olsa, məşqə gedəcəyəm.',null],
  ['az','Yorulsam da, evə getməli idim.',null],
  ['az','Yorulsam da, evə qayıtdım, amma yatmadım.',null],
  ['az','Sən gəlsən, mən də gedərəm.',null],
  ['en','Although he was tired, she went to the library.',null],
  ['en','Even if I get tired, you went to class.',null],
  ['en','Although I was tired, I went to the game with my brother.',null],
  ['en','Even though I was tired, I went to work and came home late.',null]
 ]){
  if(expected===null)assert.equal(concession(text,source),undefined,text);
  else assert.equal(concession(text,source),expected,text);
 }
 for(const [source,input,expected] of [
  ['az','Gözləməyə dəyməz.',"It's not worth waiting."],
  ['az','Məncə, bu barədə danışmağa dəyməz.',"I don't think it's worth talking about this."],
  ['az','Səncə, bunu almağa dəyər?',"Do you think it's worth buying this?"],
  ['az','Bu filmə baxmağa dəyməz.',"It's not worth watching this film."],
  ['az','Bu qədər pul xərcləməyə dəyməz.',"It's not worth spending this much money."],
  ['az','Bu kitabı oxumağa dəyərmi?','Is it worth reading this book?'],
  ['az','Fikrimcə, bunu sınamağa dəyər.',"I think it's worth trying this."],
  ['en','Is it worth waiting?','Gözləməyə dəyərmi?'],
  ['en','This book is worth reading.','Bu kitabı oxumağa dəyər.'],
  ['en','That movie is not worth watching.','O filmə baxmağa dəyməz.'],
  ['en',"I don't think it's worth worrying.",'Məncə, narahat olmağa dəyməz.'],
  ['en',"It isn't worth spending that much time.",'O qədər vaxt sərf etməyə dəyməz.'],
  ['en',"It's worth listening to this interview.",'Bu müsahibəni dinləməyə dəyər.'],
  ['en',"Do you think it's worth trying?",'Səncə, sınamağa dəyərmi?']
 ]){
  assert.equal(worthReading(input,source),expected,input);
  const result=await translateDetailed(input,source);
  assert(result.complete,input);
  assert.equal(result.text,expected,input);
 }
 for(const input of ['Dəyməz!','Dəyər','Stola dəyməz.','Bunun dəyəri nə qədərdir?','Sözün mənə dəyməz.','Bu kitabı oxumağa dəyməz, deyirlər.']){
  assert.equal(worthReading(input,'az'),undefined,input);
 }
 for(const input of ["It's worth $400.","It's worth waiting for us.","It was worth the trip.","Don't you think it isn't worth reading this book?"]){
  assert.equal(worthReading(input,'en'),undefined,input);
 }
 for(const [typed,normal,en] of [
  ['Sence, bunu almaga deyer?', 'Səncə, bunu almağa dəyər?', "Do you think it's worth buying this?"],
  ['Gozlemeye deymez.','Gözləməyə dəyməz.',"It's not worth waiting."],
  ['Yorulsam da, mewqe getdim.', 'Yorulsam da, məşqə getdim.', 'Although I was tired, I went to practice.'],
  ['Bunu oxumaga deyer?','Bunu oxumağa dəyər?','Is it worth reading this?']
 ]){
  assert.equal(await spelling(typed,'az'),normal,typed);
  assert.equal((await translateDetailed(typed,'az')).text,en,typed);
  assert.equal(await translateSelection(typed,{before:'Burada. ',after:' Sonra.'}),en,typed);
 }
 assert.deepEqual(await translateParts(['Bu filmə baxmağa dəyməz.','Gozlemeye deymez.'],'az'),
  ["It's not worth watching this film.","It's not worth waiting."]);
 assert.equal((await translateDetailed('Yorulsam da, mewqe getdim. Gozlemeye deymez.','az')).text,
  "Although I was tired, I went to practice. It's not worth waiting.");
 console.log('PASS completed and hypothetical concessions, person, obligation and worth readings.');
})().catch(e=>{console.error(e);process.exitCode=1;});
