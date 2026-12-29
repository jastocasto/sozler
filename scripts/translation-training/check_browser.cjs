// Run against a local copy of dist. No browser profile or external requests.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const origin=process.argv[2];
if(!/^http:\/\/(127\.0\.0\.1|localhost):[0-9]+$/u.test(origin))throw Error('Supply a loopback HTTP origin');
(async()=>{
 const browser=await chromium.launch({executablePath:process.argv[3]||'/usr/bin/chromium',headless:true});
 try{
  for(const unavailable of [false,true]){
   const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
   const external=[],requests=[],errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.context().route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin!==origin||url.pathname.startsWith('/api/')){external.push(url.hostname);return route.abort();}
    requests.push(url.pathname);
    if(unavailable&&/\/(?:context-weights|english-priors)\.js$/u.test(url.pathname))return route.abort();
    return route.continue();
   });
   await page.goto(origin+'/translator/NOTICE.txt');
   await page.evaluate(async()=>{
    window.api=await import('/translator/engine.js');
    await api.spelling('Dünən sənə mesaj göndərdim.','az');
    await api.spelling('We are at the station.','en');
   });
   assert.ok(!requests.some(path=>/\/(?:context-weights|english-priors)\.js$/u.test(path)));
   const result=await page.evaluate(async()=>{
    const az='Her kes meni gorende ses salirdi.';
    const en='My brothrr is workimg at the hospital.';
    const [a,b,c]=await Promise.all([api.spelling(az,'az'),api.spelling(en,'en'),api.spelling('Sene nece soz deyim?','az')]);
    if(a.includes(' ses '))return {a,b,c};
    const input=az.repeat(100).slice(0,3000);
    let ticks=0;
    const id=setInterval(()=>ticks++,10);
    const long=await api.spelling(input,'az');
    clearInterval(id);
    const lines=['Mənə vsyo ravno.','Po moyemu, sən haqlısan.'];
    const parts=await api.translateParts(lines,'az');
    const selected=await api.translateSelection(lines[0],{before:'',after:''});
    const typed=await api.translateDetailed(lines.join('\n'),'az');
    const sample='sabah isden sora gorusek?';
    const plans=await api.translateParts([sample,'Deyirsən getmiyək?'],'az');
    const plan=await api.translateSelection(sample,{before:'',after:''});
    return {a,b,c,ticks,length:long.length,parts,selected,translated:typed.text,plans,plan};
   });
   assert.ok(requests.includes('/translator/context-weights.js'));
   assert.ok(requests.includes('/translator/english-priors.js'));
   if(unavailable){
    assert.equal(result.a,'Hər kəs məni görəndə ses salırdı.');
    assert.equal(result.b,'My brothrr is workimg at the hospital.');
   }else{
    assert.equal(result.a,'Hər kəs məni görəndə səs salırdı.');
    assert.equal(result.b,'My brother is working at the hospital.');
    assert.equal(result.c,'Sənə necə söz deyim?');
    assert.equal(result.length,3000);
    assert.ok(result.ticks>0,'The document should still run callbacks during inference');
    assert.deepEqual(result.parts,["It doesn't matter to me.",'I think you are right.']);
    assert.equal(result.selected,result.parts[0]);
    assert.deepEqual(result.plans,['Shall we meet after work tomorrow?', "Are you saying we shouldn't go?"]);
    assert.equal(result.plan,result.plans[0]);
    assert.equal(result.translated,result.parts.join('\n'));
   }
   assert.deepEqual([errors,external],[[],[]]);
   console.log('PASS',unavailable?'interrupted download fallback':'worker, overlapping requests, 3000 characters and linked readings');
   await page.context().close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
