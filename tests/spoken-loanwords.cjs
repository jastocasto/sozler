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
  ['xolodilnik', 'xolodelnik'], ['krovat', 'kravat'], ['həşarat', 'həşərat'], ['stress', 'stres'],
  // Klyonka and the owner's spelling klyoka; fərq atmaq and əməlli-başlı however they are typed.
  ['klyonka', 'klyonka'], ['klyoka', 'klyonka'], ['kloka', 'klyonka'], ['kleyonka', 'klyonka'], ['клеёнка', 'klyonka'],
  ['fərq atmaq', 'fərq atmaq'], ['ferq atmaq', 'fərq atmaq'],
  ['əməlli-başlı', 'əməlli-başlı'], ['əməlli başlı', 'əməlli-başlı'], ['emelli basli', 'əməlli-başlı'], ['əməllibaşlı', 'əməlli-başlı'],
  ['düz əməlli', 'düz-əməlli'],
  // Cyrillic and keyboard habits reach the same headword.
  ['чох', 'çox'], ['ҝәлмәк', 'gəlmək'], ['гелмек', 'gəlmək'], ['yaxshi', 'yaxşı'], ['khosh', 'xoş']
]) {
  input('search', query);
  $('searchResults').firstElementChild.click();
  assert.equal($('meaningWord').textContent, word, query);
}

const bag = model.byWord.get('klyonka');
assert.match(bag.en, /plastic sheeting/);
assert.ok(bag.bilingualSenses.some(sense => /plastic bag/.test(sense.en)));
const lead = model.byWord.get('fərq atmaq');
assert.equal(lead.pos, 'verb');
assert.match(lead.en, /pull ahead/);
assert.deepEqual(lead.definitionExample, ['Rəqiblərimizə əməlli fərq atmışıq.', 'We have pulled well ahead of our rivals.']);
const properly = model.byWord.get('əməlli-başlı');
assert.match(properly.en, /in earnest/);
assert.ok(properly.definitionSources.some(source => source.url.startsWith('https://')));
assert.ok(model.byWord.get('əməlli').bilingualSenses.some(sense => /considerable/.test(sense.en)));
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
assert(linked(bag, 'müşəmbə', 'syn'));
assert(linked(bag, 'salafan', 'syn'));
assert(linked(lead, 'qabaqlamaq', 'syn'));
// The translator uses each entry's short gloss, not a fragment of its definition.
const lexicon = require('fs').readFileSync(require('path').join(__dirname, '../dist/translator/lexicon-data.js'), 'utf8');
for (const row of ['["razminka","n","warm-up"]', '["çeşka","n","canvas slipper|gym slipper|Mercedes C-Class"]', '["peçat","n","stamp|seal"]',
  '["klyonka","n","plastic bag|plastic sheeting|oilcloth|cling film"]', '["fərq atmaq","v","pull ahead|open a lead"]',
  '["əməlli-başlı","a","properly|thoroughly|really"]', '["geci-tezi","a","sooner or later|eventually"]',
  // A spoken spelling translates like its headword; one that is an English word does not.
  '["klyoka","n","plastic bag|plastic sheeting|oilcloth|cling film"]']) assert(lexicon.includes(row), row);
for (const word of ['like', 'stories', 'prikolnu']) assert(!lexicon.includes(`["${word}",`), word);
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
