'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {translateDetailed,translateParts,spelling}=await import('../dist/translator/engine.js');
 const {everyday}=await import('../dist/translator/everyday.js');
 const {clarify}=await import('../dist/translator/context.js');
 for(const [az,en] of [
  ['Mən səninlə fəxr edirəm.','I am proud of you.'],
  ['Biz komandamızla fəxr edirik.','We are proud of our team.'],
  ['Sən mənimlə fəxr edirsən?','Are you proud of me?'],
  ['Mən işimlə fəxr etmədim.','I was not proud of my work.'],
  ['Mən qızımla çox fəxr edirəm.','I am very proud of my daughter.'],
  ['Biz bazar günü bazara gedirik.','We are going to the market on Sunday.'],
  ['Sən cümə axşamı məşqə gəlirsən?','Are you coming to practice on Thursday?'],
  ['Aylıq gəlirim artıb.','My monthly income has gone up.'],
  ['Aylıq gəlirimiz azalıb.','Our monthly income has gone down.'],
  ['Mənə elə gəlir ki, biz bazar günü məşqə gedirik.','I think we are going to practice on Sunday.'],
  ['Biz elə indi çıxırıq.','We are leaving right now.'],
  ['Orada kim var?', 'Who is there?'],['Burada nə var?', 'What is here?'],
  ['Evdə heç kim yoxdur.','Nobody is at home.'],['Qızıl Orda','The Golden Horde']
 ]){
  for(const [s,target,lang] of [[az,en,'az'],[en,az,'en']]){
   const result=await translateDetailed(s,lang);
   assert.equal(result.text,target,s);assert(result.complete);
  }
 }
 assert.equal(await spelling('Seninle fexr edirem.','az'),'Səninlə fəxr edirəm.');
 assert.equal(await spelling('Orda kim var?','az'),'Orada kim var?');
 assert.equal(await spelling('Qızıl Orda','az'),'Qızıl Orda');
 assert.match(clarify('Qızıl Orda haqqında oxuyuram.','az'),/Qızıl Orda /u);
 assert.equal(everyday('Orda nə var?','az').sense,'place');
 assert.equal(everyday('Qızıl Orda','az').sense,'historical');
 assert.equal(everyday('Məşqə gəlir?','az').sense,'motion');
 assert.equal(everyday('Aylıq gəlir artıb.','az').sense,'income');
 assert.equal(everyday('Aylıq gəlir sabitdir.','az'),undefined);
 assert.equal(everyday('O, bazar günü bazara gedir.','az').also,'market');
 assert.equal(everyday('Mene ele gelir ki, sabah mesqe gelir.','az').sense,'impression');
 assert.equal(everyday('Ele indi cixirama.','az'),undefined);
 assert.equal(everyday('Ele indi cixiram.','az').en,'I am leaving right now.');
 for(const s of ['Mən səninlə fəxr edirik.','Məşqə gəlir? Pul da gətirir?', 'Orda kim var? Axı nə olub?', 'Orda','Sən mənimlə fəxr edirsən, amma mən yox.'])assert(!everyday(s,'az'),s);
 assert(!everyday('I am proud of you and your team.','en'));
 assert.equal((await translateDetailed('Orda kim var? Mən səninlə fəxr edirəm.\n\nMəşqə gəlir?', 'az')).text,'Who is there? I am proud of you.\n\nAre they coming to practice?');
 assert.deepEqual(await translateParts(['Orda kim var?', 'Seninle fexr edirem.'],'az'),['Who is there?', 'I am proud of you.']);
 console.log('Everyday constructions, spelling guardrails and multi-sentence translation passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
