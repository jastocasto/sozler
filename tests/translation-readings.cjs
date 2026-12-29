'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {translateDetailed,spelling}=await import('../dist/translator/engine.js');
 const {everyday}=await import('../dist/translator/everyday.js');
 const {examples}=await import('../dist/translator/usage-data.js');
 const words=new Set(require('fs').readFileSync('scripts/content/verification/usage-review-3.tsv','utf8').trim().split('\n').slice(1).map(line=>line.split('\t')[1]));
 // This batch covers the original readings. Later reviews also supply
 // examples for the previously held words, tested by ranked-readings.
 const later=new Set(require('node:fs').readFileSync('scripts/content/verification/ranked-usage.tsv','utf8')
  .split('\n').map(row=>row.split('|')[4]).filter(Boolean));
 const batch=examples.filter(row=>!later.has(row[2])).filter(([word])=>words.has(word));
 assert.equal(batch.filter(([w,id])=>w!=='qaçırmaq'||id!=='smuggle').length,85);
 assert(batch.some(([w,id])=>w==='qaçırmaq'&&id==='smuggle'));
 for(const [word,id,az,en] of batch){
  const match=everyday(az,'az');
  assert.equal(match?.word,word,az);
  assert.equal(match.sense,id);
  assert.equal(match.en,en,az);
  assert.equal(everyday(en,'en')?.az,az,en);
 }
 for(const [az,en] of [
  ['Avtobusu qaçırdım.','I missed the bus.'],
  ['Biz qatarı qaçırmadıq.','We did not miss the train.'],
  ['Mən dünən son avtobusu qaçırdım.','I missed the last bus yesterday.'],
  ['Sən son qatarı qaçırdın?','Did you miss the last train?'],
  ['Mən sənin üçün darıxıram.','I miss you.'],
  ['Mən bu fürsəti qaçırmayacağam.','I will not miss this opportunity.'],
  ['Biz xəmiri yaydıq.','We rolled out the dough.'],
  ['Biz dünən xəbəri yaydıq.','We spread the news yesterday.'],
  ['Biz bu detalı gözdən qaçırdıq.','We overlooked this detail.'],
  ['Şansı qaçırma!','Don’t miss the chance!'],
  ['Yerin başında',''], // No invented answer from matching a suffix.
 ]){
  if(!en){assert(!everyday(az,'az'));continue;}
  for(const [src,dst,dir] of [[az,en,'az'],[en,az,'en']]){
   const tr=await translateDetailed(src,dir);
   assert(tr.complete,src);assert.equal(tr.text,dst,src);
  }
 }
 for(const [input,want] of [
  ['Dunen qatari qachirdim.','Dünən qatarı qaçırdım.'],
  ['Shansi qachirma!','Şansı qaçırma!'],
  ['Xemiri yaydiq.','Xəmiri yaydıq.']
 ])assert.equal(await spelling(input,'az'),want,input);
 assert.equal(everyday('She missed the bus.','en').az,'O, avtobusu qaçırdı.');
 assert.equal(everyday('He misses you.','en').az,'O sənin üçün darıxır.');
 assert.equal(everyday('I missed the train yesterday.','en').sense,'transport');
 for(const s of ['Mən avtobusu qaçırdıq.','Avtobusu qaçırdım, amma taksi tutdum.','Bu xəbəri yaydım. Bəs sən?', 'Sən dünən qatarı qaçıracaqsan.'])assert(!everyday(s,'az'),s);
 // Both recognized actions must survive. An unknown continuation
 // must still prevent a partial reading of the first clause.
 assert.equal(everyday('We missed the bus and went home.','en').az,'Avtobusu qaçırıb evə getdik.');
 for(const s of ['We missed the bus and had to hire a driver.','We did missed the bus.','They missed their uncle.','I missed the bus tomorrow.'])assert(!everyday(s,'en'),s);
 assert.equal((await translateDetailed('Dunen qatari qachirdim. Xemiri yaydiq.\n\nSenin ucun darixiram.','az')).text,'I missed the train yesterday. We rolled out the dough.\n\nI miss you.');
 console.log(batch.length,'readings, transport vs emotion, clause agreement, tense, time, spelling and multi-sentence boundaries passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
