// Author-written development cases. Check both actions and who performs them.
'use strict';
const {chromium}=require('playwright');
const cases={az:[],en:[]};
const cap=(text,lang)=>text[0].toLocaleUpperCase(lang)+text.slice(1);
for(const [how,by,what,doIt,verb,end,means,goal] of [
 ['düyməni basmaqla','pressing the button','qapını','open the door','aç','a',/press\w* (?:the )?button/iu,/open (?:the )?door/iu],
 ['bu düyməni basmaqla','pressing this button','faylı','save the file','saxla','ya',/press\w* this button/iu,/save (?:the )?file/iu],
 ['kodu daxil etməklə','entering the code','qapını','open the door','aç','a',/enter\w* (?:the )?code/iu,/open (?:the )?door/iu],
 ['ekrana toxunmaqla','touching the screen','menyunu','open the menu','aç','a',/(?:touch|tap)\w* (?:the )?screen/iu,/open (?:the )?menu/iu],
 ['hər gün məşq etməklə','practicing every day','tələffüzümü','improve my pronunciation','yaxşılaşdır','a',/practi[cs]\w* (?:every day|daily)/iu,/improve my pronunciation/iu],
 ['hər gün oxumaqla','reading every day','söz ehtiyatımı','expand my vocabulary','genişləndir','ə',/read\w* (?:every day|daily)/iu,/(?:expand|increase|improve) my vocabulary/iu],
 ['bileti əvvəlcədən almaqla','buying the ticket in advance','pula','save money','qənaət et','ə',/buy\w* (?:the |a )?ticket in advance/iu,/save money/iu],
 ['avtobusla getməklə','taking the bus','vaxta','save time','qənaət et','ə',/(?:tak\w* (?:the |a )?bus|go\w* by bus)/iu,/save time/iu]
]){
 for(const [person,ending] of [['I','əm'],['you','sən'],['we','ik'],['they','lər']]){
  const own=what.endsWith('ımı')||what.endsWith('ümü');
  const obj=own?what.slice(0,-3)+({I:what.slice(-3),you:what.endsWith('ümü')?'ünü':'ını',we:what.endsWith('ümü')?'ümüzü':'ımızı',they:what.endsWith('ümü')?'lərini':'larını'})[person]:what;
  const owner={I:'my',you:'your',we:'our',they:'their'}[person];
  const act=doIt.replace(' my ',' '+owner+' ');
  const target=new RegExp(goal.source.replace(' my ',' '+owner+' '),'iu');
  for(const ask of [false,true]){
   const aux=ask?'can '+person:person+' can';
   const endMark=ask?'?':'.';
   const infinitive=verb==='qənaət et'?'qənaət edə':verb+end;
   const predicate=infinitive+' bilir'+ending;
   const text=cap(how+' '+obj+' '+predicate,'az')+endMark;
   cases.az.push([text,new RegExp('^'+aux+'\\b','iu'),target,means,/\bby\b/iu,ask?/\?$/u:/\.$/u]);
   cases.en.push([cap(aux+' '+act+' by '+by,'en')+endMark,how,obj,predicate,endMark]);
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
