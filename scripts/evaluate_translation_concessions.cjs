// Controlled contrasts in completed events vs. possible future obstacles.
// Check the concession, participant and event separately. Allow paraphrases.
'use strict';
const {chromium}=require('playwright');
const cases={az:[],en:[]};
const people=[
 ['I','Mən','was','m','dim','əcəyəm'],
 ['you','Sən','were','n','din','əcəksən'],
 ['we','Biz','were','q','dik','əcəyik'],
 ['they','Onlar','were','lar','dilər','əcəklər']
];
const past=[
 ['məşqə','get','went to practice',/(?:went to|attended|made it to) (?:the )?(?:practice|training)/iu],
 ['evə','dön','returned home',/(?:returned|came|went|got) (?:back )?home/iu],
 ['oyuna','gəl','came to the game',/(?:came|went|got) to the (?:game|match)/iu],
 ['dərsə','get','went to class',/(?:went to|attended) (?:the )?(?:lesson|class)/iu]
];
for(const [p,[actor,who,copula,suffix]] of people.entries()){
 for(const [place,stem,done,action] of past){
  for(const q of [p,(p+1)%people.length]){
   const [other,subject,,,ending,future]=people[q];
   const pronoun=p===q?'':subject.toLowerCase()+' ';
   const pastForm=stem+(stem==='dön'?ending.replace('i','ü'):ending), futureForm=(stem==='get'?'ged':stem)+future;
   const clause='yorulsa'+suffix;
   const enWho=new RegExp('\\b'+other+' (?:still )?'+action.source,'iu');
   const enPast=actor+' '+copula+' tired';
   const enFuture=actor+' get tired';
   const pastClause=who+' '+clause+' da, ';
   const despite=who+' '+clause+' belə, ';
   const event=pronoun+place+' ';
   const futureAction=done.replace(/^went/u,'go').replace(/^returned/u,'return').replace(/^came/u,'come');
   cases.az.push([pastClause+event+pastForm+'.',/\b(?:although|though|but|despite|yet)\b/iu,
    new RegExp(actor+' (?:'+copula+'|got|felt) (?:very )?tired','iu'),action,enWho]);
   cases.az.push([despite+event+futureForm+'.',/\beven if\b/iu,new RegExp(actor+"(?: (?:get|am|are|feel)|['’](?:m|re)) tired",'iu'),
    new RegExp(other+"(?: will|['’]ll|(?: am| are|['’]m|['’]re) going to) (?:still )?"+futureAction.replace('practice','(?:practice|training)').replace('return home','(?:go|come|return|get) (?:back )?home'),'iu')]);
   const to=place==='məşqə'?/məşq(?:ə|lərə)/iu:place;
   const pastAz=new RegExp('(?:'+clause+' da|yorğun olsa'+suffix+' da|yorğun olma\\p{L}* baxmayaraq)','iu');
   const ifAz=new RegExp('(?:'+clause+' (?:belə|da)|yorğun olsa'+suffix+' (?:belə|da))','iu');
   cases.en.push(['Although '+enPast+', '+other+' '+done+'.',pastAz,to,stem==='dön'?new RegExp(pastForm+'|qayıt'+['dım','dın','dıq','dılar'][q],'iu'):pastForm]);
   cases.en.push(['Even if '+enFuture+', '+other+' will '+futureAction+'.',ifAz,to,stem==='dön'?new RegExp(futureForm+'|qayıd'+['acağam','acaqsan','acağıq','acaqlar'][q],'iu'):futureForm]);
  }
 }
}
async function run(){
 const [base,executablePath]=process.argv.slice(2);
 if(!/^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$/u.test(base))throw Error('Expected a local origin');
 const browser=await chromium.launch({executablePath});
 try{
  const page=await browser.newPage({serviceWorkers:'block'});
  await page.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
  await page.goto(new URL('/translator/NOTICE.txt',base).href);
  for(const [src,items] of Object.entries(cases)){
   let passed=0;
   for(const [input,...checks] of items){
    const result=await page.evaluate(async({input,src})=>
     (await import('/translator/engine.js')).translateDetailed(input,src),{input,src});
    const text=result.text;
    const ok=result.complete&&checks.every(re=>typeof re==='string'?text.toLocaleLowerCase('az').includes(re):re.test(text));
    passed+=Number(ok);
    console.log(JSON.stringify({src,input,output:text,ok}));
   }
   console.error(src,passed+'/'+items.length);
   if(passed!==items.length)process.exitCode=1;
  }
 }finally{await browser.close();}
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
module.exports=cases;
