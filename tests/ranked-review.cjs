'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {boot}=require('./galaxy-harness.cjs');
const rows=file=>fs.readFileSync('scripts/content/verification/ranked-'+file+'.tsv','utf8')
 .trim().split('\n').filter(line=>line&&!line.startsWith('#')).map(line=>line.split('|'));
const {model,$,window,input,errors}=boot({reduced:true,hash:'#kainat'});
model.ensureText();
const usage=rows('usage'),audit=rows('audit'),decisions=new Map(audit.map(r=>[r[1],r]));
assert.equal(audit.filter(([rank])=>rank!=='-').length,1668);
assert.equal(audit.length,decisions.size);
const changes=new Set();
// Keep every decision tied to the original meaning and to a live source.
// Auxiliary unranked entries have a separate review status.
for(const [rank,w,status] of audit)if(rank!=='-'){
 assert(['compare','form'].includes(status),w+' pending primary meaning');
 const n=model.byWord.get(w);
 assert(n.az&&n.en&&model.related(n).length,w+' missing definition or connection');
}
for(const [word,id,az,en,first,second] of usage){
 const n=model.byWord.get(word);
 model.ensureCardSenses(n);
 const sense=n.bilingualSenses.find(s=>s.id===id.split('@')[0]);
 assert(sense,word+' '+id);
 assert.deepEqual([sense.az,sense.en],[az,en],word);
 if(first)assert.deepEqual(Array.from(sense.example),[first,second],word);
 if(!changes.has(word))assert.deepEqual([n.az,n.en],[az,en],word);
 changes.add(word);
}
for(const [rank,word,decision,refs,az,en] of audit){
 const node=model.byWord.get(word);
 if(rank!=='-')assert.equal(model.frequency(node).rank,Number(rank),word);
 if(!changes.has(word))assert.deepEqual([node.az,node.en],[az,en],word);
 if(decision==='compare'||decision==='form'){
  assert(refs&&node.definitionSources?.length,word);
  assert.equal(node.definitionAuditStatus,decision==='form'?'editorial':'source-compared',word);
  assert.equal(node.definitionMethod,'paraphrase',word);
 }
 if(decision==='draft'){
  assert(changes.has(word),word);
  assert.equal(node.definitionAuditStatus,'needs-review',word);
 }
}
for(const [a,b] of [['sir','sirr'],['sir','tox'],['bürünc','latun'],['bürünc','tunc'],['fiber','lif'],['açı','acı'],
 ['açı','bucaq'],['osman','balıq'],['cek','kənd'],['bun','bunlu'],['düşər','düşər-düşməz'],['istəməz','istər-istəməz']])
 assert(model.related(model.byWord.get(a)).some(r=>r.node.w===b),a+' → '+b);
