// Original checks for requests and loans. Count specific facts, including
// several accepted variants. This is separate from the independent benchmark.
// Use the real translator, including its normal on-device fallback.
'use strict';
const cases={
 az:[
  ['Səndən gözləməyini xahiş etdim.',/^I asked you to wait\.$/iu],
  ['Səndən getməməyini xahiş etdim.',/^I asked you (?:not to|to not) (?:leave|go)\b/iu],
  ['Səndən getməyini xahiş etmədim.',/^I (?:did not|didn.t) ask you to (?:go|leave)\b/iu],
  ['Müəllim bizdən gecikməməyimizi xahiş etdi.',/teacher asked us (?:not to|to not) (?:be |come |arrive )?late/iu],
  ['Məşqçi məndən tez gəlməyimi xahiş etdi.',/coach asked me to (?:come|arrive) early/iu],
  ['Onlar məndən qapını bağlamağı xahiş etdilər.',/^they asked me to (?:close|shut) the door/iu],
  ['Anam məndən ona zəng etməyimi xahiş etdi.',/my (?:mom|mother) asked me to call (?:her|them)/iu],
  ['Biz sizdən bizə kömək etməyinizi xahiş edirik.',/^we (?:ask|are asking) you to help us/iu],
  ['Menden burada gozlemeyimi xahish etdiler.',/^they asked me to wait here/iu],
  ['Məndən sənə zəng etməyimi xahiş etdilər.',/^they asked me to call you/iu],
  ['Səndən nə vaxtsa bunu etməyini xahiş etdim?',/^did I ever ask you to do this\?/iu],
  ['Sizdən bir az gözləməyinizi xahiş edirəm.',/^I (?:ask|am asking) you to wait (?:a bit|a little|a moment)/iu],
  ['Sənə dedim ki, qapını açma.',/^I told you (?:not to|to not) open the door/iu],
  ['Ona de ki, mənə zəng etsin.',/^tell (?:them|her|him) to call me/iu],
  ['Bizə dedilər ki, burada qalaq.',/^(?:they told us to|we were told (?:we should|to)) stay here/iu],
  ['Mənə dedin ki, evə gedim.',/^you told me to go home/iu],
  ['Mənə demədin ki, gözləyim.',/^you (?:did not|didn.t) tell me (?:to|I should) wait/iu],
  ['Onlara de ki, gecikməsinlər!',/^tell them (?:not to|to not) (?:be |come |arrive )?late!/iu],
  ['Mənə dedilər ki, sənə kömək edim.',/^they told me (?:to|that I should) help you/iu],
  ['Atam mənə dedi ki, sabah gəlməyim.',/my (?:dad|father) told me (?:not to|to not|I shouldn.t) come tomorrow/iu]
 ],
 en:[
  ['I asked you to wait.',/sən(?:dən|ə).*gözləmə.*xahiş etdim|səndən xahiş etdim.*gözlə/iu],
  ['I asked you not to leave.',/səndən.*(?:getməmə|çıxmama).*xahiş etdim|səndən xahiş etdim.*(?:getmə|çıxma)/iu],
  ["I didn’t ask you to leave.",/səndən.*(?:getmə|çıxma).*xahiş etmədim|səndən xahiş etmədim.*(?:get|çıx)/iu],
  ['The teacher asked us not to be late.',/müəllimə? bizdən (?:gecikməmə.*xahiş etdi|xahiş etdi ki,? gecikməyək)/iu],
  ['My father asked me to open the window.',/atam məndən (?:pəncərəni açma.*xahiş etdi|xahiş etdi ki,? pəncərəni açım)/iu],
  ['They asked me to call you.',/məndən (?:sənə zəng etmə.*xahiş etdilər|xahiş etdilər ki,? sənə zəng edim)/iu],
  ['We asked them to help us.',/onlardan (?:bizə kömək etmə.*xahiş etdik|xahiş etdik ki,? bizə kömək etsinlər)/iu],
  ['Did you ask me to wait here?',/məndən (?:(?:burada|burda) gözləmə.*xahiş etdin.*|xahiş etdin.*ki,? bur[a]?da gözləyim)\?/iu],
  ['I will ask her to come tomorrow.',/ondan sabah gəlmə.*xahiş edəcəyəm/iu],
  ['Ask him to call me.',/ondan mənə zəng etmə.*xahiş et|ondan xahiş et.*mənə zəng etsin/iu],
  ['Don’t ask me to do that.',/məndən onu etmə.*xahiş etmə/iu],
  ['The coach is asking us to wait outside.',/məşqçi bizdən (?:(?:çöldə|bayırda) gözləmə.*xahiş edir|xahiş edir ki,? (?:çöldə|bayırda) gözləyək)/iu],
  ['I told you not to open the door.',/sənə dedim ki,? qapını açma|sənə qapını açmama.*dedi[m]/iu],
  ['Tell them to call me.',/onlara de ki,? mənə zəng etsinlər|onlara mənə zəng etmə.*de/iu],
  ['We told them to go home.',/onlara dedik ki,? evə getsinlər|onlara evə getmə.*dedik/iu],
  ['You told me not to wait.',/mənə dedin ki,? gözləməyim|mənə gözləməmə.*dedin/iu],
  ["You didn't tell me to wait.",/mənə demədin ki,? gözləyim|mənə gözləmə(?:yi|yimi) demədin/iu],
  ['Tell her not to come tomorrow!',/ona de(?:yin)? ki,? sabah gəlməsin!|ona sabah gəlməmə.*de!/iu],
  ['Did they tell you to stay here?',/(?:sənə|sizə) dedilər(?:mi)? ki,? bur[a]?da qal(?:asınız|ın)?\?|sənə burada qalma.*dedilər.*\?/iu],
  ['My mother told me to help you.',/anam mənə dedi ki,? sənə kömək edim|anam mənə sənə kömək etmə.*dedi/iu]
 ]
};
const loans={
 az:[
  ['Sənə on manat borc verdim.',/^I (?:lent|loaned) you (?:ten|10) manats/iu],
  ['Səndən on manat borc aldım.',/^I borrowed (?:ten|10) manats from you/iu],
  ['Biz onlardan 150 manat borc aldıq.',/^we borrowed 150 manats from them/iu],
  ['Bizə 50 manat borc verdilər.',/^they (?:lent|loaned) us (?:50|fifty) manats/iu],
  ['Mən sənə 24,50 manat borc vermədim.',/^I (?:did not|didn.t) (?:lend|loan) you 24\.50 manats/iu],
  ['Ondan 20 manat borc almamışam.',/^I (?:(?:have not|haven.t) borrowed|(?:did not|didn.t) borrow) (?:20|twenty) manats from (?:them|him|her)/iu],
  ['Atam mənə 30 manat borc verdi.',/^my (?:dad|father) (?:lent|loaned) me (?:thirty|30) manats/iu],
  ['Sizdən 5 manat borc ala bilərəm?',/^(?:can|may|could) I borrow (?:5|five) manats from you\?/iu],
  ['Mene 20 manat borc vere bilersen?',/^(?:can|could|would) you (?:(?:lend|loan) me (?:20|twenty) manats|give me a (?:20|twenty)[ -]manats? loan)\?/iu],
  ['Sən mənə nə qədər borc verdin?',/^how much (?:money )?did you (?:lend|loan) me\?/iu],
  ['Bizdən nə qədər borc aldılar?',/^how much (?:money )?did they borrow from us\?/iu],
  ['Mənə 45 manat qaytardın?',/^did you (?:pay me back|give me back|return) 45 manats/iu],
  ['Sənə 17 manat qaytaracağam.',/^I(?: will|.ll) (?:pay you back|give you back|return) 17 manats/iu],
  ['Bu gün məndən 8 manat borc aldın.',/^you borrowed (?:eight|8) manats from me today/iu],
  ['Dünən sizə 120 manat borc verdik.',/(?:we (?:lent|loaned) you 120 manats.*yesterday|yesterday,? we (?:lent|loaned) you 120 manats)/iu]
 ],
 en:[
  ['I lent you ten manats.',/s(?:ənə|izə) (?:10|on) manat borc ver(?:dim|mişəm)/iu],
  ['I borrowed ten manats from you.',/s(?:əndən|izdən) (?:10|on) manat borc al(?:dım|mışam)/iu],
  ['They lent us 150 manats.',/bizə 150 manat borc ver(?:dilər|iblər|mişlər)/iu],
  ['We borrowed 50 manats from them.',/onlardan (?:əlli|50) manat borc al(?:dıq|mışıq)/iu],
  ['I did not lend you 24.50 manats.',/s(?:ənə|izə) 24,50 manat borc vermə(?:dim|mişəm)/iu],
  ["I haven't borrowed 20 manats from her.",/ondan (?:20|iyirmi) manat borc almamışam/iu],
  ['My mother lent me 30 manats.',/anam mənə (?:30|otuz) manat borc verdi/iu],
  ['Can I borrow 5 manats from you?',/s(?:əndən|izdən) (?:5|beş) manat borc ala bilərəm(?:mi)?\?/iu],
  ['Could you lend me 20 manats?',/mənə (?:20|iyirmi) manat borc verə bilərs(?:ən|iniz)(?:mi)?\?/iu],
  ['How much did I lend you?',/sənə nə qədər (?:pul )?borc verdim\?/iu],
  ['How much did they borrow from us?',/bizdən nə qədər (?:pul )?borc aldılar\?/iu],
  ['Did you pay me back 45 manats?',/mənə 45 manat(?:ı)? (?:geri )?qaytardın.*\?/iu],
  ["I'll pay you back 17 manats.",/s(?:ənə|izə) 17 manat(?:ı)? (?:geri )?qaytaracağam/iu],
  ['You borrowed 8 manats from me today.',/bu gün/iu,/məndən (?:8|səkkiz) manat borc aldın/iu],
  ['We lent you 120 manats yesterday.',/dünən/iu,/s(?:ənə|izə) 120 manat borc ver(?:dik|mişik)/iu]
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
  for(const [label,suite] of Object.entries({cases,loans}))for(const [src,items] of Object.entries(suite)){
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
module.exports={cases,loans};
