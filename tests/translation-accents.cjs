'use strict';
const assert=require('node:assert/strict');
const {registerHooks}=require('node:module');
(async()=>{
 let requested=0,unavailable=true;
 const hooks=registerHooks?.({resolve(specifier,context,next){
  // Simulate loss of both optional models. Either can recover this word.
  if(unavailable&&specifier.includes('context-accents.js'))throw new Error('Context model unavailable');
  if(specifier.includes('learned-accents.js')){
   requested++;
   if(unavailable)throw new Error('Simulated unavailable optional assets');
  }
  return next(specifier,context);
 }});
 const {spelling}=await import('../dist/translator/engine.js');
 const clean='Dünən düşündüklərimi sizə dedim.';
 const typed='Dunen duwunduklerimi size dedim.';
 assert.equal(await spelling('Yesterday I spoke with my friend.','en'),'Yesterday I spoke with my friend.');
 assert.equal(await spelling('Sabah görüşərik.','az'),'Sabah görüşərik.');
 assert.equal(requested,0);
 if(hooks){
  assert.equal(await spelling(typed,'az'),'Dünən duwunduklerimi sizə dedim.');
  assert.equal(requested,1);
  unavailable=false;
 }
 for(const input of [typed,clean,'Dunen dusunduklerimi size dedim.','Dünen dusunduklerimi size dedim.']){
  assert.equal(await spelling(input,'az'),clean);
 }
 assert.equal(await spelling('Gelecekde oyrendiklerimizden istifade ederik.','az'),'Gələcəkdə öyrəndiklərimizdən istifadə edərik.');
 const url='https://misal.az/duwunduklerimi',literal='`duwunduklerimi`';
 assert.equal(await spelling(typed+' '+url+' '+literal,'az'),clean+' '+url+' '+literal);
 assert.equal(await spelling('Mənə duwunduklerimi və oyrendiklerimizden yaz.','az'),'Mənə düşündüklərimi və öyrəndiklərimizdən yaz.');
 hooks?.deregister();
 console.log('PASS lazy spelling recovery, typed and mixed keyboards, duplicate text inside protected spans.');
})().catch(e=>{console.error(e);process.exitCode=1;});
