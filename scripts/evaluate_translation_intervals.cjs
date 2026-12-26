// Local browser checks for changes to facts about time. These are authored
// diagnostics. They test specific facts, not general translation quality.
'use strict';
const {chromium}=require('playwright');
const days=/every (?:other day|two days|second day)|alternate days/iu;
const weeks=/every (?:other week|two weeks|second week)|alternate weeks/iu;
const daily=/[iİ]ki gündən bir|günaşırı/iu;
const weekly=/[iİ]ki həftədən bir|həftəaşırı/iu;
const cases={
 az:[
  ['Həkim mənə bir gündən bir dərman içməyi tapşırdı.',days,/doctor told me to take .*medicine/iu],
  ['Uşaqlar bir gündən bir məşq edirlər.',days,/train|practi[cs]|exercis/iu],
  ['Bir gündən bir kitabxanaya gedirəm.',days,/library/iu],
  ['Mən onu günaşırı görürəm.',days,/see/iu],
  ['Biz həftəaşırı görüşürük.',weeks,/meet/iu],
  ['Onlar iki gündən bir görüşürlər.',days,/meet/iu],
  ['İki həftədən bir evə qayıdırıq.',weeks,/home/iu],
  ['Mən ona üç aydan bir zəng edirəm.',/every three months/iu,/call/iu],
  ['Hər iki gün yağış yağdı.',/both days|the two days/iu,/rain/iu],
  ['Hər iki gün çox isti idi.',/both days|the two days/iu,/hot/iu],
  ['Biz hər iki həftənin sonunda məktəbdə olurduq.',/end of (?:both|the two) weeks/iu,/school/iu],
  ['Bu dərmanı hər iki saatdan bir qəbul edin.',/every two hours/iu,/take/iu],
  ['Dərslər həftədə iki dəfə keçirilir.',/twice a week/iu,/class|lesson/iu],
  ['Onlar ayda iki dəfə görüşürlər.',/twice a month/iu,/meet/iu],
  ['Bu dərmanı gündə üç dəfə qəbul edin.',/three times a day/iu,/take/iu],
  ['İki gündən bir yox, hər gün məşq edirəm.',/every day, not every (?:two days|other day)/iu,/train|practi[cs]|exercis/iu]
 ],
 en:[
  ['We meet every other week.',weekly,/görüşürük/u],
  ['She calls me every other day.',daily,/zəng edir/u],
  ['The doctor told me to take this medicine every other day.',daily,/dərmanı/u,/tapşırdı|tövsiyə etdi|qəbul edim/u],
  ['I go swimming every other day.',daily,/üzməyə gedirəm/iu],
  ['The magazine comes out every other month.',/iki aydan bir|ayaşırı/iu,/jurnal/iu],
  ['He visits us every other year.',/iki ildən bir|ilaşırı/iu,/ziyarət|baş çək/iu],
  ['They run every other morning.',daily,/səhər/iu,/qaç/iu],
  ['She comes here on alternate days.',daily,/gəlir/u],
  ['We meet every two days.',daily,/görüşürük/u],
  ['The bus runs every fifteen minutes.',/on beş dəqiqədən bir/iu,/avtobus/iu],
  ['Both days were very hot.',/hər iki gün /iu,/isti/iu],
  ['I work twice a week.',/həftədə iki dəfə/iu,/işləyirəm/u],
  ['They meet twice a month.',/ayda iki dəfə/iu,/görüş/iu],
  ['I call him every other Sunday.',weekly,/bazar günü/iu,/zəng edirəm/u],
  ['He trains every other day, not every day.',/hər gün yox, iki gündən bir/iu,/məşq edir/u],
  ['We play every week, not every other week.',/[iİ]ki həftədən bir yox, hər həftə/iu,/oynayırıq/u]
 ]
};

async function run(){
 const [base,executablePath]=process.argv.slice(2);
 const browser=await chromium.launch({executablePath});
 try{
  const page=await browser.newPage();
  await page.goto(new URL('/translator/NOTICE.txt',base).href);
  for(const [src,items] of Object.entries(cases)){
   let passed=0;
   for(const [input,...checks] of items){
    const result=await page.evaluate(async({input,src})=>
     (await import('/translator/engine.js')).translateDetailed(input,src),{input,src});
    const ok=result.complete&&checks.every(re=>re.test(result.text));
    passed+=Number(ok);
    console.log(JSON.stringify({src,input,output:result.text,ok}));
   }
   console.error(src,passed+'/'+items.length);
  }
 }finally{await browser.close();}
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
module.exports=cases;
