'use strict';
// Authored dialogue checks. The attribution and the quoted message must both
// survive. A readable line on its own does not demonstrate translation quality.
const {chromium}=require('playwright');
const cases={
 az:[
  ['Leyla dedi: “Taksiyə 7 manat verdim.”',/Leyla said/iu,/I paid/iu,/7 manats/iu,/taxi/iu],
  ['“Saat neçədir?” – deyə Aysel soruşdu.',/(?:Aysel asked|asked Aysel)/iu,/what time is it/iu,/\?/u],
  ['Müəllim bizdən soruşdu: «Hazırsınız?»',/teacher asked us/iu,/are you ready/iu,/\?/u],
  ['“Sənə hələ 8 manat borcum var,” dedi Murad.',/(?:Murad said|said Murad)/iu,/I still owe you/iu,/8 manats/iu],
  ['Anam mənə dedi: “Evdəyəm.”',/my mother (?:told me|said to me)/iu,/I(?: am|[’']m) (?:at )?home/iu],
  ['“Çox sağ ol!” – dedi Nigar.',/(?:Nigar said|said Nigar)/iu,/thank/iu,/!/u],
  ['Həkim məndən soruşdu: "Necəsiniz?"',/doctor asked me/iu,/how are you/iu,/\?/u],
  ['“Salam,” deyə cavab verdim.',/I (?:replied|answered)/iu,/hello|hi\b/iu],
  ['“Bəli,” deyə müəllim cavab verdi.',/teacher (?:replied|answered)/iu,/yes/iu],
  ['Biz onlara dedik: “Cəmi 3 manatım qalıb.”',/we (?:told them|said to them)/iu,/only/iu,/3 manats/iu],
  ['Leyla yazdı: “Salam! Necəsən?”',/Leyla wrote/iu,/hello|hi\b/iu,/how are you/iu,/\?/u],
  ['Atam pıçıldadı: “Gecdir.”',/my father whispered/iu,/late/iu],
  ['Aysel dedi: “Taksi mənə 8 manata başa gəldi.”',/Aysel said/iu,/taxi/iu,/cost me/iu,/8 manats/iu],
  ['Soruşdum: “20 manat xırdalaya bilərsiniz?”',/I asked/iu,/change|break/iu,/20/iu,/\?/u]
 ],
 en:[
  ['Leyla said, “I paid 7 manats for the taxi.”',/Leyla dedi/iu,/7 manat/iu,/taksi/iu,/ödədim|ödəmişəm/iu],
  ['“What time is it?” asked Aysel.',/Aysel soruşdu/iu,/saat neçədir/iu,/\?/u],
  ['The teacher asked us, "Are you ready?"',/müəllimə? bizdən soruşdu/iu,/hazırsınız/iu,/\?/u],
  ['“I still owe you 8 manats,” Murad said.',/Murad (?:dedi|deyib)/iu,/8 manat/iu,/(?:mənim .*borcum var|[“«"](?!mən ).*borcum var|borcluyam)/iu,/hələ/iu],
  ['My mother told me, “I am at home.”',/anam mənə dedi/iu,/evdəyəm/iu],
  ['“Thank you!” said Nigar.',/Nigar dedi/iu,/sağ ol|təşəkkür/iu,/!/u],
  ['The doctor asked me, “How are you?”',/həkim məndən soruşdu/iu,/necəs/iu,/\?/u],
  ['“Hello,” I replied.',/cavab verdim/iu,/salam/iu],
  ['“Yes,” the teacher answered.',/müəllim cavab verdi/iu,/bəli|hə\b/iu],
  ['We told them, “I only have 3 manats left.”',/onlara dedik/iu,/3 manat/iu,/cəmi|yalnız/iu],
  ['Leyla wrote: “Hello! How are you?”',/Leyla yazdı/iu,/salam/iu,/necəs/iu,/\?/u],
  ['My father whispered, “It is late.”',/atam pıçıldadı/iu,/gecdir/iu],
  ['Aysel said, “The taxi cost me 8 manats.”',/Aysel dedi/iu,/taksi/iu,/mənə/iu,/8 manat/iu],
  ['I asked, “Can you break a 20-manat note?”',/soruşdum/iu,/20/iu,/xırda/iu,/\?/u]
 ]
};
// Spoken clock readings and cash denominations.
const everyday={
 az:[
  ['Saat doqquza on beş dəqiqə işləyib.',/quarter past eight|8:15|fifteen minutes past eight/iu],
  ['Saat on ikinin yarısıdır.',/half past eleven|11:30|eleven thirty/iu],
  ['Saat birə bir dəqiqə işləyib.',/one minute past twelve|12:01/iu],
  ['Saat 7-yə 23 dəqiqə işləyib.',/twenty.three minutes past six|6:23/iu],
  ['Saat 3-ün yarısıdır.',/half past two|2:30|two thirty/iu],
  ['Saat altı tamamdır.',/six o.clock|6:00/iu],
  ['Saat 9-a 8 dəqiqə qalıb.',/eight minutes to nine|8:52/iu],
  ['50 manatlığı xırdalaya bilərsiniz?',/change|break/iu,/50/iu,/note|bill/iu],
  ['On manatlığa xırdanız var?',/change/iu,/ten|10/iu,/note|bill/iu]
 ],
 en:[
  ["It's a quarter past eight.",/doqquza|9-a/iu,/on beş|15/iu,/işləy/iu],
  ["It's half past eleven.",/on ikinin|12-nin/iu,/yarısı/iu],
  ["It's one minute past twelve.",/birə|1-ə/iu,/bir dəqiqə|1 dəqiqə/iu,/işləy/iu],
  ["It is 23 minutes after six.",/yeddiyə|7-yə/iu,/iyirmi üç|23/iu,/işləy/iu],
  ["It’s half past two.",/üçün|3-ün/iu,/yarısı/iu],
  ["It's six o'clock.",/saat (?:altı|6)(?: tamamdır|dır)/iu],
  ["It's eight minutes to nine.",/doqquza|9-a/iu,/səkkiz|8/iu,/qalıb/iu],
  ['Could you change a 50-manat bill?',/50 manatlı[ğq]|əlli manatlı[ğq]/iu,/xırda/iu],
  ['Do you have change for a ten-manat note?',/10 manatlığ|on manatlığ/iu,/xırda/iu]
 ]
};
async function run(){
 const [url,executablePath]=process.argv.slice(2);
 if(!/^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/u.test(url))throw Error('Expected a local origin');
 const browser=await chromium.launch({executablePath});
 try{
  const page=await browser.newPage({serviceWorkers:'block'});
  await page.route('**/*',route=>new URL(route.request().url()).origin===url?route.continue():route.abort());
  await page.goto(url+'/translator/NOTICE.txt');
  for(const [kind,suite] of Object.entries({dialogue:cases,everyday}))for(const [source,rows] of Object.entries(suite)){
   let passed=0;
   for(const [input,...checks] of rows){
    const result=await page.evaluate(async({input,source})=>
     (await import('/translator/engine.js')).translateDetailed(input,source),{input,source});
    if(result.complete&&(kind!=='dialogue'||/[“«"].+[”»"]/u.test(result.text))&&checks.every(re=>re.test(result.text)))passed++;
    else console.log(JSON.stringify({source,input,actual:result.text}));
   }
   console.log(kind,source,passed+'/'+rows.length);
   if(passed!==rows.length)process.exitCode=1;
  }
 }finally{await browser.close()}
}
if(require.main===module)run().catch(error=>{console.error(error);process.exitCode=1;});
module.exports={dialogue:cases,everyday};
