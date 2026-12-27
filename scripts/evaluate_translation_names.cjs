'use strict';
// Run on a locally served build. These authored prompts are separate from the general scoring set.
const {chromium}=require('playwright');
const queries={
 en:[
  "He lost to Carter in Edinburgh.",
  "The team lost to Wilson in Brisbane.",
  "She played against Anderson in Liverpool.",
  "He lost against Raonic in the Brisbane Open.",
  "The visitors flew from Edinburgh to Wellington.",
  "She competed against Parker yesterday.",
  "Our coach spoke with William Taylor.",
  "We saw a painting by William Turner at the museum.",
  "Freud and Einstein exchanged letters.",
  "The researchers from Stanford University flew to Washington.",
  "We visited Brisbane last spring.",
  "The train left Liverpool two hours late.",
  "The coach never lost to Morgan in 2016.",
  "The team beat Robinson by four points."
 ],
 az:[
  "Onlar Brisbendən Edinburqa uçdular.",
  "Ötən il Edinburqda yaşadım.",
  "Çarlz Darvin bu haqda kitab yazdı.",
  "Mən dünən axşam Vilyam Teylorla danışdım.",
  "Mən Kennedinin çıxışını oxudum.",
  "Albert Eynşteyn fizika ilə maraqlanırdı.",
  "Biz o vaxt Brisbendə işləyirdik.",
  "Corc Vaşinqton ABŞ-nin ilk prezidenti idi.",
  "Artur bu həftə Liverpula getməyəcək.",
  "Mənim dostum Vilson bizi dünən axşam gördü.",
  "Ziqmund Freydin kitabı maraqlıdır.",
  "Vilyam Şekspir İngiltərədə anadan olub.",
  "Maykl Cordan bu barədə danışmadı.",
  "Çarlz Dikkensin kitablarını oxumağı sevirəm."
 ]
};
(async()=>{
 const [url,executablePath]=process.argv.slice(2);
 const browser=await chromium.launch({executablePath});
 try {
 const page=await browser.newPage({serviceWorkers:'block'});
 await page.goto(new URL('/translator/NOTICE.txt',url).href);
 for(const [source,items] of Object.entries(queries)){
  for(const [id,input] of items.entries()){
   const res=await page.evaluate(async({input,source})=>(await import('/translator/engine.js')).translateDetailed(input,source),{input,source});
   console.log(JSON.stringify({source,id,input,output:res.text,method:res.method}));
  }
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
