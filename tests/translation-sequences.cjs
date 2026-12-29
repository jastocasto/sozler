'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {sequenceReading}=await import('../dist/translator/sequence.js');
 const {readMessage}=await import('../dist/translator/everyday.js');
 const {indirect}=await import('../dist/translator/indirect.js');
 const engine=await import('../dist/translator/engine.js');
 const rules=await import('../dist/translator/rule-engine.js');
 const examples=[
  ['Sənədi imzalayıb göndərdik.','We signed the document and sent it.'],
  ['Sənədləri imzalayıb göndərdik.','We signed the documents and sent them.'],
  ['Müqaviləni oxuyub imzalayıb sənə göndərdim.','I read the contract, signed it and sent it to you.'],
  ['Şəkilləri seçib sənə göndərdim.','I chose the photos and sent them to you.'],
  ['Məktubu oxuyub sənə verdim.','I read the letter and gave it to you.'],
  ['Mənə zəng edib sənə kömək etdilər.','They called me and helped you.','Onlar mənə zəng edib sənə kömək etdilər.'],
  ['İşə gedib sənə zəng edəcəyəm.',"I'll go to work and call you."],
  ['Aysel işi bitirib evə getdi.','Aysel finished the work and went home.'],
  ['Evə gəlib yemək yeyib yatdım.','I came home, ate and went to bed.'],
  ['İşi bitirib evə gedib sənə zəng edəcəyəm.',"I'll finish the work, go home and call you."],
  ['Maşını saxlayıb düşdük.','We stopped the car and got out.'],
  ['Sabah gəlib sənə kömək edəcəyəm.',"I'll come and help you tomorrow."],
  ['Gəlib məni götürə bilərsən?','Can you come and pick me up?'],
  ['Gəlib mənə kömək edərsən?','Will you come and help me?','Gəlib mənə kömək edəcəksən?'],
  ['Gəlib mənə kömək edə bilərsiniz?','Can you come and help me?','Gəlib mənə kömək edə bilərsən?'],
  ['Qapını açıb içəri girdin?','Did you open the door and go inside?'],
  ['Oturub danışaq.',"Let's sit down and talk."],
  ['Gəlib qapını aç.','Come and open the door.'],
  ['Qapını açıb bağladım.','I opened the door and closed it.'],
  ['Pəncərəni açıb sildin?','Did you open the window and wipe it?'],
  ['Kitabı götürüb evə apardım.','I picked up the book and took it home.'],
  ['Kitabı alıb saxladım.','I bought the book and kept it.'],
  ['Faylı açıb saxladım.','I opened the file and saved it.'],
  ['İşi bitirib göndərdim.','I finished the work and sent it.'],
  ['Şəkil çəkib sənə göndərdim.','I took a photo and sent it to you.'],
  ['Şəkilləri çəkib mənə göndərdilər.','They took the photos and sent them to me.','Onlar şəkilləri çəkib mənə göndərdilər.'],
  ['Gedib çörək al.','Go and buy bread.'],
  ['Sənə zəng edib xəbər verəcəyəm.',"I'll call you and let you know."],
  ['Aysel mənə zəng edib mənim gəlib-gəlməyəcəyimi soruşdu.','Aysel called me and asked whether I would come.'],
  ['Sənə zəng edib sənin nə vaxt gələcəyini soruşdum.','I called you and asked when you would come.'],
  ['Mənə zəng edib harada olduğumu soruşdu.','They called me and asked where I was.',
    'Onlar mənə zəng edib mənim harada olduğumu soruşdular.']
 ];
 for(const [az,en,reverse=az] of examples){
  for(const [lang,input,answer] of [['az',az,en],['en',en,reverse]]){
   for(const api of [engine,rules]){
    const actual=await api.translateDetailed(input,lang);
    assert.equal(actual.text,answer,input);
    assert.ok(actual.complete,input);
   }
  }
 }
 assert.equal(await engine.translate('Go and find him.','en'),'Gedib onu tap.');
 assert.equal(await engine.translate('Go and find them.','en'),'Gedib onları tap.');
 assert.equal(await engine.translate('Aysel mənə zəng edib dedi ki, evdədir.','az'),
  'Aysel called me and said that they were at home.');
 assert.equal(await engine.translate('Aysel mənə zəng edib gələcəyimi soruşdu.','az'),
  'Aysel called me and asked whether I would come.');
 const input='Senedı oxuyub imzaladim.';
 assert.equal(await engine.spelling(input,'az'),'Sənədi oxuyub imzaladım.');
 assert.equal(await engine.translate(input,'az'),'I read the document and signed it.');
 const paragraph='Gəlib qapını aç.\nOturub danışaq.';
 const output="Come and open the door.\nLet's sit down and talk.";
 assert.equal(readMessage(paragraph,'az').en,output);
 assert.equal(await engine.translate(paragraph,'az'),output);
 assert.deepEqual(await engine.translateParts(examples.slice(0,4).map(x=>x[0]),'az'),
  examples.slice(0,4).map(x=>x[1]));
 assert.equal(await engine.translateSelection(examples[0][0],{before:'Biz ',after:''}),examples[0][1]);
 for(const text of ['I signed the documents and sent it.', 'I signed the document and sent them.',
  'They signed it and left.', 'I opened the door and she left.', 'He will call you and left.',
  "I read the letter and didn't reply.", 'Tea and coffee.', 'I will read the book and send it yesterday.',
  'Go and wait at the white house.', 'I will call me and help you.', 'I called her and you.',
  'I will go home and feed the dog.', 'I will sit down and get out.',
  'I bought the car and saved it.', 'I opened the window and deleted it.',
  'I bought the phone and deleted it.', 'I read the book and wiped it.'])
  assert.ok(!sequenceReading(text,'en'),text);
 for(const text of ['Mən evə gedib yatdın.', 'Mənə zəng edib.', 'Gəlib-gedir.', 'Oturub düşdüm.',
  'Gəlib gördüm ki, burada heç kim yoxdur.', 'Mənə zəng edib kitabı oxumadı.',
  'Kitabı oxuyub o getdi.', 'O, gəlib burada qalan adamdır.', 'Evə gəlib oturub.',
  'Bu kitab maraqlı olub.', 'Dünən işə gedib zəng edəcəyəm.', 'Gəlib gözlədik və o da bizə qoşuldu.'])
  assert.ok(!sequenceReading(text,'az'),text);
 for(const text of ['I called you and told her I was ready.', 'I called you and asked for help.',
  'I called the doctor and told the teacher to wait.', 'I called her and asked him where he was.'])
  assert.ok(!indirect(text,'en'),text);
 assert.ok(!indirect('Aysel mənə zəng edib dedim ki, gələcəyəm.','az'));
 console.log('Shared actors, objects, distinct recipients, questions, paragraphs and incomplete chains passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
