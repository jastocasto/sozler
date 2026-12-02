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
const evidence=fetchJSON('interview-usage.json');
assert(evidence.words['vallah']&&Object.keys(evidence.words['vallah']).length>=2);
assert(evidence.sources.every(s=>s.tokens>0&&s.title&&s.kind));
assert.equal(model.learnerLevel(model.byWord.get('paraflamaq')).level,'C2');
assert.equal(model.learnerLevel(model.byWord.get('paraflamaq')).rank,null);
console.log('Checked primary and additional English readings on',model.nodes.length,'dictionary nodes');
