'use strict';
// Original diagnostic examples. Require both clauses, roles and polarity.
// These checks do not measure overall translation quality.
const reports={
 az:[
  ['Sənə dedim ki, sabah gələcəyəm.',/^I told you\b/iu,/\bI (?:would|will) come tomorrow\b/iu],
  ['Mənə dedin ki, sabah gələcəksən.',/^You told me\b/iu,/\byou (?:would|will) come tomorrow\b/iu],
  ['Leyla mənə dedi ki, sən ona zəng edəcəksən.',/^Leyla told me\b/u,/you (?:would|will|were going to) call (?:her|them|him)/iu],
  ['Mən demədim ki, sən gələcəksən.',/^I (?:did not|didn['’]t) say\b/iu,/you(?: (?:would|will) come|[’\x27]re coming)\b/iu],
  ['Dedim ki, sən gəlməyəcəksən.',/^I said\b/iu,/you (?:would not|will not|wouldn['’]t|won['’]t) come\b/iu],
  ['Mənə demədin ki, onlar bizi gözləyəcəklər.',/^You (?:did not|didn['’]t) tell me\b/iu,/they (?:would|will) wait for us/iu],
  ['Müəllim dedi ki, biz hazırıq.',/^The teacher said\b/iu,/we(?: (?:are|were)|[’\x27]re) ready/iu],
  ['Aysel dedi ki, Murad hələ evdədir.',/^Aysel said\b/u,/Murad (?:is|was) still (?:at )?home/iu],
  ['Mənə dedi ki, hazır deyil.',/told me\b/iu,/(?:not|n['’]t) ready/iu],
  ['Dedilər ki, bu gün işə gedə bilməyəcəklər.',/^They said\b/iu,/(?:wouldn['’]t|would not|won['’]t|will not) be able to go to work today/iu],
  ['Men sene dedim ki, sabah zeng edeceyem.',/^I told you\b/iu,/I (?:will|would) call tomorrow/iu],
  ['Bilirdim ki, siz bizə kömək edəcəksiniz.',/^I knew\b/iu,/you (?:would|will|were going to) help us/iu],
  ['Bilmirəm ki, sən niyə gəlmədin.',/I (?:do not|don['’]t) know why you (?:did not|didn['’]t) come/iu],
  ['Düşünürəm ki, onlar sabah qayıdacaqlar.',/^I think\b/iu,/they will (?:return|come back) tomorrow/iu],
  ['Mənə dedin ki, dünən ona zəng etmədin.',/^You told me\b/iu,/you (?:did not|didn['’]t) call (?:her|him|them) yesterday/iu],
  ['Mənə dedin ki, sabah gələcəksən. İndi deyirsən ki, gəlməyəcəksən.',/^You told me\b/iu,/come tomorrow\./iu,/now you(?: say|[’\x27]re saying)/iu,/(?:will not|won['’]t) come/iu],
  ['Mənim gələcəyimi bilirdin.',/^You knew\b/iu,/I would come/iu],
  ['Sənin gəlməyəcəyini bilirdim.',/^I knew\b/iu,/you (?:would not|wouldn['’]t) come/iu],
  ['Leyla Muradın sabah gələcəyini dedi.',/^Leyla said\b/iu,/Murad would come tomorrow/iu],
  ['Bizim evdə olduğumuzu bilmirdilər.',/^They (?:did not|didn['’]t) know\b/iu,/we were (?:at )?home/iu],
  ['Sənin hazır olmadığını bilirəm.',/^I know\b/iu,/you (?:are not|aren['’]t) ready/iu],
  ['Onların bizə kömək edəcəklərini bilmirdim.',/^I (?:did not|didn['’]t) know\b/iu,/they (?:would|were going to) help us/iu],
  ['Sabah gələcəyimizi dedik.',/^We said\b/iu,/we(?: would|[’\x27]re going to) come tomorrow/iu],
  ['Gəlib-gəlməyəcəyimizi bilmirəm.',/^I (?:do not|don['’]t) know (?:if|whether) we(?: (?:will|are going to)|[’\x27]ll) come/iu]
 ],
 en:[
  ['I told you that I would come tomorrow.',/sənə|sizə/iu,/dedim/iu,/sabah/iu,/gələcəy(?:əm|imi)/iu],
  ['You told me you would come tomorrow.',/mənə/iu,/dedin/iu,/sabah/iu,/gələcəy(?:ini|sən)|gələcəksən/iu],
  ['The coach told us that we would play tomorrow.',/məşqçi/iu,/bizə/iu,/dedi/iu,/sabah/iu,/oynayacağ(?:ıq|ımızı)/iu],
  ["I didn't say that you would come.",/demədim|deməmişəm/iu,/gələcək(?:sən)|gələcəyini/iu],
  ["I said you wouldn't come.",/dedim/iu,/gəlməyəcək(?:sən)|gəlməyəcəyini/iu],
  ['You did not tell me that they would wait for us.',/mənə/iu,/demədin/iu,/bizi/iu,/gözləyəcək(?:lər)|gözləyəcəklərini/iu],
  ['The teacher said we were ready.',/müəllim/iu,/dedi/iu,/hazır(?:ıq| idik| olduğumuzu)/iu],
  ['Aysel said Murad was still at home.',/Aysel/u,/Murad/u,/dedi|deyib/iu,/hələ/iu,/evdə/iu],
  ['We told the doctor that we were not ready.',/həkimə/iu,/dedik/iu,/hazır (?:deyil|olmadı)/iu],
  ["They told us that they wouldn't be able to come to practice today.",/bizə/iu,/dedilər/iu,/bu gün/iu,/məşqə gələ bilməyəcək/iu],
  ["Leyla says she'll call us tonight.",/Leyla/u,/deyir/iu,/bu axşam/iu,/bizə zəng edəcək/iu],
  ['I knew you would help us.',/bilirdim/iu,/bizə kömək edəcək(?:sən|siniz)|bizə kömək edəcəyini/iu],
  ["I don't know why you didn't come.",/bilmirəm/iu,/niyə|nə üçün/iu,/gəlmədi/iu],
  ['I think they will come back tomorrow.',/düşünürəm|fikirləşirəm|məncə/iu,/sabah/iu,/qayıdacaq/iu],
  ["You told me that you didn't call her yesterday.",/mənə/iu,/dedin/iu,/dünən/iu,/ona zəng (?:etmədi|vurmamısan)/iu],
  ["You told me you would come tomorrow. Now you say you won't come.",/mənə/iu,/dedin/iu,/sabah/iu,/gələcək|gələcəy/iu,/[iİ]ndi/iu,/deyirsən/iu,/gəlməyəcək|gəlməyəcəy/iu],
  ['I know that you are not at work.',/bilirəm/iu,/işdə (?:deyil|olmadı)/iu],
  ['I thought we would have to wait.',/düşünürdüm|düşündüm|fikirləş|elə bilirdim/iu,/gözləməli|gözləməyimiz/iu],
  ["I don't know whether we will come tomorrow.",/bilmirəm/iu,/sabah/iu,/gəlib-gəlməyəcəyimizi/iu],
  ["She doesn't know if I will be ready.",/bilmir/iu,/hazır olub-olmayacağımı/iu],
  ['I knew they would not help you.',/bilirdim/iu,/sənə kömək etməyəcək/iu],
  ['Did you tell Aysel that we would come?',/Ayselə/u,/dedin/iu,/gələcəy(?:ik|imizi)/iu,/\?$/u],
  ['Do you know if they will come?',/bilirsən|bilirsiniz/iu,/gəlib-gəlməyəcəklərini|gələcəklərmi/iu,/\?$/u],
  ['I told you to come. I didn’t tell you that I would come.',/gəl/iu,/sənə/iu,/demədim|deməmişəm/iu,/gələcəy(?:əm|imi)/iu]
 ]
};
async function run(){
 const {chromium}=require('playwright');
 const [base,executablePath,mode,path]=process.argv.slice(2);
 if(!/^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/u.test(base))throw Error('Expected a local origin');
 const browser=await chromium.launch({executablePath});
 try{
  const page=await browser.newPage({serviceWorkers:'block'});
  await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   return url.origin===base&&!url.pathname.startsWith('/api/')?route.continue():route.abort();
  });
  await page.goto(new URL('/translator/NOTICE.txt',base).href);
  const translate=(input,src)=>page.evaluate(async({input,src})=>
   (await import('/translator/engine.js')).translateDetailed(input,src),{input,src});
  if(mode==='--probe'){
   const cases=JSON.parse(require('node:fs').readFileSync(path,'utf8'));
   for(const src of ['az','en'])for(const [i,[typ,az,en]] of cases.entries()){
    const {complete,text}=await translate(src==='az'?az:en,src);
    console.log(JSON.stringify({src,i,typ,complete,text}));
   }
   return;
  }
  for(const [label,suite] of Object.entries({reports}))for(const [src,items] of Object.entries(suite)){
   let passed=0;
   for(const [input,...checks] of items){
    const result=await translate(input,src);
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
module.exports={reports};
