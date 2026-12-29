// Authored fact checks for connected sentences. Keep these separate from the
// fixed comparison. Run against the original and candidate app on localhost.
'use strict';
const clauses={
 az:[
  ['Dünən sənə 87 manat borc verdim, amma bu gün mənə 14 manat qaytardın.',/I lent you 87 manats yesterday/iu,/but you paid me back 14 manats today/iu],
  ['Səndən 42 manat borc aldım və sənə 42 manat qaytardım.',/I borrowed 42 manats from you/iu,/and I paid you back 42 manats/iu],
  ['Məndən 25,75 manat borc aldın, lakin mənə 20 manat qaytardın.',/you borrowed 25\.75 manats from me/iu,/but you paid me back 20 manats/iu],
  ['Dunen bize 40 manat borc verdiler, amma bu gun onlara 15 manat qaytardiq.',/they lent us 40 manats yesterday/iu,/but we paid them back 15 manats today/iu],
  ['Aysel Muraddan 50 manat borc aldı və Murad mənə 10 manat borc verdi.',/Aysel borrowed 50 manats from Murad/u,/and Murad (?:lent|loaned) me 10 manats/u],
  ['Mənə 40 manat borc verdin, ona görə də sənə 40 manat qaytardım.',/you lent me 40 manats/iu,/so I paid you back 40 manats/iu],
  ['Sizə 75 manat qaytardım, çünki sizdən 75 manat borc aldım.',/I paid you back 75 manats/iu,/because I borrowed 75 manats from you/iu],
  ['Səndən getməməyini xahiş etdim, amma müəllim sənə dedi ki, get.',/I asked you not to (?:leave|go)/iu,/but the teacher told you to (?:leave|go)/iu],
  ['Məşqçi məndən tez gəlməyimi xahiş etdi və mən səndən gözləməyini xahiş etdim.',/coach asked me to come early/iu,/and I asked you to wait/iu],
  ['Mənə dedin ki, gözlə, amma sənə demədim ki, get.',/you told me to wait/iu,/but I (?:did not|didn.t) tell you to (?:leave|go)/iu],
  ['Üç xal geridə idik, amma 14:12 hesabı ilə qalib gəldik!',/we were (?:(?:behind|down) by three points|three points (?:behind|down))/iu,/but we won (?:with a score of )?14[–:-]12!/iu],
  ['İki xal öndə idik, lakin bir xal fərqi ilə uduzduq.',/we were (?:ahead by two points|two points ahead)/iu,/but we lost by (?:one|a)(?: point| single point)/iu],
  ['Hesabı bərabərləşdirdik və 13:11 hesabı ilə qalib gəldik.',/we (?:tied|equali[sz]ed|level)/iu,/and (?:we )?won (?:with a score of )?13[–:-]11/iu],
  ['Onlar 5:3 hesabı ilə öndə idilər, amma biz hesabı bərabərləşdirdik.',/they were (?:ahead|leading) (?:with a score of )?5[–:-]3/iu,/but we (?:tied|equali[sz]ed|level)/iu],
  ['Mənə 12 manat borc verdi, amma sənə 13 manat borc vermədi.',/they lent me 12 manats/iu,/but they (?:did not|didn.t) lend you 13 manats/iu]
 ],
 en:[
  ['I lent you 87 manats yesterday, but you paid me back 14 manats today.',/dünən .*s(?:ənə|izə) 87 manat borc ver(?:dim|mişəm)/iu,/amma .*bu gün .*mənə 14 manat (?:qaytar|geri ödə)/iu],
  ['I borrowed 42 manats from you and paid you back 42 manats.',/s(?:əndən|izdən) 42 manat borc al/iu,/və .*s(?:ənə|izə) 42 manat (?:qaytar|geri ödə)/iu],
  ['You borrowed 25.75 manats from me, but you paid me back 20 manats.',/məndən 25,75 manat borc (?:al|götür)/iu,/amma .*mənə 20 manat (?:qaytar|geri ödə)/iu],
  ['They lent us 40 manats yesterday but we paid them back 15 manats today.',/dünən .*bizə 40 manat borc verdilər/iu,/amma bu gün .*onlara 15 manat (?:qaytar|geri ödə)/iu],
  ['Aysel borrowed 50 manats from Murad and Murad lent me 10 manats.',/Aysel Muraddan 50 manat borc aldı/u,/və Murad mənə 10 manat borc verdi/u],
  ['You lent me 40 manats, so I paid you back 40 manats.',/mənə 40 manat borc ver/iu,/ona görə də .*s(?:ənə|izə) 40 manat (?:qaytar|geri ödə)/iu],
  ['I paid you back 75 manats because I borrowed 75 manats from you.',/s(?:ənə|izə) 75 manat (?:qaytar|geri ödə)/iu,/(?:çünki .*s(?:ən|iz)dən 75 manat borc aldım|s(?:ən|iz)dən 75 manat borc aldığım üçün)/iu],
  ['I asked you not to leave, but the teacher told you to go.',/səndən (?:getməməyini xahiş etdim|xahiş etdim ki, getmə)/iu,/amma müəllim sənə dedi ki, get/iu],
  ['The coach asked me to come early and I asked you to wait.',/məşqçi məndən (?:tez|erkən) gəlməyimi (?:xahiş etdi|istədi)/iu,/və mən səndən gözləmə(?:yi|yini) xahiş etdim/iu],
  ['You told me to wait, but I did not tell you to go.',/mənə dedin ki, gözlə(?:yim)?,/iu,/amma mən sənə demədim ki, get/iu],
  ['We were behind by three points, but we won 14-12!',/üç xal geridə (?:idik|qalsaq da)/iu,/14[–:-]12 hesabı ilə qalib gəldik[.!]/iu],
  ['We were ahead by two points but lost by one point.',/[İi]ki xal öndə idik/iu,/amma .*bir xal fərqi ilə uduzduq/iu],
  ['We tied the game and won 13-11.',/hesabı bərabərləşdirdik/iu,/və .*13[–:-]11 hesabı ilə qalib gəldik/iu],
  ['They were leading 5-3, but we tied the game.',/5[–:-]3 hesabı ilə öndə idilər/iu,/amma .*hesabı bərabərləşdirdik/iu],
  ["He lent me 12 manats but didn't lend you 13 manats.",/mənə 12 manat borc verdi/iu,/amma .*sənə 13 manat borc vermədi/iu]
 ]
};

