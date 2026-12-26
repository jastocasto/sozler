'use strict';
const assert=require('node:assert/strict');

(async()=>{
 const {translateDetailed,translateParts,translateSelection,spelling}=await import('../dist/translator/engine.js');
 const {recallReading,protectRecall}=globalThis.SozRecallReadings;
 const {POST}=await import('../api/translate.mjs');
 const cases=[
  ['az','Mən sənin mənə dediklərini unutmadım.',"I didn't forget what you told me."],
  ['az','Sənin mənə dediklərini hələ də xatırlayıram.','I still remember what you told me.'],
  ['az','Biz onun dediklərini unutmadıq.',"We didn't forget what they said."],
  ['az','Nə dediyimi unutmadım.',"I didn't forget what I said."],
  ['az','O gün baş verənləri heç vaxt unutmayacağam.',"I'll never forget what happened that day."],
  ['az','Sənə nə dediyim yadındadır?','Do you remember what I told you?'],
  ['az','Dünən nə danışdığımız yadımdan çıxıb.','I have forgotten what we talked about yesterday.'],
  ['az','Nə dediyin yadımdan çıxmadı.',"I didn't forget what you said."],
  ['az','Sənə verdiyim söz yadımdan çıxmayıb.',"I haven't forgotten the promise I made to you."],
  ['az','Sənin mənə dediklərin yadımdadır.','I remember what you told me.'],
  ['az','Ne dediyim yadindadi?','Do you remember what I said?'],
  ['az','Nə etdiyimizi xatırlayırsınız?','Do you remember what we did?'],
  ['en','Do you remember what we talked about yesterday?','Dünən nə barədə danışdığımızı xatırlayırsan?'],
  ['en','I still remember what happened.','Baş verənləri hələ də xatırlayıram.'],
  ['en',"I can't remember what you said to me last night.",'Dünən gecə sənin mənə nə dediyini xatırlaya bilmirəm.'],
  ['en',"I haven't forgotten the promise I made to you.",'Sənə verdiyim sözü unutmamışam.'],
  ['en','Have you forgotten what I told you?','Sənə nə dediyimi unutmusan?'],
  ['en','I did not forget what you told me.','Sənin mənə nə dediyini unutmadım.'],
  ['en',"Don’t forget what we talked about.",'Nə barədə danışdığımızı unutma.'],
  ['az','Hər vaxtınız xeyir, cənab Prezident.','Hello, Mr. President.'],
  ['az','Hər vaxtınız xeyir olsun, əziz dostlar!','Hello, dear friends!'],
  ['az','Hər vaxtın xeyir, Nigar!','Hello, Nigar!'],
  ['az','Her vaxtiniz xeyir, dostlar!','Hello, friends!'],
  ['az','Hər vaxtınız xeyir, xoş gəlmisiniz.','Hello and welcome.']
 ];
 for(const [source,text,expected] of cases){
  const result=await translateDetailed(text,source);
  assert.equal(result.text,expected,text);
  assert.equal(result.complete,true,text);
  const request=new Request('https://example.test/api/translate',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({source,text})});
  const response=await (await POST(request)).json();
  assert.equal(response.text,expected,text);
  assert.ok(response.complete,text);
 }
 const [a,b]=[cases[0],cases[5]];
 assert.deepEqual(await translateParts([a[1],b[1]],'az'),[a[2],b[2]]);
 assert.equal((await translateDetailed(a[1]+' '+b[1],'az')).text,a[2]+' '+b[2]);
 assert.equal(await translateSelection(a[1],{before:'O dedi. ',after:' Sonra getdi.'}),a[2]);
 assert.equal(await spelling('Men senin mene dediklerini unutmadim.','az'),a[1]);
 assert.equal(await spelling('Ne dediyim yadindadi?','az'),'Nə dediyim yadındadır?');
 assert.equal(await spelling('Her vaxtiniz xeyir, dostlar!','az'),'Hər vaxtınız xeyir, dostlar!');
 for(const [query,word] of [
  [a[1],'unutmaq'],[b[1],'yadında olmaq'],[cases[8][1],'yadından çıxmaq'],
  ['Do you remember what I told you?','xatırlamaq']
 ])assert.equal(globalThis.SozReadingMatches.search(query)?.word,word,query);

 // The possessor of dediyini is ambiguous, and a remembered event
 // cannot use the same case with both predicates.
 for(const [lang,input] of [
  ['az','Nə dediyini xatırlayıram.'],['az','Sən nə etdiyimi xatırlayıram.'],
  ['az','Nə dediyimi yadındadır?'],['az','Nə dediyim xatırlayırsan?'],
  ['az','Sənə verdiyim sözü yadımdan çıxıb.'],['az','Nə dediyimi unutma, sonra danışarıq.'],
  ['en','Forget what I said.'],['en','I remember what I said, but not why.'],
  ['en','Do you remember when we talked?'],['en','I remember what he did for her.']
 ])assert.equal(recallReading(input,lang),undefined,input);
 assert.equal(protectRecall('Biletin nömrəsini unutmadım.',"I don't remember the ticket number."),"I didn't forget the ticket number.");
 assert.equal(protectRecall('Açarlar yadımdan çıxıb.',"I remember the keys."),"I have forgotten the keys.");
 for(const [src,out] of [
  ['Mən heç nə unutmadım.',"We don't remember anything."],
  ['Niyə unutmadım?', "I don't remember why."],
  ['Bu gün unutdum, amma dünən unutmadım.',"I don't remember today, but I didn't forget yesterday."],
  ['Adı onun yadından çıxıb.','You remember the name.'],
  ['Gəldim. Səni unutmadım.',"I don't remember arriving. I didn't forget you."]
 ])assert.equal(protectRecall(src,out),out,src);
 console.log('PASS',cases.length,'two-way readings, roles, case selection, polarity, spelling, search and protected contexts.');
})().catch(e=>{console.error(e);process.exitCode=1});
