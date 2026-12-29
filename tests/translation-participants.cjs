'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {personContrast}=await import('../dist/translator/contrast-readings.js');
 const {saidContent}=await import('../dist/translator/said-content.js');
 const {azPerson}=await import('../dist/translator/participants.js');
 const {timingCheck}=await import('../dist/translator/schedule-details.js');
 const {restoreTerms}=await import('../dist/translator/context.js');
 const {englishConsensus,preferDetails}=await import('../dist/translator/candidate-ranking.js');
 const engine=await import('../dist/translator/engine.js');
 const rules=await import('../dist/translator/rule-engine.js');
 const pairs=[
  ['Sən mənə yox, mən sənə borcluyam.','I owe you, not the other way around.'],
  ['Mən sənə yox, sən mənə borclusan.','You owe me, not the other way around.'],
  ['Biz onlara yox, onlar bizə borcludurlar.','They owe us, not the other way around.'],
  ['Leyla Murada yox, Murad Leylaya borcludur.','Murad owes Leyla, not the other way around.'],
  ['Sən mənə yox, mən sənə zəng etdim.','I called you, not the other way around.'],
  ['Mən sənə yox, sən mənə kömək etdin.','You helped me, not the other way around.'],
  ['Mən səni yox, sən məni dəvət etdin.','You invited me, not the other way around.'],
  ['Mən Muradı yox, Ayseli dəvət etdim.','I invited Aysel, not Murad.'],
  ['Murad sənə yox, mənə zəng etdi.','Murad called me, not you.'],
  ['Müəllim mənə yox, sənə kömək etdi.','The teacher helped you, not me.'],
  ['Mən sənə yox, Murada pul borc verdim.','I lent Murad money, not you.'],
  ['Mənə yox, müəllimə sual ver.','Ask the teacher a question, not me.'],
  ['Səni mən yox, müəllim axtarırdı.','It was the teacher who was looking for you, not me.'],
  ['Sənə mən yox, Leyla zəng etdi.','It was Leyla who called you, not me.'],
  ['Sənin mənə dediklərini unutmadım.',"I didn't forget what you told me.",'Sənin mənə nə dediyini unutmadım.'],
  ['Sənin mənə göndərdiklərini oxudum.','I read what you sent me.'],
  ['Atamın dünən dediklərini xatırlayıram.','I remember what my father said yesterday.'],
  ['Dünən dediklərimi bu gün təkrar etmək istəmirəm.',"I don't want to repeat today what I said yesterday."],
  ['Dünən dediklərimi bu gün təkrar edəcəyəm.',"I'll repeat today what I said yesterday."],
  ['Sənə yazdıqlarımı oxudun?','Did you read what I wrote to you?'],
  ['Sənə dediklərimi xatırlayırsan?','Do you remember what I told you?','Sənə nə dediyimi xatırlayırsan?'],
  ['İşçilər bu barədə vaxtında xəbər tutmadılar.',"The workers didn't find out about it in time."],
  ['Onlar işçilərə bu barədə vaxtında xəbər vermədilər.',"They didn't notify the workers about it in time."],
  ['Sən mənə bu barədə dünən xəbər verdin?', 'Did you notify me about it yesterday?'],
  ['Mən bu barədə dünən xəbər tutdum.', 'I found out about it yesterday.']
 ];
 for(const [az,en,reverse=az] of pairs){
  // An existing indirect question has priority in two English inputs.
  // Assert both the unchanged primary reading and the plural alternative.
  if(reverse!==az)assert.equal(saidContent(en,'en')?.az,az);
  for(const [input,lang,output] of [[az,'az',en],[en,'en',reverse]]){
   for(const api of [engine,rules]){
    const answer=await api.translateDetailed(input,lang);
    assert.equal(answer.text,output,input);
    assert.ok(answer.complete,input);
   }
  }
 }
 const messages=pairs.slice(0,4);
 assert.deepEqual(await engine.translateParts(messages.map(x=>x[0]),'az'),messages.map(x=>x[1]));
 assert.equal(await engine.translateSelection(pairs[7][0],{before:'',after:''}),pairs[7][1]);
 const paragraph=[pairs[0],pairs[9],pairs[19]];
 assert.equal(await engine.translate(paragraph.map(x=>x[1]).join('\n'),'en'),paragraph.map(x=>x[0]).join('\n'));
 assert.equal(azPerson('Muradı','acc').az,'Murad');
 assert.equal(azPerson('Muradi','acc').az,'Murad');
 assert.equal(azPerson('Ayseli','acc').az,'Aysel');
 assert.ok(!azPerson('Leylanı','acc')); // Leylan or Leyla
 for(const [text,expected] of [
  ['Sən mənə borclusan, mən sənə yox.',pairs[1][1]],
  ['Men sene yox, sen mene borclusan.',pairs[1][1]],
  ['Sənə mən deyil, Leyla zəng etdi.',pairs[13][1]],
  ['Sən mənə yox, mən sənə pul verdim.','I gave you money, not the other way around.'],
  ['Mən kitabı sənə yox, ona verdim.','I gave the book to them, not you.'],
  ['Onu yox, məni gözlə.','Wait for me, not them.'],
  ['Mən səni yox, onu dəvət etmişdim.','I had invited them, not you.']
 ])assert.equal(personContrast(text,'az')?.en,expected,text);
 for(const [before,after] of [
  ['İşçilərə bu barədə vaxtında xəbər vermədilər.',"They didn't notify the workers about it in time."],
  ['Valideynlərim bundan dünən xəbər tutdular.','My parents found out about it yesterday.'],
  ['Biz onlara bu haqda xəbər verdik.','We notified them about it.'],
  ['Dünən mənə yazdıqlarını bu gün oxudum.','Today I read what was written to me yesterday.'],
  ['Niyə mənə dünən dediklərini bu gün hamının yanında təkrar etmədin?', "Why didn't you repeat in front of everyone today what you told me yesterday?"],
  ['Sənə göndərdiklərimi niyə oxumadın?', "Why didn't you read what I sent you?"],
  ['Mənim dünən dediklərimi təkrar et.', 'Repeat what I said yesterday.']
 ])assert.equal(saidContent(before,'az')?.en,after,before);
 for(const text of ['I called myself, not you.', 'They may call you, not me.', 'I owe you, not the other way around, right?',
  'I am reading, not listening.', 'They wanted me to call you, not them.', 'I invited him, not her.',
  'I called Murad, not Murad.', 'I invited Aysel, not Murad or Leyla.', "I called Murad, not Aysel's sister."])
  assert.ok(!personContrast(text,'en'),text);
 for(const text of ['Mən sənə yox, o mənə borcludur.', 'Mən sənə yox, sən mənə borcluyam.',
  'Mən səni yox, ona dəvət etdim.', 'Murad mənə yox, sənə zəng etdim.', 'Mən sənə yox, mənə zəng etdim.',
  'Mənə yox, sənə kömək etdilər, çünki vaxtları var idi.', 'Onu yox, onu gözlə.', 'Sənə yoxsa mənə?'])
  assert.ok(!personContrast(text,'az'),text);
 for(const text of ['Sənin dediklərimi təkrar et.', 'Bizim dediklərimi unutma.', 'Mən sənə dediklərimi təkrar etdin.',
  'Mən bu barədə xəbər tutdun.', 'İşçilərə bu barədə xəbər tutdular.', 'Mənə bu barədə məlumat verəndə xəbər tutdum.',
  'Sənin dediklərini eşitdim, amma başa düşmədim.', 'Mən nə dediyimi bilmirəm.'])
  assert.ok(!saidContent(text,'az'),text);
 for(const text of ["I can't repeat what you said unless you remind me.", 'They said what I did was wrong.',
  'I read what you sent me and deleted it.', 'What I said yesterday was different.'])
  assert.ok(!saidContent(text,'en'),text);
 const gate=timingCheck('Vaxtında gəlsəydin, onu görə bilərdin.','az');
 assert.ok(gate('If you had arrived in time, you could have seen them.'));
 assert.ok(!gate('If you had come now, you could have seen them.'));
 assert.equal(englishConsensus('Vaxtında gəlsəydin, onu görə bilərdin.',
  ['If you had come now, you could have seen them.', 'If you had come in time, you could have seen them.']),1);
 const choice=(text,a,b)=>preferDetails(text,[a,b],{best:0,scores:[2,1]});
 assert.equal(choice('We tried to notify everyone in time.', 'Zamanla hamını xəbərdar etməyə çalışdıq.',
  'Hamını vaxtında xəbərdar etməyə çalışdıq.'),1);
 assert.equal(choice('We had to warn 12 people in time.', 'Zamanla 12 nəfəri xəbərdar etməli olduq.',
  'Vaxtında 20 nəfəri xəbərdar etməli olduq.'),0);
 assert.equal(choice('In time, you will understand.', 'Zamanla başa düşəcəksən.', 'Vaxtında başa düşəcəksən.'),0);
 assert.equal(restoreTerms('İşçilər xəbər tutdular ki, zavod bağlanacaq.',
  'The workers reported that the factory would close.','az'),'The workers found out that the factory would close.');
 assert.equal(restoreTerms('İşçilər xəbər verdilər ki, zavod bağlanacaq.',
  'The workers reported that the factory would close.','az'),'The workers reported that the factory would close.');
 assert.equal(restoreTerms('Mənə vaxtında desəydin, sənə kömək edə bilərdim.',
  'If you had told me right now, I could have helped you.','az'),'If you had told me in time, I could have helped you.');
 assert.equal(restoreTerms('We were caught in a traffic jam.', 'Trafik mürəbbəsində qaldıq.','en'),'Tıxacda qaldıq.');
 assert.equal(restoreTerms('I bought jam.', 'Mürəbbə aldım.','en'),'Mürəbbə aldım.');
 console.log('Participant roles, corrections, reported words, times, existing choices and unsafe rewrites checked');
})().catch(e=>{console.error(e);process.exitCode=1;});
