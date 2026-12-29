'use strict';
const assert=require('node:assert/strict');
const {clauses}=require('../scripts/evaluate_translation_clauses.cjs');
(async()=>{
 const {translateDetailed,translateParts,translateSelection}=await import('../dist/translator/engine.js');
 const {readMessage}=await import('../dist/translator/everyday.js');
 const {spelling}=await import('../dist/translator/text-normalization.js');
 let count=0;
 for(const [lang,rows] of Object.entries(clauses)){
  for(const [input,...checks] of rows){
   const row=readMessage(input,lang);
   // This direct imperative has ambiguous person agreement. Leave it
   // to full-sentence translation and check that path in Chromium.
   if(input.startsWith('Mənə dedin ki, gözlə,')){
    assert.equal(row,undefined);
    continue;
   }
   assert.equal(row?.completeClause,true,input);
   const answer=row[lang==='az'?'en':'az'];
   for(const test of checks)assert.match(answer,test,input+' → '+answer);
   assert.equal((await translateDetailed(input,lang)).text,answer);
   count++;
  }
 }
 assert.equal(count,29);
 const facts=[
  ['Sənə 30 manat borc verdim','I lent you 30 manats'],
  ['Səndən 8 manat borc aldım','I borrowed 8 manats from you'],
  ['Aysel mənə 61 manat qaytardı','Aysel paid me back 61 manats'],
  ['Məşqçi məndən gözləməyimi xahiş etdi','The coach asked me to wait'],
  ['Mən sənə dedim ki, getmə','I told you not to go'],
  ['İki xal geridə idik','We were behind by two points'],
  ['13:9 hesabı ilə qalib gəldik','We won 13–9']
 ];
 const mid=(s,lang)=>s.replace(/^(?!Aysel|I )\p{Lu}/u,c=>c.toLocaleLowerCase(lang));
 let pairs=0;
 for(const [leftAz,leftEn] of facts)for(const [rightAz,rightEn] of facts){
  if(leftAz===rightAz)continue;
  for(const [joinAz,joinEn] of [[' və ',' and '],[', amma ',', but '],[', çünki ',' because '],[', ona görə də ',', so ']]){
   const az=leftAz+joinAz+mid(rightAz,'az')+'.';
   const en=leftEn+joinEn+mid(rightEn,'en')+'.';
   assert.equal(readMessage(az,'az')?.en,en,az);
   const expected=readMessage(leftEn,'en').az+joinAz+mid(readMessage(rightEn,'en').az,'az')+'.';
   assert.equal(readMessage(en,'en')?.az,expected,en);
   pairs++;
  }
 }
 assert.equal(pairs,168);
 assert.equal(readMessage('I am from Baku and I live in London.','en').az,'Bakıdanam və Londonda yaşayıram.');
 assert.equal(readMessage('I paid 14 manats for the taxi and I borrowed 40 manats from you.','en').az,
  'Taksiyə 14 manat ödədim və mən səndən 40 manat borc aldım.');
 assert.equal(readMessage('I told you to wait and did not tell you to go.','en').az,
  'Mən sənə dedim ki, gözlə və sənə demədim ki, get.');
 const input='Dunen bize 40 manat borc verdiler, amma bu gun onlara 15 manat qaytardiq.';
 const answer='They lent us 40 manats yesterday, but we paid them back 15 manats today.';
 assert.equal(await spelling(input,'az'),'Dünən bizə 40 manat borc verdilər, amma bu gün onlara 15 manat qaytardıq.');
 assert.equal(await translateSelection(input,{before:'Səhər. ',after:' Sonra.'}),answer);
 assert.deepEqual(await translateParts([input,'Sənə dedim ki, gözlə.'],'az'),[answer,'I told you to wait.']);
 assert.equal((await translateDetailed(input+'  '+input+'\n\n'+input,'az')).text,answer+'  '+answer+'\n\n'+answer);
 assert.equal((await translateDetailed(input,'az',undefined,()=> 'Reviewed.')).text,'Reviewed.');
 for(const s of ['I asked you to come and wait here.', 'I borrowed 40 manats and 6 euros from you.',
  'I asked you to go, but the rest is unclear.', 'I lent you 6 manats, but you paid me back 5 manats?',
  'I lent you 5 manats and he said “you paid me back 2 manats”.',
  'I told you to wait and tell me to go.', 'We won 4-2 and lost 4-3 but won 5-3.',
  'We were ahead by two points because won 13-9.'])assert.equal(readMessage(s,'en'),undefined,s);
 for(const s of ['Sənə 15 manat borc verdim, amma sonra nə oldu?', 'Sənə dedim ki, gəl və gözlə.',
  'Səndən getməyimi xahiş etdim və sənə 30 manat borc verdim.', 'Sənə 5 manat borc verdim, amma...',
  'Biz iki xal geridə idik, amma onlar qalib gəldik.'])assert.equal(readMessage(s,'az'),undefined,s);
 console.log('PASS linked requests, payments, results, 336 clause combinations, reader and spelling.');
})().catch(error=>{console.error(error);process.exitCode=1;});
