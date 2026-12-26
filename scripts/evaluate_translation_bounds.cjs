// Authored diagnostics for limits and timing. The fixed comparison is separate.
'use strict';
const {chromium}=require('playwright');
const cases={az:[],en:[]};
const cap=(s,locale)=>s[0].toLocaleUpperCase(locale)+s.slice(1);
const high=/\b(?:maximum|at most|no more than|up to|not more than)\b/iu;
const low=/\b(?:minimum|at least|no fewer than|no less than|not less than)\b/iu;
const azHigh=/(?<!\p{L})(?:ən çoxu?|maksimum|çox olmayaraq)(?!\p{L})/iu;
const azLow=/(?<!\p{L})(?:ən azı?|minimum|az olmayaraq)(?!\p{L})/iu;
function bound(yes,no){return {test:s=>yes.test(s)&&!no.test(s)}}
for(const [upper,az,en] of [[true,'ən çoxu','at most'],[false,'ən azı','at least']]){
 for(const [n,a,e] of [[2,'iki','two'],[5,'beş','five'],[15,'on beş','fifteen'],[40,'qırx','forty'],[28,'28','28']]){
  const numberEn=new RegExp('\\b(?:'+n+'|'+e+')\\b','iu');
  const numberAz=new RegExp('(?<![\\p{L}\\d])(?:'+n+'|'+a+')(?![\\p{L}\\d])','iu');
  const A=az+' '+a,E=en+' '+e;
  for(const [x,y,u,v] of [
   [A+' nəfər gələ bilər.',E+' people can come.',/people|persons/iu,/nəfər|adam|insan/iu],
   ['Bu iş '+A+' həftə çəkəcək.','This job will take '+E+' weeks.',/weeks/iu,/həftə/iu],
   ['Mən burada '+A+' gün qalacağam.',"I'll stay here for "+E+' days.',/days/iu,/gün/iu],
   ['Cavab üçün '+A+' dəqiqə vaxtınız var.','You have '+E+' minutes to answer.',/minutes/iu,/dəqiqə/iu],
   ['Hər həftə '+A+' saat işləyirəm.','I work '+E+' hours a week.',/hours/iu,/saat/iu],
   ['O, '+A+' manat ödəyəcək.','He will pay '+E+' manats.',/manat|AZN/iu,/manat|AZN/iu]
  ]){
   cases.az.push([cap(x,'az'),numberEn,u,upper?bound(high,low):bound(low,high)]);
   cases.en.push([cap(y,'en'),numberAz,v,upper?bound(azHigh,azLow):bound(azLow,azHigh)]);
  }
 }
}
for(const [az,en] of [
 ['Qatar bir azdan yola düşəcək.','The train will leave shortly.'],
 ['Film bir azdan başlayacaq.','The movie will start shortly.'],
 ['Avtobus bir azdan gələcək.','The bus will arrive shortly.'],
 ['Bir azdan qayıdacağam.',"I'll be back shortly."],
 ['Bir azdan sənə zəng edəcəyəm.',"I'll call you shortly."],
 ['Bir azdan görüşərik.',"I'll see you shortly."]
]){
 cases.az.push([az,/\b(?:soon|shortly|in a (?:little )?(?:while|bit|moment)|in a few minutes)\b/iu]);
 cases.en.push([en,/tezliklə|bir azdan|az sonra|bir qədər sonra|az müddət|qısa müddət|bir neçə dəqiqə/iu]);
}
async function run(){
 const [base,executablePath]=process.argv.slice(2);
 if(!/^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$/u.test(base))throw Error('Expected a local origin');
 const browser=await chromium.launch({executablePath});
 try{
  const page=await browser.newPage({serviceWorkers:'block'});
  await page.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
  await page.goto(new URL('/translator/NOTICE.txt',base).href);
  for(const [src,items] of Object.entries(cases)){
   let passed=0;
   for(const [input,...checks] of items){
    const result=await page.evaluate(async({input,src})=>
     (await import('/translator/engine.js')).translateDetailed(input,src),{input,src});
    const ok=result.complete&&checks.every(re=>re.test(src==='en'?result.text.toLocaleLowerCase('az'):result.text));
    passed+=Number(ok);
    console.log(JSON.stringify({src,input,output:result.text,ok}));
   }
   console.error(src,passed+'/'+items.length);
   if(passed!==items.length)process.exitCode=1;
  }
 }finally{await browser.close();}
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
module.exports=cases;
