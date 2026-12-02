/* Original practice sentences for constructions heard in the four interview transcripts.
   The cue specifies the intended reading when other discourse markers could also fit. */
(function(root){
'use strict';
const items=[];
function signal(id,answer,others,note,rows){
 rows.forEach(([sentence,cue],i)=>items.push({id:id+'-'+(i+1),mode:'signals',topic:id,label:answer,sentence,cue,answer,others,note}));
}
signal('generally','ümumiyyətlə',['məsələn','həmin'],'Ümumiyyətlə widens the scope to the whole topic. With a negative, it can mean “at all”.',[
 ['___, sən podkastları harada dinləyirsən?','Ask about their listening habits in general.'],
 ['Mən o verilişə ___ baxmıram.','You never watch that programme at all.'],
 ['Söhbət tək bu məktəbdən getmir. Biz ___ təhsildən danışırıq.','Broaden the discussion to education as a whole.'],
 ['Bəs sən ___ bu fikirlə razısan?','Ask whether they agree with the idea in principle.']
]);
signal('example','məsələn',['deməli','həmin'],'Məsələn introduces one concrete case of a broader statement.',[
 ['Bəzi sözlər iki cür işlənir. ___, “açıq” həm qapıya, həm də rəngə aid ola bilər.','Give an example of a word with two uses.'],
 ['Şəhərdə sakit yerlər də var, ___, bizim küçənin sonundakı balaca bağ.','Name one particular quiet place.'],
 ['Bir neçə nəfər, ___, Aysel və Murad, artıq cavab yazıb.','Mention two people as examples.'],
 ['— Hansı mövzudan danışaq? — ___, Bakıda kirayə qiymətlərindən.','Offer rents in Baku as one possible topic.']
]);
signal('that-same','həmin',['artıq','ümumiyyətlə'],'Həmin points back to a particular person, place or thing already identified. It goes before the noun.',[
 ['Dünən bir həkimlə tanış oldum. Bu gün ___ həkim mənə zəng etdi.','The very same doctor called.'],
 ['Uşaq vaxtı bu küçədə yaşayırdıq. ___ küçənin adı indi başqadır.','Point back to the street you just mentioned.'],
 ['İki tarix təklif etdilər. Mən mayın beşini seçdim, çünki ___ gün işləmirəm.','You are free on that particular day.'],
 ['Müsahibədə bir kitabdan danışdınız. ___ kitabı haradan tapa bilərəm?','Ask about the specific book mentioned.']
]);
signal('actually','əslində',['məsələn','ona görə də'],'Əslində introduces the reality behind an impression or corrects an assumption.',[
 ['Elə bildim inciyib. ___, sadəcə yorğun imiş.','Correct your impression of why your friend was quiet.'],
 ['Hamı məni bakılı bilir. Mən ___ Şəkidə böyümüşəm.','Set the record straight about where you grew up.'],
 ['Kənardan asan görünür, amma ___ bu iş çox vaxt aparır.','Reveal what the work is actually like.'],
 ['— Bu sözü təzə öyrənmisən? — ___, çoxdan bilirəm, sadəcə işlətmirdim.','Gently correct the interviewer’s assumption.']
]);
signal('inference','deməli',['axı','məsələn'],'Deməli introduces what follows from the evidence: “so that means…”.',[
 ['İşıq yanır, qapı da açıqdır. ___, kimsə evdədir.','Draw a conclusion from two clues.'],
 ['— Son qatar artıq gedib. — ___, taksiyə minməliyik.','Work out what the news means for your journey.'],
 ['On nəfərdən səkkizi razıdır. ___, çoxluq bu təklifi dəstəkləyir.','State what the number implies.'],
 ['Sən də o konsertdə olmusan? ___, biz əvvəllər də eyni zalda olmuşuq.','Realize something from what your friend just told you.']
]);
signal('rephrase','yəni',['tutaq ki','bu arada'],'Yəni introduces a restatement or checks what someone meant.',[
 ['Görüşü təxirə salırıq, ___, bu gün görüşməyəcəyik.','Restate “postpone” in plain words.'],
 ['— Mən piyada gələcəyəm. — ___, səni maşınla götürməyim?','Check that you understood what the speaker wants.'],
 ['Sözün məcazi mənasını, ___, burada ifadə etdiyi fikri izah et.','Clarify which meaning you are asking for.']
]);
signal('consequence','ona görə də',['yeri gəlmişkən','tutaq ki'],'Ona görə də links an established reason to its consequence.',[
 ['Son avtobusu qaçırdıq. ___ evə piyada getdik.','State what happened as a result.'],
 ['Yazıda səs tonu eşidilmir. ___ bu cümlə bir az sərt görünür.','Explain the consequence of losing the tone of voice.'],
 ['Bu həftə gec işləyirəm. ___ görüşü şənbəyə saxlamışam.','Connect your schedule to your decision.']
]);
signal('reminder','axı',['məsələn','həmin'],'Axı appeals to something the listener knows or should take into account. It can express warmth, protest or insistence.',[
 ['Niyə piyada gedək? ___ yağış yağır!','Object by pointing out an obvious reason.'],
 ['Tələsmə, ___ hələ yarım saatımız var.','Reassure your friend by reminding them of the time.'],
 ['Mən bunu haradan bilim ___? Heç kim mənə deməyib.','Put the protest at the end: “How am I supposed to know?”']
]);
signal('hesitate','nə bilim',['ona görə də','həmin'],'Nə bilim can buy thinking time, introduce a tentative example or express genuine uncertainty.',[
 ['Bir hədiyyə alaq, ___, bəlkə bir kitab?','Hesitate aloud while thinking of a gift.'],
 ['— Niyə gəlmədi? — ___, özündən soruş.','Say informally that you have no idea.'],
 ['Harasa gedək də, ___, dəniz kənarına filan.','Think aloud while suggesting somewhere to go.']
]);
signal('opinion','məncə',['məsələn','həmin'],'Məncə marks a personal judgment compactly. It can also follow the judgment.',[
 ['___, ikinci variant qulağa daha təbii gəlir.','Give your personal opinion on the wording.'],
 ['Bu qədər gözləməyə dəyməz, ___.','Soften your judgment by adding “in my opinion” at the end.'],
 ['— Sən nə düşünürsən? — ___, qərarı bu gün verməyək.','Offer your own view on the decision.']
]);
signal('impression','mənə elə gəlir ki',['ona görə də','yeri gəlmişkən'],'Mənə elə gəlir ki introduces a whole clause as the speaker’s impression.',[
 ['___, o, sualı başqa cür başa düşdü.','Suggest a tentative interpretation of his reaction.'],
 ['___, bu söz danışıqda daha çox işlənir.','Frame a usage observation as an impression.'],
 ['___, sən hələ də o söhbəti düşünürsən.','Gently say what you sense about your friend.']
]);
signal('suppose','tutaq ki',['əslində','ona görə də'],'Tutaq ki sets up an imagined situation for the listener to reason about.',[
 ['___, sabah işıq söndü. Verilişi necə davam etdirəcəyik?','Pose a hypothetical power cut.'],
 ['___, Bakıdan köçməli oldun. Hansı şəhəri seçərdin?','Ask the listener to imagine having to move.'],
 ['___, bu fikir doğrudur. Bunu necə yoxlaya bilərik?','Assume the claim for the sake of argument.']
]);
signal('lets-say','deyək ki',['həmin','axı'],'Deyək ki invites the listener to try out an assumption, amount or example.',[
 ['___, büdcəmiz yüz manatdır. Nə ala bilərik?','Pick a hypothetical budget.'],
 ['Bir gün seçək, ___, gələn şənbə.','Suggest Saturday as a working example.'],
 ['___, qonaq suala cavab vermədi. Sonra nə soruşardın?','Imagine an interview taking this turn.']
]);
signal('aside','bu arada',['deməli','ümumiyyətlə'],'Bu arada can introduce an aside or something happening in the meantime.',[
 ['___, dünən adını çəkdiyin filmi tapdım.','Interrupt your current topic with a quick aside.'],
 ['Sən çayı süz, mən də ___ masanı yığışdırım.','Two people do things in the meantime.'],
 ['Yeri bron etdim. ___, Leyla da bizimlə gəlir.','Add a piece of side news about the outing.']
]);
signal('speaking-of','yeri gəlmişkən',['məncə','ona görə də'],'Yeri gəlmişkən picks up an association and introduces a related aside.',[
 ['Muzeydən söz düşdü. ___, orada yeni sərgi açılıb.','Use the mention of the museum to introduce related news.'],
 ['___, müəllimin bayaq dediyi kitab məndə var.','Make a by-the-way remark prompted by the lesson.'],
 ['Səninlə kinodan danışırıq, ___, o rejissor Bakıya gəlir.','Let the cinema discussion remind you of another detail.']
]);
signal('degree','o qədər də',['heç vaxt','mütləq'],'With a negative, o qədər də softens the degree: “not all that…”.',[
 ['Müsahibə pis deyildi, amma ___ maraqlı deyildi.','Give a lukewarm assessment of how interesting it was.'],
 ['Təkrar dinləyəndə gördüm ki, cümlə ___ çətin deyilmiş.','It turned out the sentence wasn’t all that difficult.'],
 ['Mən bu mövzunu ___ yaxşı bilmirəm.','Say your knowledge is limited without claiming total ignorance.']
]);
signal('already','artıq',['məsələn','məncə'],'Artıq marks a changed state. With a negative predicate it can mean “no longer”.',[
 ['Çıxmağa hazırlaşma, son avtobus ___ gedib.','The last bus has already gone.'],
 ['Əvvəllər tərcüməyə baxırdım, indi ___ ehtiyac qalmayıb.','You no longer need the translation.'],
 ['___ üçüncü dəfədir ki, bu ifadəni eşidirəm.','Mark that the count has now reached three.']
]);
signal('issue','məsələ',['imkan','münasibət'],'Məsələ names a matter to settle or a point at issue. O ayrı məsələdir sets one question aside.',[
 ['Pul tapdıq. Vaxt tapmaq isə ayrı ___dir.','Treat finding the time as a separate matter.'],
 ['Əsas ___ kimin haqlı olması deyil.','Identify the central issue.'],
 ['İclasda bir ___ də qaldırmaq istəyirəm.','Bring up one more matter at the meeting.']
]);
signal('relationship','münasibət',['imkan','məsələ'],'Münasibət qurmaq means to build a relationship. Context can also give münasibət the sense “attitude”.',[
 ['Yeni qonşularla yaxşı ___ qurmaq istəyirik.','Build a good relationship with the neighbours.'],
 ['Bu qərara ___ birmənalı deyil.','People’s attitude toward the decision is mixed.'],
 ['Müəllimlə tələbə arasında səmimi ___ yaranıb.','Describe a warm relationship that has developed.']
]);
signal('opportunity','imkan',['münasibət','məsələ'],'İmkan yaratmaq or imkan vermək gives someone the opportunity to do something.',[
 ['Bu söhbət mənə fikrimi izah etməyə ___ verdi.','It gave you the chance to explain yourself.'],
 ['Gənclərə öz layihələrini göstərmək üçün ___ yaradaq.','Create an opportunity for young people.'],
 ['Sual verməyə ___ olmadı, vaxtımız bitdi.','There was no opportunity to ask a question.']
]);
function grammar(id,label,note,rows){
 rows.forEach(([sentence,cue,answer,...others],i)=>items.push({id:id+'-'+(i+1),mode:'grammar',topic:id,label,sentence,cue,answer,others,note}));
}
grammar('gradual','-dıqca / -dikcə','This ending links a continuing or repeated action to a change. Vowel harmony gives -dıqca, -dikcə, -duqca or -dükcə.',[
 ['Uşaqlar ___, verdikləri suallar da dəyişir.','böyümək · As the children grow, their questions change.','böyüdükcə','böyüyən kimi','böyüyənə qədər'],
 ['Eyni müsahibəni ___, daha çox detal tuturam.','dinləmək · Each successive listen helps.','dinlədikcə','dinləmək əvəzinə','dinlədiyimə görə'],
 ['Bu yazıçını ___, yumorunu daha yaxşı anlayıram.','oxumaq · Understanding grows with continued reading.','oxuduqca','oxuyana qədər','oxuyan kimi'],
 ['Dostlarımla azərbaycanca ___, sözlər yadıma daha tez düşür.','danışmaq · With more speaking, recall gets easier.','danışdıqca','danışana qədər','danışmaq əvəzinə'],
 ['Günlər ___, qərarıma daha çox əmin olurdum.','keçmək · Confidence grew as the days went by.','keçdikcə','keçsə də','keçən kimi']
]);
grammar('as-said','dediyim kimi','The possessive ending identifies whose words or wishes you refer to. Kimi gives the sense “as” or “the way”.',[
 ['Mən bayaq ___, tarix hələ dəqiqləşməyib.','demək · As I said earlier.','dediyim kimi','dediyin kimi','dediyimə görə'],
 ['Sən ___, bu yol həqiqətən qısadır.','demək · As you told me.','dediyin kimi','dediyim kimi','deyən kimi'],
 ['Siz ___, əvvəlcə nümunələrə baxaq.','demək · As you said, addressing a guest politely.','dediyiniz kimi','dediyimiz kimi','dediyinizə görə'],
 ['Təəssüf ki, hər şey bizim ___ getmədi.','istəmək · Things didn’t go the way we wanted.','istədiyimiz kimi','istədiyiniz kimi','istəyən kimi'],
 ['Usta qapını mənim ___ düzəltdi.','göstərmək · The way I showed him.','göstərdiyim kimi','göstərdiyin kimi','göstərən kimi']
]);
grammar('concession','-sa da / -sə belə','The conditional ending plus da/də or belə concedes a point. Person goes before the separate particle.',[
 ['Vaxtım az ___, səni dinləyəcəyəm.','olmaq · Even though I have little time.','olsa da','olduqca','olana qədər'],
 ['Mən onunla razı ___, fikrini dinlədim.','olmamaq · Although I disagreed with her.','olmasam da','olmasan da','olmadığıma görə'],
 ['Sən dəvəti qəbul ___, yenə dost qalacağıq.','etməmək · Even if you turn it down.','etməsən belə','etməsəm belə','etmədiyin kimi'],
 ['Çox ___, son avtobusa çatmadıq.','tələsmək · Although we hurried.','tələssək də','tələssəniz də','tələsdiyimizə görə'],
 ['Qiymət ___, qərarımı dəyişməyəcəyəm.','düşmək · Even if the price falls.','düşsə belə','düşən kimi','düşdükcə']
]);
grammar('when','-anda / -əndə','This time clause tells you when the main action happens. The main verb supplies the tense.',[
 ['Dünən evə ___, qonaqlar hələ orada idilər.','çatmaq · When I arrived home yesterday.','çatanda','çatana qədər','çatmaq əvəzinə'],
 ['Mikrofonu ___, səs birdən kəsildi.','götürmək · When I picked up the microphone.','götürəndə','götürdükcə','götürməyə görə'],
 ['Çay ___, suyu əvvəlcə qızdırıram.','dəmləmək · When I make tea.','dəmləyəndə','dəmləyənə qədər','dəmləmək əvəzinə'],
 ['Sən ___, mən hələ iclasda idim.','zəng etmək · When you called, I was still in a meeting.','zəng edəndə','zəng etdikcə','zəng etsəm də']
]);
grammar('reason','-dığına görə','The person ending identifies who did it. The dative ending before görə turns the clause into a reason.',[
 ['Mən gec ___, söhbətin əvvəlini eşitmədim.','gəlmək · Because I arrived late.','gəldiyimə görə','gəldiyinə görə','gəlsəm də'],
 ['Sən məni ___ çox sağ ol.','gözləmək · Thank a friend for waiting for you.','gözlədiyinə görə','gözlədiyimə görə','gözləyənə qədər'],
 ['Bizə vaxt ___ sizə təşəkkür edirəm.','ayırmaq · Thank a guest politely for giving you their time.','ayırdığınıza görə','ayırdığımıza görə','ayıranda'],
 ['Yol bağlı ___, başqa küçədən getdik.','olmaq · The road closure caused the detour.','olduğuna görə','olsa belə','olan kimi'],
 ['Biz ünvanı səhv ___, başqa binaya getdik.','yazmaq · Because we wrote the address down incorrectly.','yazdığımıza görə','yazdığınıza görə','yazsaq da']
]);
grammar('ability','-a / -ə bilmək','The first verb names the action. Bil carries ability, tense and person. Spoken biləcəm corresponds to written biləcəyəm.',[
 ['Bilirdim ki, pul ___.','qazanmaq · I knew I would be able to earn money. Choose the spoken future.','qazana biləcəm','qazana bilirdim','qazanmışdım'],
 ['İndi ikimiz də bu mövzunu rahat ___.','izah etmək · We can explain it now.','izah edə bilirik','izah edə bildik','izah edə bilərsən'],
 ['Dünən səs zəif idi, son sözü ___.','eşitmək · I couldn’t hear the final word.','eşidə bilmədim','eşidə bilmədin','eşidə bilməyəcəyəm'],
 ['Sən sabah məşqə ___?','gəlmək · Will you be able to come tomorrow?','gələ biləcəksən','gələ bildin','gələ biləcəyəm'],
 ['O vaxt mən hələ sərbəst ___.','danışmaq · Back then I still couldn’t speak freely.','danışa bilmirdim','danışa bilməyəcəyəm','danışa bilirsən']
]);
grammar('instead','-maq / -mək əvəzinə','The infinitive before əvəzinə names the action that was replaced. The main verb tells you what happened instead.',[
 ['Cavabı təxmin ___, mətni bir də oxudum.','etmək · I reread the text instead of guessing.','etmək əvəzinə','edən kimi','etdiyimə görə'],
 ['Evdə ___, gəlin bir az gəzək.','oturmaq · Suggest walking instead of sitting at home.','oturmaq əvəzinə','oturanda','oturduqca'],
 ['O, sualı ___, tamam başqa mövzuya keçdi.','cavablandırmaq · He changed the subject instead of answering.','cavablandırmaq əvəzinə','cavablandıran kimi','cavablandırdığına görə'],
 ['Biz taksi ___, metroya mindik.','çağırmaq · We took the metro instead of calling a taxi.','çağırmaq əvəzinə','çağıranda','çağırdıqca']
]);
grammar('discussion','-dan / -dən söhbət gedir','The topic takes the ablative. In a longer noun phrase the ending goes on the last word. Getmir rules out a topic.',[
 ['Burada ___ söhbət gedir.','keyfiyyət · The discussion is about quality.','keyfiyyətdən','keyfiyyətə','keyfiyyəti'],
 ['Söhbət ___ gedir, qiymətdən yox.','xidmətin səviyyəsi · We’re talking about the standard of service.','xidmətin səviyyəsindən','xidmətin səviyyəsinə','xidmətin səviyyəsini'],
 ['Burada ___ söhbət getmir.','sənin qərarın · Your decision is not what’s at issue.','sənin qərarından','sənin qərarına','sənin qərarını'],
 ['Söhbət yeni müəllimlərin ___ gedir.','yetişdirilməsi · The subject is the training of new teachers.','yetişdirilməsindən','yetişdirilməsinə','yetişdirilməsini']
]);
grammar('immediate','-an / -ən kimi','The second action follows immediately. Kimi follows the participle directly.',[
 ['Evə ___, sənə zəng edəcəyəm.','çatmaq · I’ll call the moment I arrive.','çatan kimi','çatana qədər','çatdıqca'],
 ['Qapı ___, uşaq içəri qaçdı.','açılmaq · The child ran in the instant the door opened.','açılan kimi','açılana qədər','açıldıqca'],
 ['Səsi ___, hamı susdu.','eşitmək · Everyone fell silent immediately on hearing the sound.','eşidən kimi','eşidənə qədər','eşitmək əvəzinə']
]);
grammar('until','-ana / -ənə qədər','The dative form before qədər sets an endpoint. The main action continues up to that point.',[
 ['Mən evə ___, burada gözlə.','çatmaq · Keep waiting until I get home.','çatana qədər','çatan kimi','çatdıqca'],
 ['Yağış ___, kafedə qaldıq.','kəsmək · We stayed until the rain stopped.','kəsənə qədər','kəsən kimi','kəsdikcə'],
 ['Sən işi ___, mən yeməyi isti saxlayacağam.','bitirmək · I’ll keep the food warm until you finish.','bitirənə qədər','bitirən kimi','bitirsən də']
]);
grammar('allow-action','…masına / …məsinə imkan vermək','In uşağın danışmasına, uşağın names the speaker. Danış-ma-sı names that child’s speaking. The last -na puts the action in the dative required by imkan vermək.',[
 ['Uşağın fikrini ___ imkan ver.','bitirmək · Give the child a chance to finish their thought.','bitirməsinə','bitirməsini','bitirəndə'],
 ['Müəllim hər şagirdin sual ___ imkan verdi.','vermək · Every pupil got a chance to ask a question.','verməsinə','verməsini','verdikcə'],
 ['Səs-küy körpənin ___ imkan vermədi.','yatmaq · The noise kept the baby from sleeping.','yatmasına','yatmasını','yatarkən'],
 ['Qoy əvvəlcə Leyla danışsın. Onun sözünü ___ imkan ver.','demək · Let Leyla have her say first.','deməsinə','deməsini','deyəndə']
]);
grammar('while-or-progress','oxuyarkən / oxuduqca','-arkən / -ərkən puts one event inside the time of another. -dıqca and its vowel variants link continued or repeated action to a result.',[
 ['Kitabı ___ telefonuma zəng gəldi.','oxumaq · The phone rang once in the middle of my reading.','oxuyarkən','oxuduqca','oxuyana qədər'],
 ['Eyni hekayəni təkrar-təkrar ___ əvvəllər gözdən qaçırdığım detalları daha yaxşı görürəm.','oxumaq · With each reading, I notice more.','oxuduqca','oxumazdan əvvəl','oxuyana qədər'],
 ['Sahil boyunca ___ təsadüfən köhnə dostuma rast gəldim.','gəzmək · I happened to meet an old friend during a walk.','gəzərkən','gəzdikcə','gəzənə qədər'],
 ['Daha çox adamla ___ Bakı ləhcəsini başa düşmək mənim üçün getdikcə asanlaşır.','danışmaq · Understanding the Baku accent gets easier with practice.','danışdıqca','danışmazdan əvvəl','danışana qədər']
]);
grammar('asking-when-how-much','neçədə / neçəyə','Saat neçədə asks for the time of an event. Neçəyə with a verb such as almaq asks the price paid. Neçə counts things and takes a singular noun.',[
 ['Sabahkı müsahibə saat ___ başlayır?','Ask for the interview’s starting time.','neçədə','neçəyə','neçə'],
 ['Bu kitabı ___ almısan?','Ask a friend what they paid for this book.','neçəyə','neçəni','neçəsi'],
 ['Verilişin saat ___ bitəcəyini bilirsən?','Ask if someone knows what time the programme will end.','neçədə','neçəni','neçəsi'],
 ['Bu mövzuda ___ nəfərlə danışmısınız?','Ask an interviewer how many people they spoke to.','neçə','neçədə','neçəyə']
]);
grammar('embedded-questions','nə vaxt gələcəyini / gəlib-gəlmədiyini','A question inside a sentence can serve as the object of bilmək. In gələcəyini the future form carries a possessive ending and the object ending. Gəlib-gəlmədiyini asks whether the person came.',[
 ['Leylanın sabah nə vaxt ___ bilirsən?','gəlmək · Do you know when Leyla will arrive tomorrow?','gələcəyini','gəldiyini','gələcəyinə'],
 ['Qonağın artıq studiyaya ___ yoxla.','çatmaq · Check whether the guest has already arrived at the studio.','çatıb-çatmadığını','çatıb-çatmadığına','çatıb-çatmayacağını'],
 ['Sən dünən iclasdan niyə tez ___ mənə demədin.','çıxmaq · You didn’t tell me why you left the meeting early.','çıxdığını','çıxdığımı','çıxacağını'],
 ['Hələ sabah harada ___ qərar verməmişik.','görüşmək · We haven’t decided where we’ll meet tomorrow. Choose the form that goes with qərar vermək.','görüşəcəyimizə','görüşəcəyimizi','görüşdüyümüzə']
]);
root.SozClozeItems=items;
})(window);
