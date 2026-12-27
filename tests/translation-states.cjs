'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {translateDetailed,translateParts,translateSelection,spelling}=await import('../dist/translator/engine.js');
 const {restoreMeasurements}=await import('../dist/translator/measurements.js');
 const {clarify,restoreTerms}=await import('../dist/translator/context.js');
 const {read}=globalThis.SozStateReadings;
 const {search}=globalThis.SozReadingMatches;
 const {POST}=await import('../api/translate.mjs');
 const cases=[
  ['az','Vaxtımız bitir.','We are running out of time.','bitmək'],
  ['az','Ürəyim bulanır.','I feel nauseous.','ürəyi bulanmaq'],
  ['az','Səsim batdı.','I lost my voice.','batmaq'],
  ['az','Mənim suyum qurtarmadı.','I did not run out of water.','qurtarmaq'],
  ['az','Suyumuz qurtardımı?','Did we run out of water?','qurtarmaq'],
  ['az','Zəlzələdən sonra iki köhnə bina uçdu.','Two old buildings collapsed after the earthquake.','uçmaq'],
  ['az','Səhər məktəbin tavanı uçmuşdu.','The ceiling of the school had collapsed in the morning.','uçmaq'],
  ['az','Dünən qazımız kəsildi.','Our gas was cut off yesterday.','kəsilmək'],
  ['az','Bu səhər işıqlar söndü.','The lights went out this morning.','sönmək'],
  ['az','Batareyam bitəcək.','My battery will die.','bitmək'],
  ['az','Onun başı gicəlləndi.','They felt dizzy.','gicəllənmək'],
  ['az','Atam qırx yaşlarındadır.','My father is around 40.','yaş'],
  ['az','Atam qırxlı yaşlarındadır.','My father is in his forties.','yaş'],
  ['en','Did you run out of time?','Vaxtın bitdi?','bitmək'],
  ['en','Have we already run out of bread?','Çörəyimiz artıq bitib?','bitmək'],
  ['en',"I won't have enough money.",'Pulum çatmayacaq.','çatmaq'],
  ['en','Our house didn’t collapse.','Evimiz uçmadı.','uçmaq'],
  ['en','I failed the test.','Testdən kəsildim.','kəsilmək'],
  ['en','My neck hurts.','Boynum ağrıyır.','ağrımaq'],
  ['en','Has she lost her voice?','Onun səsi batıb?','batmaq'],
  ['en','We are in our forties.','Biz qırxlı yaşlarımızdayıq.','yaş'],
  ['en','She was in her mid-50s.','O, əlli yaşlarının ortalarındaydı.','yaş']
 ];
 for(const [source,text,expected,word] of cases){
  const translated=await translateDetailed(text,source);
  assert.equal(translated.text,expected,text);
  assert.equal(translated.complete,true,text);
  assert.equal(search(text)?.word,word,'Kainat '+text);
  const request=new Request('https://example.test/api/translate',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text,source})});
  const response=await (await POST(request)).json();
  assert.equal(response.text,expected,text+' via API');
 }
 const part=cases.slice(0,3);
 assert.deepEqual(await translateParts(part.map(r=>r[1]),'az'),part.map(r=>r[2]));
 assert.equal((await translateDetailed(part.map(r=>r[1]).join(' '),'az')).text,part.map(r=>r[2]).join(' '));
 assert.equal(await translateSelection(part[0][1],{before:'Bax. ',after:' Tez ol.'}),part[0][2]);
 for(const [typed,correct] of [
  ['Dunen bawim gicellendi.','Dünən başım gicəlləndi.'],
  ['Ureyim bulanir.','Ürəyim bulanır.'],
  ['Vaxtim catmir.','Vaxtım çatmır.'],
  ['Menim suyum qurtardi.','Mənim suyum qurtardı.']
 ])assert.equal(await spelling(typed,'az'),correct);
 let checks=0;
 for(const [owner,subject] of [['my','I'],['your','you'],['our','we'],['their','they']]){
  for(const resource of ['water','milk','bread','gas','money','time','patience','energy','fuel','coffee','food','tea']){
   for(const form of ['ran out of','did not run out of','will run out of','will not run out of','have run out of','had run out of']){
    const input=subject+' '+form+' '+resource+'.';
    const az=read(input,'en')?.az;
    assert.ok(az,input);
    assert.equal(read(az,'az')?.en.toLowerCase(),input.toLowerCase(),az);
    checks++;
   }
  }
  for(const body of ['head','shoulder','knee','wrist','throat','neck','ear','back']){
   const input=owner+' '+body+' hurts.';
   const az=read(input,'en')?.az;
   assert.ok(az,input);
   assert.equal(read(az,'az')?.en.toLowerCase(),input,az);
   checks++;
  }
 }
 for(const n of [20,30,40,50,60,70,80,90])for(const band of ['','early ','mid-','late ']){
  for(const [subject,poss] of [['I was','my'],['my mother is','her'],['we are','our'],['they were','their']]){
   const text=subject+' in '+poss+' '+band+n+'s.';
   const az=read(text,'en')?.az;
   assert.ok(az,text);
   const en=read(az,'az')?.en;
   assert.ok(en,az);
   assert.equal(read(en,'en')?.az,az,en);
   checks++;
  }
 }
 for(const text of ['Quş damdan uçdu.','Kəpənək evə uçdu.','Təyyarə binanın üstündən uçdu.',
  'Dağdan daş uçdu.','Telefonum döndü.','Telefonum yavaş-yavaş dondu.','İşdən kəsildim.',
  'Suyumuz qurtardı, amma südümüz var.','Bu gün pulum çatmır və vaxtım yoxdur.',
  'Körpü uçdu? Ev uçdu?','O, 90-cı illərdə işləyirdi.','Evin damı küləkdən uçdu.'])
  assert.equal(read(text,'az'),undefined,text);
 for(const text of ['I ran out of the house.','The plan collapsed.','The plane flew over the house.',
  'We fell out of touch.','Did we run out of time or money?','My head hurts when I turn it.',
  'I lost your voice message.','In the 90s she ran a company.','She is in his thirties.',
  'The power went out, but only for a second.','The temperature fell in the 1990s.'])
  assert.equal(read(text,'en'),undefined,text);
 assert.match(clarify('Eşitdim ki, qüllə artıq uçmuşdu.','az'),/artıq çökmüşdü/u);
 for(const sentence of ['Quş damdan uçdu.','Təyyarə evin üstündən uçdu.','Külək əsəndə dam uçdu.','https://example.org/bina uçdu.'])
  assert.equal(clarify(sentence,'az'),sentence);
 for(const sentence of ['Temperatures in the 1990s were high.','Temperatures in the 90s were higher than in the 80s.',
  'The temperature dropped by 5 degrees.','In the 90s we lived in London.','My test scores were in the high 90s.'])
  assert.equal(clarify(sentence,'en'),sentence);
 assert.match(clarify('Temperatures will reach the high 80s this weekend.','en'),/87–89 degrees/u);
 assert.match(clarify('Temperatures in the 90s are expected tomorrow.','en'),/90–99 degrees/u);
 assert.match(clarify('Temperatures were in the 90s.','en'),/90–99 degrees/u);
 assert.equal(restoreMeasurements('A hot day with temperatures in the 80s.','80-89 dərəcə isti olan isti bir gün.','en'),
  '80-89 dərəcə olan isti bir gün.');
 assert.equal(restoreTerms('Reporter Aysel Murad said, “It is hot.', 'Müxbir Aysel Murad, “İstidir.', 'en'),
  'Müxbir Aysel Murad dedi: “İstidir.');
 assert.equal(restoreTerms('Ali Hasan soruşdu: “Niyə?”','Ali Hasan: “Why?”','az'),
  'Ali Hasan asked, “Why?”');
 for(const [input,out] of [
  ['Emma Davis said, “Wait.”','Emma Davis dedi: “Gözlə.”'],
  ['Emma Davis said, “Wait.”','Emma Clark, “Gözlə.”'],
  ['Emma Davis never said, “Wait.”','Emma Davis, “Gözlə.”'],
  ['Emma Davis said, “Wait.”','Emma Davis, “Gözlə,” dedi.'],
  ['Emma Davis said, “Wait.”','Emma Davis, “Gözlə.” “Niyə?”'],
  ['Emma Davis, “Wait.”','Emma Davis, “Gözlə.”']
 ])assert.equal(restoreTerms(input,out,'en'),out,input);
 console.log('PASS',cases.length,'shared translations and Kainat checks,',checks,'possession, tense and age combinations, spelling, clause and temperature controls');
})().catch(e=>{console.error(e);process.exitCode=1;});
