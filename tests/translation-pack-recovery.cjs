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
 // Keep this warmed worker separate from the later cold-start simulation,
 // even before version_assets has added import hashes to the page module.
 const engine=await import('../dist/translator/device.js?isolated-pack-test');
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
 const two='The passengers waited outside the station until it was safe to enter. The driver opened the doors and welcomed them aboard.';
 forced.push('Onlar gözlədilər.','Sərnişinlər içəri girmək təhlükəsiz olana qədər stansiyanın qarşısında gözlədilər.','Sürücü qapıları açdı və sərnişinləri salamladı.');
 const [recovered]=await engine.translateParts([two],'en');
 assert.match(recovered,/stansiyanın.*Sürücü.*salamladı/u);
 forced.push('Cənab Cənab Prezident, cavab verin.');
 assert.deepEqual(await engine.translateParts(['Mr. President, please answer.'],'en'),['Cənab Prezident, cavab verin.']);
 forced.push('Bəli, bəli, gəlirəm.');
 assert.deepEqual(await engine.translateParts(['Yes, yes, I am coming.'],'en'),['Bəli, bəli, gəlirəm.']);
 forced.push('Bu kifayətdir.');
 assert.deepEqual(await engine.translateParts(['The main and most important reason why everyone gathered here today was simply to say enough'],'en'),['Bu kifayətdir.']);
 forced.push('H','Hillcrest İncəsənət Mərkəzi');
 assert.deepEqual(await engine.translateParts(['Hillcrest Arts Centre'],'en'),['Hillcrest İncəsənət Mərkəzi']);
 forced.push('Hil','Hillcrest kitabxanası');
 assert.deepEqual(await engine.translateParts(['Hillcrest Library'],'en'),['Hillcrest kitabxanası']);
 forced.push('Mən gəlirəm \uFFFD','Mən bu axşam gəlirəm.');
 assert.deepEqual(await engine.translateParts(['I am coming this evening.'],'en',()=>{},1),['Mən bu axşam gəlirəm.']);
 forced.push('ворла','K','Könüllülərin görüşü.');
 assert.deepEqual(await engine.translateParts(['Volunteer meetup'],'en'),['Könüllülərin görüşü']);
 forced.push('Q','Z','X');
 await assert.rejects(engine.translateParts(['Community garden festival'],'en'),e=>e.userMessage.includes('incomplete'));
 forced.push('X');
 assert.deepEqual(await engine.translateParts(['The letter X'],'en'),['X']);
 forced.push('Anna «Привет» dedi.');
 assert.deepEqual(await engine.translateParts(['Anna said «Привет».'],'en'),['Anna «Привет» dedi.']);


 // Short independent sentences can disappear without tripping a length
 // threshold. Restore one only when the rest agrees in the original order.
 const article='My older brother opened the front door. Wait! Our guests were carrying a heavy bag.';
 const begin='Böyük qardaşım giriş qapısını açdı.',end='Qonaqlarımız ağır çanta daşıyırdılar.';
 const omitted=begin+' '+end;
 forced.push(omitted,begin,'Gözlə!',end);
 assert.deepEqual(await engine.translateParts([article],'en'),[begin+' Gözlə! '+end]);
 for(const bad of ['Wait!','Gözlə.','Gözlə 2!']){
  forced.push(omitted,begin,bad,end);
  assert.deepEqual(await engine.translateParts([article],'en'),[omitted]);
 }
 // A valid combined translation must not be overwritten by a retry.
 const merged='Böyük qardaşım qapını açıb gözlədi. Qonaqlarımız ağır çanta daşıyırdılar.';
 forced.push(merged,begin,'Gözlə!',end);
 assert.deepEqual(await engine.translateParts([article],'en'),[merged]);
 assert.equal(forced.length,0);

 // Exercise the same entry point as the two editing fields, including a fresh
 // failed download, retry, and loss of just one paragraph during decoding.
 const page=await import('../dist/translator/engine.js');
 downloads.length=0;store.clear();status=503;
 await assert.rejects(page.translateDetailed('👩🏽‍💻'.repeat(3001),'en'),RangeError);
 assert.equal(downloads.length,0);
 const first='A copper lantern flickered beside the kiln.';
 const last='Three musicians rehearsed beneath the railway bridge.';
 const outage=await page.translateDetailed(first+'\r\n\r\n'+last,'en');
 assert.equal(outage.complete,false);assert.equal(outage.fallbackReason,'model-unavailable');
 assert.match(outage.text,/\r\n\r\n/u);assert.equal(downloads.length,1);
 status=200;
 const a='Mis fənər sobanın yanında sayrışdı.',b='Üç musiqiçi dəmir yolu körpüsünün altında məşq etdi.';
 forced.push(a,b);
 const restored=await page.translateDetailed(' '+first+'\r\n\r\n'+last+' ','en');
 assert.deepEqual(restored,{text:' '+a+'\r\n\r\n'+b+' ',method:'device',complete:true,unresolved:[]});
 assert.equal(await page.available('en'),true);
 forced.push(a,'Q','Z',b);
 const partial=await page.translateDetailed(first+'\nflurblax zgnork.\n'+last,'en');
 assert.deepEqual(partial,{text:a+'\n⟦flurblax zgnork.⟧\n'+b,method:'mixed',complete:false,unresolved:['flurblax zgnork.'],fallbackReason:'incomplete-output'});
 assert.equal(await page.translate('Ya ne znayu.\r\n\r\nDavai, sabah görüşək!','az'),"I don't know.\r\n\r\nLet's meet tomorrow!");
 console.log('PASS cached pack integrity, browser fallback and retry, mixed chat, and paragraph recovery.');
})().catch(error=>{console.error(error);process.exitCode=1;});
