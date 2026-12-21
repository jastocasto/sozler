'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {standardChatText,readChatText,spellingReadings,chatReply}=await import('../dist/translator/chat-readings.js');
 const {translate,translateDetailed,spelling}=await import('../dist/translator/engine.js');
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
 assert.equal(await translate('Toydan sonra nağara!', 'az'), 'A bit late now!');
 assert.equal(await translate('toydan sonra nagara', 'az'), 'A bit late now');
 assert.equal(await translate('A bit late now!', 'en'), 'Toydan sonra nağara!');
 for(const form of ['nito','NITO','NİTO','ne to','не то'])assert.equal(await translate(form,'az'),'Not quite right.',form);
 assert.equal(await translate('Nəsə nitodu.', 'az'), "Something's off.");
 assert.equal(await translate('Burda nəsə ni to var.', 'az'), "Something's off here.");
 assert.equal(await translate('Bir az nito oldum.', 'az'), 'I felt a little bad.');
 assert.equal(await translate('Sən də nito oldun?', 'az'), 'Did you feel bad too?');
 assert.equal(await translate('Nito olmadım.', 'az'), "I didn't feel bad.");
 assert.equal(await translate('Özümü nito hiss edirəm.', 'az'), 'I feel off.');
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
 const {messageSpans,communityTitle,chatClause}=await import('../dist/translator/conversation.js');
 assert.equal(await translate('Orion Retirement Community','en'),'Təqaüdçülər üçün “Orion” yaşayış kompleksi');
 assert.equal(communityTitle('Maple Grove Retirement Community').group,'“Maple Grove” təqaüdçülər birliyi');
 assert.equal(communityTitle('Our local retirement community'),null);
 assert.equal(communityTitle('I visited the retirement community.'),null);
 assert.equal(communityTitle('Senior living community').group,null);
 assert.equal(await readChatText('Hansısa qrup da bir könüllü çatmasa, yazın.'),'Hansısa qrupda bir könüllü çatmasa, yazın.');
 assert.equal(await readChatText('Hansısa komanda da oyuncu çatmasa, yazın.'),'Hansısa komandada oyunçu çatmasa, yazın.');
 assert.equal(await readChatText('Komanda da qalib gəldi.'),'Komanda da qalib gəldi.');
 assert.equal(await readChatText('Məni dəvət eləmiyin.'),'Məni dəvət eləməyin.');
 assert.equal(await translate('Salamlar, sabahınız xeyir!👩🏽‍💻\nBiz po zhizni Orionuq 🇦🇿','az'),"Hey everyone, good morning!👩🏽‍💻\nWe're Orion for life. 🇦🇿");
 assert.equal(await translate('Bildiyin kimi, mən təqaüdə çıxmış məşqçiyəm.','az'),"As you know, I'm a retired coach.");
 assert.equal(await translate('Hansısa qrupda bir könüllü çatmasa, onun yerinə gələ bilərik.','az'),'If any group is short a volunteer, we can fill in for them.');
 assert.equal(await translate('Xahiş edirəm, bizi qrupa dəvət etməyin.','az'),"Please don't invite us to join the group.");
 assert.equal(await translate('Xahiş edirəm, bizi qrupa dəvət edin.','az'),'Please invite us to join the group.');
 assert.equal(await translate('Könüllü kimi kömək etməyə gələ bilərəm.','az'),'I can come and help as a volunteer.');
 assert.equal(await translate('Mən po jizni optimistəm','az'),"I'm optimistic by nature.");
 assert.equal(await translate('Öpürəm!😊','az'),'Kisses!😊');
 assert.equal(chatClause('Uşağımı öpürəm.','az'),null);
 assert.equal(chatClause('Mən po jizni Orionam demədim.','az'),null);
 assert.equal(chatClause('Qrupda işçi çatmasa, xəbər verin.','az').render('Let me know.'),'If the group is short a worker, let me know.');
 const marked='(bir (iki)) https://example.org/a((b)) '+String.fromCharCode(96)+'a))b'+String.fromCharCode(96)+' yaxşı))👍🏾\r\n';
 const spans=[...messageSpans(marked,'az')];
 assert.equal(spans.map(s=>s.literal??s.text).join(''),marked);
 assert.deepEqual(spans.filter(s=>s.literal).map(s=>s.literal),['))','👍🏾','\r\n']);
 // The figurative destination travels with the verb, including new tense and person forms.
 for(const [input,expected] of [
  ['badimcanliga atdim','I threw it way off target'],
  ['İki dəfə diski badımcanlığa atdınız.','You threw the disc way off target twice.'],
  ['Biz diski badamcanlığa atmadıq.','We did not throw the disc way off target.'],
  ['Dünən frizbini badımcanlığa fırlatdım.','Yesterday I threw the frisbee way off target.'],
  ['Diski badımcanlığa atacaqsan?','Will you throw the disc way off target?'],
  ['Daşı badımcanlığa atdım.','I threw the stone into the eggplant patch.'],
  ['Toxumları badımcanlığa atdıq.','We threw the seeds into the eggplant patch.'],
  ['Mən badımcanlıqda işləyirəm.','I work in an eggplant patch.']
 ])assert.equal(await translate(input,'az'),expected,input);
 assert.equal(await spelling('badamcanliğa atdim','az'),'badımcanlığa atdım');
 assert.equal(await spelling('badamcanliqdan','az'),'badımcanlıqdan');
 assert.equal(await translate('an eggplant patch','en'),'Badımcanlıq');
 assert.equal(await translate('I threw the disc way off target.','en'),'Mən diski hədəfdən xeyli kənara atdım.');
 const practice=await translateDetailed('Dünən məşq etdik (deyəsən 3 ya 4 dəfə diski badamcanlığa atdım), sonra evə getdik.\nSabah məşq edəcəyik.','az');
 assert(practice.complete,practice.text);
 assert.match(practice.text,/\(It seems I threw the disc way off target 3 or 4 times\), /u);
 assert.match(practice.text,/\nTomorrow we will train\./u);
 for(const [input,expected] of [
  ['Atanda səhv etdim.','When I threw, I made a mistake.'],
  ['Sənə yazacağam çatanda.','I will write to you when I arrive.'],
  ['Səhvlərim oldu diski atanda.','I made mistakes when I threw the disc.'],
  ['Səhvlərim oldu diski atarkən.','I made mistakes while throwing the disc.'],
  ['Səhvlərim oldu Aysel atanda.','I made mistakes when Aysel threw.'],
  ['Bizi üzrlü sayın.','Please excuse us.'],
  ['Səhvlər edə edə öyrənirik.','We learn by making mistakes.'],
  ['Məşq edə-edə öyrəndilər.','They learned by training.'],
  ['Parka gedə-gedə oxuyurduq.','We were reading while going to the park.'],
  ['Mən danışa-danışa sən kitab oxuyursan.','You read a book while I speak.'],
  ['Ağlımızda bazar ertəsi axşam otuz dəqiqə görüş fırlanır.','We keep thinking about a 30-minute meeting on Monday evening.'],
  ['Sizə uyğun olar?','Would it work for you?'],
  ['Bilirsən onu aldılar ya yox?','Do you know whether they bought that?'],
  ['Bilmirdim Aysel gəldi ya yox.',"I didn't know whether Aysel came."],
  ['Onu aldılar ya yox?','Did they buy that or not?'],
  ['10 dəq qızınma, qalan vaxtda oynayarıq.','We will warm up for 10 minutes and play for the rest of the time.']
 ])assert.equal(await translate(input,'az'),expected,input);
 const {conversationalGrammar}=await import('../dist/translator/transfer.js');
 for(const unrelated of ['Bazar səhər açılır','Təkər fırlanır','Səni bir dost kimi düşünürəm']){
  assert.equal(conversationalGrammar(unrelated),null,unrelated);
 }
 const {clarify,translationChecks}=await import('../dist/translator/context.js');
 assert.deepEqual(translationChecks('Soruşdu, bizə uyğun olar ya yox.','They asked whether it would work for us.','az'),[]);
 const link='Bax https://example.org/badımcanlığa atdım';
 assert.equal(clarify(link,'az'),link);
 console.log('PASS attested texting spellings, compositional replies, literal boundaries and offline translation.');
})().catch(e=>{console.error(e);process.exitCode=1;});
