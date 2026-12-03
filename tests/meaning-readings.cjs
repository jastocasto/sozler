'use strict';
const assert=require('node:assert/strict');
const {restoreModel,meaningText}=require('../dist/model.js');
const {fetchJSON}=require('./layers.cjs');
const core=fetchJSON('soz-core.json');
// A legacy card with grammar first must choose the whole bilingual lexical pair.
const legacyId=core.text.starterMeanings[0][0],note='Used to form the superlative of an adjective';
core.text.starterMeanings.push([legacyId,'Qrammatik qeyd',note,[{az:'Qrammatik qeyd',en:note},{az:'lap çox',en:'most'}]]);
const model=restoreModel(core,{fetchJSON});
const legacy=model.nodes.find(n=>n.id===legacyId);
assert.deepEqual([legacy.az,legacy.en],['lap çox','most']);
const {sensePairs,englishCue}=require('../dist/study-answer.js');
const daha=model.byWord.get('daha');
assert.equal(englishCue(daha),'more, to a greater degree');
model.ensureCardSenses(daha);
assert(sensePairs(daha).some(s=>s.en.includes('anymore')&&s.az.includes('artıq')));
assert.deepEqual(daha.definitionExample,['İndi özümü daha yaxşı hiss edirəm.','I feel better now.']);
model.ensureText();
assert.equal(sensePairs(daha)[0].en,'more, to a greater degree');
assert(sensePairs(daha).every(s=>s.az&&!/iştirakçı|forms the comparative/iu.test(s.az+' '+s.en)));
assert.equal(model.frequency(daha).rank,34);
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

// No exchange between the distance, metalwork, and two distinct verb readings.
for(const [word,readings] of [
 ['mil',[/unit of distance/i,/metal rod/i]],
 ['udmaq',[/swallow/i,/win a game/i]],
 ['duş',[/sprays water/i,/dream/i]]
]){
 const entry=model.resolveWord(word);
 for(const pattern of readings){
  const sense=entry.bilingualSenses.find(row=>pattern.test(row.en));
  assert(sense?.az&&sense.refs?.some(ref=>ref.url.includes('izahli_lugeti_')),word);
 }
}
const cry=model.resolveWord('dad-aman');
assert.match(cry.en,/cry for help/i);
assert(![cry,...cry.bilingualSenses||[]].some(s=>/\btaste\b/i.test(s.en)));
const noun=model.resolveWord('səhifələmə');
assert.match(noun.en,/paginating/i);
assert.match(noun.az,/səhifələrə bölmə/i);
assert.equal(noun.definitionBase,'səhifələmək');
assert(noun.definitionSources.some(s=>s.url.includes('pdf#page=')));

for(const [a,b,type,source] of [
 ['ananas','meyvə','topic','unicode-org/cldr'],
 ['aybaay','aydan-aya','syn','talysh-dataset'],
 ['voltmetr','cihaz','topic','izahli_lugeti_'],
 ['səhifələmə','səhifələmək','root','izahli_lugeti_']
]){
 model.ensureDetails(a);
 const from=model.byWord.get(a),to=model.byWord.get(b);
 const edge=model.related(from).find(x=>x.node===to&&x.edge.type===type)?.edge;
 assert(edge?.evidence.some(p=>p.senseAz&&p.senseEn&&p.refs.some(r=>r.url.includes(source))),a);
 assert(model.related(to).some(x=>x.node===from&&x.edge===edge),b);
}
assert(!model.related(model.byWord.get('ananas')).some(x=>x.node.w==='meyvə'&&x.edge.type==='syn'));
