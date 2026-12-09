const assert = require('node:assert/strict');
const {boot} = require('./galaxy-harness.cjs');

const {window, $, input} = boot({width: 390, height: 844, reduced: true});
const list = $('atlasGuideList');
const dialog = $('atlasGuide');
function openGuide() {
  $('menuButton').click();
  $('atlasGuideButton').click();
  assert(dialog.hasAttribute('open'));
  assert(!$('menuDialog').hasAttribute('open'));
}

assert.equal(list.childElementCount, 0);
openGuide();
const regions = list.querySelectorAll('details');
assert(regions.length >= 10, 'every region with groups is listed');
const groups = list.querySelectorAll('[data-cluster]');
assert(groups.length >= 50, 'word groups are listed');
for (const row of list.querySelectorAll('.guide-group')) {
  const words = [...row.querySelectorAll('[data-word]')].map(button => button.dataset.word);
  assert(words.length >= 1 && words.length <= 3);
  assert.equal(words.length, new Set(words).size);
}
assert.match($('atlasGuideStatus').textContent, /bölgə · \d+ qrup/);

// English and Azerbaijani names together narrow to one group.
input('atlasGuideSearch', 'nature heyvan');
const animals = list.querySelector('[data-cluster]');
assert.equal(animals.dataset.cluster, 'animals');
assert.equal(list.querySelectorAll('[data-cluster]').length, 1);
assert(list.querySelector('details').hasAttribute('open'));
const animal = list.querySelector('[data-word]').dataset.word;
animals.click();
assert(!dialog.hasAttribute('open'));
assert.equal(window.SozApp.inspect().view, 'cluster');

// Reopening starts clean; choosing the same group again keeps the group map rather than opening a word.
openGuide();
assert.equal($('atlasGuideSearch').value, '');
list.querySelector('[data-cluster="animals"]').click();
assert.equal(window.SozApp.inspect().view, 'cluster', 'Revisiting a group from the guide must show its map');

// An example word opens its card.
openGuide();
input('atlasGuideSearch', 'Animals');
list.querySelector('[data-word]').click();
assert.equal(window.SozApp.inspect().selected, animal);
assert.equal(window.location.hash, '#w=' + encodeURIComponent(animal));

// The selected word's region opens by default.
openGuide();
assert(list.querySelector('[data-cluster="animals"]').closest('details').hasAttribute('open'));
dialog.close();

// No match, and Azerbaijani typed on a plain Latin keyboard.
openGuide();
input('atlasGuideSearch', 'no-such-atlas-topic');
assert.equal(list.childElementCount, 0);
assert.match($('atlasGuideStatus').textContent, /tapılmadı/);
input('atlasGuideSearch', 'mechul');
assert.equal(list.querySelector('[data-cluster]').dataset.cluster, 'v-passive');
dialog.close();

// The guide is locked during a race.
$('raceButton').click();
$('raceStart').click();
assert($('atlasGuideButton').disabled);
$('atlasGuideButton').onclick();
assert(!dialog.hasAttribute('open'));
$('raceExit').click();
assert(!$('atlasGuideButton').disabled);
console.log('PASS atlas guide browsing, bilingual and plain-keyboard search, group and word jumps, current region and race lock');
