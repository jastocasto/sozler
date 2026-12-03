'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {standardChatText,readChatText,spellingReadings,chatReply}=await import('../dist/translator/chat-readings.js');
 const {translate}=await import('../dist/translator/engine.js');
 const {clauseReading}=await import('../dist/translator/clause-readings.js');
 assert.equal(clauseReading('Görəsən, açar haradadır','az').input,'açar haradadır?');
 assert.equal(clauseReading('Deyəsən, Aysel gəlir.','az').render('Aysel is coming.'),'It seems Aysel is coming.');
 assert.equal(clauseReading('Deyəsən ki, sabah gəlirsən.','az'),null);
 const request=clauseReading('Zəhmət olmasa, qapını aç.','az');
 assert.equal(request.render('Open the door.'),'Open the door, please.');
 assert.equal(request.render('Please open the door.'),'Please open the door.');
 for(const [raw,standard] of [
  ['Bu kitab chox yaxwi yazılıb.','Bu kitab çox yaxşı yazılıb.'],
  ['Bu axsham gele bilmirem.','Bu axşam gələ bilmirəm.'],
  ['YAXWI, sabah goruserik!','YAXŞI, sabah görüşərik!'],
  ['Chox sag ol!','Çox sağ ol!'], ['Chox sagolun','Çox sağ olun'],
  ['Bawa dusdum, bash uste.','Başa düşdüm, baş üstə.'],
  ['Sabah saat nechede gorusek?', 'Sabah saat neçədə görüşək?'],
  ['Gelecem, amma saatı bilmirem.','Gələcəm, amma saatı bilmirəm.'],
  ['Deyesen, bunu basa dusmedim.','Deyəsən, bunu başa düşmədim.'],
  ['Zehmet olmasa, mənə komek et.','Zəhmət olmasa, mənə kömək et.'],
  ['Goresen, bu yol hara gedir?', 'Görəsən, bu yol hara gedir?']
 ]){
  assert.equal(standardChatText(raw),standard);
  assert.equal(standardChatText(standard),standard,'normalization must be idempotent');
 }
 for(const literal of ['Cox gəlir.', 'washington chester show', 'məndə', 'nece', 'bash\nuste',
  'chox-yaxwi', 'Chox123', 'yaxwi_1', 'https://yaxwi.az/chox', 'cox@example.com',
  'www.chox.az', 'yaxwi.txt', '@yaxwi', '#chox', '`ferqi yoxdu`'])
  assert.equal(standardChatText(literal),literal);
 // New letter combinations, inflections and spoken person endings use the same reader.
 for(const [raw,expected] of [
  ['Sen nece kitab oxumusan?', 'Sən neçə kitab oxumusan?'],
  ['Bu soz nece yazilir?', 'Bu söz necə yazılır?'],
  ['Neçə səhifə? O necə kitab oxuyur?', 'Neçə səhifə? O necə kitab oxuyur?'],
  ['bir nece gun', 'bir neçə gün'], ['nece', 'nece'],
  ['Nece yashiniz var?', 'Neçə yaşınız var?'],
  ['Mende kitab var. Mende gelirem.', 'Məndə kitab var. Mən də gəlirəm.'],
  ['Shekilleri gonder.', 'Şəkilləri göndər.'],
  ['hediyyelerimi gonderdim', 'hədiyyələrimi göndərdim'],
  ['Neynirsiz?', 'Nə edirsiniz?'], ['Neynirem?', 'Nə edirəm?'],
  ['Goresen, ushaqlar hardadi?', 'Görəsən, uşaqlar haradadır?'],
  ['eliyirik', 'eləyirik'], ['hardasiz?', 'haradasınız?'],
  ['Men fayli WhatsApp ile gonderdim.', 'Mən faylı WhatsApp ilə göndərdim.'],
  ['Ali Cox met Will at the show.', 'Ali Cox met Will at the show.'],
  ['The men met at the show.', 'The men met at the show.'],
  ['Qalib gəldi.', 'Qalib gəldi.'], ['qalib olmaq', 'qalib olmaq'],
  ['Sizin kitabınızı dünən oxudum.', 'Sizin kitabınızı dünən oxudum.'],
  ['De ki, razı ol.', 'De ki, razı ol.'],
  ['@gonder https://gonder.az/fayli `yaxwi`', '@gonder https://gonder.az/fayli `yaxwi`']
 ]){
  assert.equal(await readChatText(raw),expected,raw);
  assert.equal(await readChatText(expected),expected,'repeat: '+raw);
 }
 assert.deepEqual(spellingReadings('nece?'),[['necə','How?'],['neçə','How many?']]);
 assert.deepEqual(spellingReadings('Nece?',{preserveInput:true}),[['Necə?','How?'],['Neçə?','How many?']]);
 assert.deepEqual(spellingReadings('MENDE!',{preserveInput:true}),[['MƏNDƏ!','With me'],['MƏN DƏ!','Me too']]);
 assert.equal(spellingReadings('nece kitab?'),null);
 assert.equal(spellingReadings('Seher'),null);
 assert.equal(await translate('Neynirsiz?', 'az'), 'What are you doing?');
 assert.equal(chatReply('Gələn var.'),'');
 assert.equal(chatReply('Fərqi yoxdur?'),'');
 assert.equal(chatReply('Onun üçün fərqi yoxdur.'),'');
 assert.equal(chatReply('Bəlkə sabah görüşərik.'),'');
 assert.equal(chatReply('Sabah səhər görüşərik!'),'See you tomorrow morning!');
 // These complete messages work even without a browser worker or a language pack.
 assert.equal(await translate('bash uste. Bu axsham goruserik!','az'),'Will do. See you this evening!');
 assert.equal(await translate('Yaxwi, sabah goruserik!','az'),'Okay, see you tomorrow!');
 assert.equal(await translate('Sabah saat nechede gorusek?','az'),'What time should we meet tomorrow?');
 assert.equal(await translate('Basa dusmedim. Tesekkur edirem!', 'az'), "I didn't understand. Thank you!");
 assert.equal(await translate('Sabahiniz xeyir! Yaxwiyam.', 'az'), "Good morning! I'm fine.");
 console.log('PASS attested texting spellings, compositional replies, literal boundaries and offline translation.');
})().catch(e=>{console.error(e);process.exitCode=1;});
