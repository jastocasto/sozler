const assert=require('node:assert/strict');
(async()=>{
 const {instructionSteps,clarify,restoreTerms,sentenceBoundaries,protectLiterals,translationChecks,scheduleReading}=await import('../dist/translator/context.js');
 assert.equal(clarify('Bunu siz də görürsüz?','az'),'Bunu siz də görürsünüz?');
 assert.equal(clarify('Sabah gedəcəm.','az'),'Sabah gedəcəyəm.');
 assert.equal(clarify('Paltaryuyan maşın almısız?','az'),'Paltaryuyan maşın almısınızmı?');
 assert.equal(clarify('Nə almısız?','az'),'Nə almısınız?');
 assert.equal(clarify('Açılış mərasimi neçədədir','az'),'Açılış mərasimi saat neçədədir?');
 for(const question of ['Sabahkı oyun haradadır','Bu çanta neçəyədir']){
  assert.equal(clarify(question,'az'),question+'?');
 }
 for(const input of ['Cədvəldə bir neçə vaxt var','Hər hansı cavab məqbuldur','Kim gəlsə, çay ver','Onun kimi işləyir','Qatarın neçədə gəldiyini bilirəm','Bu dərmanı neçədə bir içirsən.','Bilmirəm qatar neçədə gəlir','Mən soruşdum qatar neçədə gəlir','Bu avtobus neçədə bir gəlir']){
  assert.equal(clarify(input,'az'),input);
 }
 assert.equal(clarify('Qatar neçədə gəlir','az'),'Qatar saat neçədə gəlir?');
 assert.equal(clarify('Axşam neçədə qayıtdın?','az'),'Axşam saat neçədə qayıtdın?');
 assert.equal(clarify('İşdən saat neçədə çıxırsan?','az'),'İşdən saat neçədə çıxırsan?');
 assert.equal(scheduleReading('Sabah neçədə görüşək','az'),'What time should we meet tomorrow?');
 assert.equal(scheduleReading('What time shall we set off tomorrow morning?','en'),'Sabah səhər saat neçədə yola düşək?');
 assert.equal(scheduleReading('Bu axşam saat neçədə başlayaq?','az'),'What time should we start this evening?');
 assert.equal(scheduleReading('What time did we set off tomorrow morning?','en'),'');
 assert.equal(scheduleReading('Neçədə görüşməyək?','az'),'');
 assert.equal(clarify('Bu nədir','az'),'Bu nədir?');
 for(const input of ['Bu nədir.', 'Bilmək istəyirəm niyə', 'Bu qüsursuz və uğursuz işdir.', 'gəlirsiz ailə', 'Kod: A_edəcəm_2', 'https://example.org/almısınız?', 'edəcəm@example.org']){
  assert.equal(clarify(input,'az'),input);
 }
 assert.equal(clarify('İslahatlar arxa plana keçməyəcək.','az'),'İslahatlar daha az diqqət çəkməyəcək.');
 assert.equal(clarify('Education took a back seat to tourism.','en'),'Education received less attention than tourism.');
 assert.equal(clarify('He took a back seat in the car.','en'),'He took a back seat in the car.');
 assert.deepEqual(instructionSteps('As you cook dinner, stir gently, allowing the sauce to thicken as you prepare the salad.'),[
  'While you cook dinner, stir gently.','While you prepare the salad, allow the sauce to thicken.'
 ]);
 assert.deepEqual(instructionSteps('Pause here, allowing the visitors to catch up!'),['Pause here.','Allow the visitors to catch up!']);
 for(const text of ['The driver paused, allowing the visitors to catch up.','Do not pause, allowing the visitors to catch up.','As you know, wait here, allowing the visitors to catch up.','Read the schedule, allowing for delays.']){
  assert.equal(instructionSteps(text),null);
 }
 assert.deepEqual(instructionSteps('Pause here, allowing them to do as you promised.'),['Pause here.','Allow them to do as you promised.']);
 const {readings}=await import('../dist/translator/register.js');
 assert.equal(clarify('All evening classes are full.','en'),'All evening classes are full.');
 assert.equal(clarify('We danced all evening.','en'),'We danced all evening long.');
 assert.equal(clarify('Bir göz qırpımında qayıtdı.','az'),'Bir göz qırpımında qayıtdı.');
 assert.equal(clarify('I meditate on a mat.','en'),'I meditate on a mat.');
 assert.equal(clarify('We meditate on their experience.','en'),'We reflect on their experience.');
 assert.equal(clarify('Dəvətinizə görə təşəkkür eləyirəm.','az'),'Dəvətinizə görə təşəkkür edirəm.');
 assert.equal(clarify('Bu sözü necə tələffüz eləyirlər?','az'),'Bu sözü necə tələffüz edirlər?');
 assert.equal(clarify('She gave them a hand with the suitcases.','en'),'She helped them with the suitcases.');
 assert.equal(clarify('Take your time to mean the hours on your invoice.','en'),'Take your time to mean the hours on your invoice.');
 assert.equal(clarify('The bowl fell out of the blue cupboard.','en'),'The bowl fell out of the blue cupboard.');
 assert.equal(clarify('Qalibiyyət silsiləsindən yazmışdılar.','az'),'Qələbə seriyasından yazmışdılar.');
 assert.equal(restoreTerms('It rose by five per cent.','Beş faiz artdı.','en'),'Beş faiz artdı.');
 assert.equal(restoreTerms('I found 67 cents.','67 qəpik tapdım.','en'),'67 sent tapdım.');
 assert.equal(restoreTerms('I found 67 qapiks and ten cents.','67 qəpik və on sent tapdım.','en'),'67 qəpik və on sent tapdım.');
 assert.equal(restoreTerms('Sistemli skleroz','Systemic sclerosis','az'),'Systemic sclerosis');
 assert.equal(scheduleReading('İmtahanı sabaha keçirməyəcəyik.','az'),"We won't move the exam to tomorrow.");
 assert.equal(scheduleReading("They’ve moved the concert to next Friday.",'en'),'Konserti gələn cüməyə keçiriblər.');
 assert.equal(scheduleReading('Bu gün dərs keçirdik.','az'),'');
 assert.equal(scheduleReading('We moved the meeting to next week?','en'),'');
 const url='https://example.org/q?word=günəş';
 const text='📗 Open '+url+'. Then email a+b@example.org.';
 const parts=[...new Intl.Segmenter('en',{granularity:'sentence'}).segment(sentenceBoundaries(text))];
 assert.deepEqual(parts.map(p=>text.slice(p.index,p.index+p.segment.length)),['📗 Open '+url+'. ','Then email a+b@example.org.']);
 const retry=protectLiterals(text,'The addresses changed.');
 assert.equal(retry.restore('ZXQ71001 / ZXQ71002'),url+' / a+b@example.org');
 assert.equal(retry.restore('ZXQ71001 only'),null);
 assert.equal(retry.restore('ZXQ71001 ZXQ71001 ZXQ71002'),null);
 assert.equal(protectLiterals(text,text),null);
 assert.equal(restoreTerms('The driver opened the door.','Sürücüyə qapını açdı.','en'),'Sürücü qapını açdı.');
 assert.equal(restoreTerms('The cook washed the plates.','Aşpaza boşqabları yudu.','en'),'Aşpaz boşqabları yudu.');
 assert.equal(restoreTerms('The driver was given the key.','Sürücüyə açar verdilər.','en'),'Sürücüyə açar verdilər.');
 for(const value of ['https://example.org/kitab?title=night','www.example.org/read','a+b@example.org']){
  const translated=value+' ünvanına baxın.';
  assert.equal(restoreTerms('Check '+value+'.',translated,'en'),translated);
 }
 assert.equal(restoreTerms('Call me.','indi mənə zəng et.','en'),'İndi mənə zəng et.');
 assert.deepEqual(translationChecks('400 000 nəfər saat 16:45-də','400,000 people at 16:45','az'),[]);
 assert.match(translationChecks('I sent 42 copies.','Nüsxələri göndərdim.','en')[0],/42/u);
 assert.deepEqual(readings('We have two tickets.','en'),[]);
 assert.deepEqual(readings('Yes, we are.','en'),[]);
 assert(readings('We have sent the report.','en').some(r=>r.text==="We've sent the report."));
 assert.equal(clarify('It is raining cats and dogs, then raining cats and dogs again.','en'),'It is raining heavily, then raining heavily again.');
 assert.equal(clarify('We are training cats and dogs.','en'),'We are training cats and dogs.');
 assert.equal(clarify('Yes. Take your time!','en'),'Yes. There is no need to hurry!');
 const ref=protectLiterals('Order AA-234, not 4AB-56.','The code was lost.');
 assert.equal(ref.masked,'Order ZXQ71001, not 4AB-56.');
 assert.equal(ref.restore('Kod ZXQ71001'), 'Kod AA-234');
 assert.equal(clarify('Sən nə hiss eləyirdin?','az'),'Sən nə hiss edirdin?');
 assert.equal(clarify('Zəng eləmirik, dəvət eləməyəcəyik.','az'),'Zəng etmirik, dəvət etməyəcəyik.');
 assert.equal(clarify('Burdan çıxanda sənə zəng eləyəcəm.','az'),'Buradan çıxanda sənə zəng edəcəyəm.');
 assert.equal(clarify('Elə bil bunu hər dəfə belə eləyirdi.','az'),'Elə bil bunu hər dəfə belə eləyirdi.');
 assert.equal(clarify('Bunu müqayisə eləyəcəyik.','az'),'Bunu müqayisə edəcəyik.');
 assert.equal(clarify('Müzakir edəcək, sonra təmir eləyəcək.','az'),'Müzakirə edəcək, sonra təmir edəcək.');
 assert.equal(clarify('Fəhr etiketi','az'),'Fəhr etiketi');
 assert.equal(clarify('Evi yığışdırmaqla məşğul idi.','az'),'Evi səliqəyə salmaqla məşğul idi.');
 assert.equal(restoreTerms('Özlərini tərifləməyi sevmirlər.',"They don't like expressing themselves.",'az'),"They don't like praising themselves.");
 assert.equal(restoreTerms('Özlərini ifadə etməyi sevirlər.','They like to express themselves.','az'),'They like to express themselves.');
 const {clauseReading,retainName}=await import('../dist/translator/clause-readings.js');
 const {clockReading}=await import('../dist/translator/clock-readings.js');
 for(const input of ['You must not have heard me.','You must not only read the questions.','I almost always took the bus.'])
  assert.equal(clauseReading(input,'en'),null);
 assert(!clauseReading('She nearly dropped her phone off at the shop.','en').input.includes(' lost '));
 assert.equal(clauseReading('Sən demə, mən deyərəm.','az').render(''),"Don't say anything. I'll say it.");
 assert.equal(readings('Sən demə, biz danışaq.','az').length,0);
 assert.equal(clauseReading('Sən demə ki, hamı razıdır.','az'),null);
 assert.equal(clauseReading('Gərək sabah gedəydim.','az',{optatives:new Map()}),null);
 assert.equal(clauseReading('Fortunately, Leyla called.','en').render('Leyla zəng etdi.'),'Yaxşı ki, Leyla zəng etdi.');
 assert.equal(retainName('It turns out Alyssa has already registered.','Aysel'),'It turns out Aysel has already registered.');
 assert.equal(retainName('It turns out she has already registered.','Aysel'),'It turns out she has already registered.');
 assert.equal(clockReading('Saat on ikiyə on beş dəqiqə qalıb.','az'),"It's a quarter to twelve.");
 assert.equal(clockReading("It's nearly three o'clock.",'en'),'Saat üçə az qalıb.');
 assert.equal(clockReading("It's 37 minutes to nine.",'en'),'Saat doqquza otuz yeddi dəqiqə qalıb.');
 assert.equal(clockReading('Saat on birə qırx iki dəqiqə qalıb.','az'),"It's forty-two minutes to eleven.");
 assert.equal(clockReading('It is nearly three kilograms.','en'),null);
 assert.equal(clockReading('Saat üçə az qalıb, amma hələ vaxt var.','az'),null);
 assert.equal(restoreTerms('Vaxtında xəbər verdi.','She told me at the time.','az'),'She told me in time.');
 assert.equal(restoreTerms('O vaxt biz burada idik.','We were here at the time.','az'),'We were here at the time.');
 assert.equal(restoreTerms('Ünvanınızı yoxlayın.','Check your title.','az'),'Check your address.');
 assert.equal(restoreTerms('Kitabın başlığını yoxlayın.','Check the title.','az'),'Check the title.');
 const {sensesFor,senseRetry,formatSenseSelection}=await import('../dist/translator/word-senses.js');
 for(const [source,text] of [
  ['az','Quşlar qaz borusunun üstündə oturmuşdular.'],
  ['az','Zəncəfilin kökünü salata əlavə et.'],
  ['az','Sığınmaq üçün yer axtarır.'],
  ['en','The construction crane stood above the birds.'],
  ['en','Please seal the container before swimming.'],
  ['en','Dr. Crane described the wings.'],
  ['en','Read https://site.example/cranes near the birds.'],
  ['en','The crane was silent. The birds spread their wings.']
 ])assert.deepEqual(await sensesFor(text,source),[],text);
 const mixed='Qaz borusunun yanında iki qaz üzürdü.';
 const geese=await sensesFor(mixed,'az');
 assert.deepEqual(geese.map(p=>p.token.start),[mixed.lastIndexOf('qaz')]);
 const gooseRetry=senseRetry(mixed,geese,'Two gases floated next to the gas pipe.');
 assert.equal(gooseRetry.rewrite(),'Qaz borusunun yanında iki ördək üzürdü.');
 assert.equal(gooseRetry.restore('Two ducks swam next to the gas pipe.'),'Two geese swam next to the gas pipe.');
 assert.equal(gooseRetry.restore('They swam next to the gas pipe.'),null);
 assert.equal(gooseRetry.restore('Two ducks swam past other ducks.'),null);
 assert.equal(senseRetry(mixed,geese,'Two geese swam next to the gas pipe.'),null);
 assert.equal(formatSenseSelection('and geese',geese,'qaz',''), 'geese');
 const location='Daxmaya sığındıq.';
 const shelter=senseRetry(location,await sensesFor(location,'az'),'We went to the hut.');
 assert.equal(shelter.rewrite(),'Daxmada sığınacaq tapdıq.');
 assert.equal(shelter.rewrite(8,location.length),'sığınacaq tapdıq.');
 const price='We saw 12 seals swimming nearby.';
 const seals=senseRetry(price,await sensesFor(price,'en'),'Yaxınlıqda üzən 12 möhür gördük.');
 assert.equal(seals.restore('Yaxınlıqda üzən delfinləri gördük.'),null);
 const {habitGrammarFor,habitAlternative}=await import('../dist/translator/habit-readings.js');
 const habit=await habitGrammarFor("I'm used to walking.",'en');
 assert.ok(habit);
 for(const input of ['The knife is used to cut bread.','I used the bus to get to school.',
  'I am used to reading glasses.','I used to walk when it rained.']){
  assert.equal(await habit(input,'en'),null,input);
 }
 const becoming=await habit("I'm getting used to living alone.",'en');
 assert.equal(becoming.render('Tək yaşamaq istəyirəm.'),'Tək yaşamağa öyrəşirəm.');
 assert.equal(becoming.render('Tək yaşamaq istəyirik.'),null);
 assert.equal(becoming.render('Tək yaşayır.'),null);
 assert.equal(await habit('Mən buna öyrəşmişəm.','az'),null);
 assert.equal(await habit('Dedi ki, o tək yaşamağa öyrəşib.','az'),null);
 const familiar=await habit('Tək yaşamağa öyrəşmişik.','az');
 assert.equal(familiar.render('We want to live alone.'),'We are used to living alone.');
 assert.equal(familiar.render('They want to live alone.'),null);
 assert.equal(familiar.render('We want to quickly leave.'),null);
 assert.equal((await habitAlternative('Tək yaşamağa öyrəşmisinizmi?','az')).text,'Tək yaşamağa alışmısınızmı?');
 assert.equal((await habitAlternative('I am used to working late.','en')).text,'I am accustomed to working late.');
 assert.equal(await habitAlternative('I used to work late.','en'),null);
 assert.equal(await habitAlternative('Bu səsə alışdım.','az'),null);
 const {timeFrame,timeAlternative}=await import('../dist/translator/time-readings.js');
 globalThis.window=globalThis; // The shared conjugation-data asset uses the browser global.
 const arrival=await timeFrame('Wait here until I get back.','en');
 assert.equal(arrival.review('Mən qayıdana qədər burada gözləyin.'),'Mən qayıdana qədər burada gözləyin.');
 assert.equal(arrival.review('Qayıdana qədər burada gözləyin.'),null);
 assert.equal(arrival.render('Burada gözləyin.'),'Mən qayıdana qədər burada gözləyin.');
 const named=await timeFrame('Leyla will wait here until I arrive.','en');
 assert.equal(named.render('Leyla burada gözləyəcək.'),'Mən gələnə qədər Leyla burada gözləyəcək.');
 const rain=await timeFrame('Yağış kəsən kimi evdən çıxdıq.','az');
 assert.equal(rain.review('We left the house as soon as it rained.'),null);
 assert.equal(rain.render('We left the house.'),'We left the house as soon as the rain stopped.');
 const ordinary=await timeFrame('Sən qayıdana kimi kitabı oxuyacağam.','az');
 assert.equal(ordinary.review("I'll read the book when you come back."),"I'll read the book until you come back.");
 for(const [s,lang] of [['He works until six.','en'],['Call me as soon as possible.','en'],['O, müəllim kimi işləyir.','az'],
  ['O, qaçan kimi görünür.','az'],['İstər-istəməz güldük.','az'],['Gələn kimi nə vaxt gedəcəyini soruş.','az']]){
  assert.equal(await timeFrame(s,lang),null,s);
 }
 assert.equal((await timeAlternative('Evə çatan kimi mənə xəbər ver.','az')).text,'Evə çatar-çatmaz mənə xəbər ver.');
 assert.equal((await timeAlternative('Qayıdana qədər gözlə.','az')).text,'Qayıdana kimi gözlə.');
 assert.equal((await timeAlternative('Call me as soon as you get home.','en')).text,'Call me the moment you get home.');
 assert.equal(await timeAlternative('As soon as possible.','en'),null);
 assert.equal(restoreTerms('Burada növbədə gözlədik.','We waited for the next one.','az'),'We waited in line.');
 assert.equal(restoreTerms('Növbəti avtobusu gözlədik.','We waited for the next bus.','az'),'We waited for the next bus.');
 console.log('PASS translation idioms, grammatical contrasts, currency, protected text, register and checks.');
})().catch(error=>{console.error(error);process.exitCode=1;});
