// Frequency ranks, learner levels, word origins and homonyms in the precomputed model.
const assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const { restoreModel } = require('../dist/model.js'), { fetchJSON } = require('./layers.cjs');
const dist = path.join(__dirname, '../dist');
const model = restoreModel(JSON.parse(fs.readFileSync(path.join(dist, 'soz-core.json'), 'utf8')), { fetchJSON });
model.ensureText();
const node = w => model.byWord.get(w);

// Frequency: the most common words rank first and map to levels by rank.
const top = model.commonWords().slice(0, 12).map(n => n.w);
for (const w of ['və', 'bu', 'bir', 'mən', 'olmaq', 'etmək']) assert(top.includes(w), w + ' is among the most common words: ' + top.join(' '));
for (const w of ['ev', 'kitab', 'su', 'getmək', 'gəlmək']) assert.equal(model.frequency(node(w)).level, 'A1', w + ' is A1');
const levels = model.commonWords().map(n => model.frequency(n));
levels.forEach((f, i) => assert.equal(f.rank, i + 1, 'ranks are consecutive'));
const bounds = { A1: 500, A2: 1500, B1: 3500, B2: 7000, C1: 15000, C2: Infinity };
for (const f of levels) assert(f.rank <= bounds[f.level] && f.band >= 1 && f.band <= 5);
assert(levels.length > 30000, 'tens of thousands of headwords are ranked');
assert.equal(model.frequency(node('zzzz')), null);
// Pronoun forms count for the pronoun, not for a rare homograph.
assert(!model.frequency(node('bun')) || model.frequency(node('bun')).rank > 1000, 'bunu/bunun count for bu, not bun');
// Search prefers common words within the same kind of match, after the exact headword.
assert.equal(model.search('ev', 5)[0].w, 'ev');
const prefix = model.search('gö', 6).map(n => model.frequency(n)?.rank || Infinity);
assert.deepEqual(prefix, [...prefix].sort((a, b) => a - b), 'prefix matches are ordered by frequency');

// Origins and homonyms arrive with the word's detail file.
assert(model.isHomonym('çay') && model.isHomonym('bal') && !model.isHomonym('kitab'));
assert.equal(model.wordDetails('çay'), null, 'details load on demand');
assert.equal(model.ensureDetails('çay'), true);
const cay = model.wordDetails('çay');
assert.deepEqual(cay.h.map(h => h.glosses[0]), ['tea', 'river']);
assert.deepEqual(cay.o.map(o => o.chain[0]), ['Sinitic', 'Proto-Turkic']);
model.ensureDetails('avtomobil');
assert.deepEqual(model.wordDetails('avtomobil').o[0].chain, ['Russian', 'French', 'Ancient Greek']);
assert.equal(model.wordDetails('avtomobil').o[0].kind, 'borrowed');
model.ensureDetails('kitab');
assert.deepEqual(model.wordDetails('kitab').o[0].chain, ['Arabic']);
for (const language of ['Arabic', 'Russian', 'Proto-Turkic']) assert(model.meta.etymologyLanguages[language][0], language + ' has an Azerbaijani name');
console.log('PASS: frequency ranks and levels, frequency-ordered search, word origins and homonyms');

const {meaningText}=require('../dist/model.js'),{registerLabel}=require('../dist/word-info.js');
assert(model.commonWords().every(n=>/^([ABC][12])$/.test(model.learnerLevel(n).level)));
assert.deepEqual(model.learnerLevel(node('tasabaxma')),{rank:null,level:null,band:null});
assert(!node('tasabaxma').az&&!node('tasabaxma').en);
assert.equal(meaningText('a chemical compound of fixed stoichiometric composition'),'a chemical compound of fixed stoichiometric composition');
assert.equal(meaningText('verbal noun of danışmaq'),'');
assert.equal(meaningText('verbal noun of boşanmaq; divorce'),'divorce');
assert.match(node('dinlədilmək').en,/to be made to listen/);
assert.match(node('eşidilmək').en,/to be heard/);
assert.match(node('qorxudulmaq').en,/to be frightened/);
for (const [word, base] of [['düşdürülmək','düşdürmək'],['dinlətdirilmək','dinlətdirmək'],['qəbul olunmaq','qəbul etmək'],['qəbul edilmək','qəbul etmək']]) {
 assert(node(word)?.en&&node(word).az,word+' has bilingual meanings');
 assert.equal(model.search(word,1)[0].w,word);
 assert(model.related(node(word)).some(r=>r.node.w===base&&r.edge.type==='root'),word+' is connected to '+base);
}
assert.equal(meaningText('«basıq» sözünün təkrarı ilə düzələn qoşa söz: çox basıq, basıq halda.'),'çox basıq, basıq halda.');
assert.equal(model.search('hımdəm',1)[0].w,'həmdəm');
assert.equal(registerLabel(node('həmdəm')),'Ədəbi / poetik');
assert.equal(registerLabel(node('eləmək')),'Danışıq dili');
assert.match(registerLabel(node('etmək')),/Neytral/);

assert.match(node('şit').en,/tasteless/);
assert.match(node('şitləmək').en,/joke too far/);
assert.equal(registerLabel(node('şitləmək')),'Danışıq dili');
const idiom=node('şadlığından şitlik etmək');
assert.match(idiom.en,/has it too good/);
assert.equal(model.search('şadlığından şiti etmək',1)[0],idiom);
model.ensureDetails(idiom.w);
for(const [word,type] of [['şit','root'],['şitlik','root'],['şitləmək','topic'],['şitlənmək','topic']]){
 const link=model.related(idiom).find(r=>r.node.w===word&&r.edge.type===type);
 assert(link,word+' is connected to the idiom');
 assert(model.connectionInfo(link.edge,idiom.w)?.senseEnglish,word+' has bilingual edge evidence');
}

assert.match(node('zərif').en,/delicate, fine, elegant/i);
assert.match(node('bərli-bəzəkli').en,/richly or elaborately decorated/);
assert.match(node('yuxa').en,/flatbread/);
assert.equal(node('bank').en,'bank','English cognates remain valid translations');
model.ensureDetails('bərli-bəzəkli');
for(const [word,type] of [['süslü','syn'],['zərif','topic']]){
 const link=model.related(node('bərli-bəzəkli')).find(r=>r.node.w===word);
 assert.equal(link?.edge.type,type);
 assert(model.connectionInfo(link.edge,'bərli-bəzəkli')?.senseEnglish);
}
const tokens=text=>(text||'').toLocaleLowerCase('az').match(/[\p{L}\p{N}]+/gu)||[];
for(const entry of model.nodes){
 const word=tokens(entry.w);
 for(const gloss of [entry.az,...(entry.bilingualSenses||[]).map(sense=>sense.az)]){
  const parts=tokens(gloss);
  assert(!(word.length&&parts.length&&parts.length%word.length===0&&parts.every((part,i)=>part===word[i%word.length])),entry.w+' has a circular Azerbaijani gloss');
 }
}
