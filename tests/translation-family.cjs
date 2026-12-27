'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const window = {};
vm.runInNewContext(fs.readFileSync('dist/study-path-data.js','utf8'),{window});

(async()=>{
 const {translateDetailed}=await import('../dist/translator/engine.js');
 const {familyDialogue}=await import('../dist/translator/everyday.js');
 async function check(text,source,...answers){
  const result=await translateDetailed(text,source);
  assert(result.complete,text);
  const normalize=s=>s.replaceAll('’',"'").replace(/^I'm /u,'I am ').replace(/^We're /u,'We are ');
  assert(answers.map(normalize).includes(normalize(result.text)),text+' → '+result.text);
 }
 for(const term of ['bismillah','Bismila','bismilləh','Bismilla','bismilah'])await check(term,'az','In the name of God');
 await check('Bismilla, bu nə səsdir?','az','Good heavens, what’s that noise?');
 await check('In the name of God','en','Bismillah');
 for(const [relative,ascii,en] of [['nənə','nene','Grandma'],['baba','baba','Grandpa']]){
  await check(en,'en',relative[0].toUpperCase()+relative.slice(1));
  await check('ay '+ascii+'!','az',en+'!');
  await check('Can '+ascii,'az','Yes, sweetheart?');
  await check('Ay '+relative+', hardasan?','az',en+', where are you?');
  await check('Can, '+relative+', nə olub?','az','Yes, sweetheart, what’s wrong?');
  await check('Ay '+relative+'! — Can, '+relative+'?','az',en+'! — Yes, sweetheart?');
  await check('ay '+ascii+' can '+ascii,'az',en+'! — Yes, sweetheart?');
  await check('Ay '+ascii+'!\nCan '+ascii+'?','az',en+'!\nYes, sweetheart?');
  await check(en+'! — Yes, sweetheart?','en','Ay '+relative+'! — Can, '+relative+'?');
  await check(en+'!\r\nYes, dear?','en','Ay '+relative+'!\r\nCan, '+relative+'?');
 }
 assert(!familyDialogue('Ay nənə! — Can, baba?','az'));
 assert(!familyDialogue('Grandma! — Yes, dear? Where are you?','en'));
 await check('Yes, sweetheart?','en','Bəli, əzizim?');
 // Check every course example in both directions. Preserve existing readings
 // that differ in gender-neutral pronouns or the form of the verbal noun.
 const otherReadings=new Map([
  ['Sən mənə kömək edirsən.','You are helping me.'],
  ['Biz ona inanırıq.','We believe them.'],
  ['Onun danışmasına imkan ver.','Let them speak.'],
  ['Yorğun olsam da, məşqə getdim.','Although I was tired, I went to practice.'],
  ['Let me speak.','Mənim danışmama imkan ver.'],
  ['Onun evdə olub-olmadığını bilmirəm.',"I don't know whether he or she is at home."]
 ]);
 for(const [,,,,,lines] of window.SozPathData.units)for(const [marked,en] of lines){
  const az=marked.replace(/[\[\]]/gu,'');
  for(const [text,language,expected] of [[az,'az',en],[en,'en',az]]){
   await check(text,language,expected,otherReadings.get(text)||expected);
  }
 }
 console.log('PASS family exchanges, bismillah, multiline context and all path examples in both directions.');
})().catch(error=>{console.error(error);process.exitCode=1;});
