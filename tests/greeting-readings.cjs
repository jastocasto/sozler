'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {translateDetailed,spelling}=await import('../dist/translator/engine.js');
 const {everyday}=await import('../dist/translator/everyday.js');
 for(const [az,en] of [
  ['əsənlik','Well-being'],['Əsənlik!','Hello!'],['Əsənliklər!','Hello!'],
  ['Esenlikler dostlar!','Hello, friends!'],['EsEnLiKleR, necesiz?','Hi, how are you?'],
  ['Əsənliklər, dostlar! Necəsiniz?','Hello, friends! How are you?'],
  ['Sizə əsənlik diləyirəm.','I wish you well.'],
  ['Dənizdən əsən külək','The wind blowing in from the sea'],
  ['Soyuqdan əsən əllər','Hands shaking from the cold'],
  ['Xoş gördük!','Good to see you!'],
  ['Mən sənə salam verdim.','I said hello to you.'],
  ['Salamımı almadı.','They did not return my greeting.'],
  ['Anam sənə salam göndərir.','My mother sends her regards.'],
  ['Onunla salam-kalamım var.','We’re on speaking terms.'],
  ['Biz müəllimə salam vermədik.','We did not say hello to the teacher.'],
  ['Sən mənə salam verdin?','Did you say hello to me?'],
  ['Biz sabah hamıya salam göndərəcəyik.','We will send regards to everyone tomorrow.']
 ]){
  const tr=await translateDetailed(az,'az');
  assert.equal(tr.text,en,az);assert(tr.complete,az);
 }
 for(const [en,az] of [
  ['Hello!','Salam!'],['Hi there!','Salam!'],['Greetings!','Salam!'],
  ['I said hello to you.','Mən sənə salam verdim.'],
  ['They didn’t say hello back.','Onlar salamı almadılar.'],
  ['I wish you well.','Sənə əsənlik diləyirəm.']
 ])assert.equal((await translateDetailed(en,'en')).text,az,en);
 assert.equal(await spelling('Esenlikler, necesiz?','az'),'Əsənliklər, necəsiniz?');
 assert.equal(everyday('Esenlikler!','az').sense,'greeting');
 for(const s of ['Mən sənə salam verdik.','Əsənliklər, dostlar! Sabah gəlirəm.','asanliq','Sən sabah mənə salam verdin?'])assert(!everyday(s,'az'),s);
 console.log('Greeting register, spelling, wind vs well-being, inflected verbs and sentence boundaries passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
