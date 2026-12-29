// Authored checks for the facts in sports results. Independent of FLORES.
// Run on the same local browser before and after changes to the translator.
'use strict';
const {chromium}=require('playwright');
const cases={
 az:[
  ['Hesab neçədir?',/what.*score/iu],
  ['Hesab bərabərdir.',/tied|level|draw/iu],
  ['Biz iki xal öndəyik.',/^we.*(?:lead|ahead|up)/iu,/two points|2 points/iu],
  ['Üç xal geridəyik.',/^we.*(?:behind|down|trail|back)/iu,/three points|3 points/iu],
  ['Onlar 6:4 hesabı ilə öndədirlər.',/^they.*(?:lead|ahead|up)/iu,/6[-–:]4/u],
  ['Dünən 13:9 hesabı ilə qalib gəldik.',/we won/iu,/13[-–:]9/u,/yesterday/iu],
  ['Bir xal fərqi ilə uduzdum.',/^I lost/iu,/by (?:a|1|one) point/iu],
  ['İki top fərqi ilə qalib gəldilər.',/^they won/iu,/by (?:2|two) goals/iu],
  ['Biz 3:2 hesabı ilə uduzduq.',/^we lost/iu,/3[-–:]2/u],
  ['Onlar bizi 8:6 hesabı ilə məğlub etdilər.',/^they (?:beat|defeated) us/iu,/8[-–:]6/u],
  ['Hesabı bərabərləşdirdik!',/^we (?:tied|equalized|levelled|leveled).*!/iu],
  ['Oyun 2:2 hesabı ilə başa çatdı.',/game.*ended/iu,/2[-–:]2/u],
  ['Oyun heç-heçə bitdi.',/game.*(?:draw|tie)/iu],
  ['Biz 4 xal ferqi ile qalib geldik.',/^we won/iu,/by (?:4|four) points/iu],
  ['Iki xal gerideyik.',/^we.*(?:behind|down|trail|back)/iu,/two points|2 points/iu],
  ['Hesabi beraberleshdirdiler.',/^they (?:tied|equalized|levelled|leveled)/iu],
  ['Bir xal öndə idik.',/^we were (?:ahead|up|leading)/iu,/point/iu],
  ['Biz heç-heçə etdik.',/^we (?:drew|tied)/iu]
 ],
 en:[
  ["What's the score?",/hesab.*neçə/iu],
  ['The score is tied.',/hesab.*bərabər/iu],
  ["We're up by two points.",/(?:[İi]ki|2) xal/iu,/öndəyik|irəlidəyik/iu],
  ['We are down by 3 points.',/(?:3|üç) xal/iu,/geridəyik/iu],
  ['They are leading 6–4.',/6[-–:]4/u,/öndədir|irəlidədir|liderlik edir/iu],
  ['We won 13-9 yesterday.',/dünən/iu,/13[-–:]9/u,/qalib gəldik|qazandıq/iu],
  ['I lost by one point.',/(?:bir|1) xal fərqi/iu,/uduzdum|məğlub oldum/iu],
  ['They won by two goals.',/(?:[İi]ki|2) (?:qol|top) fərqi/iu,/qalib gəldi|qazandı/iu],
  ['We lost 3-2.',/3[-–:]2/u,/uduzduq|məğlub olduq/iu],
  ['They beat us 8-6.',/8[-–:]6/u,/bizi/iu,/məğlub etdilər|uddular/iu],
  ['We tied the game!',/hesabı bərabərləşdirdik!/iu],
  ['The game ended 2–2.',/oyun/iu,/2[-–:]2/u,/başa çatdı|bitdi/iu],
  ['The match ended in a draw.',/oyun|matç/iu,/heç-heçə/iu],
  ['We won by 4 points.',/(?:4|dörd) xal fərqi/iu,/qalib gəldik|qazandıq/iu],
  ['We are trailing by two points.',/(?:[İi]ki|2) xal/iu,/geridəyik/iu],
  ['They equalized.',/hesabı bərabərləşdirdilər/iu],
  ['We were ahead by a point.',/(?:bir|1) xal/iu,/öndə idik|irəlidə idik/iu],
  ['We drew 1-1.',/1[-–:]1/u,/heç-heçə/iu]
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
