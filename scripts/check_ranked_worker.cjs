// Exercise the actual worker protocol, verified pack cache, and fallback.
// Use a disposable Chromium profile and a locally served dist directory.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');

async function probe(browser,base,fail,source='en'){
 const page=await browser.newPage({serviceWorkers:'block',isMobile:true,viewport:{width:390,height:844}});
 const starts=[];
 page.on('worker',worker=>starts.push(new URL(worker.url()).pathname.split('/').at(-1)));
 let fetches=0;
 await page.context().route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.origin!==base)return route.abort();
  if(url.pathname.startsWith('/translation-packs/'))fetches++;
  if(fail&&url.pathname.endsWith('/ranked.wasm'))return route.abort();
  return route.continue();
 });
 try{
  await page.goto(base+'/translator/NOTICE.txt');
  const decode=(inputs,lang='en')=>page.evaluate(async({inputs,lang})=>{
   const device=await import('/translator/device.js');
   return device.translateParts(inputs,lang);
  },{inputs,lang});
  const reverseInput='Mən səni çox sevirəm.';
  const inputs=source==='az'?[reverseInput]:['I love you very much.','The weather is good today.'];
  const first=await decode(inputs,source);
  if(source==='az')assert.match(first[0],/love you/iu);
  else{
   assert.match(first[0],/sevirəm/iu);
   assert.match(first[1],/hava/iu);
  }
  assert.deepEqual(starts,fail?['ranked-worker.js','translator-worker.js']:['ranked-worker.js']);
  assert.equal(fetches,3);
  if(!fail){
   const combined=await decode(['I love you very much.  The weather is good today.','I love you very much.']);
   assert.deepEqual(combined,[first.join('  '),first[0]]);
   assert.deepEqual(starts,['ranked-worker.js']);
   assert.equal(fetches,3);
   // Different inputs over the per-call limit still receive the same
   // ranking as standalone text. Duplicates keep their original slots.
   const lines=Array.from({length:10},(_,i)=>
    'The children are going to school today and they have to be there by '+(10+i)+':30.');
   const sequence=[lines[1],...lines,...lines,lines[0]];
   const batch=await decode(sequence);
   assert.equal(batch.length,sequence.length);
   assert.equal(batch[0],batch[2]);
   assert.equal(batch.at(-1),batch[1]);
   assert.deepEqual(batch.slice(1,11),batch.slice(11,21));
   assert.deepEqual(starts,['ranked-worker.js']);
   assert.equal(fetches,3);
   // The original path continues to segment long paragraphs and selections.
   const long='The children are going to school today. '.repeat(14);
   const [answer]=await decode([long]);
   assert.ok(answer.length>200);
   assert.equal(starts.at(-1),'translator-worker.js');
   assert.equal(fetches,3);
   assert.deepEqual(await decode(['I love you very much.']),first.slice(0,1));
   assert.equal(starts.at(-1),'ranked-worker.js');
   assert.equal(fetches,3);
   // Switching direction loads a second pinned pack into a fresh ranked
   // worker. Check actual startup as well as reuse on the next request.
   const before=starts.length;
   const [reverse]=await decode([reverseInput],'az');
   assert.match(reverse,/love you/iu);
   assert.deepEqual(starts.slice(before),['ranked-worker.js']);
   assert.deepEqual(await decode([reverseInput],'az'),[reverse]);
   assert.equal(starts.length,before+1);
   assert.equal(fetches,6);
  }else{
   assert.deepEqual(await decode(inputs.slice(0,1),source),first.slice(0,1));
   assert.equal(starts.length,2);
   assert.equal(fetches,3);
  }
  console.log(fail?source+' fallback reused the verified pack.':'Ranked translation in both directions, paragraph segmentation and cache reuse passed.');
 }finally{await page.context().close()}
}
(async()=>{
 const [base,executablePath]=process.argv.slice(2);
 if(!/^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$/u.test(base))throw Error('Expected a local origin');
 const browser=await chromium.launch({executablePath});
 try{
  await probe(browser,base,false);
  await probe(browser,base,true);
  await probe(browser,base,true,'az');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
