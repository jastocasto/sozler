// Run against a locally served dist/ with Playwright installed.
// node scripts/evaluate_translation.cjs http://127.0.0.1:8000 [chromium-path] [flores-directory]
// Optional flores-directory is the evaluation/ folder from Mozilla's
// firefox-translations-models. JSONL retains IDs, hypotheses, and references
// for chrF or blind review. Source and reference files stay on disk.
// Each assertion checks one critical piece of meaning, not overall fluency.
const {chromium}=require('playwright');
const {readFile}=require('node:fs/promises');
const path=require('node:path');
const {createHash}=require('node:crypto');
const cases={
 en:[
  ["As you read today's Scriptures, read slowly and attentively, allowing the Holy Spirit to speak to you as you meditate on His Word.", /oxuyun/iu, /Ruh/iu, /Kəlam/iu, /düşün/iu, /danış/iu],
  ['As you prepare dinner, pause briefly, allowing the children to ask questions.', /hazırla/iu, /uşaq/iu, /sual/iu],
  ['Leave the window open, allowing fresh air to enter the kitchen.', /pəncərə/iu, /hava/iu, /mətbəx/iu],
  ['What time should we start tomorrow evening?', /sabah axşam/iu, /saat neçədə başlayaq/iu],
  ['Education took a back seat this year.', /təhsil/iu, /diqqət|prioritet|əhəmiyyət/iu, '!oturacaq'],
  ['My daughter took a back seat in the car.', /maşın|avtomobil/iu, /oturacaq/iu],
  ['It rained cats and dogs all evening.', /yağış|leysan/iu, /axşam/iu, '!pişik'],
  ['The volunteers fed the cats and dogs.', /pişik/iu, /itlər/iu],
  ['She kept us in the loop during the move.', /məlumat|xəbər/iu, '!döngə'],
  ['Both families struggled to make ends meet.', /dolan|xərc|güzəran/iu],
  ["Leyla didn't spill the beans about the present.", /sirr/iu, '!lobya'],
  ['The cook spilled the beans on the floor.', /lobya|paxla/iu, '!sirr'],
  ['The nurse is studying multiple sclerosis.', /dağınıq skleroz/iu],
  ['Each stamp costs 18 cents.', /18 sent/iu],
  ['The hearing is at 15:30 on Friday.', /15:30/u, /cümə/iu],
  ['The office will not open tomorrow.', /sabah/iu, /açılma|açmay|açıq olmay/iu],
  ['Open https://example.org/kitab?title=night and check the date.', /https:\/\/example\.org\/kitab\?title=night/u, /tarix/iu],
  ['The proposal came out of the blue.', /gözlənilmə|qəfil/iu],
  ['Take the scarf out of the blue box.', /mavi|göy/iu, /qutu/iu]
 ],
 az:[
  ['Qatar neçədə gəlir', /what time/iu, /train/iu, /arriv|come/iu],
  ['Sabah neçədə görüşək', /what time should we meet tomorrow/iu],
  ['Bu gödəkçə neçəyədir', /how much/iu, /jacket/iu, '!what time'],
  ['Hər hansı dayanacaq uyğundur', /any stop/iu, '!what', '!?'],
  ['Danışıqlar arxa plana keçəcək.', /talks|negotiations/iu, /less attention|lower priority|less important/iu],
  ['Məktub almısız?', /(?:have you (?:bought|got|received)|did you (?:buy|get|receive))/iu, /letter/iu],
  ['Cavab gələndə ürəyimizə su səpildi.', /relie(?:ved|f)|at ease/iu, /we|our|us/iu],
  ['O, güllərə su səpdi.', /water/iu, /flowers|roses/iu],
  ['Yeni məşqçi komandanın qalibiyyət silsiləsindən danışdı.', /winning streak|series of (?:victories|wins)/iu],
  ['Bacım dağınıq skleroz haqqında məqalə yazır.', /multiple sclerosis/iu, /sister/iu],
  ['Hər nüsxə 25 qəpikdir.', /25 qapiks?/iu],
  ['Dərsi gələn aya keçiriblər.', /next month/iu, /moved|rescheduled|postponed|put off/iu],
  ['Sənəd bir göz qırpımında yoxa çıxdı.', /instant|moment|blink|flash/iu, /disappear|vanish/iu],
  ['Görüşü ləğv etmədilər.', /did not cancel|didn.t cancel|was(?:n.t| not) cancel/iu],
  ['Hesabatı sabah göndərəcəyik.', /tomorrow/iu, /send/iu],
  ['Düzünü desəm, bileti tapa bilmədim.', /honest/iu, /could(?:n.t| not)|unable/iu],
  ['Cavabı nigar+ders@example.org ünvanına yazın.', /nigar\+ders@example\.org/u],
  ['Sənədlər saat 16:45-də çatdı.', /16:45|4:45/iu],
  ['Bunu nə vaxt öyrəndiniz?', /when/iu, /learn|find out|discover/iu]
 ]
};
async function focusedCases(page,fileName) {
 const file=path.join(__dirname,'content/translation',fileName);
 const lines=(await readFile(file,'utf8')).trim().split(/\r?\n/u).filter(line=>line&&!line.startsWith('#'));
 let passed=0;
 for(const line of lines){
  const [source,input,reference,...cues]=line.split('\t');
  if(!reference||!cues.length)throw Error('Incomplete check for '+input);
  const answer=await translate(page,input,source);
  // JavaScript's default case folding does not equate Azerbaijani İ and i.
  const localized=source==='en'?answer.toLocaleLowerCase('az'):answer;
  const pass=!answer.includes('⟦')&&cues.every(cue=>{
   const re=new RegExp(cue,'iu');
   return re.test(answer)||re.test(localized);
  });
  passed+=Number(pass);console.log(JSON.stringify({source,input,reference,answer,pass}));
 }
 console.error(passed+' of '+lines.length+' focused meaning checks passed.');
}
async function flores(page,directory,source,comparison) {
 const target=source==='en'?'az':'en';
 const prefix=path.join(directory,source+'-'+target,'flores-test.');
 const read=async lang=>(await readFile(prefix+lang,'utf8')).trimEnd().split(/\r?\n/u);
 const [inputs,references]=await Promise.all([read(source),read(target)]);
 if (inputs.length!==references.length) throw Error('The source and reference files have different lengths.');
 const google=comparison?await read('google.'+target):null;
 if(google&&google.length!==inputs.length)throw Error('The comparator does not align with the references.');
 let ids=inputs.map((_,i)=>i);
 if(comparison==='--google-sample'||comparison==='--google-holdout'){
  const hash=i=>createHash('sha256').update('sozler-dec02/'+i).digest('hex');
  ids.sort((a,b)=>hash(a).localeCompare(hash(b)));ids=(comparison==='--google-sample'?ids.slice(0,48):ids.slice(48)).sort((a,b)=>a-b);
 }
 for (const i of ids) {
  const output=await translate(page,inputs[i],source);
  const archived=google&&await page.evaluate(value=>{
   const element=document.createElement('textarea');
   element.innerHTML=value.replaceAll('<','&lt;');
   return element.value;
  },google[i]);
  console.log(JSON.stringify({source,id:i+1,input:inputs[i],output,reference:references[i],google:archived??undefined}));
 }
}
// Run only on development text. A rewrite is a place to inspect, not
// automatically a spelling error or an improvement in translation quality.
async function spellingAudit(page,directory,source){
 const target=source==='az'?'en':'az';
 const file=path.join(directory,source+'-'+target,'flores-dev.'+source);
 const rows=(await readFile(file,'utf8')).trimEnd().split(/\r?\n/u);
 let changed=0;
 for(let start=0;start<rows.length;start+=10){
  const batch=rows.slice(start,start+10);
  const results=await page.evaluate(async({texts,source})=>{
   const {spelling}=await import('/translator/engine.js');
   return Promise.all(texts.map(t=>spelling(t,source)));
  },{texts:batch,source});
  batch.forEach((input,i)=>{
   if(input===results[i])return;
   changed++;
   console.log(JSON.stringify({source,id:start+i+1,input,suggestion:results[i]}));
  });
 }
 console.error(source+' spelling changed '+changed+' of '+rows.length+' development passages.');
}

