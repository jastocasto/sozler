'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const names=await import('../dist/translator/named-entities.js');
 const {spellings}=await import('../dist/translator/name-forms.js');
 assert.equal(new Set(spellings.map(r=>r[0])).size,spellings.length);
 assert.equal(new Set(spellings.map(r=>r[1])).size,spellings.length);
 const fix=(input,output,src='az')=>names.restoreSpellings(input,output,src);
 assert.equal(fix('Çarlz Darvin bunu yazdı.','Charles Darvin wrote this.'),'Charles Darwin wrote this.');
 assert.equal(fix('Vilyam Şekspirin kitabı','Vilyam Shakespeare’s book'),'William Shakespeare’s book');
 assert.equal(fix('Vilyam Teylorla danışdıq.','We spoke with Vilyam Teylor.'),'We spoke with William Taylor.');
 assert.equal(fix('Brisbendən gəldi.','He came from Brisbendən.'),'He came from Brisbane.');
 assert.equal(fix('Brisbendən gəldi.','He saw Brisbendən.'),'He saw Brisbendən.');
 assert.equal(fix('Aydın, necəsən?','Aydın, how are you?'),'Aydın, how are you?');
 assert.equal(fix('We met William.','Biz William ilə görüşdük.','en'),'Biz William ilə görüşdük.');
 assert.equal(fix('A painting by William Turner.','William Turnerin rəsmi.','en'),'Vilyam Törnerin rəsmi.');
 assert.equal(fix('We called John Smith.','John Smithə zəng etdik.','en'),'Con Smitə zəng etdik.');
 assert.equal(fix('John Smith met Mary Brown.','John Smith Mary Brown ilə tanış oldu.','en'),'Con Smit Meri Braun ilə tanış oldu.');
 assert.equal(fix('Maykl Cordanın kitabı','Michael Cordan’s book'),'Michael Jordan’s book');
 assert.equal(fix('I spoke to William Smith.','William Jones ilə danışdım.','en'),'William Jones ilə danışdım.');
 assert.equal(fix('We met Michael.','Michael ilə görüşdük.','en'),'Michael ilə görüşdük.');
 assert.equal(fix('Brisbendən gəldi.','He went to Brisbendən.'),'He went to Brisbendən.');
 assert.equal(fix('Have you read King Lear?','King Lear oxumusan?','en'),'King Lear oxumusan?');
 assert.equal(fix('See https://example.com/Darvin','See https://example.com/Darvin'),'See https://example.com/Darvin');
 for(const input of ['We visited the Open University.','The match was postponed.','We defeated the team.','Open the door.','The King visited London Bridge.']){
  assert.equal(names.nameRetry(input,'Bu bir cümlədir.','en'),undefined,input);
 }
 const plan=names.nameRetry('They lost to Bennett in Brisbane.','Onlar Parisdə bir komandaya məğlub olub.','en');
 assert(plan);
 assert.deepEqual(plan.inputs,['They lost to Robert in Berlin.','They lost to Daniel in London.']);
 const first='Onlar Berlində Robertə məğlub oldu.',second='Onlar Londonda Danielə məğlub olub.';
 assert.equal(plan.restore(first,second),'Onlar Brisbendə Bennettə məğlub olub.');
 for(const bad of [
  'Onlar Londondan Danielə məğlub olub.', 'Onlar Londonda Danielə məğlub olmayıb.',
  'Biz Londonda Danielə məğlub olub.', 'Onlar Londonda Danielə 2 dəfə məğlub olub.',
  'Onlar Londonda məğlub olub.', 'Onlar Londonda Danielə və Danielə məğlub olub.'
 ])assert.equal(plan.restore(first,bad),undefined,bad);
 const open=names.nameRetry('I played against Carter at the Edinburgh Open.','Mən adı çəkilən komanda ilə oynadım.','en');
 assert(open);
 assert.equal(open.restore('Berlində Robertə qarşı oynadım.','Londonda Danielə qarşı oynadım.'),'Edinburq Açıq turnirində Karterə qarşı oynadım.');
 const arrival=names.nameRetry('Brisbendən gəldim.','I came from Seattle.','az');
 assert.equal(arrival.restore('I came from Berlin.','I came from London.'),'I came from Brisbane.');
 assert.equal(arrival.restore('I came to Berlin.','I came to London.'),undefined);
 console.log('PASS conventional names, suffixes, titles, ambiguity, agreement and bounded retry.');
})().catch(e=>{console.error(e);process.exitCode=1});
