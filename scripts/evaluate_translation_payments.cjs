'use strict';
// Focused browser diagnostics, separate from the independent translation sample.
// The checks ask for selected facts. They do not rate all possible phrasings.
const {chromium}=require('playwright');
const cases={
 az:[
  ['Taksiyə 7 manat verdim.',/\bI paid\b/i,/7 manats/i,/taxi/i],
  ['Axşam yeməyinə 12,50 manat ödədik.',/we paid/i,/12[.,]50 manats/i,/dinner/i],
  ['Biletlərə 14 manat 60 qəpik verdim.',/I paid/i,/14(?:[.,]60 manats| manats and 60 [gq][aə]pik)/i,/ticket/i],
  ['20 manat xırdalaya bilərsiniz?',/change|break/i,/20/],
  ['50 manata xırdanız var?',/change/i,/50/],
  ['Cəmi 3 manatım qalıb.',/only/i,/3 manats/i,/left/i],
  ['Sənə hələ 8 manat borcum var.',/I still owe you/i,/8 manats/i],
  ['Mənə 4 manat borcun var.',/you owe me/i,/4 manats/i],
  ['Mənə nə qədər pul qaytarmalısınız?',/how much/i,/back|return/i],
  ['Avtobusda gediş haqqı 60 qəpikdir.',/bus fare/i,/60 [gq][aə]pik/i],
  ['Maşına 2 500 manat verdim.',/paid/i,/2[ ,]?500 manats/i,/car/i],
  ['Taksi mənə 8 manata başa gəldi.',/taxi cost me/i,/8 manats/i],
  ['Biletlər bizə 35 manata başa gəldi.',/tickets cost us/i,/35 manats/i],
  ['Üç gün, iki gecə qaldıq.',/we stayed/i,/three days/i,/two nights/i],
  ['Dünən Maykl Cordan haqqında danışdıq.',/Michael Jordan/i,/yesterday/i],
  ['Vilyam Törnerin bir rəsmini gördüm.',/William Turner/i,/painting/i],
  ['Con Smit və Meri Braun birlikdə gəldilər.',/John Smith/,/Mary Brown/]
 ],
 en:[
  ['I paid 7 manats for the taxi.',/taksi/iu,/7 manat/iu,/ödə/iu],
  ['We paid 12.50 manats for dinner.',/axşam yemə/iu,/12[.,]50 manat/iu,/ödə/iu],
  ['I paid 14 manats and 60 qəpiks for the tickets.',/14(?:[.,]60 manat| manat və 60 qəpik)/iu,/bilet/iu,/ödə/iu],
  ['Can you give me change for 20 manats?',/xırdala/iu,/20/],
  ['Do you have change for 50 manats?',/xırda/iu,/50/],
  ['I only have 3 manats left.',/cəmi|yalnız/iu,/3 manatım/iu,/qal/iu],
  ['I still owe you 8 manats.',/sənə|sizə/iu,/hələ/iu,/8 manat borcum/iu],
  ['You owe me 4 manats.',/mənə/iu,/4 manat borcun/iu],
  ['How much change should I get back?',/nə qədər/iu,/qaytar|qalığ/iu],
  ['The bus fare is 60 qəpiks.',/avtobus/iu,/gediş haqqı/iu,/60 qəpik/iu],
  ['I paid 2,500 manats for the car.',/avtomobil|maşın/iu,/2[ ]?500 manat/iu,/ödə/iu],
  ['The taxi cost me 8 manats.',/taksi/iu,/mənə/iu,/8 manat/iu],
  ['The tickets cost us 35 manats.',/bilet/iu,/bizə/iu,/35 manat/iu],
  ['We stayed for three days and two nights.',/üç gün/iu,/iki gecə/iu,/qaldıq/iu,/^(?!.*gün.*gün)/iu],
  ['We talked about Michael Jordan yesterday.',/Maykl Cordan/iu,/dünən/iu],
  ['I saw a painting by William Turner.',/[UV]ilyam Törner/iu,/rəsm/iu],
  ['John Smith and Mary Brown arrived together.',/Con Smit/u,/Meri Braun/u]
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
  for(const [source,rows] of Object.entries(cases)){
   let passed=0;
   for(const [input,...checks] of rows){
    const result=await page.evaluate(async({input,source})=>
     (await import('/translator/engine.js')).translateDetailed(input,source),{input,source});
    if(result.complete&&checks.every(re=>re.test(result.text)))passed++;
    else console.log(JSON.stringify({source,input,actual:result.text}));
   }
   console.log(source,passed+'/'+rows.length);
   if(passed!==rows.length)process.exitCode=1;
  }
 }finally{await browser.close()}
}
if(require.main===module)run().catch(error=>{console.error(error);process.exitCode=1;});
module.exports=cases;
