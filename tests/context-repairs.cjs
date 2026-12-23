// End-to-end checks for the productive grammar, including combinations
// that are absent from the bilingual phrase and example files.
'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {translateDetailed,spelling}=await import('../dist/translator/engine.js');
 const {search,translate,phraseMatch}=globalThis.SozReadingMatches;
 const cases=[
  ["az","Neticeler acqilanmadi.","The results were not announced.","açıqlanmaq","announce","Nəticələr açıqlanmadı."],
  ["az","Dunen neticeler aciqlandi.","The results were announced yesterday.","açıqlanmaq","announce"],
  ["en","Will the results be announced tomorrow?","Nəticələr sabah açıqlanacaq?","açıqlanmaq","announce"],
  ["az","Vergi hesablanmadi?","Was the tax not calculated?","hesablanmaq","calculate"],
  ["en","Were the costs calculated yesterday?","Xərclər dünən hesablandı?","hesablanmaq","calculate"],
  ["en","The projects will not be funded.","Layihələr maliyyələşdirilməyəcək.","maliyyələşdirilmək"],
  ["az","Emanetler sigortalanir.","The deposits are insured.","sığortalanmaq"],
  ["az","Dunen silahli adamlar qatari qachirdilar.","Armed men hijacked the train yesterday.","qaçırmaq","hijack"],
  ["az","Dunen son qatari qachirdilar.","They missed the last train yesterday.","qaçırmaq","transport"],
  ["az","tuncheykel","bronze statue","tunc","bronze","tunc heykəl"],
  ["az","hostadi","host name","host","network","host adı"],
  ["az","acibiber","hot pepper","acı","spicy","acı bibər"],
  ["az","ineksudu","cow’s milk","südü","possession","inək südü"],
  ["az","faylinuzantisi","file extension","uzantı","extension","faylın uzantısı"],
  ["en","file extnesion","faylın uzantısı","uzantı","extension","file extension"],
  ["az","toyuqfilesi","chicken fillet","file","food","toyuq filesi"],
  ["az","ucustrenajoru","flight simulator","trenajor","simulator","uçuş trenajoru"],
  ["az","Avtobusu qachirdim.","I missed the bus.","qaçırmaq","transport"],
  ['az','Dunen son avotbusu qachirmadiq.','We did not miss the last bus yesterday.','qaçırmaq','transport','Dünən son avtobusu qaçırmadıq.'],
  ['az','Dunen son avtobusu qaicrmadiq.','We did not miss the last bus yesterday.','qaçırmaq','transport','Dünən son avtobusu qaçırmadıq.'],
  ['az','Biz dunen fayli gondredik.','We sent the file yesterday.','göndərmək',null,'Biz dünən faylı göndərdik.'],
  ['az','Fayli mene gondere bilersen?','Can you send me the file?','göndərmək'],
  ['en','Can you send me the file?','Faylı mənə göndərə bilərsən?','göndərmək'],
  ['az','Fayli achdim.','I opened the file.','açmaq'],
  ['az','Videonu sildim.','I deleted the video.','silmək'],
  ['az','Masani sildim.','I wiped the table.','silmək'],
  ['en','I took a photo.','Mən şəkil çəkdim.','çəkmək'],
  ['az','Video çəkdik.','We recorded a video.','çəkmək'],
  ['en','I missed the last filght.','Mən son reysi qaçırdım.','qaçırmaq','transport','I missed the last flight.'],
  ['en','We missed our flight.','Biz reysimizi qaçırdıq.','qaçırmaq','transport'],
  ['en','She missed her flight.','O, reysini qaçırdı.','qaçırmaq','transport'],
  ['az','Reysini qaçırdı.','They missed their flight.','qaçırmaq','transport'],
  ['az','Reysini qaçırdın?','Did you miss your flight?','qaçırmaq','transport'],
  ['en','I missed you yesterday.','Mən dünən sənin üçün darıxdım.','darıxmaq'],
  ['az','Haradasa otuz bes deqiqe evvel.','About thirty-five minutes ago.','haradasa','approx'],
  ['en','About 21 minutes ago.','Haradasa 21 dəqiqə əvvəl.','haradasa','approx'],
  ['az','Haradasa bir saat qalib.','About one hour left.','haradasa','approx'],
  ['az','Biz bu imkandan yararlandıq.','We benefited from this opportunity.','yararlanmaq']
 ];
 for(const [lang,text,expected,word,sense,suggestion] of cases){
  const match=search(text);
  assert.equal(match?.word,word,text);
  if(sense)assert.equal(match.sense,sense,text);
  if(suggestion){
   assert.equal(match.suggestion,suggestion,text);
   if(lang==='az')assert.equal(await spelling(text,lang),suggestion,text);
  }
  const result=await translateDetailed(text,lang);
  assert.equal(result.complete,true,text);
  assert.equal(result.text,expected,text);
 }
 assert.equal(search('file').alternateReading.word,'fayl');
 for(const [lang,list] of Object.entries({
  az:['tunceykel','tuncheykelde','hostadi1','hostadi.az','acibiber@ev.az',"Nəticələr dünən açıqlanacaq","Nəticələr sabah açıqlandı","Nəticələr açıqlandısa","Avtobusu qaçırmasaydım","toyuqfilesi başqa","açıqca1göndərmək","Silahlı adamlar qatarı qaçırdım",
   'Mən dünən son avotbusu qaçırmadıq','Dünən son avotbusu qaçıracağıq',
   'Dünən son avotbusu qaçırmadıq və qayıtdıq','Avotbusu qaicrdım','Son avotbusu qaçırmadımsa',
   'Faylı mənə göndərdim','Sabah reysimi qaçırdım','Haradasa beş saatlar'],
  en:["Were the result announced","The results is announced","The costs will calculated","Will the results be announced yesterday","The results were announced and published",
   'I miss the filght yesterday','She missed the Fligth','I missed the last filght and went home',
   'We talked about twenty minutes','about three minute','about one minutes']
 })){
  for(const body of list){
   assert(!translate(body,lang),body);
   assert(!phraseMatch(body,lang,'',true),body);
  }
 }
 console.log('PASS contextual spelling, intact grammar, alternate readings and quantity agreement');
})().catch(err=>{console.error(err);process.exitCode=1;});
