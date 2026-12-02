'use strict';
const assert=require('node:assert/strict');
const {restoreModel,meaningText}=require('../dist/model.js');
const {fetchJSON}=require('./layers.cjs');
const model=restoreModel(fetchJSON('soz-core.json'),{fetchJSON});
model.ensureText();
const formOnly=/^(?:(?:alternative|obsolete|archaic|nonstandard|dated|pronunciation|Yañalif|Derbent|Hamamlı and Qakh|dialectal(?: or colloquial)?|recessive|reflexive|causative|passive|intensive) (?:form|spelling|voice) of|(?:verbal noun|agent noun|broken plural|diminutive|misspelling|clipping|synonym) of)|\b(?:passiving|causativing|synonyming) of|^(?:having|without) (?:paired )?compound of/iu;
for(const n of model.nodes){
 for(const sense of [n,...n.bilingualSenses||[]])assert(!formOnly.test(sense.en||''),n.w+' · '+sense.en);
}
const en=w=>model.byWord.get(w).en;
assert.equal(en('qapqara'),'jet black');
assert.equal(en('yuyunmaq'),'to wash oneself');
assert.match(en('xəlyər'),/wild garlic/i);
assert.match(en('day'),/yearling.*anymore/i);
assert.match(en('kosekans'),/reciprocal of the sine/i);
assert.match(en('hidrid'),/compound of hydrogen/i);
assert.match(en('qələm')||'',/pen|pencil/i);
const fruit=model.byWord.get('alma');
assert.match([fruit,...fruit.bilingualSenses].map(s=>s.en).join(' '),/apple/i);
assert.match(fruit.bilingualSenses.map(s=>s.en).join(' '),/don't take/i);
assert.equal(meaningText('recessive form of a word'),'');
assert.equal(meaningText('a recessive genetic trait'),'a recessive genetic trait');
const printed=model.byWord.get('tikilmək');
assert.match(printed.en,/built/);
assert(printed.bilingualSenses.some(s=>s.az.includes('iynə-sapla')&&s.en.includes('sewn')));
assert(printed.definitionSources.some(s=>s.url.endsWith('4.pdf#page=341')));
for(const [from,to] of [['fermer','fermaçı'],['pianoçu','pianinoçu']]){
 model.ensureDetails(from);
 const entry=model.resolveWord(from),target=model.resolveWord(to);
 const edge=model.related(entry).find(link=>link.node===target&&link.edge.type==='syn')?.edge;
 assert(edge?.evidence.some(proof=>proof.from===from&&proof.refs.some(ref=>ref.url.includes('izahli_lugeti_'))));
 assert(model.related(target).some(link=>link.node===entry&&link.edge===edge));
}
assert.equal(meaningText('«zəncir» sözündən -cik şəkilçisi ilə düzələn kiçiltmə: kiçik zəncir.'),'kiçik zəncir.');
assert.equal(meaningText('Məftildən düzəldilən alət.'),'Məftildən düzəldilən alət.');
assert.equal(meaningText('passiv olmaq.'),'passiv olmaq.');
const evidence=fetchJSON('interview-usage.json');
assert(evidence.words['vallah']&&Object.keys(evidence.words['vallah']).length>=2);
assert(evidence.sources.every(s=>s.tokens>0&&s.title&&s.kind));
assert.equal(model.learnerLevel(model.byWord.get('paraflamaq')).level,'C2');
assert.equal(model.learnerLevel(model.byWord.get('paraflamaq')).rank,null);
console.log('Checked primary and additional English readings on',model.nodes.length,'dictionary nodes');
