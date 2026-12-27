'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {translateDetailed,translateSelection,spelling}=await import('../dist/translator/engine.js');
 const {restoreTerms}=await import('../dist/translator/context.js');
 const {POST}=await import('../api/translate.mjs');
 const {search}=globalThis.SozReadingMatches;
 const {recallReading}=globalThis.SozRecallReadings;
 for(const [s,t] of [
  ['Qızdırma iki gündür davam edir.','The fever has lasted two days.'],
  ['Araşdırma və inkişaf vacibdir.','Research and development are important.'],
  ['Araşdırma, təhsil və mədəniyyət.','Research, education and culture.'],
  ['Yoxlama.','Check.'],['Çatdırılma pulsuzdur.','Delivery is free.'],
  ['Öyrənmə maraqlıdır.','Learning is interesting.'],
  ['Dondurma aldım.','I bought ice cream.'],
  ['Dondurma!','Ice cream!'],['Gözləmə zalı doludur.','The waiting room is full.'],
  ['Qorxma, evdəyəm.',"Don't be afraid, I'm home."],
  ['Gecikmə!','Be on time!'],['Qarışma!','Stay out of it!'],
  ['Unutma, az vaxtımız var.',"Remember, we don't have much time."],
  ['Əsəbiləşmə!','Calm down!'],['Gəlmə!','Do not come!']
 ])assert.equal(restoreTerms(s,t,'az'),t,s);
 for(const [s,t] of [
  ['Əsəbiləşmə, kömək edəcəyəm.','Get angry, I will help.'],
  ['Unutmayın, bazar günüdür.','Forget, it is Sunday.'],
  ['Qorxma!','Be afraid!'],['Gecikmə!','Be late!'],
  ['Gözləmə!','Wait!'],['Ağlama!','Cry!']
 ]){
  const expected="Don't "+t[0].toLowerCase()+t.slice(1);
  assert.equal(restoreTerms(s,t,'az'),expected,s);
  assert.equal(restoreTerms(s,expected,'az'),expected,s);
 }
 for(const [source,raw,expected,lang] of [
  ['Rahatlıqla geri qayıtdıq.','We went back back to town.','We went back to town.','az'],
  ['O, yəqin ki, gələcək.','He will probably probably come.','He will probably come.','az'],
  ['I left the keys on the table.','Açarları masanın üstündə masanın üstündə qoydum.',null,'en'],
  ['We saw it on the road to the village.','Kəndə gedən yolda kəndə gedən yolda gördük.','Kəndə gedən yolda gördük.','en'],
  ['According to sources, the event was canceled.','Mənbələrin verdiyi məlumata görə, mənbələrin verdiyi məlumata görə, tədbir ləğv edildi.',
   'Mənbələrin verdiyi məlumata görə, tədbir ləğv edildi.','en'],
  ['Təkrar, təkrar, təkrar.','Again again again again again again.',null,'az'],
  ['Bu barədə nə düşünürsən, bu barədə nə düşünürsən?','What do you think, what do you think, really?',null,'az'],
  ['Mən bunu demədim.','I had had enough.',null,'az'],
  ['Gəl, tez gəl!','Go go go!',null,'az'],
  ['A number.','5 000 000',null,'en'],
  ['Bir söz.','He said “the the” yesterday.',null,'az'],
  ['Example.','https://example.org/and and',null,'az']
 ])assert.equal(restoreTerms(source,raw,lang),expected||raw,source);
 const examples=[
  ['az','Xətrinə dəymək istəmirdim.',"I didn't want to hurt your feelings.",'xətrinə dəymək'],
  ['az','Sözünü kəsmək istəmirəm.',"I don't want to interrupt you.",'sözünü kəsmək'],
  ['az','Sən mənə xəbər vermək istəyirsən?','Do you want to let me know?','xəbər vermək'],
  ['az','Biz uşağa sual vermək istəyirik.','We want to ask the child a question.','sual vermək'],
  ['en',"She didn't mean to interrupt me.",'O sözümü kəsmək istəmirdi.','sözünü kəsmək'],
  ['en','She wanted to take a photo.','O, şəkil çəkmək istədi.','çəkmək'],
  ['en','Did they want to send a message?','Onlar mesaj göndərmək istədilər?','göndərmək'],
  ['en','Do you want to ask a question?','Sən sual vermək istəyirsən?','sual vermək'],
  ['en',"I didn't want to waste time.",'Mən vaxt itirmək istəmədim.','vaxt itirmək'],
  ['az','Evdən çıxanda qapını kilidləməyi unutma.',"Don't forget to lock the door when you leave home."],
  ['az','Mən məktubu göndərməyi unutmadım.',"I didn't forget to send the letter."],
  ['az','Mənə zəng etməyi unutdun?','Did you forget to call me?'],
  ['az','Bizim sözümüzü kəsdilər.','They interrupted us.','sözünü kəsmək'],
  ['az','Sözümü kəsmə!','Don’t interrupt me!','sözünü kəsmək'],
  ['az','Sən mənim xətrimə dəydin.','You hurt my feelings.','xətrinə dəymək'],
  ['az','Xətrimi qırdın.','You hurt my feelings.','qırmaq'],
  ['en',"Please don't interrupt the teacher.",'Zəhmət olmasa, müəllimin sözünü kəsməyin.','sözünü kəsmək'],
  ['en','Did I hurt your feelings?','Mən xətrinə dəydim?','xətrinə dəymək'],
  ['en','I forgot my keys at home.','Açarlarımı evdə unutdum.'],
  ['en','Please remember to send me your photo.','Zəhmət olmasa, mənə şəklinizi göndərməyi unutmayın.'],
  ['en','I forgot to reply to your message.','Mesajına cavab verməyi unutdum.'],
  ['en','Remember to send us the photo.','Bizə şəkli göndərməyi unutma.'],
  ['en','Did you forget to pay the bill?','Hesabı ödəməyi unutdun?'],
  ['en','Remember to enter your TIN.','VÖEN-ini daxil etməyi unutma.'],
  ['en','Please remember to send me your taxpayer identification number.','Zəhmət olmasa, mənə VÖEN-inizi göndərməyi unutmayın.'],
  ['en','Please remember to check your personal identification number.','Zəhmət olmasa, FİN-inizi yoxlamağı unutmayın.'],
  ['az','VÖEN-imizi yoxlamağı unutmayın.',"Don't forget to check our tax ID."],
  ['az','ƏDV-ni əlavə etməyi unutma.',"Don't forget to add VAT."]
 ];
 for(const [source,text,expected,word='unutmaq'] of examples){
  const answer=await translateDetailed(text,source);
  assert.equal(answer.text,expected,text);
  assert(answer.complete);
  assert.equal(search(text)?.word,word,text+' in Kainat');
  const request=new Request('https://example.test/api/translate',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text,source})});
  assert.equal((await (await POST(request)).json()).text,expected,text+' via API');
 }
 const {translate}=globalThis.SozReadingMatches;
 for(const line of ['Mən sözümü kəsmək istəyirsən','Şəkil çəkməmək istəyirəm','Mən sözümü kəsmək istəyirəm'])
  assert.equal(translate(line,'az'),undefined,line);
 for(const line of ['Do I want you to send a message','I want to never interrupt you','I want to interrupt you and leave',
  'He want to ask a question','I did not mean to say that','I did not mean to send a message'])
  assert.equal(translate(line,'en'),undefined,line);
 let intentions=0;
 for(const [az,en] of [
  ['sual vermək','ask a question'],['mesaj göndərmək','send a message'],['vaxt itirmək','waste time'],
  ['şəkil çəkmək','take a photo'],['sənədi açmaq','open the document'],
  ['faylı silmək','delete the file'],['videonu göndərmək','send the video']
 ]){
  for(const [actor,predicate,head,mark] of [
   ['mən','istəyirəm','I want','.'],['biz','istəmirik',"We don't want",'.'],
   ['onlar','istədilər','They wanted','.'],['sən','istəmədin',"You didn't want",'.'],
   ['biz','istədik','Did we want','?'],['sən','istəyirsən','Do you want','?']
  ]){
   const a=actor[0].toLocaleUpperCase('az')+actor.slice(1)+' '+az+' '+predicate;
   const e=head+' to '+en;
   assert.equal(translate(a,'az',mark)?.en,e+mark,a);
   assert.equal(translate(e,'en',mark)?.az,a+mark,e);
   intentions+=2;
  }
 }
 const tasks=[
  ['çörək almağı','buy bread'],['işığı yandırmağı','turn on the light'],
  ['pəncərəni bağlamağı','close the window'],['qapını açmağı','open the door'],
  ['açarları götürməyi','take the keys'],['şəkli göndərməyi','send the photo'],
  ['məktuba cavab verməyi','reply to the letter'],['onlara zəng etməyi','call them'],
  ['dərmanı qəbul etməyi','take the medicine'],['sənədi imzalamağı','sign the document'],
  ['bir bilet almağı','buy a ticket'],['VÖEN-i daxil etməyi','enter the tax ID']
 ];
 let count=0;
 for(const [az,en] of tasks){
  for(const [predicate,opening,mark] of [
   ['unutma',"Don't forget",'.'],['unutdum','I forgot','.'],['unutmadım',"I didn't forget",'.'],
   ['unutduq','We forgot','.'],['unutdun','Did you forget','?'],['unutmadıq',"We didn't forget",'.']
  ]){
   const a=az[0].toLocaleUpperCase('az')+az.slice(1)+' '+predicate+mark;
   const e=opening+' to '+en+mark;
   assert.equal(recallReading(a,'az')?.en,e,a);
   assert.equal(recallReading(e,'en')?.az,a,e);
   count+=2;
  }
 }
 for(const t of ["Don't forget not to call me.","I don't remember buying bread.","Please remember me.",
  "She forgot what happened.","Don't forget your tin.","Don't forget to close the door and open the window.",
  "I forgot to turn off the lights when you leave.","Did you forget the keys at work?"])
  assert.equal(recallReading(t,'en'),undefined,t);
 for(const t of ['Mən qapını bağlamağı unutdun.','Qapını bağlamamağı unutma.','Qapını bağlamağı unutma?',
  'Sənədi imzalamağı unutma, amma göndərmə.','VÖEN-i ödəməyi unutma.','fin-ini yoxlamağı unutma.'])
  assert.equal(recallReading(t,'az'),undefined,t);
 assert.equal(await spelling('Qapini baglamagi unutma.','az'),'Qapını bağlamağı unutma.');
 assert.equal(await translateSelection('Sözümü kəsmə!',{before:'Bax. ',after:' Gözlə.'}),'Don’t interrupt me!');
 assert.equal((await translateDetailed("Remember to call me.\nDon't interrupt me.",'en')).text,
  'Mənə zəng etməyi unutma.\nSözümü kəsmə.');
 console.log('PASS',intentions,'two-way intentions,',count,'two-way reminders, command polarity, possession, Kainat, reader and API');
})().catch(e=>{console.error(e);process.exitCode=1});
