'use strict';
const assert=require('node:assert/strict');
(async()=>{
 const {moneyReading}=await import('../dist/translator/money-readings.js');
 const {englishConsensus}=await import('../dist/translator/candidate-ranking.js');
 const engine=await import('../dist/translator/engine.js');
 const rules=await import('../dist/translator/rule-engine.js');
 for(const [source,expected] of [
  ['Bu gödəkçə neçəyədir','How much is this jacket?'],
  ['Bu canta neciyedi?', 'How much is this bag?'],
  ['O köynəyin qiyməti nə qədərdir?', 'How much is that shirt?'],
  ['O noutbukun qiyməti nə qədərdir?', 'How much is that laptop?'],
  ['Bu ayaqqabılar neçəyədir?', 'How much are these shoes?'],
  ['Bunlar neçə manatdır?', 'How much are these?'],
  ['Bir çay neçəyədir?', 'How much is a tea?'],
  ['Bu çörəyin qiyməti nə qədərdir?', 'How much is this bread?'],
  ['Bu suyun qiyməti nə qədərdir?', 'How much is this water?'],
  ['Bir alma neçəyədir?', 'How much is an apple?']
 ]){
  assert.equal(moneyReading(source,'az'),expected,source);
  assert.equal(moneyReading(moneyReading(expected,'en'),'az'),expected,expected);
  for(const api of [rules,engine])assert.equal(await api.translate(source,'az'),expected,source);
 }
 for(const [input,expected] of [
  ['How much does this watch cost?', 'Bu saat neçəyədir?'],
  ['How much do those tickets cost?', 'O biletlər neçəyədir?'],
  ['What is the price of this book?', 'Bu kitab neçəyədir?'],
  ['How much are these apples?', 'Bu almalar neçəyədir?'],
  ['How much does an orange cost?', 'Bir portağal neçəyədir?']
 ]){
  assert.equal(moneyReading(input,'en'),expected,input);
  assert.equal(await engine.translate(input,'en'),expected,input);
 }
 for(const s of ['Saat neçədir?', 'Avtobus neçədə gəlir?', 'Neçə bilet qalıb?', 'Bu gödəkçə neçə ölçüdür?',
  'Bu nə qədər davam edir?', 'Çay nə qədərdir?', 'Bilmirəm bu kitab neçəyədir.', 'Bu çanta kimindir?'])
  assert.equal(moneyReading(s,'az'),undefined,s);
 for(const s of ['How much is left?', 'How much did I pay?', 'How much does this weigh?', 'How much is that car worth?',
  'How much is this book and that pen?', 'What size is that shirt?', 'How many shirts are there?'])
  assert.equal(moneyReading(s,'en'),undefined,s);
 const choices=['What size is this carpet?','How big is this carpet?','How much is this carpet?','How much does this carpet cost?'];
 assert.ok(englishConsensus('Bu xalça neçəyədir?',choices)>=2);
 assert.equal(englishConsensus('Bu xalça neçəyədir?',choices.slice(0,3)),2);
 console.log('Price questions, number agreement, genitives and incorrect readings passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
