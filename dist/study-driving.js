/* Personal practice reconstructed from memory. The order and answer indices are fixed. */
(function (root) {
'use strict';

const questions = [
  {
    label: {
      az: "Piyada haradan keçə bilər?",
      en: "Where may pedestrians cross?"
    },
    prompt: {
      az: "Şəkillərin hər ikisində piyadalar yolu haradan keçə bilərlər?",
      en: "In both pictures, where are pedestrians permitted to cross?"
    },
    choices: {
      az: ["Nizamlayıcının sinəsi tərəfindən", "Nizamlayıcının arxası tərəfindən", "Hər iki tərəfdən", "Heç bir tərəfdən"],
      en: ["In front of the officer", "Behind the officer", "On both sides", "Neither side"]
    },
    reason: {
      az: "Sağ qol irəli uzadıldıqda yalnız arxa tərəfdən; qollar aşağı salındıqda həm sinə, həm də arxa tərəfdən keçmək olar.",
      en: "With his right arm extended forward, pedestrians may cross behind him only. With arms lowered, they may cross along his front or back. Behind him is allowed in both pictures."
    },
    alt: "Nizamlayıcının sağ qolu irəli uzadılıb (A) və hər iki qolu aşağı salınıb (B).",
    answer: 1, law: "Maddə 58, II"
  },
  {
    label: {
      az: "Geriyə dönmək olarmı?",
      en: "Is this U-turn allowed?"
    },
    prompt: {
      az: "Sürücü göstərilən trayektoriya üzrə hansı halda geriyə dönə bilər?",
      en: "When may the driver perform a U-turn along the shown path?"
    },
    choices: {
      az: ["Qarşıdan gələn nəqliyyat vasitəsi olmadıqda", "Hər bir halda", "Yolun eni kifayət etmədikdə, arxadan və qarşıdan gələn nəqliyyat vasitələrinə yol verməklə", "Heç bir halda"],
      en: ["When there is no oncoming traffic", "In every case", "When the road is too narrow, while yielding to traffic from behind and ahead", "Never"]
    },
    reason: {
      az: "Yolun eni kifayət etmədikdə sağ kənardan geriyə dönmək olar, lakin həm arxadan, həm qarşıdan gələn nəqliyyat vasitələrinə yol verilməlidir.",
      en: "When road width prevents a normal U-turn, the driver may start from the right edge but must yield to both following and oncoming traffic."
    },
    alt: "Avtomobil sağ yol çiynindən geriyə dönür.",
    answer: 2, law: "Maddə 42, IX"
  },
  {
    label: {
      az: "Kim yol verməlidir?",
      en: "Who must yield?"
    },
    prompt: {
      az: "A istiqaməti üzrə sağa dönərkən hansı sürücü yol verməlidir?",
      en: "When you turn right along path A, which driver must yield?"
    },
    choices: {
      az: ["Soldan yaxınlaşan avtomobilin sürücüsü", "Siz, çünki sağa dönürsünüz", "Siz, çünki o, düzünə gedir", "Hər iki sürücü dayanmalıdır"],
      en: ["The driver approaching from the left", "You, because you are turning right", "You, because the other driver is going straight", "Both drivers must stop"]
    },
    reason: {
      az: "Sarı avtomobilin sürücüsünün mövqeyindən baxın: mavi avtomobil onun sağından yaxınlaşır. Eyni əhəmiyyətli, nizamlanmayan yolayrıcında sağdan gələnə yol verilir. Düzünə getmək öz-özlüyündə üstünlük yaratmır. Qarşıdan gələn avtomobilə sola və ya geriyə dönərkən yol vermək qaydası isə başqa haldır.",
      en: "Imagine sitting in the yellow car: the blue car approaches from your right, so you yield. Going straight is not automatically a priority at an equal-priority junction. The separate rule about straight-ahead traffic applies to an oncoming vehicle when you turn left or make a U-turn. The original A/B/C question wording is unknown; this version tests path A."
    },
    note: {az: "İlkin sualın dəqiq mətni məlum deyil. Burada yalnız A istiqaməti nəzərdən keçirilir. Bu, B və C istiqamətlərinin qadağan olduğu demək deyil.", en: "This does not imply that paths B and C are prohibited."},
    alt: "Bərabər əhəmiyyətli T şəkilli yolayrıcı. Sarı avtomobil soldan gəlir. Mavi avtomobilin istiqamətləri sağa (A), geriyə (B) və sola (C) göstərilib.",
    answer: 0, law: "Maddə 77, III"
  },
  {
    label: {
      az: "Tuneldə hansı işıqlar?",
      en: "Which lights when towing?"
    },
    prompt: {
      az: "Tunelə daxil olarkən yedəyə alınan nəqliyyat vasitəsində hansı işıqlar yandırılmalıdır?",
      en: "Which lights must be turned on in the vehicle being towed when entering a tunnel?"
    },
    choices: {
      az: ["Uzaq işıqlar", "Yalnız dönmə göstəriciləri", "Heç bir işıq", "Qabarit işıqları"],
      en: ["High beams", "Turn indicators only", "No lights", "Position lights"]
    },
    reason: {
      az: "Tuneldə yedəyə alınan avtomobilin qabarit işıqları yanmalıdır. Yedəyə alan avtomobil gündüz də yaxın işıqlarını yandırmalıdır.",
      en: "The towed vehicle must have position lights on inside the tunnel. The towing vehicle must also use dipped headlights when towing in daylight."
    },
    note: {az: "İlkin sualda işıqlardan başqa hansı hərəkətlərin tələb olunduğu da soruşulmuş ola bilər.", en: "The original question may have asked about actions other than switching on the lights."},
    alt: "Bir avtomobil digərini yedəyə alaraq tunelə yaxınlaşır.",
    answer: 3, law: "Maddələr 55, V və 73, III–V"
  },
  {
    label: {
      az: "Belə ötmək və dönmək olarmı?",
      en: "Can you pass and turn?"
    },
    prompt: {
      az: "Minik avtomobilinin sürücüsü göstərilən trayektoriya üzrə yük avtomobilini ötərək birbaşa sağa dönə bilərmi?",
      en: "May the blue car overtake the truck and turn directly right along the shown path?"
    },
    choices: {
      az: ["Bəli, qarşıdan gələn avtomobil yoxdursa", "Xeyr, sağa dönməzdən əvvəl sağ kənar vəziyyət tutmalıdır", "Bəli, yük avtomobili asta gedirsə", "Bəli, sağa dönmə işarəsini verdikdə"],
      en: ["Yes, if there is no oncoming vehicle", "No, the driver must take up the rightmost position before turning right", "Yes, if the truck is travelling slowly", "Yes, if the right indicator is on"]
    },
    reason: {
      az: "Sağa dönməzdən əvvəl sağ kənar mövqe tutulmalıdır. Məhdud görünüşlü sahələrdə əks hərəkət zolağına çıxaraq ötmək də qadağandır.",
      en: "First return safely to the rightmost position, then turn right. Passing into the opposing lane is also prohibited where visibility is restricted. The 60 m is reproduced as you marked it; its exact legal meaning in the original question is not yet known."
    },
    note: {az: "Şəkildəki 60 m yaddaşdan bərpa olunub. Bu məsafə qanuni hədd kimi göstərilmir. İlkin sualın mətni olmadan görünüşün məhdud olub-olmadığını müəyyən etmək olmur.", en: "The marking is not a legal threshold. Whether visibility was restricted depends on the original wording."},
    alt: "Mavi avtomobil qarşı zolaqda yük avtomobilini keçib sola döngədən əvvəl sağa yönəlir. Döngənin daxili kənarında 60 m göstərilib.",
    answer: 1, law: "Maddələr 42, VI–VII və 51, V"
  },
  {
    label: {
      az: "Kim üstünlüyə malikdir?",
      en: "Who has priority?"
    },
    prompt: {
      az: "Svetoforun yaşıl işığında siz sağa, qarşıdan gələn avtomobil sola dönür. Kim üstünlüyə malikdir?",
      en: "With normal green lights, you turn right and the oncoming vehicle turns left. Who has priority?"
    },
    choices: {
      az: ["Baş yoldan gələn avtomobil", "Hər iki avtomobil mütləq dayanmalıdır", "Sağa dönən avtomobil", "Sola dönən avtomobil"],
      en: ["The car coming from the main road", "Both vehicles must stop", "The right-turning vehicle", "The left-turning vehicle"]
    },
    reason: {
      az: "İşləyən svetofor yolayrıcını nizamlayır: üstünlük nişanları keçmə növbəliliyini müəyyən etmir. Hər iki sürücü üçün adi yaşıl işıq yanırsa, sola dönən sürücü qarşıdan sağa dönənə yol verməlidir. Svetofor sönsə və ya sarı işıq yanıb-sönsə, baş yoldan gələn avtomobil üstünlüyə malik olar.",
      en: "With normal green lights, this is a controlled intersection. Use the traffic-light rules, not the main-road/yield signs. The yellow driver turns left across the path of the oncoming blue car, which is turning right, so yellow yields. If the lights are off or flashing yellow, the main-road sign determines priority and yellow goes first."
    },
    note: {az: "Hər iki sürücü üçün adi yaşıl işıq nəzərdə tutulur. Qırmızı işıqla birlikdə yanan əlavə yaşıl ox başqa haldır.", en: "Both drivers have ordinary green lights. A green filter arrow alongside a red light is a different case."},
    alt: "T şəkilli yolayrıcında sağa dönən avtomobilin qarşısında yaşıl işıq və «Yol ver» nişanı var. Baş yol yuxarıdan sağa dönür.",
    answer: 2, law: "Maddələr 75–76"
  },
  {
    label: {
      az: "Avtobusa nə vaxt yol verməli?",
      en: "When to yield to the bus?"
    },
    prompt: {
      az: "Hansı şəkildə yaşayış məntəqəsində avtobusa yol verməlisiniz?",
      en: "In which picture must you give way to the bus within a built-up area?"
    },
    choices: {
      az: ["Yalnız A şəklində", "Yalnız B şəklində", "Hər iki şəkildə", "Heç bir şəkildə"],
      en: ["Only picture A", "Only picture B", "Both pictures", "Neither picture"]
    },
    reason: {
      az: "İşarələnmiş dayanacaqdan hərəkətə başlayan avtobusa yol verilir. Adi zolaq dəyişmə zamanı avtobus həmin zolaqda hərəkət edən nəqliyyat vasitələrinə yol verir.",
      en: "Yield when the bus is departing a designated stop in a built-up area. During ordinary lane changes the bus must yield to vehicles already in that lane."
    },
    note: {az: "Bu qayda yaşayış məntəqəsində işarələnmiş dayanacaqdan çıxan avtobusa aiddir.", en: ""},
    alt: "Avtobus işarələnmiş dayanacaqdan çıxır (A) və ya dayanacaqdan kənarda zolağı dəyişir (B).",
    answer: 0, law: "Maddə 48, V; Maddə 42, V"
  },
  {
    label: {
      az: "ABS ilə necə əyləcləməli?",
      en: "How to brake with ABS?"
    },
    prompt: {
      az: "ABS sistemi ilə təchiz edilmiş avtomobildə təcili əyləcləmə zamanı necə hərəkət etmək lazımdır?",
      en: "How should you brake in an emergency in a vehicle equipped with functioning ABS?"
    },
    choices: {
      az: ["Əyləc pedalını tez-tez basıb buraxmalı", "Yalnız əl əyləcindən istifadə etməli", "Əyləc pedalını yüngül basmalı", "Əyləc pedalını güclü basıb basılı saxlamalı"],
      en: ["Pump the brake pedal repeatedly", "Use only the parking brake", "Press the brake pedal lightly", "Press the brake pedal firmly and hold it down"]
    },
    reason: {
      az: "Pedalı güclü basın və təzyiqi saxlayın; ABS təkərlərin bloklanmasının qarşısını almağa kömək edir.",
      en: "Press firmly and hold pressure. Do not pump the brakes; pedal vibration is normal with ABS."
    },
    note: {az: "ABS saz olduqda pedalı təkrar-təkrar basıb buraxmayın. Pedalın titrəməsi normaldır.", en: ""},
    answer: 3, law: "Safe-driving guidance: Highway Code, Rule 120"
  },
  {
    label: {
      az: "Duman fənərləri nə vaxt?",
      en: "When to use fog lights?"
    },
    prompt: {
      az: "Arxa duman fənərlərindən hansı şəraitdə istifadə edilməsinə icazə verilir?",
      en: "In what conditions may rear fog lights be used?"
    },
    choices: {
      az: ["Sutkanın qaranlıq vaxtı həmişə", "Yalnız məhdudiyyətli görünmə şəraitində", "Havanın aydın olduğu vaxtda", "Yalnız tunellərdə"],
      en: ["At nighttime in all conditions", "Only in restricted visibility", "In clear weather", "Only in tunnels"]
    },
    reason: {
      az: "Arxa duman fənərləri yalnız məhdudiyyətli görünmədə istifadə olunur. Ön duman faraları məhdud görünmədə ayrıca və ya faralarla birlikdə istifadə oluna bilər; işıqlandırılmamış yolda gecə faralarla birlikdə.",
      en: "Rear fog lamps are only for restricted visibility. Front fog lamps may be used alone or with headlights in restricted visibility; at night on unlit roads, use them together with headlights. In dense fog, dipped headlights are preferable to high beams."
    },
    note: {az: "İlkin sual yalnız arxa duman fənərləri haqqında deyil, ümumiyyətlə işıq cihazları haqqında ola bilərdi.", en: "The original question may have covered vehicle lighting more generally."},
    answer: 1, law: "Maddə 73, V-I və IX"
  },
  {
    label: {
      az: "Harada dayanmaq lazımdır?",
      en: "Where must you stop?"
    },
    prompt: {
      az: "Qatar dəmiryol keçidindən keçərkən sürücü göstərilən hansı yerdə dayanmalıdır?",
      en: "While the train is crossing, at which indicated point must the driver stop?"
    },
    choices: {
      az: ["A yerində — STOP nişanının yanında", "B yerində — dəmiryol nişanının yanında", "C yerində — relslərin bilavasitə qarşısında", "Nişanlardan sonra, relslərə qədər"],
      en: ["At A — the STOP sign", "At B — the railway crossbuck", "At C — immediately before the rails", "Past the signs, before the rails"]
    },
    reason: {
      az: "Keçid qadağan olduqda stop-xəttin, 2.5 nişanının və ya svetoforun yanında dayanmaq lazımdır. Bunlar yoxdursa, şlaqbauma azı 5 m; şlaqbaum yoxdursa, birinci relsə azı 10 m.",
      en: "Stop at the marked stop line, STOP sign or traffic light when crossing is prohibited. If none are present, stop at least 5 m before a barrier or, with no barrier, at least 10 m before the first rail."
    },
    note: {az: "Şəkildə ayrıca stop-xətt nəzərdə tutulmur, buna görə A yerində dayanın.", en: "This scenario assumes there is no separate stop line, so stop at A."},
    alt: "Qatar keçiddən keçir. STOP nişanı (A) ilə dəmiryol keçidi nişanı (B) arasında 5 m var. C relslərin qarşısındadır.",
    answer: 0, law: "Maddə 44, IV"
  },
];

// Only fixed, local artwork is parsed as SVG. All quiz copy uses text nodes.
const car=(x,y,r,c='blue',scale=1)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${scale})"><rect x="-24" y="-12" width="48" height="24" rx="6" class="${c}"/><rect x="1" y="-9" width="11" height="18" rx="2" class="glass"/><rect x="-15" y="-9" width="7" height="18" rx="2" class="glass" opacity=".7"/><path d="M19 -8 L22 -6 M19 8 L22 6" stroke="var(--exam-lane)" stroke-width="2.5"/></g>`;
const truck=(x,y,r,s=1)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><rect x="-40" y="-16" width="57" height="32" rx="3" class="gold"/><rect x="-36" y="-12" width="48" height="24" rx="2" fill="var(--exam-lane)" opacity=".27"/><rect x="19" y="-15" width="22" height="30" rx="4" class="gold"/><rect x="29" y="-12" width="8" height="24" rx="2" class="glass"/></g>`;
const arrow=(path,head)=>`<path class="route" d="${path}"/><path class="route" d="${head}"/>`;
const svg=(vb,label,inside)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" role="img" aria-label="${label}"><title>${label}</title>${inside}</svg>`;
const officer=(x,extended)=>`<g transform="translate(${x},0)"><circle cx="65" cy="31" r="12" fill="light-dark(#d6ac88,#d9ae91)"/><path d="M49 27 H77 L73 17 H53 Z" fill="light-dark(#263d57,#314c70)"/><path d="M56 31 L45 31 L56 35" fill="light-dark(#d6ac88,#d9ae91)"/><rect x="52" y="44" width="27" height="44" rx="5" fill="light-dark(#395575,#497094)"/><path d="M60 86 V127 M72 86 L75 127" stroke="light-dark(#263d57,#314c70)" stroke-width="11" stroke-linecap="round"/><path d="${extended?'M57 52 H17':'M57 52 L57 84'}" stroke="light-dark(#395575,#497094)" stroke-width="10" stroke-linecap="round"/><path d="${extended?'M17 52 H-10':'M57 84 V109'}" stroke="var(--exam-ink)" stroke-width="5" stroke-linecap="round"/><path d="M73 52 L76 82" stroke="light-dark(#395575,#497094)" stroke-width="9" stroke-linecap="round"/></g>`;
const diagrams=[
  svg('0 0 300 155','Two traffic officer poses, right arm forward and arms down',`<rect width="300" height="155" rx="5" fill="var(--muted)"/><path d="M150 8 V147" stroke="var(--border)"/>${officer(55,true)}${officer(190,false)}<text class="maptext" x="75" y="146" text-anchor="middle">A</text><text class="maptext" x="225" y="146" text-anchor="middle">B</text>`),
  svg('0 0 340 185','U-turn from road shoulder',`<rect width="340" height="185" fill="var(--exam-shoulder)"/><rect y="37" width="340" height="110" class="road"/><path class="line" d="M0 92 H340"/>${car(62,121,0)}${arrow('M90 121 C126 121 145 160 181 160 C251 160 267 66 199 66 H142','M154 58 L141 66 L154 74')}`),
  svg('0 0 340 230','Equal priority T junction with car from left and a right, U-turn and left option',`<rect width="340" height="230" class="grass"/><path class="road" d="M0 35 H340 V125 H215 V230 H125 V125 H0 Z"/><path class="line" d="M0 80 H340 M170 138 V230"/>${car(56,102,0,'gold')}${car(192,194,-90)}${arrow('M192 166 V150 Q192 104 242 104 H289','M279 96 L292 104 L279 112')}<path class="route" stroke-dasharray="6 4" d="M192 161 V133 Q192 58 128 58 H65 M76 50 L64 58 L76 66 M192 151 C192 117 148 117 148 151 V195 M140 183 L148 196 L156 183"/><text class="roadtext" x="299" y="108">A</text><text class="roadtext" x="47" y="62">C</text><text class="roadtext" x="137" y="210">B</text>`),
  svg('0 0 340 145','A car towing another car toward a tunnel',`<rect width="340" height="145" class="road"/><rect x="278" width="62" height="145" fill="var(--exam-ink)" opacity=".65"/><path d="M0 17 H340 M0 128 H340" stroke="var(--exam-lane)" stroke-width="2"/>${car(80,73,0,'gold',1.25)}${car(194,73,0,'blue',1.25)}<path d="M110 73 H164" stroke="var(--exam-lane)" stroke-width="3"/><text class="roadtext" x="309" y="139" text-anchor="middle">Tunel</text><path d="M226 60 L270 46 L270 77 Z" fill="var(--exam-path)" opacity=".4"/>`),
  svg('0 0 330 335','Blue car in oncoming lane ahead of truck, entering right junction immediately before a left bend; 60 m indicated along inside edge',`<rect width="330" height="335" class="grass"/><path class="road" d="M166 335 V170 Q166 102 60 46 L92 -9 Q251 67 251 133 H330 V205 H251 V335 Z"/><path class="line" d="M208 335 V176 Q208 96 76 18 M253 169 H330"/>${car(187,234,-90,'blue',1)}${truck(230,283,-90,.84)}<path class="route" d="M187 209 C187 190 203 189 218 183 S253 158 278 185 Q290 187 319 187 M310 179 L321 187 L310 195"/><path d="M158 211 Q159 169 148 144 Q130 96 67 61" fill="none" stroke="var(--exam-ink)" stroke-width="2"/><path d="M142 211 H169 M60 54 L73 69" class="outline"/><rect x="88" y="117" width="53" height="23" rx="4" fill="var(--exam-grass)"/><text class="maptext" x="114" y="133" text-anchor="middle">60 m</text>`),
  svg('0 0 340 260','Signalized T intersection, green light and yield sign for right-turning car, main road curves from north east',`<rect width="340" height="260" class="grass"/><path class="road" d="M125 0 H215 V85 H340 V175 H215 V260 H125 Z"/><path class="line" d="M170 0 V82 M170 180 V260 M219 130 H340"/>${car(148,42,90,'gold')}${car(193,222,-90)}<path class="route" d="M193 194 V181 Q193 152 246 152 H312 M300 144 L313 152 L300 160"/><path d="M148 69 V110 Q148 152 216 152" stroke="var(--exam-lane)" stroke-width="2.8" stroke-dasharray="5 5" fill="none"/><rect x="232" y="178" width="19" height="42" rx="5" fill="var(--exam-ink)"/><circle cx="241.5" cy="186" r="5" fill="var(--exam-red)" opacity=".35"/><circle cx="241.5" cy="199" r="5" fill="var(--exam-gold)" opacity=".35"/><circle cx="241.5" cy="212" r="5" fill="#5be282"/><path d="M263 183 H293 L278 209 Z" fill="var(--exam-lane)" stroke="var(--exam-red)" stroke-width="4"/><rect x="23" y="20" width="62" height="60" rx="3" fill="var(--exam-lane)"/><path d="M54 28 V50 H78" stroke="#272b2c" stroke-width="8" fill="none"/><path d="M54 50 V73" stroke="#272b2c" stroke-width="2.5"/>`),
  svg('0 0 320 220','Two situations: bus leaving marked stop or changing lane away from bus stop',`<rect width="320" height="220" class="grass"/>${[0,169].map((offset,i)=>`<g transform="translate(${offset} 0)"><rect width="132" height="220" class="road"/><path class="line" d="M66 0 V220"/>${car(99,35,-90,'red',.92)}${car(32,189,-90,'blue',.92)}<g transform="translate(99 111)"><rect x="-17" y="-40" width="34" height="80" rx="6" class="gold"/><rect x="-12" y="-34" width="24" height="13" rx="2" class="glass"/><path d="M-11 -14 V34 M11 -14 V34" stroke="var(--exam-lane)" stroke-width="4" stroke-dasharray="6 4"/></g><path d="M99 66 Q99 55 78 55 Q32 55 32 29 M25 40 L32 27 L39 40" class="route"/>${i===0?'<rect x="135" y="85" width="14" height="18" rx="2" class="blue"/><rect x="138" y="89" width="8" height="9" rx="1" class="glass"/>':'<circle cx="82" cy="75" r="4" fill="var(--exam-path)"/>'}<text class="roadtext" x="9" y="15">${i===0?'A':'B'}</text></g>`).join('')}`),
  '',
  '',
  svg('0 0 330 260','Train crossing upper road; STOP sign and railway crossbuck are five meters apart',`<rect width="330" height="260" class="grass"/><rect x="107" width="112" height="260" class="road"/><path class="line" d="M163 0 V260"/><path d="M0 44 H330 M0 76 H330" stroke="var(--exam-shoulder)" stroke-width="9"/><path d="M0 60 H330" stroke="var(--exam-shoulder)" stroke-width="39" opacity=".5"/><path d="M0 60 H330" stroke="var(--exam-lane)" stroke-width="31" stroke-dasharray="5 12" opacity=".9"/><path d="M0 44 H330 M0 76 H330" stroke="var(--exam-ink)" stroke-width="3"/><g transform="translate(0 60)"><rect x="10" y="-21" width="91" height="42" rx="3" class="gold"/><rect x="105" y="-21" width="92" height="42" rx="3" class="gold"/><rect x="201" y="-21" width="105" height="42" rx="7" class="blue"/><rect x="271" y="-15" width="22" height="30" rx="3" class="glass"/><path d="M20 -13 H91 M115 -13 H187 M20 13 H91 M115 13 H187" stroke="var(--exam-lane)" opacity=".6" stroke-width="4"/></g>${car(191,227,-90)}<g transform="translate(241 119)"><path d="M-14 -14 L14 14 M-14 14 L14 -14" stroke="var(--exam-lane)" stroke-width="11"/><path d="M-14 -14 L14 14 M-14 14 L14 -14" stroke="var(--exam-red)" stroke-width="6"/></g><g transform="translate(241 174)"><path d="M-8 -21 H8 L21 -8 V8 L8 21 H-8 L-21 8 V-8 Z" fill="var(--exam-red)" stroke="var(--exam-lane)" stroke-width="2"/><text x="0" y="4" font-family="system-ui,sans-serif" font-size="10" font-weight="700" fill="white" text-anchor="middle">STOP</text></g><path class="outline" d="M286 119 V174 M280 119 H292 M280 174 H292"/><text class="maptext" x="291" y="151">5 m</text><path d="M110 174 H219" stroke="var(--exam-path)" stroke-width="2" stroke-dasharray="3 4"/><path d="M110 119 H219 M110 94 H219" stroke="var(--exam-lane)" stroke-width="1.5" stroke-dasharray="3 4"/><text class="roadtext" x="115" y="170">A</text><text class="roadtext" x="115" y="115">B</text><text class="roadtext" x="115" y="90">C</text>`)
];

function mount({host, model, analyze, openWord, heading}) {
  const doc = host.ownerDocument;
  const total = questions.length;
  let current = 0, lookup = false;
  const attempts = questions.map(() => ({choice: null, graded: false}));
  let returnScroll = 0;
  const tr = (az, en) => host.lang === 'az' ? az : en;
  const title = () => tr('Sürücülük imtahanı', 'Driving theory practice');
  const letter = i => 'ABCD'[i] + '. ';

  function el(tag, cls, text) {
    const node = doc.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function button(label, action, cls = 'study-button') {
    const node = el('button', cls + ' g2-surface', label);
    node.type = 'button';
    node.addEventListener('click', action);
    return node;
  }

  const notice = el('p', 'driving-notice');
  const az = el('span', '', 'Suallar və cavab variantları yaddaşdan bərpa edilib. Bu, rəsmi bilet deyil.');
  const en = el('span', '', 'Questions and choices are reconstructed from memory. This is not an official ticket.');
  az.lang = 'az';
  en.lang = 'en';
  notice.append(az, en);

  const toolbar = el('div', 'driving-toolbar');
  const score = el('span', 'driving-score');
  const progress = el('progress');
  progress.max = total;
  const language = button('', () => {
    host.lang = tr('en', 'az');
    lookup = false;
    heading.lang = host.lang;
    heading.textContent = title();
    doc.title = title() + ' — SÖZ';
    render();
  });
  const reset = button('', () => {
    for (const attempt of attempts) {
      attempt.choice = null;
      attempt.graded = false;
    }
    current = 0;
    lookup = false;
    render();
  });
  toolbar.append(score, language, reset);

  const board = el('div', 'driving-board');
  board.setAttribute('role', 'group');
  const tiles = questions.map((q, i) => {
    const tile = button('', () => show(i), 'driving-tile');
    const top = el('span', 'driving-number', String(i + 1).padStart(2, '0'));
    const mark = el('span');
    top.append(mark);
    const art = el('span', 'driving-thumbnail');
    art.setAttribute('aria-hidden', 'true');
    art.innerHTML = diagrams[i];
    const label = el('span', 'driving-caption');
    tile.append(top, art, label);
    board.append(tile);
    return {tile, mark, label};
  });

  const detail = el('section', 'driving-detail study-section g2-surface');
  const header = el('div', 'driving-header');
  const number = el('h2');
  number.tabIndex = -1;
  const law = el('span', 'driving-law');
  const dictionary = button('Lüğət', () => {
    lookup = !lookup;
    renderDetail();
  });
  dictionary.title = 'Sözlərin mənasına bax';
  header.append(number, law, dictionary);
  const hint = el('p', 'driving-hint', 'Sözə toxunub mənasına baxın. Cavab seçmək üçün dairəyə toxunun.');
  const layout = el('div', 'driving-layout');
  const art = el('div', 'driving-art');
  const area = el('div', 'driving-area');
  const prompt = el('p', 'driving-prompt');
  prompt.id = 'drivingPrompt';
  const options = el('div', 'driving-options');
  options.setAttribute('role', 'radiogroup');
  options.setAttribute('aria-labelledby', prompt.id);
  const actions = el('div', 'driving-actions');
  const check = button('', grade, 'study-cta');
  const reveal = button('', grade);
  actions.append(check, reveal);
  const feedback = el('div', 'driving-feedback');
  feedback.setAttribute('aria-live', 'polite');
  feedback.setAttribute('aria-atomic', 'true');
  feedback.tabIndex = -1;
  area.append(prompt, options, actions, feedback);
  layout.append(art, area);
  const footer = el('div', 'driving-footer');
  const previous = button('', () => show(current - 1));
  const next = button('', () => show(current + 1));
  footer.append(previous, next);
  detail.append(header, hint, layout, footer);

  const source = el('a', 'driving-source');
  source.href = 'https://frameworks.e-qanun.az/3/c_f_3423.html';
  source.target = '_blank';
  source.rel = 'noopener noreferrer';
  host.append(notice, toolbar, progress, board, detail, source);

  // In dictionary mode, words are independent buttons, never nested in radio labels.
  function text(target, copy, lang = host.lang) {
    target.lang = lang;
    if (!lookup || lang !== 'az') { target.textContent = copy; return; }
    target.replaceChildren();
    const prefix = copy.match(/^[A-D]\. /u)?.[0];
    if (prefix) { target.append(prefix); copy = copy.slice(prefix.length); }
    for (const part of copy.split(/([\p{L}\p{M}]+(?:[-’'][\p{L}\p{M}]+)*)/u)) {
      if (!/^\p{L}/u.test(part)) { target.append(part); continue; }
      const spelling = part.toLocaleLowerCase('az');
      const word = model.resolveWord(spelling) || analyze(spelling).find(form => form.node)?.node;
      target.append(word ? button(part, () => {
        returnScroll = doc.getElementById('studyPage').scrollTop;
        openWord(word.w);
      }, 'driving-word') : part);
    }
  }

  function updateBoard() {
    let answered = 0, checked = 0, right = 0;
    attempts.forEach(({choice, graded}, i) => {
      const {tile, mark, label} = tiles[i];
      const chosen = choice !== null;
      const correct = choice === questions[i].answer;
      if (chosen) answered++;
      if (chosen && graded) {
        checked++;
        if (correct) right++;
      }
      mark.textContent = graded && chosen ? (correct ? '✓' : '×') : chosen || graded ? '•' : '';
      mark.className = graded && chosen ? (correct ? 'driving-right' : 'driving-wrong') : '';
      const status = !graded ? (chosen ? tr('Seçilib', 'Selected') : '') :
        !chosen ? tr('Cavab göstərilib', 'Revealed') : correct ? tr('Düzgün', 'Correct') : tr('Səhv', 'Incorrect');
      tile.setAttribute('aria-pressed', String(i === current));
      tile.setAttribute('aria-label', [i + 1, label.textContent, status].filter(Boolean).join('. '));
    });
    score.textContent = answered + ' / ' + total + tr(' cavablandırılıb', ' answered') +
      (checked ? ' · ' + right + ' / ' + checked + tr(' düzgün', ' correct') : '');
    progress.value = answered;
  }

  function show(index) {
    current = index;
    updateBoard();
    renderDetail();
    number.focus({preventScroll: true});
    detail.scrollIntoView({block: 'start'});
  }
  function grade() {
    attempts[current].graded = true;
    updateBoard();
    updateFeedback();
    feedback.focus({preventScroll: true});
    feedback.scrollIntoView({block: 'nearest'});
  }
  function updateFeedback() {
    const {choice, graded} = attempts[current];
    const q = questions[current];
    check.disabled = choice === null || graded;
    reveal.disabled = graded;
    [...options.children].forEach((row, i) => {
      const right = graded && i === q.answer;
      const wrong = graded && !right && i === choice;
      row.classList.toggle('driving-right', right);
      row.classList.toggle('driving-wrong', wrong);
      row.lastElementChild.textContent = right ? '✓' : wrong ? '×' : '';
    });
    feedback.replaceChildren();
    if (!graded) return;
    const correct = choice === q.answer;
    const result = choice === null ? tr('Düzgün cavab', 'Correct answer') :
      correct ? tr('Düzgün!', 'Correct!') : tr('Səhv cavab', 'Incorrect answer');
    const status = el('strong', choice === null ? '' : correct ? 'driving-right' : 'driving-wrong', result);
    const answer = el('strong');
    text(answer, letter(q.answer) + q.choices[host.lang][q.answer]);
    feedback.append(status, answer);
    // As in the original, Azerbaijani study also shows the English explanation.
    for (const lang of host.lang === 'az' ? ['az', 'en'] : ['en']) {
      const reason = el('p', lang === host.lang ? '' : 'driving-translation');
      text(reason, [q.reason[lang], q.note?.[lang]].filter(Boolean).join(' '), lang);
      feedback.append(reason);
    }
  }
  function renderDetail() {
    const q = questions[current], attempt = attempts[current];
    number.textContent = tr('Sual ', 'Question ') + (current + 1) + ' / ' + total;
    law.textContent = q.law;
    law.lang = q.law.startsWith('Maddə') ? 'az' : 'en';
    dictionary.hidden = host.lang !== 'az';
    dictionary.setAttribute('aria-pressed', String(lookup));
    hint.hidden = !lookup;
    art.hidden = !diagrams[current];
    art.innerHTML = diagrams[current];
    if (q.alt && host.lang === 'az') {
      art.firstElementChild.setAttribute('aria-label', q.alt);
      art.querySelector('title').textContent = q.alt;
    }
    text(prompt, q.prompt[host.lang]);
    options.replaceChildren();
    q.choices[host.lang].forEach((copy, i) => {
      const row = el(lookup ? 'div' : 'label', 'driving-option g2-surface');
      const radio = el('input');
      radio.type = 'radio';
      radio.name = 'driving-answer';
      radio.value = i;
      radio.checked = attempt.choice === i;
      radio.setAttribute('aria-label', letter(i) + copy);
      radio.addEventListener('change', () => {
        attempt.choice = i;
        attempt.graded = false;
        updateBoard();
        updateFeedback();
      });
      const option = el('span');
      text(option, letter(i) + copy);
      if (lookup) {
        const target = el('label', 'driving-radio');
        target.append(radio);
        row.append(target);
      } else row.append(radio);
      row.append(option, el('strong'));
      options.append(row);
    });
    check.textContent = tr('Cavabı yoxla', 'Check answer');
    reveal.textContent = tr('Düzgün cavabı göstər', 'Show correct answer');
    previous.textContent = tr('← Əvvəlki', '← Previous');
    previous.disabled = current === 0;
    next.textContent = tr('Növbəti →', 'Next →');
    next.disabled = current === total - 1;
    updateFeedback();
  }
  function render() {
    language.textContent = tr('English', 'Azərbaycanca');
    language.lang = tr('en', 'az');
    reset.textContent = tr('Yenidən başla', 'Restart');
    progress.setAttribute('aria-label', tr('Cavablandırılmış suallar', 'Questions answered'));
    board.setAttribute('aria-label', tr('Suallar', 'Questions'));
    // Give long words a natural break on 320px screens without changing their text.
    tiles.forEach(({label}, i) => {
      const caption = questions[i].label[host.lang];
      const parts = caption.split(/(verməli|üstün|dayan|əyləc|pedes)(dir|lüyə|maq|ləməli|trians)(\??)/u);
      label.replaceChildren(parts[0]);
      if (parts.length > 1) {
        const word = el('span', '', parts[1]);
        word.append(el('wbr'), parts[2], parts[3]);
        label.append(word, parts[4]);
      }
    });
    source.textContent = tr('Azərbaycan Respublikasının “Yol hərəkəti haqqında” Qanunu', 'Road Traffic Law of Azerbaijan (Azerbaijani)');
    updateBoard();
    renderDetail();
  }
  render();
  return {title, resume() {
    doc.getElementById('studyPage').scrollTop = returnScroll;
    returnScroll = 0;
  }};
}

root.SozStudyDriving = {mount};
})(window);
