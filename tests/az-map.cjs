const assert = require('node:assert/strict');
const {boot} = require('./galaxy-harness.cjs');

const app = boot({hash:'#study', width:390, height:844, reduced:true});
const {$, window} = app;
const data = window.SozAzMapData;

// Every place has a position on the drawing, a meaning in both languages and a known kind.
const kinds = new Set(['capital','city','town','village','river','reservoir','lake','mountain','region','sea','island']);
assert(data.places.length >= 140);
for (const p of data.places) {
  assert(kinds.has(p.k), p.n);
  assert(p.x >= 0 && p.x <= data.width && p.y >= 0 && p.y <= data.height, p.n);
  assert(p.m && p.me, p.n + ' meaning');
  assert([1,2,3].includes(p.c), p.n + ' confidence');
  if (p.p) assert(p.p[0] > 0 && [2019,2024].includes(p.p[1]), p.n + ' population');
}
const names = new Set(data.places.map(p => p.n));
for (const n of ['Bakı','Gəncə','Naxçıvan','Şəki','Kür','Araz','Göygöl','Bazardüzü','Xəzər dənizi']) assert(names.has(n), n);
assert.equal(new Set(data.places.map(p => p.n + '|' + p.k)).size, data.places.length, 'names are unique within a kind');
assert.equal(data.places.find(p => p.n === 'Bakı').p[0], 2344900);

// The homepage card opens the map.
$('studyToday').querySelector('.desk-map button').click();
assert.equal(window.location.hash, '#study/map');
assert.equal($('studyPage').dataset.desk, 'map');
const host = $('studyMap');
assert(!host.hidden);
assert(host.querySelector('.az-home'));
assert.equal(host.querySelectorAll('.az-rivers path').length, data.rivers.length);

// Search finds a place without its Azerbaijani letters and opens its card.
const input = host.querySelector('.az-map-search input');
input.value = 'seki';
input.dispatchEvent(new window.Event('input'));
const first = host.querySelector('.az-map-result');
assert.match(first.textContent, /^Şəki/);
first.click();
const card = host.querySelector('.az-map-card');
assert(!card.hidden);
assert.equal(card.querySelector('h2').textContent, 'Şəki');
assert.match(card.textContent, /Əhali: /);
assert.match(card.textContent, /Adın mənası/);

// A river card names its length as approximate, and a name part opens the word in the universe.
input.value = 'kür';
input.dispatchEvent(new window.Event('input'));
host.querySelector('.az-map-result').click();
assert.equal(card.querySelector('h2').textContent, 'Kür');
const word = card.querySelector('.az-card-word');
if (word) {
  const w = word.textContent.replace(/ ↗$/, '');
  word.click();
  assert.equal($('meaningWord').textContent, w);
}

// Filters and closing.
window.location.hash = '#study/map';
window.dispatchEvent(new window.Event('hashchange'));
const chips = [...host.querySelectorAll('.az-map-chip')];
assert.deepEqual(chips.map(c => c.textContent), ['Hamısı','Şəhərlər','Çaylar və göllər','Dağlar','Bölgələr']);
chips[3].click();
assert.equal(chips[3].getAttribute('aria-pressed'), 'true');
for (const g of host.querySelectorAll('.az-labels .az-place:not(.az-selected),.az-marks .az-place:not(.az-selected)')) assert.match(g.getAttribute('class'), /az-mountain/);
host.querySelector('.az-map-info').click();
assert.match(card.textContent, /Natural Earth/);
assert.match(card.textContent, /GeoNames, CC BY 4\.0/);
card.querySelector('.az-card-close').click();
assert(card.hidden);

// A direct address opens a named place.
window.location.hash = '#study';
window.dispatchEvent(new window.Event('hashchange'));
window.location.hash = '#study/map/' + encodeURIComponent('Lənkəran');
window.dispatchEvent(new window.Event('hashchange'));
assert.equal(host.querySelector('.az-map-card h2').textContent, 'Lənkəran');
console.log('az-map ok');
