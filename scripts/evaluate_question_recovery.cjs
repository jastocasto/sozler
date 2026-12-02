// Compare two versions of Interpret with punctuation removed from one-utterance inputs.
// node scripts/evaluate_question_recovery.cjs BASE_URL BASELINE_GIT_REF TEST.tsv EXCLUDE.txt ... > result.jsonl
const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const {resolve}=require('node:path');
const [base,rev,test,...exclude]=process.argv.slice(2);
if(!base || !rev || !test || !exclude.length)throw Error('Supply a local URL, baseline commit, test TSV and the training sources to exclude.');
const key=s=>s.normalize('NFC').toLocaleLowerCase('az').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const seen=new Set();
for(const path of exclude){
 for(const line of readFileSync(path,'utf8').split(/\r?\n/u)){
  const text=line.startsWith('aze_Latn\teng\t')?line.split('\t')[2]:
   line.replace(/^\s*\d+:\d{2}(?::\d{2})?(?=\d+ (?:hour|minute|second))(?:\d+ (?:hours?|minutes?|seconds?)(?:, )?)+/u,'');
  for(const part of text.split(/[.!?…]+/u))seen.add(key(part));
 }
}
const rows=[];
for(const line of readFileSync(test,'utf8').split(/\r?\n/u)){
 const [source,target,az,ref]=line.split('\t');
 if(source!=='aze_Latn'||target!=='eng'||!ref || !/^[^.!?…]+[.?]$/u.test(az))continue;
 const input=az.slice(0,-1),id=key(input);
 if(seen.has(id))continue;
 seen.add(id);
 rows.push({input,ref,question:az.endsWith('?'),hash:createHash('sha256').update(id).digest('hex')});
}
rows.sort((a,b)=>a.hash.localeCompare(b.hash));
async function evaluate(){
 const repo=resolve(__dirname,'..');
 const commit=execFileSync('git',['rev-parse','--verify','--end-of-options',rev+'^{commit}'],{cwd:repo,encoding:'utf8'}).trim();
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium'});
 try{
  const pages=[];
  for(const stage of ['before','after']){
   const page=await browser.newPage({serviceWorkers:'block'});
   if(stage==='before'){
    const modules=new Map();
    await page.route(/\/translator\/[a-z-]+\.js(?:\?|$)/u,route=>{
     const file=new URL(route.request().url()).pathname;
     if(!modules.has(file))modules.set(file,execFileSync('git',['show',commit+':dist'+file],{cwd:repo}));
     return route.fulfill({contentType:'application/javascript',body:modules.get(file)});
    });
   }
   await page.goto(new URL('/translator/NOTICE.txt',base).href);
   const readings=await page.evaluate(async inputs=>{
    const {clarify}=await import('/translator/context.js');
    return inputs.map(input=>clarify(input,'az'));
   },rows.map(r=>r.input));
   rows.forEach((r,i)=>r[stage+'Reading']=readings[i]);
   pages.push(page);
  }
  const counts={true:0,false:0};
  for(const row of rows){
   row.sample=counts[row.question]++<100;
   if(row.sample || row.beforeReading!==row.afterReading){
    for(const [i,stage] of ['before','after'].entries()){
     row[stage]=await pages[i].evaluate(async input=>(await import('/translator/engine.js')).translate(input,'az'),row.input);
    }
   }
   console.log(JSON.stringify(row));
  }
 }finally{await browser.close();}
}
evaluate().catch(error=>{console.error(error);process.exitCode=1;});
