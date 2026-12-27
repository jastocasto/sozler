'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {translateDetailed,translateSelection,spelling}=await import('../dist/translator/engine.js');
 const {POST}=await import('../api/translate.mjs');
 const {search}=globalThis.SozReadingMatches;
 const {read}=globalThis.SozPlanReadings;
 const examples=[
  ['az','Sən mənə nə deyəcəkdin?','What were you going to tell me?','demək'],
  ['az','Men sene ne deyecekdim?','What was I going to tell you?','demək'],
  ['az','Men senin xetrine deyecekdim.','I was going to hurt your feelings.','xətrinə dəymək'],
  ['az','Məktubu sabah göndərəcəkdim.','I was going to send the letter tomorrow.','göndərmək'],
  ['az','Sənə zəng edəcəkdim, amma vaxtım olmadı.',"I was going to call you, but I didn't have time.",'zəng etmək'],
  ['az','Sən zəng edəndə işə gedirdim.','I was on my way to work when you called.','getmək'],
  ['az','Elə indicə sənə zəng etmək istəyirdim.','I was just about to call you.','zəng etmək'],
  ['az','Mən gələcəyəm.','I will come.','gəlmək'],
  ['az','Mən qayıdacağam.','I will come back.','qayıtmaq'],
  ['en','When will you go home?','Sən nə vaxt evə gedəcəksən?','getmək'],
  ['en','I was going to ask you a question.','Mən sənə sual verəcəkdim.','sual vermək'],
  ['en','Why were you going to call me?','Sən niyə mənə zəng edəcəkdin?','zəng etmək'],
  ['en','We are planning to buy a new house.','Biz yeni ev almaq fikrindəyik.','almaq'],
  ['en',"We weren’t planning to do this.",'Biz bunu etmək fikrində deyildik.','etmək'],
  ['en','I was just about to call you.','Mən elə sənə zəng etmək üzrə idim.','zəng etmək'],
  ['en','She was planning to go to Baku.','O, Bakıya getmək fikrində idi.','getmək'],
  ['en','I was going to work when you called.','Sən zəng edəndə mən işə gedirdim.','getmək'],
  ['en','When we met, they were going to the office.','Biz görüşəndə onlar ofisə gedirdilər.','getmək']
 ];
 for(const [source,text,expected,word] of examples){
  const answer=await translateDetailed(text,source);
  assert.equal(answer.text,expected,text);
  assert(answer.complete);
  assert.equal(search(text)?.word,word,text+' in Kainat');
  const request=new Request('https://example.test/api/translate',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text,source})});
  assert.equal((await (await POST(request)).json()).text,expected,text+' via API');
 }
 // Independently specified stems and person endings, no generation by the engine.
 const actors=[
  ['Mən','I was','m','m','idim','deyildim','yəm','I am'],
  ['Sən','You were','n','n','idin','deyildin','sən','You are'],
  ['O','They were','','','idi','deyildi','dir','They are'],
  ['Biz','We were','k','q','idik','deyildik','yik','We are'],
  ['Siz','You were','niz','nız','idiniz','deyildiniz','siniz','You are'],
  ['Onlar','They were','lər','lar','idilər','deyildilər','dirlər','They are']
 ];
 let checked=0;
 for(const [verb,future,negative,action,front] of [
  ['gəlmək','gələcəkdi','gəlməyəcəkdi','come',true],
  ['evə getmək','evə gedəcəkdi','evə getməyəcəkdi','go home',true],
  ['zəng etmək','zəng edəcəkdi','zəng etməyəcəkdi','call',true],
  ['işləmək','işləyəcəkdi','işləməyəcəkdi','work',true],
  ['yola düşmək','yola düşəcəkdi','yola düşməyəcəkdi','leave',true],
  ['bilet almaq','bilet alacaqdı','bilet almayacaqdı','buy a ticket',false],
  ['məktub yazmaq','məktub yazacaqdı','məktub yazmayacaqdı','write a letter',false],
  ['şəkil çəkmək','şəkil çəkəcəkdi','şəkil çəkməyəcəkdi','take a photo',true]
 ])for(const [a,past,f,b,cop,neg,suffix,now] of actors){
  for(const [predicate,head] of [
   [future+(front?f:b),past+' going'],[negative+(front?f:b),past+' not going'],
   [verb+' fikrində '+cop,past+' planning'],[verb+' fikrində '+neg,past+' not planning'],
   [verb+' fikrində'+suffix,now+' planning'],[verb+' üzrə '+cop,past+' about'],[verb+' üzrə'+suffix,now+' about']
  ]){
   const az=a+' '+predicate+'.',en=head+' to '+action+'.';
   assert.equal(read(az,'az')?.en,en,az);checked++;
   if(a==='Siz'||a==='O'||action==='work'&&head.endsWith(' going'))continue;
   assert.equal(read(en,'en')?.az,az,en);checked++;
  }
 }
 for(const [az,en] of [
  ['Mən getməyəcəyəm.','I will not go.'],['Biz qayıtmayacağıq.','We will not come back.'],
  ['Onlar evə gələcəklər.','They will come home.'],['Sən nə vaxt çatacaqsan?','When will you arrive?']
 ]){
  assert.equal(read(az,'az')?.en,en,az);
  assert.equal(read(en,'en')?.az,az,en);
 }
 assert.equal(read("I won't go.",'en')?.az,'Mən getməyəcəyəm.');
 assert.equal(read("I'll come back.",'en')?.az,'Mən qayıdacağam.');
 for(const t of ['I was going to work.','She is going to school.','I was going to call them and leave.',
  "I wasn't going to make you do this.",'We are about to go home unless it rains.',
  'We were planning to leave, but they had not yet arrived.','I will not come if it rains.',
  'You are planning to help you.','Where were you going to call me?','What were you going to do this?',
  'She was going to work when the phone rang.','Will he will go?','They were going to teach us to read.'])
  assert.equal(read(t,'en'),undefined,t);
 for(const t of ['Mən gələcəkdin.','Mən sənə dəyəcəkdim.','Sən mənə dəyəcəkdin?','Gələcək','Gələcək il.',
  'Mən mənə zəng edəcəkdim.','Mən gedəcəkdim, amma sən gəlmədin.','Sənə yazmaq istəyirdim.',
  'Evə getmək fikrində deyiləm, çünki gecdir.','Biz evə getmək üzrə idim.','Bu gün və sabah gələcəkdim.'])
  assert.equal(read(t,'az'),undefined,t);
 assert.equal(await spelling('Men sene zeng edecekdim.','az'),'Mən sənə zəng edəcəkdim.');
 assert.equal(await translateSelection('Sənə zəng edəcəkdim.',{before:'Bax. ',after:' Sonra.'}),'I was going to call you.');
 console.log(examples.length+' translation, API and Kainat examples, '+checked+' grammar combinations, ambiguity, spelling and reader selection passed');
})().catch(e=>{console.error(e);process.exitCode=1});
