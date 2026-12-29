'use strict';
// The examples here are teaching material. Check both the shipped dictionary
// and the offline lookup, including readings which are not the primary gloss.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {revisions,connections}=require('../scripts/content/verification/usage-supplement.json');
const core=JSON.parse(fs.readFileSync('dist/soz-core.json'));
const text=JSON.parse(fs.readFileSync('dist/soz-text.json'));
const words=core.nodes.cols.w.values;
const indices=new Map(words.map((w,i)=>[w,i]));
const {flat,types}=core.edges;
const additions=['qovurma','püstə','kəklikotu','zirinc','iftar','pijama','çalışqan','fikirli','məcazi','iyirminci','çaşdırmaq','fəlakətli','leylək'];
const group=new Set([...additions,'çay','hələlik','hacıleylək','çaşdırma']);
const cols=text.cols;
const links=new Set();
for(let i=0;i<flat.length;i+=4){
 const a=words[flat[i]],b=words[flat[i+1]];
 if(group.has(a)||group.has(b))links.add([...[a,b].sort(),types[flat[i+2]]].join('|'));
}
for(const word of group){
 const index=indices.get(word),entry=revisions.find(e=>e.word===word);
 assert(entry&&Number.isInteger(index),word);
 if(additions.includes(word))assert(core.frequency[index]>10000&&core.frequency[index]<=11000,word);
 assert.equal(cols.az.values[index],entry.az,word);
 // model.meaningText shortens action nouns to the gerund on the card.
 assert.equal(cols.en.values[index],word==='çaşdırma'?'confusing or misleading someone':entry.en,word);
 assert(entry.sources.some(s=>s.volume&&s.pdf_page),word);
 assert(entry.example.every(Boolean),word);
}
const additionsLinked=connections.filter(e=>additions.includes(e.a));
assert(additionsLinked.length>=8);
for(const {a,b,type,sense_az,sense_en,sources} of additionsLinked){
 assert(sense_az&&sense_en&&sources.length&&links.has([...[a,b].sort(),type].join('|')),a+' / '+b);
}
(async()=>{
 const {everyday}=await import('../dist/translator/everyday.js');
 const {lexicon,memoryPatterns}=await import('../dist/translator/lexicon-data.js');
 for(const [word,meaning] of [['çay','river'],['çay','tea'],['qovurma','roasting'],['çaşdırmaq','confuse']]){
  assert(lexicon.some(([w,,terms])=>w===word&&terms.split('|').includes(meaning)),word+' '+meaning);
 }
 assert(memoryPatterns.some(([az])=>az==='~ dənizə axır.'));
 for(const entry of revisions.filter(e=>group.has(e.word)))for(const {example:[az,en]} of [entry,...entry.senses]){
  assert.equal(everyday(az,'az')?.en,en,az);
  assert.equal(everyday(en,'en')?.az,az,en);
 }
 console.log('PASS 14 newly bilingual words, starter and related entries, context links and two-way readings.');
})().catch(e=>{console.error(e);process.exitCode=1});
