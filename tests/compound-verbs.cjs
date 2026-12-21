'use strict';
const assert = require('node:assert/strict');
const { boot } = require('./galaxy-harness.cjs');

const { model, $, input, window } = boot({ reduced: true });
model.ensureText();
for (const [query, word] of [
  ['Nito', 'nito'], ['ni to', 'nito'], ['ne to', 'nito'], ['не то', 'nito'], ['nitodu', 'nito'],
  ['nito oldum', 'nito olmaq'], ['nito oldun', 'nito olmaq'],
  ['əks olunmaq', 'əks olunmaq'], ['əks olunub', 'əks olunmaq'],
  ['əks olmaq', 'əks olmaq'], ['əks etdirilmək', 'əks etdirilmək'],
  ['əks elətdirmək', 'əks etdirmək'], ['eks   eletdirmek', 'əks etdirmək'],
  ['əks etmək', 'əksetmək'], ['əksetmək', 'əksetmək'],
  ['əks elətdirdi', 'əks etdirmək'], ['əks edir', 'əksetmək'],
  ['öz əksini tapdı', 'əksini tapmaq'], ['yadımdan çıxdı', 'yadından çıxmaq'],
  ['özümüzə gəldik', 'özünə gəlmək'], ['ağlımıza gəldi', 'ağlına gəlmək'],
  ['gözə çarpdı', 'gözə çarpmaq'], ['işə düşdü', 'işə düşmək'],
  ['sıfırlamaq', 'sıfırlamaq'], ['sıfırlanmaq', 'sıfırlanmaq'],
  ['sıfırlayacağam', 'sıfırlamaq'], ['sifirlayacagam', 'sıfırlamaq'], ['sıfırlanıb', 'sıfırlanmaq']
]) {
  input('search', query);
  $('searchResults').firstElementChild.click();
  assert.equal($('meaningWord').textContent, word, query);
}

const passive = model.byWord.get('əks olunmaq');
const active = model.byWord.get('əks etdirmək');
const opposite = model.byWord.get('əks olmaq');
assert.equal(model.lookupAlias('əks elətdirmək'), active);
assert.equal(model.resolveWord('eks eletdirmek'), active);
assert.equal(model.byWord.has('əks elətdirmək'), false);
assert.equal(model.resolveWord('əks eləmək'), undefined);
assert.match(active.en, /reflect or represent/);
assert.match(active.definitionUsage, /əks elətdirmək/);
assert.match(passive.en, /be shown, recorded, or represented/);
assert(passive.bilingualSenses.some(sense => /be reflected/.test(sense.en)));
assert.match(opposite.en, /opposite or contrary/);
assert(passive.definitionSources.some(ref => ref.url.endsWith('madde-29.md')));
assert(opposite.definitionSources.some(ref => ref.url.endsWith('2004-07-12-93.md')));

