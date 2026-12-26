'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {translateDetailed,translateParts,translateSelection,spelling}=await import('../dist/translator/engine.js');
 const {read}=globalThis.SozOutcomeReadings;
 const {calendarReading,clarifyDates}=await import('../dist/translator/calendar-readings.js');
 const {POST}=await import('../api/translate.mjs');
 const pairs=[
  ['en','We had to miss the match.','Matçı buraxmalı olduq.'],
  ['en','I had missed two games.','İki oyun buraxmışdım.'],
  ['az','Dünən oyunu buraxmalı oldum.','I had to miss the game yesterday.'],
  ['az','Yeddi qol vurmuşduq.','We had scored seven goals.'],
  ['az','Cəmi yeddi xal fərqi ilə qalib gəldik.','We won by just seven points.'],
  ['az','Dünən axşam komanda iki qol buraxdı.','The team conceded two goals last night.'],
  ['az','Komanda iki qol vurdu, amma üç qol buraxdı.','The team scored two goals but conceded three.'],
  ['az','İlk yarıda bir qol buraxdıq, lakin ikinci hissədə üç qol vurduq.','We conceded one goal in the first half but scored three in the second half.'],
  ['az','Qapıçı bir qol buraxdı, amma komandamız iki qol vurdu.','The goalkeeper conceded one goal, but our team scored two goals.'],
  ['en','The team scored two goals but conceded three.','Komanda iki qol vurdu, amma üç qol buraxdı.'],
  ['en',"Didn't you miss practice yesterday?",'Dünən məşqi buraxmadın?'],
  ['en','Our team scored two goals in the first half but lost by one goal.','Komandamız birinci hissədə iki qol vurdu, amma bir qol fərqi ilə uduzdu.'],
  ['az','Komanda ilk yarıda üç qol buraxdı.','The team conceded three goals in the first half.'],
  ['az','Komanda ilk yarıda üç qol vurdu.','The team scored three goals in the first half.'],
  ['az','Komandamız ilk oyunda qol buraxmadı.','Our team did not concede a goal in the first game.'],
  ['az','Biz birinci hissədə dörd qol buraxdıq.','We conceded four goals in the first half.'],
  ['az','Dünən məşqi buraxdım.','I missed practice yesterday.'],
  ['az','Sabah dərsi buraxacaqsan?','Will you miss class tomorrow?'],
  ['az','Növbəti iki oyunu buraxacağam.','I will miss the next two games.'],
  ['az','Qapıçı iki qol buraxdı.','The goalkeeper conceded two goals.'],
  ['az','Namizəd seçkidə beş səs fərqi ilə qalib gəldi.','The candidate won by five votes in the election.'],
  ['az','İki xal fərqi ilə uduzduq.','We lost by two points.'],
  ['az','Zəhmət olmasa, növbəyə durun.','Please get in line.'],
  ['az','Mən bir saat növbədə gözlədim.','I waited in line for an hour.'],
  ['az','Bankda yarım saat növbədə dayandıq.','We waited in line for half an hour at the bank.'],
  ['az','Kimin növbəsidir?','Whose turn is it?'],
  ['az','Sabah növbəm saat səkkizdə başlayır.',"My shift starts at eight o'clock tomorrow."],
  ['az','Bu gün ayın neçəsidir?',"What is today's date?"],
  ['az','Sabah ayın iyirmi üçüdür.','Tomorrow is the 23rd.'],
  ['az','Dünən ayın on ikisi idi.','Yesterday was the 12th.'],
  ['en','They drew the match.','Matçı heç-heçə bitirdilər.'],
  ['en','She won the election by five votes.','O, seçkini beş səs fərqi ilə qazandı.'],
  ['en','We lost by three points.','Üç xal fərqi ilə uduzduq.'],
  ['en','Did we win by a single vote?','Bir səs fərqi ilə qalib gəldik?'],
  ['en','We conceded four goals in the first half.','Birinci hissədə dörd qol buraxdıq.'],
  ['en',"Our team didn't concede a goal.",'Komandamız qol buraxmadı.'],
  ['en','I missed practice yesterday.','Dünən məşqi buraxdım.'],
  ['en','I waited in line for half an hour.','Yarım saat növbədə gözlədim.'],
  ['en','My shift starts at noon.','Növbəm günorta başlayır.'],
  ['en',"What is today's date?",'Bu gün ayın neçəsidir?'],
  ['en','Today is the third of April.','Bu gün aprelin üçüdür.']
 ];
 for(const [source,text,expected] of pairs){
  const result=await translateDetailed(text,source);
  assert.equal(result.text,expected,text);
  assert.equal(result.complete,true,text);
  const request=new Request('https://example.test/api/translate',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text,source})});
  const response=await (await POST(request)).json();
  assert.equal(response.text,expected,text+' via API');
  assert.equal(response.complete,true,text);
 }
 const {chatClause}=await import('../dist/translator/conversation.js');
 const {restoreTerms}=await import('../dist/translator/context.js');
 const {protectGoal}=globalThis.SozOutcomeReadings;
 assert.equal(restoreTerms('Sumqayıt son anda iki qol buraxdı.','Sumgayit scored two goals at the last moment.','az'),
  'Sumgayit conceded two goals at the last moment.');
 assert.equal(protectGoal('The club conceded six goals over two matches.','Klub iki matçda altı qol vurdu.','en'),
  'Klub iki matçda altı qol buraxdı.');
 assert.equal(protectGoal('Gənc hücumçu bir qol vurub.','The young striker has conceded a goal.','az'),
  'The young striker has scored a goal.');
 for(const [az,en] of [
  ['Baş məşqçi “qol buraxdıq” dedi.','The coach said, “We scored a goal.”'],
  ['Onlar bir qol buraxdı və ikinci qolu vurdular.','They scored a goal.'],
  ['Komanda qol vurdu.','The team conceded an own goal.'],
  ['Bir qol buraxdıq.','They scored a goal against us.'],
  ['Komanda iki qol buraxdı.','The team scored two goals and conceded three.'],
  ['Bir qol vurdu.','The player scored a goal.'],
  ['Əli bir qol buraxdı.','Ali conceded a goal.']
 ])assert.equal(protectGoal(az,en,'az'),en);
 const why=chatClause('Dərsi buraxmalı oldum, çünki anamın köməyimə ehtiyacı var idi.','az');
 assert.equal(why.input,'anamın köməyimə ehtiyacı var idi.');
 assert.equal(why.render('My mother needed my help.'),'I had to miss class because my mother needed my help.');
 const other=chatClause('I missed class because I had no money.','en');
 assert.equal(other.input,'I had no money.');
 assert.equal(other.render('Mənim pulum yox idi.'),'Dərsi buraxdım, çünki mənim pulum yox idi.');
 assert.equal(chatClause('I missed class because of the storm.','en'),null);
 const samples=pairs.filter(p=>p[0]==='az'&&!p[1].includes(',')).slice(0,3);
 assert.deepEqual(await translateParts(samples.map(p=>p[1]),'az'),samples.map(p=>p[2]));
 assert.equal((await translateDetailed(samples.map(p=>p[1]).join(' '),'az')).text,samples.map(p=>p[2]).join(' '));
 assert.equal(await translateSelection(samples[0][1],{before:'Dedi. ',after:' Çətin idi.'}),samples[0][2]);
 assert.equal(await spelling('Dunen mewqi buraxdim.','az'),'Dünən məşqi buraxdım.');
 assert.equal(await spelling('Biz birinci hissede dord qol buraxdiq.','az'),'Biz birinci hissədə dörd qol buraxdıq.');
 for(const [source,input] of [
  ['az','İki qol vurduq, amma yağış oyunu yarımçıq qoydu.'],['en','Our team scored but conceded three.'],
  ['en','We scored two goals but missed three.'],['en','We lost by two points and conceded three.'],
  ['en','We conceded one goal but the match was abandoned.'],
  ['az','Qapıçı quşu buraxdı.'],['az','Biz iki qol buraxdılar.'],['az','Səsimi itirdim.'],
  ['az','Növbəti avtobus nə vaxt gəlir?'],['az','Qolum ağrıyır.'],['az','Dünən quşu buraxdıq.'],
  ['en','She drew a picture.'],['en','We lost three points.'],['en','I missed my friend.'],
  ['en','I scored two goal.'],['en','I missed the train.'],['en','They released the bird.'],
  ['en','You won by a hair.'],['en','I missed the next two games because I was sick.'],
  ['en','They lost by one vote and won by three points.'],['en','We waited in line for the bus.']
 ])assert.equal(read(input,source),undefined,input);
 const controls=[
  ['az','Sərgi iyunun birində açılacaq.','Sərgi iyunun 1-də açılacaq.'],
  ['az','İyunun on dördünə qədər vaxtımız var.','İyunun 14-nə qədər vaxtımız var.'],
  ['az','Sentyabrın iyirmi birində gəl.','Sentyabrın 21-də gəl.'],
  ['az','Mayın onundan iyunun dördünədək.','Mayın 10-dan iyunun 4-nədək.'],
  ['en','On the twenty-first of September.','On September 21.'],
  ['en','We met on January 3rd, 2024.','We met on January 3, 2024.'],
  ['en','The first of July is a Monday.','July 1 is a Monday.']
 ];
 for(const [lang,s,t] of controls)assert.equal(clarifyDates(s,lang),t,s);
 for(const [lang,s] of [
  ['az','2023-cü il fevralın iyirmi doqquzunda.'],['az','Aprelin otuz birində.'],['az','Ayın birində.'],
  ['az','Onların birində.'],['az','“Mayın birində” yazdı.'],['en','June 31st'],['en','The first of May’s books.'],
  ['en','February 29th, 2025.'],['en','We met on July 3th.'],['en','https://example.net March 3rd.']
 ])assert.equal(clarifyDates(s,lang),s,s);
 assert.equal(calendarReading('Today is March 32.','en'),undefined);
 let total=0;
 for(const [a,b] of [['bir','one'],['iki','two'],['altı','six'],['on iki','twelve'],['21','21']])
  for(const [u,v] of [['səs','vote'],['xal','point'],['qol','goal']])
   for(const [az,en] of [['uduzduq','lost'],['qalib gəldik','won']]){
    const item=a.charAt(0).toLocaleUpperCase('az')+a.slice(1)+' '+u+' fərqi ilə '+az+'.';
    const result='We '+en+' by '+b+' '+v+(a==='bir'?'':'s')+'.';
    assert.equal(read(item,'az')?.en,result,item);
    assert.equal(read(result,'en')?.az,item,result);
    total+=2;
   }
 console.log('PASS',pairs.length,'two-way browser engine and API checks,',total,'margin combinations, spelling, dates and protected meanings.');
})().catch(e=>{console.error(e);process.exitCode=1;});
