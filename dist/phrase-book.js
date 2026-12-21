/* Teaching entries with authored examples. Corpus counts remain in usage-evidence.js. */
(function (root) {
'use strict';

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
function entries() {
  return [...everyday, ...root.SozUsageEvidence.phrases];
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

root.SozPhraseBook = {entries, find, key, studyCards};
})(window);
