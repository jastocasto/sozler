/* Müqəddəs Kitab: the owner's own Azerbaijani translation, the 2008 Azerbaijani text, the Berean
   Standard Bible and the original language (Greek for the New Testament, Hebrew for Genesis),
   verse by verse, in up to four windows that scroll together. Each window has its own header:
   which text it shows, close, the place (tap to pick a book, chapter and verse), search and add.
   The 2008 Azerbaijani words are shown exactly as published (CC BY-NC-ND 4.0): each word is wrapped
   in a span only so a tap or a held-and-dragged selection can look it up, and it is never edited.
   The owner's own translation is a separate text he writes verse by verse, starting blank. His
   English starts as the Berean Standard Bible (public domain) and he edits it in place; the
   original stays one tap away in the editor. Both are kept with his other notes and synced. */
(function (root) {
'use strict';

const dataUrl = 'bible-text.json?v=5b9f636cf7ffeef0';
const greekUrl = 'bible-greek.json?v=27f699957f577ddb';
const hebrewUrl = 'bible-hebrew.json?v=8f1246fdee56ad38';
const linksUrl = 'bible-links.json?v=5a093600a2eb0906';
const placeKey = 'soz-toxumasi:bible:v1';
const viewKey = 'soz-toxumasi:bible-view:v1';
const windowsKey = 'soz-toxumasi:bible-windows:v1';
const notesKey = 'soz-toxumasi:bible-notes:v1';
const mineShownKey = 'soz-toxumasi:bible-mine-shown:v1';
const wordPattern = /[\p{L}\p{M}]+(?:[-'’][\p{L}\p{M}]+)*/gu;
const englishPattern = /[A-Za-z]+(?:['’][A-Za-z]+)*/g; // the same split the Greek build uses for links
// A verse's notes: 'gal-1-3' is a note beside the 2008 text (older), 'my.gal-1-3' his own
// Azerbaijani translation of the verse and 'en.gal-1-3' his English wording of it.
const notePattern = /^(?:[a-z]{2}\.)?[a-z]{3}-\d{1,3}-\d{1,3}$/;
const versions = [['my', 'MƏNİM', 'Mənim tərcüməm'], ['az', 'AZE', 'Azərbaycanca (2008)'], ['en', 'BSB', 'English'], ['gr', 'ORİJ', 'Yunanca / İvritcə']];
const versionIds = versions.map(([id]) => id);
const fetchers = {};

function fetchJSON(url) {
  if (!fetchers[url]) fetchers[url] = fetch(url).then(response => {
    if (!response.ok) throw Error('HTTP ' + response.status);
    return response.json();
  }).catch(error => { delete fetchers[url]; throw error; });
  return fetchers[url];
}

function readRoute(key, books) {
  const match = /^([a-z]+)-(\d{1,3})$/.exec(key || '');
  if (!match) return null;
  const book = books.find(b => b.id === match[1]), chapter = Number(match[2]);
  return book && chapter >= 1 && chapter <= book.chapters.length ? {book, chapter} : null;
}

// The older saved choice: which texts show, as {az, en, gr}. Still read, so nothing is lost.
function readView(storage = root.localStorage) {
  const view = {az: true, en: true, gr: false};
  try {
    const saved = JSON.parse(storage.getItem(viewKey));
    if (saved && typeof saved === 'object') for (const [id] of versions) if (typeof saved[id] === 'boolean') view[id] = saved[id];
  } catch {}
  if (!versions.some(([id]) => view[id])) view.az = true;
  return view;
}
// The open windows, top to bottom, as a list such as ['az', 'en']. One to three, each text once.
// With nothing saved under the new key, the older {az, en, gr} choice is carried over.
function readWindows(storage = root.localStorage) {
  try {
    const saved = JSON.parse(storage.getItem(windowsKey));
    if (Array.isArray(saved)) {
      const list = [...new Set(saved.filter(id => versionIds.includes(id)))];
      if (list.length) return list;
    }
  } catch {}
  const view = readView(storage);
  return versionIds.filter(id => view[id]);
}

// The owner's own wording of one verse: {text, at}. An empty text records a removal,
// so a removal on one device wins over an older wording on another.
function checkedNote(value) {
  if (!value || typeof value !== 'object' || typeof value.text !== 'string' || value.text.length > 4000) return null;
  if (!Number.isSafeInteger(value.at) || value.at <= 0) return null;
  return {text: value.text, at: value.at};
}
function readNotes(storage = root.localStorage) {
  const notes = {};
  try {
    const data = JSON.parse(storage.getItem(notesKey));
    if (data && typeof data === 'object' && !Array.isArray(data))
      for (const [ref, value] of Object.entries(data)) { const note = checkedNote(value); if (note && notePattern.test(ref)) notes[ref] = note; }
  } catch {}
  return notes;
}
function saveNote(storage, ref, text, original, now = Date.now()) {
  if (!notePattern.test(ref)) throw Error('Bad verse');
  const notes = readNotes(storage), clean = String(text).replace(/\r\n?/g, '\n').trim().slice(0, 4000);
  const note = {text: clean === String(original).trim() ? '' : clean, at: Math.max(now, (notes[ref]?.at || 0) + 1)};
  notes[ref] = note;
  storage.setItem(notesKey, JSON.stringify(notes));
  return note;
}

// The owner's wording split into pieces, each marked when it is a word the original lacks there.
function diffWords(original, mine) {
  const split = text => text.match(/[\p{L}\p{M}\p{N}]+(?:[-'’][\p{L}\p{M}]+)*|[^\p{L}\p{M}\p{N}]+/gu) || [];
  const isWord = piece => /[\p{L}\p{M}\p{N}]/u.test(piece);
  const lower = piece => piece.toLocaleLowerCase('az');
  const a = split(original).filter(isWord).map(lower), pieces = split(mine);
  const b = pieces.map((piece, i) => [lower(piece), i]).filter(([piece]) => isWord(piece));
  const table = Array.from({length: a.length + 1}, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--)
    table[i][j] = a[i] === b[j][0] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
  const kept = new Set();
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] === b[j][0]) { kept.add(b[j][1]); i++; j++; }
    else if (table[i + 1][j] >= table[i][j + 1]) i++;
    else j++;
  }
  return pieces.map((piece, i) => [piece, isWord(piece) && !kept.has(i)]);
}

// Which word of the original each word of an edited text is: for each of `mine`, the index of the
// same word in `original`, or -1 for a word that is new there. Words are compared in lower case.
function alignTokens(original, mine) {
  const a = original.map(w => w.toLowerCase()), b = mine.map(w => w.toLowerCase());
  const table = Array.from({length: a.length + 1}, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--)
    table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
  const map = new Array(b.length).fill(-1);
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] === b[j]) { map[j] = i; i++; j++; }
    else if (table[i + 1][j] >= table[i][j + 1]) i++;
    else j++;
  }
  return map;
}

// His own Azerbaijani words linked to the words of the original: each word's dictionary form is
// looked up in the links lexicon (which original words that form usually stands for, learnt from
// the 2008 text), and a light verb after a word goes with it. words: [{key, pair, light}], one per
// written word; original: the verse's Greek or Hebrew words. Returns [[wordIndex, originalIndex]].
function linkOwn(words, original, lexicon) {
  const scores = [], n = Math.max(1, words.length), m = Math.max(1, original.length);
  words.forEach((word, i) => {
    if (word.light) return;
    const options = [...(lexicon[word.pair] || []), ...(lexicon[word.key] || [])];
    original.forEach((orig, j) => {
      const hit = options.find(([key]) => key && key === orig[3]);
      if (hit) scores.push({i, j, score: hit[1] + .1 * (1 - Math.abs((i + .5) / n - (j + .5) / m))});
    });
  });
  scores.sort((x, y) => y.score - x.score);
  const taken = new Map(), linked = new Map();
  for (const {i, j} of scores) {
    if (linked.has(i)) continue;
    const others = taken.get(j) || [];
    if (others.length && !others.some(o => Math.abs(o - i) === 1)) continue;
    linked.set(i, j);
    taken.set(j, [...others, i]);
  }
  words.forEach((word, i) => { if (word.light && !linked.has(i) && linked.has(i - 1)) linked.set(i, linked.get(i - 1)); });
  return [...linked].sort((x, y) => x[0] - y[0]);
}

// ---- search: whole words, in one text, across every book ----
const greekLetters = /[Ͱ-Ͽἀ-῿]/u, hebrewLetters = /[\u0590-\u05FF]/u;
function fold(lang, text) {
  if (lang === 'az') return text.toLocaleLowerCase('az');
  if (lang === 'gr') return text.normalize('NFD').replace(/\p{M}/gu, '').replace(/[\u05BE'’ʼ.]/gu, '').toLowerCase().replace(/ς/g, 'σ');
  if (lang === 'my') return text.toLocaleLowerCase('az');
  return text.toLowerCase();
}
const strip = word => word.replace(/^[^\p{L}\p{M}]+|[^\p{L}\p{M}]+$/gu, '');
// The verses whose words hold the query's words, in order, each word whole.
// lang: 'az' or 'en' search the verse text; 'my' his own translation; 'gr' searches the Greek or
// Hebrew words (in their own letters) or their transliteration (in Latin letters).
// textOf(lang, bookId, chapter, enRow), when given, is the text he sees (his own wording).
// Each hit: {book, chapter, row, from, label, hits}.
function searchVerses(lang, query, data, greek, limit = 500, textOf = null) {
  const pattern = lang === 'en' ? englishPattern : wordPattern;
  const latin = lang === 'gr' && !greekLetters.test(query) && !hebrewLetters.test(query);
  const wanted = (query.match(lang === 'gr' ? /[\p{L}\p{M}]+/gu : pattern) || []).map(w => fold(lang, w));
  const found = [];
  if (!wanted.length || !data || (lang === 'gr' && !greek)) return found;
  for (const book of data.books) book.chapters.forEach((chapter, c) => {
    const rows = lang === 'az' ? chapter.az : chapter.en;
    rows.forEach((enRow, r) => {
      const [label, from] = enRow, text = textOf && lang !== 'az' && lang !== 'gr' ? textOf(lang, book.id, c + 1, enRow) : enRow[3];
      if (found.length >= limit) return;
      const words = lang === 'gr'
        ? (greek.books[book.id]?.[c]?.[r] || []).map(w => fold('gr', strip(latin ? w[1] : w[0])))
        : (text.match(pattern) || []).map(w => fold(lang, w));
      const hits = [];
      for (let i = 0; i + wanted.length <= words.length; i++)
        if (wanted.every((w, k) => words[i + k] === w)) for (let k = 0; k < wanted.length; k++) hits.push(i + k);
      if (hits.length) found.push({book: book.id, chapter: c + 1, row: r, from, label, hits});
    });
  });
  return found;
}

// ---- a Greek word read out in Azerbaijani letters ----
// A plain reading of New Testament Greek, spelled the way an Azerbaijani reader would sound it
// out: γ is q (g before e, i, ü), θ is t, χ is x, υ is ü, η and ω are e and o, ου is u, αυ and
// ευ are av and ev, and a rough breathing adds h. It is a guide to saying the word, not a rule.
const greekPairs = [['ου', 'u'], ['αι', 'ay'], ['ει', 'ey'], ['οι', 'oy'], ['υι', 'üy'], ['αυ', 'av'], ['ευ', 'ev'], ['ηυ', 'ev'],
  ['γγ', 'nq'], ['γκ', 'nk'], ['γξ', 'nks'], ['γχ', 'nx']];
const greekSingle = {α: 'a', β: 'b', γ: 'q', δ: 'd', ε: 'e', ζ: 'z', η: 'e', θ: 't', ι: 'i', κ: 'k', λ: 'l', μ: 'm', ν: 'n', ξ: 'ks', ο: 'o',
  π: 'p', ρ: 'r', σ: 's', ς: 's', τ: 't', υ: 'ü', φ: 'f', χ: 'x', ψ: 'ps', ω: 'o'};
function azReading(word) {
  return String(word || '').split(/\s+/).map(part => {
    const plain = part.normalize('NFD');
    const rough = /^[^\p{L}]*\p{L}\p{M}*(?:\p{L}\p{M}*)?/u.exec(plain)?.[0].includes('\u0314');
    const apart = new Set(); // a diaeresis keeps two vowels apart: Μωϋσῆς
    let letters = '';
    for (const ch of plain) {
      if (ch === '\u0308') { apart.add(letters.length - 1); continue; }
      if (/\p{M}/u.test(ch)) continue;
      if (/\p{L}/u.test(ch)) letters += ch.toLowerCase();
    }
    let out = '';
    for (let i = 0; i < letters.length;) {
      const two = letters.slice(i, i + 2), pair = !apart.has(i + 1) && greekPairs.find(([g]) => g === two);
      if (pair) { out += two === 'γγ' && /[εηιυ]/.test(letters[i + 2] || '') ? 'ng' : pair[1]; i += 2; continue; }
      let sound = greekSingle[letters[i]] ?? letters[i];
      if (letters[i] === 'γ' && /[εηιυ]/.test(letters[i + 1] || '')) sound = 'g';
      out += sound;
      i++;
    }
    if (rough && out) out = (out.startsWith('r') ? '' : 'h') + out;
    return /^[^\p{L}]*\p{Lu}/u.test(plain) ? out.charAt(0).toLocaleUpperCase('az') + out.slice(1) : out;
  }).filter(Boolean).join(' ');
}

// A Hebrew word read out in Azerbaijani letters, from the STEP Bible transliteration: sh is ş,
// ch and kh are x, tz is ts, and the marks for the glottal stops are left out.
function hebReading(translit) {
  return String(translit || '').toLowerCase().replace(/[.'’ʼ\/\\-]/g, '').replace(/sh/g, 'ş').replace(/[ck]h/g, 'x')
    .replace(/tz/g, 'ts').replace(/ei/g, 'ey').replace(/ai/g, 'ay').replace(/oi/g, 'oy').replace(/j/g, 'y').replace(/w/g, 'v');
}

function mount({host, model, analyze, study, openWord, navigate, storage = root.localStorage}) {
  const doc = host.ownerDocument, levels = root.SozStudyLibrary?.levels || ['Heç', 'Az', 'Babat', 'Rahat', 'Tam'];
  let data = null, greek = null, links = null, place = null, driver = null, panel = null, overlay = null;
  let marked = [], pendingVerse = 0, pendingFlash = false, frame = 0, press = null, lastTouch = 0, swallowClick = false;
  let windows = readWindows(storage), noteCache = null, editing = null;
  const queries = {}, keyCache = new Map();
  // His own translation's window is shown once, at the top, so he finds it; after that it is his choice.
  try {
    if (!storage.getItem(mineShownKey)) {
      if (!windows.includes('my')) { windows = ['my', ...windows]; storage.setItem(windowsKey, JSON.stringify(windows)); }
      storage.setItem(mineShownKey, '1');
    }
  } catch {}
  const notes = () => noteCache ??= readNotes(storage);
  // The text he sees in his own windows: his translation (blank until he writes it), and his English
  // wording or, where he has not changed a verse, the Berean Standard Bible.
  function textOf(lang, bookId, chapter, enRow) {
    const note = notes()[lang + '.' + bookId + '-' + chapter + '-' + enRow[1]];
    return note?.text || (lang === 'en' ? enRow[3] : '');
  }

  function el(tag, cls, text) {
    const node = doc.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function button(text, cls, action) {
    const node = el('button', cls, text);
    node.type = 'button';
    node.addEventListener('click', action);
    return node;
  }
  function icon(node, path) {
    node.insertAdjacentHTML?.('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + path + '"/></svg>');
    return node;
  }
  function outLink(text, href) {
    const link = el('a', '', text);
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }
  const nameOf = id => versions.find(v => v[0] === id);
  const mineSource = {label: 'MƏNİM', title: 'Mənim tərcüməm',
    credit: 'Sənin öz tərcümən: ayələri oxuduqca özün yazırsan. Səndə və şəxsi kitabxananda saxlanılır.'};
  const isHebrew = () => place?.book.id === 'gen';
  const origCode = () => isHebrew() ? 'he' : 'grc';
  const origName = () => isHebrew() ? 'İvritcə' : 'Yunanca';
  const sourceOf = id => id === 'my' ? mineSource : id === 'gr' ? (isHebrew() ? greek?.hebrew : greek?.source) : data?.sources[id];
  const shortOf = (book, lang) => lang === 'en' || lang === 'gr' ? book.enShort : book.azShort;

  // ---- windows ----
  function makePane(lang, name) {
    const pane = el('section', 'bible-pane bible-pane-' + lang);
    pane.lang = lang === 'gr' ? 'grc' : lang === 'my' ? 'az' : lang;
    pane.setAttribute('aria-label', name);
    const bar = el('div', 'bible-pane-bar');
    bar.lang = 'az';
    const version = button('', 'bible-bar-cell bible-version', () => versionMenu(result));
    version.setAttribute('aria-haspopup', 'menu');
    const label = el('span', 'bible-version-label', nameOf(lang)[1]);
    version.append(label);
    const shut = button('×', 'bible-bar-cell bible-bar-close', () => closeWindow(result));
    shut.setAttribute('aria-label', 'Bu pəncərəni bağla');
    const ref = button('', 'bible-bar-cell bible-ref', () => openPicker(result));
    ref.setAttribute('aria-label', 'Kitab, fəsil və ayə seç');
    const find = icon(button('', 'bible-bar-cell bible-bar-search', () => openSearch(result)), 'M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13Zm4.9 11.4L20 20');
    find.setAttribute('aria-label', 'Bu mətndə axtar');
    const add = button('+', 'bible-bar-cell bible-bar-add', () => addWindow(result));
    add.setAttribute('aria-label', 'Pəncərə əlavə et');
    bar.append(version, shut, ref, find, add);
    const body = el('div', 'bible-body');
    body.tabIndex = 0;
    body.setAttribute('role', 'region');
    body.setAttribute('aria-label', name);
    pane.append(bar, body);
    const result = {pane, label, version, shut, ref, add, body, lang, rows: [], words: [], index: new Map(),
      tops: null, heights: null, max: 0, expect: null,
      selector: {my: '.bible-my-word', az: '.bible-word', en: '.bible-en-word', gr: '.bible-gk'}[lang]};
    for (const type of ['touchstart', 'mousedown', 'wheel', 'keydown'])
      body.addEventListener(type, () => { driver = result; result.expect = null; }, {passive: true});
    body.addEventListener('scroll', () => onScroll(result), {passive: true});
    watchPress(result);
    return result;
  }
  const my = makePane('my', 'Mənim tərcüməm'), az = makePane('az', 'Azərbaycanca mətn (2008)'), en = makePane('en', 'English text'), gr = makePane('gr', 'Orijinal mətn');
  const panes = {my, az, en, gr}, all = [my, az, en, gr];
  const shown = () => windows.map(id => panes[id]);
  const status = el('p', 'study-note bible-status');
  status.setAttribute('role', 'status');
  const paneBox = el('div', 'bible-panes');
  paneBox.append(my.pane, az.pane, en.pane, gr.pane);
  host.replaceChildren(status, paneBox);

  function applyWindows() {
    for (const pane of all) pane.pane.hidden = !windows.includes(pane.lang);
    paneBox.append(...shown().map(p => p.pane));
    for (const pane of shown()) {
      pane.shut.hidden = windows.length === 1;
      pane.add.hidden = windows.length === versions.length;
    }
    host.dataset.panes = String(windows.length);
    if (windows.includes('gr') && place && !gr.rows.length) fillGreek();
    for (const pane of all) pane.tops = null;
  }
  function setWindows(next) {
    const lead = shown().find(p => p.rows.length && next.includes(p.lang)) || shown().find(p => p.rows.length);
    const spot = lead && topRow(lead);
    windows = next;
    try { storage.setItem(windowsKey, JSON.stringify(windows)); } catch {}
    closeLookup();
    closeOverlay();
    applyWindows();
    driver = null;
    if (spot) for (const pane of shown()) followSpot(spot, pane);
    updateRefs();
  }
  function nudge(node) {
    node.classList.add('bible-nudge');
    root.setTimeout(() => node.classList.remove('bible-nudge'), 600);
  }
  function closeWindow(pane) {
    if (windows.length === 1) { nudge(pane.shut); return; }
    setWindows(windows.filter(id => id !== pane.lang));
  }
  function addWindow(pane) {
    const missing = versionIds.filter(id => !windows.includes(id));
    if (!missing.length) return;
    const put = id => { const next = [...windows]; next.splice(next.indexOf(pane.lang) + 1, 0, id); setWindows(next); };
    if (missing.length === 1) { put(missing[0]); return; }
    menu(pane, 'Hansı mətn əlavə olunsun?', missing, put);
  }
  function versionMenu(pane) {
    menu(pane, 'Bu pəncərədə hansı mətn olsun?', versionIds, id => {
      if (id === pane.lang) return;
      const next = [...windows], here = next.indexOf(pane.lang), there = next.indexOf(id);
      if (there >= 0) [next[here], next[there]] = [next[there], next[here]];
      else next[here] = id;
      setWindows(next);
    }, pane.lang);
  }
  function menu(pane, title, ids, pick, current) {
    if (overlay?.pane === pane && overlay.kind === 'menu') { closeOverlay(); return; }
    closeOverlay();
    const box = el('div', 'bible-menu g2-surface');
    box.setAttribute('role', 'menu');
    box.setAttribute('aria-label', title);
    box.append(el('p', 'bible-menu-title', title));
    for (const id of ids) {
      const [, label, name] = nameOf(id), source = sourceOf(id);
      const item = button('', 'bible-menu-item', () => { closeOverlay(); pick(id); });
      item.setAttribute('role', current ? 'menuitemradio' : 'menuitem');
      if (current) item.setAttribute('aria-checked', String(id === current));
      item.dataset.version = id;
      item.append(el('strong', '', source?.label || label), el('span', '', source?.title || name));
      box.append(item);
    }
    pane.pane.append(box);
    overlay = {node: box, pane, kind: 'menu'};
    root.setTimeout(() => box.querySelector('[aria-checked="true"], .bible-menu-item')?.focus?.({preventScroll: true}));
  }
  function closeOverlay() {
    overlay?.node.remove();
    overlay = null;
  }
  doc.addEventListener('click', event => {
    if (overlay?.kind === 'menu' && !overlay.node.contains(event.target) && !event.target.closest?.('.bible-version, .bible-bar-add')) closeOverlay();
  }, true);
  host.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (overlay) closeOverlay();
    else if (panel || lookupSheet) closeLookup();
  });

  // ---- taps ----
  function nearest(verse, x, y, selector) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    let best = null, gap = 22;
    for (const word of verse.querySelectorAll(selector)) for (const r of word.getClientRects?.() || []) {
      const dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom);
      const d = Math.hypot(dx, dy * 2);
      if (d < gap) { gap = d; best = word; }
    }
    return best;
  }
  // A finger rarely lands squarely on a word, so a tap in the gap beside one still opens it.
  function wordAt(pane, x, y, target) {
    const node = (Number.isFinite(x) && doc.elementFromPoint?.(x, y)) || target;
    const hit = node?.closest?.(pane.selector);
    if (hit && pane.body.contains(hit)) return hit;
    const verse = node?.closest?.('.bible-verse');
    return verse && pane.body.contains(verse) && !node.closest('.bible-num, .bible-mine, .bible-empty') ? nearest(verse, x, y, pane.selector) : null;
  }
  for (const pane of all) pane.body.addEventListener('click', event => {
    if (swallowClick) { swallowClick = false; return; }
    if (event.target.closest?.('.bible-lookup, button, a')) return;
    const row = pane.rows.find(r => r.node === event.target.closest?.('.bible-verse'));
    if (pane === az && row && event.target.closest('.bible-mine')) { editVerse(row); return; }
    // A verse number opens the editor: his English in the English window, his own translation elsewhere.
    if (row && event.target.closest('.bible-num, .bible-empty')) { openEditor(pane === en ? 'en' : 'my', pane === az ? enIndexFor(row.from) : row.index); return; }
    const word = wordAt(pane, event.clientX, event.clientY, event.target);
    if (word) choose(pane, [word]);
  });

  // ---- hold and drag to pick words, drawn by the app itself, not the phone's own selection ----
  const holdTime = 380;
  function watchPress(pane) {
    const body = pane.body;
    body.addEventListener('contextmenu', event => { if (event.target.closest?.('.bible-verse')) event.preventDefault(); });
    body.addEventListener('touchstart', event => {
      lastTouch = Date.now();
      cancelPress();
      if (event.touches.length !== 1) return;
      const t = event.touches[0], word = wordAt(pane, t.clientX, t.clientY, event.target);
      if (!word) return;
      pressed(word);
      const held = {pane, x: t.clientX, y: t.clientY, anchor: word, words: [], active: false};
      held.timer = root.setTimeout(() => begin(held), holdTime);
      press = held;
    }, {passive: true});
    body.addEventListener('touchmove', event => {
      lastTouch = Date.now();
      if (!press || press.pane !== pane) return;
      const t = event.touches[0];
      if (!press.active) { if (Math.hypot(t.clientX - press.x, t.clientY - press.y) > 10) cancelPress(); return; }
      if (event.cancelable) event.preventDefault();
      drag(t.clientX, t.clientY, null);
    }, {passive: false});
    body.addEventListener('touchend', event => {
      lastTouch = Date.now();
      if (press?.active && press.pane === pane) { if (event.cancelable) event.preventDefault(); finish(); }
      else cancelPress();
    });
    body.addEventListener('touchcancel', () => { if (press?.active) finish(); else cancelPress(); });
    body.addEventListener('mousedown', event => {
      if (event.button || Date.now() - lastTouch < 800) return;
      const word = wordAt(pane, event.clientX, event.clientY, event.target);
      cancelPress();
      if (word) pressed(word);
      if (word) press = {pane, x: event.clientX, y: event.clientY, anchor: word, words: [], active: false, mouse: true};
    });
  }
  // A short glow where the finger landed, so a tap is seen to have been taken.
  function pressed(word) {
    word.classList.add('bible-pressed');
    root.setTimeout(() => word.classList.remove('bible-pressed'), 260);
  }
  doc.addEventListener('mousemove', event => {
    if (!press?.mouse) return;
    if (!press.active) {
      const moved = Number.isFinite(event.clientX) ? Math.hypot(event.clientX - press.x, event.clientY - press.y) > 5 : event.target !== press.anchor;
      if (!moved) return;
      begin(press);
    }
    event.preventDefault?.();
    drag(event.clientX, event.clientY, event.target);
  });
  doc.addEventListener('mouseup', () => {
    if (!press?.mouse) return;
    if (press.active) { swallowClick = true; root.setTimeout(() => { swallowClick = false; }, 400); finish(); }
    else press = null;
  });
  function begin(held) {
    if (press !== held) return;
    held.active = true;
    closeLookup();
    driver = held.pane;
    try { root.navigator?.vibrate?.(8); } catch {}
    paintRange(held, held.anchor);
  }
  function drag(x, y, target) {
    const pane = press.pane, word = wordAt(pane, x, y, target);
    if (word) paintRange(press, word);
    if (!Number.isFinite(y)) return;
    const box = pane.body.getBoundingClientRect?.();
    if (box && box.height) {
      if (y < box.top + 32) pane.body.scrollTop -= 10;
      else if (y > box.bottom - 32) pane.body.scrollTop += 10;
    }
  }
  function paintRange(held, word) {
    const {pane} = held, a = pane.index.get(held.anchor), b = pane.index.get(word);
    if (a === undefined || b === undefined) return;
    let from = Math.min(a, b), to = Math.max(a, b);
    if (to - from > 39) { if (b > a) to = from + 39; else from = to - 39; }
    for (const node of held.words) node.classList.remove('bible-sel');
    held.words = pane.words.slice(from, to + 1);
    for (const node of held.words) node.classList.add('bible-sel');
  }
  function cancelPress() {
    if (!press) return;
    root.clearTimeout(press.timer);
    for (const node of press.words) node.classList.remove('bible-sel');
    press = null;
  }
  function finish() {
    const held = press;
    press = null;
    root.clearTimeout(held.timer);
    for (const node of held.words) node.classList.remove('bible-sel');
    if (held.words.length) choose(held.pane, held.words);
  }
  // What a tap or a selection opens, by window.
  function choose(pane, words) {
    if (pane === az || pane === my) { if (words.length === 1) lookup(pane, words[0]); else phraseLookup(pane, words); }
    else if (pane === en) englishLookup(words);
    else if (words.length === 1) greekLookup(words[0]);
    else greekPhrase(words);
    if (panel) linkAcross(pane, words, panel.node);
  }

  // The words as they read in the verse, spaces and hyphens included.
  function wordsText(words) {
    let out = '';
    words.forEach((word, i) => {
      if (i) {
        const before = words[i - 1];
        let gap = '', node = before.nextSibling, plain = before.parentNode === word.parentNode;
        while (plain && node && node !== word) {
          if (node.nodeType !== 3) { plain = false; break; }
          gap += node.textContent;
          node = node.nextSibling;
        }
        out += plain && node === word ? gap : ' ';
      }
      out += word.classList.contains('bible-gk') ? word.querySelector('.bible-gk-word').textContent : word.textContent;
    });
    return out.trim();
  }
  async function copy(text, note) {
    let done = false;
    try { await root.navigator.clipboard.writeText(text); done = true; } catch {}
    if (!done) {
      const field = el('textarea', 'bible-copy-field');
      field.value = text;
      field.setAttribute('readonly', '');
      host.append(field);
      field.select?.();
      try { done = doc.execCommand?.('copy') === true; } catch {}
      field.remove();
    }
    note.textContent = done ? 'Kopyalandı: ' + text : 'Kopyalamaq olmadı.';
  }

  function credit(pane, source, book, chapter) {
    const end = el('footer', 'bible-credit');
    const english = pane === en || pane === gr;
    end.append(el('p', '', source.credit));
    if (pane === en && pane.rows.some(r => r.original !== undefined))
      end.append(el('p', 'bible-credit-own', 'Nömrəsi işarəli ayələr sənin redaktəndir; orijinal BSB mətni ayənin nömrəsinə toxunanda görünür.'));
    if (source.source) {
      const links = el('p', 'bible-credit-links');
      links.append(outLink(english ? 'Source ↗' : 'Mənbə ↗', source.source));
      if (source.license) links.append(doc.createTextNode(' · '), outLink((source.licenseName || 'CC BY-NC-ND 4.0') + ' ↗', source.license));
      end.append(links);
    }
    if (chapter < book.chapters.length || data.books.indexOf(book) < data.books.length - 1)
      end.prepend(button(english ? 'Next chapter →' : 'Növbəti fəsil →', 'study-button bible-onward', () => step(1)));
    return end;
  }

  function wrapWords(parent, text, pattern, cls) {
    let last = 0, index = 0;
    for (const match of text.matchAll(pattern)) {
      if (match.index > last) parent.append(doc.createTextNode(text.slice(last, match.index)));
      const word = el('span', cls, match[0]);
      word.dataset.i = String(index++);
      parent.append(word);
      last = match.index + match[0].length;
    }
    if (last < text.length) parent.append(doc.createTextNode(text.slice(last)));
  }

  // One verse of a window. In his English window an edited verse shows his wording, with its
  // number marked and his new words underlined; each word still knows which BSB word it was,
  // so the links to the original keep working.
  function makeVerse(pane, enRow, index, book, chapter) {
    const [label, from, to, text] = enRow;
    const p = el('p', 'bible-verse');
    p.dataset.from = from;
    p.dataset.to = to;
    p.dataset.row = String(index);
    const num = el('span', 'bible-num', label);
    p.append(num, doc.createTextNode(' '));
    const row = {node: p, from, to, label, text, index};
    if (pane === az) wrapWords(p, text, wordPattern, 'bible-word');
    else if (pane === en) {
      const mine = textOf('en', book.id, chapter, enRow);
      wrapWords(p, mine, englishPattern, 'bible-en-word');
      if (mine !== text) {
        const map = alignTokens(text.match(englishPattern) || [], mine.match(englishPattern) || []);
        Object.assign(row, {text: mine, original: text, map, unmap: new Map(map.map((o, i) => [o, i]).filter(([o]) => o >= 0))});
        p.classList.add('bible-edited');
        num.title = 'Sənin redaktən';
        p.querySelectorAll('.bible-en-word').forEach((word, i) => { if (map[i] < 0) word.classList.add('bible-changed'); });
      }
    } else if (pane === my) {
      row.text = textOf('my', book.id, chapter, enRow);
      if (row.text) wrapWords(p, row.text, wordPattern, 'bible-my-word');
      else {
        p.classList.add('bible-blank');
        const empty = el('span', 'bible-empty', 'Yazmaq üçün toxun');
        empty.setAttribute('role', 'button');
        empty.tabIndex = 0;
        empty.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openEditor('my', index); } });
        p.append(empty);
      }
    } else for (const [i, word] of (greek.books[book.id]?.[chapter - 1]?.[index] || []).entries()) {
      const chip = el('span', 'bible-gk');
      chip.dataset.i = String(i);
      const surface = el('span', 'bible-gk-word', word[0]), gloss = el('span', 'bible-gk-gloss', word[2] || ' ');
      gloss.lang = 'en';
      gloss.dir = 'ltr';
      chip.append(surface, gloss);
      p.append(chip, doc.createTextNode(' '));
    }
    return row;
  }

  function fill(pane, rows, book, chapter) {
    const fragment = doc.createDocumentFragment();
    if (pane === gr) {
      const hebrew = book.id === 'gen';
      pane.pane.lang = hebrew ? 'he' : 'grc';
      pane.body.dir = hebrew ? 'rtl' : 'ltr';
    }
    if (chapter > 1 || data.books.indexOf(book) > 0)
      fragment.append(button(pane === en || pane === gr ? '‹ Previous chapter' : '‹ Əvvəlki fəsil', 'bible-back-chapter', () => step(-1)));
    if (pane === my) {
      pane.progress = el('p', 'bible-progress');
      pane.progress.setAttribute('role', 'status');
      fragment.append(pane.progress);
    }
    pane.rows = [];
    rows.forEach((enRow, index) => {
      const row = makeVerse(pane, enRow, index, book, chapter);
      pane.rows.push(row);
      if (pane === az) paintMine(row);
      fragment.append(row.node);
    });
    const source = sourceOf(pane.lang);
    fragment.append(credit(pane, source, book, chapter));
    pane.label.textContent = source.label;
    pane.version.title = source.title;
    pane.body.replaceChildren(fragment);
    reindex(pane);
    pane.expect = null;
    pane.body.scrollTop = 0;
    watchSizes(pane);
    if (pane === my) updateProgress();
  }
  function reindex(pane) {
    pane.words = [...pane.body.querySelectorAll(pane.selector)];
    pane.index = new Map(pane.words.map((w, i) => [w, i]));
    pane.tops = null;
  }
  // Redraw one verse after he saves it, without moving the window.
  function repaintRow(pane, r) {
    const old = pane.rows[r];
    if (!place || !old) return null;
    const content = place.book.chapters[place.chapter - 1];
    const row = makeVerse(pane, (pane === az ? content.az : content.en)[r], r, place.book, place.chapter);
    old.node.replaceWith(row.node);
    pane.rows[r] = row;
    if (pane === az) paintMine(row);
    reindex(pane);
    sizes?.observe(row.node);
    if (pane === my) updateProgress();
    return row;
  }
  function updateProgress() {
    if (!my.progress) return;
    const done = my.rows.filter(r => r.text).length, total = my.rows.length;
    my.progress.textContent = done ? done + ' / ' + total + ' ayə yazılıb' : 'Bu fəsil hələ boşdur: ayənin nömrəsinə və ya boş yerə toxun, yazmağa başla.';
    my.progress.style.setProperty('--done', String(total ? done / total : 0));
    my.progress.classList.toggle('is-started', done > 0);
  }

  function fillGreek() {
    if (!place) return;
    if (greek) { fill(gr, place.book.chapters[place.chapter - 1].en, place.book, place.chapter); return; }
    gr.rows = [];
    const note = el('p', 'study-note', 'Orijinal mətn yüklənir…');
    gr.body.replaceChildren(note);
    loadGreek().then(() => {
      if (!place) return;
      fillGreek();
      host.classList.add('bible-has-greek');
      const lead = shown().find(p => p !== gr && p.rows.length);
      if (lead) follow(lead, gr);
      updateRefs();
    }, () => {
      note.replaceChildren(doc.createTextNode('Orijinal mətn yüklənmədi. '), button('Yenidən cəhd et', 'study-button', fillGreek));
    });
  }
  // The Greek and Hebrew words, and the links from Azerbaijani words to them (those may fail on their own).
  function loadGreek() {
    if (greek) return Promise.resolve(greek);
    const linked = fetchJSON(linksUrl).then(value => { links = value; keyCache.clear(); }, () => {});
    return Promise.all([fetchJSON(greekUrl), fetchJSON(hebrewUrl)]).then(([g, h]) => linked.then(() => {
      greek = {source: g.source, hebrew: h.source, lemmas: {...g.lemmas, ...h.lemmas}, grammar: {...g.grammar, ...h.grammar}, books: {...g.books, ...h.books}};
      if (place) for (const row of my.rows) delete row.own;
      return greek;
    }));
  }

  function render(book, chapter, verse = 0) {
    closeLookup();
    closeOverlay();
    place = {book, chapter};
    const content = book.chapters[chapter - 1];
    fill(my, content.en, book, chapter);
    fill(az, content.az, book, chapter);
    fill(en, content.en, book, chapter);
    if (greek || windows.includes('gr')) fillGreek();
    if (verse > 1) scrollToVerse(verse);
    updateRefs();
    remember();
  }

  // ---- scrolling together ----
  // Each window's verse positions are measured once and kept until something changes their size,
  // so scrolling reads no layout and the windows move together smoothly.
  let sizes = null;
  function watchSizes(pane) {
    if (!root.ResizeObserver) return;
    sizes ??= new root.ResizeObserver(entries => {
      for (const entry of entries) for (const p of all) if (p.body === entry.target || p.body.contains(entry.target)) p.tops = null;
      if (!frame) frame = root.requestAnimationFrame(settle);
    });
    sizes.observe(pane.body);
    for (const row of pane.rows) sizes.observe(row.node);
  }
  function measure(pane) {
    if (pane.tops) return;
    const base = pane.body.firstElementChild?.offsetTop || 0;
    pane.tops = pane.rows.map(r => (r.node.offsetTop || 0) - base);
    pane.heights = pane.rows.map(r => r.node.offsetHeight || 0);
    pane.max = Math.max(0, (pane.body.scrollHeight || 0) - (pane.body.clientHeight || 0));
  }
  // The verse at the top edge of a window, how far down it the edge sits (0 to 1),
  // and how near the window is to its end (0 far, 1 at the end).
  function topRow(pane) {
    if (!pane.rows.length) return null;
    measure(pane);
    const y = pane.body.scrollTop, tops = pane.tops, heights = pane.heights;
    let lo = 0, hi = pane.rows.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (tops[mid] + Math.max(1, heights[mid]) > y) hi = mid; else lo = mid + 1; }
    const row = pane.rows[lo], fraction = Math.max(0, Math.min(1, (y - tops[lo]) / Math.max(1, heights[lo])));
    const view = pane.body.clientHeight || 1, left = pane.max - y;
    return {row, fraction, tail: pane.max > 0 && left < view ? 1 - Math.max(0, left) / view : 0, start: y <= 0};
  }
  function followSpot(spot, to) {
    if (!spot || !to.rows.length) return;
    measure(to);
    const {row, fraction} = spot;
    let first = -1, last = -1;
    for (let i = 0; i < to.rows.length; i++) {
      if (first < 0 && to.rows[i].to >= row.from) first = i;
      if (to.rows[i].from <= row.to) last = i;
    }
    if (first < 0) return;
    if (last < first) last = first;
    const start = to.tops[first], end = to.tops[last] + to.heights[last];
    let y = spot.start ? 0 : start + fraction * (end - start);
    if (spot.tail > 0) y = y + (to.max - y) * spot.tail;
    y = Math.max(0, Math.min(to.max, y));
    if (Math.abs(to.body.scrollTop - y) < 1) return;
    to.expect = Math.round(y);
    to.body.scrollTop = y;
  }
  function follow(from, to) { followSpot(topRow(from), to); }
  function onScroll(pane) {
    if (pane.expect !== null) {
      const near = Math.abs(pane.body.scrollTop - pane.expect) < 2;
      pane.expect = null;
      if (near || driver !== pane) return;
    }
    if (!driver) driver = pane;
    if (driver !== pane) return;
    const spot = topRow(pane);
    for (const other of shown()) if (other !== pane) followSpot(spot, other);
    if (!frame) frame = root.requestAnimationFrame(settle);
  }
  function settle() {
    frame = 0;
    const lead = (driver && shown().includes(driver) && driver) || shown().find(p => p.rows.length);
    if (lead) { const spot = topRow(lead); for (const other of shown()) if (other !== lead) followSpot(spot, other); }
    updateRefs();
    remember();
  }

  function scrollToVerse(verse) {
    driver = null;
    for (const pane of all) {
      const at = pane.rows.findIndex(r => r.from <= verse && verse <= r.to);
      if (at < 0) continue;
      measure(pane);
      pane.expect = Math.round(Math.min(pane.max || Infinity, pane.tops[at]));
      pane.body.scrollTop = pane.tops[at];
    }
  }
  function flash(verse) {
    for (const pane of shown()) {
      const row = pane.rows.find(r => r.from <= verse && verse <= r.to);
      if (!row) continue;
      row.node.classList.remove('bible-flash');
      void row.node.offsetWidth;
      row.node.classList.add('bible-flash');
      root.setTimeout(() => row.node.classList.remove('bible-flash'), 1800);
    }
  }

  function updateRefs() {
    if (!place) return;
    for (const pane of all) {
      const spot = topRow(pane);
      const text = shortOf(place.book, pane.lang) + ' ' + place.chapter + ':' + (spot ? spot.row.from : 1);
      if (pane.ref.textContent !== text) pane.ref.textContent = text;
    }
  }

  function remember() {
    if (!place) return;
    const spot = topRow(shown().find(p => p.rows.length) || az);
    try { storage.setItem(placeKey, JSON.stringify({book: place.book.id, chapter: place.chapter, verse: spot ? spot.row.from : 1})); } catch {}
  }
  function saved() {
    try { const value = JSON.parse(storage.getItem(placeKey)); if (value && typeof value.book === 'string') return value; } catch {}
    return null;
  }

  function go(key) { navigate('bible/' + key, true); }
  function goTo(bookId, chapter, verse = 1, highlight = false) {
    closeOverlay();
    if (place && place.book.id === bookId && place.chapter === chapter) {
      closeLookup();
      scrollToVerse(verse);
      updateRefs();
      remember();
      if (highlight) flash(verse);
      return;
    }
    pendingVerse = verse;
    pendingFlash = highlight;
    go(bookId + '-' + chapter);
  }
  function step(delta) {
    if (!place) return;
    let index = data.books.indexOf(place.book), chapter = place.chapter + delta;
    if (chapter < 1) { index--; if (index < 0) return; chapter = data.books[index].chapters.length; }
    else if (chapter > place.book.chapters.length) { index++; if (index >= data.books.length) return; chapter = 1; }
    go(data.books[index].id + '-' + chapter);
  }

  // ---- book, chapter and verse picker ----
  function openPicker(pane) {
    if (!place) return;
    closeLookup();
    closeOverlay();
    const lang = pane.lang;
    const spot = topRow(pane);
    const pick = {book: place.book, chapter: place.chapter, verse: spot ? spot.row.from : 1, page: 0};
    const box = el('div', 'bible-picker');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Kitab, fəsil və ayə seç');
    box.lang = 'az';
    const head = el('header', 'bible-picker-head');
    const back = button('‹', 'bible-picker-back', () => { if (pick.page) show(pick.page - 1); else closeOverlay(); });
    back.setAttribute('aria-label', 'Geri');
    const title = el('div', 'bible-picker-title');
    const place3 = el('p', 'bible-picker-place');
    const dots = el('div', 'bible-picker-dots');
    const parts = [el('span', 'bible-picker-part'), el('span', 'bible-picker-part'), el('span', 'bible-picker-part')];
    place3.append(parts[0], doc.createTextNode(' '), parts[1], doc.createTextNode(' : '), parts[2]);
    const dotButtons = ['Kitab', 'Fəsil', 'Ayə'].map((name, i) => {
      const dot = button('', 'bible-picker-dot', () => show(i));
      dot.setAttribute('aria-label', name);
      dots.append(dot);
      return dot;
    });
    title.append(place3, dots);
    const goButton = button('Get ›', 'bible-picker-go', () => goTo(pick.book.id, pick.chapter, pick.verse));
    goButton.setAttribute('aria-label', 'Bu yerə get');
    head.append(back, title, goButton);
    const grid = el('div', 'bible-picker-grid');
    box.append(head, grid);
    const versesIn = (book, chapter) => book.chapters[chapter - 1].en.at(-1)[2];
    function cell(text, current, action, cls = '') {
      const node = button(text, 'bible-picker-cell' + cls, action);
      if (current) { node.classList.add('is-current'); node.setAttribute('aria-current', 'true'); }
      return node;
    }
    function show(page) {
      pick.page = page;
      parts[0].textContent = shortOf(pick.book, lang);
      parts[1].textContent = String(pick.chapter);
      parts[2].textContent = String(pick.verse);
      parts.forEach((part, i) => part.classList.toggle('is-on', i === page));
      dotButtons.forEach((dot, i) => dot.setAttribute('aria-pressed', String(i === page)));
      grid.dataset.page = ['books', 'chapters', 'verses'][page];
      const cells = [];
      if (page === 0) for (const book of data.books) {
        const node = cell(shortOf(book, lang), book === pick.book, () => {
          if (book !== pick.book) { pick.book = book; pick.chapter = 1; pick.verse = 1; }
          show(1);
        }, ' bible-pick-book');
        node.title = lang === 'az' ? book.az : book.en;
        cells.push(node);
      }
      else if (page === 1) pick.book.chapters.forEach((_, i) => cells.push(cell(String(i + 1), i + 1 === pick.chapter, () => {
        if (i + 1 !== pick.chapter) { pick.chapter = i + 1; pick.verse = 1; }
        show(2);
      })));
      else for (let v = 1; v <= versesIn(pick.book, pick.chapter); v++)
        cells.push(cell(String(v), v === pick.verse, () => { pick.verse = v; goTo(pick.book.id, pick.chapter, v); }));
      grid.replaceChildren(...cells);
      root.setTimeout(() => grid.querySelector('.is-current')?.focus?.({preventScroll: true}));
    }
    host.append(box);
    overlay = {node: box, pane, kind: 'picker'};
    show(0);
  }

  // ---- search in one text ----
  function openSearch(pane) {
    closeLookup();
    closeOverlay();
    const lang = pane.lang, label = pane.label.textContent || nameOf(lang)[1];
    const box = el('div', 'bible-search');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', label + ' axtarışı');
    box.lang = 'az';
    const head = el('header', 'bible-search-head');
    const back = button('‹', 'bible-picker-back', closeOverlay);
    back.setAttribute('aria-label', 'Bağla');
    const form = el('form', 'bible-search-form');
    const field = el('input', 'bible-search-field');
    field.type = 'search';
    field.enterKeyHint = 'search';
    field.autocomplete = 'off';
    field.spellcheck = false;
    field.lang = lang === 'gr' ? origCode() : lang === 'my' ? 'az' : lang;
    field.placeholder = {my: 'Öz tərcüməndə söz axtar', az: 'AZE mətnində söz axtar', en: 'Search a word in your English', gr: 'Yunanca, İvritcə söz və ya oxunuşu'}[lang];
    field.setAttribute('aria-label', field.placeholder);
    field.value = queries[lang] || '';
    form.append(field);
    head.append(back, form, el('span', 'bible-search-version', label));
    const count = el('p', 'study-note bible-search-count');
    count.setAttribute('role', 'status');
    const list = el('ol', 'bible-search-results');
    box.append(head, count, list);
    let timer = 0;
    const run = () => {
      root.clearTimeout(timer);
      const query = field.value.trim();
      queries[lang] = query;
      if (query.length < 2) { count.textContent = query ? 'Ən azı iki hərf yaz.' : ''; list.replaceChildren(); return; }
      const ready = lang === 'gr' ? loadGreek() : Promise.resolve();
      if (lang === 'gr' && !greek) count.textContent = 'Orijinal mətn yüklənir…';
      ready.then(() => {
        if (overlay?.node !== box || field.value.trim() !== query) return;
        const found = searchVerses(lang, query, data, greek, 500, textOf);
        count.textContent = found.length ? (found.length >= 500 ? '500+ ayə' : found.length + ' ayə') : '"' + query + '" tapılmadı.';
        list.replaceChildren(...found.slice(0, 300).map(hit => result(hit)));
      }, () => { count.textContent = 'Orijinal mətn yüklənmədi.'; });
    };
    function result(hit) {
      const book = data.books.find(b => b.id === hit.book), chapter = book.chapters[hit.chapter - 1];
      const item = el('li');
      const open = button('', 'bible-search-hit', () => goTo(hit.book, hit.chapter, hit.from, true));
      open.append(el('span', 'bible-search-ref', shortOf(book, lang) + ' ' + hit.chapter + ':' + hit.label));
      const line = el('span', 'bible-search-text');
      line.lang = lang === 'gr' ? (hit.book === 'gen' ? 'he' : 'grc') : lang === 'my' ? 'az' : lang;
      line.dir = 'auto';
      const wanted = new Set(hit.hits);
      if (lang === 'gr') {
        greek.books[hit.book][hit.chapter - 1][hit.row].forEach((word, i) => {
          line.append(wanted.has(i) ? el('mark', '', word[0]) : doc.createTextNode(word[0]), doc.createTextNode(' '));
        });
      } else {
        const text = lang === 'az' ? chapter.az[hit.row][3] : textOf(lang, hit.book, hit.chapter, chapter.en[hit.row]);
        let last = 0, i = 0;
        for (const match of text.matchAll(lang === 'en' ? englishPattern : wordPattern)) {
          if (wanted.has(i++)) { line.append(doc.createTextNode(text.slice(last, match.index)), el('mark', '', match[0])); last = match.index + match[0].length; }
        }
        line.append(doc.createTextNode(text.slice(last)));
      }
      open.append(line);
      item.append(open);
      return item;
    }
    field.addEventListener('input', () => { root.clearTimeout(timer); timer = root.setTimeout(run, 220); });
    form.addEventListener('submit', event => { event.preventDefault(); run(); field.blur?.(); });
    host.append(box);
    overlay = {node: box, pane, kind: 'search', run, field};
    if (field.value) run();
    root.setTimeout(() => { if (box.isConnected) field.focus?.({preventScroll: true}); });
  }

  // ---- the card under the verse ----
  let lookupSheet = null;
  function closeLookup() {
    if (editing) { const open = editing; editing = null; open.flush(); } // a change he made is never lost by closing
    if (panel) { panel.node.remove(); panel = null; for (const p of all) p.tops = null; }
    lookupSheet?.remove();
    lookupSheet = null;
    for (const node of marked) node.classList.remove('bible-word-marked', 'bible-linked', 'bible-editing');
    marked = [];
  }
  function mark(nodes, cls = 'bible-word-marked') {
    for (const node of nodes) { node.classList.add(cls); marked.push(node); }
  }
  // A card docked under the windows: the text keeps scrolling above it.
  function openCard(title, pane, near, {lang = 'az', copyText = ''} = {}) {
    closeLookup();
    const box = el('aside', 'bible-lookup g2-surface');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', title);
    box.lang = 'az';
    const head = el('header', 'bible-lookup-head');
    const heading = el('h2', '', title);
    heading.lang = lang;
    const close = button('×', 'bible-lookup-close', closeLookup);
    close.setAttribute('aria-label', 'Bağla');
    head.append(heading);
    const note = el('p', 'study-note bible-copy-note');
    note.setAttribute('role', 'status');
    if (copyText) {
      const copier = icon(button('', 'bible-copy', () => copy(copyText, note)), 'M9 9h10v11H9zM5 15V4h10');
      copier.append(el('span', '', 'Kopyala'));
      copier.setAttribute('aria-label', 'Kopyala: ' + copyText);
      head.append(copier);
    }
    head.append(close);
    box.append(head, note);
    box.classList.add('bible-dock');
    paneBox.after(box);
    panel = {node: box, pane};
    for (const p of all) p.tops = null;
    driver = pane;
    root.setTimeout(() => keepInView(pane, near));
    return box;
  }
  // The windows get shorter when the card docks, so bring the chosen word back into sight.
  function keepInView(pane, node) {
    if (!node?.isConnected) return;
    const body = pane.body, r = node.getBoundingClientRect?.(), b = body.getBoundingClientRect?.();
    if (!r || !b || !b.height) return;
    if (r.bottom > b.bottom - 8 || r.top < b.top) { driver = pane; pane.expect = null; body.scrollTop += r.top - b.top - Math.min(48, b.height / 3); }
  }

  // ---- the same Greek word in every window ----
  // An Azerbaijani word's links: [[enRow, greekIndex], ...] for the words picked in one AZE row.
  function linksOfAz(row, picked) {
    const flat = links?.books?.[place.book.id]?.[place.chapter - 1]?.[az.rows.indexOf(row)] || [], out = [];
    for (let k = 0; k < flat.length; k += 3) if (picked.has(flat[k]) && !out.some(([e, j]) => e === flat[k + 1] && j === flat[k + 2])) out.push([flat[k + 1], flat[k + 2]]);
    return out;
  }
  // His own words' links, worked out in the app from the links lexicon (see linkOwn).
  const LIGHT = new Set(['etmək', 'olmaq', 'eləmək', 'olunmaq', 'edilmək', 'etdirmək', 'qılmaq']);
  function ownKey(token) {
    if (keyCache.has(token)) return keyCache.get(token);
    const lexicon = links?.lexicon || {}, low = token.toLocaleLowerCase('az'), found = candidates(token);
    let key = found?.node?.w || '';
    if (!lexicon[key]) {
      if (lexicon[low]) key = low;
      else for (let n = low.length - 1; n >= 3; n--) if (lexicon[low.slice(0, n)]) { key = low.slice(0, n); break; }
    }
    const info = {key, light: LIGHT.has(found?.node?.w), verb: found?.node?.pos === 'verb'};
    keyCache.set(token, info);
    return info;
  }
  function ownLinks(row) {
    if (!row.own) {
      const words = (row.text.match(wordPattern) || []).map(ownKey);
      const items = words.map((w, i) => ({...w, pair: !w.verb && words[i + 1]?.light ? w.key + ' +' : ''}));
      row.own = linkOwn(items, greek?.books[place.book.id]?.[place.chapter - 1]?.[row.index] || [], links?.lexicon || {});
    }
    return row.own;
  }
  function linksOfMy(row, picked) {
    const out = [];
    for (const [i, j] of ownLinks(row)) if (picked.has(i) && !out.some(([, k]) => k === j)) out.push([row.index, j]);
    return out;
  }
  const linksOf = (pane, row, picked) => pane === my ? linksOfMy(row, picked) : linksOfAz(row, picked);
  function myWordsFor(targets) {
    const found = [];
    for (const [e, j] of targets) {
      const row = my.rows[e];
      if (!row?.text) continue;
      for (const [i, k] of ownLinks(row)) if (k === j) found.push(row.node.querySelector('.bible-my-word[data-i="' + i + '"]'));
    }
    return found;
  }
  // The Azerbaijani words that stand for these Greek words.
  function azWordsFor(targets) {
    const found = [], rows = links?.books?.[place.book.id]?.[place.chapter - 1] || [];
    rows.forEach((flat, r) => {
      const row = az.rows[r];
      if (!row) return;
      for (let k = 0; k < flat.length; k += 3) if (targets.some(([e, j]) => e === flat[k + 1] && j === flat[k + 2])) {
        const node = row.node.querySelector('.bible-word[data-i="' + flat[k] + '"]');
        if (node) found.push(node);
      }
    });
    return found;
  }
  // Light up, in every open window, the words that translate the same Greek words.
  function markAcross(from, targets) {
    if (!targets.length) return;
    const others = [];
    for (const [e, j] of targets) {
      const word = greek.books[place.book.id][place.chapter - 1][e]?.[j];
      if (!word) continue;
      const row = en.rows[e];
      if (row) for (const i of word[6]) {
        const at = row.unmap ? row.unmap.get(i) : i;
        if (at !== undefined) others.push(row.node.querySelector('.bible-en-word[data-i="' + at + '"]'));
      }
      others.push(gr.rows[e]?.node.querySelector('.bible-gk[data-i="' + j + '"]'));
    }
    others.push(...azWordsFor(targets), ...myWordsFor(targets)); // in the picked window too: "təyin" lights up "əvvəlcədən ... etdi"
    mark(others.filter(node => node && !node.classList.contains('bible-word-marked')), 'bible-linked');
  }
  // English words he picked, as positions in the BSB verse (his edits keep the words he left alone).
  function originalPicks(row, words) {
    const out = new Set();
    for (const word of words) { const i = Number(word.dataset.i), at = row?.map ? row.map[i] : i; if (at >= 0) out.add(at); }
    return out;
  }
  // For a word picked in any window: which Greek words it stands for, once the Greek has loaded.
  function linkAcross(pane, words, box) {
    loadGreek().then(() => {
      if (!box.isConnected || !place) return;
      let targets = [];
      if (pane === gr) targets = words.map(chip => [gr.rows[Number(chip.closest('.bible-verse').dataset.row)].index, Number(chip.dataset.i)]);
      else if (pane === en) {
        const verse = words[0].closest('.bible-verse'), e = Number(verse.dataset.row);
        const picked = originalPicks(en.rows[e], words.filter(w => w.closest('.bible-verse') === verse));
        (greek.books[place.book.id][place.chapter - 1][e] || []).forEach((w, j) => { if (w[6].some(i => picked.has(i))) targets.push([e, j]); });
      } else {
        const verse = words[0].closest('.bible-verse'), row = pane.rows[Number(verse.dataset.row)];
        targets = row ? linksOf(pane, row, new Set(words.filter(w => w.closest('.bible-verse') === verse).map(w => Number(w.dataset.i)))) : [];
      }
      markAcross(pane, targets);
    }, () => {});
  }
  // The wording editor is bigger, so it rises from the bottom instead.
  function openSheet(title) {
    closeLookup();
    const box = el('aside', 'bible-lookup bible-sheet g2-surface');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', title);
    const head = el('header', 'bible-lookup-head');
    const close = button('×', 'bible-lookup-close', closeLookup);
    close.setAttribute('aria-label', 'Bağla');
    head.append(el('h2', '', title), close);
    box.append(head);
    host.append(box);
    lookupSheet = box;
    return box;
  }
  const enIndexFor = verse => place.book.chapters[place.chapter - 1].en.findIndex(r => r[1] <= verse && verse <= r[2]);
  // The button under a card that opens his translation of the verse.
  function writeButton(pane, row) {
    const e = pane === az ? enIndexFor(row.from) : row.index;
    const label = pane === my && row.text ? 'Bu ayəni dəyiş' : 'Öz tərcüməndə yaz';
    return button(label, 'study-button bible-mine-open', () => openEditor('my', e));
  }

  function candidates(text) {
    const lower = text.toLocaleLowerCase('az');
    const found = [];
    for (const spelling of new Set([text, lower])) {
      const direct = model.resolveWord?.(spelling);
      if (direct) found.push({node: direct});
      for (const entry of analyze?.(spelling) || []) if (entry.node) found.push(entry);
    }
    return found.find(e => !e.loose) || found[0] || null;
  }
  // A dictionary expression of two words or more, such as "satın almaq", in any of its forms.
  function phraseEntry(text) {
    const span = text.toLocaleLowerCase('az').replace(/\s+/g, ' ').trim();
    if (!span.includes(' ')) return null;
    const exact = model.byWord?.get?.(span);
    if (exact) return {node: exact};
    const direct = model.resolveWord?.(span);
    if (direct?.w?.includes(' ')) return {node: direct};
    const form = (analyze?.(span) || []).find(f => !f.loose && f.node?.w?.includes(' '));
    return form ? {node: form.node, english: form.english} : null;
  }
  // Paint a word's English (first, as a reader wants it) and Azerbaijani meaning once it has loaded.
  function meaningOf(found, target, {short = false} = {}) {
    const word = found.node;
    const paint = () => {
      target.replaceChildren();
      const english = (!found.loose && found.english) || word.en;
      if (english) { const p = el(short ? 'span' : 'p', 'bible-lookup-en', short ? english.split(';')[0] : english); p.lang = 'en'; target.append(p); }
      if (word.az && !short) target.append(el('p', 'bible-lookup-az', word.az));
      if (!english && (short || !word.az)) target.append(el(short ? 'span' : 'p', 'study-note', 'İzah hələ yoxdur.'));
    };
    if (!model.primaryReady || model.primaryReady(word)) paint();
    else {
      target.textContent = '…';
      Promise.resolve(model.ensurePrimary(word)).then(() => { if (target.isConnected) paint(); }, () => { if (target.isConnected) target.textContent = 'İzah yüklənmədi.'; });
    }
  }
  // Rate a word or expression straight from the Bible: the rating puts it in that study deck.
  function studyTools(word, body) {
    const ask = el('p', 'bible-deck-ask', 'Söz ehtiyatına əlavə et: nə qədər bilirsən?');
    const ratings = el('div', 'vocab-ratings bible-ratings');
    ratings.setAttribute('role', 'group');
    ratings.setAttribute('aria-label', 'Söz ehtiyatına əlavə et: nə qədər bilirsən?');
    const current = study?.word?.(word.w)?.rating;
    const note = el('p', 'study-note bible-lookup-note');
    note.setAttribute('role', 'status');
    if (Number.isInteger(current)) note.textContent = 'Söz ehtiyatında: ' + levels[current];
    levels.forEach((label, level) => {
      const rate = button(label, 'vocab-rate', () => {
        try { study.rateWord(word.w, level); } catch { note.textContent = 'Saxlamaq olmadı.'; return; }
        for (const b of ratings.children) b.setAttribute('aria-pressed', String(b === rate));
        note.replaceChildren(doc.createTextNode('Söz ehtiyatına əlavə olundu: ' + label + ' · '), button('Bu dəstəni aç', 'bible-deck-link', () => navigate('vocab/list/' + level)));
      });
      rate.dataset.rating = String(level);
      rate.setAttribute('aria-pressed', String(current === level));
      ratings.append(rate);
    });
    body.append(ask, ratings, note);
  }
  function universeButton(word) {
    return button(word.w + ' · Kainatda aç ↗', 'study-button bible-open-word', () => openWord(word.w));
  }

  function lookup(pane, span) {
    const text = span.textContent, row = pane.rows.find(r => r.node === span.closest('.bible-verse'));
    const box = openCard(text, pane, span, {copyText: text});
    mark([span]);
    const found = candidates(text);
    if (!found) {
      box.append(el('p', 'study-note', 'Bu söz Sözlərdə tapılmadı.'), azGreek(pane, [span]));
      if (row) box.append(writeButton(pane, row));
      return;
    }
    wordCard(found, text, box, row, [span], pane);
  }
  function wordCard(found, text, box, row, words, pane = az) {
    const word = found.node, body = el('div', 'bible-lookup-body');
    if (word.w !== text && word.w !== text.toLocaleLowerCase('az')) body.append(el('p', 'bible-lookup-lemma', word.w));
    const meaning = el('div', 'bible-lookup-meaning');
    body.append(meaning);
    meaningOf(found, meaning);
    if (words) body.append(azGreek(pane, words));
    studyTools(word, body);
    const actions = el('div', 'bible-lookup-actions');
    actions.append(universeButton(word));
    if (row) actions.append(writeButton(pane, row));
    body.append(actions);
    box.append(body);
  }

  function phraseLookup(pane, words) {
    const row = pane.rows.find(r => r.node === words[0].closest('.bible-verse'));
    const text = wordsText(words);
    const box = openCard(text, pane, words.at(-1), {copyText: text});
    mark(words);
    // The whole selection as one expression of the dictionary: a full card, with rating.
    const whole = phraseEntry(words.map(w => w.textContent).join(' '));
    if (whole) { wordCard(whole, text, box, row, words, pane); return; }
    // Otherwise, any expressions inside it first, then each word.
    const list = el('ul', 'bible-phrase');
    const parts = words.slice(0, 16).map(w => w.textContent);
    for (let i = 0; i < parts.length - 1; i++) for (let end = Math.min(i + 5, parts.length); end > i + 1; end--) {
      const inner = phraseEntry(parts.slice(i, end).join(' '));
      if (!inner) continue;
      const item = el('li', 'bible-phrase-expression');
      const inside = words.slice(i, end);
      const open = button(parts.slice(i, end).join(' '), 'bible-phrase-word', () => choose(pane, inside));
      const meaning = el('span', 'bible-phrase-meaning');
      meaningOf(inner, meaning, {short: true});
      item.append(open, meaning);
      list.append(item);
      i = end - 1;
      break;
    }
    for (const span of words.slice(0, 16)) {
      const item = el('li'), open = button(span.textContent, 'bible-phrase-word', () => choose(pane, [span]));
      const meaning = el('span', 'bible-phrase-meaning'), found = candidates(span.textContent);
      if (found) meaningOf(found, meaning, {short: true});
      else meaning.append(el('span', 'study-note', '—'));
      item.append(open, meaning);
      list.append(item);
    }
    box.append(list, el('p', 'study-note', 'Bir sözə toxun: tam izahı, Kainat düyməsi və reytinq açılsın.'), azGreek(pane, words));
    if (row) box.append(writeButton(pane, row));
  }

  // ---- Greek ----
  // On an Azerbaijani card: the Greek word behind the picked words, how to say it in
  // Azerbaijani letters, and what it means in Azerbaijani (the links are approximate).
  function azGreek(pane, words) {
    const box = el('div', 'bible-az-greek');
    box.append(el('p', 'study-note', 'Orijinal söz axtarılır…'));
    loadGreek().then(() => {
      if (!box.isConnected && !box.parentNode) return;
      box.replaceChildren();
      const verse = words[0].closest('.bible-verse'), row = pane.rows[Number(verse?.dataset.row)];
      const targets = row ? linksOf(pane, row, new Set(words.filter(w => w.closest('.bible-verse') === verse).map(w => Number(w.dataset.i)))) : [];
      if (!targets.length) { box.append(el('p', 'study-note', 'Bu sözün ' + origName().toLocaleLowerCase('az').replace(/c[aə]$/, '') + ' qarşılığı tapılmadı (bağlantılar təxminidir).')); return; }
      box.append(el('p', 'bible-deck-ask', origName() + ' (təxmini):'));
      for (const [e, j] of targets.slice(0, 3)) {
        const word = greek.books[place.book.id][place.chapter - 1][e]?.[j];
        if (!word) continue;
        const lemma = greek.lemmas[word[3]], head = el('p', 'bible-gk-head', bare(word[0]));
        head.lang = origCode();
        box.append(head);
        gkLine(box, 'Oxunuşu:', readingOf(word), 'bible-gk-az', 'az');
        gkLine(box, 'Azərbaycanca mənası:', azRenderings(word[3]) || words.map(w => w.textContent).join(' '), 'bible-gk-azmeaning', 'az');
        if (lemma) gkLine(box, 'Lüğət forması:', lemma[0] + ' (' + lemmaReading(word, lemma) + ') — ' + lemma[2], 'bible-gk-lemma', 'en');
      }
    }, () => { box.replaceChildren(el('p', 'study-note', 'Orijinal sözlər yüklənmədi.')); });
    return box;
  }
  const hebrewKey = word => /^H/.test(word[3] || '');
  // How to say a word of the original in Azerbaijani letters.
  const readingOf = word => hebrewKey(word) ? hebReading(word[1]) : azReading(bare(word[0]));
  const lemmaReading = (word, lemma) => hebrewKey(word) ? hebReading(lemma[1]) : azReading(lemma[0]);
  function greekWord(chip) {
    const verse = chip.closest('.bible-verse'), row = gr.rows[Number(verse.dataset.row)];
    return {row, word: greek.books[place.book.id][place.chapter - 1][row.index][Number(chip.dataset.i)]};
  }
  function gkLine(body, label, value, cls, lang) {
    const p = el('p', 'bible-gk-line' + (cls ? ' ' + cls : ''));
    p.append(el('span', 'bible-gk-label', label + ' '));
    const v = el('span', '', value);
    if (lang) v.lang = lang;
    p.append(v);
    body.append(p);
  }
  const bare = word => word.replace(/[.,;:·’'"᾽׃]+$/u, '');
  // How the 2008 text puts this word of the original in Azerbaijani, most often first.
  const azRenderings = key => (links?.renderings?.[key] || []).map(([text]) => text).slice(0, 3).join(' · ');
  function greekDetails(word, body, linkedText) {
    const [, translit, literal, key, code, meaning] = word;
    const lemma = greek.lemmas[key];
    const line = (label, value, cls, lang) => gkLine(body, label, value, cls, lang);
    if (translit) line('Oxunuşu:', translit, 'bible-gk-translit', hebrewKey(word) ? 'he-Latn' : 'el-Latn');
    line('Azərbaycan hərfləri ilə:', readingOf(word), 'bible-gk-az', 'az');
    if (azRenderings(key)) line('Azərbaycanca:', azRenderings(key) + ' (təxmini)', 'bible-gk-azmeaning', 'az');
    line('Hərfi:', literal.replace(/[.,;:]+$/, ''), 'bible-lookup-en', 'en');
    if (lemma) line('Lüğət forması:', lemma[0] + ' (' + lemma[1].replace(/\./g, '') + ') — ' + lemma[2], '', 'en');
    if (meaning) line('Bu yerdə:', meaning, '', 'en');
    line('Qrammatika:', code.split(' + ').map(c => greek.grammar[c] || c).join(' + '), '', 'en');
    if (linkedText !== undefined) line('BSB-də:', linkedText ? linkedText + ' (təxmini)' : 'uyğun söz tapılmadı (təxmini)', '', 'en');
    if (lemma?.[3]) { const d = el('p', 'bible-gk-def', lemma[3]); d.lang = 'en'; body.append(d); }
    if (key) body.append(el('p', 'study-note bible-gk-strong', 'Strong ' + key));
  }
  function greekLookup(chip) {
    const {row, word} = greekWord(chip);
    const surface = bare(word[0]);
    const box = openCard(surface, gr, chip, {lang: origCode(), copyText: surface});
    mark([chip]);
    const english = en.rows[row.index];
    const linked = english ? word[6].map(i => english.unmap ? english.unmap.get(i) : i).filter(i => i !== undefined)
      .map(i => english.node.querySelector('.bible-en-word[data-i="' + i + '"]')).filter(Boolean) : [];
    mark(linked, 'bible-linked');
    const body = el('div', 'bible-lookup-body');
    greekDetails(word, body, linked.map(n => n.textContent).join(' '));
    body.append(writeButton(gr, row));
    box.append(body);
  }
  function greekPhrase(chips) {
    const text = wordsText(chips);
    const box = openCard(text, gr, chips.at(-1), {lang: origCode(), copyText: text});
    mark(chips);
    const list = el('ul', 'bible-phrase');
    for (const chip of chips.slice(0, 16)) {
      const {word} = greekWord(chip), lemma = greek.lemmas[word[3]];
      const item = el('li'), open = button(word[0], 'bible-phrase-word', () => choose(gr, [chip]));
      open.lang = origCode();
      const meaning = el('span', 'bible-phrase-meaning', word[2] + (lemma ? ' · ' + lemma[0] : ''));
      meaning.lang = 'en';
      item.append(open, meaning);
      list.append(item);
    }
    box.append(list, el('p', 'study-note', 'Bir sözə toxun, tam izahı açılsın.'));
  }
  // English words: the Greek behind them (the links are approximate).
  function englishLookup(words) {
    const text = wordsText(words);
    const box = openCard(text, en, words.at(-1), {lang: 'en', copyText: text});
    mark(words);
    const body = el('div', 'bible-lookup-body');
    box.append(body);
    const wait = el('p', 'study-note', 'Orijinal sözlər yüklənir…');
    const verse = words[0].closest('.bible-verse'), row = en.rows[Number(verse.dataset.row)];
    const edit = button('Bu ayəni redaktə et', 'study-button bible-mine-open', () => openEditor('en', row.index));
    edit.lang = 'az';
    body.append(wait);
    box.append(edit);
    loadGreek().then(() => {
      if (!body.isConnected) return;
      wait.remove();
      const picked = originalPicks(row, words.filter(w => w.closest('.bible-verse') === verse));
      const behind = (greek.books[place.book.id][place.chapter - 1][row.index] || []).filter(w => w[6].some(i => picked.has(i)));
      if (!behind.length) {
        body.append(el('p', 'study-note', row.map && !picked.size ? 'Bu söz sənin əlavəndir: BSB-də yoxdur.' : 'Bu sözün arxasındakı orijinal söz tapılmadı. Bağlantılar təxminidir.'));
        return;
      }
      body.append(el('p', 'bible-deck-ask', origName() + ' (təxmini):'));
      if (behind.length === 1) {
        const word = behind[0], name = el('p', 'bible-gk-head', word[0]);
        name.lang = origCode();
        body.append(name);
        greekDetails(word, body);
        return;
      }
      const list = el('ul', 'bible-phrase');
      for (const word of behind.slice(0, 12)) {
        const lemma = greek.lemmas[word[3]];
        const item = el('li'), name = el('span', 'bible-phrase-word', word[0]);
        name.lang = origCode();
        const meaning = el('span', 'bible-phrase-meaning', word[2] + (lemma ? ' · ' + lemma[0] + ' (' + lemma[1] + ')' : ''));
        meaning.lang = 'en';
        item.append(name, meaning);
        list.append(item);
      }
      body.append(list);
    }, () => { wait.textContent = 'Orijinal sözlər yüklənmədi.'; });
  }

  // ---- the owner's own wording, kept beside the published text ----
  const refOf = row => place.book.id + '-' + place.chapter + '-' + row.from;
  function paintMine(row) {
    row.node.querySelector('.bible-mine')?.remove();
    const note = notes()[refOf(row)];
    if (!note?.text) return;
    const mine = el('span', 'bible-mine');
    mine.setAttribute('role', 'button');
    mine.tabIndex = 0;
    mine.title = 'Dəyişmək üçün toxun';
    mine.append(el('span', 'bible-mine-label', 'Sənin variantın'));
    for (const [piece, changed] of diffWords(row.text, note.text)) mine.append(changed ? el('mark', 'bible-mine-new', piece) : doc.createTextNode(piece));
    mine.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); editVerse(row); } });
    row.node.append(mine);
  }
  function editVerse(row) {
    const ref = refOf(row), current = notes()[ref];
    const box = openSheet(place.book.azShort + ' ' + place.chapter + ':' + row.label + ' · Sənin variantın');
    box.classList.add('bible-editor');
    mark([row.node], 'bible-linked');
    box.append(el('p', 'study-note', 'Orijinal mətn olduğu kimi qalır. Bu, yalnız sənin qeydindir və irəliləyişinlə birlikdə saxlanılır.'));
    const original = el('blockquote', 'bible-original', row.text);
    const field = el('textarea', 'bible-edit');
    field.value = current?.text || row.text;
    field.rows = 5;
    field.setAttribute('aria-label', 'Öz variantın');
    field.spellcheck = false;
    const actions = el('div', 'bible-lookup-actions');
    const done = () => {
      noteCache = null;
      paintMine(row);
      az.tops = null;
      root.dispatchEvent?.(new root.Event('soz-private-field'));
      closeLookup();
    };
    actions.append(button('Saxla', 'study-button bible-save', () => { try { saveNote(storage, ref, field.value, row.text); } catch {} done(); }));
    if (current?.text) actions.append(button('Sil', 'study-button bible-remove', () => { try { saveNote(storage, ref, '', row.text); } catch {} done(); }));
    actions.append(button('Ləğv et', 'study-button bible-cancel', closeLookup));
    box.append(original, field, actions);
    root.setTimeout(() => { if (box.isConnected) field.focus({preventScroll: true}); });
  }
  // ---- his own translation and his English, verse by verse ----
  function toast(text, tone = '') {
    let node = host.querySelector(':scope > .bible-toast');
    if (!node) {
      node = el('p', 'bible-toast g2-surface');
      node.setAttribute('role', 'status');
      node.setAttribute('aria-live', 'polite');
      host.append(node);
    }
    node.textContent = text;
    node.dataset.tone = tone;
    node.classList.remove('is-on');
    void node.offsetWidth;
    node.classList.add('is-on');
    root.clearTimeout(node.timer);
    node.timer = root.setTimeout(() => node.classList.remove('is-on'), 2400);
  }
  const clock = at => { const d = new Date(at); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const plainGloss = text => String(text || '').replace(/<[^>]*>|[\[\]]/g, '').replace(/[.,;:]+$/, '').trim();
  function insertAt(field, text) {
    const value = field.value, start = field.selectionStart ?? value.length, end = field.selectionEnd ?? start;
    const before = value.slice(0, start), after = value.slice(end);
    const piece = (before && !/\s$/.test(before) ? ' ' : '') + text + (after && !/^[\s.,;:!?]/.test(after) ? ' ' : '');
    field.value = before + piece + after;
    const at = before.length + piece.length;
    field.setSelectionRange?.(at, at);
    field.dispatchEvent(new root.Event('input'));
    field.focus?.({preventScroll: true});
  }
  // The editor for one verse of his translation ('my') or his English ('en'). It rises from the
  // bottom with the verse lit up above it; the original-language words sit under the field, each
  // ready to drop in, with the 2008 text and the BSB beside them to read. Leaving the editor in any
  // way saves what he wrote, except "Ləğv et", which drops the change.
  function openEditor(lang, e) {
    if (!place || e < 0) return;
    const book = place.book, chapter = place.chapter, content = book.chapters[chapter - 1], enRow = content.en[e];
    if (!enRow) return;
    const [label, from] = enRow, ref = book.id + '-' + chapter + '-' + from, key = lang + '.' + ref;
    const original = lang === 'en' ? enRow[3] : '';
    const where = (lang === 'en' ? book.enShort : book.azShort) + ' ' + chapter + ':' + label;
    const box = openSheet(where + ' · ' + (lang === 'en' ? 'Sənin English mətnin' : 'Mənim tərcüməm'));
    box.classList.add('bible-editor');
    box.dataset.lang = lang;
    box.lang = 'az';
    driver = null;
    scrollToVerse(from);
    updateRefs();
    const light = () => { for (const pane of shown()) { const r = pane.rows.find(x => x.from <= from && from <= x.to); if (r) mark([r.node], 'bible-editing'); } };
    light();
    let saved = notes()[key];
    const baseline = () => saved?.text || original;
    const state = el('p', 'bible-edit-state');
    state.setAttribute('role', 'status');
    const field = el('textarea', 'bible-edit');
    field.value = baseline();
    field.rows = 4;
    field.lang = lang === 'en' ? 'en' : 'az';
    field.dir = 'auto';
    field.spellcheck = lang === 'en';
    field.placeholder = lang === 'en' ? 'Your wording of this verse' : 'Bu ayəni öz sözlərinlə yaz…';
    field.setAttribute('aria-label', lang === 'en' ? 'Your English wording' : 'Öz tərcümən');
    const clean = () => field.value.replace(/\r\n?/g, '\n').trim();
    const dirty = () => clean() !== baseline().trim();
    const actions = el('div', 'bible-lookup-actions bible-edit-actions');
    const prev = button('‹ Əvvəlki', 'study-button bible-edit-prev', () => { save(); openEditor(lang, e - 1); });
    prev.disabled = e === 0;
    const keep = button('Saxla', 'study-button bible-save', () => { if (!save()) toast('Dəyişiklik yoxdur'); });
    const last = e + 1 >= content.en.length;
    const next = button(last ? 'Saxla və bağla' : 'Saxla, növbəti ›', 'study-button bible-edit-next', () => {
      save();
      if (last) { closeLookup(); toast('Fəslin sonu'); } else openEditor(lang, e + 1);
    });
    const restore = button(lang === 'en' ? 'BSB-yə qaytar' : 'Sil', 'study-button bible-remove', () => { field.value = original; save(); });
    const drop = button('Ləğv et', 'study-button bible-cancel', () => { editing = null; closeLookup(); });
    actions.append(prev, keep, next, restore, drop);
    function paint() {
      const changed = dirty();
      box.classList.toggle('is-dirty', changed);
      state.dataset.state = changed ? 'dirty' : saved?.text ? 'saved' : 'empty';
      state.textContent = changed ? 'Saxlanılmayıb' : saved?.text ? 'Saxlanılıb · ' + clock(saved.at)
        : lang === 'en' ? 'BSB-dəki kimidir, dəyişilməyib' : 'Bu ayə hələ yazılmayıb';
      restore.hidden = !saved?.text;
      keep.disabled = !changed;
    }
    function save() {
      if (!dirty()) return false;
      let note;
      try { note = saveNote(storage, key, field.value, original); } catch { toast('Saxlamaq olmadı', 'bad'); return false; }
      noteCache = null;
      saved = note;
      root.dispatchEvent?.(new root.Event('soz-private-field'));
      if (place?.book === book && place.chapter === chapter) {
        const row = repaintRow(lang === 'en' ? en : my, e);
        if (row && box.isConnected) mark([row.node], 'bible-editing');
        if (row && lang === 'en') { en.tops = null; }
      }
      toast(note.text ? 'Saxlanıldı · ' + where : (lang === 'en' ? 'BSB mətninə qaytarıldı · ' : 'Silindi · ') + where, note.text ? 'good' : '');
      if (box.isConnected) paint();
      return true;
    }
    editing = {flush: save};
    field.addEventListener('input', paint);
    field.addEventListener('keydown', event => {
      if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); if (!save()) toast('Dəyişiklik yoxdur'); }
    });
    // The words of the original, to read and to drop into the field.
    const words = el('div', 'bible-edit-words');
    words.append(el('p', 'bible-deck-ask', 'Orijinal sözlər · toxun, mətnə əlavə olunsun'));
    const chips = el('div', 'bible-edit-chips');
    words.append(chips);
    loadGreek().then(() => {
      if (!box.isConnected) return;
      chips.dir = book.id === 'gen' ? 'rtl' : 'ltr';
      for (const word of greek.books[book.id]?.[chapter - 1]?.[e] || []) {
        const english = plainGloss(word[2]);
        const azerbaijani = (links?.renderings?.[word[3]]?.[0]?.[0]) || '';
        const put = lang === 'en' ? english : azerbaijani || english;
        if (!put) continue;
        const chip = button('', 'bible-edit-chip', () => insertAt(field, put));
        const surface = el('span', 'bible-edit-chip-word', bare(word[0]));
        surface.lang = book.id === 'gen' ? 'he' : 'grc';
        const gloss = el('span', 'bible-edit-chip-gloss', put);
        gloss.lang = lang === 'en' || !azerbaijani ? 'en' : 'az';
        gloss.dir = 'ltr';
        chip.append(surface, gloss);
        chip.title = readingOf(word) + ' · ' + english;
        chip.setAttribute('aria-label', bare(word[0]) + ': ' + put + ' əlavə et');
        chips.append(chip);
      }
      if (!chips.childElementCount) chips.append(el('p', 'study-note', 'Orijinal sözlər tapılmadı.'));
    }, () => { chips.replaceChildren(el('p', 'study-note', 'Orijinal sözlər yüklənmədi.')); });
    // What to read beside it.
    const refs = el('div', 'bible-edit-refs');
    const quote = (title, text, quoteLang, extra) => {
      const item = el('figure', 'bible-edit-ref');
      const caption = el('figcaption', '', title);
      const body = el('blockquote', 'bible-original', text);
      body.lang = quoteLang;
      item.append(caption, body);
      if (extra) item.append(extra);
      refs.append(item);
    };
    if (lang === 'my') {
      for (const row of content.az.filter(r => r[1] <= from && from <= r[2]))
        quote('AZE 2008 · yalnız oxumaq üçün', row[3], 'az');
      const old = notes()[book.id + '-' + chapter + '-' + (content.az.find(r => r[1] <= from && from <= r[2])?.[1])];
      if (old?.text) quote('Köhnə qeydin', old.text, 'az', button('Mətnə köçür', 'bible-deck-link', () => { field.value = clean() ? clean() + ' ' + old.text : old.text; paint(); field.focus?.(); }));
      const english = textOf('en', book.id, chapter, enRow);
      quote(english === enRow[3] ? 'BSB' : 'Sənin English mətnin', english, 'en');
    } else quote('BSB orijinalı', original, 'en');
    box.append(state, field, actions, words, refs);
    paint();
    root.setTimeout(() => { if (box.isConnected) { field.focus?.({preventScroll: true}); const end = field.value.length; field.setSelectionRange?.(end, end); } });
  }

  function repaintNotes() {
    noteCache = null;
    if (!place) return;
    for (const row of az.rows) paintMine(row);
    for (const pane of [my, en]) pane.rows.forEach((_, r) => repaintRow(pane, r));
    az.tops = null;
  }
  root.addEventListener?.('storage', event => { if (event.key === notesKey) repaintNotes(); });
  root.addEventListener?.('soz-library-restored', repaintNotes);

  function open(key) {
    driver = null;
    applyWindows();
    const show = () => {
      status.hidden = true;
      const wanted = readRoute(key, data.books);
      if (!wanted) {
        const last = saved(), from = last && readRoute(last.book + '-' + last.chapter, data.books);
        const target = from || {book: data.books[0], chapter: 1};
        pendingVerse = from ? Number(last.verse) || 0 : 0;
        navigate('bible/' + target.book.id + '-' + target.chapter, true);
        return;
      }
      if (!place || place.book !== wanted.book || place.chapter !== wanted.chapter) render(wanted.book, wanted.chapter, pendingVerse);
      else if (pendingVerse > 1) scrollToVerse(pendingVerse);
      if (pendingFlash && pendingVerse) flash(pendingVerse);
      updateRefs();
      pendingVerse = 0;
      pendingFlash = false;
    };
    if (data) { show(); return; }
    status.hidden = false;
    status.textContent = 'Mətn yüklənir…';
    fetchJSON(dataUrl).then(value => { data = value; if (!host.hidden) show(); }, () => {
      status.replaceChildren(doc.createTextNode('Mətn yüklənmədi. '), button('Yenidən cəhd et', 'study-button', () => open(key)));
    });
  }

  function close() { closeLookup(); closeOverlay(); cancelPress(); }

  return {open, close, inspect: () => place && {book: place.book.id, chapter: place.chapter, windows: [...windows]}};
}

root.SozStudyBible = {mount, azReading, hebReading, readRoute, readView, readWindows, readNotes, saveNote, checkedNote, diffWords, alignTokens, linkOwn, searchVerses, notePattern, notesKey, viewKey, windowsKey, mineShownKey};
})(typeof window !== 'undefined' ? window : globalThis);
