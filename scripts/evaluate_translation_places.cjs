// End-to-end place retention on novel contexts. Independently written place
// forms avoid using the engine's own inflector as the expected answer.
// This is a narrow diagnostic, not a reference translation or fluency score.
'use strict';
const {chromium}=require('playwright');
const places=[
 ['Münhen','Munich','Münhendə','Münhendən','Münhenə'],
 ['Varşava','Warsaw','Varşavada','Varşavadan','Varşavaya'],
 ['Şəki','Shaki|Sheki','Şəkidə','Şəkidən','Şəkiyə'],
 ['Sankt-Peterburq','Saint Petersburg|St. Petersburg|St Petersburg','Sankt-Peterburqda','Sankt-Peterburqdan','Sankt-Peterburqa'],
 ['Pekin','Beijing|Peking','Pekində','Pekindən','Pekinə'],
 ['Saxalin','Sakhalin','Saxalində','Saxalindən','Saxalinə'],
 ['Qəbələ','Gabala|Qabala','Qəbələdə','Qəbələdən','Qəbələyə'],
 ['San-Fransisko','San Francisco','San-Fransiskoda','San-Fransiskodan','San-Fransiskoya'],
 ['Yeni Zelandiya','New Zealand','Yeni Zelandiyada','Yeni Zelandiyadan','Yeni Zelandiyaya'],
 ['Cənubi Koreya','South Korea','Cənubi Koreyada','Cənubi Koreyadan','Cənubi Koreyaya'],
 ['İngiltərə','England','İngiltərədə','İngiltərədən','İngiltərəyə'],
 ['Niderland','the Netherlands|Netherlands|Holland','Niderlandda','Niderlanddan','Niderlanda'],
 ['Qambiya','the Gambia|Gambia','Qambiyada','Qambiyadan','Qambiyaya'],
 ['İspaniya','Spain','İspaniyada','İspaniyadan','İspaniyaya'],
 ['Qazaxıstan','Kazakhstan','Qazaxıstanda','Qazaxıstandan','Qazaxıstana'],
 ['Əfqanıstan','Afghanistan','Əfqanıstanda','Əfqanıstandan','Əfqanıstana']
];
function examples(i){
 const [,names,at,from,to]=places[i],en=names.split('|')[0];
 const [,other,,,dest]=places[i^1];
 return [
  ['Yayda '+at+' kiçik bir mənzil kirayələdik.','We rented a small apartment in '+en+' in the summer.',names,at],
  ['Dünən '+from+' bir bağlama aldım.','Yesterday I received a package from '+en+'.',names,from],
  ['Həkimlər gələn ay '+to+' səfər etməyi planlaşdırırlar.','The doctors plan to travel to '+en+' next month.',names,to],
  ['Ailəsi üç il əvvəl '+from+' '+dest+' köçüb.','Her family moved from '+en+' to '+other.split('|')[0]+' three years ago.',names,from,other,dest]
 ];
}
function complete(text,forms){
 return forms.split('|').some(form=>(' '+text+' ').split(form).some((s,i,parts)=>
  i<parts.length-1&&/[^\p{L}\p{M}-]$/u.test(s)&&/^[^\p{L}\p{M}-]/u.test(parts[i+1])));
}
(async()=>{
 const [base,executablePath]=process.argv.slice(2);
 const browser=await chromium.launch({executablePath,headless:true});
 try{
  const page=await browser.newPage();
  await page.goto(new URL('/translator/NOTICE.txt',base).href);
  for(const src of ['az','en']){
   let total=0,passed=0;
   for(const [az,en,place,form,other,dest] of places.flatMap((_,i)=>examples(i))){
    const input=src==='az'?az:en;
    const result=await page.evaluate(async({input,src})=>
     (await import('/translator/engine.js')).translateDetailed(input,src),{input,src});
    const ok=src==='az'?complete(result.text,place)&&(!other||complete(result.text,other)):
     complete(result.text,form)&&(!dest||complete(result.text,dest));
    console.log(JSON.stringify({src,input,output:result.text,method:result.method,ok}));
    total++;
    if(ok)passed++;
   }
   console.error(src,passed+'/'+total);
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
