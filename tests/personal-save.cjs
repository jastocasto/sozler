const assert=require('node:assert/strict');
const {createHash,randomBytes}=require('node:crypto');
const {create}=require('../dist/study-model.js');
require('../dist/study-reader.js');
const save=require('../dist/personal-save.js');
const sha=v=>createHash('sha256').update(v).digest('hex');
class Storage{
 data=new Map();
 get length(){return this.data.size;}
 key(i){return [...this.data.keys()][i]??null;}
 getItem(k){return this.data.get(k)??null;}
 setItem(k,v){this.data.set(k,String(v));}
 removeItem(k){this.data.delete(k);}
}
async function main(){
 const {ownerEndpoint,personalTable,HEAD}=await import('../api/personal-save.mjs');
 const code=randomBytes(24).toString('base64url'),keys=await save.keysFor(code),ownerHash=sha(keys.token);
 let row=null,writes=0;
 let store={
  async read(){return row;},
  async write(bytes,previous){
   if(previous!==(row?.revision||null))return null;
   const revision=sha(bytes);row={revision,bytes};writes++;return revision;
  }
 };
 // With a local PostgreSQL test engine available, exercise the real database
 // statements, including initial creation and both conditional-write paths.
 if(process.env.SOZ_TEST_PGLITE){
  const {PGlite}=require(process.env.SOZ_TEST_PGLITE),pg=new PGlite();
  const table=personalTable(async(sql,params)=>(await pg.query(sql,params)).rows);
  store={read:()=>table.read(),async write(bytes,previous){
   const rev=await table.write(bytes,previous);if(rev){writes++;row={revision:rev,bytes};}return rev;
  }};
 }
 const endpoint=ownerEndpoint({ownerHash,store});
 const request=opts=>endpoint(new Request('https://example.test/api/personal-save',opts));
 const probe=new Request('https://example.test/api/personal-save',{method:'HEAD'});
 const neverRead={read:()=>assert.fail('The Settings configuration check must not open the library.')};
 const configured=await ownerEndpoint({ownerHash,store:neverRead})(probe);
 assert.equal(configured.status,204);assert.equal(configured.headers.get('X-Soz-Library-State'),'configured');
 const waiting=await ownerEndpoint({ownerHash:'',store:neverRead})(probe);
 assert.equal(waiting.status,204);assert.equal(waiting.headers.get('X-Soz-Library-State'),'setup');
 if(!process.env.SOZ_LIBRARY_DATABASE_URL&&!process.env.DATABASE_URL&&!process.env.POSTGRES_URL){
  assert.equal((await HEAD(probe)).headers.get('X-Soz-Library-State'),'setup');
 }
 await assert.rejects(save.synchronize({keys,request:async()=>new Response(null,{status:503,headers:{'X-Soz-Library-State':'setup'}}),
  reconcile:()=>assert.fail('An unconfigured database must not change the local library.')}),e=>e.kind==='setup');
 assert.equal((await request({method:'GET'})).status,401);
 const wrongKeys=await save.keysFor(randomBytes(24).toString('base64url'));
 assert.equal((await request({method:'GET',headers:{Authorization:'Bearer '+wrongKeys.token}})).status,401);
 const headers={Authorization:'Bearer '+keys.token,'Content-Type':'application/octet-stream'};
 assert.equal((await request({method:'PUT',headers,body:'missing revision'})).status,428);
 assert.equal((await request({method:'PUT',headers:{...headers,'If-None-Match':'*'},body:'clearly not encrypted'})).status,400);
 const bookmarks='soz-toxumasi:saved',shelf='soz-toxumasi:reader:v1',place='soz-toxumasi:reader-place';
 const page={id:'private-page',title:'Kitabım',page:'12',text:'Bu səhifə yalnız mənimdir.',updated:100};
 let time=1000;
 function phone(restored){
  const storage=new Storage(),study=create({storage});const reconcile=save.library({storage,restored,study:()=>study,reader:global.SozStudyReader,now:()=>++time});
  return {storage,study,sync:(send=request)=>save.synchronize({keys,request:send,reconcile})};
 }
 const a=phone();a.study.rateWord('qismət olsa',2);a.study.setSettings({vocabKind:'verbs',vocabTrack:'auto'});
 a.storage.setItem(bookmarks,JSON.stringify(['kitab','iş']));a.storage.setItem(shelf,JSON.stringify([page]));a.storage.setItem(place,page.id);
 await a.sync();assert.equal(writes,1);assert(!row.bytes.includes(Buffer.from('qismət olsa')));
 assert.equal((await request({method:'PUT',headers:{...headers,'If-None-Match':'*'},body:row.bytes})).status,412);
 assert.equal((await request({method:'PUT',headers:{...headers,'If-Match':'"'+('0'.repeat(64))+'"'},body:row.bytes})).status,412);
 await assert.rejects(save.unseal(wrongKeys.key,row.bytes),e=>e.kind==='damaged');
 const bad=Buffer.from(row.bytes);bad[bad.length-1]^=1;
 await assert.rejects(save.unseal(keys.key,bad),e=>e.kind==='damaged');
 await a.sync();assert.equal(writes,1,'An unchanged visit does not write another copy.');
 const b=phone();b.study.rateWord('su',1);await b.sync();
 assert.equal(b.study.word('qismət olsa').rating,2);assert.equal(b.study.settings().vocabKind,'verbs');
 assert.deepEqual(JSON.parse(b.storage.getItem(shelf)),[page]);assert.equal(b.storage.getItem(place),page.id);
 await a.sync();assert.equal(a.study.word('su').rating,1);
 a.storage.setItem(bookmarks,JSON.stringify(['kitab']));a.storage.setItem(place,'another-page');
 b.study.rateWord('bilmək',3);
 let raced=false;
 await b.sync(async opts=>{
  if(opts.method==='PUT'&&!raced){raced=true;await a.sync();}
  return request(opts);
 });
 assert(raced);assert.deepEqual(JSON.parse(b.storage.getItem(bookmarks)),['kitab']);assert.equal(b.storage.getItem(place),'another-page');
 const fresh=phone();await fresh.sync();assert.equal(fresh.study.word('bilmək').rating,3);
 assert.equal(fresh.study.word('su').rating,1);assert.deepEqual(JSON.parse(fresh.storage.getItem(bookmarks)),['kitab']);
 const beforeMalformed=writes;
 // A single damaged day must not stop a good cloud backup from loading,
 // or allow that incomplete device to replace the good remote snapshot.
 let updates=0;
 const damaged=phone(()=>updates++),badDay='soz-toxumasi:study:v1:broken-day';
 damaged.storage.setItem(badDay,'unfinished');
 damaged.study.rateCard('ay',2,'new');
 await assert.rejects(damaged.sync(),e=>e.kind==='partial');
 assert.equal(updates,1);
 assert.equal(damaged.study.word('ay').rating,2);
 assert.equal(damaged.study.word('bilmək').rating,3);
 assert.equal(create({storage:damaged.storage}).word('su').rating,1);
 assert.equal(damaged.storage.getItem(badDay),'unfinished');
 await assert.rejects(damaged.sync(),e=>e.kind==='partial');
 assert.equal(writes,beforeMalformed);
 assert.equal(updates,1);
 damaged.storage.removeItem(badDay);
 damaged.study.refresh();assert.equal(damaged.study.status().persistent,true);
 const badShelf=phone();
 badShelf.storage.setItem(shelf,'broken JSON');
 await assert.rejects(badShelf.sync(),e=>e.kind==='device');
 assert.equal(badShelf.study.word('su').rating,1);
 assert.equal(badShelf.storage.getItem(shelf),'broken JSON');
 fresh.storage.setItem(shelf,'broken JSON');
 await assert.rejects(fresh.sync(),e=>e.kind==='device');
 assert.equal(writes,beforeMalformed,'A damaged local reader shelf must never replace the cloud copy.');
 fresh.storage.removeItem(shelf);await fresh.sync();
 assert.deepEqual(JSON.parse(fresh.storage.getItem(shelf)),[page]);
 const snapshot=await save.unseal(keys.key,row.bytes);
 const malformed=await save.seal(keys.key,JSON.stringify({...snapshot,pages:[{id:'invalid-page'}]}));
 await assert.rejects(fresh.sync(()=>Promise.resolve(new Response(malformed,{headers:{ETag:'"test"'}}))),e=>e.kind==='damaged');
 assert.deepEqual(JSON.parse(fresh.storage.getItem(shelf)),[page]);
 const copy=row.bytes;fresh.study.rateWord('vermək',1);
 await assert.rejects(fresh.sync(()=>Promise.reject(Error('offline'))));
 assert.equal(fresh.study.word('vermək').rating,1);assert.equal(row.bytes,copy);
 await fresh.sync();await a.sync();assert.equal(a.study.word('vermək').rating,1);
 const response=await request({method:'GET',headers});assert.match(response.headers.get('cache-control'),/no-store/);
 console.log('PASS owner-only encrypted saving, fresh-device restore, offline edits, conditional-write races, bookmark removals, reading place and idempotent visits.');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
