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

// The Greek file: every BSB verse row has its Greek words, credited to STEP Bible under CC BY 4.0.
const greek = JSON.parse(fs.readFileSync(path.join(__dirname, '../dist/bible-greek.json'), 'utf8'));
assert.match(greek.source.credit, /STEP Bible/);
assert.match(greek.source.credit, /CC BY 4\.0/);
assert.equal(greek.source.license, 'https://creativecommons.org/licenses/by/4.0/');
for (const book of data.books) book.chapters.forEach((chapter, c) => {
  assert.equal(greek.books[book.id][c].length, chapter.en.length, book.id + ' ' + (c + 1) + ': one Greek row per English row');
  greek.books[book.id][c].forEach((row, r) => {
    assert(row.length, book.id + ' ' + (c + 1) + ':' + chapter.en[r][1] + ' has Greek words');
    const count = (chapter.en[r][3].match(/[A-Za-z]+(?:['’][A-Za-z]+)*/g) || []).length;
    for (const word of row) for (const i of word[6]) assert(i < count, 'links point at words in the verse');
  });
});
const paul = greek.books.gal[0][0][0];
assert.deepEqual(paul.slice(0, 3), ['Παῦλος', 'Paulos', 'Paul']);
assert.deepEqual(greek.lemmas[paul[3]].slice(0, 3), ['Παῦλος', 'Paulos', 'Paul']);
assert.match(greek.grammar[paul[4]], /^Noun Nominative Singular Masculine/);
assert.deepEqual(paul[6], [0], 'Παῦλος points at "Paul"');

require('../dist/study-bible.js');
const helpers = globalThis.SozStudyBible;
assert.deepEqual(helpers.diffWords('Mən Pauldan salam deyirəm.', 'Mən, Paul, sizə salam deyirəm!').filter(([, changed]) => changed).map(([w]) => w), ['Paul', 'sizə']);
{
  const memory = new Map(), storage = {getItem: k => memory.has(k) ? memory.get(k) : null, setItem: (k, v) => memory.set(k, String(v))};
  assert.deepEqual(helpers.readView(storage), {az: true, en: true, gr: false});
  storage.setItem(helpers.viewKey, JSON.stringify({az: false, en: false, gr: false}));
  assert.equal(helpers.readView(storage).az, true, 'one text always shows');
  const first = helpers.saveNote(storage, 'gal-1-1', '  Mən, Paul  ', 'Mən Pauldan', 100);
  assert.deepEqual(first, {text: 'Mən, Paul', at: 100});
  assert.equal(helpers.saveNote(storage, 'gal-1-1', 'Mən Pauldan', 'Mən Pauldan', 50).text, '', 'the original text again clears the note');
  assert.equal(helpers.readNotes(storage)['gal-1-1'].at, 101, 'a later change always has a later time');
  assert.throws(() => helpers.saveNote(storage, 'nope', 'x', 'y'));
}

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

  // Show and hide: the Greek pane loads on first show, and one text always stays on.
  const chip = id => host.querySelector('.bible-chip[data-version="' + id + '"]');
  const pane = id => host.querySelector('.bible-pane-' + id);
  assert.equal(pane('gr').hidden, true);
  assert.equal(chip('az').getAttribute('aria-pressed'), 'true');
  chip('gr').click();
  assert.equal(pane('gr').hidden, false);
  assert.equal(chip('gr').getAttribute('aria-pressed'), 'true');
  for (let i = 0; i < 100 && !pane('gr').querySelector('.bible-gk'); i++) await new Promise(r => setTimeout(r, 20));
  assert.equal(pane('gr').querySelectorAll('.bible-verse').length, pane('en').querySelectorAll('.bible-verse').length);
  assert.match(pane('gr').querySelector('.bible-credit').textContent, /STEP Bible/);
  const chipWord = pane('gr').querySelector('.bible-gk');
  assert.equal(chipWord.querySelector('.bible-gk-word').textContent, greek.books.eph[0][0][0][0]);
  chipWord.click();
  let box = host.querySelector('.bible-lookup');
  assert.match(box.textContent, /Lüğət forması/);
  assert.match(box.textContent, /Qrammatika/);
  assert.match(box.textContent, /təxmini/);
  assert(pane('en').querySelector('.bible-linked'), 'the Berean words behind it light up');
  // Tapping an English word opens the Greek word behind it.
  const english = [...pane('en').querySelectorAll('.bible-en-word')].find(w => w.textContent === 'Paul');
  english.click();
  box = host.querySelector('.bible-lookup');
  assert.equal(box.querySelector('h2').textContent, 'Παῦλος');
  box.querySelector('.bible-lookup-close').click();
  chip('az').click();
  chip('en').click();
  assert.equal(pane('az').hidden, true);
  assert.equal(pane('en').hidden, true);
  chip('gr').click();
  assert.equal(pane('gr').hidden, false, 'the last text shown cannot be hidden');
  assert.deepEqual(JSON.parse(window.localStorage.getItem('soz-toxumasi:bible-view:v1')), {az: false, en: false, gr: true});
  chip('az').click();
  chip('en').click();
  chip('gr').click();

  // His own wording: kept beside the original, which stays unchanged.
  const verse = pane('az').querySelector('.bible-verse');
  const original = verse.textContent;
  verse.querySelector('.bible-num').click();
  box = host.querySelector('.bible-lookup.bible-editor');
  assert(box, 'tapping a verse number opens the wording editor');
  const field = box.querySelector('textarea');
  assert.equal(field.value, data.books[1].chapters[0].az[0][3]);
  let fired = 0;
  window.addEventListener('soz-private-field', () => fired++);
  field.value = field.value.replace('Pauldan', 'Paul');
  box.querySelector('.bible-save').click();
  assert.equal(fired, 1, 'the change is saved with his progress');
  const mine = verse.querySelector('.bible-mine');
  assert(mine, 'his wording shows under the verse');
  assert.match(mine.textContent, /^Sənin variantın/);
  assert.equal(mine.querySelector('mark').textContent, 'Paul');
  assert.equal(original, verse.textContent.slice(0, original.length), 'the published text is untouched');
  const notes = JSON.parse(window.localStorage.getItem('soz-toxumasi:bible-notes:v1'));
  assert.match(notes['eph-1-1'].text, /mən Paul Məsih/);
  mine.click();
  host.querySelector('.bible-remove').click();
  assert.equal(verse.querySelector('.bible-mine'), null);
  assert.equal(JSON.parse(window.localStorage.getItem('soz-toxumasi:bible-notes:v1'))['eph-1-1'].text, '');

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
