// Exercise the actual worker protocol, verified pack cache, and fallback.
// Use a disposable Chromium profile and a locally served dist directory.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');

async function probe(browser,base,fail){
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
  const first=await decode(['I love you very much.','The weather is good today.']);
  assert.match(first[0],/sevirəm/iu);
  assert.match(first[1],/hava/iu);
  assert.deepEqual(starts,fail?['ranked-worker.js','translator-worker.js']:['ranked-worker.js']);
  assert.equal(fetches,3);
  if(!fail){
   const combined=await decode(['I love you very much.  The weather is good today.','I love you very much.']);
   assert.deepEqual(combined,[first.join('  '),first[0]]);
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
   const [reverse]=await decode(['Mən səni çox sevirəm.'],'az');
   assert.match(reverse,/love you/iu);
   assert.equal(starts.at(-1),'translator-worker.js');
   assert.equal(fetches,6);
  }else{
   assert.deepEqual(await decode(['I love you very much.']),first.slice(0,1));
   assert.equal(starts.length,2);
  }
  console.log(fail?'Unavailable WASM falls back without re-downloading the pack.':'Ranked English sentences and short paragraphs, long paragraphs, cache reuse and standard Azerbaijani passed.');
 }finally{await page.context().close()}
}
(async()=>{
 const [base,executablePath]=process.argv.slice(2);
 if(!/^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$/u.test(base))throw Error('Expected a local origin');
 const browser=await chromium.launch({executablePath});
 try{
  await probe(browser,base,false);
  await probe(browser,base,true);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
