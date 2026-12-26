'use strict';
const assert=require('node:assert/strict');

(async()=>{
 const {translateDetailed,translateSelection,spelling}=await import('../dist/translator/engine.js');
 const {restoreTerms}=await import('../dist/translator/context.js');
 const {transfer}=await import('../dist/translator/transfer.js');
 const {obligationReading}=globalThis.SozObligationReadings;
 const {POST}=await import('../api/translate.mjs');
 const pairs=[
  ["You don't have to come today.",'Bu gün gəlməyə məcbur deyilsən.'],
  ["You shouldn't come today.",'Bu gün gəlməməlisən.'],
  ['You must not come today.','Bu gün qətiyyən gəlməməlisən.'],
  ["I don't have to go to work tomorrow.",'Sabah işə getməyə məcbur deyiləm.'],
  ["We don't need to hurry.",'Tələsməyimizə ehtiyac yoxdur.'],
  ["They don't have to work tomorrow.",'Sabah işləməyə məcbur deyillər.'],
  ["We shouldn't wait for them.",'Onları gözləməməliyik.'],
  ["You shouldn't call me tomorrow.",'Sabah mənə zəng etməməlisən.'],
  ['You must not call me tomorrow.','Sabah qətiyyən mənə zəng etməməlisən.'],
  ["We don't have to leave now.",'İndi çıxmağa məcbur deyilik.'],
  ["I don't need to go now.",'İndi getməyimə ehtiyac yoxdur.'],
  ["You don't have to wait for me.",'Məni gözləməyə məcbur deyilsən.'],
  ["I shouldn't be late.",'Gecikməməliyəm.']
 ];
 const cases=pairs.flatMap(([en,az])=>[['en',en,az],['az',az,en]]);
 cases.push(['az','Biz sabah getməyə məcbur deyilik.',"We don't have to go tomorrow."],
  ['az','Hər dəfə bunu etmək məcburiyyətində deyilsən.',"You don't have to do this every time."],
  ['az','Siz bu gün gəlməməlisiniz.',"You shouldn't come today."],
  ['en','You mustn’t go there alone.','Qətiyyən oraya tək getməməlisən.'],
  ['en','We needn’t hurry.','Tələsməyimizə ehtiyac yoxdur.'],
  ['en','He does not have to pay.','Ödəməyə məcbur deyil.'],
  ['en',"You don't need to do that every time.",'Hər dəfə onu etməyinə ehtiyac yoxdur.']);
 for(const [source,text,expected] of cases){
  const result=await translateDetailed(text,source);
  assert.equal(result.text,expected,text);
  assert.ok(result.complete,text);
  const request=new Request('https://example.test/api/translate',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text,source})});
  const response=await (await POST(request)).json();
  assert.equal(response.text,expected,text);
  assert.equal(response.complete,true,text);
 }
 assert.equal(await translateSelection(pairs[2][1],{before:'O dedi. ',after:' Bunu bil.'}),pairs[2][0]);
 assert.equal(await spelling('Bu gun qetiyyen gelmemelisen.','az'),pairs[2][1]);
 assert.equal(globalThis.SozReadingMatches.search(pairs[8][1])?.word,'zəng etmək');
 const paragraph=pairs.slice(0,3);
 for(const i of [0,1]){
  const source=paragraph.map(r=>r[i]).join(' ');
  assert.equal((await translateDetailed(source,i?'az':'en')).text,paragraph.map(r=>r[1-i]).join(' '));
 }
 for(const [lang,text] of [
  ['az','Siz gəlməməlisən.'],['az','Sən indi gəlməyə məcbur deyiləm.'],
  ['az','Gəlməməyinə ehtiyac yoxdur.'],['az','Sabah nəsə etməyə məcbur deyilsən.'],
  ['en',"You don't have to come, but you can."],['en',"He don't have to wait."],
  ['en',"You must not have heard me."],['en','I should not only come today.'],
  ['en','You need to come today.'],['en','You must not be hungry.']
 ])assert.equal(obligationReading(text,lang),undefined,text);

 // Open complements in the neural path and offline grammatical fallback.
 const wrong='Bu dərmanı qəbul etmək lazım deyil.';
 assert.equal(restoreTerms("You shouldn't take this medicine.",wrong,'en'),'Bu dərmanı qəbul etməməlisən.');
 assert.equal(restoreTerms("You mustn't take this medicine.",wrong,'en'),'Bu dərmanı qəbul etmək olmaz.');
 for(const source of ["You don't have to take this medicine.",'You must not have seen this medicine.',
  'You must not only take this medicine.','You must not take this medicine if you feel dizzy.'])
  assert.equal(restoreTerms(source,wrong,'en'),wrong,source);
 assert.equal(transfer("I don't have to read this book",'en'),'Mən bu kitabı oxumağa məcbur deyiləm');
 assert.equal(transfer("I didn't have to bring the book",'en'),'Mən kitabı gətirməyə məcbur deyildim');
 assert.equal(transfer("I don't need to send the letter",'en'),'Mən məktubu göndərməyə məcbur deyiləm');
 assert.equal(transfer('I should not write a letter','en'),'Mən bir məktub yazmamalıyam');
 assert.equal(transfer('Give me that book','en'),'Mənə o kitabı verin');
 assert.equal(transfer('Read her a book','en'),'Ona bir kitab oxuyun');
 assert.equal(transfer('Write her address','en'),'Onun ünvanını yazın');
 console.log('PASS',cases.length,'modal readings in both paths, negative scope, fallback objects and interaction checks.');
})().catch(e=>{console.error(e);process.exitCode=1});
