// Authored contrasts. Check separately which action belongs to each
// person, which one happened earlier, and which one happened today.
'use strict';
const {chromium}=require('playwright');
const cases={az:[],en:[]};
const speakers=[
 ['I','Mən','mənim','m'],['you','Sən','sənin','n'],
 ['we','Biz','bizim','q'],['they','Onlar','onların','lar']
];
const objects=[
 ['book','kitabı','returned','qaytardı','bought','aldığı','yesterday','dünən'],
 ['letter','məktubu','sent','göndərdi','written','yazdığı','last week','keçən həftə'],
 ['message','mesajı','read','oxudu','received','aldığı','two days ago','iki gün əvvəl'],
 ['ticket','bileti','returned','qaytardı','bought','aldığı','three days ago','üç gün əvvəl'],
 ['report','hesabatı','signed','imzaladı','prepared','hazırladığı','last month','keçən ay'],
 ['file','faylı','opened','açdı','saved','saxladığı','four weeks ago','dörd həftə əvvəl']
];
for(const [noun,obj,verb,finite,participle,relative,time,when] of objects){
 for(const [i,[who,sub,,suffix]] of speakers.entries()){
  for(const j of [i,(i+1)%speakers.length]){
   const [actor,,owner]=speakers[j];
   const inner=[relative+'m',relative+'n',relative+'mız',relative.slice(0,-2)+'qları'][j];
   const outer=finite+(finite.endsWith('i')?({q:'k',lar:'lər'}[suffix]||suffix):suffix);
   const az=[sub,i===j?'':owner,when,inner,obj,'bu gün',outer].filter(Boolean).join(' ')+'.';
   const en='Today, '+who+' '+verb+' the '+noun+' '+actor+' had '+participle+' '+time+'.';
   const actorPhrase=actor+' had '+participle;
   cases.az.push([az,new RegExp('today,? '+who+' '+verb,'iu'),new RegExp('the '+noun+' (?:that |which )?'+actorPhrase+' '+time,'iu')]);
   cases.en.push([en,when+' '+inner+' '+obj,'bu gün '+outer]);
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