const hits=(q,filter)=>model.search(q,5,filter).map(n=>n.w);
for(const w of ['açı','acı','sirr','sir','sen','sən'])assert.equal(hits(w)[0],w);
assert.equal(hits('aci')[0],'acı');
assert(hits('sir').includes('sirr'));
assert(!hits('sir',n=>n.w!=='sirr').includes('sirr'));
assert.equal(hits('optical fber')[0],'fiber');
const visit=(q,word,meaning)=>{
 input('search',q);
 const top=$('searchResults').firstElementChild;
 assert.equal(top.dataset.word,word,q);
 assert.equal($('search').value,q);
 assert.match(top.textContent,/Bəlkə/u,q);
 assert.match(top.querySelector('.preview-en').textContent,meaning,q);
 const event=new window.Event('keydown',{cancelable:true});
 event.key='Enter';$('search').dispatchEvent(event);
 assert.equal($('meaningWord').textContent,word,q);
 assert.match($('meaningEnglish').textContent,meaning,q);
};
visit('Komandamiz burunc medal qaznadi.','bürünc',/bronze \(medal\)/u);
visit('Saatin eqerbi dayandi.','əqrəb',/clock hand/);
visit('skewre','şiş',/skewer/);
visit('imza tolamaq','toplamaq',/gather|collect/);
visit('əhvalı kolamaq','korlamaq',/spoil/);
visit('həyəti kolamaq','kollamaq',/fence/);
// A source for one reading must not be attributed to a different one.
for(const [word,key,codes] of rows('sense-sources')){
 const n=model.byWord.get(word);
 model.ensureCardSenses(n);
 const sense=n.bilingualSenses.find(s=>s.id===key);
 assert.equal(sense?.refs?.length,codes.split(' ').length,word+' / '+key);
}
input('search','file');
const both=Array.from($('searchResults').children).slice(0,2);
assert.deepEqual(both.map(b=>b.dataset.word),['file','fayl']);
both[1].click();
assert.equal($('meaningWord').textContent,'fayl');
visit('Dunen son avotbusu qachirmadiq.','qaçırmaq',/miss/);
assert.match($('meaningSource').textContent,/Digital Azerbaijan/);
assert.doesNotMatch($('meaningSource').textContent,/Cinayət Məcəlləsi|xəbər mətnləri/);
visit('Neticeler acqilanmadi.','açıqlanmaq',/announced/);
visit('toyuqfilesi','file',/fillet/);
visit('toyuq fliesi','file',/fillet/);
assert.match($('meaningSource').textContent,/mal nomenklaturası/);
visit('ucus trenjaoru','trenajor',/simulator/);
assert.match($('meaningSource').textContent,/mal nomenklaturası/);
assert.doesNotMatch($('meaningSource').textContent,/xəbər mətnləri/);
for(const [word,target] of [['spin','elektron'],['bum','neft'],['report','xəbər'],['atlant','fəqərə'],['qrin','kart'],
                           ['lük','lyuk'],['lük','quyu'],['lük','avtomobil'],['andante','temp'],['forte','səs'],['morqan','xromosom'],
                           ['çəkim','çəki'],['çəkim','çəkmək'],['özümlə','özümüzlə'],['aşbaz','aşpaz'],
                           ['özünüzlə','gətirmək'],['qola','qol'],['fakturalı','faktura'],['uzantı','fayl'],['host','şəbəkə'],['akkreditə','akkreditasiya'],['sərgilənmək','sərgi'],['zəhlə','bezdirmək'],['hesablanmaq','hesab'],['file','fayl'],['liqa','çöhrə'],['tablet','həb'],['tablet','planşet'],
                           ['qaçırmaq','darıxmaq'],['haradasa','təxminən'],['müddətcə','müddət']]){
 assert(model.related(model.byWord.get(word)).some(r=>r.node.w===target),word+' → '+target);
}
for(const [word,primary,links] of [
 ['tetra','bird',['quş','balıq']],['sov','expression',['söz-sov','mübahisə','dedi-qodu']],
 ['metropol','city',['şəhər','müstəmləkə']],['term','technical',['termin','müddət']],
 ['trial','sport',['sınaq','məhkəmə','yarış']],['şeyxi','possessive',['şeyx','təriqət']],
 ['şi','soup',['qoz','şorba']],['porto','city',['şəhər','şərab']]
]){
 const n=model.byWord.get(word);
 model.ensureCardSenses(n);
 assert.equal(n.bilingualSenses[0].id,primary,word);
 assert(n.bilingualSenses[0].refs.length,word);
 const targets=new Set(model.related(n).map(r=>r.node.w));
 for(const w of links)assert(targets.has(w),word+' → '+w);
}
for(const [q,card,gloss,source,exclude] of [
 ['Qafqaz tetrası','tetra',/grouse/i,/Qafqaz tetrası/,/neon tetra/i],
 ['şi şorbası','şi',/cabbage soup/,/rusca щи/,/mal nomenklaturası/],
 ['şi yağı','şi',/shea/i,/mal nomenklaturası/,/rusca щи/]
]){
 input('search',q);
 const row=$('searchResults').firstElementChild;
 assert.equal(row.dataset.word,card,q);
 row.click();
 assert.match($('meaningEnglish').textContent,gloss,q);
 assert.match($('meaningSource').textContent,source,q);
 assert.doesNotMatch($('meaningSource').textContent,exclude,q);
}
const filter=n=>n.w==='kitab';
model.setPersonalDefinition('kitab',{az:'Kitab',en:'my copy, notebook'});
assert.equal(hits('notebok',filter)[0],'kitab');
model.setPersonalDefinition('kitab',{az:'Kitab',en:'my copy, handbook'});
assert(!hits('notebok',filter).length);
assert.equal(hits('handbok',filter)[0],'kitab');
model.setPersonalDefinition('kitab',null);
assert(!hits('handbok',filter).length);
assert.equal(errors.length,0);
console.log(changes.size+' updated entries, '+usage.length+' readings, complete audit and Kainat checks passed.');
