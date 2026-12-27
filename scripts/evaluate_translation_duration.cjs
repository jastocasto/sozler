'use strict';
// Authored meaning checks. A span in progress should not become a
// finished event, a future plan, or an event that started "years ago".
const {chromium}=require('playwright');
const cases={
 az:[
  ['İki ildir ki, Bakıda yaşayıram.',/I(?: have|['’]ve) (?:been living|lived)/iu,/Baku/iu,/(?:two|2) years/iu],
  ['Üç aydır burada işləyirik.',/we(?: have|['’]ve) (?:been working|worked)/iu,/here/iu,/(?:three|3) months/iu],
  ['Səhərdən bəri səni gözləyirəm.',/I(?: have|['’]ve) been waiting for you/iu,/since (?:this |the )?morning/iu],
  ['Dünəndən bəri yağış yağır.',/it(?: has|['’]s) been raining/iu,/since yesterday/iu],
  ['Bir həftədir ki, səndən xəbər almıram.',/I (?:have not|haven['’]t) heard from you/iu,/(?:one|a|1) week/iu],
  ['Beş gündür onu görmürəm.',/I (?:have not|haven['’]t) seen/iu,/(?:five|5) days/iu],
  ['Neçə ildir burada yaşayırsan?',/how (?:many years|long)/iu,/have you (?:lived|been living) here/iu,/\?/u],
  ['Nə vaxtdan bəri Azərbaycan dilini öyrənirsiniz?',/how long|since when/iu,/have you been (?:studying|learning) Azerbaijani/iu,/\?/u],
  ['On dəqiqədir avtobusu gözləyirəm.',/I(?: have|['’]ve) been waiting for the bus/iu,/(?:ten|10) minutes/iu],
  ['2020-ci ildən bəri burada işləyirəm.',/I(?: have|['’]ve) (?:worked|been working)/iu,/here/iu,/since 2020/iu],
  ['İki saatdır ki, danışırıq.',/we(?: have|['’]ve) been (?:talking|speaking)/iu,/(?:two|2) hours/iu],
  ['Son üç gündür yaxşı yatmıram.',/I (?:have not|haven['’]t) (?:slept|been sleeping) well/iu,/(?:last|past) (?:three|3) days/iu],
  ['Çoxdandır ki, görüşmürük.',/we (?:have not|haven['’]t) (?:met|seen each other)/iu,/long time|ages/iu],
  ['O vaxtdan bəri danışmırıq.',/we (?:have not|haven['’]t) (?:spoken|talked)/iu,/since(?: then)?[.!]?$/iu],
  ['Neçə dəqiqədir məni gözləyirsən?',/how (?:many minutes|long)/iu,/have you been waiting for me/iu,/\?/u],
  ['Uşaqlıqdan bəri bir-birimizi tanıyırıq.',/we(?: have|['’]ve) known each other/iu,/since (?:childhood|we were (?:kids|children))/iu],
  ['Bir saatdır ki, qar yağır.',/it(?: has|['’]s) been snowing/iu,/(?:an|one|1) hour/iu],
  ['Dünəndən bəri heç nə yeməmişəm.',/I (?:have not|haven['’]t) eaten(?: anything)? since|I(?: have|['’]ve) eaten nothing/iu,/since yesterday/iu]
 ],
 en:[
  ['I have lived in Baku for two years.',/[İi]ki il|2 il/iu,/Bakı(?:da| şəhərində)/u,/yaşayıram/iu],
  ["We've been working here for three months.",/üç ay|3 ay/iu,/burada|burda/iu,/işləyirik/iu],
  ['I have been waiting for you since this morning.',/səhərdən/iu,/səni|sizi/iu,/gözləyirəm/iu],
  ['It has been raining since yesterday.',/dünəndən/iu,/yağış yağır/iu],
  ["I haven't heard from you in a week.",/bir həftə|1 həftə/iu,/səndən|sizdən/iu,/xəbər (?:alm|yox|çıxm)/iu],
  ["I haven’t seen him for five days.",/beş gün|5 gün/iu,/onu/iu,/görmürəm|görməmişəm/iu],
  ['How long have you lived here?',/nə qədər|neçə|nə vaxtdan/iu,/burada|burda/iu,/yaşayırs/iu,/\?/u],
  ['How long have you been learning Azerbaijani?',/nə qədər|neçə|nə vaxtdan/iu,/Azərbaycan dili|Azərbaycanca/u,/öyrənirs/iu,/\?/u],
  ["I've been waiting for the bus for ten minutes.",/on dəqiqə|10 dəqiqə/iu,/avtobusu/iu,/gözləyirəm/iu],
  ["I've worked here since 2020.",/2020-ci ildən|2020-dən/iu,/burada|burda/iu,/işləyirəm/iu],
  ["We've been talking for two hours.",/[İi]ki saat|2 saat/iu,/danışırıq|söhbət edirik/iu],
  ["I haven't slept well for the last three days.",/son (?:üç|3) gün/iu,/yaxşı yatm/iu],
  ["We haven't seen each other in a long time.",/çoxdan|uzun (?:müddət|zaman)/iu,/görüşm|görmürük|görməmişik/iu],
  ["We haven't spoken since then.",/o vaxtdan|o zamandan|o gündən/iu,/danışm/iu],
  ['How many minutes have you been waiting for me?',/neçə dəqiqə/iu,/məni/iu,/gözləyirs/iu,/\?/u],
  ["We've known each other since childhood.",/uşaqlıqdan|uşaq vaxtı/iu,/bir-birimizi/iu,/tanıyırıq/iu],
  ["It's been snowing for an hour.",/bir saat|1 saat/iu,/qar yağır/iu],
  ["I haven't eaten anything since yesterday.",/dünəndən/iu,/heç (?:nə|bir şey)/iu,/yeməmişəm|yemirəm/iu]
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
