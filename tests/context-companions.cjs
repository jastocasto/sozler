// Changing person or tense must move the with-phrase, verb and
// possessive ending together in search and translation.
'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {translateDetailed,spelling}=await import('../dist/translator/engine.js');
 const {search,translate,phraseMatch}=globalThis.SozReadingMatches;
 const {lexicon}=await import('../dist/translator/lexicon-data.js');
 const words=new Map(lexicon.map(([word,,terms])=>[word,terms]));
 assert.equal(words.get('qaraçı'),'romani person');
 for(const w of ['psix','ibnə','sürtük'])assert(!words.has(w),w);
 const checks=[
  ['az','shiyagi','shea butter','şi','shea','şi yağı'],
  ['az','wiyagi','shea butter','şi','shea','şi yağı'],
  ['az','shiqozu','shea nut','şi','shea','şi qozu'],
  ['az','neft bumundan evvel','before the oil boom','bum','rise'],
  ['az','aile bascisi','head of the family','başçı'],
  ['az','qrin kard','green card','qrin','card'],
  ['az','Ozunuznen su getirin.','Bring water with you.','özünüzlə','along','Özünüzlə su gətirin.'],
  ['az','Biz senedleri ozumuznen getirdik.','We brought the documents with us.','özümüzlə','along','Biz sənədləri özümüzlə gətirdik.'],
  ['az','Ozumnan su goturmeyecem.','I will not take water with me.','özümlə','along','Özümlə su götürməyəcəyəm.'],
  ['az','panoramlyuk','panoramic sunroof','lük','roof','panoram lyuk'],
  ['az','lyuk qapagi','manhole cover','lük','opening'],
  ['az','sirin su hidrasi','freshwater hydra','hidra','animal'],
  ['az','Ozumnen su goturecem.','I will take water with me.','özümlə','along','Özümlə su götürəcəyəm.'],
  ['az','Ozumle telefonumu goturdum.','I took my phone with me.','özümlə','along'],
  ['az','Dunen cantani ozumle goturdum.','I took the bag with me yesterday.','özümlə'],
  ['az','Ozmule su goturdum.','I took water with me.','özümlə','along','Özümlə su götürdüm.'],
  ['az','Sen ozunle su getirdin?','Did you bring water with you?','gətirmək'],
  ['az','Sənədləri özünüzlə gətirin.','Bring the documents with you.','özünüzlə'],
  ['en','Please bring your phone with you.','Zəhmət olmasa, özünüzlə telefonunuzu gətirin.','özünüzlə'],
  ['en','We brought water with us.','Özümüzlə su gətirdik.','özümüzlə'],
  ['en','Did you bring your passport with you?','Özünüzlə pasportunuzu gətirdiniz?','özünüzlə'],
  ['en','I will bring my umbrella with me tomorrow.','Sabah özümlə çətirimi gətirəcəyəm.','özümlə'],
  ['az','Sabah qar proqnozlaşdırılır.','Snow is forecast for tomorrow.','proqnozlaşdırılmaq'],
  ['en','Is rain forecast for tomorrow?','Sabah yağış proqnozlaşdırılır?','proqnozlaşdırılmaq'],
  ['az','Xercler optimallasdirilacaq.','The costs will be optimized.','optimallaşdırılmaq'],
  ['en','Were the changes documented?','Dəyişikliklər sənədləşdirildi?','sənədləşdirilmək'],
  ['en','Will the budget be balanced?','Büdcə balanslaşdırılacaq?','balanslaşdırılmaq'],
  ['az','ard arda bes gun','five days in a row','ard-arda',null,'ard-arda beş gün'],
  ['az','ardarda on iki oyun','twelve games in a row','ard-arda',null,'ard-arda on iki oyun'],
  ['en','7 weeks in a row','ard-arda 7 həftə','ard-arda'],
  ['az','dalbadal uc ay','three months in a row','dalbadal'],
  ['az','sekil cekim','shall I take a photo?','çəkim','photo'],
  ['az','cekim artib','I’ve gained weight','çəkim','weight'],
  ['az','dilayarlari','language settings','ayar','setting','dil ayarları'],
  ['az','qeyri xetti tenlik','nonlinear equation','qeyri-xətti',null,'qeyri-xətti tənlik'],
  ['en','red cabbgae','qırmızıbaş kələm','qırmızıbaş','cabbage','red cabbage']
 ];
 for(const [lang,q,expected,word,id,suggestion] of checks){
  const hit=search(q);
  assert.equal(hit?.word,word,q);
  if(id)assert.equal(hit.sense,id,q);
  if(suggestion){
   assert.equal(hit.suggestion,suggestion,q);
   if(lang==='az')assert.equal(await spelling(q,lang),suggestion,q);
  }
  const result=await translateDetailed(q,lang);
  assert.equal(result.complete,true,q);
  assert.equal(result.text,expected,q);
 }
 const people=[['I','me','özümlə'],['we','us','özümüzlə'],['you','you','özünüzlə'],['they','them','gətirmək']];
 let tested=0;
 for(const [person,withWhom,word] of people)for(const object of ['water','the book','the documents','a friend'])
 for(const t of ['past','present','future'])for(const negative of [false,true])for(const ask of [true,false]){
  const aux={past:'did',present:'do',future:'will'}[t];
  const verb=t==='past'&&!negative&&!ask?'brought':'bring';
  const start=ask?aux+' '+person:person+(negative||t==='future'?' '+aux:'');
  const sentence=start+(negative?' not ':' ')+verb+' '+object+' with '+withWhom;
  const end=ask?'?':'.',en=sentence[0].toUpperCase()+sentence.slice(1)+end;
  const pair=translate(sentence,'en',end);
  assert.equal(pair?.word,word,en);
  assert.equal(translate(pair.az.slice(0,-1),'az',end)?.en,en,pair.az);
  assert.equal(search(pair.az)?.word,word,pair.az);
  tested++;
 }
 for(const [lang,items] of Object.entries({
  az:['Biz özümlə su götürdük','Siz özünüzlə su gətirdik','Özünüzlə telefonumu gətirdiniz',
      'Sabah özümlə su götürdüm','Özümlə su gətirdim və getdim','Özümə su götürdüm','Ozume su goturecem','Ozunuznen su getirdik','Özümüzə su gətirdik','Ozunnen su goturecem',
      'siyagi','siyağı','şiyağının','wiyagi.com','ard-arda iki günlər','ard arda heç nə','azərbaycan@dilayarlari.az'],
  en:['I took water with you','We brought water with me','Did you brought water with you',
      'I will take my phone with me yesterday','They bring water with them and wait','two days','two week in a row']
 })){
  for(const input of items){
   assert(!translate(input,lang,''),input);
   assert(!phraseMatch(input,lang,'',true),input);
  }
 }
 console.log(checks.length+' cross-app cases and '+tested+' round trips passed.');
})().catch(error=>{console.error(error);process.exitCode=1;});
