const assert = require('node:assert/strict');
const {existsSync} = require('node:fs');
const {boot} = require('./galaxy-harness.cjs');

const {model, $, input, window} = boot({reduced:true});
model.ensureText();

const patch = model.byWord.get('badımcanlıq');
for (const query of ['badamcanlıq', 'badımcanlığa', 'BADIMCANLIGA', 'badamcanliga atmaq']) {
 assert.equal(model.search(query, 1)[0], patch, query);
 assert.equal(model.resolveWord(query), patch, query);
}
assert.equal(model.byWord.has('badamcanlıq'), false);
assert.equal(patch.en, 'An eggplant patch.');
assert(patch.bilingualSenses.some(sense => /zarafatla/u.test(sense.az) && /way off target/u.test(sense.en)));
assert(model.related(patch).some(({node, edge}) => node.w === 'badımcan' && edge.type === 'root'));
input('search', 'badamcanlıq');
$('searchResults').firstElementChild.click();
assert.equal($('meaningWord').textContent, 'badımcanlıq');
assert.match($('senseList').textContent, /way off target/);
assert.match($('meaningExample').textContent, /Diski yenə badımcanlığa atdım/);

for (const [query, word] of [
 ['VARİ', '-vari'], ['cay   vari', '-vari'], ['çayvari', '-vari'],
 ['yüngülvari', 'yüngülvari'], ['xamut', 'xomut'], ['хомут', 'xomut'],
 ['plastik xamut', 'kabel bağı'], ['zip ties', 'kabel bağı'],
 ['pərdə karnizi', 'karniz'], ['карниз', 'karniz'],
 ['plastik tavan karnizi', 'pərdə relsi'], ['curtain track', 'pərdə relsi']
]) {
 assert.equal(model.search(query, 1)[0]?.w, word, query);
 assert.equal(model.resolveWord(query)?.w, word, query);
 input('search', query);
 $('searchResults').firstElementChild.click();
 assert.equal($('meaningWord').textContent, word, query);
}
assert.equal(model.lookupAlias('çay var'), undefined);
assert.equal(model.byWord.has('xamut'), false);
assert.equal(model.byWord.has('çayvari'), false);

function linked(a, b, type) {
 return model.related(model.byWord.get(a)).some(({node, edge}) => node.w === b && edge.type === type);
}
for (const word of ['yüngülvari', 'halqavari', 'üzükvari', 'qalxanvari', 'buynuzvari']) {
 assert(linked('-vari', word, 'ending'), word);
}
assert(linked('xomut', 'kabel bağı', 'syn'));
assert(linked('pərdə relsi', 'karniz', 'topic'));
assert(linked('pərdə relsi', 'pərdə qarmağı', 'topic'));
assert.match(model.byWord.get('yüngülvari').en, /slight or mild/);
assert.match(model.byWord.get('-vari').definitionExample[1], /tea-like taste/);
assert(model.byWord.get('karniz').bilingualSenses.some(sense => /cornice/.test(sense.en)));
assert(model.byWord.get('xomut').bilingualSenses.some(sense => /hose clamp/.test(sense.en)));

const atlas = window.WORD_GALAXY_DATA;
for (const [word, group] of [['-vari','connections'],['xomut','objects'],['kabel bağı','objects'],['pərdə relsi','home']]) {
 const position = atlas.points.find(point => point[0] === word);
 assert.equal(atlas.clusters[position[4]].id, group);
}
for (const word of ['xomut', 'kabel bağı', 'karniz', 'pərdə relsi']) {
 const picture = model.byWord.get(word).definitionPicture;
 assert(picture.alt && existsSync('dist/' + picture.file), word);
 input('search', word);
 $('searchResults').firstElementChild.click();
 assert.equal($('meaningPicture').querySelector('img').getAttribute('src'), picture.file);
}
input('search', 'vari');
$('searchResults').firstElementChild.click();
assert($('meaningPicture').hidden);
assert.equal($('meaningPos').textContent, 'şəkilçi');
console.log('PASS suffix examples, shop spellings and aliases, bilingual senses, object illustrations and Kainat links.');
