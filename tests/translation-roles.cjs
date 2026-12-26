'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {translateDetailed,translateParts,translateSelection,spelling}=await import('../dist/translator/engine.js');
 const {read}=globalThis.SozFeelingReadings;
 const {chatClause}=await import('../dist/translator/conversation.js');
 const {POST}=await import('../api/translate.mjs');
 const examples=[
  ['az','Mən dostum üçün çox narahatam.','I am very worried about my friend.'],
  ['az','Sabah gecə növbəsində işləyəcəyəm, ona görə məşqə gələ bilməyəcəyəm.',"I will work the night shift tomorrow, so I won't be able to come to practice."],
  ['az','Dərsim bitən kimi sənə zəng edəcəyəm.','I will call you as soon as my class ends.'],
  ['az','Növbəm bitən kimi sənə xəbər verəcəyəm.','I will let you know as soon as my shift ends.'],
  ['az','Anam üçün narahatam, amma onu narahat etmək istəmirəm.','I am worried about my mother, but I do not want to bother her.'],
  ['en','I have to work the night shift again tomorrow.','Sabah yenə gecə növbəsində işləməliyəm.'],
  ['en','My teammates were really worried about me.','Komanda yoldaşlarım mənim üçün çox narahat idilər.'],
  ['en',"I'll let you know as soon as my shift ends.",'Növbəm bitən kimi sənə xəbər verəcəyəm.'],
  ['en',"As soon as the meeting ends, I'll call you.",'İclas bitən kimi sənə zəng edəcəyəm.'],
  ['en','What scared the dog last night?','Dünən axşam iti nə qorxutdu?'],
  ['en','What are you worried about?','Nədən narahatsan?'],
  ['az','Sən məni narahat edirsən.','You bother me.'],
  ['az','Niyə sən mənə görə narahatsan?','Why are you worried about me?'],
  ['az','Mənə görə narahat olma.',"Don't worry about me."],
  ['az','Məni narahat eləmə.',"Don't bother me."],
  ['az','Məndən ötrü nigaransanmı?','Are you worried about me?'],
  ['az','Onları narahat etmək istəmirəm.','I do not want to bother them.'],
  ['az','Zəhmət olmasa, bizi narahat etməyin.',"Please don't bother us."],
  ['az','Bacım atam üçün nigaran idi.','My sister was worried about my father.'],
  ['az','Aysel Leylaya görə narahatdır.','Aysel is worried about Leyla.'],
  ['az','Bu xəbər bizi narahat edir.','This news bothers us.'],
  ['az','Səni nə narahat edir?','What is bothering you?'],
  ['az','Uşaqlar itdən qorxurlar.','The children are afraid of the dog.'],
  ['az','İt uşaqları qorxutdu.','The dog scared the children.'],
  ['az','Uşaq məndən qorxmur.','The child is not afraid of me.'],
  ['az','Mən uşağı qorxutmadım.','I did not scare the child.'],
  ['az','Sən məni qorxutdun.','You scared me.'],
  ['az','Sabah gecə növbəsində işləyəcəyəm.','I will work the night shift tomorrow.'],
  ['az','Bu həftə səhər növbəsindəyəm.','I am on the morning shift this week.'],
  ['az','Dünən atam gecə növbəsində idi.','My father was on the night shift yesterday.'],
  ['az','Növbəm nə vaxt bitir?','When does my shift end?'],
  ['az','Dünən iki saat növbədə gözlədik.','We waited in line for two hours yesterday.'],
  ['az','Mən dünən axşam mağazada yarım saat növbə gözlədim.','I waited in line for half an hour at the shop last night.'],
  ['en','Why are you worried about me?','Niyə mənim üçün narahatsan?'],
  ['en','Are you bothering me?','Məni narahat edirsən?'],
  ['en',"Please don't worry about us.",'Zəhmət olmasa, bizim üçün narahat olmayın.'],
  ['en',"Please don't bother us.",'Zəhmət olmasa, bizi narahat etməyin.'],
  ['en',"My mom isn't worried about them.",'Anam onlar üçün narahat deyil.'],
  ['en','My teammates were worried about me after the game.','Oyundan sonra komanda yoldaşlarım mənim üçün narahat idilər.'],
  ['en','The phone call worried everyone.','Telefon zəngi hamını narahat etdi.'],
  ['en','Aysel is worried about Leyla.','Aysel Leyla üçün narahatdır.'],
  ['en','The child is afraid of the dog.','Uşaq itdən qorxur.'],
  ['en','The dog scared the child.','İt uşağı qorxutdu.'],
  ['en','You frightened me.','Məni qorxutdun.'],
  ['en','My friend will work the day shift tomorrow.','Sabah dostum gündüz növbəsində işləyəcək.'],
  ['en','Were you on the night shift yesterday?','Dünən gecə növbəsində idin?'],
  ['en',"Who's on duty tonight?",'Bu gecə kim növbədədir?'],
  ['en','When will our shift start?','Növbəmiz nə vaxt başlayacaq?'],
  ['en','They waited in line for two hours at the bank yesterday.','Dünən bankda iki saat növbədə gözlədilər.']
 ];
 for(const [source,text,expected] of examples){
  const response=await translateDetailed(text,source);
  assert.equal(response.text,expected,text);
  assert.equal(response.complete,true,text);
  const request=new Request('https://example.test/api/translate',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text,source})});
  const result=await (await POST(request)).json();
  assert.equal(result.text,expected,text+' via API');
  assert.equal(result.complete,true,text);
 }
 const open=chatClause("Please don't worry about me, I'm on the bus.",'en');
 assert.equal(open.render('Mən avtobusdayam.'),'Zəhmət olmasa, mənim üçün narahat olmayın, mən avtobusdayam.');
 const shift=chatClause('Növbəm bitən kimi sənə şəkilləri göndərəcəyəm.','az');
 assert.equal(shift.render('I will send you the pictures.'),'I will send you the pictures as soon as my shift ends.');
 const sentences=examples.filter(x=>x[0]==='az').slice(0,4);
 assert.deepEqual(await translateParts(sentences.map(x=>x[1]),'az'),sentences.map(x=>x[2]));
 const paragraph=idx=>sentences.map(x=>x[idx]).join(' \n\n');
 assert.equal((await translateDetailed(paragraph(1),'az')).text,paragraph(2));
 assert.equal(await translateSelection('İt uşaqları qorxutdu.',{before:'Bir gün ',after:' Hava soyuq idi.'}),'The dog scared the children.');
 assert.equal(await spelling('Menim uchun narahat olma.','az'),'Mənim üçün narahat olma.');
 assert.equal(await spelling('Dunen biz gece novbesinde iwledik.','az'),'Dünən biz gecə növbəsində işlədik.');
 assert.equal(chatClause('My friends were worried about me because I got home late.','en').render('Mən evə gec gəldim.'),
  'Dostlarım mənim üçün narahat idilər, çünki mən evə gec gəldim.');
 for(const text of ['Narahat','Növbəti dərs nə vaxtdır?','Mənə narahat edir.','Məni narahat olur.',
  'İt uşaqları qorxdu.','Mən məndən narahat idilər.','Sən mənim üçün narahatam.','O, “Məni narahat etmə” dedi.',
  'Uşaqlar qorxudan qışqırdılar.','Sabah növbə sənindir.','Qorxu hissi keçirdim.'])
  assert.equal(read(text,'az'),undefined,text);
 for(const text of ['My teammates were worried about missing the flight.','My shift key is stuck.',
  'I am worried about you and my friends.','I am afraid I cannot come.','She was scared by the dog.',
  'We were on the night shift but they were not.','Please do not worry about reading this.',
  'The children are worried about.','The dog scared the children and ran away.'])
  assert.equal(read(text,'en'),undefined,text);
 const people=['I','you','we','they','my sister','my teammates','the teacher','Murad'];
 let total=0;
 for(const subject of people)for(const object of ['me','you','my parents','the child','us','the dog','Aysel']){
  const was=['you','we','they','my teammates'].includes(subject)?'were':'was';
  for(const template of [was+' worried about',was+' not afraid of','scared','did not bother']){
   const line=subject+' '+template+' '+object+'.';
   const toAz=read(line,'en');
   assert.ok(toAz,line);
   assert.equal(read(toAz.az,'az')?.en.toLowerCase(),line.toLowerCase(),toAz.az);
   total++;
  }
 }
 console.log('PASS',examples.length,'role and work-schedule examples, API, selections, spelling, controls and',total,'two-way combinations.');
})().catch(e=>{console.error(e);process.exitCode=1});
