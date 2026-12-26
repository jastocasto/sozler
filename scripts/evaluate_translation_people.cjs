// Authored development checks. Keep both people, the action, question form,
// and polarity in embedded clauses. Check navigation separately from defeat.
'use strict';
const {chromium}=require('playwright');
const cases={az:[],en:[]};
const cap=(s,lang)=>s[0].toLocaleUpperCase(lang)+s.slice(1);
const actors=[
 ['mənim','I','am','was','olduğumu','getdiyimi','gözlədiyimi','yaşadığımı'],
 ['sənin','you','are','were','olduğunu','getdiyini','gözlədiyini','yaşadığını'],
 ['bizim','we','are','were','olduğumuzu','getdiyimizi','gözlədiyimizi','yaşadığımızı'],
 ['onların','they','are','were','olduqlarını','getdiklərini','gözlədiklərini','yaşadıqlarını']
];
for(const [a,b,yes,past] of [['bilmirəm',"I don't know",false,false],['bilmirdim',"I didn't know",false,true],['bilirsən','Do you know',true,false],['bilirdin','Did you know',true,true]]){
 const end=yes?'?':'.';
 const first=new RegExp('^'+b.replace("don't","(?:do not|don['’]t)").replace("didn't","(?:did not|didn['’]t)")+'\\b','iu');
 const main=new RegExp('(?<!\\p{L})'+a+'(?:mi)?(?!\\p{L})','iu');
 for(const [owner,p,am,was,be,go,wait,live] of actors){
  const copula=past?was:am;
  const actor=new RegExp('\\b'+p+'\\b','iu');
  for(const [az,en,check,verb] of [
   ['harada '+be,'where '+p+' '+copula,/\bwhere\b/iu,be],
   ['kim '+be,'who '+p+' '+copula,/\bwho\b/iu,be],
   ['hara '+go,'where '+p+' '+copula+' going',/\bgoing\b/iu,go],
   ['kimi '+wait,'who '+p+' '+copula+' waiting for',/\bwaiting for\b/iu,wait],
   ['harada '+live,'where '+p+' '+(past?'lived':'live'),/\blived?\b/iu,live]
  ]){
   const input=cap(owner+' '+az+' '+a,'az')+end;
   const finite=verb===live?(past?'lived':'live'):copula;
   const suffix=finite==='am'?'(?: am|[’\\x27]m)':finite==='are'?'(?: are|[’\\x27]re)':' '+finite;
   const sub=new RegExp('\\b'+p+suffix+'\\b','iu');
   cases.az.push([input,first,actor,check,sub,yes?/\?$/u:/[.]$/u]);
   const embedded=new RegExp('(?:^| )'+az+'(?= |$)','iu');
   cases.en.push([b+' '+en+end,main,embedded,yes?/\?$/u:/[.]$/u]);
  }
 }
}
for(const [person,en,possessive,form] of [['mən','I','yolumu','azdım'],['sən','you','yolunu','azdın'],['biz','we','yolumuzu','azdıq'],['onlar','they','yollarını','azdılar']]){
 for(const [az,place] of [['meşədə','in the forest'],['şəhərdə','in the city'],['evə gedərkən','on the way home']]){
  for(const near of [true,false]){
   const source=cap([person,az,near?'az qala':'',possessive,form].filter(Boolean).join(' '),'az')+'.';
   const target=cap(en,'en')+(near?' almost':'')+' got lost '+place+'.';
   const nearEn=/\b(?:almost|nearly)\b/iu,nearAz=/az qala|az qaldı/iu;
   const owner={I:'my',you:'your',we:'our',they:'their'}[en];
   const path=new RegExp('\\b'+en+' (?:almost |nearly )?(?:got lost|lost '+owner+' way)\\b','iu');
   const location={meşədə:/\b(?:forest|woods)\b/iu,şəhərdə:/\b(?:city|town)\b/iu,'evə gedərkən':/\bhome\b/iu}[az];
   cases.az.push([source,path,location,near?nearEn:{test:s=>!nearEn.test(s)}]);
   const action=new RegExp('(?:^| )(?:'+form+'|'+possessive+' itir'+form.slice(2)+')(?!\\p{L})','iu');
   cases.en.push([target,new RegExp(az,'iu'),action,near?nearAz:{test:s=>!nearAz.test(s)}]);
  }
 }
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
