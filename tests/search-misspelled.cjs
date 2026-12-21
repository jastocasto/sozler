'use strict';
// Words typed by ear: missing ə ö ü ş ç ğ ı, a for ə, g for q, h for x, j for c,
// one letter wrong in a mid-length word, two in a long one.
const assert = require('node:assert/strict');
const { boot } = require('./galaxy-harness.cjs');

const { model, $, input, window } = boot({ reduced: true });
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
// Typos are suggestions only. Enter must select the same bubble as a tap,
// and the original spelling must still be available for translation.
for (const [query, word] of [
  ['jitab', 'kitab'], ['itab', 'kitab'], ['kiatb', 'kitab'], ['kitaab', 'kitab'],
  ['cxo', 'çox'], ['gzel', 'gözəl'], ['slm', 'salam'], ['ktb', 'kitab'],
  ['maulim', 'müəllim'], ['metkeb', 'məktəb'], ['teshekkru', 'təşəkkür'],
  ['yaxwii', 'yaxşı'], ['lamyie', 'Lamiyə'], ['kitbalari', 'kitab'],
  ['kitablarmizda', 'kitab'], ['evlermizde', 'ev'], ['azrbaycan', 'azərbaycanlı'],
  ['qerrar vermke', 'qərar vermək'], ['vusat almaq', 'vüsət almaq'],
  ['frend', 'dost'], ['beutiful', 'gözəl']
]) {
  first(query);
  const top = $('searchResults').firstElementChild;
  assert.equal(top.dataset.word, word, query);
  assert.match(top.textContent, /Oxşar yazılış|Bəlkə/);
  assert.equal($('search').value, query);
  assert.equal($('search').getAttribute('aria-activedescendant'), top.id);
}
assert.match(first('frend')[0], /Bəlkə “friend”/);
assert.match(first('kitbalari')[0], /Bəlkə “kitabları”/);
assert.match(first('kitablarmizda')[0], /Bəlkə “kitablarımızda”/);
assert.match(first('evlermizde')[0], /Bəlkə “evlərimizdə”/);
assert(first('vusat almaq')[1].includes('Cümləni tərcümə et'));
for (const q of ['I am', 'he is', 'my name', 'I am ready', 'mən səni']) {
  assert(first(q)[0].includes('Cümləni tərcümə et'), q);
}
for (const [q, word] of [['kitab', 'kitab'], ['məkt', 'məktəb'], ['apple', 'alma'], ['house', 'ev']]) {
  const top = first(q)[0];
  assert(top.startsWith(word), q);
  assert.doesNotMatch(top, /Oxşar yazılış|Bəlkə/);
}
assert(!model.resolveWord('jitab'), 'lookalikes must not silently become dictionary aliases');
const limited = model.search('jitab', 2, n => n.w !== 'kitab');
assert(limited.length > 0 && limited.length <= 2);
assert(limited.every(n => n.w !== 'kitab'));
const words = model.search('frend').map(n => n.w);
assert.equal(words.length, new Set(words).size);
assert(!model.search('kitab', 0).length);
// Edited glosses, including same-length replacements, must not leave stale hits.
const entry = model.byWord.get('kitab');
for (const en of ['notebook', 'handbook']) {
  model.setPersonalDefinition('kitab', { az: 'Kitab', en });
  assert.equal(model.search(en, 1, n => n === entry)[0], entry);
}
assert(!model.search('notebook', 1, n => n === entry).length);
model.setPersonalDefinition('kitab', null);
assert.equal(model.search('book', 1, n => n === entry)[0], entry);
// Short or unrelated input offers nothing invented.
assert(first('zzzqqq')[0].includes('Tərcümə'));
first('jitab');
const enter = new window.Event('keydown', { bubbles: true, cancelable: true });
enter.key = 'Enter';
$('search').dispatchEvent(enter);
assert.equal($('meaningWord').textContent, 'kitab');
console.log('misspelled search ok');
