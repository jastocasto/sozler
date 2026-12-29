'use strict';
const assert=require('node:assert/strict');
const {cases,loans}=require('../scripts/evaluate_translation_requests.cjs');
(async()=>{
 const {translateDetailed,translateSelection,translateParts,spelling}=await import('../dist/translator/engine.js');
 const {requestReading}=await import('../dist/translator/requests.js');
 const {POST}=await import('../api/translate.mjs');
 // Exercise the public entry, without a model or online translator.
 for(const suite of [cases,loans])for(const [lang,items] of Object.entries(suite)){
  for(const [input,...checks] of items){
   const result=await translateDetailed(input,lang);
   assert.ok(result.complete,input);
   for(const re of checks)assert.match(result.text,re,input+' → '+result.text);
  }
 }
 const sentences=[
  ['Mən sənə dedim ki, pəncərəni açma.','I told you not to open the window.'],
  ['Mən sənə demədim ki, pəncərəni aç.','I did not tell you to open the window.'],
  ['Müəllim bizdən evdə qalmağımızı xahiş etdi.','The teacher asked us to stay home.'],
  ['Onlar məndən sənə zəng etməyimi xahiş etdilər.','They asked me to call you.']
 ];
 for(const [i,lang] of ['az','en'].entries()){
  const group=n=>sentences.map(pair=>pair[n]);
  const paragraph=n=>group(n).slice(0,2).join('  ')+'\n\n'+group(n).slice(2).join(' ');
  const text=paragraph(i),expected=paragraph(1-i);
  assert.deepEqual(await translateParts(group(i),lang),group(1-i));
  assert.equal((await translateDetailed(text,lang)).text,expected);
  const request=new Request('https://example.test/api/translate',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text,source:lang})});
  assert.equal((await (await POST(request)).json()).text,expected);
 }
 assert.equal(await translateSelection(sentences[0][0],{before:'Hava soyuqdur. ',after:' Külək əsir.'}),sentences[0][1]);
 assert.equal(await spelling('Menden gozlemeyimi xahish etdiler. Ona de ki, mene zeng etsin!','az'),
  'Məndən gözləməyimi xahiş etdilər. Ona de ki, mənə zəng etsin!');
 const read=(input,lang='az',end='.')=>requestReading(input,lang,end)?.[lang==='az'?'en':'az'];
 for(const [az,en] of [
  ['Həkim məndən gözləməmi xahiş etdi','The doctor asked me to wait'],
  ['Onlardan getməmələrini xahiş elədik','We asked them not to go'],
  ['Menden xahis etdi ki, ona komek edim','They asked me to help them'],
  ['Məşqçi bizə dedi ki, indi gedək','The coach told us to go now'],
  ['Atama de ki, vaxtında gəlsin','Tell my father to come on time'],
  ['Mənə zəng etməyi dedin','You told me to call'],
  ['Sizə dedik ki, bir az gözləyin','We told you to wait a bit'],
  ['Səndən sabah gəlməyini xahiş edəcəyik','We will ask you to come tomorrow']
 ])assert.equal(read(az),en+'.',az);
 assert.equal(read('Sənə dedilərmi ki, burada qal','az',''),'Did they tell you to stay here?');
 assert.equal(read('Did you ask them to come','en',''),'Sən onlardan gəlmələrini xahiş etdin?');
 assert.equal(read('I’ll ask him to wait outside','en'),'Mən ondan çöldə gözləməsini xahiş edəcəyəm.');
 assert.equal(read('I won’t tell you to leave','en'),'Mən sənə deməyəcəyəm ki, get.');
 assert.equal(read('Tell her to go to the airport','en'),'Ona de ki, hava limanına getsin.');
 // Avoid turning a statement, a quotation or a different listener into a command.
 for(const input of ['Mənə dedi ki, sabah gələcək','Ona dedi ki, mən evdəyəm','Bizdən gəlməyini xahiş etdim',
  'Səndən zəng etməyimi xahiş etdim','Ona de ki, gözlə','Mənə dedim ki, gözlə','Mənə dedilər ki, sabah gələcəksən',
  'Bizdən dedi ki, qapını bağlayaq','Mənə gəlməyimi xahiş etdi','Sənə dedim ki, “gözlə”','Məndən gəlməyimi xahiş etdi və getdi',
  'Mənə kömək et','Məndən bunu istəmədi','Xahiş edirəm, gözlə','Mənə gec gəldiyini dedilər'])
  assert.equal(read(input),undefined,input);
 for(const input of ['I asked you a question','He asked me if I could wait','She told me that he was late',
  'Did I told you to come','I will asked you to come','They is asking you to work','I did not told you to leave',
  'Please tell me what happened','I told you to call me or write','I told you to work out','Ask us to go next Tuesday',
  'Tell me to call @friend','I asked him for help','Did you ask to leave','They asked me to leave the book here'])
  assert.equal(read(input,'en'),undefined,input);
 assert.equal(read('Can you tell them to wait here','en','?'),'Onlara deyə bilərsən ki, burada gözləsinlər?');
 assert.equal(read('Could you ask the doctor to call me','en','?'),'Həkimdən mənə zəng etməsini xahiş edə bilərsiniz?');
 assert.equal(read('Ona deyə bilərsən ki, sabah gəlməsin','az','?'),'Can you tell them not to come tomorrow?');
 const {loanReading}=await import('../dist/translator/money-readings.js');
 const loan=(text,lang='az',end='')=>loanReading(text,lang,end)?.[lang==='az'?'en':'az'];
 for(const [az,en] of [
  ['Aysel Murada 50 manat borc verdi.','Aysel lent Murad 50 manats.'],
  ['Aysel Muraddan 50 manat borc aldı.','Aysel borrowed 50 manats from Murad.'],
  ['İlqar Nərminə 7 manat qaytardı.','İlqar paid Nərmin back 7 manats.'],
  ['Dünən Leyla mənə 3 manat borc verdi.','Leyla lent me 3 manats yesterday.'],
  ['Ayselə de ki, mənə zəng etsin.','Tell Aysel to call me.'],
  ['Tural Əlidən gəlməsini xahiş etdi.','Tural asked Əli to come.'],
  ['Leyla Rəşaddan sabah evə gəlməsini xahiş etdi.','Leyla asked Rəşad to come home tomorrow.']
 ]){
  assert.equal((await translateDetailed(az,'az')).text,en,az);
  assert.equal((await translateDetailed(en,'en')).text,az,en);
 }
 assert.equal(read('Zzzxxyy asked them to wait','en'),undefined);
 assert.equal(read('aySel asked them to wait','en'),undefined);
 assert.equal(loan('Aysel Murada 20 manat borc aldı'),undefined);
 for(const [az,en] of [
  ['Səndən 9 manat borc aldım','I borrowed 9 manats from you'],
  ['Sənə 9 manat borc verdim','I lent you 9 manats'],
  ['Mənə 10 manat borc ver','Lend me 10 manats'],
  ['Məndən 10 manat borc alma','Do not borrow 10 manats from me'],
  ['Onlara 10 manat qaytarın','Pay them back 10 manats'],
  ['Sizdən 12 manat borc ala bilərəmmi','Can I borrow 12 manats from you?'],
  ['Dunen mene on uch manat borc verdiniz','You lent me 13 manats yesterday'],
  ['Mənə 20 manat və əlli qəpik borc verdin','You lent me 20.50 manats'],
  ['Mənə 1 manat borc vermədin','You did not lend me 1 manat'],
  ['Səndən nə qədər borc aldım','How much did I borrow from you?']
 ])assert.equal(loan(az),en,az);
 assert.equal(loan('I lent him 1,250.50 manats','en'),'Mən ona 1250,50 manat borc verdim');
 assert.equal(loan("Don't borrow ten manats from me",'en'),'Məndən 10 manat borc alma');
 assert.equal(loan('Pay me back 15 manats','en'),'Mənə 15 manat qaytar');
 assert.equal(await spelling('Dunen mene on uch manat borc verdiniz. Menden beş manat borc aldiniz?','az'),
  'Dünən mənə on üç manat borc verdiniz. Məndən beş manat borc aldınız?');
 for(const text of ['Mən sənə 15 manat verdim','Sənə 20 manat borcum var','Sənə 25 manat borc aldım',
  'Məndən 5 manat borc verdin','Bizə 10 manat ödədilər','Ona borc verdik','Sənə 5 manat borc verib getdi',
  'Mənə 5 dollar borc verdi','Mənə 7,652 manat borc verdin','Mən ona 50 manat borc verdin','Mənə 50 manatlıq qaytardın',
  'Ona sənədləri qaytardım','Bizdən 10 manat borc aldım və qaytardım'])assert.equal(loan(text),undefined,text);
 for(const text of ['I borrowed 50 manats to you','I lent 50 manats from you','How much did I lend you 50 manats',
  'They borrowed the book from you','I paid you 7 manats','We owed them 100 manats','I gave them 35 manats',
  'She borrowed 4 dollars from me','He paid us back 35 manats and 10 euros','We lent you 2.001 manats',
  'I borrowed 50 manats from you last summer','They lent him 22 manats for the tickets','I did not lent you 22 manats'])
  assert.equal(loan(text,'en'),undefined,text);
 let loansChecked=0;
 for(const who of ['I','We','My father','They'])for(const recipient of ['you','the coach','the children']){
  for(const cash of ['1 manat','2.50 manats','250 manats'])for(const [paid,base] of [
   ['lent '+recipient+' '+cash,'lend '+recipient+' '+cash],
   ['borrowed '+cash+' from '+recipient,'borrow '+cash+' from '+recipient],
   ['paid '+recipient+' back '+cash,'pay '+recipient+' back '+cash]
  ]){
   for(const form of [paid,'did not '+base,'will '+base,'will not '+base]){
    const text=who+' '+form,az=loan(text,'en');
    assert.ok(az,text);
    assert.equal(loan(az),text,az);
    loansChecked++;
   }
  }
 }
 let count=0;
 for(const speaker of ['I','We','The coach','My mother','They'])for(const who of ['me','you','us','them','the teacher']){
  if(({I:'me',We:'us',They:'them'})[speaker]===who)continue;
  for(const kind of ['asked','told','did not ask','did not tell','will ask','will tell']){
   for(const sign of ['','not '])for(const action of ['go home','wait outside','be late','open the window','come tomorrow','help']){
    const phrase=speaker+' '+kind+' '+who+' '+sign+'to '+action;
    const az=read(phrase,'en','');
    assert.ok(az,phrase);
    assert.equal(read(az,'az',''),phrase,az);
    count++;
   }
  }
 }
 console.log('Passed request roles, scope of negation, questions, typing, paragraphs, reader, API, controls and',count,'requests and',loansChecked,'money round trips.');
})().catch(e=>{console.error(e);process.exitCode=1});
