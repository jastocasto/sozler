'use strict';
// Reproduce a slow or interrupted decoder without making any external
// requests. Keep the normal pack integrity checks and use a private clock.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {fileURLToPath}=require('node:url');
(async()=>{
 const pack=JSON.parse(fs.readFileSync(__dirname+'/../dist/translator/models.json')).find(p=>p.from==='en');
 let now=1000,active=0,attempts=0,problem;
 const clock=Date.now,fetch=global.fetch,Worker=global.Worker;
 Date.now=()=>now;
 global.fetch=async url=>String(url).endsWith('/models.json')?Response.json([pack]):new Response(fs.readFileSync(fileURLToPath(url)));
 global.Worker=class{
  constructor(url){
   assert.equal(active++,0,'at most one model worker');
   this.ranked=url.pathname.endsWith('/ranked-worker.js');
   if(this.ranked)attempts++;
  }
  terminate(){assert.equal(--active,0);}
  postMessage({id,name,args}){
   const reply=data=>queueMicrotask(()=>this.onmessage({data:{id,...data}}));
   if(this.ranked&&name==='loadTranslationModel'&&problem==='load')return reply({error:{message:'Decoder unavailable'}});
   if(name!=='translate')return reply({result:true});
   if(this.ranked&&problem)return reply({error:{message:problem}});
   reply({result:args[0].texts.map(()=>({target:{text:this.ranked?'Yeni kitab gəldi.':'Kitab gəldi.'}}))});
  }
 };
 try{
  const {translateParts}=await import('../dist/translator/device.js');
  async function run(issue,ranked){
   problem=issue;
   assert.deepEqual(await translateParts(['A new book arrived.'],'en'),[ranked?'Yeni kitab gəldi.':'Kitab gəldi.']);
  }
  await run(null,true);
  // An unusual input cannot decide the decoder for the rest of a session.
  for(const message of ['Chunk required','No complete candidate']){
   await run(message,false);
   await run(null,true);
  }
  await run('Translation worker timed out.',false);
  const count=attempts;
  await run(null,false);
  assert.equal(attempts,count);
  now+=31000;
  await run('load',false);
  now+=31000;
  await run(null,false);
  assert.equal(attempts,count+1,'repeated worker failures back off');
  now+=31000;
  await run(null,true);
  // One good translation clears the previous consecutive failure count.
  await run('worker interrupted',false);
  now+=31000;
  await run(null,true);
  console.log('Candidate decoder recovers after bad inputs, interruptions and repeat failures.');
 }finally{
  Date.now=clock;global.fetch=fetch;global.Worker=Worker;
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
