'use strict';
const assert=require('node:assert/strict');

(async()=>{
 const {selectEnglish}=await import('../dist/translator/retention.js');
 const {model}=await import('../dist/translator/retention-weights.js');
 const {englishConsensus}=await import('../dist/translator/candidate-ranking.js');
 function checkTree(node){
  if(typeof node==='number')return assert.ok(Number.isFinite(node));
  assert.equal(node.length,4);
  assert.ok(Number.isInteger(node[0])&&node[0]>=0&&node[0]<28);
  assert.ok(Number.isFinite(node[1]));
  checkTree(node[2]);checkTree(node[3]);
 }
 assert.equal(model.score.length,21);
 assert.ok(model.score.every(Number.isFinite)&&Number.isFinite(model.bias));
 assert.equal(model.trees.length,64);
 model.trees.forEach(checkTree);

 // Only choose complete, eligible alternatives. The new scorer cannot
 // override currency, time, weekday or punctuation constraints.
 assert.equal(selectEnglish('Bakı',['Baku'],0,[1]),0);
 assert.equal(selectEnglish('VÖEN',['TIN','Tax number'],1,[null,2]),1);
 assert.equal(selectEnglish('Bakı',['X','Y'],1,[null,null]),1);
 assert.equal(selectEnglish('Bakı',Array(9).fill('Baku'),2,Array(9).fill(1)),2);
 for(const [source,options] of [
  ['Saat 21:30-da.',['At 9:30 a.m.','At 9:30 a.m.','At 9:30 p.m.','At 21:30.']],
  ['Bazar ertəsi və çərşənbə axşamı.',['Monday and Wednesday.','Monday and Friday.','Monday and Tuesday.','On Monday and Tuesday.']],
  ['100 manat ödədim.',['I paid 80 manats.','I paid 120 manats.','I paid 100 manats.','I paid 100 manat.']],
  ['Gəldin?',['You came.','Did you come.','Did you come?','Have you arrived?']]
 ]){
  const i=englishConsensus(source,options);
  assert.ok(i===2||i===3,source+' → '+options[i]);
 }
 const candidates=Object.freeze(['I went to Baku.','I went, I went to Baku.',
  'I went to Bakı.','I went to Baku…','Baku','I went','Bakı','I went to Baku twice.']);
 const source='Bakıya getdim.';
 const scores=Object.freeze([null,1.57,1.51,null,1.03,1.18,1.06,null]);
 const winner=selectEnglish(source,candidates,1,scores);
 assert.ok(Number.isInteger(winner)&&Number.isFinite(scores[winner]));
 // Calling the scorer for another sentence must not change these counts.
 englishConsensus('Əli və Əli.',['Ali and Ali.','Əli and Ali.','Ali.']);
 assert.equal(selectEnglish(source,candidates,1,scores),winner);
 console.log('Retention parameters, repeated words, eligibility and determinism passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
