'use strict';
const assert=require('node:assert/strict');

(async()=>{
 const {spelling,translateDetailed,translateParts,translateSelection}=await import('../dist/translator/engine.js');
 const {readMessage}=await import('../dist/translator/everyday.js');
 const {chatPlan}=await import('../dist/translator/chat-plans.js');
 const {readAzerbaijaniIdioms}=await import('../dist/translator/idioms.js');
 const {englishConsensus}=await import('../dist/translator/candidate-ranking.js');
 const {shortUtterance}=await import('../dist/translator/short-utterances.js');
 const {keyboardContext,keyboardWord}=await import('../dist/translator/keyboard.js');
 const speech=(await import('../dist/translator/keyboard-speech.js')).default;
 for(const [raw,standard] of [
  ['sabah biznen gelessen?','sabah bizimlə gələcəksən?'],
  ['sennen bir sey sorusmaq isteyirem','səndən bir şey soruşmaq istəyirəm'],
  ['Sennen danismaq istiyirem','Səninlə danışmaq istəyirəm'],
  ['Sennen otru yaman darixmisam.','Səndən ötrü yaman darıxmışam.'],
  ['Menimnen danismaq istiyirsen?','Mənimlə danışmaq istəyirsən?'],
  ['Bu gün gələ bilmiyəcəm.','Bu gün gələ bilməyəcəyəm.'],
  ['işdiyirsən yoxsa oxuyursan?','işləyirsən yoxsa oxuyursan?'],
  ['Siz harda isliyirsiz?','Siz harada işləyirsiniz?'],
  ['sabah isden sora gorusek?','sabah işdən sonra görüşək?'],
  ['evə çatan kimi sənə zəng eliyəcəm','evə çatan kimi sənə zəng eləyəcəyəm'],
  ['xahiş eliyirəm, gecikmiyin','xahiş eləyirəm, gecikməyin'],
  ['Hələ bilmirəm sabah neyniyecem','Hələ bilmirəm sabah nə edəcəyəm'],
  ['Məni də gözlüyərsən?','Məni də gözləyərsən?'],
  ['Bu üsul yararsız və dəyərsiz idi.','Bu üsul yararsız və dəyərsiz idi.'],
  ['Gözlüyün haradadır?','Gözlüyün haradadır?'],
  ['Gözlüyün, mən də gəlirəm.','Gözləyin, mən də gəlirəm.'],
  ['Bizi gözlüyün!','Bizi gözləyin!'],
  ['https://example.org/sennen/gelessen @isliyirsiz `biznen`','https://example.org/sennen/gelessen @isliyirsiz `biznen`']
 ])assert.equal(await spelling(raw,'az'),standard,raw);
 // Check distinct prefixes across the generated paradigms. A plain
 // keyboard alias can still be ambiguous (doyursuz / döyürsüz).
 // Verify exact positive and negative agreement separately below.
 const supported=new Set();
 for(const [forms,bases] of speech){
  for(const base of bases.split(' ')){
   const tails=forms.split(' ');
   for(const index of [0,Math.floor(tails.length/2),tails.length-1]){
    const [short,full]=tails[index].split('~');
    const raw=base+short,words=['indi',raw];
    const result=keyboardWord(raw,raw,words,1,keyboardContext(words));
    if(result===base+full)supported.add(base);
   }
  }
 }
 assert.ok(supported.size>700);
 for(const [raw,form] of [
  ['qayidassiz','qayıdacaqsınız'],['neyniyessen','nə edəcəksən'],
  ['gozduyurem','gözləyirəm'],
  ['bilmiyecem','bilməyəcəyəm'],['getmiyek','getməyək'],
  ['isliyirsiz','işləyirsiniz'],['islemiyessen','işləməyəcəksən'],
  ['dəyərsiz','dəyərsiz'],['yararsız','yararsız'],['sınırsız','sınırsız']
 ]){
  const words=['indi',raw];
  assert.equal(keyboardWord(raw,raw,words,1,keyboardContext(words)),form,raw);
 }
 const pairs=[
  ['Sabah işdən sonra görüşək?','Shall we meet after work tomorrow?'],
  ['Gəl bu gün dərsdən sonra evə gedək.',"Let's go home after class today."],
  ['Gəl qapını açmayaq.',"Let's not open the door."],
  ['Olar pəncərəni açım?','Can I open the window?'],
  ['Deyirsən getməyək?',"Are you saying we shouldn't go?"],
  ['Məncə, ora getməyək.',"I think we shouldn't go there."],
  ['Hələ çatmamısan?', "Haven't you arrived yet?"],
  ['Hələ evə getməmişəm.',"I haven't gone home yet."],
  ['Hələ də sənədləri göndərməmişik.',"We still haven't sent the documents."],
  ['Hələ sənə cədvəli göndərməmişik.',"We haven't sent you the schedule yet."]
 ];
 for(const [az,en] of pairs){
  assert.equal(readMessage(az,'az')?.en,en,az);
  assert.equal(readMessage(en,'en')?.az,az,en);
  assert.equal(await translateSelection(az,{before:'',after:''}),en,az);
 }
 assert.deepEqual(await translateParts(pairs.map(([s])=>s),'az'),pairs.map(([,e])=>e));
 assert.equal(readMessage('Olar mən bir şey soruşum?','az')?.en,'Can I ask you something?');
 for(const [az,en] of [
  ['Gözlüyün, mən də gəlirəm.',"Wait, I'm coming too."],
  ['Gözlə, çatırıq!',"Wait, we're almost there!"],
  ['Sənə demişdim axı, yadından çıxdı?','I already told you. Did you forget?'],
  ['Biz dünən sizə yazdıq, yadınızdan çıxıb?','We wrote to you yesterday. Have you forgotten?'],
  ['Mən sizə xatırlatmışdım, yadınızdan çıxdı?','I already reminded you. Did you forget?']
 ])assert.equal(readMessage(az,'az')?.en,en,az);
 for(const az of ['Sizə demişdim, yadından çıxdı?','Sənə demişdim, onun yadından çıxdı?',
   'Biz sənə demişdim, yadından çıxdı?','Sənə deməmişdim, yadından çıxdı?'])
  assert.equal(globalThis.SozRecallReadings.recallReading(az,'az'),undefined,az);
 assert.equal(readMessage('Hələ çatmamışam, çatanda sənə yazacağam.','az')?.en,
  "I haven't arrived yet. When I arrive, I'll message you.");
 for(const s of ['Sən hələ çatmamışam','Olar mən görüşək','Gəl görüşdük','Məncə yad sözü silməyək','Hələ çatmamışam, başqa məsələ','Olar sən evə gedim'])
  assert.equal(chatPlan(s,'az','?'),undefined,s);
 for(const s of ['Can I swim','They have not gone home yet','May I send an unknown noun','We have arrived'])
  assert.equal(chatPlan(s,'en','?'),undefined,s);
 const combined=await translateDetailed('Sən hələ gəlməmisən?\nGəl qapını açmayaq.','az');
 assert.equal(combined.text,"Haven't you come yet?\nLet's not open the door.");
 assert.equal(combined.complete,true);
 for(const [s,t] of [['Başım çox qarışıq idi.','Çox məşğuldum.'],['Başımız qarışıq idi.','Məşğulduq.'],
  ['Başınız qarışıq idi.','Məşğuldunuz.'],['Başım qarışıq idi, ona görə gecikdim.','Məşğuldum, ona görə gecikdim.']])
  assert.equal(readAzerbaijaniIdioms(s).text,t);
 for(const [s,a,b] of [
  ['Biz tez qayıdacağıq.','I will return soon.','We will return soon.'],
  ['Sən gəlmədin?', 'Did you come?', "Didn't you come?"],
  ['Niyə gecikdim?', 'I was late?', 'Why was I late?'],
  ['Siz işə getdiniz?', 'We went to work?', 'Did you go to work?'],
  ['Sabah gələcəksən?', 'Will you come in the morning?', 'Will you come tomorrow?'],
  ['Dünən 50 manat ödədin?', 'Did you pay 15 manats yesterday?', 'Did you pay 50 manats yesterday?']
 ])assert.equal(englishConsensus(s,[a,b]),1,s);
 const options=["I'll call you.","I'll call you from the station."];
 assert.equal(shortUtterance('Stansiyanın qarşısından sənə zəng edəcəyəm.',options,[1,1],1),1);
 assert.equal(shortUtterance('Sənə zəng edəcəyəm.',options,[null,1],1),1);
 console.log('PASS conversational spelling, '+supported.size+' stem prefixes, plans, speaker agreement, ranking and reader.');
})().catch(error=>{console.error(error);process.exitCode=1});
