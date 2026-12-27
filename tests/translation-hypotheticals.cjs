'use strict';
const assert=require('node:assert/strict');
const examples=require('../scripts/evaluate_translation_hypotheticals.cjs');

(async()=>{
 const {hypothetical}=await import('../dist/translator/hypotheticals.js');
 const {journeyDestinations}=await import('../dist/translator/journeys.js');
 const engine=await import('../dist/translator/engine.js');
 const rules=await import('../dist/translator/rule-engine.js');
 const az=s=>hypothetical(s,'az')?.en,en=s=>hypothetical(s,'en')?.az;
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
  ['I wish I could come tomorrow.','Kaş sabah gələ biləydim.'],
  ["I wish I hadn't said that.",'Kaş bunu deməyəydim.'],
  ['I wish we could help them.','Kaş onlara kömək edə biləydik.'],
  ['I wish you were here too.','Kaş sən də burada olaydın.'],
  ['I should have let you know.','Sənə xəbər verməli idim.'],
  ["I shouldn't have called you.",'Sənə zəng etməməli idim.'],
  ["I didn't have to call you.",'Sənə zəng etməyə məcbur deyildim.'],
  ["If I were you, I wouldn't do that.",'Sənin yerində olsaydım, bunu etməzdim.'],
  ['If I had known, I would have helped you.','Bilsəydim, sənə kömək edərdim.'],
  ["If we had known, we wouldn't have gone to the airport.",'Bilsəydik, hava limanına getməzdik.'],
  ["If you had told me, I would have come.",'Mənə desəydin, mən gələrdim.'],
  ["If it hadn't rained, we would have gone to practice.",'Yağış yağmasaydı, məşqə gedərdik.']
 ];
 for(const [english,standard] of pairs){
  assert.equal(en(english),standard,english);
  assert.equal(az(standard),english,standard);
 }
 assert.equal(az('Sizi gözlətməməliydik.'),"We shouldn't have kept you waiting.");
 assert.equal(az('Kaş ki, siz də gələ bilsəydiniz!'),'I wish you could come too!');
 assert.equal(az('Kaş dünən gələ biləydiniz.'),'I wish you could have come yesterday.');
 assert.equal(az('Kaş o, mənə qulaq asaydı.'),'I wish they had listened to me.');
 assert.equal(az('Gərək biz sənə daha tez xəbər verəydik.'),'We should have let you know earlier.');
 assert.equal(az('Gərək biz sənə xəbər verəydik.'),'We should have let you know.');
 assert.equal(en("I’d have helped you if I’d known."),pairs[8][1]);
 assert.equal(en("If you’d told me, I’d have come."),pairs[10][1]);
 assert.equal(en('If it hadn’t rained, we’d have gone to training.'),pairs[11][1]);
 assert.equal(en("I wish I'd listened to you!"),'Kaş sənə qulaq asaydım!');
 let routes=0;
 for(const [where,destination] of journeyDestinations()){
  for(const [actor,ending] of [['I','m'],['we','k'],['you','n'],['they','lər']]){
   for(const [stem,participle,root] of [['go','gone','gedərdi'],['come','come','gələrdi']]){
    const input="If it hadn't rained, "+actor+' would have '+participle+' '+destination+'.';
    const standard='Yağış yağmasaydı, '+where+' '+root+ending+'.';
    assert.equal(en(input),standard,input);
    assert.equal(az(standard),input,standard);
    const wish='I wish '+actor+' could '+stem+' '+destination+'.';
    assert.equal(az(en(wish)),wish,wish);
    routes+=2;
   }
  }
 }
 for(const bad of ['Kaspi','Qaş sənəti.','Kaş o, burada olaydın.','Kaş sən də gəlsəydim.',
  'Kaş gedə biləydim, amma xəstəyəm.','Mən məktəbə getməli idik.',
  'Gərək o kitabı dünən görəydik.','Gərək gedəydik?','Sənə zəng edərdim.',
  'Bilsəydim, gəlməzdim, amma qaldım.','Mən bilsəydik, gələrdim.','Bilsəydim, getməli idim.'])
  assert.equal(az(bad),undefined,bad);
 for(const bad of ['I wish you luck.','I wish I could.','If I had known, I would have helped you and gone home.',
  'If I had known who called, I would have helped you.','If he had known, she would have come.',
  'I should have called you?','I should have called you. I should have waited.','We should go to practice.'])
  assert.equal(en(bad),undefined,bad);
 const typed='Yagis yagmasaydi, mesqe gederdik.';
 assert.equal(await engine.spelling(typed,'az'),pairs[11][1]);
 assert.equal(await engine.translateSelection(typed,{before:'Salam. ',after:' Sağ ol.'}),pairs[11][0]);
 assert.deepEqual(await engine.translateParts([typed,pairs[5][1]],'az'),[pairs[11][0],pairs[5][0]]);
 assert.equal(await engine.translate(typed+'\n'+pairs[5][1],'az'),pairs[11][0]+'\n'+pairs[5][0]);
 console.log('Wishes, obligations, hypotheticals, spelling, reader and '+routes+' travel round trips passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
