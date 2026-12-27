'use strict';
const assert=require('node:assert/strict');
const examples=require('../scripts/evaluate_translation_reasons.cjs');

(async()=>{
 const {reasonReading}=await import('../dist/translator/reasons.js');
 const {journeyDestinations}=await import('../dist/translator/journeys.js');
 const engine=await import('../dist/translator/engine.js');
 const rules=await import('../dist/translator/rule-engine.js');
 const az=s=>reasonReading(s,'az')?.en,en=s=>reasonReading(s,'en')?.az;
 for(const [lang,rows] of Object.entries(examples)){
  for(const [input,...checks] of rows){
   const answer=lang==='az'?az(input):en(input);
   assert.ok(answer&&checks.every(re=>re.test(answer)),input+' → '+answer);
   for(const api of [engine,rules]){
    const r=await api.translateDetailed(input,lang);
    assert.ok(r.complete&&checks.every(re=>re.test(r.text)),input+' → '+r.text);
   }
  }
 }
 const pairs=[
  ["We left because you didn't come.",'Sən gəlmədiyin üçün biz getdik.'],
  ["They didn't come because I was late.",'Mən gecikdiyim üçün onlar gəlmədilər.'],
  ["I didn't call because you were busy.",'Sən məşğul olduğun üçün mən zəng etmədim.'],
  ["We had to go to work because you didn't have time.",'Sənin vaxtın olmadığı üçün biz işə getməli olduq.'],
  ["I'm sorry I waited for you.",'Səni gözlədiyim üçün üzr istəyirəm.'],
  ["I'm sorry I kept you waiting.",'Səni gözlətdiyim üçün üzr istəyirəm.'],
  ["We're sorry we couldn't help you.",'Sənə kömək edə bilmədiyimiz üçün üzr istəyirik.'],
  ['I came to see you.','Səni görmək üçün gəldim.'],
  ['I went to the shop to buy bread.','Çörək almaq üçün mağazaya getdim.'],
  ['I went home in order not to bother you.','Səni narahat etməmək üçün evə getdim.'],
  ['We went to the library to read a book.','Kitab oxumaq üçün kitabxanaya getdik.']
 ];
 for(const [english,standard] of pairs){
  assert.equal(en(english),standard,english);
  assert.equal(az(standard),english,standard);
 }
 assert.equal(az('Sən gəldiyinə görə getdim.'),'I left because you came.');
 assert.equal(az('Sən gəlmədiyin üçün getdim.'),"I left because you didn't come.");
 assert.equal(az('Gəldiyinə görə sağ ol.'),'Thank you for coming.');
 assert.equal(az('Gəldiyinizə görə çox sağ olun.'),'Thank you so much for coming.');
 assert.equal(az('Məni gözlətdiyin üçün getdim.'),'I left because you kept me waiting.');
 assert.equal(az('Məni gözlədiyin üçün getdim.'),'I left because you waited for me.');
 assert.equal(en('We went to the library in order to read a book.'),pairs.at(-1)[1]);
 assert.equal(en("Because you didn't come, we left."),pairs[0][1]);
 for(const [input,answer] of [
  ['Yağış yağırdı, ona görə də məşqə gedə bilmədik.',"It was raining, so we couldn't go to practice."],
  ['Mesqe gede bilmedik cunki yagis yagirdi.',"We couldn't go to practice because it was raining."],
  ['Sən gəlmədin, ona görə biz getdik.',"You didn't come, so we left."],
  ['Gecikdim, çünki avtobusu qaçırdım.','I was late because I missed the bus.'],
  ['Vaxtım yox idi, ona görə də zəng edə bilmədim.',"I didn't have time, so I couldn't call."],
  ['Xəstə idim, ona görə də işə getmədim.',"I was sick, so I didn't go to work."],
  ['O, xəstə olduğu üçün mən evdə qaldım.','I stayed home because they were sick.'],
  ['Ona kömək etmək üçün gəldim.','I came to help them.']
 ]){
  assert.equal(az(input),answer,input);
  assert.equal(await engine.translate(input,'az'),answer,input);
 }
 for(const [input,answer] of [
  ['I was late, so I took a taxi.','Gecikdiyim üçün taksiyə mindim.'],
  ['It was snowing, so we stayed home.','Qar yağırdı, ona görə də evdə qaldıq.'],
  ['The road was closed, so I turned back.','Yol bağlı idi, ona görə də geri qayıtdım.'],
  ['It was raining so we stayed home.','Yağış yağdığı üçün evdə qaldıq.'],
  ["I'm sorry I couldn't help her.",'Ona kömək edə bilmədiyim üçün üzr istəyirəm.'],
  ['I came to see him.','Onu görmək üçün gəldim.'],
  ['I stayed home because she was sick.','O, xəstə olduğu üçün mən evdə qaldım.']
 ]){
  assert.equal(en(input),answer,input);
  assert.equal(await engine.translate(input,'en'),answer,input);
 }
 let trips=0;
 for(const [,destination] of journeyDestinations()){
  for(const actor of ['I','We','They']){
   for(const phrase of ['went',"didn't go","couldn't go",'had to go']){
    const input=actor+' '+phrase+' '+destination+' because it was raining.';
    const answer=en(input);
    assert.ok(answer,input);
    assert.equal(az(answer),input,answer);
    trips++;
   }
  }
 }
 // Don't guess who was responsible, discard another clause or treat a
 // shared-subject purpose as a completed event.
 for(const s of ['Gəldiyinə görə getdim.','Gəlmədiyinə görə gözlədik.',
  'Sən gəldiyim üçün getdim.','Sən gəldiyin üçün biz getdim.','Gəldiyiniz üçün sağ ol.',
  'Gəldiyin üçün sağ olun.','Oxumaq üçün.', 'Səni görmək üçün üzr istəyirəm.',
  'Gəldiyin üçün getdim?','Mən sənə kömək etmək üçün gəldik.', 'Gəldiyin üçün getdim, amma qayıtdım.'])
  assert.equal(az(s),undefined,s);
 for(const s of ['I went to work.','Thank you for being a friend.',"I'm sorry you waited.",
  'I came to see you and talk about this.', 'I left because you came and I got tired.',
  'I came because you went?', 'She left because he was late.', "We went because you didn't."])
  assert.equal(en(s),undefined,s);
 const typed='Yagis yagdigi ucun mesqe gede bilmedik.',translation="We couldn't go to practice because it was raining.";
 assert.equal(await engine.spelling(typed,'az'),'Yağış yağdığı üçün məşqə gedə bilmədik.');
 assert.equal(await engine.translateSelection(typed,{before:'Salam. ',after:' Sağ ol.'}),translation);
 assert.deepEqual(await engine.translateParts([typed,pairs[5][1]],'az'),[translation,pairs[5][0]]);
 assert.equal(await engine.translate(typed+'\n'+pairs[5][1],'az'),translation+'\n'+pairs[5][0]);
 console.log('Reason, purpose, roles, spelling, offline, reader and '+trips+' route round trips passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
