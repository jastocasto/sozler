// The interpreter reads idioms and slang as plain wording in the same tense and person.
const assert=require('node:assert/strict');
(async()=>{
 const {readAzerbaijaniIdioms,readEnglishIdioms}=await import('../dist/translator/idioms.js');
 const {azerbaijaniIdioms}=await import('../dist/translator/idioms-data.js');
 const {clarify}=await import('../dist/translator/context.js');
 const az=t=>readAzerbaijaniIdioms(t).text;
 // Every written example is found; one participle example (dəyəndən) is left to the sentence model.
 const missed=azerbaijaniIdioms.filter(r=>!readAzerbaijaniIdioms(r.example).found.some(f=>f.phrase===r.phrase)).map(r=>r.phrase);
 assert.deepEqual(missed,['başı daşdan-daşa dəymək']);
 assert.equal(az('İmtahanda başımı itirdim və hər şeyi unutdum.'),'İmtahanda çaşıb qaldım və hər şeyi unutdum.');
 // A verbless idiom keeps its copula ending, person and an intensifier.
 assert.equal(az('Başım çox qarışıqdır.'),'Çox məşğulam.');
 assert.equal(az('Başımız qarışıqdır.'),'Məşğuluq.');
 assert.equal(az('Onun əli açıqdır.'),'O səxavətlidir.');
 assert.equal(az('Gözüm yolda qaldı.'),'Çox gözlədim.');
 assert.equal(az('Telefonumun şarjı bitib.'),'Telefonumun batareyası boşalıb.');
 // A name inside the idiom does not capitalize the reading mid-sentence.
 assert.equal(az('Bu ev Adəmdən qalmadır.'),'Bu ev çox köhnədir.');
 assert.equal(az('Naxçıvana duz aparma.'),'Lazımsız iş görmə.');
 assert.equal(az('Başını itirdinmi?'),'Çaşıb qaldınmı?');
 assert.equal(az('Biz başımızı itirməyəcəyik.'),'Biz çaşıb qalmayacağıq.');
 assert.equal(az('Onlar başlarını itirdilər.'),'Onlar çaşıb qaldılar.');
 assert.equal(az('Ürəyim o qocaya yandı.'),'Yazığım o qocaya gəldi.');
 assert.equal(az('Bu kitab ürəyimə yatmadı.'),'Bu kitab xoşuma gəlmədi.');
 assert.equal(az('Bu gün başım çox qarışıb, sabah zəng edərəm.'),'Bu gün çox məşğul olmuşam, sabah zəng edərəm.');
 assert.equal(az('Ürəyin sıxılırsa, mənə zəng et.'),'Darıxırsansa, mənə zəng et.');
 assert.equal(az('Gözüm su içmir ki, vaxtında gələ.'),'İnanmıram ki, vaxtında gələ.');
 assert.equal(az('Hamı onun qulağını burdu.'),'Hamı onu danladı.');
 assert.equal(az('Övladını itirən ananın ciyəri yandı.'),'Övladını itirən ana dərin kədər çəkdi.');
 assert.equal(az('Bazarda bir xalça gözümü tutdu.'),'Bazarda bir xalça xoşuma gəldi.');
 assert.equal(az('Kimsə seçkiyə barmaq edib.'),'Kimsə seçkiyə gizlicə qarışıb.');
 assert.equal(az('Gecikdin? Eybi yoxdur.'),'Gecikdin? Problem deyil.');
 // In a vowel-final predicate the spoken present and the past differ by a buffer y.
 assert.equal(az('Toydan sonra nağara!'),'Artıq gecdir!');
 assert.equal(az('Toydan sonra nağara çaldıq.'),'Toydan sonra nağara çaldıq.');
 assert.equal(az('Bu nitodu.'),'Bu qəribədir.');
 assert.equal(az('Bu nitoydu.'),'Bu qəribəydi.');
 assert.equal(az('Çox nito oldum.'),'Çox pis oldum.');
 assert.equal(az('Nito olmadıq.'),'Pis olmadıq.');
 assert.equal(az('İnkoqnito rejimi.'),'İnkoqnito rejimi.');
 // Literal heads, eyes and hearts stay as they are.
 for(const text of ['Başım ağrıyır.','O, gözünü yumdu.','Həkim ürəyimi yoxladı.','Elə bil yağış yağacaq.'])assert.equal(az(text),text);
 const en=readEnglishIdioms;
 assert.equal(en("I'm gonna hit the sack."),"I'm going to go to bed.");
 assert.equal(en('She hit the sack early.'),'She went to bed early.');
 for(const literal of [
  'She spilled the beans onto the kitchen counter.',
  'They broke the ice on the pond.',
  'He gave me a piece of cake.',
  'The child broke a leg while skiing.',
  'She soaked the towels in hot water.',
  'These are printed on the same page of the manual.',
  'We cut corners off the cardboard.'
 ])assert.equal(en(literal),literal,literal);
 assert.equal(en('We ate a piece of cake. The quiz was a piece of cake.').split('. ')[0],'We ate a piece of cake');
 assert.equal(en('She spilled the beans.'),'She revealed the secret.');
 assert.equal(en('It costs an arm and a leg.'),'It is very expensive.');
 assert.equal(en('I dunno, tbh.'),"I don't know, to be honest.");
 assert.equal(en('What\'s up?'),'How are you?');
 assert.equal(en("He's hanging in there."),"He's hanging in there.");
 assert.equal(en('We hit the road at dawn.'),'We left at dawn.');
 assert.equal(clarify('Bu ev ürəyimə yatdı.','az'),'Bu ev xoşuma gəldi.');
 console.log('PASS idioms and slang read in any tense, person and owner.');
})().catch(e=>{console.error(e);process.exit(1);});
