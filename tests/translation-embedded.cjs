'use strict';
const assert=require('node:assert/strict');

(async()=>{
 const {indirect}=await import('../dist/translator/indirect.js');
 const engine=await import('../dist/translator/engine.js');
 const rules=await import('../dist/translator/rule-engine.js');
 const examples=[
  ['az','Sürücünün artıq getdiyini bilmirdim.',"I didn't know that the driver had already left."],
  ['en',"I didn't know the driver had already left.",'Sürücünün artıq getdiyini bilmirdim.'],
  ['az','Tələbələrin artıq evə getdiyini bilirəm.','I know that the students have already gone home.'],
  ['az','Tələbələrin artıq evə getdiklərini bilirəm.','I know that the students have already gone home.'],
  ['en','I know my sister has already taken the exam.','Bacımın artıq imtahan verdiyini bilirəm.'],
  ['az','Ayselin dünən məktəbə getmədiyini bilirdik.',"We knew that Aysel didn't go to school yesterday."],
  ['az','Müəllim dünən dərsə niyə gəlmədiyimi bilir.',"The teacher knows why I didn't come to class yesterday."],
  ['az','Müəllim şagirdlərin dərsə gecikdiyini dedi.','The teacher said that the pupils were late for class.'],
  ['az','Mənə dedilər ki, uşaqlar sabah gələcək.','They told me that the children would come tomorrow.'],
  ['az','Həkimlər bizə dedilər ki, dostum hələ işdədir.','The doctors told us that my friend was still at work.'],
  ['en','The students were late for class.','Tələbələr dərsə gecikdilər.'],
  ['en','My sister took the exam yesterday.','Bacım dünən imtahan verdi.'],
  ['az','Bacım dünən imtahan verdi.','My sister took the exam yesterday.'],
  ['en','I have already sent the document.','Mən artıq sənədi göndərmişəm.'],
  ['az','Mən artıq sənədi göndərmişəm.','I have already sent the document.'],
  ['en','The driver has already left.','Sürücü artıq gedib.'],
  ['az','Sürücü artıq gedib.','The driver has already left.'],
  ['en','The students have already gone home.','Tələbələr artıq evə gediblər.'],
  ['az','Tələbələr artıq evə gediblər.','The students have already gone home.'],
  ['az','Dünən işə gecikdik.','We were late for work yesterday.'],
  ['en',"My friends didn't call me yesterday.",'Dostlarım dünən mənə zəng etmədilər.'],
  ['en','Was my coach late for practice?','Məşqçim məşqə gecikdi?'],
  ['az','Məşqçim məşqə gecikdi?','Was my coach late for practice?'],
  ['az','Sən dünən kitabı oxudun?','Did you read the book yesterday?'],
  ['en','Did my father call you yesterday?','Atam dünən sənə zəng etdi?'],
  ['az','Dünən atam sənə zəng etdi?','Did my father call you yesterday?'],
  ['az','Bacımın artıq imtahan verdiyini bilirəm.','I know that my sister has already taken the exam.'],
  ['az','Qardaşım dünən dərsə gecikdi.','My brother was late for class yesterday.'],
  ['az','Müəllim dünən qapını açdı.','The teacher opened the door yesterday.'],
  ['en','The driver told me that the children will go to school tomorrow.','Sürücü mənə dedi ki, uşaqlar sabah məktəbə gedəcəklər.'],
  ['en',"I don't know whether Murad called you yesterday.",'Muradın dünən sənə zəng edib-etmədiyini bilmirəm.'],
  ['az','Muradin dunen sene zeng edib-etmediyini bilmirem.',"I don't know whether Murad called you yesterday."],
  ['az','Həkimlərin dünən gəlib-gəlmədiyini bilirsinizmi?','Do you know whether the doctors came yesterday?'],
  ['az','Həkimin dünən bizə nə dediyini bilirsən?','Do you know what the doctor told us yesterday?'],
  ['en','Do you know what the doctor told us yesterday?','Həkimin dünən bizə nə dediyini bilirsənmi?'],
  ['az','Onun dünən kimə zəng etdiyini bilmirəm.',"I don't know who they called yesterday."],
  ['en','I know who my brother will invite.','Qardaşımın kimi dəvət edəcəyini bilirəm.'],
  ['en','Do you know when the teacher will come?','Müəllimin nə vaxt gələcəyini bilirsənmi?'],
  ['az','Tələbələr müəllimin harada olduğunu bilmirdilər.',"The students didn't know where the teacher was."],
  ['en',"I don't know where the teachers will go.",'Müəllimlərin hara gedəcəklərini bilmirəm.'],
  ['az','Bacımın dünən harada işlədiyini bilirdim.','I knew where my sister worked yesterday.'],
  ['az','Dostlarımın dünən hara getdiyini bilirsənmi?','Do you know where my friends went yesterday?']
 ];
 for(const [lang,input,answer] of examples){
  for(const api of [engine,rules]){
   const output=await api.translateDetailed(input,lang);
   assert.equal(output.text,answer,input);
   assert.ok(output.complete,input);
  }
 }
 for(const [gen,who,yes,no] of [
  ['Mənim','I','gəldiyimi','gəlmədiyimi'],['Sənin','you','gəldiyini','gəlmədiyini'],
  ['Onun','they','gəldiyini','gəlmədiyini'],['Bizim','we','gəldiyimizi','gəlmədiyimizi'],
  ['Sizin','you','gəldiyinizi','gəlmədiyinizi'],['Onların','they','gəldiklərini','gəlmədiklərini'],
  ['Məşqçimin','my coach','gəldiyini','gəlmədiyini']
 ]){
  for(const [form,clause] of [[yes,'that '+who+' came'],[no,'that '+who+" didn't come"],
    ['gəlib-'+no,'whether '+who+' came']]){
   const text=gen+' dünən '+form+' bilirdim.';
   assert.equal(indirect(text,'az')?.en,'I knew '+clause+' yesterday.',text);
  }
 }
 for(const text of ['Dünən gəldiyini bilirəm.','Dünən gəlib-gəlmədiyini bilmirəm.',
  'Müəllimin məktəbə getdiyini bilirəm.','Onun artıq getmədiyini bilirəm.',
  'Onun hər gün işlədiyini bilirəm.','Mənim dünən gəldiyini bilirlər.',
  'Mən onun müəlliminin dünən nə söylədiyini bilmirəm.','Qardaşımın dünən nə aldığımı bilirəm.'])
  assert.equal(indirect(text,'az'),undefined,text);
 for(const text of ['I know where the school is.','I know when it rains.',
  'I know she read the book.','I knew the driver has already left.',
  "I don't know whether he didn't come.","I know who called you yesterday.",
  'Do you know where she went after class?','I know my brother has already called you twice.'])
  assert.equal(indirect(text,'en'),undefined,text);
 const {completedEvent}=await import('../dist/translator/completed.js');
 for(const text of ['Tələbələr artıq evə getmirlər','Sən dünən dərsə gecikdim',
  'Gecikmək yaxşı deyil','Atamın artıq evə getdiyini dedi','Mən artıq getmədim'])
  assert.equal(completedEvent(text,'az','.'),undefined,text);
 for(const text of ['I was late for class because of the rain','The late teacher called yesterday',
  'We has already left','My friend have already arrived','I have not already sent the document',
  'My sister was late for class and went home','They were late by two hours'])
  assert.equal(completedEvent(text,'en','.'),undefined,text);
 const lines='Dünən işə gecikdik.\nMən artıq sənədi göndərmişəm.';
 assert.equal(await engine.translate(lines,'az'),'We were late for work yesterday.\nI have already sent the document.');
 assert.equal(await engine.spelling('Muradin dunen sene zeng edib-etmediyini bilmirem.','az'),
  'Muradın dünən sənə zəng edib-etmədiyini bilmirəm.');
 console.log('Passed embedded questions, completed events, tense, agreement and ambiguity checks.');
})().catch(error=>{console.error(error);process.exitCode=1;});
