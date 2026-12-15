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

// The links from Azerbaijani words to Greek words: inside each verse, and approximate.
const links = JSON.parse(fs.readFileSync(path.join(__dirname, '../dist/bible-links.json'), 'utf8'));
assert.match(links.source, /approximate/);
for (const book of data.books) book.chapters.forEach((chapter, c) => chapter.az.forEach((row, r) => {
  const flat = links.books[book.id][c][r] || [], count = (row[3].match(/[\p{L}\p{M}]+(?:[-'’][\p{L}\p{M}]+)*/gu) || []).length;
  assert.equal(flat.length % 3, 0);
  for (let k = 0; k < flat.length; k += 3) {
    const en = chapter.en[flat[k + 1]];
    assert(flat[k] < count && en && en[2] >= row[1] && en[1] <= row[2], book.id + ' ' + (c + 1) + ':' + row[0] + ': a link stays inside its verse');
  }
}));
{
  const verse = data.books[1].chapters[0].az[4][3].match(/[\p{L}\p{M}]+(?:[-'’][\p{L}\p{M}]+)*/gu), flat = links.books.eph[0][4];
  const words = JSON.parse(fs.readFileSync(path.join(__dirname, '../dist/bible-greek.json'), 'utf8')).books.eph[0];
  const toPredestined = verse.filter((w, i) => { for (let k = 0; k < flat.length; k += 3) if (flat[k] === i) return words[flat[k + 1]][flat[k + 2]][3] === 'G4309'; return false; });
  assert.deepEqual(toPredestined, ['əvvəlcədən', 'təyin', 'etdi'], 'Eph 1:5: "əvvəlcədən təyin etdi" stands for προορίσας');
  assert.equal(links.renderings.G5485[0][0], 'lütf');
}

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
  // The open windows: the older on/off setting carries over, in reading order.
  assert.deepEqual(helpers.readWindows(storage), ['az']);
  storage.setItem(helpers.viewKey, JSON.stringify({az: false, en: true, gr: true}));
  assert.deepEqual(helpers.readWindows(storage), ['en', 'gr']);
  storage.setItem(helpers.windowsKey, JSON.stringify(['gr', 'az', 'gr', 'xx']));
  assert.deepEqual(helpers.readWindows(storage), ['gr', 'az'], 'the saved order wins, without repeats');
  storage.setItem(helpers.windowsKey, '[]');
  assert.deepEqual(helpers.readWindows(storage), ['en', 'gr'], 'an empty list falls back');
}
// Search finds the exact word, in each text's own language.
{
  const refs = hits => hits.map(h => h.book + ' ' + h.chapter + ':' + h.label);
  assert.deepEqual(refs(helpers.searchVerses('en', 'predestined', data, greek)), ['eph 1:5', 'eph 1:11']);
  // A Greek word in Azerbaijani letters.
  assert.equal(helpers.azReading('προορίσας'), 'proorisas');
  assert.equal(helpers.azReading('Χριστοῦ'), 'Xristu');
  assert.equal(helpers.azReading('ἀγάπη'), 'aqape');
  assert.equal(helpers.azReading('ἄγγελος'), 'angelos');
  assert.equal(helpers.azReading('υἱοθεσίαν'), 'hüyotesian', 'a rough breathing adds h');
  assert.equal(helpers.azReading('Μωϋσῆς'), 'Moüses', 'a diaeresis keeps the vowels apart');
  assert.deepEqual(helpers.searchVerses('en', 'predestination', data, greek), []);
  assert.deepEqual(refs(helpers.searchVerses('en', 'PREDESTINED', data, greek)), ['eph 1:5', 'eph 1:11'], 'case does not matter');
  assert.equal(helpers.searchVerses('en', 'predest', data, greek).length, 0, 'only whole words match');
  const az = helpers.searchVerses('az', 'İSA MƏSİH', data, greek);
  assert(az.length >= 3 && az[0].book === 'gal' && az[0].hits.length === 2, 'Azerbaijani phrases match in order');
  assert.deepEqual(refs(helpers.searchVerses('gr', 'προορισας', data, greek)), ['eph 1:5'], 'Greek without accents');
  assert.deepEqual(refs(helpers.searchVerses('gr', 'proorisas', data, greek)), ['eph 1:5'], 'Greek by its reading');
  assert.equal(helpers.searchVerses('gr', 'Παῦλος', data, greek)[0].book, 'gal');
}



const app = boot({hash: '#study', width: 390, height: 844, reduced: true});
const {$, window} = app;
const doc = window.document;
const tab = doc.querySelector('[data-app-tab="bible"]');
assert(tab, 'a Bible tab sits in the bottom navigation');
assert(tab.querySelector('svg path'));
let copied = null;
try { Object.defineProperty(window.navigator, 'clipboard', {configurable: true, value: {writeText: async text => { copied = text; }}}); } catch {}
const wait = ms => new Promise(r => setTimeout(r, ms));
const fire = (node, type) => node.dispatchEvent(new window.Event(type, {bubbles: true, cancelable: true}));
// A mouse hold and drag from one word to another: the app draws its own selection.
async function drag(from, to) {
  fire(from, 'mousedown');
  fire(to, 'mousemove');
  assert(to.classList.contains('bible-sel') && from.classList.contains('bible-sel'), 'the dragged words light up');
  fire(to, 'mouseup');
  await wait(450);
}
tab.click();

(async () => {
  for (let i = 0; i < 50 && !$('studyBible').querySelector('.bible-verse'); i++) await wait(20);
  const host = $('studyBible');
  assert.equal(host.hidden, false);
  assert.equal(window.location.hash, '#study/bible/gal-1');
  assert.equal($('studyHeading').textContent, 'Müqəddəs Kitab');
  assert.equal(tab.getAttribute('aria-current'), 'page');
  assert.equal(host.querySelector('.bible-tools, .bible-view'), null, 'the old rows above the windows are gone');
  const pane = id => host.querySelector('.bible-pane-' + id);
  const az = pane('az'), en = pane('en');
  assert.equal(az.querySelectorAll('.bible-verse').length, 24);
  assert.equal(en.querySelectorAll('.bible-verse').length, 24);
  const first = az.querySelector('.bible-verse');
  assert.equal(first.textContent, '1 ' + data.books[0].chapters[0].az[0][3], 'word spans leave the text unchanged');
  assert.match(en.querySelector('.bible-verse').textContent, /^1 Paul, an apostle/);
  assert.match(az.querySelector('.bible-credit').textContent, /Müqəddəs Kitab Sirkəti/);
  assert.match(en.querySelector('.bible-credit').textContent, /Public domain/);

  // Each window's header: version, close, reference, search, add.
  const bar = id => pane(id).querySelector('.bible-pane-bar');
  assert.equal(bar('az').querySelector('.bible-version').textContent, 'AZE');
  assert.equal(bar('en').querySelector('.bible-version').textContent, 'BSB');
  assert.equal(bar('az').querySelector('.bible-ref').textContent, 'Qal 1:1');
  assert.equal(bar('en').querySelector('.bible-ref').textContent, 'Gal 1:1');
  assert(bar('az').querySelector('.bible-bar-search svg'));
  assert.equal(bar('az').querySelector('.bible-bar-close').hidden, false);

  // The picker: book, then chapter, then verse.
  bar('az').querySelector('.bible-ref').click();
  let picker = host.querySelector('.bible-picker');
  assert(picker, 'tapping the reference opens the picker');
  const cells = () => [...picker.querySelectorAll('.bible-picker-cell')];
  assert.deepEqual(cells().map(c => c.textContent), ['Qal', 'Ef', 'Fil', 'Kol']);
  assert.equal(picker.querySelector('.is-current').textContent, 'Qal');
  assert.equal(picker.querySelector('.bible-picker-place').textContent, 'Qal 1 : 1');
  assert.equal(picker.querySelector('.bible-picker-part.is-on').textContent, 'Qal');
  cells()[1].click();
  assert.equal(picker.querySelector('.bible-picker-grid').dataset.page, 'chapters');
  assert.equal(cells().length, 6);
  cells()[1].click();
  assert.equal(picker.querySelector('.bible-picker-grid').dataset.page, 'verses');
  assert.equal(cells().length, 22, 'Ephesians 2 has 22 verses');
  assert.equal(picker.querySelector('.bible-picker-place').textContent, 'Ef 2 : 1');
  picker.querySelector('.bible-picker-back').click();
  assert.equal(picker.querySelector('.bible-picker-grid').dataset.page, 'chapters');
  cells()[0].click();
  cells()[9].click();
  assert.equal(host.querySelector('.bible-picker'), null);
  assert.equal(window.location.hash, '#study/bible/eph-1');
  const range = [...az.querySelectorAll('.bible-verse')].find(p => p.dataset.from === '7');
  assert.equal(range.dataset.to, '8');
  assert.equal(range.querySelector('.bible-num').textContent, '7–8');
  bar('en').querySelector('.bible-ref').click();
  picker = host.querySelector('.bible-picker');
  assert.deepEqual(cells().map(c => c.textContent), ['Gal', 'Eph', 'Phil', 'Col'], 'the English window names books in English');
  picker.querySelector('.bible-picker-go').click();
  assert.equal(host.querySelector('.bible-picker'), null);
  assert.equal(window.location.hash, '#study/bible/eph-1');

  // Tapping an Azerbaijani word opens its card, docked under the windows.
  const word = [...az.querySelectorAll('.bible-word')].find(w => w.textContent === 'Allahın');
  word.click();
  let card = host.querySelector('.bible-lookup');
  assert(card, 'a word card opens');
  assert(card.classList.contains('bible-dock'));
  assert.equal(card.previousElementSibling, host.querySelector('.bible-panes'), 'docked under the windows, not inside the text');
  assert.equal(az.querySelector('.bible-lookup'), null);
  assert.match(card.textContent, /Allah/);
  assert.equal(card.querySelectorAll('.vocab-rate').length, 5);
  assert.match(card.textContent, /Söz ehtiyatına əlavə et/);
  assert.match(card.querySelector('.bible-open-word').textContent, /Kainatda aç/);
  card.querySelector('.bible-copy').click();
  await wait(10);
  if (copied !== null) assert.equal(copied, 'Allahın');
  assert.match(card.querySelector('.bible-copy-note').textContent, /Kopyala/);
  card.querySelector('.vocab-rate[data-rating="1"]').click();
  assert.equal(card.querySelector('.vocab-rate[data-rating="1"]').getAttribute('aria-pressed'), 'true');
  assert.match(card.querySelector('.bible-lookup-note').textContent, /Söz ehtiyatına əlavə olundu: Az/);
  card.querySelector('.bible-lookup-close').click();
  assert.equal(host.querySelector('.bible-lookup'), null);

  // Hold and drag over several words: one card for the selection, with copy.
  const words = [...az.querySelector('.bible-verse').querySelectorAll('.bible-word')];
  await drag(words[0], words[2]);
  assert.equal(host.querySelectorAll('.bible-sel').length, 0, 'the selection clears once the card opens');
  card = host.querySelector('.bible-lookup');
  assert(card, 'a card opens for the selection');
  const phrase = words.slice(0, 3).map(w => w.textContent);
  assert.equal(card.querySelector('h2').textContent, data.books[1].chapters[0].az[0][3].slice(0, data.books[1].chapters[0].az[0][3].indexOf(phrase[2]) + phrase[2].length));
  assert(card.querySelector('.bible-copy'));
  card.querySelector('.bible-copy').click();
  await wait(10);
  if (copied !== null) assert.equal(copied, card.querySelector('h2').textContent);
  card.querySelector('.bible-lookup-close').click();

  // Windows: close, add, switch; one always stays open.
  bar('en').querySelector('.bible-bar-close').click();
  assert.equal(en.hidden, true);
  assert.equal(bar('az').querySelector('.bible-bar-close').hidden, true, 'the last window has no close button');
  assert.deepEqual(JSON.parse(window.localStorage.getItem('soz-toxumasi:bible-windows:v1')), ['az']);
  bar('az').querySelector('.bible-bar-add').click();
  let menu = az.querySelector('.bible-menu');
  assert.deepEqual([...menu.querySelectorAll('.bible-menu-item')].map(b => b.dataset.version), ['en', 'gr']);
  menu.querySelector('[data-version="gr"]').click();
  const gr = pane('gr');
  assert.equal(gr.hidden, false);
  for (let i = 0; i < 100 && !gr.querySelector('.bible-gk'); i++) await wait(20);
  assert.equal(gr.querySelectorAll('.bible-verse').length, data.books[1].chapters[0].en.length);
  assert.match(gr.querySelector('.bible-credit').textContent, /STEP Bible/);
  assert.equal(bar('gr').querySelector('.bible-version').textContent, 'GRK');
  const chip = gr.querySelector('.bible-gk');
  assert.equal(chip.querySelector('.bible-gk-word').textContent, greek.books.eph[0][0][0][0]);
  chip.click();
  card = host.querySelector('.bible-lookup');
  assert.match(card.textContent, /Lüğət forması/);
  assert.match(card.textContent, /Qrammatika/);
  assert(card.querySelector('.bible-copy'));
  assert.match(card.querySelector('.bible-gk-az').textContent, /Azərbaycan hərfləri ilə/);
  card.querySelector('.bible-lookup-close').click();
  // An Azerbaijani word lights up the Greek word it stands for, and the card shows that word.
  const proorisas = greek.books.eph[0][4][0][0];
  const before = [...az.querySelectorAll('.bible-verse')].find(p => p.dataset.from === '5');
  const ahead = [...before.querySelectorAll('.bible-word')].find(w => w.textContent === 'əvvəlcədən');
  ahead.click();
  card = host.querySelector('.bible-lookup');
  for (let i = 0; i < 50 && !card.querySelector('.bible-az-greek .bible-gk-head'); i++) await wait(10);
  assert.equal(card.querySelector('.bible-az-greek .bible-gk-head').textContent, proorisas);
  assert.equal(card.querySelector('.bible-az-greek .bible-gk-az').textContent, 'Oxunuşu: proorisas');
  assert.match(card.querySelector('.bible-az-greek .bible-gk-azmeaning').textContent, /əvvəlcədən təyin etmək/);
  assert.equal(card.querySelectorAll('.vocab-rate').length, 5, 'rating stays');
  assert(card.querySelector('.bible-open-word'), 'the universe button stays');
  const lit = [...gr.querySelectorAll('.bible-linked')].map(n => n.querySelector('.bible-gk-word').textContent);
  assert.deepEqual(lit, [proorisas], 'the Greek window lights up the same word');
  assert.deepEqual([...az.querySelectorAll('.bible-linked')].map(n => n.textContent), ['təyin', 'etdi'], 'and the other Azerbaijani words for it');
  card.querySelector('.bible-lookup-close').click();
  assert.equal(host.querySelectorAll('.bible-linked').length, 0);
  // And the other way: the Greek word lights up all the Azerbaijani words for it.
  [...gr.querySelectorAll('.bible-gk')].find(c => c.querySelector('.bible-gk-word').textContent === proorisas).click();
  for (let i = 0; i < 50 && !az.querySelector('.bible-linked'); i++) await wait(10);
  assert.deepEqual([...az.querySelectorAll('.bible-linked')].map(n => n.textContent), ['əvvəlcədən', 'təyin', 'etdi']);
  host.querySelector('.bible-lookup-close').click();
  // Tapping the version name switches the text in that window.
  bar('gr').querySelector('.bible-version').click();
  menu = gr.querySelector('.bible-menu');
  assert.equal(menu.querySelector('[aria-checked="true"]').dataset.version, 'gr');
  menu.querySelector('[data-version="en"]').click();
  assert.equal(gr.hidden, true);
  assert.equal(en.hidden, false);
  assert.deepEqual(JSON.parse(window.localStorage.getItem('soz-toxumasi:bible-windows:v1')), ['az', 'en']);
  assert.equal([...host.querySelectorAll('.bible-pane:not([hidden])')][1], en, 'in the place of the window it replaced');
  // Choosing a text already open swaps the two windows.
  bar('az').querySelector('.bible-version').click();
  az.querySelector('.bible-menu [data-version="en"]').click();
  assert.deepEqual(JSON.parse(window.localStorage.getItem('soz-toxumasi:bible-windows:v1')), ['en', 'az']);
  bar('az').querySelector('.bible-version').click();
  az.querySelector('.bible-menu [data-version="en"]').click();
  assert.deepEqual(JSON.parse(window.localStorage.getItem('soz-toxumasi:bible-windows:v1')), ['az', 'en']);

  // An English word, tapped or dragged: the Greek behind it.
  const paul = [...en.querySelectorAll('.bible-en-word')].find(w => w.textContent === 'Paul');
  paul.click();
  card = host.querySelector('.bible-lookup');
  for (let i = 0; i < 50 && !card.querySelector('.bible-gk-head'); i++) await wait(10);
  assert.equal(card.querySelector('h2').textContent, 'Paul');
  assert.equal(card.querySelector('.bible-gk-head').textContent, 'Παῦλος');
  for (let i = 0; i < 50 && !az.querySelector('.bible-linked'); i++) await wait(10);
  assert.deepEqual([...az.querySelectorAll('.bible-linked')].map(n => n.textContent), ['Pauldan'], 'the English word lights up the Azerbaijani one');
  card.querySelector('.bible-lookup-close').click();

  // Search in one window's text, then go to a verse.
  bar('en').querySelector('.bible-bar-search').click();
  let search = host.querySelector('.bible-search');
  assert(search, 'the search opens');
  const field = search.querySelector('input');
  field.value = 'predestined';
  fire(search.querySelector('form'), 'submit');
  await wait(10);
  const hits = [...search.querySelectorAll('.bible-search-hit')];
  assert.equal(hits.length, 2);
  assert.equal(hits[0].querySelector('.bible-search-ref').textContent, 'Eph 1:5');
  assert.equal(hits[0].querySelector('mark').textContent, 'predestined');
  hits[1].click();
  assert.equal(host.querySelector('.bible-search'), null);
  field.value = '';
  bar('en').querySelector('.bible-bar-search').click();
  search = host.querySelector('.bible-search');
  assert.equal(search.querySelector('input').value, 'predestined', 'the last search is kept');
  search.querySelector('input').value = 'predestination';
  fire(search.querySelector('form'), 'submit');
  await wait(10);
  assert.match(search.querySelector('.bible-search-count').textContent, /tapılmadı/);
  search.querySelector('input').value = 'Barnabas';
  fire(search.querySelector('form'), 'submit');
  await wait(10);
  [...search.querySelectorAll('.bible-search-hit')][0].click();
  assert.equal(window.location.hash, '#study/bible/gal-2', 'a result in another chapter opens it');

  // His own wording: kept beside the original, which stays unchanged.
  host.querySelector('.bible-pane-az .bible-back-chapter').click();
  assert.equal(window.location.hash, '#study/bible/gal-1');
  bar('az').querySelector('.bible-ref').click();
  picker = host.querySelector('.bible-picker');
  cells()[1].click();
  cells()[0].click();
  picker.querySelector('.bible-picker-go').click();
  assert.equal(window.location.hash, '#study/bible/eph-1');
  const verse = az.querySelector('.bible-verse');
  const original = verse.textContent;
  verse.querySelector('.bible-num').click();
  let box = host.querySelector('.bible-lookup.bible-editor');
  assert(box, 'tapping a verse number opens the wording editor');
  const text = box.querySelector('textarea');
  assert.equal(text.value, data.books[1].chapters[0].az[0][3]);
  let fired = 0;
  window.addEventListener('soz-private-field', () => fired++);
  text.value = text.value.replace('Pauldan', 'Paul');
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

  // The place and the open windows are remembered.
  doc.querySelector('[data-app-tab="home"]').click();
  assert.equal(window.location.hash, '#study');
  tab.click();
  for (let i = 0; i < 20 && window.location.hash === '#study/bible'; i++) await wait(10);
  assert.equal(window.location.hash, '#study/bible/eph-1');
  assert.equal(en.hidden, false);
  assert.equal(pane('gr').hidden, true);
  host.querySelector('.bible-pane-az .bible-back-chapter').click();
  assert.equal(window.location.hash, '#study/bible/gal-6');
  console.log('study-bible: ok');
  process.exit(0);
})().catch(error => { console.error(error); process.exit(1); });
