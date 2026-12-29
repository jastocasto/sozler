'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {translateDetailed,translateSelection,translateParts,spelling}=await import('../dist/translator/engine.js');
 const {matchResult}=await import('../dist/translator/match-results.js');
 const {POST}=await import('../api/translate.mjs');
 const batch=[
  ['Hesabı bərabərləşdirdik!','We tied the game!'],
  ['Oyun heç-heçə bitdi.','The game ended in a draw.'],
  ['Oyun 0:0 hesabı ilə başa çatdı.','The game ended 0–0.'],
  ['İki qol fərqi ilə qalib gəldilər.','They won by two goals.'],
  ['Bir xal geridə idim.','I was behind by one point.'],
  ['Dünən 11:8 hesabı ilə uduzduq.','We lost 11–8 yesterday.'],
  ['9:9 hesabı ilə heç-heçə etdik.','We drew 9–9.'],
  ['7:4 hesabı ilə öndəyik.','We are ahead 7–4.']
 ];
 for(const [k,source] of ['az','en'].entries()){
  const inputs=batch.map(r=>r[k]),outputs=batch.map(r=>r[1-k]);
  // The standalone dictionary also has a reviewed equivalent for this sentence.
  if(source==='en')inputs[1]='The match ended in a draw.';
  assert.deepEqual(await translateParts(inputs,source),outputs);
  const paragraph=s=>s.slice(0,3).join('  ')+'\n\n'+s.slice(3).join(' ');
  const text=paragraph(inputs);
  const result=await translateDetailed(text,source);
  assert.equal(result.text,paragraph(outputs));
  assert.equal(result.complete,true);
  const request=new Request('https://example.test/api/translate',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text,source})});
  assert.equal((await (await POST(request)).json()).text,paragraph(outputs));
 }
 assert.equal(await translateSelection(batch[0][0],{before:'İki qol vurdular. ',after:' Oyun davam etdi.'}),batch[0][1]);
 for(const [en,az] of [
  ['How many points are we ahead?','Neçə xal öndəyik?'],
  ['How many goals were they behind?','Neçə qol geridə idilər?'],
  ['How many points did you win by?','Neçə xal fərqi ilə qalib gəldin?'],
  ['How many goals did I lose by?','Neçə qol fərqi ilə uduzdum?']
 ]){
  assert.equal((await translateDetailed(en,'en')).text,az);
  assert.equal((await translateDetailed(az,'az')).text,en);
 }
 assert.equal((await translateDetailed('Nece xal ferqle uduzduq?','az')).text,'How many points did we lose by?');
 assert.equal(matchResult('How many points did you win','en','?'),undefined);
 assert.equal(matchResult('Hesabı kim ödədi','az','?'),undefined);
 assert.equal(await spelling('Dunen biz uch xal ferqi ile qalib geldik. Hesabi beraberlewdirdim!','az'),
  'Dünən biz üç xal fərqi ilə qalib gəldik. Hesabı bərabərləşdirdim!');
 for(const text of ['We lost 12 tickets','I won 50 points','They left at 7:30','8:15','She is up at 7:35',
  'We are down to two points','I lost by a mile','I lost 2-2','They drew 1-2','We tied the rope','We won by zero goals',
  'We lost 9:07','The game ended after 3 hours','They are up to 8','We won 4-2 but lost yesterday'])
  assert.equal(matchResult(text,'en','.'),undefined,text);
 for(const text of ['Hesabı ödədik','Mən qalib gəldik','Üç xal qazandıq','İki top aldım','Saat 8:12','Onlar 3:3 hesabı ilə uduzdular',
  'Kredit hesabı','Oyun gec bitdi','Dünən iki xal öndəyik','Mən iki xal geridəyik'])
  assert.equal(matchResult(text,'az','.'),undefined,text);
 let checked=0;
 for(const actor of ['I','You','We','They'])for(const n of ['one','four','thirteen','twenty-seven','42','108']){
  for(const unit of ['point','goal']){
   const margin=n+' '+unit+(n==='one'?'':'s');
   for(const verb of ['lost','won',actor==='I'?'am behind':'are behind',actor==='I'?'was ahead':'were ahead']){
    const src=actor+' '+verb+' by '+margin;
    const target=matchResult(src,'en','').az;
    assert.equal(matchResult(target,'az','').en,src,target);
    checked++;
   }
  }
 }
 for(const [text,expected] of [['Bir xal geridəsiniz','You are behind by one point'],['Bir xal öndə idi','They were ahead by one point'],
  ['Biz üç top fərqi ilə qalib gəldik','We won by three goals']])assert.equal(matchResult(text,'az','').en,expected);
 console.log('Passed match reports, keyboard spellings, selections, API, paragraphs, controls and',checked,'two-way margins.');
})().catch(e=>{console.error(e);process.exitCode=1});
