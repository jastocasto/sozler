// Authored development checks for the mode of travel, place, participants
// and polarity. These are not an estimate of general translation quality.
'use strict';
const {chromium}=require('playwright');
const foot=/\bwalk(?:s|ed|ing)?\b|on foot/iu;
const car=/\bdr(?:ove|iv(?:e|en|es|ing))\b|\bcar\b/iu;
const bike=/\b(?:bicycle|bike|cycled?|cycling)\b/iu;
const cases={
 az:[
  ['Dünən parka piyada getdim.',foot,/park/iu,/yesterday/iu],
  ['Mən işə piyada gedirəm.',foot,/to work/iu],
  ['Mən hər gün işə piyada gedirəm.',foot,/work/iu,/every day|daily/iu],
  ['Biz səhər tezdən piyada evə qayıtdıq.',foot,/home/iu,/early/iu,/back|return/iu],
  ['O, məktəbə velosipedlə gedir.',bike,/school/iu],
  ['Hər gün dərsə avtobusla gedirəm.',/class|lesson/iu,/bus/iu,/every day|daily/iu],
  ['Onlar stadiona maşınla getdilər.',car,/stadium/iu],
  ['Mən onu məktəbə maşınla apardım.',car,/him|her|them/iu,/school/iu],
  ['O, işə piyada yox, avtobusla gedir.',/bus/iu,/not (?:on foot|walk)/iu,/work/iu],
  ['Maşınla yox, piyada gəldik.',/came/iu,foot,/not (?:by|in a) car/iu],
  ['Piyada gəlməmişəm, avtobusla gəlmişəm.',/bus/iu,/not (?:come )?on foot|didn.t walk/iu],
  ['Uşaqlar məktəbə piyada getdilər.',/children|kids/iu,/school/iu,foot],
  ['Məktəbdən evə piyada qayıtdım.',foot,/home/iu,/from school/iu,/return|back/iu],
  ['Bağdan dənizə piyada getdik.',foot,/garden/iu,/sea/iu],
  ['Biz evdən işə maşınla gedirik.',car,/from home/iu,/to work/iu],
  ['Avtobusu qaçırdığım üçün evə piyada getdim.',/I missed the bus/iu,foot,/home/iu],
  ['Siz məktəbə piyada gedirsiniz?',foot,/school/iu,/\?/u],
  ['Biz Gəncədən Bakıya qatarla gəldik.',/from Ganja to Baku/iu,/train/iu],
  ['Mən işə maşınla getmirəm.',car,/work/iu,/not|n.t/iu],
  ['Mən məktəbə maşınla getmədim.',car,/school/iu,/did not|didn.t/iu],
  ['Mən dünən velosipedlə evə getdim.',bike,/home/iu,/yesterday/iu],
  ['Hava yaxşı olduğuna görə işə piyada getdim.',foot,/work/iu,/weather/iu],
  ['Avtobus gəlmədiyi üçün məktəbə piyada getməli olduq.',foot,/school/iu,/had to/iu,/bus (?:did not|didn.t|never)/iu],
  ['Səhər evdən çıxıb dayanacağa piyada getdim.',/morning/iu,foot,/bus stop/iu],
 ],
 en:[
  ['We walked to the library after school.',/kitabxanaya/iu,/məktəbdən sonra/iu,/piyada/iu],
  ['I walk to work every day.',/işə/u,/piyada/iu,/hər gün/iu],
  ['Did you drive to the airport yesterday?',/hava limanına/iu,/maşınla|avtomobillə|sürd/iu,/dünən/iu,/\?/u],
  ["I didn't drive to the airport.",/hava limanına/iu,/maşınla|avtomobillə|sürmə/iu,/mədim/iu],
  ['They walked from the hotel to the station.',/oteldən/iu,/stansiyaya/iu,/piyada/iu],
  ['They drove from Ganja to Baku.',/Gəncədən Bakıya/u,/maşınla|avtomobillə|sürd/iu],
  ['We often cycle to school.',/məktəbə/iu,/velosiped/iu,/tez-tez/iu],
  ['We drove to the village last night.',/kəndə/iu,/maşınla|avtomobillə|sürd/iu,/dünən axşam|dünən gecə/iu],
  ['Tom walked home alone.',/tək/iu,/evə/iu,/piyada/iu],
  ['I am walking to the office.',/ofisə/iu,/piyada/iu],
  ['We walked to the office in the rain.',/ofisə/iu,/yağış/iu,/piyada/iu],
  ['They drove us to the station.',/bizi/iu,/stansiyaya/iu,/maşınla|avtomobillə/iu,/apardılar/iu],
  ['I rode my bike to the hospital.',/xəstəxanaya/iu,/velosipedimlə|velosipedimi sürd/iu],
  ['I traveled from London to Paris by train.',/Londondan Parisə/u,/qatarla/iu],
  ['We took the train to Tbilisi.',/Tbilisiyə/u,/qatarla/iu,/getdik|səfər etdik/iu],
  ['She takes the bus to work.',/işə/u,/avtobusla/iu,/gedir/iu],
  ['He goes to school by bike.',/məktəbə/iu,/velosiped/iu],
  ['I walked to the post office to send a letter.',/poçt/iu,/məktub/iu,/piyada/iu],
  ['She drove to work on Friday and walked home.',/işə maşınla/iu,/evə piyada/iu,/cümə/iu],
  ['Can we walk to the stadium?',/stadiona/iu,/piyada/iu,/bilərik/iu],
  ['They never drive to the city.',/heç vaxt/iu,/şəhərə/iu,/maşınla|avtomobillə/iu,/getmirlər/iu],
  ['He was walking to work when it started to rain.',/işə/u,/yağış/iu,/piyada/iu],
  ['We walked to the station, but we missed the train.',/stansiyaya/iu,/piyada/iu,/qatarı qaçırdıq/iu],
  ['I missed the bus and had to walk to work.',/avtobusu qaçırdım/iu,/işə/iu,/piyada/iu,/getməli/iu],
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
