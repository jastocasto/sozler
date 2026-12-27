'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {directSpeech}=await import('../dist/translator/direct-speech.js');
 const engine=await import('../dist/translator/engine.js');
 const rules=await import('../dist/translator/rule-engine.js');
 const {clockReading,numberNames}=await import('../dist/translator/clock-readings.js');
 const {moneyReading}=await import('../dist/translator/money-readings.js');
 const {timeReading}=globalThis.SozTimeLanguage;

 // Every minute shown on the clock should retain its meaning in either
 // format. Test next-hour rollover independently of the app's formatter.
 const hours=['twelve','one','two','three','four','five','six','seven','eight','nine','ten','eleven'];
 for(let time=0;time<720;time++){
  const h=Math.floor(time/60),m=time%60,n=Math.min(m,60-m);
  const count=n===15?'a quarter':numberNames[n].en+(n===1?' minute':' minutes');
  const en="It's "+(!m?hours[h]+" o'clock":m===30?'half past '+hours[h]:
   count+(m<30?' past '+hours[h]:' to '+hours[(h+1)%12]))+'.';
  for(const digits of [false,true])assert.equal(clockReading(timeReading(time,digits),'az'),en,timeReading(time,digits));
  assert.equal(clockReading(en,'en'),timeReading(time),en);
 }
 assert.equal(clockReading('Saat birə on dəqiqə işləyir.','az'),"It's ten minutes past twelve.");
 assert.equal(clockReading("It's 40 minutes past ten.",'en'),'Saat on birə iyirmi dəqiqə qalıb.');
 for(const s of ["It's half past thirteen.","It's five minutes past noon tomorrow.","It's a minute after the game.","It's two light years past six."])
  assert.equal(clockReading(s,'en'),null,s);
 for(const s of ['Saat 3-a beş dəqiqə işləyib.','Saat ikiyə altmış dəqiqə işləyib.','Saat 11-də beş dəqiqə işləyib.'])
  assert.equal(clockReading(s,'az'),null,s);

 for(const n of [1,5,10,20,50,100,200]){
  const en='Can you break a '+n+'-manat note?',az=n+' manatlığı xırdalaya bilərsiniz?';
  assert.equal(moneyReading(en,'en'),az);
  assert.equal(moneyReading(az,'az'),en);
  assert.equal(moneyReading('Do you have change for a '+n+'-manat bill?','en'),n+' manatlığa xırdanız var?');
  assert.equal(moneyReading(n+' manatlığa xırdanız var?','az'),'Do you have change for a '+n+'-manat note?');
 }
 for(const s of ['Can you break a 10.50-manat note?','Can you change a 20-manat order?',
  'Can you change my 10-manat bill to 5 manats?','Can you change the note?'])
  assert.equal(moneyReading(s,'en'),undefined,s);

 for(const [lang,input,output] of [
  ['en','“Hi,” she said.','O dedi: “X.”'],
  ['az','“Salam!” – deyə Leyla mənə cavab verdi.','Leyla replied to me, “X!”'],
  ['az','Mən sizdən soruşdum: «Necəsiniz?»','I asked you, “X?”'],
  ['az','“Doğrudan?!” – soruşdu müəllim.','The teacher asked, “X?!”'],
  ['az','Uşaq pıçıldadı: “Yox.”','The child whispered, “X.”'],
  ['en','We asked the child, “Is it cold?”','Biz uşaqdan soruşduq: “X?”'],
  ['en','I said to the child, “Go!”','Mən uşağa dedim: “X!”'],
  ['en','“Where?” I asked Leyla.','Mən Leyladan soruşdum: “X?”'],
  ['en','They told Aysel, “No.”','Onlar Ayselə dedilər: “X.”'],
  ['az','Aysel Leyladan soruşdu: “Hara?”','Aysel asked Leyla, “X?”'],
  ['az','Mən ona yazdım: “Yox.”','I wrote to them, “X.”']
 ]){
  const frame=directSpeech(input,lang);
  assert.ok(frame,input);
  assert.equal(frame.render('X.'),output,input);
 }
 for(const s of ['The book is called “Home.”','John never said, “Stop.”','She said, “I want” and paused.',
  'She said, “Hello.','You asked me to say “hello”.','“Can you,” he said, “try?”','“Hi”','I said, “He said "no".”',
  'They said: "Go." She replied: "No."','She asked to me, “Ready?”','I told, “Yes.”','She asked, “42”'])
  assert.equal(directSpeech(s,'en'),undefined,s);
 for(const s of ['Mən dedi: “Sən.”','O mənə soruşdu: “Gəlirsən?”','“Salam,” dedi və getdi.','“Sabah” qəzetini oxudum.'])
  assert.equal(directSpeech(s,'az'),undefined,s);

 const az='Nigar dedi: “Taksiyə 9 manat verdim.”',en='Nigar said, “I paid 9 manats for the taxi.”';
 const question='Müəllim soruşdu: “Saat neçədir?”',translated='The teacher asked, “What time is it?”';
 for(const api of [engine,rules]){
  assert.equal(await api.translate(az,'az'),en);
  assert.deepEqual(await api.translateParts([az,question],'az'),[en,translated]);
  const unresolved=await api.translateDetailed('Leyla dedi: “Xqzzxq...”','az');
  assert.equal(unresolved.complete,false);
  assert.ok(unresolved.unresolved.length);
 }
 assert.equal(await engine.translateSelection(az,{before:'Gəldim. ',after:' Getdim.'}),en);
 assert.equal(await engine.translate('  '+az+'\r\n'+question+' ','az'),'  '+en+'\r\n'+translated+' ');
 assert.equal(await engine.translate(az,'az',undefined,undefined,s=>s===az?'Reviewed.':null),'Reviewed.');
 console.log('Direct speech, recipients, cash and all 720 clock positions passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
