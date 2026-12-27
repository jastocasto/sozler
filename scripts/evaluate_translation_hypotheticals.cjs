'use strict';
// These probes check time, person, polarity and the meaning of the verb.
// Alternative fluent phrasings are possible.
const {chromium}=require('playwright');
const cases={
 en:[
  ['I wish I could come tomorrow.',/kaş/iu,/sabah/iu,/gələ bil.*m\b/iu],
  ['I wish we could stay longer.',/kaş/iu,/daha (?:çox|uzun)|bir az da/iu,/qala bil.*[qk]/iu],
  ['I wish I had more time.',/kaş/iu,/vaxtım/iu,/daha çox|çox|artıq/iu],
  ['I wish you were here.',/kaş|[İi]stərdim/iu,/burada|burda/iu,/ol(?:sa|a)ydın|olasınız/iu],
  ['If only I had known earlier!',/kaş/iu,/əvvəl|tez|qabaq/iu,/bil(?:sə|ə)ydim/iu],
  ["I wish I hadn't said that.",/kaş/iu,/demə(?:sə|yə)ydim/iu],
  ['I wish you had told me sooner.',/kaş/iu,/mənə/iu,/əvvəl|tez/iu,/de(?:sə|yə)ydin|xəbər verəydin/iu],
  ['We should have left earlier.',/əvvəl|tez/iu,/çıxmalı|getməli|ayrılmalı|gərək/iu,/d[iı][qk]/iu],
  ["I shouldn't have called you.",/zəng/iu,/sənə|sizə/iu,/etməməli|etməyəydim|vurmamalı/iu],
  ['You should have warned me.',/mən[iə]/iu,/xəbərdar|xəbər|xəbərdarlıq/iu,/malı|məli|gərək/iu],
  ["We didn't have to wait.",/gözləm/iu,/ehtiyac|məcbur deyildik|lazım deyildi/iu],
  ["I didn't have to pay.",/ödəmə|pul ver/iu,/ehtiyac|məcbur deyildim|lazım deyildi/iu],
  ['If I had known, I would have helped you.',/bil(?:sə|ə)ydim/iu,/sənə|sizə/iu,/kömək edərdim/iu],
  ["I would have called you if I had had time.",/vaxtım/iu,/olsaydı/iu,/zəng edərdim/iu],
  ['If you had told me, I would have come.',/mənə/iu,/de(?:sə|yə)ydin|xəbər verəydin/iu,/gələrdim/iu],
  ["If it hadn't rained, we would have gone to practice.",/yağış/iu,/yağmasaydı/iu,/məşqə/iu,/gedərdik/iu],
  ["If we had left earlier, we wouldn't have missed the bus.",/əvvəl|tez/iu,/çıxsaydıq|get[sə]+ydik/iu,/avtobus/iu,/qaçırmazdıq|çatardıq/iu],
  ["If I were you, I wouldn't do that.",/yerində|yerinizdə/iu,/olsaydım/iu,/etməzdim|eləməzdim/iu],
  ['If I had more time, I would read more.',/daha çox|çox/iu,/vaxtım/iu,/olsaydı/iu,/oxuyardım/iu],
  ["If I could, I'd help you.",/bilsəydim|bacarsaydım|[İi]mkanım olsaydı/iu,/kömək edərdim/iu],
  ["I didn't have to call you yesterday.",/dünən/iu,/sənə|sizə/iu,/zəng/iu,/məcbur deyildim|ehtiyac|lazım deyildi/iu],
  ["You shouldn't have kept me waiting.",/məni/iu,/gözlətməməli|gözlətməyəydin/iu],
  ['If only we could help them!',/kaş/iu,/onlara/iu,/kömək edə bil/iu],
  ['If you had called me, I would have picked up the phone.',/mənə/iu,/zəng etsəydin/iu,/telefonu/iu,/qaldırardım|açardım|götürərdim/iu],
  ['I wish I had listened to you.',/kaş/iu,/səni|sənə|sizi|sizə/iu,/dinlə|qulaq asa/iu],
  ["If we had known, we wouldn't have gone to the airport.",/bilsəydik/iu,/hava limanına|aeroporta/iu,/getməzdik/iu],
  ['I would have waited for you if I had known.',/bilsəydim/iu,/səni|sizi/iu,/gözləyərdim/iu],
  ['We should have bought the tickets yesterday.',/dünən/iu,/bilet/iu,/almalı|gərək/iu]
 ],
 az:[
  ['Kaş sabah gələ biləydim.',/wish|if only/i,/I could come/i,/tomorrow/i],
  ['Kaş ki, sən də burada olaydın!',/wish|if only/i,/you were here/i,/too|also|as well/i],
  ['Kaş daha çox vaxtım olaydı.',/wish|if only/i,/I had more time/i],
  ['Kaş bunu əvvəl biləydim.',/wish|if only/i,/I (?:had known|knew)|I['’]d known/i,/earlier|before|sooner/i],
  ['Kaş bunu deməyəydim.',/wish|if only/i,/had(?:n['’]t| not) said/i],
  ['Kaş mənə daha tez deyəydin.',/wish|if only/i,/you (?:had )?told me|you['’]d told me/i,/earlier|sooner/i],
  ['Gərək sənə zəng edəydim.',/I should have called you/i],
  ['Gərək bunu etməyəydik.',/we should(?:n['’]t| not) have done/i],
  ['Mənə xəbər verməli idin.',/you (?:should have|were supposed to) (?:let me know|told me|informed me)/i],
  ['Sənə zəng etməməli idim.',/I (?:should(?:n['’]t| not) have|was(?:n['’]t| not) supposed to have) called you/i],
  ['Gözləməyə məcbur deyildik.',/we did(?:n['’]t| not) have to wait|we were(?:n['’]t| not) (?:obliged|forced) to wait/i],
  ['Ödəniş etməyə məcbur deyildim.',/I did(?:n['’]t| not) have to (?:pay|make a payment)|I was(?:n['’]t| not) (?:forced|obliged) to pay/i],
  ['Bilsəydim, sənə kömək edərdim.',/if I (?:had known|knew)/i,/I (?:would|could) (?:have helped|help) you/i],
  ['Dünən vaxtım olsaydı, sənə zəng edərdim.',/yesterday/i,/if I(?: had|['’]d) (?:had )?(?:the )?time/i,/I(?: would|['’]d) have called you/i],
  ['Mənə desəydin, gələrdim.',/if you(?: had|['’]d) told me/i,/I(?: would|['’]d) have come/i],
  ['Yağış yağmasaydı, məşqə gedərdik.',/if it had(?:n['’]t| not) rained/i,/we(?: would|['’]d) have gone/i,/practice|training/i],
  ['Daha tez çıxsaydıq, avtobusu qaçırmazdıq.',/if we(?: had|['’]d) left earlier/i,/would(?:n['’]t| not) have missed the bus/i],
  ['Sənin yerində olsaydım, bunu etməzdim.',/if I were you/i,/I would(?:n['’]t| not) (?:do|have done)/i],
  ['Vaxtım daha çox olsaydı, daha çox oxuyardım.',/if I had more time/i,/I(?: would|['’]d) (?:have )?read more/i],
  ['Bacarsaydim, sene komek ederdim.',/if I could/i,/I(?: would|['’]d) help you/i],
  ['Kaş ki, biz də sabah gələ biləydik!',/wish|if only/i,/we (?:also )?could come|we could also come/i,/tomorrow/i,/too|as well|also/i],
  ['Gərək sənə daha tez xəbər verəydim.',/I should have (?:let you know|told you|informed you)/i,/sooner|earlier/i],
  ['Məni gözlətməməli idin.',/you should(?:n['’]t| not) have kept me waiting/i],
  ['Dünən sənə zəng etməyə məcbur deyildim.',/yesterday/i,/I did(?:n['’]t| not) have to call you|I was(?:n['’]t| not) (?:forced|obliged) to call you/i],
  ['Mənə zəng etsəydin, telefonu qaldırardım.',/if you (?:had )?called me/i,/would have (?:answered|picked up)|(?:would|['’]d) (?:answer|pick up)/i],
  ['Əgər bilsəydik, hava limanına getməzdik.',/if we had known/i,/we would(?:n['’]t| not) have gone/i,/airport/i],
  ['Kas sene qulaq asaydim.',/if only|wish/i,/I(?: had|['’]d) listened to you/i],
  ['Dünən biletləri almalı idik.',/yesterday/i,/we (?:should have bought|were supposed to buy|had to (?:get|buy))/i,/tickets/i]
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
