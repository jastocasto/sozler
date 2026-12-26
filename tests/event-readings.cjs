'use strict';
const assert=require('node:assert/strict');

(async()=>{
 const {translateDetailed,translateParts,translateSelection,spelling}=await import('../dist/translator/engine.js');
 const {POST}=await import('../api/translate.mjs');
 const {read,conditionFrame}=globalThis.SozEventReadings;
 const {search}=globalThis.SozReadingMatches;
 const inputs=[
  ['az','Mewqe geciksen mene xeber ver.',"If you are running late for practice, let me know.",'xəbər vermək'],
  ['az','Evə çatmamış mənə zəng elə.','Before you get home, call me.','zəng etmək'],
  ['az','Məşq bitəndən sonra sənə zəng edərəm.',"After practice ends, I'll call you.",'zəng etmək'],
  ['az','Tıxacda qalsaq, görüşə gecikəcəyik.',"If we get stuck in traffic, we'll be late for the meeting.",'gecikmək'],
  ['az','Sən işdən çıxanda mən səni gözləyəcəyəm.',"When you leave work, I'll wait for you.",'gözləmək'],
  ['az','Gələcəyini bilsəydim, səni gözləyərdim.','If I had known you were coming, I would have waited for you.','gözləmək'],
  ['az','Geciksəz, mənə yazın.','If you run late, message me.','yazmaq'],
  ['en',"Let me know if you can't make it to practice.",'Məşqə gələ bilməsən, mənə xəbər ver.','xəbər vermək'],
  ['en',"If you are free, we can meet after work.",'Boş olsan, işdən sonra görüşə bilərik.','görüşmək'],
  ['en',"We won't start until you arrive.",'Sən çatana qədər başlamayacağıq.','başlamaq'],
  ['en',"Don't wait for us if we're late for class.",'Dərsə geciksək, bizi gözləmə.','gözləmək'],
  ['en',"If you have time, could you please call us?",'Vaxtınız olsa, zəhmət olmasa, bizə zəng edə bilərsiniz?','zəng etmək']
 ];
 for(const [lang,text,expected,word] of inputs){
  const result=await translateDetailed(text,lang);
  assert.equal(result.complete,true,text);
  assert.equal(result.text,expected,text);
  assert.equal(search(text)?.word,word,text);
  const request=new Request('https://example.test/api/translate',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text,source:lang})});
  const response=await (await POST(request)).json();
  assert.equal(response.text,expected,text);
  assert.equal(response.complete,true,text);
 }
 const selection=inputs[1][1];
 assert.equal(await translateSelection(selection,{before:'O dedi. ',after:' Sonra getdi.'}),inputs[1][2]);
 assert.deepEqual(await translateParts([selection,inputs[3][1]],'az'),[inputs[1][2],inputs[3][2]]);
 const chat=inputs[0][1]+'\n\n'+selection;
 assert.equal((await translateDetailed(chat,'az')).text,inputs[0][2]+'\n\n'+inputs[1][2]);
 assert.equal(await spelling('Mewqden sonra eve chatanda mene zeng ele.','az'),'Məşqdən sonra evə çatanda mənə zəng elə.');
 assert.equal(await spelling('Eve chatanda mene yaz, olar?','az'),'Evə çatanda mənə yaz, olar?');
 for(const [lang,s] of [
  ['en','Please ensure the commuter is biking to the station.'],
  ['en','The regulars shuffled their tickets.'],
  ['en','Read the IM on the computer.'],
  ['az','Bu haqda məlumat olduqda xəbər verin.'],
  ['az','Oyunun qalibi çox yaxşı oynadı.'],
  ['az','Ən pisi onun qisası idi.'],
  ['az','“Six Days” oyunu.'],
  ['az','Bu beyinin işidir.']
 ])assert.equal(await spelling(s,lang),s,s);
 assert.equal(await spelling('a bicylce and a tickte','en'),'a bicycle and a ticket');
 assert.equal(await spelling('javab ver','az'),'cavab ver');
 // Unrelated input, contradictory agreement, the wrong time, and a partial
 // clause must not produce a confident full translation.
 for(const [lang,s] of [
  ['az','Mən geciksən, mənə yaz.'],['az','Sən evə çatanda mən zəng et.'],
  ['az','Çatmamış'],['az','Sənə zəng etsəm, ona harda olacağımı de.'],
  ['az','Gələcəyini bilsəydim, sənə zəng edəcəyəm.'],
  ['en',"If you don't come, I would have called."],['en','Text me before you leave your keys.'],
  ['en','If I have time, call me. Read it twice.'],['en','If you have time, call @ali.']
 ])assert.equal(read(s,lang),undefined,s);
 assert.equal(read('Vaxtın olsa, mənə zəng edə bilərsən?','az').en,'If you have time, can you call me?');
 assert.equal(read('Mənim vaxtım olsa, sənə yazaram.','az').en,"If I have time, I'll message you.");
 const open=conditionFrame('Tıxacda qalsaq, başqa yolla gedərik.','az');
 const good="If we're stuck in traffic, we'll take another route.";
 assert.equal(open.review(good),good);
 assert.equal(open.review("If we get stuck, we'll go another way."),null);
 assert.equal(open.render("We'll take another route."),"If we get stuck in traffic, we'll take another route.");
 assert.equal(conditionFrame('I wonder if you have time, can you call?','en'),undefined);
 assert.equal(conditionFrame('If you have time, send 12 photos.','en').render('Şəkilləri göndərin.'),undefined);
 console.log('PASS connected clauses, register, agreement, spelling, dictionary, selection and API.');
})().catch(error=>{console.error(error);process.exitCode=1;});
