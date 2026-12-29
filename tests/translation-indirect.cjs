'use strict';
const assert=require('node:assert/strict');
const {reports}=require('../scripts/evaluate_translation_reports.cjs');
(async()=>{
 const {indirect}=await import('../dist/translator/indirect.js');
 const {speechTurns}=await import('../dist/translator/direct-speech.js');
 const engine=await import('../dist/translator/engine.js');
 const rules=await import('../dist/translator/rule-engine.js');
 for(const [src,items] of Object.entries(reports))for(const [input,...checks] of items){
  for(const api of [engine,rules]){
   const result=await api.translateDetailed(input,src);
   assert.ok(result.complete,input+' '+result.text);
   for(const re of checks)assert.match(result.text,re,input+' '+result.text);
  }
 }

 // Explicit paradigms, independent of the generator the app uses.
 const people=[
  ['mən','I','dedim','demədim','dedin','gələcəyəm','gəlməyəcəyəm','mənim','gələcəyimi','gəlməyəcəyimi'],
  ['sən','you','dedin','demədin','dedi','gələcəksən','gəlməyəcəksən','sənin','gələcəyini','gəlməyəcəyini'],
  ['o','they','dedi','demədi','dedik','gələcək','gəlməyəcək','onun','gələcəyini','gəlməyəcəyini'],
  ['biz','we','dedik','demədik','dediniz','gələcəyik','gəlməyəcəyik','bizim','gələcəyimizi','gəlməyəcəyimizi'],
  ['siz','you','dediniz','demədiniz','dedilər','gələcəksiniz','gəlməyəcəksiniz','sizin','gələcəyinizi','gəlməyəcəyinizi'],
  ['onlar','they','dedilər','demədilər','dedim','gələcəklər','gəlməyəcəklər','onların','gələcəklərini','gəlməyəcəklərini'],
  ['Aysel','Aysel','dedi','demədi','dedin','gələcək','gəlməyəcək','Ayselin','gələcəyini','gəlməyəcəyini']
 ];
 let count=0;
 for(const [speaker,who,yes,no,wrong] of people)for(const [actor,they,,,,come,absent,gen,coming,missing] of people){
  for(const negative of [false,true])for(const denied of [false,true]){
   const verb=denied?no:yes;
   const prefix=who[0].toUpperCase()+who.slice(1)+(denied?" didn't say":" said");
   const answer=prefix+' that '+they+' would '+(negative?'not ':'')+'come tomorrow.';
   for(const input of [
    speaker+' '+verb+' ki, '+actor+' sabah '+(negative?absent:come)+'.',
    speaker+' '+gen+' sabah '+(negative?missing:coming)+' '+verb+'.'
   ]){
    assert.equal(indirect(input,'az')?.en,answer,input);
    count++;
   }
  }
  assert.equal(indirect(speaker+' '+wrong+' ki, '+actor+' '+come+'.','az'),undefined);
 }
 for(const [input,expected] of [
  ['Men sene dedim ki, sabah gelecem.', 'I told you that I would come tomorrow.'],
  ['Sənə dedim ki, sabah zəng eliyəcəm.', 'I told you that I would call tomorrow.'],
  ['Deyirəm ki, sabah gəlmiyəcəm.', 'I say that I will not come tomorrow.'],
  ['Dedilər ki, sabah qayıdacam.', 'They said that I would come back tomorrow.'],
  ['Leyla mənə Muradın sabah gələcəyini dedi.', 'Leyla told me that Murad would come tomorrow.'],
  ['Mənə kömək edəcəyinizi dediniz.', 'You said that you would help me.'],
  ['Bizim gedib-getməyəcəyimizi bilirsən?', 'Do you know whether we will go?'],
  ['Sənin bizə zəng edib-etməyəcəyini bilmirdik.', "We didn't know whether you would call us."]
 ])assert.equal(indirect(input,'az')?.en,expected,input);
 for(const [typed,corrected,answer] of [
  ['Leyla mene Muradin sabah geleceyini dedi.','Leyla mənə Muradın sabah gələcəyini dedi.',
   'Leyla told me that Murad would come tomorrow.'],
  ['Sevdanin sabah gelmeyeceyini bilirdim.','Sevdanın sabah gəlməyəcəyini bilirdim.',
   'I knew that Sevda would not come tomorrow.'],
  ['Men sene dedim ki, sabah zeng eliyecem.','Mən sənə dedim ki, sabah zəng edəcəyəm.',
   'I told you that I would call tomorrow.']
 ]){
  assert.equal(indirect(typed,'az')?.en,answer,typed);
  assert.equal(await engine.spelling(typed,'az'),corrected,typed);
  assert.equal(await engine.translate(typed,'az'),answer,typed);
 }
 for(const wrong of ['Muradun','Muradim','Muradoin','Murradin','Turalen','Leylanin','Aydanin'])
  assert.equal(indirect(wrong+' sabah gələcəyini bilirdim.','az'),undefined,wrong);
 for(const s of ['I know who you are.',"I didn't say that he would come if it snowed.",
  'You told me to come.', 'She said goodbye.', 'Do they said we will go?',
  'They said we would come and she would stay.', 'I know that she were happy.',
  'I think he would help us.', 'I know whether he will not come.', 'She tell me I will wait.',
  'You told me “I can wait.”', 'He said he would come. We will wait.'])
  assert.equal(indirect(s,'en'),undefined,s);
 for(const s of ['O dedi ki, gəl.', 'Sənə dedim ki, gözlə.', 'Sən dedim ki, gələcəksən.',
  'Mənə dedi ki, “Sabah gələcəyəm.”', 'Gələcəyini dedilər.', 'Gəlməyəcəyini bilirəm.',
  'Gəlib-gəlməyəcəyini bilmirəm.', 'Murad dünən dediniz ki, gələcəm.',
  'Bizə dedilər ki, sabah gələcəyik, amma gəlmədilər.', 'Hava yaxşı olsa, gələcəyini dedi.'])
  assert.equal(indirect(s,'az'),undefined,s);

 const turns=[
  ['az','Leyla Əliyeva mənə dedi: “Sənə 76 manat borc verdim.”  Murad soruşdu: “Saat neçədir?”',
   'Leyla Əliyeva told me, “I lent you 76 manats.”  Murad asked, “What time is it?”'],
  ['az','“Saat neçədir?” – soruşdu müəllim. “Salam!” – deyə Leyla mənə cavab verdi.',
   'The teacher asked, “What time is it?” Leyla replied to me, “Hello!”'],
  ['en','Leyla Əliyeva said, “I will come tomorrow.” Aysel replied, “Thanks.”',
   'Leyla Əliyeva dedi: “Mən sabah gələcəyəm.” Aysel cavab verdi: “Çox sağ ol.”']
 ];
 for(const [src,input,output] of turns){
  const group=speechTurns(input,src);
  assert.equal(group.length,2);
  assert.equal(group.join(''),input);
  for(const api of [engine,rules]){
   assert.equal(await api.translate(input,src),output,input);
   assert.deepEqual(await api.translateParts([input],src),[output]);
  }
  if(src==='az')assert.equal(await engine.translateSelection(input,{before:'',after:''}),output);
  assert.equal(await engine.translate(input,src,undefined,undefined,s=>s===input?'Checked.':null),'Checked.');
 }
 for(const s of ['She said, “Hi.” I have a book called “Home.”','I said, “Hello.” She said, “Wait.',
  'She said, “Hi. I said, “Go.”','“Can you,” he said, “help me?”','She said “one” or “two”.'])
  assert.deepEqual(speechTurns(s,'en'),[s]);
 const unresolved=await engine.translateDetailed('Leyla dedi: “Xqzzxq...” Aysel soruşdu: “Saat neçədir?”','az');
 assert.equal(unresolved.complete,false);
 assert.ok(unresolved.unresolved.length);
 assert.ok(unresolved.text.endsWith('Aysel asked, “What time is it?”'));
 console.log(count+' speaker and subject combinations, reports, questions and multi-speaker dialogue passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
