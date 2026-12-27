'use strict';
// Authored probes for meaning and agreement. Other fluent phrasings are possible.
const {chromium}=require('playwright');
const cases={
 az:[
  ['Gecikdiyim üçün üzr istəyirəm.',/sorry|apolog/i,/late|delay/i],
  ['Səni gözlətdiyim üçün üzr istəyirəm.',/sorry|apolog/i,/(?:kept|keep\w*|mak\w*|made) you wait/i],
  ['Sizə zəng edə bilmədiyim üçün üzr istəyirəm.',/sorry|apolog/i,/could(?:n['’]t| not)|unable|not being able/i,/call(?:ing)? you/i],
  ['Səni narahat etdiyimə görə bağışla.',/sorry|forgive|excuse/i,/(?:bother|disturb|troubl)\w* you/i],
  ['Cavab vermədiyim üçün üzr istəyirəm.',/sorry|apolog/i,/not (?:answering|responding|replying)|did(?:n['’]t| not) (?:answer|respond|reply)/i],
  ['Mənə xəbər verdiyin üçün çox sağ ol!',/thanks|thank you/i,/letting me know|telling me|informing me/i],
  ['Bizi dəvət etdiyiniz üçün təşəkkür edirik.',/thank/i,/invit\w* us/i],
  ['Məni gözlədiyinə görə sağ ol.',/thanks|thank you/i,/waiting for me/i],
  ['Gəldiyiniz üçün təşəkkür edirəm.',/thanks|thank you/i,/coming/i],
  ['Bizə kömək etdiyiniz üçün çox sağ olun.',/thanks|thank you/i,/help(?:ing)? us/i],
  ['Vaxtım olmadığı üçün gələ bilmədim.',/did(?:n['’]t| not) have (?:the )?time|had no time/i,/could(?:n['’]t| not) come|unable to come/i],
  ['Xəstə olduğum üçün işə getmədim.',/I was (?:sick|ill|unwell)/i,/did(?:n['’]t| not) go to work/i],
  ['Yağış yağdığına görə evdə qaldıq.',/rain/i,/we stayed (?:at )?home/i],
  ['Tıxacda qaldığım üçün görüşə gecikdim.',/stuck|caught/i,/traffic/i,/late (?:for|to) the meeting/i],
  ['Sən gəlmədiyin üçün biz getdik.',/you did(?:n['’]t| not) come/i,/we (?:left|went)/i],
  ['Siz gecikdiyinizə görə biz gözləməli olduq.',/you were late/i,/we had to wait/i],
  ['Yol bağlı olduğu üçün geri qayıtmalı olduq.',/road was (?:closed|blocked)/i,/we had to (?:go back|turn back|return)/i],
  ['Mesajını görmədiyim üçün cavab vermədim.',/did(?:n['’]t| not) see your message/i,/did(?:n['’]t| not) (?:reply|answer|respond)/i],
  ['Avtobusu qaçırdığım üçün işə gecikdim.',/missed the bus/i,/late for work/i],
  ['Yagis yagdigi ucun mesqe gede bilmedik.',/rain/i,/we (?:could(?:n['’]t| not)|were unable to) go to (?:practice|training)/i],
 ],
 en:[
  ["I'm sorry I'm late.",/gecikdiyim|gecikmişəm/iu,/üzr|bağışla/iu],
  ["I'm sorry I kept you waiting.",/səni|sizi/iu,/gözlətdiyim|gözlətmişəm/iu,/üzr|bağışla/iu],
  ["I'm sorry I couldn't call you.",/sənə|sizə/iu,/zəng edə bilmə/iu,/üzr|bağışla/iu],
  ['Sorry for bothering you.',/səni|sizi/iu,/narahat etdiyim/iu,/üzr|bağışla/iu],
  ["I'm sorry I didn't reply.",/cavab vermə/iu,/üzr|bağışla|peşmanam/iu],
  ['Thanks for letting me know!',/mənə/iu,/xəbər ver|bildir|məlumat ver/iu,/sağ ol|təşəkkür/iu],
  ['Thank you for inviting us.',/bizi/iu,/dəvət etdiy/iu,/sağ ol|təşəkkür/iu],
  ['Thank you for waiting for me.',/məni/iu,/gözlədiy/iu,/sağ ol|təşəkkür/iu],
  ['Thank you for coming.',/gəldiy/iu,/sağ ol|təşəkkür/iu],
  ['Thanks for helping us.',/bizə/iu,/kömək etdiy/iu,/sağ ol|təşəkkür/iu],
  ["I couldn't come because I didn't have time.",/vaxtım (?:olma|yox)/iu,/gələ bilm(?:ədim|irdim)/iu],
  ["Because I was sick, I didn't go to work.",/xəstə/iu,/işə getmədim/iu],
  ['We stayed home because it was raining.',/yağış/iu,/evdə qaldıq/iu],
  ['I was late for the meeting because I got stuck in traffic.',/tıxac|trafik/iu,/(?:görüşə|iclasa) gecikdim/iu],
  ["We left because you didn't come.",/gəlmədiyin|gəlmədin/iu,/getdik|çıxdıq|ayrıldıq/iu],
  ['Because you were late, we had to wait.',/gecikdiyin|gecikdin/iu,/gözləməli olduq|gözləməyə məcbur olduq/iu],
  ['We had to turn back because the road was closed.',/yol bağlı|yol bağlan/iu,/(?:qayıtmalı|dönməli) (?:olduq|idik)/iu],
  ["I didn't reply because I didn't see your message.",/mesajını|mesajınızı/iu,/görmədiy|görmədim/iu,/cavab vermədim/iu],
  ['I was late for work because I missed the bus.',/avtobusu qaçırd|avtobusa çatmad/iu,/işə gecikdim/iu],
  ["We couldn't go to practice because of the rain.",/yağış/iu,/məşqə gedə bilmədik/iu],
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
