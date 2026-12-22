'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {boot} = require('./galaxy-harness.cjs');
const words = fs.readFileSync('scripts/content/verification/context-readings.tsv','utf8')
 .split('\n').filter(line=>line&&!line.startsWith('#')).map(line=>line.split('|'));
const decisions=new Map(fs.readFileSync('scripts/content/verification/ranked-audit.tsv','utf8')
 .trim().split('\n').slice(1).map(line=>line.split('|').slice(1,3)));
const {model,window,$}=boot({reduced:true,hash:'#w=orda'});
const {sensePairs}=require('../dist/study-answer.js');
const lookup=word=>model.byWord.get(word);
assert.match($('senseList').textContent,/Golden Horde/);
assert.match($('meaningExample').textContent,/Who’s there/);
function readings(){
 for(const [word,id,az,en,example,translation] of words){
  const n=lookup(word);
  model.ensureCardSenses(n);
  const sense=n.bilingualSenses.find(s=>s.id===id.split('@')[0]);
  assert.ok(sense,word+' '+id);
  assert.equal(sense.az,az);assert.equal(sense.en,en);
  assert.equal(sense.example[0],example);assert.equal(sense.example[1],translation);
  assert(sensePairs(n).some(pair=>pair.en===en),word);
  const checked=['form','compare'].includes(decisions.get(word));
  assert.equal(n.definitionMethod,checked?'paraphrase':'authored',word);
  if(checked)assert.equal(n.definitionAuditStatus,decisions.get(word)==='form'?'editorial':'source-compared',word);
 }
}
readings();model.ensureText();readings();
for(const file of ['usage-review.tsv','usage-review-3.tsv']){
const batch=fs.readFileSync('scripts/content/verification/'+file,'utf8')
 .trim().split('\n').slice(1).map(line=>line.split('\t'));
assert.equal(batch.length,54);
assert.equal(new Set(batch.map(row=>row[1])).size,54);
assert.equal(batch.filter(row=>row[2]==='hold').length,4);
for(const [rank,word,status,prior,check] of batch){
 const node=lookup(word);
 assert.equal(model.frequency(node).rank,Number(rank),word);
 assert(prior&&check&&['draft','hold'].includes(status));
 assert.equal(words.some(([w])=>w===word),status==='draft',word);
}
}
for(const [word,target] of [['gedəcək','getmək'],['qaçırmaq','avtobus'],['doldurma','doldurmaq'],['başında','baş'],['diqqətlə','diqqət'],['tapdıq','tapmaq'],['eləmə','eləmək'],['sayda','say'],['baxan','baxmaq'],['qalın','qalmaq']]){
 assert(model.related(lookup(word)).some(r=>r.node.w===target),word+' → '+target);
}
for(const [word,reading] of [['tapdıq','foundling'],['sayda','saithe'],['baxan','']]){
 window.location.hash='#w='+encodeURIComponent(word);
 window.dispatchEvent(new window.Event('hashchange'));
 assert.match($('meaningPos').textContent,/söz forması/);
 assert.equal($('meaningDeclension').hidden,!reading,word);
 if(reading)assert($('meaningDeclension').textContent.includes(reading),word);
}
for(const [word,target] of [['orda','orada'],['gəlir','qazanc'],['bazar','həftə'],['yoxdur','yox'],['görməz-bilməz','bilməz'],['görməz-bilməz','bilməzlik']]){
 assert(model.related(lookup(word)).some(r=>r.node.w===target),word+' → '+target);
}
for(const word of ['baş qoşmaq','nito','toydan sonra nağara','nito olmaq','başını itirmək'])assert(lookup(word),word);
const phrases=window.SozPhraseBook.entries();
assert(phrases.length>=92);
for(const p of phrases){
 assert.ok(p.az&&p.register&&p.reply?.length===2&&p.reply.every(Boolean),p.phrase);
 assert.equal(window.SozPhraseBook.studyCards().get(p.phrase).az,p.az);
}
const ranked=model.commonWords().filter(n=>n.pos==='verb'||model.verbEvidence[n.w]).slice(0,250);
assert.equal(ranked.length,250);
const cases=window.SozVerbCases;
for(const n of ranked){
 const entry=cases.forWord(n);
 assert(entry.examples.some(([frame,az,en])=>entry.frames.includes(frame)&&az&&en),n.w);
}
console.log(words.length+' sense examples, '+phrases.length+' reply pairs and the 250 most frequent verbs passed.');
