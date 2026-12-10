'use strict';
// Loanwords and new words heard in everyday Azerbaijani: the owner's own examples,
// spelling variants that people type, and links to the standard word.
const assert = require('node:assert/strict');
const { boot } = require('./galaxy-harness.cjs');

const { model, $, input, window } = boot({ reduced: true });
model.ensureText();
for (const [query, word] of [
  ['peçat', 'peçat'], ['pecat', 'peçat'], ['razdevalka', 'razdevalka'], ['razdivalka', 'razdevalka'],
  ['razminka', 'razminka'], ['salafan', 'salafan'], ['salafon', 'salafan'],
  ['çeşka', 'çeşka'], ['ceska', 'çeşka'], ['yeşka', 'yeşka'],
  ['karopka', 'karopka'], ['karobka', 'karopka'], ['korobka', 'karopka'],
  ['kupça', 'kupça'], ['remont', 'remont'], ['vapşe', 'vapşe'], ['voobşe', 'vapşe'],
  ['svetofor', 'svetofor'], ['staj', 'staj'], ['rozetka', 'rozetka'], ['paçka', 'paçka'],
  ['sıfırlanmaq', 'sıfırlanmaq'], ['sıfırlamaq', 'sıfırlamaq'],
  // Spellings the owner wrote, and loanword spellings of words the atlas already defines.
  ['razetka', 'rozetka'], ['razekta', 'rozetka'], ['razdvelka', 'razdevalka'],
  ['xolodilnik', 'xolodelnik'], ['krovat', 'kravat'], ['həşarat', 'həşərat'], ['stress', 'stres']
]) {
  input('search', query);
  $('searchResults').firstElementChild.click();
  assert.equal($('meaningWord').textContent, word, query);
}

const linked = (a, b, type) => model.related(a).some(({ node, edge }) => node.w === b && edge.type === type);
const stamp = model.byWord.get('peçat');
assert.equal(stamp.quality, 'reference');
assert.equal(stamp.definitionRegister, 'colloquial');
assert.match(stamp.en, /stamp or seal/);
assert.match(stamp.definitionUsage, /Rus dilindən \(печать\)/u);
assert(stamp.definitionSources.some(ref => ref.url.startsWith('https://azleks.az/')));
assert(linked(stamp, 'möhür', 'syn'));
assert(linked(model.byWord.get('razminka'), 'isinmə', 'syn'));
assert(linked(model.byWord.get('stiralka'), 'paltaryuyan', 'syn'));
// A spelling of an existing word is a lookup, not a second entry.
for (const word of ['xolodilnik', 'krovat', 'həşarat', 'stress', 'dəyqə']) assert(!model.byWord.has(word), word);

const slipper = model.byWord.get('çeşka');
assert.match(slipper.en, /slipper/);
assert(slipper.bilingualSenses.some(sense => /C-Class/.test(sense.en)));
assert.match(model.byWord.get('yeşka').en, /E-Class/);
assert(model.byWord.get('karopka').bilingualSenses.some(sense => /gearbox/.test(sense.en)));

// Every new entry is a sourced, bilingual reference node.
const layer = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../scripts/content/verification/spoken-loanwords.json'), 'utf8'));
assert(layer.entries.length > 450);
for (const entry of layer.entries) {
  const node = model.byWord.get(entry.word);
  assert(node, entry.word);
  assert(node.az && node.en, entry.word);
  assert(node.definitionSources.length && node.definitionSources.every(ref => ref.url.startsWith('https://')), entry.word);
}
