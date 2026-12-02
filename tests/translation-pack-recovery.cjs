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
 let interrupt=false,compactStarts=0;
 const forced=[];
 global.Worker=class {
  terminate() {}
  postMessage({id,name,args}) {
   if(name==='loadTranslationModel' && args[1].config.workspace===32)compactStarts++;
   if(name==='translate' && interrupt){interrupt=false;queueMicrotask(()=>this.onerror({message:'worker interrupted'}));return;}
   queueMicrotask(()=>this.onmessage({data:{id,result:name==='translate'?args[0].texts.map(()=>({target:{text:forced.shift()||'translated'}})):true}}));}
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
 downloads.length=0;interrupt=true;
 assert.deepEqual(await translate(7),['translated']);
 assert.equal(compactStarts,1);
 assert.deepEqual(downloads,[]);
 assert.equal(await engine.translate('Why are you waiting?', 'en',()=>{},7,undefined,null),'translated');
 const long='Please leave the door open so that the visitors can hear the music from the garden.';
 forced.push('Qapını açıq','Qapını açıq qoyun ki, qonaqlar bağdan gələn musiqini eşidə bilsinlər.');
 assert.match((await engine.translateParts([long],'en'))[0],/eşidə bilsinlər/);
 forced.push('Qapını açıq','Qapını açıq');
 await assert.rejects(engine.translateParts([long],'en'),e=>e.userMessage.includes('incomplete'));
 console.log('PASS cached pack integrity, selective repair, offline reuse, and download retry.');
})().catch(error=>{console.error(error);process.exitCode=1;});
