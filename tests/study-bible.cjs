const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {boot} = require('./galaxy-harness.cjs');

// The text file: Genesis 1-3 and four letters, Azerbaijani words kept exactly as published.
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '../dist/bible-text.json'), 'utf8'));
assert.deepEqual(data.books.map(b => b.id), ['gen', 'gal', 'eph', 'php', 'col']);
assert.deepEqual(data.books.map(b => b.chapters.length), [3, 6, 6, 4, 4]);
const english = data.books.flatMap(b => b.chapters.flatMap(c => c.en));
assert.equal(english.length, 583);
const bookOf = id => data.books.find(b => b.id === id);
const gal = bookOf('gal'), eph = bookOf('eph'), gen = bookOf('gen');
assert.equal(gen.azShort, 'Yar');
assert.equal(gen.chapters[0].az[0][3], 'Başlanğıcda Allah göyləri və yeri yaratdı.');
assert.equal(gen.chapters[0].en[0][3], 'In the beginning God created the heavens and the earth.');
for (const book of data.books) for (const chapter of book.chapters) {
  const covered = side => chapter[side].flatMap(([, from, to]) => Array.from({length: to - from + 1}, (_, i) => from + i));
  assert.deepEqual(covered('az'), covered('en'), book.id + ': both sides cover the same verses');
}
assert.equal(gal.chapters[0].az[0][3], 'Nə insanlardan, nə də insan vasitəsilə, yalnız İsa Məsih və Onu ölülər arasından dirildən Ata Allah vasitəsilə həvari təyin olunan mən Pauldan');
assert.equal(eph.chapters[0].az[6][0], '7–8');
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
  const verse = eph.chapters[0].az[4][3].match(/[\p{L}\p{M}]+(?:[-'’][\p{L}\p{M}]+)*/gu), flat = links.books.eph[0][4];
  const words = JSON.parse(fs.readFileSync(path.join(__dirname, '../dist/bible-greek.json'), 'utf8')).books.eph[0];
  const toPredestined = verse.filter((w, i) => { for (let k = 0; k < flat.length; k += 3) if (flat[k] === i) return words[flat[k + 1]][flat[k + 2]][3] === 'G4309'; return false; });
  assert.deepEqual(toPredestined, ['əvvəlcədən', 'təyin', 'etdi'], 'Eph 1:5: "əvvəlcədən təyin etdi" stands for προορίσας');
  assert.equal(links.renderings.G5485[0][0], 'lütf');
  // The lexicon his own words are linked by: an Azerbaijani form, the original words it usually stands for.
  assert.equal(links.lexicon.Allah[0][0], 'G2316');
  assert(links.lexicon.Allah.some(([key]) => key === 'H0430G'), 'Allah also stands for Elohim');
}

// The Greek file: every BSB verse row has its Greek words, credited to STEP Bible under CC BY 4.0.
const greek = JSON.parse(fs.readFileSync(path.join(__dirname, '../dist/bible-greek.json'), 'utf8'));
const hebrew = JSON.parse(fs.readFileSync(path.join(__dirname, '../dist/bible-hebrew.json'), 'utf8'));
assert.match(greek.source.credit, /STEP Bible/);
assert.match(hebrew.source.credit, /STEP Bible/);
assert.match(hebrew.source.credit, /CC BY 4\.0/);
assert.equal(hebrew.source.dir, 'rtl');
assert.deepEqual(Object.keys(greek.books), ['gal', 'eph', 'php', 'col']);
assert.deepEqual(Object.keys(hebrew.books), ['gen']);
assert.match(greek.source.credit, /CC BY 4\.0/);
assert.equal(greek.source.license, 'https://creativecommons.org/licenses/by/4.0/');
for (const book of data.books) book.chapters.forEach((chapter, c) => {
  const original = (book.id === 'gen' ? hebrew : greek).books[book.id];
  assert.equal(original[c].length, chapter.en.length, book.id + ' ' + (c + 1) + ': one original-language row per English row');
  original[c].forEach((row, r) => {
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
const bereshit = hebrew.books.gen[0][0][0];
assert.deepEqual(bereshit.slice(0, 3).map(x => x.normalize('NFC')), ['בְּרֵאשִׁית'.normalize('NFC'), 'bereshit', 'in beginning']);
assert.deepEqual(bereshit[6], [2], 'בְּרֵאשִׁית points at "beginning"');
assert.equal(hebrew.lemmas[bereshit[3]][0].length > 0, true);
for (const chapter of hebrew.books.gen) for (const row of chapter) for (const word of row) assert(hebrew.lemmas[word[3]], 'every Hebrew word has its dictionary entry');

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
  storage.setItem(helpers.windowsKey, JSON.stringify(['my', 'az', 'en', 'gr']));
  assert.deepEqual(helpers.readWindows(storage), ['my', 'az', 'en', 'gr'], 'his own translation is a window too');
  // His own texts: 'my.' for his translation, 'en.' for his English, kept beside the older notes.
  for (const ref of ['gal-1-1', 'my.gal-1-1', 'en.gen-3-24']) assert(helpers.notePattern.test(ref), ref);
  for (const ref of ['x.gal-1-1', 'my.gal-1', 'my-gal-1-1', 'mine.gal-1-1']) assert(!helpers.notePattern.test(ref), ref);
  assert.equal(helpers.saveNote(storage, 'my.gal-1-1', '  Mən, Paul, həvari  ', '', 200).text, 'Mən, Paul, həvari');
  assert.equal(helpers.saveNote(storage, 'en.gal-1-1', 'Paul, an apostle', 'Paul, an apostle', 300).text, '', 'the BSB wording again is no change');
  const saved = helpers.readNotes(storage);
  assert.equal(saved['gal-1-1'].text, '', 'the older note stays its own');
  assert.equal(saved['my.gal-1-1'].text, 'Mən, Paul, həvari');
}
// Which word of the original each edited word is.
assert.deepEqual(helpers.alignTokens(['In', 'the', 'beginning', 'God'], ['At', 'the', 'start', 'god']), [-1, 1, -1, 3]);
assert.deepEqual(helpers.alignTokens(['a', 'b'], []), []);
// His own words linked to the original by the lexicon; a light verb goes with the word before it.
{
  const original = [['x', '', '', 'G1'], ['y', '', '', 'G2'], ['z', '', '', 'G3']];
  const lexicon = {allah: [['G2', .8]], sevmək: [['G3', .6]], 'təyin etmək': [['G1', .7]]};
  const words = [{key: 'təyin', pair: 'təyin etmək'}, {key: 'etmək', light: true}, {key: 'allah'}, {key: 'və'}, {key: 'sevmək'}];
  assert.deepEqual(helpers.linkOwn(words, original, lexicon), [[0, 0], [1, 0], [2, 1], [4, 2]]);
  assert.deepEqual(helpers.linkOwn([{key: 'və'}], original, lexicon), []);
}
// Hebrew in Azerbaijani letters.
assert.equal(helpers.hebReading('bereshit'), 'bereşit');
assert.equal(helpers.hebReading("'elohim"), 'elohim');
assert.equal(helpers.hebReading('chayyah'), 'xayyah');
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
  assert.equal(window.location.hash, '#study/bible/gen-1', 'the first visit starts at Genesis 1');
  assert.equal($('studyHeading').textContent, 'Müqəddəs Kitab');
  assert.equal(tab.getAttribute('aria-current'), 'page');
  assert.equal(host.querySelector('.bible-tools, .bible-view'), null, 'the old rows above the windows are gone');
  const pane = id => host.querySelector('.bible-pane-' + id);
  const bar = id => pane(id).querySelector('.bible-pane-bar');
  const az = pane('az'), en = pane('en'), my = pane('my');
  const storedWindows = () => JSON.parse(window.localStorage.getItem('soz-toxumasi:bible-windows:v1'));
  // His own translation's window shows once, at the top, and starts blank.
  assert.deepEqual(storedWindows(), ['my', 'az', 'en']);
  assert.equal(host.querySelector('.bible-pane:not([hidden])'), my);
  assert.equal(bar('my').querySelector('.bible-version').textContent, 'MƏNİM');
  assert.equal(my.querySelectorAll('.bible-verse').length, gen.chapters[0].en.length);
  assert.equal(my.querySelectorAll('.bible-empty').length, gen.chapters[0].en.length, 'nothing is written for him');
  assert.match(my.querySelector('.bible-progress').textContent, /hələ boşdur/);
  assert.match(my.querySelector('.bible-credit').textContent, /Mənim tərcüməm|sənin/i);
  assert.equal(az.querySelector('.bible-verse').textContent, '1 ' + gen.chapters[0].az[0][3]);
  // Writing a verse: the editor opens from the blank verse, with the 2008 text and the BSB to read.
  my.querySelector('.bible-empty').click();
  let box = host.querySelector('.bible-lookup.bible-editor');
  assert(box, 'tapping a blank verse opens his editor');
  assert.equal(box.dataset.lang, 'my');
  assert.equal(box.querySelector('textarea').value, '', 'his translation starts blank');
  assert.equal(box.querySelector('.bible-edit-state').dataset.state, 'empty');
  const refs = [...box.querySelectorAll('.bible-edit-ref')].map(f => f.querySelector('figcaption').textContent);
  assert.deepEqual(refs, ['AZE 2008 · yalnız oxumaq üçün', 'BSB']);
  assert.equal(az.querySelector('.bible-verse').classList.contains('bible-editing'), true, 'the verse lights up in each window');
  for (let i = 0; i < 100 && !box.querySelector('.bible-edit-chip'); i++) await wait(20);
  const chips = [...box.querySelectorAll('.bible-edit-chip')];
  assert(chips.length >= 5, 'the Hebrew words of the verse are there to drop in');
  assert.equal(box.querySelector('.bible-edit-chips').dir, 'rtl');
  assert.equal(chips[0].querySelector('.bible-edit-chip-word').textContent.normalize('NFC'), 'בְּרֵאשִׁית'.normalize('NFC'));
  let written = 0;
  window.addEventListener('soz-private-field', () => written++);
  const draft = box.querySelector('textarea');
  draft.value = 'Başlanğıcda Allah göyü və yeri yaratdı.';
  fire(draft, 'input');
  assert.equal(box.querySelector('.bible-edit-state').dataset.state, 'dirty');
  box.querySelector('.bible-edit-next').click();
  assert.equal(written, 1, 'saved with his progress');
  assert.equal(JSON.parse(window.localStorage.getItem('soz-toxumasi:bible-notes:v1'))['my.gen-1-1'].text, 'Başlanğıcda Allah göyü və yeri yaratdı.');
  assert.match(host.querySelector('.bible-toast').textContent, /Saxlanıldı · Yar 1:1/);
  box = host.querySelector('.bible-lookup.bible-editor');
  assert.match(box.querySelector('h2, .bible-lookup-title')?.textContent || box.textContent, /Yar 1:2/, 'the next verse opens');
  box.querySelector('.bible-edit-prev').click();
  box = host.querySelector('.bible-lookup.bible-editor');
  assert.equal(box.querySelector('textarea').value, 'Başlanğıcda Allah göyü və yeri yaratdı.');
  assert.equal(box.querySelector('.bible-edit-state').dataset.state, 'saved');
  box.querySelector('.bible-cancel').click();
  assert.equal(host.querySelector('.bible-editor'), null);
  const mine = my.querySelector('.bible-verse');
  assert.equal(mine.querySelector('.bible-empty'), null);
  assert.equal(mine.textContent, '1 Başlanğıcda Allah göyü və yeri yaratdı.');
  assert.match(my.querySelector('.bible-progress').textContent, /^1 \/ 31 ayə yazılıb/);
  assert.equal(az.querySelector('.bible-verse').textContent, '1 ' + gen.chapters[0].az[0][3], 'the 2008 text is untouched');
  // His words link to the Hebrew and to the other windows.
  const allah = [...mine.querySelectorAll('.bible-my-word')].find(w => w.textContent === 'Allah');
  assert(allah, 'his words can be tapped');
  allah.click();
  let card = host.querySelector('.bible-lookup');
  for (let i = 0; i < 100 && !az.querySelector('.bible-linked'); i++) await wait(20);
  assert.deepEqual([...az.querySelectorAll('.bible-verse')[0].querySelectorAll('.bible-linked')].map(n => n.textContent), ['Allah'], 'the 2008 text lights up the same word');
  assert.deepEqual([...en.querySelectorAll('.bible-verse')[0].querySelectorAll('.bible-linked')].map(n => n.textContent), ['God']);
  card.querySelector('.bible-lookup-close').click();
  // The older windows' checks run without his window.
  bar('my').querySelector('.bible-bar-close').click();
  assert.deepEqual(storedWindows(), ['az', 'en']);
  bar('az').querySelector('.bible-ref').click();
  {
    const picker = host.querySelector('.bible-picker'), cells = () => [...picker.querySelectorAll('.bible-picker-cell')];
    assert.deepEqual(cells().map(c => c.textContent), ['Yar', 'Qal', 'Ef', 'Fil', 'Kol']);
    cells()[1].click();
    cells()[0].click();
    picker.querySelector('.bible-picker-go').click();
  }
  assert.equal(window.location.hash, '#study/bible/gal-1');
  assert.equal(az.querySelectorAll('.bible-verse').length, 24);
  assert.equal(en.querySelectorAll('.bible-verse').length, 24);
  const first = az.querySelector('.bible-verse');
  assert.equal(first.textContent, '1 ' + gal.chapters[0].az[0][3], 'word spans leave the text unchanged');
  assert.match(en.querySelector('.bible-verse').textContent, /^1 Paul, an apostle/);
  assert.match(az.querySelector('.bible-credit').textContent, /Müqəddəs Kitab Sirkəti/);
  assert.match(en.querySelector('.bible-credit').textContent, /Public domain/);

  // Each window's header: version, close, reference, search, add.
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
  assert.deepEqual(cells().map(c => c.textContent), ['Yar', 'Qal', 'Ef', 'Fil', 'Kol']);
  assert.equal(picker.querySelector('.is-current').textContent, 'Qal');
  assert.equal(picker.querySelector('.bible-picker-place').textContent, 'Qal 1 : 1');
  assert.equal(picker.querySelector('.bible-picker-part.is-on').textContent, 'Qal');
  cells()[2].click();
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
  assert.deepEqual(cells().map(c => c.textContent), ['Gen', 'Gal', 'Eph', 'Phil', 'Col'], 'the English window names books in English');
  picker.querySelector('.bible-picker-go').click();
  assert.equal(host.querySelector('.bible-picker'), null);
  assert.equal(window.location.hash, '#study/bible/eph-1');

  // Tapping an Azerbaijani word opens its card, docked under the windows.
  const word = [...az.querySelectorAll('.bible-word')].find(w => w.textContent === 'Allahın');
  word.click();
  card = host.querySelector('.bible-lookup');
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
  assert.equal(card.querySelector('h2').textContent, eph.chapters[0].az[0][3].slice(0, eph.chapters[0].az[0][3].indexOf(phrase[2]) + phrase[2].length));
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
  assert.deepEqual([...menu.querySelectorAll('.bible-menu-item')].map(b => b.dataset.version), ['my', 'en', 'gr']);
  menu.querySelector('[data-version="gr"]').click();
  const gr = pane('gr');
  assert.equal(gr.hidden, false);
  for (let i = 0; i < 100 && !gr.querySelector('.bible-gk'); i++) await wait(20);
  assert.equal(gr.querySelectorAll('.bible-verse').length, eph.chapters[0].en.length);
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

  // His own translation from the 2008 window: the verse number opens his editor, with an older note to copy in.
  host.querySelector('.bible-pane-az .bible-back-chapter').click();
  assert.equal(window.location.hash, '#study/bible/gal-1');
  bar('az').querySelector('.bible-ref').click();
  picker = host.querySelector('.bible-picker');
  cells()[2].click();
  cells()[0].click();
  picker.querySelector('.bible-picker-go').click();
  assert.equal(window.location.hash, '#study/bible/eph-1');
  const older = JSON.parse(window.localStorage.getItem('soz-toxumasi:bible-notes:v1') || '{}');
  older['eph-1-1'] = {text: 'Allahın iradəsi ilə Məsih İsanın həvarisi mən Paul', at: 5};
  window.localStorage.setItem('soz-toxumasi:bible-notes:v1', JSON.stringify(older));
  window.dispatchEvent(new window.Event('soz-library-restored'));
  const verse = az.querySelector('.bible-verse');
  const original = verse.textContent.replace(/Sənin variantın.*$/, '');
  assert(verse.querySelector('.bible-mine'), 'an older note still shows under the 2008 verse');
  verse.querySelector('.bible-num').click();
  box = host.querySelector('.bible-lookup.bible-editor');
  assert.equal(box.dataset.lang, 'my', 'the verse number opens his own translation');
  assert.equal(box.querySelector('textarea').value, '');
  const copy = [...box.querySelectorAll('.bible-edit-ref')].find(f => f.querySelector('figcaption').textContent === 'Köhnə qeydin');
  assert(copy, 'the older note is there to copy in');
  copy.querySelector('button').click();
  assert.equal(box.querySelector('textarea').value, 'Allahın iradəsi ilə Məsih İsanın həvarisi mən Paul');
  let fired = 0;
  window.addEventListener('soz-private-field', () => fired++);
  box.querySelector('.bible-save').click();
  assert.equal(fired, 1);
  assert.equal(JSON.parse(window.localStorage.getItem('soz-toxumasi:bible-notes:v1'))['my.eph-1-1'].text, 'Allahın iradəsi ilə Məsih İsanın həvarisi mən Paul');
  box.querySelector('.bible-lookup-close').click();
  assert.equal(verse.textContent.slice(0, original.length), original, 'the 2008 text is untouched');
  // The older note can still be removed.
  verse.querySelector('.bible-mine').click();
  host.querySelector('.bible-remove').click();
  assert.equal(verse.querySelector('.bible-mine'), null);
  assert.equal(JSON.parse(window.localStorage.getItem('soz-toxumasi:bible-notes:v1'))['eph-1-1'].text, '');

  // His English: the BSB verse edited in place, his new words marked, the BSB one tap away.
  const enVerse = () => en.querySelector('.bible-verse');
  enVerse().querySelector('.bible-num').click();
  box = host.querySelector('.bible-lookup.bible-editor');
  assert.equal(box.dataset.lang, 'en');
  const bsb = eph.chapters[0].en[0][3];
  assert.equal(box.querySelector('textarea').value, bsb);
  assert.equal(box.querySelector('.bible-edit-ref figcaption').textContent, 'BSB orijinalı');
  for (let i = 0; i < 100 && !box.querySelector('.bible-edit-chip'); i++) await wait(20);
  assert.equal(box.querySelector('.bible-edit-chip .bible-edit-chip-word').textContent, 'Παῦλος');
  assert.equal(box.querySelector('.bible-remove').hidden, true, 'nothing to undo yet');
  box.querySelector('textarea').value = bsb.replace('apostle', 'messenger');
  fire(box.querySelector('textarea'), 'input');
  box.querySelector('.bible-save').click();
  assert.equal(JSON.parse(window.localStorage.getItem('soz-toxumasi:bible-notes:v1'))['en.eph-1-1'].text, bsb.replace('apostle', 'messenger'));
  assert(enVerse().classList.contains('bible-edited'));
  assert.deepEqual([...enVerse().querySelectorAll('.bible-changed')].map(w => w.textContent), ['messenger']);
  assert.equal(box.querySelector('.bible-remove').hidden, false);
  box.querySelector('.bible-lookup-close').click();
  // An edited word still finds its Greek word.
  [...enVerse().querySelectorAll('.bible-en-word')].find(w => w.textContent === 'Paul').click();
  card = host.querySelector('.bible-lookup');
  for (let i = 0; i < 50 && !card.querySelector('.bible-gk-head'); i++) await wait(10);
  assert.equal(card.querySelector('.bible-gk-head').textContent, 'Παῦλος');
  card.querySelector('.bible-lookup-close').click();
  // Back to the BSB.
  enVerse().querySelector('.bible-num').click();
  box = host.querySelector('.bible-lookup.bible-editor');
  box.querySelector('.bible-remove').click();
  assert.equal(JSON.parse(window.localStorage.getItem('soz-toxumasi:bible-notes:v1'))['en.eph-1-1'].text, '');
  assert.equal(enVerse().classList.contains('bible-edited'), false);
  assert.equal(enVerse().textContent, '1 ' + bsb);
  box.querySelector('.bible-lookup-close').click();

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
