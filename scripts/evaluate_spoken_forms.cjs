// Compare identical local translation engines with the learned spoken-form table off and on.
// node scripts/evaluate_spoken_forms.cjs BASE_URL TATOEBA_TEST_TSV TATOEBA_DEV_TSV [CHROMIUM] > results.jsonl
const fs=require('node:fs');
const {chromium}=require('playwright');
const [base,tsv,dev,executablePath]=process.argv.slice(2);
if(!base||!tsv||!dev)throw Error('Pass a local URL, test TSV, then development TSV.');
const key=t=>t.normalize('NFC').toLocaleLowerCase('az').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const devTexts=new Set(fs.readFileSync(dev,'utf8').split(/\r?\n/u).map(l=>key(l.split('\t')[2]||'')));
const seen=new Set(),withoutMarks=[];
const {createHash}=require('node:crypto');
// Generate a fixed challenge independent of which spellings the trainer accepted.
function shorten(text){
 return text.replace(/[\p{L}\p{M}]+/gu,w=>w.replace(/acağam$/u,'acam').replace(/əcəyəm$/u,'əcəm')
  .replace(/([ıiuü]r|[kq]|m([ıiuü]))s([ıiuü])n\3z$/u,'$1s$3z'));
}
const rows=[];
for(const line of fs.readFileSync(tsv,'utf8').trimEnd().split(/\r?\n/u)){
 const [lng,target,az,ref]=line.split('\t');
 if(lng!=='aze_Latn'||target!=='eng'||!ref)continue;
 if(devTexts.has(key(az))||seen.has(key(az)))continue;
 seen.add(key(az));
 if(/[.?]$/u.test(az))withoutMarks.push({group:az.endsWith('?')?'unpunctuated question':'unpunctuated statement',text:az.slice(0,-1),ref});
 const text=shorten(az);
 if(text!==az)rows.push({group:'simulated speech',text,ref});
 else if(/(?:acam|əcəm|[ıiuü]rs[ıiuü]z)[.!?]?(?:\s|$)/u.test(az))rows.push({group:'original Tatoeba',text:az,ref});
}
for(const group of ['unpunctuated question','unpunctuated statement']){
 const hash=t=>createHash('sha256').update(t).digest('hex');
 rows.push(...withoutMarks.filter(r=>r.group===group).map(r=>[hash(r.text),r]).sort(([a],[b])=>a.localeCompare(b)).slice(0,50).map(([,r])=>r));
}
for(const [text,ref] of [
 ['Bilirdim ki, pul qazana biləcəm.','I knew I would be able to earn money.'],
 ['Diqqət mərkəzinə baxırsız.',"You're watching In the Spotlight."],
 ['Bu ssenarilərdən hansını daha real hesab eləyirsiz?','Which of these scenarios do you consider more realistic?'],
 ['Bilirsiz niyə','Do you know why']
])rows.push({group:'broadcast',text,ref});
(async()=>{
 const browser=await chromium.launch({executablePath});
 try{
  for(const baseline of [true,false]){
   const ctx=await browser.newContext({serviceWorkers:'block'});
   if(baseline)await ctx.route(/\/translator\/spoken-forms\.js(?:\?|$)/u,route=>
    route.fulfill({body:'export const spokenForms=new Map();export const questionWeights={intercept:-Infinity};',contentType:'application/javascript'}));
   const page=await ctx.newPage();
   await page.goto(new URL('/translator/NOTICE.txt',base).href);
   const key=baseline?'before':'after';
   for(const row of rows)row[key]=await page.evaluate(async text=>(await import('/translator/engine.js')).translate(text,'az'),row.text);
   await ctx.close();
  }
  for(const row of rows)console.log(JSON.stringify(row));
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
