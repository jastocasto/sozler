// The phone search and the local interpreter should agree on the reading,
// including when the learner has dropped marks or swapped two letters.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const read=name=>fs.readFileSync('scripts/content/verification/ranked-'+name+'.tsv','utf8')
 .trim().split('\n').filter(line=>line&&!line.startsWith('#')).map(line=>line.split('|'));
(async()=>{
 const {translateDetailed,spelling}=await import('../dist/translator/engine.js');
 const {readMessage}=await import('../dist/translator/everyday.js');
 const {search,phraseMatch}=globalThis.SozReadingMatches;
 let checked=0;
 async function check(word,sense,source,lang,answer){
  const hit=search(source);
  // English spellings like bun also occur as Azerbaijani headwords. Kainat opens the literal
  // Azerbaijani word first. Translation uses the selected source language.
  if(!['fiber','file','bun'].includes(source)||lang!=='en'){
   assert.equal(hit?.word,word,source);
   assert.equal(hit?.sense,sense,source);
  }else{
   assert.equal(hit?.word,source);
   assert.equal(hit.alternateReading?.word,word,source);
  }
  const result=readMessage(source,lang);
  assert.equal(result?.word,word,source);
  assert.equal(result?.sense,sense,source);
  assert.equal(result[lang==='az'?'en':'az'],answer,source);
  const translated=await translateDetailed(source,lang);
  assert.equal(translated.complete,true,source);
  assert.equal(translated.text,answer,source);
  checked++;
 }
 for(const [word,label,,,az,en] of read('usage')){
  if(!az)continue;
  const id=label.split('@')[0];
  await check(word,id,az,'az',en);
  await check(word,id,en,'en',az);
 }
 for(const [word,id,az,en,from] of read('phrases')){
  const sense=id==='-'?null:id;
  if(from!=='en')await check(word,sense,az,'az',en);
  if(from!=='az')await check(word,sense,en,'en',az);
 }
 for(const [query,correction,english,word,id] of [
  ['Komandamiz burunc medal qaznadi.','Komandamız bürünc medal qazandı.','Our team won a bronze medal.','bürünc','medal'],
  ['Eve fiber intrenet cekdirdik.','Evə fiber internet çəkdirdik.','We had fiber internet installed at home.','fiber','optics'],
  ['Saatin eqerbi dayandi.','Saatın əqrəbi dayandı.','The clock hand stopped.','əqrəb','hand'],
  ['Eve fiber interrnet cekdirdik.','Evə fiber internet çəkdirdik.','We had fiber internet installed at home.','fiber','optics']
 ]){
  await check(word,id,query,'az',english);
  assert.equal(search(query).suggestion,correction);
  assert.equal(await spelling(query,'az'),correction);
 }
 for(const [q,word,english] of [
  ['əhvalı kolamaq','korlamaq','to spoil the mood'],
  ['həyəti kolamaq','kollamaq','to fence the yard with brushwood'],
  ['madat almaq','mandat','to receive a mandate'],
  ['deputat madatı','mandat','parliamentary mandate'],
  ['hoizontal xətt','horizontal','horizontal line'],
  ['imza tolamaq','toplamaq','to collect signatures']
 ])await check(word,null,q,'az',english);
 assert.equal(search('hoizontal line')?.word,'üfüqi');
 for(const [q,answer] of [['bronze meadl','bürünc medal'],['bronz medal','bürünc medal'],['I need to buy braed','çörək almalıyam']]){
  assert.equal((await translateDetailed(q,'en')).text,answer,q);
  assert(search(q)?.suggestion,q);
 }
 assert.equal(search('skewre')?.sense,'skewer');
 assert.equal(search('skewre')?.suggestion,'skewer');
 assert.equal(phraseMatch('skewre','en','',true),undefined);
 for(const q of ['Komandamız bürünc medal qazanmadı','Komandamız bürünc medal qazandısa','Komandamız gümüş medal qazandı',
   'Saattin eqerbi dayandi','Südü soyuducuya qoydun','Cek kəndinə getmədik','Cek kəndinə getdik 2','Evə fiber internet çəkdirdik və getdik'])
  assert.equal(phraseMatch(q,'az','.',true),undefined,q);
 assert.equal(phraseMatch('Komandamız bürünc medal qaznadi','az','?',true),undefined);
 assert.equal(phraseMatch('I do not need to buy braed','en','',true),undefined);
 assert.equal(phraseMatch('I need to buy braid','en','',true),undefined);
 await check('tetra','bird','Qafqaz tetrasi','az','Caucasian grouse');
 await check('şi','soup','shishorbasi','az','Russian cabbage soup');
 await check('sov','dispute','soz-sov dusdu','az','an argument broke out');
 assert.equal(search('si')?.word,undefined);
 assert.equal((await translateDetailed('Qafqaz tetrasını gördük. Aralarında söz-sov düşdü.','az')).text,'We saw a Caucasian grouse. They had a falling-out.');
 const lines='Saatin eqerbi dayandi.\nKomandamiz burunc medal qaznadi.';
 assert.equal((await translateDetailed(lines,'az')).text,'The clock hand stopped.\nOur team won a bronze medal.');
 console.log(checked+' directional reading checks passed, including the local translation engine.');
})().catch(e=>{console.error(e);process.exitCode=1;});
