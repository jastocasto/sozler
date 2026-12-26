'use strict';
const assert=require('node:assert/strict');

(async()=>{
 const {translateDetailed,translateParts,translateSelection,spelling}=await import('../dist/translator/engine.js');
 const {recallReading}=globalThis.SozRecallReadings;
 const {read}=globalThis.SozOutcomeReadings;
 const {POST}=await import('../api/translate.mjs');
 const pairs=[
  ['az','Səni gözlədiyimizi bilirdin?','Did you know we were waiting for you?'],
  ['az','Sənin hazır olmadığını bilirdik.','We knew you were not ready.'],
  ['az','Hara gedəcəyimizi bilmirdilər.',"They didn't know where we would go."],
  ['az','Onların kimi gözlədiklərini bilirsən?','Do you know who they are waiting for?'],
  ['az','Nə demək istədiyimi bilirsən?','Do you know what I mean?'],
  ['az','Onun harada olduğunu bilmirəm.',"I don't know where they are."],
  ['az','Sənin harada olduğunu bilirdimmi?','Did I know where you were?'],
  ['az','Menim kim oldugumu bilirdin?','Did you know who I was?'],
  ['en','Did you know that we were waiting for you?','Səni gözlədiyimizi bilirdin?'],
  ['en',"I didn’t know you weren’t here.",'Sənin burada olmadığını bilmirdim.'],
  ['en','I know where he will go.','Onun hara gedəcəyini bilirəm.'],
  ['en','I know where she lives.','Onun harada yaşadığını bilirəm.'],
  ['en','I know when they will return.','Onların nə vaxt qayıdacaqlarını bilirəm.'],
  ['en','Do you know who I am?','Kim olduğumu bilirsən?'],
  ['en',"I don't know where I'm going.",'Hara getdiyimi bilmirəm.'],
  ['az','Yolumu azdım.','I got lost.'],
  ['az','Yolu azmışıq.','We have gotten lost.'],
  ['az','Şəhərdə az qala yolumuzu azırdıq.','We almost got lost in the city.'],
  ['az','Sən şəhərdə yolunu azmadın?', "Didn't you get lost in the city?"],
  ['az','Biz yolumuzu azmışdıq.','We had gotten lost.'],
  ['en','We almost got lost.','Az qala yolumuzu azdıq.'],
  ['en','I got lost in the forest.','Meşədə yolumu azdım.'],
  ['en','She nearly got lost in Baku.','Bakıda az qala yolunu azdı.'],
  ['en','I lost my way on the way home.','Evə gedərkən yolumu azdım.'],
  ['en','Did you get lost in the woods?','Meşədə yolunu azdın?'],
  ['en',"We didn't get lost.",'Yolumuzu azmadıq.']
 ];
 for(const [source,text,expected] of pairs){
  const result=await translateDetailed(text,source);
  assert.equal(result.text,expected,text);
  assert.ok(result.complete,text);
  const response=await POST(new Request('https://example.test/api/translate',{method:'POST',
   headers:{'content-type':'application/json'},body:JSON.stringify({source,text})}));
  const data=await response.json();
  assert.equal(data.text,expected,text);
  assert.ok(data.complete,text);
 }
 for(const source of ['az','en']){
  const items=pairs.filter(([s])=>s===source);
  const a=items[0],b=items.find(([,,t])=>t.includes('got lost')||t.includes('yolumuzu'));
  assert.deepEqual(await translateParts([a[1],b[1]],source),[a[2],b[2]]);
  assert.equal((await translateDetailed(a[1]+' '+b[1],source)).text,a[2]+' '+b[2]);
  for(const [query,lemma] of [[a[1],'bilmək'],[b[1],'azmaq']])
   assert.equal(globalThis.SozReadingMatches.search(query)?.word,lemma,query);
 }
 assert.equal(await translateSelection(pairs[0][1],{before:'O dedi. ',after:' Sonra getdi.'}),pairs[0][2]);
 assert.equal(await spelling('Seni gozlediyimizi bilirdin?','az'),pairs[0][1]);
 assert.equal(await spelling('Mesede yolumuzu azdiq.','az'),'Meşədə yolumuzu azdıq.');
 // Leave ambiguity, contradictory person endings and longer clauses to the model.
 for(const text of ['Harada olduğunu bilmirəm.','Kimi gözlədiyini bilirdim.',
  'Mən harada olduğumuzu bilirsən?','Sənin kim olduğumu bilirdin?',
  'Sənin harada olduğunu bilirdim, indi bilmirəm.'])
  assert.equal(recallReading(text,'az'),undefined,text);
 for(const text of ["I know that where you live.","I knew you were ready to leave.",
  'Do you know when we will come back tomorrow?','Do you know what we mean by this?'])
  assert.equal(recallReading(text,'en'),undefined,text);
 for(const text of ['Meşədə yolumuzu azdım.','Azmış.','Mən şəhərdə yolunu azdın.','Az qala azdıq.'])
  assert.equal(read(text,'az'),undefined,text);
 for(const text of ['We lost the game.','They lost by two goals.','I lost my phone.',
  'She got lost in thought.','We lost our way of life.','Get lost!','He lost her way.',
  'I got lost in the woods and started to panic.','My luggage got lost.'])
  assert.notEqual(read(text,'en')?.sense,'navigation',text);
 console.log('Embedded subjects, navigation, mixed spelling, selection, search and API passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