const linked = (a, b, type) => model.related(a).some(({node, edge}) => node.w === b && edge.type === type);
const nito = model.byWord.get('nito');
assert.equal(nito.definitionRegister, 'colloquial');
assert.match(nito.en, /not quite right/);
assert.match(nito.az, /nəsə düz deyil/);
assert(linked(nito, 'qəribə', 'syn'));
assert(linked(nito, 'nito olmaq', 'root'));
assert.match(model.byWord.get('nito olmaq').en, /feel bad/);
assert.equal(window.SozPhraseBook.find('nese nito var').anchor, nito.w);
assert(linked(passive, active.w, 'root'));
assert(linked(passive, 'əksolunma', 'root'));
assert(linked(passive, 'əks etdirilmək', 'syn'));
assert(linked(opposite, 'zidd olmaq', 'syn'));
assert(window.SozVerbCases.forWord(active).frames.includes('acc'));
assert(window.SozVerbCases.forWord(passive).frames.includes('loc'));
assert(window.SozVerbCases.forWord(opposite).frames.includes('dat'));
const starts = model.byWord.get('işə düşmək');
assert.match(starts.en, /start up/i);
assert(starts.bilingualSenses.some(sense => /get into trouble/i.test(sense.en)));
assert.match(model.byWord.get('başı ağrımaq').en, /headache/i);
assert.match(model.byWord.get('bayıra çıxmaq').en, /go outside/i);
assert(model.byWord.get('bayıra çıxmaq').bilingualSenses.some(s => /bathroom/i.test(s.en)));
assert(linked(model.byWord.get('gözə çarpmaq'), 'gözə dəymək', 'syn'));
assert(linked(model.byWord.get('əksini tapmaq'), 'əks olunmaq', 'syn'));
assert(!window.SozVerbCases.forWord(starts).frames.includes('dat'));
assert(window.SozVerbCases.forWord(model.byWord.get('nəzər salmaq')).frames.includes('dat'));
const reset = model.byWord.get('sıfırlamaq'), resetPassive = model.byWord.get('sıfırlanmaq');
assert.match(reset.az, /sıfıra qaytarmaq/u);
assert(reset.bilingualSenses.some(sense => /default settings/u.test(sense.en)));
assert(reset.bilingualSenses.some(sense => /reset a password/u.test(sense.en)));
assert.match(resetPassive.en, /be reset/u);
const counter = model.byWord.get('sayğac');
assert.equal(counter.en, 'A counter or meter.');
assert(counter.bilingualSenses.some(sense => sense.en === 'An abacus.'));
assert(linked(reset, 'sıfır', 'root') && linked(reset, resetPassive.w, 'root'));
assert(linked(resetPassive, 'sıfır', 'root'));
assert(window.SozVerbCases.forWord(reset).frames.includes('acc'));
assert(window.SozVerbCases.forWord(reset).frames.includes('acc+dat'));
assert(window.SozVerbCases.forWord(resetPassive).frames.includes('passive'));
for (const [query, word, english] of [
  ['sıfırlayacağam', 'sıfırlamaq', 'I will reset'], ['sıfırladım', 'sıfırlamaq', 'I reset'],
  ['sıfırlandı', 'sıfırlanmaq', 'He / she / it was reset']
]) {
  input('search', query);
  const shortcut = $('searchResults').querySelector('.wheel-shortcut[data-word="'+word+'"]');
  assert(shortcut, query);
  shortcut.click();
  const form = window.SozApp.inspect().conjugation;
  assert.equal(form.form, query);
  assert.equal(form.english, english);
  $('conjugationBack').click();
}
for (const [word, pattern, other] of [
  ['əriştə', /noodle soup/i, 'şorba'], ['lif', /bath mitt/i, 'çimmək'],
  ['qalıq', /remainder in division/i, 'bölmə'], ['qaynatmaq', /weld/i, 'qaynaq']
]) {
  const node = model.byWord.get(word);
  assert(node.bilingualSenses.some(s => s.az && pattern.test(s.en)), word);
  assert(node.definitionSources.some(ref => /\.pdf#page=\d+/.test(ref.url)), word);
  assert(model.related(node).some(item => item.node.w === other), word);
}
assert(model.byWord.get('qaynatmaq').bilingualSenses.some(s => /play an instrument/i.test(s.en)));
const pointer = /used other than figuratively or idiomatically|məcazi və ya idiomatik mənadan başqa işlənir/i;
for (const node of model.nodes) {
  for (const sense of [node, ...(node.bilingualSenses || [])]) {
    assert(!pointer.test(sense.en) && !pointer.test(sense.az), node.w);
  }
}
// Passive light verbs from transitive etmək verbs (həsr etmək -> həsr olunmaq, həsr edilmək).
for (const [word, base, gloss] of [['həsr olunmaq', 'həsr etmək', /dedicated/], ['həsr edilmək', 'həsr etmək', /dedicated/], ['istifadə olunmaq', 'istifadə etmək', /used/], ['dəvət olunmaq', 'dəvət etmək', /invited/]]) {
  const node = model.byWord.get(word);
  assert(node, word);
  assert.match(node.en, gloss, word);
  assert(linked(node, base, 'root'), word);
}
// Dec 18: street words he asked for (qıjı slang, dvijeniyalı, jezl, jezlləmək).
for (const [word, gloss] of [['dvijeniyalı', /./], ['jezlləmək', /^to /], ['jezl', /baton/], ['qıjı', /fern/], ['kompleks yaratmaq', /^to /], ['siz allah', /please/], ['sən öl', /swear/], ['başı çatmaq', /^to /]]) {
  const node = model.byWord.get(word);
  assert(node, word);
  assert.match(node.en, gloss, word);
}
assert(linked(model.byWord.get('qıjı'), 'çuşka', 'syn'), 'qıjı - çuşka');
assert(linked(model.byWord.get('jezlləmək'), 'jezl', 'topic'), 'jezlləmək - jezl');
const { meaningText } = require('../dist/model.js');
assert.equal(meaningText('See you later.'), 'See you later.');
assert.equal(meaningText('To go outside; Used other than figuratively or idiomatically: see X, Y.'), 'To go outside');
assert.equal(meaningText('Məcazi və ya idiomatik mənadan başqa işlənir: bax X, Y; çölə çıxmaq'), 'çölə çıxmaq');
console.log('PASS attested compound verbs, written and informal lookup, distinct meanings, case examples and Kainat links.');
