// Independent of FLORES. Each authored case checks selected facts and
// wording in the browser. A pass is not a claim of general fluency.
'use strict';
const {chromium}=require('playwright');
const cases={
 az:[
  ['Komanda ilk yarıda üç qol buraxdı.',/conceded|gave up/iu,/three goals/iu,/first half/iu],
  ['Qapıçı iki qol buraxdı.',/conceded|gave up/iu,/two goals/iu,/goalkeeper/iu],
  ['Komandamız ilk oyunda qol buraxmadı.',/did not|didn.t/iu,/concede|give up/iu,/goal/iu,/first game/iu],
  ['Biz birinci hissədə dörd qol buraxdıq.',/conceded|gave up/iu,/four goals/iu,/first half/iu],
  ['Rəqib komanda iki qol vurdu.',/scored two goals/iu,/oppos|other team/iu],
  ['Bu gün dərsi buraxdım.',/missed|skipped/iu,/class/iu,/today/iu],
  ['Dünən məşqi buraxdım.',/missed|skipped/iu,/practic|training/iu,/yesterday/iu],
  ['O, növbəti iki oyunu buraxacaq.',/will miss|.ll miss|going to miss/iu,/next two (?:games|matches)/iu],
  ['Finalda bir qol fərqi ilə qalib gəldik.',/final/iu,/won by (?:a|one|1) goal/iu],
  ['Namizəd seçkidə beş səs fərqi ilə qalib gəldi.',/candidate/iu,/election/iu,/by five votes/iu],
  ['O, iki səs fərqi ilə seçkini qazandı.',/won/iu,/election/iu,/by two votes/iu],
  ['Növbəyə durun.',/get in line|join (?:a|the) queue|queue up/iu],
  ['Mən bir saat növbədə gözlədim.',/in line|in (?:a |the )?queue/iu,/an hour/iu],
  ['Bankda yarım saat növbədə dayandıq.',/bank/iu,/half an hour|30 minutes/iu,/in line|queue/iu],
  ['Kimin növbəsidir?',/whose turn/iu],
  ['Sabah növbəm saat səkkizdə başlayır.',/tomorrow/iu,/shift/iu,/eight|8/u],
  ['Qərar iyunun birində qüvvəyə minir.',/June (?:1|first)\b|first of June/iu,/force|effect/iu],
  ['Sərgi iyunun birində açılacaq.',/June (?:1|first)\b|first of June/iu,/exhibition/iu,/open/iu],
  ['Biz sentyabrın iyirmi birində Bakıya qayıdacağıq.',/September (?:21|twenty.one)\b/iu,/Baku/iu,/return|come back/iu],
  ['Bu gün ayın neçəsidir?',/what.*date/iu,/today/iu]
 ],
 en:[
  ['We lost by three points.',/üç xal/iu,/fərqi/iu,/uduzduq|məğlub olduq/iu],
  ['Our team won by four points.',/komandamız/iu,/dörd xal/iu,/qalib gəldi|uddu/iu],
  ['They drew the match.',/heç-heçə/u,/oyun|matç/iu],
  ['The goalkeeper conceded two goals.',/qapıçı/iu,/[İi]ki qol burax/iu],
  ['We conceded four goals in the first half.',/birinci hissə|ilk yarı/iu,/dörd qol burax/iu],
  ["Our team didn't concede a goal.",/komandamız/iu,/qol buraxma/iu],
  ['The team scored two goals in the second half.',/[İi]kinci hissə|[İi]kinci yarı/u,/iki qol vur/iu],
  ['I missed practice yesterday.',/dünən/iu,/məşqi buraxdım/iu],
  ['She will miss the next two games.',/növbəti iki/iu,/oyunu buraxacaq/iu],
  ['He broke his left arm.',/sol qol/iu,/sındır|qır/iu],
  ['They lost by a single vote.',/bir səs/iu,/uduz|məğlub/iu],
  ['She won the election by five votes.',/seçki/iu,/beş səs/iu,/qalib|qazan/iu],
  ['I waited in line for half an hour.',/yarım saat|30 dəqiqə/iu,/növbə/iu,/gözlə/iu],
  ['Please get in line.',/zəhmət olmasa|xahiş/iu,/növbəyə|sıraya/iu],
  ['Whose turn is it?',/kimin/iu,/növbə/iu],
  ['My shift starts at noon.',/növbəm/iu,/günorta/iu,/başla/iu],
  ['What is today\'s date?',/ayın neçəsi|tarix/iu],
  ['Today is the third of April.',/bu gün/iu,/aprelin (?:üçüdür|3-dür)/iu],
  ['The exhibition will open on the first of June.',/sərgi/iu,/iyunun (?:bir|1-)/iu,/açıl/iu],
  ['The museum opened on the fifteenth of June.',/muzey/iu,/iyunun (?:on beş|15-)/iu,/açıl/iu]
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
