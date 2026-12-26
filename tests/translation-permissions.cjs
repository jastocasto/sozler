'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {translateDetailed,translateParts,translateSelection,spelling}=await import('../dist/translator/engine.js');
 const {read}=globalThis.SozPermissionReadings;
 const {chatClause}=await import('../dist/translator/conversation.js');
 const {POST}=await import('../api/translate.mjs');
 const examples=[
  ['az','Mənə içəri girməyə icazə vermədilər.','They did not let me in.'],
  ['az','Sənə bunu etməyə kim icazə verdi?','Who gave you permission to do this?'],
  ['az','Bu faylı açmaq mümkün olmadı.','This file could not be opened.'],
  ['az','Dəyişikliklər yadda saxlanıldı.','The changes were saved.'],
  ['az','Sənədi yükləmək mümkün olmadı.','The document could not be downloaded.'],
  ['az','İcazə versən, bir söz deyim.',"If you don't mind, I'd like to say something."],
  ['az','Mənə bir sual verməyə icazə verin.','Let me ask a question.'],
  ['az','Uşaqlara burada oynamağa icazə verilmir.','The children are not allowed to play here.'],
  ['az','Bizim bu səhifəni redaktə etməyə icazəmiz yoxdur.','We do not have permission to edit this page.'],
  ['az','Burada maşın saxlamaq olmaz.','You cannot park here.'],
  ['az','Dəyişikliklər yadda saxlanılmayıb.','The changes have not been saved.'],
  ['az','Mən sənə onunla danışmağa icazə verməmişəm.','I have not given you permission to talk to them.'],
  ['en','You are not allowed to enter this room.','Sənə bu otağa girməyə icazə verilmir.'],
  ['en','We were not allowed to take pictures.','Bizə şəkil çəkməyə icazə verilmədi.'],
  ['en','My mother does not let me go out alone at night.','Anam mənə gecə tək çıxmağa icazə vermir.'],
  ['en','Taking photos is not allowed here.','Burada foto çəkməyə icazə verilmir.'],
  ['en','Do you have permission to delete this file?','Bu faylı silməyə icazən varmı?'],
  ['en','No one was allowed in.','Heç kimə içəri girməyə icazə verilmədi.'],
  ['en','Let me help you.','İcazə ver, sənə kömək edim.'],
  ['en','The changes have been saved.','Dəyişikliklər yadda saxlanılıb.'],
  ['en','This document cannot be changed.','Bu sənədi dəyişmək mümkün deyil.'],
  ['en','The file could not be saved.','Faylı yadda saxlamaq mümkün olmadı.'],
  ['en','The file was not saved.','Fayl yadda saxlanılmadı.']
 ];
 for(const [source,text,expected] of examples){
  const response=await translateDetailed(text,source);
  assert.equal(response.text,expected,text);
  assert.equal(response.complete,true,text);
  const request=new Request('https://example.test/api/translate',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text,source})});
  const result=await (await POST(request)).json();
  assert.equal(result.text,expected,text+' via API');
  assert.equal(result.complete,true,text);
 }
 const sentences=examples.filter(x=>x[0]==='az').slice(0,4);
 assert.deepEqual(await translateParts(sentences.map(x=>x[1]),'az'),sentences.map(x=>x[2]));
 const paragraph=idx=>sentences.map(x=>x[idx]).join(' \n\n');
 assert.equal((await translateDetailed(paragraph(1),'az')).text,paragraph(2));
 assert.equal(await translateSelection('Bu səhifəni açmaq mümkün deyil.',{before:'Baxın. ',after:' Geri qayıdın.'}),'This page cannot be opened.');
 assert.equal(await spelling('Mene iceri girmeye icaze vermediler.','az'),'Mənə içəri girməyə icazə vermədilər.');
 assert.equal(await spelling('Deyiwiklikler yadda saxlanilmadi.','az'),'Dəyişikliklər yadda saxlanılmadı.');
 assert.equal(chatClause('The document could not be saved because the connection was lost.','en').answer,
  'Sənədi yadda saxlamaq mümkün olmadı, çünki bağlantı kəsildi.');
 for(const text of ['Mənə icazə vermişdilər.','Faylı açmaq mümkün olmadı və evə getdim.','Sənə bunu etmək icazə verdi.',
  'Mənim bunu etməyə icazən var.','Mən bunu yadda saxladım.','O bunu yadda saxlayıb.','İcazə ver, zəng edim və qayıdım.',
  'Bu sözü yadda saxladıq.','İcazə vermirəm.','Bu sözü yadda saxlamaq çətindir.','Mənə kömək etməyə icazə verdilər?'])
  assert.equal(read(text,'az'),undefined,text);
 for(const text of ['We were allowed to leave and go home.','The child was saved.','How much money was saved?',
  'Let me know when you are ready.','His life could not be saved.','I have permission to delete this file and change the settings.',
  'My changes have been saved by someone else.','We are allowed to park here only on Sundays.','You has permission to go home.',
  'We let them in.','This file could be opened.','The file was saved?','The text reads “The file was saved”.'])
  assert.equal(read(text,'en'),undefined,text);
 let total=0;
 const check=line=>{
  const az=read(line,'en')?.az;
  assert.ok(az,line);
  assert.equal(read(az,'az')?.en.toLowerCase(),line.toLowerCase(),az);
  total++;
 };
 for(const person of ['I','you','we','they','the children','the teacher']){
  const single=['I','the teacher'].includes(person);
  for(const verb of [single?'was':'were',person==='I'?'am':single?'is':'are']){
   for(const action of ['wait here','stay at home','go to practice','edit this page','open the window','save the changes']){
    for(const neg of ['','not '])check(person+' '+verb+' '+neg+'allowed to '+action+'.');
   }
  }
 }
 for(const subject of ['this file','the changes','my document','our settings','these photos']){
  const pl=subject.endsWith('s');
  for(const aux of [pl?'were':'was',pl?'have been':'has been','will be','cannot be','could not be']){
   for(const action of ['saved','deleted','sent','updated','restored'])check(subject+' '+aux+' '+action+'.');
  }
 }
 console.log('PASS',examples.length,'permission, ability and completion examples, API, selection, spelling and',total,'two-way combinations.');
})().catch(e=>{console.error(e);process.exitCode=1});
