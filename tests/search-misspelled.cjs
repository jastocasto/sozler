'use strict';
// Words typed by ear: missing ə ö ü ş ç ğ ı, a for ə, g for q, h for x, j for c,
// one letter wrong in a mid-length word, two in a long one.
const assert = require('node:assert/strict');
const { boot } = require('./galaxy-harness.cjs');

const { model, $, input } = boot({ reduced: true });
model.ensureText();
const first = query => { input('search', query); return [...$('searchResults').children].map(item => item.textContent); };
for (const [query, word] of [
  ['mutamadi', 'mütəmadi'], ['mutamadı', 'mütəmadi'], ['mutemedi', 'mütəmadi'], ['tashakur', 'təşəkkür'],
  ['gardas', 'qardaş'], ['hahiş', 'xahiş'], ['ehtiyaj', 'ehtiyac'], ['javab', 'cavab'], ['kitap', 'kitab'],
  ['dushunmax', 'düşünmək'], ['samil edilmek', 'şamil edilmək'], ['sevinj', 'sevinc']
]) {
  const items = first(query);
  assert(items[0].startsWith(word), `${query}: ${items[0]}`);
}
// A correctly spelled word is never pushed down by look-alikes.
assert(first('kitab')[0].startsWith('kitab'));
assert(first('vaxt')[0].startsWith('vaxt'));
// With no single best guess, a few likely words are offered.
assert(first('vahd').slice(0, 4).some(text => text.startsWith('vaxt')));
// Short or unrelated input offers nothing invented.
assert(first('zzzqqq')[0].includes('Tərcümə'));
console.log('misspelled search ok');
