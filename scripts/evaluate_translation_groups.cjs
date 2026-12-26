// Authored group contrasts. These check person, quantity, action and polarity.
// Accept natural paraphrases and either simple or perfect past events.
'use strict';
const cases={az:[],en:[]};
const people=[
 ['us','ikimiz','üçümüz','hamımız','birimiz','dik','dıq'],
 ['you','ikiniz','üçünüz','hamınız','biriniz','diniz','dınız'],
 ['them','ikisi','üçü','hamısı','biri','di','dı']
];
const events=[
 ['məşqə get','went to practice',/\b(?:practice|training|workout)\b/iu,/məşq(?:ə|lərə)/u,'get','ged',false],
 ['evə qayıt','returned home',/\b(?:home|back to (?:the|our|your|their) house)\b/iu,/ev(?:ə|imizə|inizə|lərinə)/u,'qayıt','qayıd',true],
 ['məktuba cavab ver','answered the letter',/(?:answer|repl|respond).*\bletter\b/iu,/məktub\p{L}* .*cavab/u,'ver','ver',false],
 ['bileti al','bought the ticket',/(?:buy|bought|purchas|got).*\btickets?\b/iu,/bilet/u,'al','al',true]
];
for(const [who,two,three,all,one,deep,back] of people){
 for(const [az,en,check,azCheck,negative] of [
  [two+' də','both of '+who,/\b(?:both|two)\b/iu,new RegExp(two,'u'),false],
  [three+' də','all three of '+who,/\bthree\b/iu,new RegExp(three,'u'),false],
  [all,'all of '+who,/\ball\b/iu,new RegExp(all,'u'),false],
  ['heç '+one,'none of '+who,/\b(?:none|neither|not one)\b/iu,new RegExp('heç '+one,'u'),true]
 ]){
  const actor=new RegExp('\\b(?:'+({us:'us|we',you:'you',them:'them|they'})[who]+')\\b','iu');
  for(const [phrase,done,action,complement,stem,vowel,hard] of events){
   const root=stem+(negative?(hard?'ma':'mə'):'');
   const ending=hard?back:deep;
   const aztext=az+' '+phrase.slice(0,-stem.length)+root+ending+'.';
   const entext=en+' '+done+'.';
   const english=entext[0].toUpperCase()+entext.slice(1);
   const aze=aztext[0].toLocaleUpperCase('az')+aztext.slice(1);
   const impersonal=who==='them'&&negative;
   const amount=impersonal?/\b(?:none|neither|no one|nobody|not one)\b/iu:check;
   const person=impersonal?/\b(?:them|they|no one|nobody)\b/iu:actor;
   cases.az.push([aze,amount,person,action,/^(?!.*(?:did not|didn['’]t|won['’]t|will not|never)).*$/iu]);
   const past=root+ending+'(?:l[əa]r)?';
   const perfect=root+'m[ıi]ş?\\p{L}*';
   const reported=(negative?root+'y':vowel)+'[ıi]b\\p{L}*';
   cases.en.push([english,azCheck,complement,new RegExp('(?:'+past+'|'+perfect+'|'+reported+')[.!]?$','u')]);
  }
 }
}
function meets(src,output,checks){
 const text=src==='en'?output.toLocaleLowerCase('az'):output;
 return checks.every(re=>re.test(text));
}
async function run(){
 const [base,executablePath]=process.argv.slice(2);
 if(!/^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$/u.test(base))throw Error('Expected a local origin');
 const {chromium}=require('playwright');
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
    const ok=result.complete&&meets(src,result.text,checks);
    passed+=Number(ok);
    console.log(JSON.stringify({src,input,output:result.text,ok}));
   }
   console.error(src,passed+'/'+items.length);
   if(passed!==items.length)process.exitCode=1;
  }
 }finally{await browser.close();}
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
module.exports={cases,meets};
