const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {boot} = require('./galaxy-harness.cjs');

// The text file: four letters, Azerbaijani words kept exactly as published.
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '../dist/bible-text.json'), 'utf8'));
assert.deepEqual(data.books.map(b => b.id), ['gal', 'eph', 'php', 'col']);
assert.deepEqual(data.books.map(b => b.chapters.length), [6, 6, 4, 4]);
const english = data.books.flatMap(b => b.chapters.flatMap(c => c.en));
assert.equal(english.length, 503);
for (const book of data.books) for (const chapter of book.chapters) {
  const covered = side => chapter[side].flatMap(([, from, to]) => Array.from({length: to - from + 1}, (_, i) => from + i));
  assert.deepEqual(covered('az'), covered('en'), book.id + ': both sides cover the same verses');
}
assert.equal(data.books[0].chapters[0].az[0][3], 'Nə insanlardan, nə də insan vasitəsilə, yalnız İsa Məsih və Onu ölülər arasından dirildən Ata Allah vasitəsilə həvari təyin olunan mən Pauldan');
assert.equal(data.books[1].chapters[0].az[6][0], '7–8');
assert.match(data.sources.az.credit, /CC BY-NC-ND 4\.0/);
assert.match(data.sources.en.credit, /Berean Standard Bible/);

const app = boot({hash: '#study', width: 390, height: 844, reduced: true});
const {$, window} = app;
const doc = window.document;
const tab = doc.querySelector('[data-app-tab="bible"]');
assert(tab, 'a Bible tab sits in the bottom navigation');
assert(tab.querySelector('svg path'));
tab.click();

(async () => {
  for (let i = 0; i < 50 && !$('studyBible').querySelector('.bible-verse'); i++) await new Promise(r => setTimeout(r, 20));
  const host = $('studyBible');
  assert.equal(host.hidden, false);
  assert.equal(window.location.hash, '#study/bible/gal-1');
  assert.equal($('studyHeading').textContent, 'Müqəddəs Kitab');
  assert.equal(tab.getAttribute('aria-current'), 'page');
  const az = host.querySelector('.bible-pane-az'), en = host.querySelector('.bible-pane-en');
  assert.equal(az.querySelectorAll('.bible-verse').length, 24);
  assert.equal(en.querySelectorAll('.bible-verse').length, 24);
  const first = az.querySelector('.bible-verse');
  assert.equal(first.textContent, '1 ' + data.books[0].chapters[0].az[0][3], 'word spans leave the text unchanged');
  assert.match(en.querySelector('.bible-verse').textContent, /^1 Paul, an apostle/);
  assert.match(az.querySelector('.bible-credit').textContent, /Müqəddəs Kitab Sirkəti/);
  assert.match(en.querySelector('.bible-credit').textContent, /Public domain/);

  host.querySelector('.bible-step[aria-label="Növbəti fəsil"]').click();
  assert.equal(window.location.hash, '#study/bible/gal-2');
  assert.equal(host.querySelector('.bible-chapter').value, '2');

  const book = host.querySelector('.bible-book');
  book.value = 'eph';
  book.dispatchEvent(new window.Event('change'));
  assert.equal(window.location.hash, '#study/bible/eph-1');
  const range = [...host.querySelectorAll('.bible-pane-az .bible-verse')].find(p => p.dataset.from === '7');
  assert.equal(range.dataset.to, '8');
  assert.equal(range.querySelector('.bible-num').textContent, '7–8');

  // Tapping an Azerbaijani word opens its dictionary entry.
  const word = [...host.querySelectorAll('.bible-pane-az .bible-word')].find(w => w.textContent === 'Allahın');
  word.click();
  const lookup = host.querySelector('.bible-lookup');
  assert(lookup, 'a word lookup opens');
  assert.match(lookup.textContent, /Allah/);
  assert.equal(lookup.querySelectorAll('.vocab-rate').length, 5);
  lookup.querySelector('.bible-lookup-close').click();
  assert.equal(host.querySelector('.bible-lookup'), null);

  // The last chapter is remembered.
  doc.querySelector('[data-app-tab="home"]').click();
  assert.equal(window.location.hash, '#study');
  tab.click();
  for (let i = 0; i < 20 && window.location.hash === '#study/bible'; i++) await new Promise(r => setTimeout(r, 10));
  assert.equal(window.location.hash, '#study/bible/eph-1');
  host.querySelector('.bible-step[aria-label="Əvvəlki fəsil"]').click();
  assert.equal(window.location.hash, '#study/bible/gal-6');
  console.log('study-bible: ok');
  process.exit(0);
})().catch(error => { console.error(error); process.exit(1); });