async function coverageSample(page,directory,source){
 const target=source==='az'?'en':'az';
 const file=path.join(directory,source+'-'+target,'flores-dev.'+source);
 const lines=(await readFile(file,'utf8')).trim().split(/\r?\n/u);
 const hash=i=>createHash('sha256').update('soz-static-blind-dec03/'+i).digest('hex');
 const ids=lines.map((_,i)=>i).sort((a,b)=>hash(a).localeCompare(hash(b))).slice(0,48);
 const counts={source,full:0,partial:0,unresolved:0,total:ids.length};
 for(const id of ids){
  const result=await page.evaluate(async({text,source})=>(await import('/translator/engine.js')).translateDetailed(text,source),{text:lines[id],source});
  if(result.complete)counts.full++;
  else if(/[\p{L}\p{N}]/u.test(result.text.replace(/⟦[^⟧]*⟧/gu,'')))counts.partial++;
  else counts.unresolved++;
 }
 console.log(JSON.stringify(counts));
}
function translate(page,input,source) {
 return page.evaluate(async({source,input})=>(await import('/translator/engine.js')).translate(input,source),{source,input});
}
async function run(){
 const [base,executablePath,floresDirectory,comparison,direction]=process.argv.slice(2);
 if (!base) throw Error('Pass the local URL serving dist/.');
 const browser=await chromium.launch({executablePath});
 try {
  const page=await browser.newPage();
  await page.goto(new URL('/translator/NOTICE.txt',base).href);
  const checks={
   '--modal':'modal-checks.tsv','--transfer':'modal-transfer.tsv','--senses':'sense-checks.tsv',
   '--habits':'habit-checks.tsv','--habit-transfer':'habit-transfer.tsv',
   '--plans':'plans.tsv','--plans-transfer':'plans-transfer.tsv',
   '--time':'time-checks.tsv','--time-transfer':'time-transfer.tsv'
  };
  if(Object.hasOwn(checks,floresDirectory)){
   await focusedCases(page,checks[floresDirectory]);return;
  }
  if (floresDirectory) {
   if(comparison==='--spelling-audit'){
    for(const source of ['en','az'])await spellingAudit(page,floresDirectory,source);
    return;
   }
   if(comparison==='--coverage-sample'){
    for(const source of ['en','az'])await coverageSample(page,floresDirectory,source);
    return;
   }
   if(comparison&&!['--google-all','--google-sample','--google-holdout'].includes(comparison))throw Error('Unknown comparison '+comparison);
   if(direction&&!['en','az'].includes(direction))throw Error('Use en or az as the source language.');
   for (const source of direction?[direction]:['en','az']) await flores(page,floresDirectory,source,comparison);
   return;
  }
  let passes=0,total=0;
  for (const [source,rows] of Object.entries(cases)) {
   for (const [input,...checks] of rows) {
    const output=await translate(page,input,source);
    const pass=!output.includes('⟦')&&checks.every(check=>typeof check==='string'?!output.toLowerCase().includes(check.slice(1)):check.test(output));
    console.log(JSON.stringify({source,input,output,pass}));
    passes+=Number(pass);total++;
   }
  }
  console.error(passes+' of '+total+' sentences pass all their meaning checks.');
 } finally {await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
