'use strict';
// A reproducible local stress test. Keep these public development cases separate
// from blind evaluations, and generate controls independently of the search index.
const assert = require('node:assert/strict');
const { boot } = require('./galaxy-harness.cjs');
const { model } = boot({reduced: true});
model.ensureText();
const words = model.commonWords().slice(0,10000);
const clean = words.filter((_,i)=>i%20===4);
const changed = words.filter(n=>n.w.length>=6 && /^[a-zəğıöüşç]+$/u.test(n.w));
const groups = {
  'missing marks': w=>w.replace(/[əğıöüşç]/g,c=>({ə:'e',ğ:'g',ı:'i',ö:'o',ü:'u',ş:'s',ç:'c'})[c]),
  'keyboard': w=>w.replace(/ş/g,'w').replace(/ç/g,'ch'),
  'missing letter': w=>w.slice(0,2)+w.slice(3),
  'transposition': w=>w.slice(0,2)+w[3]+w[2]+w.slice(4),
  'extra letter': w=>w.slice(0,3)+w.slice(2)
};
const used=new Set();
let topThree=0;
for (const [label,change] of Object.entries(groups)){
 const cases=[];
 for(let i=0;i<changed.length && cases.length<20;i++){
  const {w}=changed[i*197%changed.length],q=change(w);
  if(q===w||used.has(w)||model.byWord.has(q))continue;
  used.add(w); cases.push([q,w]);
 }
 assert.equal(cases.length,20);
 const misses=[];
 let first=0;
 for(const [q,w] of cases){
  const hits=model.search(q,3).map(n=>n.w);
  if(hits[0]===w)first++;
  if(!hits.includes(w))misses.push([q,w,hits]);
 }
 topThree+=cases.length-misses.length;
 console.log(label,first,20-misses.length,JSON.stringify(misses));
}
assert(topThree>=94,'Top-three recall fell below the pre-change baseline: '+topThree);
const displaced=clean.filter(n=>model.search(n.w,3)[0]!==n).map(n=>n.w);
console.log('Exact matches',clean.length-displaced.length,'/',clean.length,displaced);
assert.equal(clean.length,500);
assert.equal(displaced.length,0);
