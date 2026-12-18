const assert=require('node:assert/strict');
(async()=>{
 const {clarify,restoreTerms}=await import('../dist/translator/context.js');
 const {repairWord}=await import('../dist/translator/typos.js');
 const {spelling}=await import('../dist/translator/text-normalization.js');
 // Real words are never typos: a one-letter neighbour must not replace them.
 for(const word of ['bizim','sənin','lakin','kimsə','həmin','onları','məndən','olursa','yayırsa','birini','hardan'])
  assert.equal(repairWord(word,'az'),word,word);
 assert.equal(await spelling('Bu bizim evimizdir, pulu çoxdur, lakin vaxtı yoxdur.','az'),'Bu bizim evimizdir, pulu çoxdur, lakin vaxtı yoxdur.');
 assert.equal(await spelling('Bu kitab sənin üçündür.','az'),'Bu kitab sənin üçündür.');
 // Spoken first-person futures keep the person.
 assert.equal(repairWord('olacam','az'),'olacağam');
 assert.equal(repairWord('öyrənəcəm','az'),'öyrənəcəyəm');
 assert.equal(repairWord('ayrılacayıq','az'),'ayrılacağıq');
 // Real typos are still repaired.
 assert.equal(repairWord('mpvcud','az'),'mövcud');
 assert.equal(repairWord('kitabxna','az'),'kitabxana');

 // Spoken and news-style wording before the model.
 assert.equal(clarify('Yaman yorulmuşam.','az'),'Çox yorulmuşam.');
 assert.equal(clarify('Yaman adamdır.','az'),'Yaman adamdır.');
 assert.equal(clarify('Oyun öncəsi sükut elan olunacaq.','az'),'Oyundan əvvəl sükut elan olunacaq.');
 assert.equal(clarify('Bayram öncəsi alış-veriş.','az'),'Bayramdan əvvəl alış-veriş.');
 assert.equal(clarify('Biz həftəsonu dağa gedəcəyik.','az'),'Biz həftə sonu dağa gedəcəyik.');
 // Place names stand in as well-known cities with the same endings, and come back after.
 assert.equal(clarify('Qardaşım Gəncədədir.','az'),'Qardaşım Cenevrədədir.');
 assert.equal(clarify('Qubaya gedirəm.','az'),'Ankaraya gedirəm.');
 assert.equal(clarify('Naxçıvandan gəldim.','az'),'Tehrandan gəldim.');
 assert.equal(clarify('Bakıya gedirəm.','az'),'Bakıya gedirəm.');
 assert.equal(restoreTerms('Qardaşım Gəncədədir.','My brother is in Geneva.','az'),'My brother is in Ganja.');
 assert.equal(restoreTerms('Naxçıvandan gəldim.','I came from Tehran.','az'),'I came from Nakhchivan.');
 assert.equal(restoreTerms('Cenevrəyə gedirəm.','I am going to Geneva.','az'),'I am going to Geneva.');

 // Kinship: baba is a grandfather, and ata with baba keeps the source order.
 assert.equal(restoreTerms('Babam bağda işləyir.','My father works in the garden.','az'),'My grandfather works in the garden.');
 assert.equal(restoreTerms('Atam və babam gəldi.','My father and father came.','az'),'My father and grandfather came.');
 assert.equal(restoreTerms('Babam atamdan yaşlıdır.','My father is older than my father.','az'),'My grandfather is older than my father.');
 assert.equal(restoreTerms('Atam evdədir.','My father is at home.','az'),'My father is at home.');
 assert.equal(restoreTerms('Bibim müəllimdir.','Bibi is a teacher.','az'),'My aunt is a teacher.');
 assert.equal(restoreTerms('Dayım Bakıda yaşayır.','My uncle lives in Bangkok.','az'),'My uncle lives in Baku.');
 // Sabah alone is tomorrow; sabah with səhər keeps the morning.
 assert.equal(restoreTerms('Onun ad günü sabahdır.','His birthday is in the morning.','az'),'His birthday is tomorrow.');
 assert.equal(restoreTerms('Sabahınız xeyir.','Good morning.','az'),'Good morning.');
 // Dogs bark, and a named dish stays in the sentence.
 assert.equal(restoreTerms('İt bütün gecə hürdü.','The dog was barmed all night.','az'),'The dog barked all night.');
 assert.equal(restoreTerms('Nənəm bizə dolma bişirdi.','My grandmother used to cook for us.','az'),'My grandmother cooked dolma for us.');
 assert.equal(restoreTerms('Nənəm plov bişirdi.','My grandmother cooked a pilaf.','az'),'My grandmother cooked a pilaf.');
 // Names, Caspian, in-laws, aunts and spoken forms (Dec 17 2026).
 assert.equal(clarify('Leylanı gördüm.','az'),'Annanı gördüm.');
 assert.equal(clarify('Rəşad müəllim gəldi.','az'),'Ryan müəllim gəldi.');
 assert.equal(clarify('Bahar gəldi.','az'),'Bahar gəldi.');
 assert.equal(clarify('Anamgilə gedirik.','az'),'Anamın evinə gedirik.');
 assert.equal(clarify('Xəzərdə üzdük.','az'),'Qara dənizdə üzdük.');
 assert.equal(clarify('Xəzər Universitetində oxuyur.','az'),'Harvard Universitetində oxuyur.');
 assert.equal(clarify('Baldızım deyir ki, köçüm.','az'),'Bacım deyir ki, köçməliyəm.');
 assert.equal(clarify('Xalam gəldi.','az'),'Dayım gəldi.');
 assert.equal(clarify('Təzə ev almısınız.','az'),'Siz yeni ev almısınız.');
 assert.equal(clarify('Kefim yoxdur.','az'),'Həvəsim yoxdur.');
 assert.equal(clarify('Uşaqlar yatıb, səs salma.','az'),'Uşaqlar yatır, səs-küy salma.');
 assert.equal(clarify('Bircə dəqiqə gözlə.','az'),'Bir dəqiqə gözlə.');
 assert.equal(clarify('Sən də tənhasan?','az'),'Sən də yalnızsan?');
 assert.equal(clarify('Mən öləm, düz deyirəm.','az'),'And içirəm, doğru deyirəm.');
 assert.equal(clarify('Allah xatirinə, bir dayan.','az'),'Allah xatirinə, bir dəqiqə gözlə.');
 assert.equal(clarify('Əşi, keç bunları.','az'),'Əşi, unut bunları.');
 assert.equal(clarify('Dəymə ona, qoy rahat olsun.','az'),'Toxunma ona, qoy rahat qalsın.');
 assert.equal(clarify('Ərköyün uşaqdır.','az'),'Korlanmış uşaqdır.');
 assert.equal(clarify('İnşallah gələcək.','az'),'İnşallah gələcək.');
 assert.equal(clarify('Novruz bayramı gəldi.','az'),'Novruz bayramı gəldi.');
 assert.equal(restoreTerms('Leylanı gördüm.','I saw Anna.','az'),'I saw Leyla.');
 assert.equal(restoreTerms('Xəzərdə üzdük.','We swam in the Black Sea.','az'),'We swam in the Caspian Sea.');
 assert.equal(restoreTerms('Baldızım deyir ki, köçüm.','My sister says I\'m moving.','az'),'My sister-in-law says I\'m moving.');
 assert.equal(restoreTerms('Xalam gəldi.','My uncle has arrived.','az'),'My aunt has arrived.');
 assert.equal(restoreTerms('Bibim isə bacımı sevir, amma arvadımdan zəhləsi gedir.','My aunt loves my sister, but he hates my wife.','az'),'My aunt loves my sister, but she hates my wife.');
 assert.equal(restoreTerms('Anam arvadımla yola getmir.','My mother doesn\'t go with my wife.','az'),'My mother doesn\'t get along with my wife.');
 assert.equal(restoreTerms('Evli olan bacım isə anamla yola getmir.','My sister, who is married, doesn\'t want to go with her mother.','az'),'My sister, who is married, doesn\'t get along with my mother.');
 assert.equal(restoreTerms('Videonu bəyənin!','Love the video!','az'),'Like the video!');
 assert.equal(restoreTerms('Səbr elə, hələ tezdir.','Be patient, it\'s too early.','az'),'Be patient, it\'s still early.');
 assert.equal(restoreTerms('Buranın bir yiyəsi var, ya yox?','Do you have a owner here or not?','az'),'Do you have an owner here or not?');
 assert.equal(restoreTerms('Uğurlar, imtahanın yaxşı keçsin.','Good luck, I hope the test will be good.','az'),'Good luck, I hope the test goes well.');
 assert.equal(restoreTerms('Sabah görüşə bilərik?','Can we see you tomorrow?','az'),'Can we meet tomorrow?');
 assert.equal(restoreTerms('Yaxşı ki, gəlmişik bura.','Luckily, we\'re here.','az'),'Good thing we\'re here.');
 assert.equal(restoreTerms('Dəymə ona, qoy rahat olsun.','Don\'t touch it, let it relax.','az'),'Leave it alone, let it be.');
 assert.equal(restoreTerms('Burada da sənin köməyin dəydi.','Your help has been helpful here.','az'),'Your help came in handy here.');
 // Darıxmaq, yola salmaq and reported wishes (round 4).
 assert.equal(restoreTerms('Sənin üçün çox darıxmışam.','I remember you a lot.','az'),'I miss you so much.');
 assert.equal(restoreTerms('Darıxıram.','It\'s boring.','az'),'I\'m bored.');
 assert.equal(restoreTerms('Qonaqları yola saldıq.','We met the guests.','az'),'We saw the guests off.');
 assert.equal(restoreTerms('Anam deyir ki, köçüm.','My mother says I have to move.','az'),'My mother says I should move.');
 assert.equal(restoreTerms('Bu arada, sabah gəlirəm.','Meanwhile, I\'m coming tomorrow.','az'),'By the way, I\'m coming tomorrow.');
 assert.equal(restoreTerms('Bircə dəqiqə gözlə.','Wait for a minute.','az'),'Wait a minute.');
 assert.equal(clarify('Qırağa qoy bunu.','az'),'Kənara qoy bunu.');
 assert.equal(clarify('Xatalı ölkədir.','az'),'Təhlükəli ölkədir.');
 // Comment-section phrases (round 5).
 assert.equal(clarify('Qardaş sən bir dünyasan','az'),'Qardaş sən əlasan');
 assert.equal(clarify('Qiymətlər göyə qalxıb','az'),'Qiymətlər çox artıb');
 assert.equal(clarify('Vallah düz deyir','az'),'Vallah, o haqlıdır');
 assert.equal(clarify('Necə gözəl səsdir, maşallah','az'),'Necə gözəl səsdir');
 assert.equal(clarify('Gülməkdən olurdum','az'),'Gülməkdən ölürdüm');
 assert.equal(restoreTerms('Allah sizi qorusun','God will protect you','az'),'May God protect you');
 assert.equal(restoreTerms('Super video, davam','Super video, continue','az'),'Super video, keep it up');
 assert.equal(restoreTerms('Necə gözəl səsdir, maşallah','What a beautiful sound','az'),'What a beautiful voice, mashallah');
 assert.equal(restoreTerms('Kim 2026-da izləyir?','Who watches in 2026?','az'),'Who\'s watching in 2026?');
 assert.equal(restoreTerms('Uşaqlar sabah məktəbə getmir?','Children don\'t go to school tomorrow.','az'),'Children don\'t go to school tomorrow?');
 assert.equal(restoreTerms('Vallah bilmirəm','Oh my God, I don\'t know','az'),'Honestly, I don\'t know');
 // Words typed without Azerbaijani letters.
 assert.equal(await spelling('Sesin cox xosdu','az'),'Səsin çox xoşdur');
 assert.equal(await spelling('Sesin cox xosdu. ALLAH SIZI QORUSUN','az'),'Səsin çox xoşdur. Allah sizi qorusun');
 assert.equal(await spelling('BIZ DƏ SIZI SEVIRIK','az'),'Biz də sizi sevirik');
 assert.equal(await spelling('QIZIM ÇOX GÖZƏLDIR','az'),'Qızım çox gözəldir');
 assert.equal(await spelling('ABŞ və NATO razılaşdı.','az'),'ABŞ və NATO razılaşdı.');
 assert.equal(await spelling('o gulmekden oldu','az'),'o gülməkdən oldu');
 assert.equal(await spelling('Onun dili uzundur','az'),'Onun dili uzundur');
 assert.equal(await spelling('haradan izleyirsiniz','az'),'haradan izləyirsiniz');
 assert.equal(await spelling('Bu ne biabirciliqdi','az'),'Bu nə biabırçılıqdır');
 // Spoken speech round 6: elə bilir, dəyməz, capitals, az qalsın.
 assert.equal(clarify('O elə bilir ki, hər şeyi bilir','az'),'O düşünür ki, hər şeyi bilir');
 assert.equal(clarify('Mən elə bilirdim ki, o gəlməyəcək','az'),'Mən düşünürdüm ki, o gəlməyəcək');
 assert.equal(clarify('Elə bildim ki, sən getmisən','az'),'Elə bildim ki, sən getmisən');
 assert.equal(clarify('Bir cihaz üçün dəyməz','az'),'Bir cihaz üçün buna dəyməz');
 assert.equal(restoreTerms('Az qalsın unudurdum','I\'ve almost forgotten','az'),'I almost forgot');
 assert.equal(await spelling('ONDA MƏNƏ DƏ VİDEO ÇƏKMƏK DÜŞƏR','az'),'Onda mənə də video çəkmək düşər');
 assert.equal(await spelling('Bu çox gözəldir. BƏLİ','az'),'Bu çox gözəldir. BƏLİ');
 // Round 7: chat, past perfect, kökə, spoken -dı, slang zor.
 assert.equal(clarify('Nə zor maşındı','az'),'Nə əla maşındır');
 assert.equal(clarify('İki saatdı səni gözləyirəm','az'),'İki saatdır səni gözləyirəm');
 assert.equal(clarify('Bir dənə maşın gəlsin','az'),'Bir maşın gəlsin');
 assert.equal(clarify('Yatmışdım','az'),'Mən yatmışdım');
 assert.equal(await spelling('İki saatdı səni gözləyirəm','az'),'İki saatdı səni gözləyirəm');
 assert.equal(await spelling('Ləzətdi','az'),'Ləzzətdir');
 assert.equal(restoreTerms('Mən onu görmüşdüm','I\'ve seen him','az'),'I had seen him');
 assert.equal(restoreTerms('O getmişdi','He\'s gone','az'),'He had gone');
 assert.equal(restoreTerms('Kökəni ver','Give the root','az'),'Give the bun');
 assert.equal(restoreTerms('Tıxacda qaldım','I\'m stuck in the','az'),'I\'m stuck in traffic');
 assert.equal(restoreTerms('Kafedə gözləyirəm','I\'m watching in the cafe','az'),'I\'m waiting at the cafe');
 assert.equal(restoreTerms('Qar yağır','It snows','az'),'It\'s snowing');
 // Round 8: chat sends, offers, cash, short replies.
 assert.equal(clarify('Şəkli at','az'),'Şəkli göndər');
 assert.equal(restoreTerms('Çay qoyum?','Let\'s make tea?','az'),'Shall I make tea?');
 assert.equal(restoreTerms('Kömək edim?','I\'ll help?','az'),'Shall I help?');
 assert.equal(restoreTerms('Narahatam','I\'m Worried','az'),'I\'m worried');
 assert.equal(restoreTerms('Pulu nağd verəcəm','I\'ll give the money','az'),'I\'ll pay in cash');
 // Round 9: vlog openings, wishes, siblings, bye for now.
 assert.equal(restoreTerms('mən Elgün və mən sizlərlə','I Elgun and I are with you','az'),'I\'m Elgun, and I\'m with you');
 assert.equal(restoreTerms('Bacı-qardaşınızla yola gedin.','Get along with your sister.','az'),'Get along with your brothers and sisters.');
 assert.equal(restoreTerms('Sabah görüşərik, hələlik','I\'ll see you tomorrow,','az'),'I\'ll see you tomorrow, bye for now');
 // Round 10: lowered names, dative needs, manats, old sayings.
 assert.equal(restoreTerms('Salam, mən Elgünəm','Hello, I\'m elgun','az'),'Hello, I\'m Elgun');
 assert.equal(clarify('Sənə lazım olmaya bilər, amma Azərbaycana lazımdır','az').includes('ehtiyacı var'),true);
 assert.equal(clarify('Mənə su lazımdır','az'),'Mənə su lazımdır');
 assert.equal(restoreTerms('Bu 5 manatdır','It\'s 5 bucks','az'),'It\'s 5 manats');
 assert.equal(restoreTerms('Ataların belə bir sözü var:','The Fathers have a saying:','az'),'There is an old saying:');
 // Round 11: errands, offers, shall we, living, medicine, well done.
 assert.equal(restoreTerms('Taksi çağırım?','Call me a taxi?','az'),'Shall I call a taxi?');
 assert.equal(restoreTerms('Harada görüşək?','Where do we meet?','az'),'Where shall we meet?');
 assert.equal(restoreTerms('Çörəkpulu qazanmaq çətindir.','It\'s hard to make bread.','az'),'It\'s hard to make a living.');
 assert.equal(restoreTerms('Ev almaq istəyirəm, amma pulum çatmır.','I want to buy a house, but I don\'t have money.','az'),'I want to buy a house, but I can\'t afford it.');
 assert.equal(restoreTerms('Təbrik edirəm, halal olsun!','Congratulations, it\'s legal!','az'),'Congratulations, well done!');
 assert.equal(restoreTerms('Sağ tərəfdə saxla.','Keep it on the right side.','az'),'Stop on the right.');
 assert.equal(clarify('Toplantı neçədədir?','az'),'Toplantı saat neçədədir?');
 // Round 12: English into Azerbaijani chat.
 assert.equal(restoreTerms('Are you busy?','- Məşğulsunuz?','en'),'Məşğulsunuz?');
 assert.equal(restoreTerms('See you tomorrow at five.','Yarın beşdə görüşərik.','en'),'Sabah beşdə görüşərik.');
 assert.equal(restoreTerms('We are so sorry for your loss.','Məğlubiyyətə görə çox üzülük.','en'),'Başınız sağ olsun.');
 // Round 13: family, mourning, feelings, weddings.
 assert.equal(restoreTerms('Babam dünyasını dəyişib.','My grandfather changed the world.','az'),'My grandfather passed away.');
 assert.equal(restoreTerms('Əsəbiləşmə, sakit ol.','Get angry, shut up.','az'),'Don\'t get angry, calm down.');
 assert.equal(restoreTerms('Toyda çox oynadıq.','We played a lot in the game.','az'),'We danced a lot at the wedding.');
 assert.equal(restoreTerms('Toya gəlin!','Let\'s get to the wedding!','az'),'Come to the wedding!');
 // Round 14: passives, tomorrow, seats, cards, tickets.
 assert.equal(clarify('Paltarlar yuyulub, ütülənməyib hələ.','az'),'Paltarlar yuyulub, amma hələ ütülənməyib.');
 assert.equal(restoreTerms('Görüş sabaha təxirə salındı.','The meeting was postponed in the morning.','az'),'The meeting was postponed until tomorrow.');
 assert.equal(restoreTerms('Sabah səhər gəl.','Come in the morning.','az'),'Come tomorrow morning.');
 assert.equal(restoreTerms('Yol təmir olunur.','The road is repaired.','az'),'The road is being repaired.');
 assert.equal(restoreTerms('Ödəniş təsdiqlənmədi, bir də yoxlayın.','The payment has not been confirmed, and check again.','az'),'The payment has not been confirmed. Check again.');
 assert.equal(restoreTerms("I've been invited to their wedding.",'Onların nikahına dəvət olunmuşam.','en'),'Onların toyuna dəvət olunmuşam.');
 assert.equal(restoreTerms('Sorry, this seat is taken.','Bağışlayın, bu yer alındı.','en'),'Bağışlayın, bu yer tutulub.');
 assert.equal(restoreTerms('My card got declined at the store.','Mağazada kartım aşağı düşdü.','en'),'Mağazada kartımdan ödəniş keçmədi.');
 // Dec 18: Russian-loan street words.
 assert.equal(clarify('Malades, yaxşı oynadın!','az'),'Afərin, yaxşı oynadın!');
 assert.equal(clarify('Axşamlar xalturka edir.','az'),'Axşamlar əlavə pul qazanır.');
 assert.equal(restoreTerms('Səhər probkada qaldım.','I stayed Səhər in the traffic jam.','az'),'I got stuck in traffic this morning.');
 assert.equal(restoreTerms('Otkat istədi.','He asked for a bribe.','az'),'He asked for a kickback.');
 assert.equal(restoreTerms('Bu oğlan qıjıdır.','This is the boy.','az'),'This boy is a chav.');
 assert.equal(restoreTerms('Onun pravası yoxdur.',"He doesn't have a prava.",'az'),"He doesn't have a driving licence.");
 assert.equal(restoreTerms('Blin, telefonum yoxdur.',"Pancake, I don't have a phone.",'az'),"Damn, I don't have a phone.");
 // Dec 18: emphatic elə, siz Allah, sən öl, başı çatmır, kompleks.
 assert.equal(clarify('Nə eləyirsən elə?','az'),'Nə eləyirsən?');
 assert.equal(restoreTerms('Nə eləyirsən elə?','What are you doing?','az'),'What on earth are you doing?');
 assert.equal(restoreTerms('Nə istəyirsən elə?','What do you want?','az'),'What exactly do you want?');
 assert.equal(clarify('Nə istəyirsən, elə.','az'),'Nə istəyirsən et.');
 assert.equal(clarify('Onun başı bu işlərə çatmır.','az'),'O bu işləri başa düşmür.');
 assert.equal(clarify('Mənim ağlım çatmır.','az'),'Mən başa düşmürəm.');
 assert.equal(restoreTerms('Siz Allah, bir az səbr edin.','Please, please, be patient.','az'),'Please, be patient.');
 assert.equal(restoreTerms('Çox kompleksli adamdır.',"He's a very complex guy.",'az'),"He's a very insecure guy.");
 console.log('translation-az-repairs: ok');
})().catch(error=>{console.error(error);process.exit(1);});
