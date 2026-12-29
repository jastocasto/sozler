/* Teaching entries with authored examples. Corpus counts remain in usage-evidence.js. */
(function (root) {
'use strict';

const relatives = [['nənə','Grandma'],['baba','Grandpa']];
const everyday = [
  {
    phrase:'ab-hava', topic:'conversation', level:'B1', anchor:'ab-hava', register:'Neytral',
    az:'Bir məkanın və ya məclisin ümumi əhvalı. Bir yerin iqlimi mənasında da işlənir.',
    english:'Atmosphere or vibe. It can also mean climate.',
    example:'Bu kafedə çox xoş ab-hava var.', translation:'This café has a really nice atmosphere.',
    sourcesToRead:[['İzahlı lüğət','https://azleks.az/dictionary/ab-hava'],['İşlənmə nümunəsi','https://portal.azertag.az/az/node/12486']]
  },
  {
    phrase:'tez-bazar', topic:'plans', level:'B1', anchor:'tələsik', register:'Danışıq dili',
    az:'Bir işi vaxt itirmədən, bəzən də tələsik görmək haqqında deyilir.',
    english:'Real quick, in a hurry',
    example:'Gəl, otağı tez-bazar yığışdıraq.', translation:'Let’s tidy up the room real quick.',
    sourcesToRead:[['İşlənmə nümunəsi','https://apa.az/apa-tv/xeber/xeberler/bu-kendde-bir-damci-su-tapilmir-hami-kocmek-isteyir-apa-tv-75815']]
  },
  {
    phrase:'sən öl', topic:'conversation', level:'B1', anchor:'ölmək', register:'Qeyri-rəsmi and',
    az:'Dediyinin doğru olduğuna qarşı tərəfi inandırmaq üçün qeyri-rəsmi söhbətdə işlədilən and ifadəsi.',
    english:'I swear, honestly',
    example:'Sən öl, bundan xəbərim yox idi.', translation:'I swear, I had no idea about this.',
    sourcesToRead:[['Frazeologiya lüğəti','https://azleks.az/index.php/dictionary/sen-ol']]
  },
  ...relatives.flatMap(([relative,english])=>[
    {phrase:'ay '+relative, anchor:'ay '+relative, topic:'greetings', register:'Ailədə', level:'A1',
     az:'«Ay» adın və ya qohumluq sözünün əvvəlində diqqəti cəlb edir.',
     english:english+'! (calling out)', example:'Ay '+relative+'!', translation:english+'!'},
    {phrase:'can '+relative, anchor:'can '+relative, topic:'greetings', register:'Ailədə · mehriban', level:'A2',
     variants:['Can, '+relative+'?'],
     az:'Bəzi ailələrdə '+relative+' özünü səsləyən nəvəsinə belə cavab verir. Sadəcə «Can?» da demək olar.',
     english:'Yes, sweetheart? ('+english+' answering a grandchild)',
     example:'Ay '+relative+'! — Can, '+relative+'?', translation:english+'! — Yes, sweetheart?'}
  ]),
  {phrase:'hələlik', anchor:'hələlik', sense:'farewell', topic:'greetings', register:'Səmimi',
   az:'Sağollaşanda deyilir. Cümlənin içində «indilik» mənasında da işlənir.',
   english:'Bye for now', example:'Hələlik, sabah görüşərik!', translation:'Bye for now, see you tomorrow!',
   senses:[{az:'İndilik, hələ bir müddət.',en:'For now',example:'Hələlik burada qalaq.',translation:'Let’s stay here for now.'}]},
  {phrase:'bismillah', anchor:'bismillah', topic:'greetings', register:'Dini ifadə · danışıq',
   textings:['bismila','bismilla','bismilah','bismilləh'],
   az:'Yeməyə və ya başqa işə başlayanda «Allahın adı ilə» mənasında deyilir.',
   english:'In the name of God', example:'Bismillah, başlayaq!', translation:'In the name of God, let’s begin!',
   senses:[
    {az:'Süfrəyə dəvət.',en:'An invitation to eat.',example:'Uşaqlar, bismillah!',translation:'Help yourselves, everyone!'},
    {az:'Başlamağa çağırış.',en:'Encouragement to begin.',example:'Hazırsansa, bismillah!',translation:'If you’re ready, go ahead!'},
    {az:'Təəccüb və ya diksinmə.',en:'An exclamation of surprise or alarm.',example:'Bismillah, bu nə səsdir?',translation:'Good heavens, what’s that noise?'}
   ]},
  {
    phrase:'əsənliklər', topic:'greetings', anchor:'əsənlik', sense:'greeting', register:'Az işlənən salamlaşma',
    az:'Bəzi danışanlar «Salam!» əvəzinə «Əsənliklər!» deyirlər. «Əsənlik» sözü ayrılıqda sağlıq, salamatlıq deməkdir.',
    english:'Hello! Greetings! An uncommon alternative to salam.',
    example:'Əsənliklər, dostlar!', translation:'Hello, friends!',
    senses:[{az:'Birinə yaxşılıq diləyəndə də işlənir.',en:'As a noun it means well-being.',example:'Sizə əsənlik diləyirəm.',translation:'I wish you well.'}],
    sourcesToRead:[['Azərbaycan dilində işlənmə nümunəsi','https://github.com/linuxmint/cinnamon-translations/blob/6b5711547549bbb5b874a236620f7cde6d19ddcf/po-export/cinnamon/cinnamon-az.po#L2553-L2555']]
  },
  {
    phrase:'xoş gördük', topic:'greetings', anchor:'xoş gördük', register:'Səmimi',
    az:'Görüşə sevindiyini bildirirsən. «Xoş gəldin!» deyən adama da belə cavab verə bilərsən.',
    english:'Good to see you! Also a reply to welcome.',
    example:'Xoş gördük, dostlar!', translation:'Good to see you, friends!'
  },
  {
    phrase:'salam vermək', topic:'greetings', anchor:'salam vermək', register:'Neytral',
    az:'Birinə «Salam!» deyirsən. Kimə? Sənə, qonşuya, müəllimə.',
    english:'To say hello to someone',
    example:'Qonşuya salam vermək istədim.', translation:'I wanted to say hello to my neighbor.'
  },
  {
    phrase:'salamını almaq', topic:'greetings', anchor:'salamını almaq', variants:['salam almaq'], register:'Neytral',
    az:'Sənə salam verən adama cavab verirsən. «Salamımı almadı» deyəndə verdiyin salamın cavabsız qaldığını bildirirsən.',
    english:'To return someone’s greeting',
    example:'Onun salamını almaq istədim.', translation:'I wanted to say hello back to them.'
  },
  {
    phrase:'salam göndərmək', topic:'greetings', anchor:'salam göndərmək', register:'Neytral',
    az:'Yanında olmayan birinə salamını başqası ilə çatdırırsan.',
    english:'To send someone your regards',
    example:'Anana salam göndərmək istəyirəm.', translation:'I’d like to send my regards to your mother.'
  },
  {
    phrase:'salam-kalamı olmaq', topic:'greetings', anchor:'salam-kalamı olmaq', register:'Danışıq dili',
    az:'Birini ən azı görüşəndə salamlaşacaq qədər tanıyırsan.',
    english:'To be on speaking terms',
    example:'Biri ilə salam-kalamı olmaq hələ dost olmaq demək deyil.', translation:'Being on speaking terms with someone doesn’t make you friends.'
  },
  {
    phrase:'quş qoymaq', topic:'conversation', anchor:'quş qoymaq', register:'Gündəlik ifadə',
    az:'Xanaya və ya siyahıda bir adın yanına işarə qoyursan. «Quş» burada işarənin adıdır.',
    english:'To tick a box, put a check mark',
    example:'Buraya quş qoymaq lazımdır?', translation:'Do I need to tick this box?'
  },
  {
    phrase:'yox saymaq', topic:'conversation', anchor:'yox saymaq', register:'Gündəlik ifadə',
    az:'Birinə və ya bir şeyə elə yanaşırsan ki, sanki heç yoxdur.',
    english:'To ignore, act as if someone doesn’t exist',
    example:'Bu xəbərdarlığı yox saymaq olmaz.', translation:'We can’t ignore this warning.'
  },
  {
    phrase:'bir az əvvəl', topic:'plans', anchor:'bir az əvvəl', register:'Neytral', variants:['bir az öncə'],
    az:'Bir hadisənin lap yaxın keçmişdə baş verdiyini deyirsən.',
    english:'A little while ago',
    example:'Bir az əvvəl zəng etdim.', translation:'I called a little while ago.'
  },
  {
    phrase:'az qalıb', topic:'plans', anchor:'az qalmaq', register:'Gündəlik ifadə',
    az:'Bir işin başlamasına və ya bitməsinə çox az vaxt qaldığını bildirirsən.',
    english:'It’s almost time, there’s little time left',
    example:'Oyunun başlamasına az qalıb.', translation:'The game is about to start.'
  },
  {
    phrase:'uyğun gəlmək', topic:'plans', anchor:'uyğun gəlmək', register:'Neytral',
    az:'İki şeyin bir-birinə uyğun olduğunu bildirirsən. Vaxt barədə danışanda «münasib olmaq» mənasını verir.',
    english:'To match, to suit someone',
    example:'Hamıya uyğun gəlmək çətindir.', translation:'It’s hard to suit everyone.',
    senses:[{az:'Görüş vaxtını dəqiqləşdirəndə',en:'When arranging a time',example:'Bu vaxt sənə uyğun gəlir?',translation:'Does this time work for you?'}]
  },
  {
    phrase:'əlaqə saxlamaq', topic:'conversation', anchor:'əlaqə saxlamaq', register:'Neytral',
    az:'Kiməsə zəng edir, yazır və ya onunla ünsiyyəti davam etdirirsən. Kiminlə? Səninlə, onunla.',
    english:'To get in touch, keep in touch',
    example:'Səninlə necə əlaqə saxlamaq olar?', translation:'How can I get in touch with you?'
  },
  {
    phrase:'yadda saxlamaq', topic:'conversation', anchor:'yadda saxlamaq', register:'Neytral',
    az:'Bir şeyi unutmamaq və ya faylı sonra açmaq üçün saxlamaq.',
    english:'To remember, to save a file',
    example:'Bu sözü yadda saxlamaq çətindir.', translation:'This word is hard to remember.',
    senses:[{az:'Faylla işləyəndə',en:'When working with a file',example:'Dəyişiklikləri yadda saxla.',translation:'Save the changes.'}]
  },
  {
    phrase:'ləğv etmək', topic:'plans', anchor:'ləğv etmək', register:'Neytral',
    az:'Planlaşdırılmış tədbirin və ya görüşün baş tutmayacağını bildirirsən.',
    english:'To cancel',
    example:'Görüşü ləğv etmək lazımdır?', translation:'Do we need to cancel the meeting?'
  },
  {
    phrase:'səsim gəlir', topic:'conversation', anchor:'səsi gəlmək', register:'Gündəlik ifadə',
    az:'Öz səsinin qarşı tərəfə çatıb-çatmadığını soruşursan. «Səsim» mənim səsimdir.',
    english:'Can you hear me?', example:'İndi səsim gəlir?',
    translation:'Can you hear me now?', textings:['sesim gelir']
  },
  {
    phrase:'səsin gəlmir', topic:'conversation', anchor:'səsi gəlmək', register:'Gündəlik ifadə',
    az:'Xəttin o başındakı adamın səsini eşitmirsən. Bir neçə nəfərə və ya hörmətlə «səsiniz gəlmir» deyirsən.',
    english:'I can’t hear you', example:'Alo, səsin gəlmir.',
    translation:'Hello, I can’t hear you.', variants:['səsiniz gəlmir']
  },
  {
    phrase:'səsin kəsilir', topic:'conversation', anchor:'səsi kəsilmək', register:'Gündəlik ifadə',
    az:'Dediklərinin yalnız bir hissəsi eşidilir. Səs tamam itibsə, «səsin kəsildi» deyirsən.',
    english:'You’re breaking up', example:'Səsin kəsilir, bir də de.',
    translation:'You’re breaking up. Say that again.', sense:'call', textings:['sesin kesilir']
  },
  {
    phrase:'səsi yoxla', topic:'conversation', anchor:'yoxlamaq', register:'Gündəlik ifadə', teachReading:true,
    az:'Zəngdən əvvəl mikrofonun və ya dinamiklərin işlədiyini yoxlayırsan.',
    english:'Check the sound', example:'Zəngdən əvvəl səsi yoxla.',
    translation:'Check the sound before the call.'
  },
  {
    phrase:'səsi kəs', topic:'conversation', anchor:'səsi kəsmək', register:'Gündəlik ifadə',
    az:'Cihazdan səs gəlməsin deyirsən. «Səsini kəs!» bir adama deyiləndə kobud əmr kimi səslənir.',
    english:'Mute the sound', example:'Bir dəqiqəlik səsi kəs.',
    translation:'Mute the sound for a minute.'
  },
  {
    phrase:'səsi aç', topic:'conversation', anchor:'səsi açmaq', register:'Gündəlik ifadə',
    az:'Əvvəl səsi kəsilib, indi eşitmək istəyirsən.',
    english:'Turn the sound back on', example:'Səsi aç, eşitmirəm.',
    translation:'Turn the sound back on. I can’t hear it.'
  },
  {
    phrase:'səsi azalt', topic:'conversation', anchor:'səsi azaltmaq', register:'Gündəlik ifadə',
    az:'Səs tam kəsilməsin, bir az zəifləsin istəyirsən.',
    english:'Turn down the volume', example:'Bir az səsi azalt, uşaq yatır.',
    translation:'Turn the volume down a little. The baby is sleeping.'
  },
  {
    phrase:'səsini qaldırma', topic:'conversation', anchor:'səsini qaldırmaq', register:'Gündəlik ifadə',
    az:'Adamdan daha sakit danışmasını istəyirsən. Bu, irad kimi səslənə bilər.',
    english:'Don’t raise your voice', example:'Mənə səsini qaldırma.',
    translation:'Don’t raise your voice at me.'
  },
  {
    phrase:'bağlantı kəsildi', topic:'conversation', anchor:'bağlantı', register:'Gündəlik ifadə',
    az:'Əvvəl əlaqə var idi, sonra kəsildi. Heç qoşula bilməmisənsə, «qoşulmaq alınmadı» de.',
    english:'The connection dropped', example:'Birdən bağlantı kəsildi.',
    translation:'The connection suddenly dropped.'
  },
  {
    phrase:'hesaba daxil ol', topic:'conversation', anchor:'hesaba daxil olmaq', register:'Gündəlik ifadə',
    az:'Hara? «Hesaba» yönlük haldadır. Öz hesabınla sayta girirsən.',
    english:'Sign in', example:'Əvvəl hesaba daxil ol.',
    translation:'Sign in first.'
  },
  {
    phrase:'hesabdan çıx', topic:'conversation', anchor:'hesabdan çıxmaq', register:'Gündəlik ifadə',
    az:'Haradan? «Hesabdan» çıxışlıq haldadır. Hesabı silmirsən, sadəcə seansı bitirirsən.',
    english:'Log out', example:'İşin bitəndə hesabdan çıx.',
    translation:'Log out when you’re done.', textings:['hesabdan cix', 'hesabdan chix']
  },
  {
    phrase:'yenidən cəhd et', topic:'conversation', anchor:'yenidən cəhd etmək', register:'Gündəlik ifadə',
    az:'Bir iş alınmayanda bir daha yoxlamağı təklif edirsən. Nəzakətli forması «yenidən cəhd edin»dir.',
    english:'Try again', example:'Bir az sonra yenidən cəhd et.',
    translation:'Try again in a little while.'
  },
  {
    phrase:'alınmadı', topic:'conversation', anchor:'alınmaq', register:'Gündəlik ifadə',
    az:'Planın və ya cəhdin baş tutmadığını qısaca deyirsən.',
    english:'It didn’t work out', example:'Bu dəfə alınmadı.',
    translation:'It didn’t work out this time.'
  },
  {
    phrase:'bir də yoxla', topic:'conversation', anchor:'yoxlamaq', register:'Gündəlik ifadə', teachReading:true,
    az:'Nəyisə təkrar sınamağı və ya bir daha yoxlamağı xahiş edirsən.',
    english:'Check again, give it another try', example:'İndi bir də yoxla.',
    translation:'Try again now.'
  },
  {
    phrase:'gözdən keçir', topic:'conversation', anchor:'gözdən keçirmək', register:'Gündəlik ifadə',
    az:'Birindən mətni oxuyub tez yoxlamasını istəyirsən.',
    english:'Look it over', example:'Mesajı göndərməzdən əvvəl gözdən keçir.',
    translation:'Look over the message before you send it.'
  },
  {
    phrase:'nə var, nə yox', topic:'greetings', level:'A2', anchor:'nə var, nə yox', register:'Qeyri-rəsmi',
    az:'Salamlaşanda tanış adamdan xəbər və hal-əhval soruşmaq üçün deyilir.',
    english:'What’s new? How’s it going?',
    example:'Salam, nə var, nə yox?', translation:'Hey, what’s new?'
  },
  {
    phrase:'gözün aydın', topic:'greetings', level:'A2', anchor:'aydın', register:'Təbrik',
    az:'Qarşı tərəfin şad xəbəri olanda onu təbrik etmək üçün deyilir.',
    english:'Congratulations! What wonderful news!',
    example:'Gözün aydın, qızın universitetə qəbul olub!', translation:'Congratulations, your daughter got into university!'
  },
  {
    phrase:'əlinə sağlıq', topic:'greetings', level:'A2', anchor:'sağlıq', register:'Təşəkkür',
    az:'Yemək hazırlayan və ya əli ilə yaxşı bir iş görən adama təşəkkür etmək üçün deyilir.',
    english:'Thanks for making it. Well done!',
    example:'Plov çox dadlıdır, əlinə sağlıq!', translation:'The pilaf is delicious. Thanks for making it!'
  },
  {
    phrase:'elə-belə', topic:'conversation', level:'B1', anchor:'elə-belə', register:'Danışıq dili',
    az:'Xüsusi bir səbəb olmadan deməkdir. «Necəsən?» sualına cavabda «nə yaxşı, nə pis» mənası da verə bilər.',
    english:'Just because. So-so, when answering how you are.',
    example:'Elə-belə zəng etdim, dedim halını soruşum.', translation:'I just called to see how you’re doing.'
  },
  {
    phrase:'boş ver', topic:'conversation', level:'B1', anchor:'boş', register:'Qeyri-rəsmi',
    az:'Bir məsələni daha çox düşünməməyi və ya ona fikir verməməyi təklif edir.',
    english:'Forget it, let it go',
    example:'Boş ver, sabah yenə cəhd edərik.', translation:'Let it go. We’ll try again tomorrow.'
  },
  {
    phrase:'keçmiş olsun', topic:'greetings', level:'B1', anchor:'keçmək', register:'Təsəlli',
    az:'Xəstəlikdən və ya xoşagəlməz bir hadisədən sonra yaxşılıq və sağalma arzusu bildirir.',
    english:'Get well soon. Hope the worst is behind you.',
    example:'Eşitdim xəstələnmisən. Keçmiş olsun!', translation:'I heard you’ve been ill. Get well soon!'
  },
  {
    phrase:'nə yalan deyim', topic:'opinions', level:'B1', anchor:'yalan', register:'Danışıq dili',
    az:'Adam öz fikrini səmimi şəkildə, bəzən də bir az tərəddüdlə deyəndə işlədir.',
    english:'To be honest, truth be told',
    example:'Nə yalan deyim, əvvəl mən də tərəddüd edirdim.', translation:'To be honest, I had my doubts at first too.'
  },
  {
    phrase:'arada bir', topic:'plans', level:'A2', anchor:'arada', register:'Neytral danışıq',
    az:'Müntəzəm olmadan, vaxtı düşdükcə baş verən iş haqqında deyilir.',
    english:'Every now and then',
    example:'Arada bir köhnə dostlarımla görüşürəm.', translation:'I meet up with my old friends every now and then.'
  },
  {
    phrase:'bir təhər', topic:'conversation', level:'B1', anchor:'təhər', register:'Danışıq dili',
    az:'Bir işi çətinliklə və ya bir yol tapıb gördüyünü bildirir.',
    english:'Somehow, one way or another',
    example:'Hava pis idi, amma bir təhər evə çatdıq.', translation:'The weather was bad, but we managed to get home somehow.'
  },
  {
    phrase:'öz aramızda', topic:'conversation', level:'B1', anchor:'ara', register:'Danışıq dili',
    az:'Dediyin sözün söhbətdə iştirak edən adamlar arasında qalmasını istəyərkən deyilir.',
    english:'Between us, just between you and me',
    example:'Öz aramızda qalsın, mən o plandan heç razı deyiləm.', translation:'Just between us, I’m really unhappy with that plan.'
  },
  {
    phrase:'Allah eləməsin', topic:'conversation', level:'B1', anchor:'Allah eləməsin', register:'Danışıq dili',
    az:'Pis bir hadisənin baş verməməsini arzulayanda işlənir.',
    english:'God forbid',
    example:'Allah eləməsin, yolda bir şey olsa, mənə zəng elə.', translation:'If anything happens on the way, God forbid, give me a call.'
  },
  {
    phrase:'ağlıma gəldi', topic:'opinions', level:'B1', anchor:'ağıl', register:'Neytral danışıq',
    az:'Bir fikir birdən yarananda və ya nəsə yadına düşəndə deyilir. Şəxsə görə «ağlına» və «ağlımıza» da olur.',
    english:'It occurred to me, it came to mind',
    example:'Birdən ağlıma gəldi ki, ona da zəng edə bilərik.', translation:'It suddenly occurred to me that we could call her too.'
  },
  {
    phrase:'canın sağ olsun', topic:'greetings', level:'B1', anchor:'can', register:'Təsəlli',
    az:'Adam üzr istəyəndə və ya bir işi alınmayanda onu sakitləşdirmək üçün deyilir.',
    english:'It’s all right, don’t worry about it',
    example:'Canın sağ olsun, gələn dəfə görüşərik.', translation:'Don’t worry about it. We’ll meet up next time.'
  },
  {
    phrase:'axır ki', topic:'plans', level:'A2', anchor:'axır ki', register:'Neytral danışıq',
    az:'Gözlənilən və ya çətin alınan bir işin nəhayət baş verdiyini bildirir.',
    english:'Finally, at last',
    example:'Axır ki, avtobus gəldi!', translation:'The bus is finally here!'
  },
  {
    phrase:'özün bil', topic:'conversation', level:'B1', anchor:'bilmək', register:'Qeyri-rəsmi',
    az:'Qərarı qarşı tərəfə buraxır. Tonundan asılı olaraq bir az soyuq səslənə bilər.',
    english:'It’s up to you, suit yourself',
    example:'Özün bil, istəsən sabah gedərik.', translation:'It’s up to you. We can go tomorrow if you like.'
  },
  {
    phrase:'hər vaxtınız xeyir olsun', variants:['hər vaxtınız xeyir'], topic:'greetings', level:'A2', anchor:'hər vaxtınız xeyir olsun', register:'Nəzakətli salam',
    az:'Günün istənilən vaxtında bir neçə nəfərə və ya hörmətlə müraciət etdiyin bir şəxsə verilən salam.',
    english:'Hello, good day',
    example:'Hər vaxtınız xeyir olsun, əziz dinləyicilər!', translation:'Hello, dear listeners!'
  },
  {
    phrase:'qismət olsa', topic:'plans', level:'B1', anchor:'qismət', register:'Danışıq dili',
    az:'Ümid etdiyin bir planın baş tutacağını qəti söz vermədən bildirir.',
    english:'If things work out, if it’s meant to be',
    example:'Qismət olsa, yayda yenə görüşərik.', translation:'If things work out, we’ll see each other again in the summer.',
    sourcesToRead:[['İzahlı lüğət · işlənmə nümunəsi','https://www.urmu.eu/Azerbaycan_dilinin_izahli_lugeti_1.pdf#page=571']]
  },
  {
    phrase:'nə olar', topic:'conversation', level:'A2', anchor:'olmaq', register:'Xahiş',
    az:'Birindən nəyisə ürəkdən xahiş edəndə deyilir.',
    english:'Please, won’t you…?',
    example:'Nə olar, bir az da qal.', translation:'Please stay a little longer.',
    senses:[{az:'Bir hərəkətin nəticəsini soruşmaq üçün də işlənir.',en:'What would happen? What if…?',example:'Bir gün gec getsək, nə olar?',translation:'What would happen if we went a day later?'}],
    sourcesToRead:[['İzahlı lüğət · nə','https://www.urmu.eu/Azerbaycan_dilinin_izahli_lugeti_3.pdf#page=469']]
  },
  {
    phrase:'nə olur olsun', variants:['nə olursa olsun','hər nə olur olsun'], topic:'plans', level:'B1', anchor:'olmaq', register:'Qətiyyət',
    az:'Nə baş versə də, deyilən qərarın dəyişməyəcəyini bildirir.',
    english:'No matter what happens, come what may',
    example:'Nə olur olsun, sabah sənin yanında olacağam.', translation:'No matter what happens, I’ll be there for you tomorrow.',
    sourcesToRead:[['İzahlı lüğət · hər','https://www.urmu.eu/Azerbaycan_dilinin_izahli_lugeti_2.pdf#page=365'],['«Nə olursa olsun» variantı','https://www.urmu.eu/Azerbaycan_dilinin_izahli_lugeti_1.pdf#page=196']]
  },
  {
    phrase:'nə olsun ki', topic:'conversation', level:'B1', anchor:'nə', register:'Etiraz',
    az:'Deyilən bir şeyin nəticəyə təsir etmədiyini bildirir. Səs tonundan asılı olaraq sərt səslənə bilər.',
    english:'So what? What difference does it make?',
    example:'Nə olsun ki, yağış yağır? Çətirimiz var.', translation:'So what if it’s raining? We have an umbrella.',
    sourcesToRead:[['İzahlı lüğət · işlənmə nümunəsi','https://www.urmu.eu/Azerbaycan_dilinin_izahli_lugeti_1.pdf#page=399']]
  },
  {
    phrase:'niyə olmur', topic:'conversation', level:'A2', anchor:'olmaq', register:'Sual',
    az:'Bir şeyin niyə alınmadığını, mümkün olmadığını və ya baş vermədiyini soruşur.',
    english:'Why doesn’t it work? Why can’t we?',
    example:'Başqa kartla ödəmək niyə olmur?', translation:'Why can’t we pay with another card?'
  },
  {
    phrase:'niyə olmasın', topic:'conversation', level:'B1', anchor:'olmaq', register:'Təklifə cavab',
    az:'Bir təklifi həvəslə qəbul edəndə və ya mümkün sayanda deyilir.',
    english:'Why not? Sure!',
    example:'Birlikdə gedək? Niyə olmasın!', translation:'Shall we go together? Why not!'
  },
  {
    phrase:'bomba kimi', topic:'conversation', level:'B1', anchor:'bomba', register:'Danışıq dili · jarqon',
    az:'Dost söhbətində nəyinsə çox yaxşı, əla və ya təsirli olduğunu bildirir.',
    english:'Awesome, fantastic',
    example:'Dünənki konsert bomba kimi keçdi!', translation:'Yesterday’s concert was awesome!'
  },
  {
    phrase:'göz kimi', topic:'conversation', level:'A2', anchor:'göz', register:'Bənzətmə',
    az:'Bir şeyi görünüşünə və ya başqa xüsusiyyətinə görə gözə bənzədir. Məna cümlədən asılıdır.',
    english:'Like an eye',
    example:'Qaranlıqda iki yaşıl işıq göz kimi parıldayırdı.', translation:'In the dark, two green lights gleamed like eyes.',
    sourcesToRead:[['İzahlı lüğət · şeirdən nümunə','https://www.urmu.eu/Azerbaycan_dilinin_izahli_lugeti_3.pdf#page=83']]
  },
  {
    phrase:'göz bəbəyi kimi', topic:'conversation', level:'B2', anchor:'bəbək', register:'Məcazi',
    az:'«Qorumaq» və «saxlamaq» ilə işlənəndə çox əziz bir şeyi böyük qayğı ilə mühafizə etməyi bildirir.',
    english:'With the greatest care, as something precious',
    example:'Nənəmin məktublarını göz bəbəyi kimi qoruyuram.', translation:'I treasure my grandmother’s letters and guard them carefully.',
    sourcesToRead:[['İzahlı lüğət · bəbək','https://www.urmu.eu/Azerbaycan_dilinin_izahli_lugeti_1.pdf#page=262']]
  },
  {
    phrase:'nəsə nito var', topic:'conversation', level:'B1', anchor:'nito', register:'Danışıq dili · sleng',
    az:'Bir şeyin qaydasında olmadığını hiss edirsən, amma nəyin düz olmadığını dəqiq bilmirsən.',
    english:'Something feels off.',
    example:'Burada nəsə nito var.', translation:'Something feels off here.'
  },
  {
    phrase:'toydan sonra nağara', topic:'conversation', level:'B2', anchor:'toydan sonra nağara', register:'Danışıq dili · kinayəli',
    az:'Toy bitəndən sonra nağara çalmağın nə faydası var? Kimsə bir işi çox gec görəndə, xüsusən də köməyə gec çatanda belə deyirlər.',
    english:'A bit late now! Too little, too late.',
    example:'Oyun qurtardı, sən indi gəlirsən? Toydan sonra nağara!', translation:'The game’s over and you’re only showing up now? A bit late now!'
  }
];

function key(text) {
  return root.WordWeb.normalize(String(text ?? '').normalize('NFC').toLocaleLowerCase('az'))
    .replace(/[\p{P}\p{Z}\s]+/gu, ' ').trim();
}
// Original teaching notes and possible replies to the sample turns. These do
// not change what the corpus says, or count as observations in the source data.
const notes = {
 'mənə elə gəlir':['Neytral','Fikrini qəti hökm kimi yox, şəxsi təəssürat kimi söyləyəndə işlənir.'],
 'nə bilim':['Qeyri-rəsmi','Tərəddüd etdiyini göstərir. Tək və sərt deyildikdə laqeyd səslənə bilər.'],
 'məncə':['Neytral','Öz fikrini və ya məsləhətini bildirəndə işlənir.'],
 'əslində':['Neytral','İlk təəssüratla gerçək vəziyyət arasındakı fərqi göstərir.'],
 'bir sözlə':['Neytral','Dediklərini qısaca yekunlaşdırmağa kömək edir.'],
 'daha doğrusu':['Neytral','Bayaq dediyin fikri düzəldir və ya dəqiqləşdirir.'],
 'elə bil':['Danışıq dili','Bir şeyin sənə necə göründüyünü bildirir, bənzətmə də yarada bilər.'],
 'deyək ki':['Neytral','Fikri izah etmək üçün bir nümunə və ya ehtimal irəli sürür.'],
 'tutaq ki':['Neytral','Bir vəziyyəti xəyalən qəbul edib nəticəsini düşünməyə çağırır.'],
 'ola bilər':['Neytral','Bir ehtimalı qəbul edirsən, amma hələ əmin deyilsən.'],
 'ola bilsin':['Neytral','Baş verə biləcək, amma dəqiq bilinməyən bir hadisədən əvvəl deyilir.'],
 'çox güman ki':['Neytral','Ehtimalın yüksək olduğunu, amma tam əmin olmadığını bildirir.'],
 'hər halda':['Neytral','Şərait necə olursa olsun, bir fikrin və ya qərarın qüvvədə qaldığını göstərir.'],
 'ona görə də':['Neytral','Əvvəl səbəbi deyirsən, sonra bu ifadə ilə nəticəni bildirirsən.'],
 'ona görə ki':['Neytral','Əvvəl fikri deyirsən, sonra bu ifadə ilə səbəbini açıqlayırsan.'],
 'yeri gəlmişkən':['Neytral','Söhbətin gedişində yadına düşən başqa bir mövzuya keçir.'],
 'belə deyək':['Danışıq dili','Fikri daha uyğun sözlərlə ifadə etmək üçün vaxt qazandırır.'],
 'belə çıxır ki':['Danışıq dili','Eşitdiklərindən hansı nəticəyə gəldiyini göstərir.'],
 'bir növ':['Neytral','Bir şeyi tam eyni olmasa da, başqa bir şeyə bənzədirsən.'],
 'təəssüf ki':['Neytral','Xoşagəlməz xəbərdən əvvəl məyusluq bildirir.'],
 'bir tərəfdən':['Neytral','Məsələnin bir cəhətini göstərir. Ardınca başqa cəhət də deyilə bilər.'],
 'digər tərəfdən':['Neytral','Məsələyə başqa yöndən baxmağa imkan verir.'],
 'o cümlədən':['Daha çox yazılı dil','Ümumi bir qrupun içindən bir və ya bir neçə nümunəni ayrıca göstərir.'],
 'ilk növbədə':['Neytral','Ən əvvəl görüləcək işi və ya ən vacib məqamı vurğulayır.'],
 'eyni zamanda':['Neytral','İki işin eyni vaxtda baş verdiyini bildirir və ya ikinci fikri əlavə edir.'],
 'nəzərə alsaq ki':['Neytral','Qərar verərkən hansı amili düşündüyünü izah edir.'],
 'o vaxt':['Neytral','Əvvəl söhbəti gedən zamana işarə edir.'],
 'ondan sonra':['Neytral','Hadisələri ardıcıllıqla danışanda növbəti addımı göstərir.'],
 'bir az':['Neytral','Kiçik miqdar və ya qısa müddət bildirir. Xahişi də yumşalda bilər.'],
 'heç olmasa':['Neytral','Hamısı mümkün deyilsə, ən azı nəyin edilməsini istədiyini bildirir.'],
 'ən azı':['Neytral','Sayın, miqdarın və ya müddətin aşağı həddini göstərir.'],
 'bir daha':['Neytral','Bir işi yenidən görmək və ya deyiləni təkrarlamaq üçün işlənir.'],
 'sözsüz ki':['Neytral','Bir fikrə şübhə etmədiyini vurğulayır.'],
 'çox sağ olun':['Nəzakətli','Bir neçə adama və ya hörmətlə müraciət etdiyin şəxsə təşəkkür edirsən.'],
 'necə deyərlər':['Danışıq dili','Tanış bir ifadəni və ya atalar sözünü xatırladanda işlənir.'],
 'saat neçədə':['Neytral','Bir işin konkret saatını soruşursan. İndiki vaxt üçün «Saat neçədir?» deyilir.'],
 'nə vaxt':['Neytral','Hadisənin vaxtını soruşursan. Cavab saat, gün və ya daha uzun müddət ola bilər.'],
 'gələn var':['Danışıq dili','Bir yerə kimsənin gəlib-gəlmədiyini və ya gəlmək istəyib-istəmədiyini soruşursan.'],
 'mən də':['Neytral','Başqasının dediyinin sənə də aid olduğunu bildirir. «Məndə» isə bir şeyin səndə olduğunu göstərə bilər.'],
 'baş üstə':['Nəzakətli','Xahişi yerinə yetirməyə razı olduğunu bildirirsən. Sadəcə eşitdiyini deməkdən daha güclüdür.'],
 'fərqi yoxdur':['Neytral','Seçimlərin hamısının sənə uyğun olduğunu bildirir. Sərt tonda laqeyd səslənə bilər.'],
 'problem deyil':['Danışıq dili','Bir xahişin və ya dəyişiklik təklifinin sənə çətinlik yaratmadığını deyirsən.'],
 'dəqiq bilmirəm':['Neytral','Məlumatın tam olmadığı üçün qəti cavab vermirsən.'],
 'gələ bilmirəm':['Neytral','Gəlməyinə mane olan bir şey var. İmtinanı yumşaltmaq üçün başqa vaxt təklif edə bilərsən.'],
 'gələ bilərəm':['Neytral','Gəlmək imkanının olduğunu deyirsən. Qəti razılıq üçün «Gələcəyəm» də deyə bilərsən.'],
 'çox sağ ol':['Səmimi','Yaxın olduğun bir adama təşəkkür edirsən. Bir neçə adama «çox sağ olun» deyilir.'],
 'görüşərik':['Danışıq dili','Söhbəti bitirərkən yenidən görüşmək ümidi ilə sağollaşırsan.'],
 'başa düşdüm':['Neytral','Fikri anladığını bildirirsən. Bu, mütləq razılaşdığın demək deyil.'],
 'yaxşı olar':['Neytral','Əmr vermədən məsləhət görür və ya təklif edirsən.'],
 'deyəsən':['Neytral','Gördüyün və ya eşitdiyin bir əlamətə əsasən ehtimal irəli sürürsən.'],
 'görəsən':['Neytral','Maraqlandığın bir sualı ucadan düşünürmüş kimi verirsən.'],
 'səncə':['Səmimi','Bir nəfərin fikrini soruşursan. Hörmətlə müraciət edəndə «sizcə» deyilir.'],
 'bəlkə də':['Neytral','Bir ehtimalı bildirirsən, başqa ehtimalları da açıq saxlayırsan.'],
 'zəhmət olmasa':['Nəzakətli','Xahişi yumşaldır. Müraciət etdiyin şəxsə uyğun olaraq «yaz» və ya «yazın» seçə bilərsən.'],
 'narahat olma':['Səmimi','Bir nəfəri sakitləşdirirsən. Nəzakətli və ya cəm forması «narahat olmayın»dır.'],
 'başa düşmədim':['Neytral','Deyiləni anlamadığını bildirirsən. Nəyin aydın olmadığını əlavə etsən, cavab vermək asanlaşar.'],
 'yadıma düşdü':['Danışıq dili','Unutduğun bir şeyi birdən xatırladığını bildirirsən.'],
 'sabahınız xeyir':['Nəzakətli','Səhər bir neçə nəfəri və ya hörmətlə müraciət etdiyin şəxsi salamlayırsan.'],
 'xoş gəldin':['Səmimi','Gələn bir nəfəri mehriban qarşılayırsan. Cavab olaraq «Xoş gördük!» deyə bilərlər.'],
 'təşəkkür edirəm':['Nəzakətli','Edilən yaxşılığa və ya göstərilən köməyə görə minnətdarlıq bildirirsən.'],
 'heç kim':['Neytral','Bir nəfərin də olmadığını bildirir. Tam cümlədə fel adətən inkarda olur.'],
 'yenə də':['Neytral','Bir işin maneəyə baxmayaraq baş verdiyini və ya təkrarlandığını göstərir.']
};
const replies = {
 ...Object.fromEntries(relatives.flatMap(([r])=>[
  ['ay '+r,['Can, '+r+'?', 'Yes, sweetheart?']],
  ['can '+r,['Mənə bir nağıl danışarsan?', 'Will you tell me a story?']]
 ])),
 'hələlik':['Görüşənədək!', 'See you!'],
 'bismillah':['Başlayaq!', 'Let’s get started!'],
 'səsim gəlir':['Hə, indi aydın gəlir.','Yes, I can hear you clearly now.'],
 'səsin gəlmir':['Bir saniyə, mikrofonu açım.','One second, let me unmute my microphone.'],
 'səsin kəsilir':['İndi yaxşıdır?','Is it better now?'],
 'səsi yoxla':['Yoxladım, hər şey qaydasındadır.','I checked. Everything’s fine.'],
 'səsi kəs':['Oldu, kəsdim.','Okay, I muted it.'],
 'səsi aç':['İndi eşidirsən?','Can you hear it now?'],
 'səsi azalt':['Bağışla, indi azaldaram.','Sorry, I’ll turn it down now.'],
 'səsini qaldırma':['Bağışla, əsəbiləşdim.','Sorry, I got upset.'],
 'bağlantı kəsildi':['Yenidən qoşula bilərsən?','Can you reconnect?'],
 'hesaba daxil ol':['Şifrəmi unutmuşam.','I’ve forgotten my password.'],
 'hesabdan çıx':['Yaxşı ki, yadıma saldın.','Thanks for reminding me.'],
 'yenidən cəhd et':['Bu dəfə alındı!','It worked this time!'],
 'alınmadı':['Eybi yox, bir də yoxlayarıq.','No worries, we’ll try again.'],
 'bir də yoxla':['Hə, indi işləyir.','Yes, it works now.'],
 'gözdən keçir':['Düz deyirsən, bir səhv tapdım.','You’re right, I found a mistake.'],
 'quş qoymaq':['Bəli, adının qarşısına.','Yes, next to your name.'],
 'yox saymaq':['Onda nə edək?','What should we do then?'],
 'bir az əvvəl':['Bağışla, eşitmədim.','Sorry, I didn’t hear it.'],
 'az qalıb':['Gəlirəm, yolun o biri tərəfindəyəm.','I’m coming, I’m across the street.'],
 'uyğun gəlmək':['Gəl, başqa vaxt seçək.','Let’s pick another time.'],
 'əlaqə saxlamaq':['Mənə buradan yaza bilərsən.','You can message me here.'],
 'yadda saxlamaq':['Onu bir cümlədə işlət.','Use it in a sentence.'],
 'ləğv etmək':['Yox, sadəcə vaxtını dəyişək.','No, let’s just change the time.'],
 'əsənliklər':['Xoş gördük!','Good to see you!'],
 'xoş gördük':['Biz də sizi görməyə şadıq!','We’re glad to see you too!'],
 'salam vermək':['Bəs o səni gördü?','Did they see you?'],
 'salamını almaq':['Bəs nə oldu?','So what happened?'],
 'salam göndərmək':['Mütləq çatdıraram!','I’ll make sure to pass it on!'],
 'salam-kalamı olmaq':['Düz deyirsən, biz sadəcə tanışıq.','You’re right, we’re just acquaintances.'],
 'ab-hava':['Hə, adamın buradan getməyi gəlmir.','Yeah, it makes you want to stay.'],
 'tez-bazar':['Oldu, mən masanı yığışdırım.','Okay, I’ll clear the table.'],
 'sən öl':['Doğrudan? Mən elə bildim, bilirsən.','Really? I thought you knew.'],
 'nə var, nə yox':['Hər şey yaxşıdır, səndə nə var, nə yox?','All good. What’s new with you?'],
 'gözün aydın':['Çox sağ ol, çox sevindik!','Thanks, we were thrilled!'],
 'əlinə sağlıq':['Nuş olsun!','Enjoy!'],
 'elə-belə':['Nə yaxşı zəng elədin!','I’m so glad you called!'],
 'boş ver':['Yaxşı, sabah bir də yoxlayarıq.','Okay, we’ll give it another go tomorrow.'],
 'keçmiş olsun':['Sağ ol, indi bir az yaxşıyam.','Thanks, I’m feeling a bit better now.'],
 'nə yalan deyim':['Bəs sonra fikrini nə dəyişdi?','What changed your mind, then?'],
 'arada bir':['Adətən harada görüşürsünüz?','Where do you usually meet?'],
 'bir təhər':['Yaxşı ki, sağ-salamat çatdınız.','I’m glad you made it back safely.'],
 'öz aramızda':['Narahat olma, heç kimə demərəm.','Don’t worry, I won’t tell anyone.'],
 'Allah eləməsin':['Oldu, çatanda da yazaram.','Okay, I’ll text when I get there too.'],
 'ağlıma gəldi':['Düz deyirsən, indi zəng edək.','Good point, let’s call now.'],
 'canın sağ olsun':['Sağ ol, gələn dəfə mütləq gələcəyəm.','Thanks, I’ll definitely come next time.'],
 'axır ki':['Yaxşı ki, bir az da gözlədik.','Good thing we waited a little longer.'],
 'özün bil':['Onda sabaha saxlayaq.','Let’s leave it until tomorrow, then.'],
 'hər vaxtınız xeyir olsun':['Sizin də hər vaxtınız xeyir!','And a good day to you too!'],
 'qismət olsa':['İnşallah, çox istərdim.','I hope so. I’d love to.'],
 'nə olar':['Yaxşı, bir az da qalaram.','Okay, I’ll stay a bit longer.'],
 'nə olur olsun':['Bunu eşitmək mənə çox xoş oldu.','That means a lot to me.'],
 'nə olsun ki':['Düz deyirsən, gedək!','You’re right, let’s go!'],
 'niyə olmur':['Terminal işləmir.','The card reader isn’t working.'],
 'niyə olmasın':['Əla, onda səni gözləyirəm.','Great, I’ll wait for you then.'],
 'bomba kimi':['Kaş mən də gedəydim!','I wish I’d gone too!'],
 'göz kimi':['Səncə, o nə idi?','What do you think it was?'],
 'göz bəbəyi kimi':['Yəqin, sənin üçün çox dəyərlidir.','They must mean a lot to you.'],
 'nəsə nito var':['Sən də hiss elədin?','You noticed it too?'],
 'toydan sonra nağara':['Bağışla, yolda qaldım.','Sorry, I got held up on the way.'],
 'mənə elə gəlir':['Hə, hələ heç kim gəlməyib.','Yeah, nobody’s here yet.'],
 'nə bilim':['Sabah mənə də uyğundur.','Tomorrow works for me too.'],
 'məncə':['Onda bu yolla gedək.','Let’s go this way, then.'],
 'əslində':['Elə isə birlikdə gedək.','In that case, let’s go together.'],
 'bir sözlə':['Əla, lap yaxşı oldu!','Great, I’m glad it worked out!'],
 'daha doğrusu':['Hə, indi yadıma düşdü.','Oh yes, now I remember.'],
 'elə bil':['Vaxt nə tez keçir!','Time flies!'],
 'deyək ki':['Onda taksi çağırarıq.','Then we’ll call a taxi.'],
 'tutaq ki':['Qonşuda ehtiyat açar var.','The neighbor has a spare key.'],
 'ola bilər':['Dəqiqləşəndə xəbər edərsən?','Can you let me know when it’s confirmed?'],
 'ola bilsin':['Onda isti geyinək.','Let’s dress warmly, then.'],
 'çox güman ki':['Zəng edib soruşaq?','Shall we call and ask?'],
 'hər halda':['Yaxşı, mən zəng edərəm.','Okay, I’ll call.'],
 'ona görə də':['Çox yol getdiniz?','Did you have to walk far?'],
 'ona görə ki':['Uşaqlıqdan burada yaşayırsan?','Have you lived here since childhood?'],
 'yeri gəlmişkən':['Harada gördün?','Where did you see her?'],
 'belə deyək':['Nə qədər vaxt lazımdır?','How much time do you need?'],
 'belə çıxır ki':['Təəssüf ki, hə.','Unfortunately, yes.'],
 'bir növ':['Hər gün nəsə yazırsan?','Do you write something every day?'],
 'təəssüf ki':['Bəs indi necə qayıdacağıq?','How are we going to get back now?'],
 'bir tərəfdən':['Səni ən çox nə narahat edir?','What worries you most?'],
 'digər tərəfdən':['İşə piyada gedə bilərsən.','You could walk to work.'],
 'o cümlədən':['Qubada nə qədər qaldınız?','How long did you stay in Quba?'],
 'ilk növbədə':['Sağ ol, onda mən başlayım.','Thanks, I’ll start then.'],
 'eyni zamanda':['İkisini çatdırmaq çətin deyil?','Isn’t it hard to manage both?'],
 'nəzərə alsaq ki':['Razıyam, yeddidə çıxaq?','Agreed. Shall we leave at seven?'],
 'o vaxt':['İndi lap tıxacdır.','Now it’s completely jammed.'],
 'ondan sonra':['Nədən danışdınız?','What did you talk about?'],
 'bir az':['Əlbəttə, bağışla.','Of course, sorry.'],
 'heç olmasa':['Oldu, çatan kimi yazaram.','Okay, I’ll text as soon as I arrive.'],
 'ən azı':['Onda indidən çıxaq.','Let’s leave now, then.'],
 'bir daha':['Əlbəttə, indi təkrar edirəm.','Of course, I’ll repeat it now.'],
 'sözsüz ki':['Bəs nə vaxt başlaya bilərik?','So when can we start?'],
 'çox sağ olun':['Buyurun, nə vaxt lazım olsa.','You’re welcome, anytime.'],
 'necə deyərlər':['Elədir, düz deyirsən.','That’s true, you’re right.'],
 'saat neçədə':['Səhər saat səkkizdə.','At eight in the morning.'],
 'nə vaxt':['Axşam altıdan sonra.','After six this evening.'],
 'gələn var':['Hə, iki nəfər də gəlir.','Yes, two more people are coming.'],
 'mən də':['Əlbəttə, sən də gəl!','Of course, come along!'],
 'baş üstə':['Sağ ol, gözləyirəm.','Thanks, I’ll wait for your message.'],
 'fərqi yoxdur':['Onda parkda görüşək.','Let’s meet at the park, then.'],
 'problem deyil':['Çox sağ ol, tez qayıdaram.','Thanks, I’ll be right back.'],
 'dəqiq bilmirəm':['Yaxşı, axşam danışarıq.','Okay, let’s talk this evening.'],
 'gələ bilmirəm':['Eybi yox, sabah necə?','No worries. How about tomorrow?'],
 'gələ bilərəm':['Bəli, sabah bizə də uyğundur.','Yes, tomorrow works for us too.'],
 'çox sağ ol':['Dəyməz, onsuz da tələsmirdim.','No problem, I wasn’t in a hurry anyway.'],
 'görüşərik':['Sabaha qədər!','See you tomorrow!'],
 'başa düşdüm':['Yaxşı ki, aydınlaşdı.','I’m glad that’s clear now.'],
 'yaxşı olar':['Razıyam, nə vaxt çıxaq?','I agree. When should we leave?'],
 'deyəsən':['Çantana baxmısan?','Have you checked your bag?'],
 'görəsən':['Bəlkə, külək açıb?','Maybe the wind blew it open?'],
 'səncə':['Hə, sənə çox yaraşır.','Yes, it really suits you.'],
 'bəlkə də':['Gəl, o yolla gedək.','Let’s take that route.'],
 'zəhmət olmasa':['Baş üstə, indi göndərirəm.','Of course, I’ll send it now.'],
 'narahat olma':['Yaxşı ki, çatdın!','I’m glad you made it!'],
 'başa düşmədim':['Əlbəttə, bir də deyim.','Of course, let me say it again.'],
 'yadıma düşdü':['Küçənin adı nə idi?','What was the street called?'],
 'sabahınız xeyir':['Sabahınız xeyir, saat doqquzda.','Good morning, at nine.'],
 'xoş gəldin':['Xoş gördük! Yol yaxşı keçdi.','Good to see you! The trip went well.'],
 'təşəkkür edirəm':['Dəyməz, xoş mütaliələr!','You’re welcome. Enjoy the book!'],
 'heç kim':['Bəlkə, evdə deyildilər?','Maybe they weren’t home?'],
 'yenə də':['Yaxşı ki, getdin!','I’m glad you went!']
};

// An intention may have several natural expressions and vice versa. Search in
// English as well as Azerbaijani without treating tags as attestations.
const intentions = [
 ['family','Ailədə səslənmək','family calling answering grandmother grandfather grandma grandpa',['ay nənə','can nənə','ay baba','can baba']],
 ['greet','Salamlaşmaq','greet hello welcome',['əsənliklər','xoş gördük','salam vermək','salamını almaq','salam göndərmək','nə var, nə yox','sabahınız xeyir','xoş gəldin','hər vaxtınız xeyir olsun']],
 ['thanks','Təşəkkür etmək','thank someone show appreciation',['çox sağ ol','çox sağ olun','təşəkkür edirəm','əlinə sağlıq']],
 ['favor','Xahiş etmək','ask a favor request help politely',['zəhmət olmasa','nə olar','heç olmasa']],
 ['accept','Razılıq vermək','accept a request agree say yes',['baş üstə','problem deyil','niyə olmasın','mən də','gələ bilərəm']],
 ['plans','Vaxtı dəqiqləşdirmək','make plans arrange a time check availability',['saat neçədə','nə vaxt','gələn var','gələ bilərəm','uyğun gəlmək','az qalıb','bir az əvvəl','ləğv etmək']],
 ['call','Zəngdə səsi yoxlamaq','call audio sound voice hear volume microphone connection',['səsim gəlir','səsin gəlmir','səsin kəsilir','səsi yoxla','səsi kəs','səsi aç','səsi azalt','bağlantı kəsildi']],
 ['retry','Problemi həll etmək','troubleshoot try again sign in log out check connection',['hesaba daxil ol','hesabdan çıx','yenidən cəhd et','alınmadı','bir də yoxla','gözdən keçir','bağlantı kəsildi']],
 ['uncertain','Cavabı açıq saxlamaq','buy time hesitate maybe unsure keep plans open',['qismət olsa','dəqiq bilmirəm','nə bilim','ola bilər','bəlkə də']],
 ['check','Anladığını yoxlamaq','check understanding ask for clarification',['başa düşmədim','başa düşdüm','belə çıxır ki']],
 ['opinion','Fikir bildirmək','give an opinion I think suggest',['mənə elə gəlir','məncə','yaxşı olar','nə yalan deyim','deyəsən']],
 ['reassure','Ürək-dirək vermək','encourage comfort reassure',['canın sağ olsun','narahat olma','keçmiş olsun','problem deyil']],
 ['reason','Səbəb göstərmək','explain a reason cause because',['ona görə ki','ona görə də','nəzərə alsaq ki']],
 ['correct','Fikri dəqiqləşdirmək','clarify rephrase correct yourself',['daha doğrusu','belə deyək','bir sözlə','əslində']],
 ['change','Mövzunu dəyişmək','change the subject switch topic',['yeri gəlmişkən','yadıma düşdü','ağlıma gəldi']]
];

let all;
function entries() {
  return all ??= [...everyday, ...root.SozUsageEvidence.phrases].map(p=>{
    const [register=p.register,az=p.az] = notes[p.phrase] || [];
    const uses=intentions.filter(([,,,items])=>items.includes(p.phrase));
    return {...p,register,az,reply:replies[p.phrase],uses};
  });
}
let cards;
function studyCards() {
  if (!cards) cards = new Map(entries().map(p => [p.phrase, {
    w:p.phrase, pos:'phrase', phraseEntry:p, az:p.az || '', en:p.english,
    definitionExample:[p.example,p.translation], bilingualSenses:p.senses || []
  }]));
  return cards;
}
function find(text) {
  const wanted = key(text);
  if (!wanted) return null;
  return entries().find(entry => key(entry.phrase) === wanted || entry.variants?.some(form => key(form) === wanted) || entry.textings?.some(form => key(form) === wanted));
}

root.SozPhraseBook = {entries, find, key, studyCards, intentions};
})(window);
