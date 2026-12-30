# Sozler görünüş bələdçisi

Ortaq görünüş dəyişənləri `dist/app-shell.css` faylındadır. Canlı rəng nümunələrini parametrlərdəki **Dizayn bələdçisi** bölməsində görmək olar.

| Məqsəd | Tətbiq |
|---|---|
| Səhifə adı | Hər bölmənin adı üst zolağın ortasında, «SÖZ» və gecə/gündüz düyməsinin arasında durur (`.page-bar`). «SÖZ» Ana səhifəni (`#study`) açır. Kitabda və şeirdə sol ox rəfə qaytarır, oxuyarkən üst zolaq görünür. Səhifədə ayrıca iri başlıq olmur. |
| Söz, ad, şeir başlığı | `--word-font`. Kainat kartında `--word-card-size` (telefonda 21 px, geniş ekranda 23 px), məşq kartında `--word-display-size`. Uzun söz kartın eninə uyğun kiçilə bilər. |
| Düymə, say və qeyd | `--app-font`. Qiymət düymələrində `--action-text-size` (0,875 rem), ikinci dərəcəli qeydlərdə `--meta-text-size` (0,8125 rem). |
| Mətn və fon | Əsas mətn üçün `--app-ink`, köməkçi mətn üçün `--app-muted`, kart üçün `--app-paper`. Açıq və tünd mövzular bu dəyişənləri təyin edir. |
| Künclər | Kart və düzbucaqlı idarəetmə elementlərində düz kənara keçiddə əyrilik sıfıra enir (G2). Yeni səthlərdə `.g2-surface` və `--corner-size` tətbiq et. Çərçivəli kartda xarici və daxili səthə eyni formanı ver. Brauzer `corner-shape` xüsusiyyətini dəstəkləməyəndə `dist/continuous-corners.js` səthin ölçüsünə uyğun SVG çərçivəsi çəkir. Beləliklə, açılan menyular və qiymət nöqtələri kəsilmir. Saat siferblatı, söz dairələri və vəziyyət nöqtələri dairəvi qalır. |
| Öyrənmə səviyyəsi | Hər komponentdə `data-rating` və `--rating` işlət. 0 Heç (qırmızı), 1 Az (narıncı), 2 Babat (sarı), 3 Rahat (yaşıl), 4 Tam (mavi). «Tam» yalnız ingiliscə tərəfdən yoxlamadan sonra verilir. Beş düymə telefonda bir sırada yerləşməlidir. Düymədə səviyyənin adı da görünməlidir. |
| Seçim | Kainat kartında əvvəlcə beş rəng görünür. Seçimdən sonra yalnız seçilmiş səviyyə rəngli qalır. Söz məşqində bütün hədəflər rəngli və sayları görünən qalır. |
| Kainat axtarışı | Axtarış sahəsi və görünüş düymələri xəritənin üstündə bir üzən zolaqdadır (`.navigation-strip`). Üst zolağın fonu xəritənin öz rəngidir. Yazarkən axtarış bütün zolağı tutur. Telefonda bütün kainat axtarış zolağı ilə əlaqə növləri arasındakı sahəni doldurur. |
| Əlaqələr | Kök, sinonim, antonim, mövzu və sonluq nöqtələrinin ayrıca izahı var. Öyrənmə səviyyəsi və sözlər arasındakı əlaqə ayrı məlumatlardır. |

Mətn böyüdüldükdə sətir bölgüsünü, hər iki mövzuda oxunaqlılığı və telefonda ən azı 44 px hündürlükdə toxunma sahəsini yoxla.
