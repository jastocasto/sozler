const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
(async()=>{
 const bytes=Buffer.from('valid'),files={},store=new Map(),downloads=[];
 for (const part of ['model','lex','vocab']) files[part]={name:'translation-packs/'+part,bytes:bytes.length,
  expectedSha256Hash:createHash('sha256').update(bytes).digest('hex')};
 global.caches={open:async()=>({
  match:async url=>store.get(url)?.clone(),delete:async url=>store.delete(url),put:async(url,response)=>store.set(url,response)
 })};
 let status=200;
 global.fetch=async url=>{
  if (String(url).endsWith('models.json')) return Response.json([{from:'en',to:'az',files}]);
  downloads.push(url);
  return new Response(status===200?bytes:'offline',{status});
 };
 global.Worker=class {
  terminate() {}
  postMessage({id,name}) {queueMicrotask(()=>this.onmessage({data:{id,result:name==='translate'?[{target:{text:'translated'}}]:true}}));}
 };
 const engine=await import('../dist/translator/engine.js');
 const translate=(beam)=>engine.translateParts(['A new sentence.'],'en',()=>{},beam);
 await translate(3);
 assert.equal(downloads.length,3);
 const model=downloads.find(url=>url.endsWith('/model'));
 for (const [beam,damaged] of [[4,'x'],[5,'wrong']]) {
  downloads.length=0;store.set(model,new Response(damaged));
  assert.deepEqual(await translate(beam),['translated']);
  assert.deepEqual(downloads,[model]);
  assert.equal(await store.get(model).clone().text(),'valid');
 }
 status=503;downloads.length=0;
 await translate(6);
 assert.deepEqual(downloads,[]);
 store.delete(model);
 await assert.rejects(translate(7),e=>e.userMessage.includes('503'));
 status=200;
 assert.deepEqual(await translate(7),['translated']);
 console.log('PASS cached pack integrity, selective repair, offline reuse, and download retry.');
})().catch(error=>{console.error(error);process.exitCode=1;});