// Check the scale, sign and rate in each answer. These checks do not
// attempt to grade fluency or exact wording around the measurement.
const units={
 az:[
  ['Suyun temperaturu 120 dərəcə Farenheytə çatdı.',/120\s*(?:°\s*F|degrees? Fahrenheit)/iu],
  ['Çöldə 68 dərəcə farenheyt idi.',/68\s*(?:°\s*F|degrees? Fahrenheit)/iu],
  ['Havanın temperaturu 32 dərəcə Selsiyə çatacaq.',/32\s*(?:°\s*C|degrees? Celsius)/iu],
  ['Suyun temperaturu 15 dərəcə Selsi idi.',/15\s*(?:°\s*C|degrees? Celsius)/iu],
  ['Havanın temperaturu 72 dərəcə Farenheytdən 55 dərəcə Farenheytə düşdü.',/72\s*(?:°\s*F|degrees? Fahrenheit)/iu,/55\s*(?:°\s*F|degrees? Fahrenheit)/iu],
  ['Temperatur mənfi 8 dərəcə Selsi idi.',/(?:minus |[-−])8\s*(?:°\s*C|degrees? Celsius)/iu],
  ['Mən saatda 74 mil sürətlə gedirəm.',/74\s*(?:mph|miles (?:per|an) hour)/iu],
  ['Küləyin sürəti saatda 33 mildir.',/33\s*(?:mph|miles (?:per|an) hour)/iu],
  ['Sürət həddi saatda 68 mildir.',/68\s*(?:mph|miles (?:per|an) hour)/iu],
  ['Avtomobilin sürəti saatda 121 kilometr idi.',/121\s*(?:km\/h|kph|(?:km|kilomet(?:er|re)s) (?:per|an) hour)/iu],
  ['Qatar saatda 175 kilometr sürətlə hərəkət edir.',/175\s*(?:km\/h|kph|(?:km|kilomet(?:er|re)s) (?:per|an) hour)/iu],
  ['Bu ərazidə sürət həddi saatda 25 mildir.',/25\s*(?:mph|miles (?:per|an) hour)/iu]
 ],
 en:[
  ['The water temperature reached 120 degrees Fahrenheit.',/120\s*(?:°\s*F|dərəcə (?:Farenheyt|Fahrenheit))/iu],
  ['It was 68 degrees Fahrenheit outside.',/68\s*(?:°\s*F|dərəcə (?:Farenheyt|Fahrenheit))/iu],
  ['The temperature will reach 32 degrees Celsius.',/32\s*(?:°\s*C|dərəcə Selsi)/iu],
  ['The water temperature was 15 degrees Celsius.',/15\s*(?:°\s*C|dərəcə Selsi)/iu],
  ['The temperature fell from 72 degrees Fahrenheit to 55 degrees Fahrenheit.',/72\s*(?:°\s*F|dərəcə (?:Farenheyt|Fahrenheit))/iu,/55\s*(?:°\s*F|dərəcə (?:Farenheyt|Fahrenheit))/iu],
  ['The temperature was minus 8 degrees Celsius.',/(?:mənfi |[-−])8\s*(?:°\s*C|dərəcə Selsi)/iu],
  ['I am traveling at 74 mph.',/saatda 74 mil|74 mil\s*\/\s*saat/iu],
  ['The wind speed is 33 mph.',/saatda 33 mil|33 mil\s*\/\s*saat/iu],
  ['The speed limit is 68 mph.',/saatda 68 mil|68 mil\s*\/\s*saat/iu],
  ['The car was going 121km/h.',/saatda 121 (?:km|kilometr)|121 km\s*\/\s*saat/iu],
  ['The train runs at 175 kph.',/saatda 175 (?:km|kilometr)|175 km\s*\/\s*saat/iu],
  ['The speed limit here is 25mph.',/saatda 25 mil|25 mil\s*\/\s*saat/iu]
 ]
};

async function run(){
 const {chromium}=require('playwright');
 const [base,executablePath,mode]=process.argv.slice(2);
 if(!/^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/u.test(base))throw Error('Expected a local origin');
 const browser=await chromium.launch({executablePath});
 try{
  const page=await browser.newPage({serviceWorkers:'block'});
  await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   return url.origin===base&&!url.pathname.startsWith('/api/')?route.continue():route.abort();
  });
  await page.goto(new URL('/translator/NOTICE.txt',base).href);
  for(const [label,suite] of Object.entries({clauses,units}))for(const [src,items] of Object.entries(suite)){
   let passed=0;
   for(const [input,...checks] of items){
    const result=await page.evaluate(async({input,src})=>
     (await import('/translator/engine.js')).translateDetailed(input,src),{input,src});
    const ok=result.complete&&checks.every(re=>re.test(result.text));
    passed+=Number(ok);
    console.log(JSON.stringify({src,input,output:result.text,ok}));
   }
   console.error(label,src,passed+'/'+items.length);
   if(mode==='--check'&&passed!==items.length)process.exitCode=1;
  }
 }finally{await browser.close();}
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
module.exports={clauses,units};
