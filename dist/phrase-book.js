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
  }
];

function key(text) {
  return root.WordWeb.normalize(String(text ?? '').normalize('NFC').toLocaleLowerCase('az'))
    .replace(/[\p{P}\p{Z}\s]+/gu, ' ').trim();
}
function entries() {
  return [...everyday, ...root.SozUsageEvidence.phrases];
}
function find(text) {
  const wanted = key(text);
  if (!wanted) return null;
  return entries().find(entry => key(entry.phrase) === wanted || entry.textings?.some(form => key(form) === wanted));
}

root.SozPhraseBook = {entries, find, key};
})(window);
