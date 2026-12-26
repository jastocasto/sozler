/* Authored mini-lessons. Brackets mark the chunk to retrieve. IDs and row
   positions are durable study keys. Extend a lesson without reordering it. */
(function(root){
'use strict';
const chapters=[
 ['Evdə','Ev, ailə və süfrə'],
 ['Görüşək?','Vaxt, yol və planlar'],
 ['Söhbət','Xahişlər və gündəlik cavablar'],
 ['Hal şəkilçiləri','Fellə birlikdə öyrən'],
 ['İki hərəkət','Hadisələri birləşdir'],
 ['Öz fikrin','Daha uzun danış']
];
const units=[
 ['aile','Ay nənə!', 'Call someone and answer warmly.',
  'Ay gets someone’s attention. In some families a grandparent answers with can and echoes their own family title. The child is still the one being addressed.',
  'ay nənə',[
   ['[Ay nənə]!', 'Grandma!'],
   ['[Can, nənə], nə olub?', 'Yes, sweetheart, what’s wrong?', ['Can','Canım'], 'Nənə cavab verir.'],
   ['[Ay baba], hardasan?', 'Grandpa, where are you?', ['Ay baba, haradasan?']],
   ['[Can, baba], səni eşidirəm.', 'Yes, sweetheart, I hear you.', ['Can','Canım'], 'Baba cavab verir.']
  ],'Nənəni səslə. Sonra onun yerinə cavab ver.','Ay nənə! — Can, nənə?'],
 ['sufre','Süfrə başında','Know when to say bismillah.',
  'Bismillah means “in the name of God.” Someone may say it before eating. At the table it can invite others to start. With a startled tone it can express surprise.',
  'bismillah',[
   ['Uşaqlar, [bismillah]!', 'Help yourselves, everyone!'],
   ['[Bismillah], bu nə səsdir?', 'Good heavens, what’s that noise?'],
   ['Yemək çox dadlıdır, [əlinə sağlıq]!', 'The food is delicious. Thanks for making it!', ['əllərinə sağlıq']],
   ['Hazırsansa, [bismillah]!', 'If you’re ready, go ahead!']
  ],'Sənə yemək hazırlayan adama təşəkkür et.','Əlinə sağlıq, çox dadlı idi!'],
 ['qonaq','Xoş gəlmisən','Welcome a guest and offer something.',
  'Use -sən for one familiar guest and -siniz for a group or polite address. Xoş gördük is a customary reply to a welcome.',
  'xoş gördük',[
   ['[Xoş gəlmisən], Aysel!', 'Welcome, Aysel!'],
   ['[Xoş gördük], necəsiniz?', 'Good to see you. How are you?'],
   ['Bir stəkan çay [istəyirsən]?', 'Would you like a glass of tea?', ['istəyərsən']],
   ['Dostlar, [xoş gəlmisiniz]!', 'Welcome, friends!']
  ],'İki dostunu qarşıla və çay təklif et.','Xoş gəlmisiniz! Çay istəyirsiniz?'],
 ['vaxt','Saat neçədə?','Set a time without mixing up the hour.',
  'Neçədə asks “at what time?” For half past five, look ahead to six. Altının yarısı is 5:30, and altının yarısında means at 5:30.',
  'saat',[
   ['Saat [neçədə] görüşək?', 'What time shall we meet?'],
   ['Saat [beşdə] görüşək.', 'Let’s meet at five.'],
   ['Saat [altının yarısında] gəl.', 'Come at half past five.'],
   ['Saat [səkkizin yarısında] çıxıram.', 'I leave at half past seven.']
  ],'Dostuna axşam saat 18:30-da görüşməyi təklif et.','Axşam saat yeddinin yarısında görüşək?'],
 ['yol','Hara gedirsən?','Distinguish going to, being at and coming from a place.',
  'A destination takes -a or -ə. A location takes -da or -də. A starting point takes -dan or -dən. Bakı adds y before a destination ending.',
  'getmək',[
   ['İndi [evə] gedirəm.', 'I’m going home now.'],
   ['Bu gün [evdə] işləyirəm.', 'I’m working at home today.'],
   ['Səhər [evdən] çıxdım.', 'I left home this morning.'],
   ['Sabah [Bakıya] qayıdıram.', 'I’m returning to Baku tomorrow.']
  ],'Haradan hara getdiyini de.','İşdən evə gedirəm.'],
 ['plan','Qismət olsa','Make plans without promising too much.',
  'Qismət olsa leaves a plan open, much like “if things work out.” Olar is a natural way to agree to a suggestion.',
  'qismət olsa',[
   ['[Qismət olsa], gələcəyəm.', 'If things work out, I’ll come.'],
   ['Bazar günü [görüşək]?', 'Shall we meet on Sunday?'],
   ['[Olar], mənə də uyğundur.', 'Sure, that works for me too.'],
   ['[Qismət olsa], sabah görüşərik.', 'If things work out, we’ll see each other tomorrow.']
  ],'Həftəsonu üçün bir plan təklif et.','Şənbə günü parkda görüşək?'],
 ['xahis','Zəhmət olmasa','Ask a friend or a stranger for help.',
  'Zəhmət olmasa softens a request. Use ver for a friend and verin for a group or someone you address politely.',
  'zəhmət olmasa',[
   ['[Zəhmət olmasa], bir az gözləyin.', 'Please wait a moment.'],
   ['Mənə bir stəkan su [verin].', 'Please give me a glass of water.'],
   ['Aysel, kitabı mənə [ver].', 'Aysel, give me the book.'],
   ['[Zəhmət olmasa], ünvanı yazın.', 'Please write down the address.']
  ],'Tanımadığın adamdan kömək istə.','Zəhmət olmasa, mənə kömək edə bilərsiniz?'],
 ['tekrar','Bir də de','Keep the conversation going when you miss a word.',
  'Bir də asks for one more time. Add -in when speaking politely. Aydın oldu signals that it makes sense now.',
  'başa düşmədim',[
   ['Bağışlayın, [başa düşmədim].', 'Sorry, I didn’t understand.', ['anlamadım']],
   ['Bunu [bir də] deyə bilərsiniz?', 'Could you say that again?', ['yenidən','təkrar']],
   ['Bir az [yavaş] danışın.', 'Speak a little more slowly.', ['asta']],
   ['İndi [aydın oldu], sağ olun.', 'Now it’s clear, thank you.']
  ],'Bir sözü başa düşmədin. Yenidən soruş.','Bağışlayın, bir də deyə bilərsiniz?'],
 ['cavab','Canın sağ olsun','React when something goes wrong.',
  'Canın sağ olsun often reassures someone after a mistake. Keçmiş olsun is for illness, an accident or a difficult experience.',
  'canın sağ olsun',[
   ['[Canın sağ olsun], problem deyil.', 'Don’t worry about it, it’s fine.'],
   ['[Keçmiş olsun], indi necəsən?', 'Sorry you were unwell. How are you now?'],
   ['[Narahat olma], vaxtımız var.', 'Don’t worry, we have time.'],
   ['[Keçmiş olsun], tez sağal!', 'Get well soon. I hope you recover quickly!']
  ],'Dostun gecikdiyi üçün üzr istəyir. Ona nə deyərsən?','Canın sağ olsun, mən də təzə gəlmişəm.'],
 ['birlik','Səninlə fəxr edirəm','Pair a verb with the right ending.',
  'Learn the whole pattern. Fəxr etmək takes ilə, often joined as -la or -lə. For “you” that gives səninlə. The person you’re proud of is not a direct object.',
  'fəxr etmək',[
   ['Mən [səninlə] fəxr edirəm.', 'I’m proud of you.', ['sənin ilə']],
   ['Biz [komandamızla] fəxr edirik.', 'We’re proud of our team.', ['komandamız ilə']],
   ['Sən [kiminlə] fəxr edirsən?', 'Who are you proud of?', ['kimin ilə']],
   ['Mən [qızımla] fəxr edirəm.', 'I’m proud of my daughter.', ['qızım ilə']]
  ],'Kiminlə fəxr etdiyini de və səbəbini izah et.','Qardaşımla fəxr edirəm, çünki o, heç vaxt təslim olmur.'],
 ['yon','Sənə inanıram','Use the dative with people.',
  'İnanmaq and kömək etmək take a person in the dative. Mən and sən become mənə and sənə. O becomes ona.',
  'inanmaq',[
   ['Mən [sənə] inanıram.', 'I believe you.'],
   ['Sən [mənə] kömək edirsən.', 'You help me.'],
   ['Biz [ona] inanırıq.', 'We believe her.'],
   ['Kim [sənə] kömək etdi?', 'Who helped you?']
  ],'Bir dostundan sənə kömək etməsini xahiş et.','Mənə kömək edə bilərsən?'],
 ['icaze','Danışmasına imkan ver','Say who is allowed to act.',
  'Danış-ma-sı-na means “to his or her speaking.” İmkan vermək calls for the final dative ending. Compare mənim danışmağıma and onun danışmasına.',
  'imkan vermək',[
   ['Onun [danışmasına] imkan ver.', 'Let her speak.', ['danışmağına']],
   ['Mənim [danışmağıma] imkan ver.', 'Let me speak.', ['danışmama']],
   ['Uşaqların [oynamasına] imkan verin.', 'Let the children play.', ['oynamağına','oynamalarına']],
   ['Onun [getməsinə] imkan vermədilər.', 'They didn’t let him go.', ['getməyinə']]
  ],'Qarşı tərəfdən fikrini bitirməyə imkan istə.','Fikrimi bitirməyimə imkan ver.'],
 ['eyni','Danışa-danışa','Describe two actions happening together.',
  'Repeat the verb stem with -a or -ə to show an action continuing alongside another. After a vowel add y, as in oxuya-oxuya. Only the main verb shows person and tense.',
  'danışmaq',[
   ['[Danışa-danışa] evə getdik.', 'We walked home chatting.'],
   ['O, [gülə-gülə] cavab verdi.', 'She answered with a laugh.'],
   ['[Gedə-gedə] mesaj yazma.', 'Don’t text while walking.'],
   ['O, mahnı [oxuya-oxuya] işləyir.', 'He works while singing a song.']
  ],'Eyni vaxtda etdiyin iki işi de.','Musiqiyə qulaq asa-asa yemək bişirirəm.'],
 ['catanda','Çatan kimi','Separate “as soon as” from “until.”',
  'Çatan kimi marks the moment of arrival. Çatana qədər sets a limit. In both patterns the main verb tells you who acts.',
  'çatmaq',[
   ['Evə [çatan kimi] zəng et.', 'Call as soon as you get home.'],
   ['Mən [çatana qədər] burada gözlə.', 'Wait here until I arrive.', ['çatanadək','çatanacan']],
   ['İşdən [çıxan kimi] yazaram.', 'I’ll text as soon as I leave work.'],
   ['Sən [gələnə qədər] çayı hazırlayaram.', 'I’ll get the tea ready by the time you arrive.', ['gələnədək','gələnəcən']]
  ],'Evə çatan kimi nə edəcəyini de.','Evə çatan kimi sənə yazacağam.'],
 ['artim','Oxuduqca','Describe a gradual change.',
  'Use -dıqca, -dikcə, -duqca or -dükcə for repeated action or gradual change. Compare oxuyarkən “while reading” with oxuduqca “the more you read.”',
  'oxumaq',[
   ['[Oxuduqca] daha çox öyrənirəm.', 'The more I read, the more I learn.'],
   ['[Danışdıqca] özümü rahat hiss edirəm.', 'As I keep talking, I feel at ease.'],
   ['[Dinlədikcə] daha yaxşı başa düşürəm.', 'The more I listen, the better I understand.'],
   ['Onu [gördükcə] fikrim dəyişir.', 'Each time I see him, my opinion changes.']
  ],'Azərbaycan dilini məşq etdikcə nə dəyişir?','Məşq etdikcə daha sərbəst danışıram.'],
 ['fikir','Məncə','Give an opinion and refine it.',
  'Məncə gives your view directly. Mənə elə gəlir ki softens a claim. Daha doğrusu lets you correct or refine what you just said.',
  'məncə',[
   ['[Məncə], bir az tezdir.', 'In my opinion, it’s a little early.'],
   ['[Mənə elə gəlir ki], o haqlıdır.', 'It seems to me that she’s right.'],
   ['Sabah, [daha doğrusu], sabah axşam görüşək.', 'Let’s meet tomorrow, or rather, tomorrow evening.'],
   ['[Məncə], əvvəlcə onu dinləyək.', 'In my opinion, we should hear him out first.']
  ],'Bir təklif ver, sonra vaxtı dəqiqləşdir.','Məncə, həftəsonu, daha doğrusu, şənbə günü gedək.'],
 ['sebeb','Ona görə də','Link a cause and a result.',
  'Çünki introduces a reason. Ona görə də points forward to the result. With -sa da or -sə də, the result goes against an expectation.',
  'ona görə də',[
   ['Gecikdim, [çünki] avtobus gəlmədi.', 'I was late because the bus didn’t come.'],
   ['Yağış yağırdı, [ona görə də] evdə qaldıq.', 'It was raining, so we stayed home.', ['ona görə','buna görə də','bu səbəbdən']],
   ['Yorğun [olsam da], məşqə getdim.', 'Even though I was tired, I went to practice.'],
   ['Gec [olsa da], sənə zəng etdim.', 'Even though it was late, I called you.']
  ],'Planını niyə dəyişdiyini bir cümlə ilə izah et.','Avtobus gecikdi, ona görə də piyada getdim.'],
 ['subhe','Olub-olmadığını','Put a yes-or-no question inside a sentence.',
  'Pair an affirmative verb with its negative. In olub-olmadığını the final -nı marks the whole “whether” clause as the object of bilmək. For a future event use -acağını or -əcəyini.',
  'bilmək',[
   ['Onun evdə [olub-olmadığını] bilmirəm.', 'I don’t know whether he’s at home.'],
   ['Məktubu [oxuyub-oxumadığını] soruşdum.', 'I asked whether she had read the letter.'],
   ['Onun sabah [gəlib-gəlməyəcəyini] bilmirik.', 'We don’t know whether he’ll come tomorrow.'],
   ['Biletin [olub-olmadığını] yoxla.', 'Check whether a ticket is available.']
  ],'Dostunun sabah gəlib-gəlməyəcəyini soruş.','Onun sabah gəlib-gəlməyəcəyini bilirsən?']
];
// Associate each example with what is being taught on that turn.
const targets={
 aile:['ay nənə','can nənə','ay baba','can baba'],
 sufre:['bismillah','bismillah','əlinə sağlıq','bismillah'],
 qonaq:['xoş gəldin','xoş gördük','istəmək','xoş gəldin'],
 yol:['getmək','işləmək','çıxmaq','qayıtmaq'],
 plan:['qismət olsa','görüşmək','olmaq','qismət olsa'],
 xahis:['zəhmət olmasa','vermək','vermək','zəhmət olmasa'],
 tekrar:['başa düşmədim','bir də','yavaş','aydın'],
 cavab:['canın sağ olsun','keçmiş olsun','narahat olma','keçmiş olsun'],
 yon:['inanmaq','kömək etmək','inanmaq','kömək etmək'],
 eyni:['danışmaq','gülmək','getmək','oxumaq'],
 catanda:['çatmaq','çatmaq','çıxmaq','gəlmək'],
 artim:['oxumaq','danışmaq','dinləmək','görmək'],
 fikir:['məncə','mənə elə gəlir','daha doğrusu','məncə'],
 sebeb:['çünki','ona görə də','olmaq','olmaq'],
 subhe:['olmaq','oxumaq','gəlmək','olmaq']
};
root.SozPathData={chapters,units,targets};
})(window);
