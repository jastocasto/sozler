// An authored diagnostic, separate from the fixed general benchmark.
// Supply a running local build and a Chromium executable. Score meaning
// cues, allowing variants, rather than requiring one exact sentence.
'use strict';
const {chromium}=require('playwright');
const cases={
 az:[
  ['Vöen',/tax(?:payer)? (?:id|identification)/i],
  ['voen',/tax(?:payer)? (?:id|identification)/i],
  ['VÖEN-imiz',/our tax|our TIN/i],
  ['VÖEN-iniz nədir?',/what.*your (tax|tin)/i],
  ['VÖEN-imi haradan tapa bilərəm?',/where.*find.*my.*(?:tax|tin)/i],
  ['Zəhmət olmasa, VÖEN-inizi yazın.',/please.*(?:write|enter).*your (?:tax|tin)/i],
  ['VÖEN və FİN kodunuzu daxil edin.',/enter.*(?:tax|tin).*(?:personal identification|personal id)/i],
  ['FİN kodu',/personal identification/i],
  ['ƏDV-siz',/(?:exclud|without|no).*VAT/i],
  ['Mən ƏDV ödəməliyəm?',/pay.*(?:VAT|value.added tax)/i],
  ['ƏDV daxil deyil.',/(?:VAT|value.added tax).*not included/i],
  ['18% ƏDV',/18\s*%.*(?:VAT|value.added tax)/i],
  ['Mən BDU-da oxuyuram.',/stud.*Baku State University/i],
  ['DİN məlumat yaydı.',/Ministry of (?:the Interior|Internal Affairs).*(?:statement|announc|release|report)/i],
  ['TƏBİB',/management.*medical|medical.*management/i],
  ['AYNA',/land transport/i],
  ['DİM',/exam.*cent/i],
  ['BMT-nin',/of (?:the )?U(?:N|nited Nations)/u],
  ['ABŞ-da',/in (?:the )?U(?:[.]?S|nited States)/u],
  ['QSC',/closed joint.stock/i],
  ['Xəzər MMC',/(?:Xəzər|Caspian).*LLC/i],
  ['DOST',/social (?:services|provision|security)/i],
  ['Mənim VÖEN-im yoxdur. ƏDV qiymətə daxildir?',/(?:don.t|do not).*?(?:TIN|tax ID).*?VAT.*?included/i]
 ],
 en:[
  ['VAT',/ƏDV|əlavə dəyər vergisi/iu],
  ['19% VAT',/19\s*%.*ƏDV/u],
  ['What is your taxpayer identification number?',/(?:VÖEN-iniz|eyniləşdirmə nömrəniz).*nədir/iu],
  ['Where can I find my tax ID?',/(?:VÖEN-imi|nömrəmi).*harada.*tapa/iu],
  ['Please enter your tax ID.',/(?:VÖEN-inizi|nömrənizi).*daxil edin/iu],
  ['Does the price include VAT?',/ƏDV.*daxil|daxil.*ƏDV/iu],
  ['VAT is not included.',/ƏDV.*daxil deyil/iu],
  ['Do I have to pay VAT?',/ƏDV.*ödəməli/iu],
  ['limited liability company',/MMC|məhdud məsuliyyətli cəmiyyət/iu],
  ['United Nations',/BMT|Birləşmiş Millətlər/iu],
  ['World Trade Organization',/ÜTT|Ümumdünya Ticarət/iu],
  ['IMF',/BVF|Beynəlxalq Valyuta/iu],
  ['Central Bank of Azerbaijan',/Mərkəzi Bank/iu],
  ['Baku State University',/Bakı Dövlət Universiteti/iu],
  ['State Traffic Police',/Dövlət Yol Polisi/iu],
  ['gross domestic product',/ÜDM|ümumi daxili məhsul/iu],
  ['non-governmental organization',/QHT|qeyri-hökumət/iu]
 ]
};
(async()=>{
 const [url,executablePath]=process.argv.slice(2);
 const browser=await chromium.launch({executablePath});
 try{
  const page=await browser.newPage({serviceWorkers:'block'});
  await page.goto(new URL('/translator/NOTICE.txt',url).href);
  for(const [source,group] of Object.entries(cases)){
   let passed=0;
   for(const [input,check] of group){
    const result=await page.evaluate(async ({source,input})=>(await import('/translator/engine.js')).translateDetailed(input,source),{source,input});
    const pass=result.complete&&check.test(result.text);
    console.log(JSON.stringify({source,input,output:result.text,pass}));
    if(pass)passed++;
   }
   console.error(source,passed,'/',group.length);
   if(passed!==group.length)process.exitCode=1;
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
