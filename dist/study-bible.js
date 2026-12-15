/* Müqəddəs Kitab: the Azerbaijani text, the Berean Standard Bible and the Greek New Testament,
   verse by verse, in up to three windows that scroll together. Each window has its own header:
   which text it shows, close, the place (tap to pick a book, chapter and verse), search and add.
   The Azerbaijani words are shown exactly as published (CC BY-NC-ND 4.0): each word is wrapped
   in a span only so a tap or a held-and-dragged selection can look it up. The owner's own wording
   of a verse is kept apart, as a note beside the original, and never replaces the published text. */
(function (root) {
'use strict';

const dataUrl = 'bible-text.json?v=5d064c5076fd282f';
const greekUrl = 'bible-greek.json?v=27f699957f577ddb';
const linksUrl = 'bible-links.json?v=e9eff0d7c7914c3c';
const placeKey = 'soz-toxumasi:bible:v1';
const viewKey = 'soz-toxumasi:bible-view:v1';
const windowsKey = 'soz-toxumasi:bible-windows:v1';
const notesKey = 'soz-toxumasi:bible-notes:v1';
const wordPattern = /[\p{L}\p{M}]+(?:[-'’][\p{L}\p{M}]+)*/gu;
const englishPattern = /[A-Za-z]+(?:['’][A-Za-z]+)*/g; // the same split the Greek build uses for links
const notePattern = /^[a-z]{3}-\d{1,3}-\d{1,3}$/;
const versions = [['az', 'AZE', 'Azərbaycanca'], ['en', 'BSB', 'English'], ['gr', 'GRK', 'Yunanca']];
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

// ---- search: whole words, in one text, across every book ----
const greekLetters = /[Ͱ-Ͽἀ-῿]/u;
function fold(lang, text) {
  if (lang === 'az') return text.toLocaleLowerCase('az');
  if (lang === 'gr') return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ς/g, 'σ');
  return text.toLowerCase();
}
const strip = word => word.replace(/^[^\p{L}\p{M}]+|[^\p{L}\p{M}]+$/gu, '');
// The verses whose words hold the query's words, in order, each word whole.
// lang: 'az' or 'en' search the verse text; 'gr' searches the Greek words (in Greek letters)
// or their transliteration (in Latin letters). Each hit: {book, chapter, row, from, label, hits}.
function searchVerses(lang, query, data, greek, limit = 500) {
  const pattern = lang === 'en' ? englishPattern : wordPattern;
  const latin = lang === 'gr' && !greekLetters.test(query);
  const wanted = (query.match(lang === 'gr' ? /[\p{L}\p{M}]+/gu : pattern) || []).map(w => fold(lang, w));
  const found = [];
  if (!wanted.length || !data || (lang === 'gr' && !greek)) return found;
  for (const book of data.books) book.chapters.forEach((chapter, c) => {
    const rows = lang === 'az' ? chapter.az : chapter.en;
    rows.forEach(([label, from, , text], r) => {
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

function mount({host, model, analyze, study, openWord, navigate, storage = root.localStorage}) {
  const doc = host.ownerDocument, levels = root.SozStudyLibrary?.levels || ['Heç', 'Az', 'Babat', 'Rahat', 'Tam'];
  let data = null, greek = null, links = null, place = null, driver = null, panel = null, overlay = null;
  let marked = [], pendingVerse = 0, pendingFlash = false, frame = 0, press = null, lastTouch = 0, swallowClick = false;
  let windows = readWindows(storage);
  const queries = {};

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
  const sourceOf = id => id === 'gr' ? greek?.source : data?.sources[id];
  const shortOf = (book, lang) => lang === 'az' ? book.azShort : book.enShort;

  // ---- windows ----
  function makePane(lang, name) {
    const pane = el('section', 'bible-pane bible-pane-' + lang);
    pane.lang = lang === 'gr' ? 'grc' : lang;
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
      tops: null, heights: null, max: 0, expect: null, selector: lang === 'az' ? '.bible-word' : lang === 'en' ? '.bible-en-word' : '.bible-gk'};
    for (const type of ['touchstart', 'mousedown', 'wheel', 'keydown'])
      body.addEventListener(type, () => { driver = result; result.expect = null; }, {passive: true});
    body.addEventListener('scroll', () => onScroll(result), {passive: true});
    watchPress(result);
    return result;
  }
  const az = makePane('az', 'Azərbaycanca mətn'), en = makePane('en', 'English text'), gr = makePane('gr', 'Yunan mətni');
  const panes = {az, en, gr}, all = [az, en, gr];
  const shown = () => windows.map(id => panes[id]);
  const status = el('p', 'study-note bible-status');
  status.setAttribute('role', 'status');
  const paneBox = el('div', 'bible-panes');
  paneBox.append(az.pane, en.pane, gr.pane);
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
      item.append(el('strong', '', label), el('span', '', source?.title || name));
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
    return verse && pane.body.contains(verse) && !node.closest('.bible-num, .bible-mine') ? nearest(verse, x, y, pane.selector) : null;
  }
  for (const pane of all) pane.body.addEventListener('click', event => {
    if (swallowClick) { swallowClick = false; return; }
    if (event.target.closest?.('.bible-lookup, button, a')) return;
    const row = pane.rows.find(r => r.node === event.target.closest?.('.bible-verse'));
    if (pane === az && row && event.target.closest('.bible-num, .bible-mine')) { editVerse(row); return; }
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
      if (word) press = {pane, x: event.clientX, y: event.clientY, anchor: word, words: [], active: false, mouse: true};
    });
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
    if (pane === az) { if (words.length === 1) lookup(words[0]); else phraseLookup(words); }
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
    end.append(el('p', '', source.credit));
    const links = el('p', 'bible-credit-links');
    links.append(outLink(pane.lang === 'az' ? 'Mənbə ↗' : 'Source ↗', source.source));
    if (source.license) links.append(doc.createTextNode(' · '), outLink((source.licenseName || 'CC BY-NC-ND 4.0') + ' ↗', source.license));
    end.append(links);
    if (chapter < book.chapters.length || data.books.indexOf(book) < data.books.length - 1)
      end.prepend(button(pane.lang === 'az' ? 'Növbəti fəsil →' : 'Next chapter →', 'study-button bible-onward', () => step(1)));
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

  function fill(pane, rows, book, chapter) {
    const fragment = doc.createDocumentFragment();
    if (chapter > 1 || data.books.indexOf(book) > 0)
      fragment.append(button(pane.lang === 'az' ? '‹ Əvvəlki fəsil' : '‹ Previous chapter', 'bible-back-chapter', () => step(-1)));
    pane.rows = [];
    rows.forEach(([label, from, to, text], index) => {
      const p = el('p', 'bible-verse');
      p.dataset.from = from;
      p.dataset.to = to;
      p.dataset.row = String(index);
      p.append(el('span', 'bible-num', label), doc.createTextNode(' '));
      if (pane === az) wrapWords(p, text, wordPattern, 'bible-word');
      else if (pane === en) wrapWords(p, text, englishPattern, 'bible-en-word');
      else for (const [i, word] of (greek.books[book.id]?.[chapter - 1]?.[index] || []).entries()) {
        const chip = el('span', 'bible-gk');
        chip.dataset.i = String(i);
        const surface = el('span', 'bible-gk-word', word[0]), gloss = el('span', 'bible-gk-gloss', word[2] || ' ');
        gloss.lang = 'en';
        chip.append(surface, gloss);
        p.append(chip, doc.createTextNode(' '));
      }
      const row = {node: p, from, to, label, text, index};
      pane.rows.push(row);
      if (pane === az) paintMine(row);
      fragment.append(p);
    });
    const source = sourceOf(pane.lang);
    fragment.append(credit(pane, source, book, chapter));
    pane.label.textContent = source.label;
    pane.version.title = source.title;
    pane.body.replaceChildren(fragment);
    pane.words = [...pane.body.querySelectorAll(pane.selector)];
    pane.index = new Map(pane.words.map((w, i) => [w, i]));
    pane.tops = null;
    pane.expect = null;
    pane.body.scrollTop = 0;
    watchSizes(pane);
  }

  function fillGreek() {
    if (!place) return;
    if (greek) { fill(gr, place.book.chapters[place.chapter - 1].en, place.book, place.chapter); return; }
    gr.rows = [];
    const note = el('p', 'study-note', 'Yunan mətni yüklənir…');
    gr.body.replaceChildren(note);
    loadGreek().then(() => {
      if (!place) return;
      fillGreek();
      host.classList.add('bible-has-greek');
      const lead = shown().find(p => p !== gr && p.rows.length);
      if (lead) follow(lead, gr);
      updateRefs();
    }, () => {
      note.replaceChildren(doc.createTextNode('Yunan mətni yüklənmədi. '), button('Yenidən cəhd et', 'study-button', fillGreek));
    });
  }
  // The Greek words, and the links from Azerbaijani words to them (those may fail on their own).
  function loadGreek() {
    if (greek) return Promise.resolve(greek);
    const linked = fetchJSON(linksUrl).then(value => { links = value; }, () => {});
    return fetchJSON(greekUrl).then(value => linked.then(() => { greek = value; return value; }));
  }

  function render(book, chapter, verse = 0) {
    closeLookup();
    closeOverlay();
    place = {book, chapter};
    const content = book.chapters[chapter - 1];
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
    const lang = pane.lang, [, label] = nameOf(lang);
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
    field.lang = lang === 'gr' ? 'grc' : lang;
    field.placeholder = lang === 'az' ? 'AZE mətnində söz axtar' : lang === 'en' ? 'Search a word in the BSB' : 'Yunanca söz və ya oxunuşu';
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
      if (lang === 'gr' && !greek) count.textContent = 'Yunan mətni yüklənir…';
      ready.then(() => {
        if (overlay?.node !== box || field.value.trim() !== query) return;
        const found = searchVerses(lang, query, data, greek);
        count.textContent = found.length ? (found.length >= 500 ? '500+ ayə' : found.length + ' ayə') : '"' + query + '" tapılmadı.';
        list.replaceChildren(...found.slice(0, 300).map(hit => result(hit)));
      }, () => { count.textContent = 'Yunan mətni yüklənmədi.'; });
    };
    function result(hit) {
      const book = data.books.find(b => b.id === hit.book), chapter = book.chapters[hit.chapter - 1];
      const item = el('li');
      const open = button('', 'bible-search-hit', () => goTo(hit.book, hit.chapter, hit.from, true));
      open.append(el('span', 'bible-search-ref', shortOf(book, lang) + ' ' + hit.chapter + ':' + hit.label));
      const line = el('span', 'bible-search-text');
      line.lang = lang === 'gr' ? 'grc' : lang;
      const wanted = new Set(hit.hits);
      if (lang === 'gr') {
        greek.books[hit.book][hit.chapter - 1][hit.row].forEach((word, i) => {
          line.append(wanted.has(i) ? el('mark', '', word[0]) : doc.createTextNode(word[0]), doc.createTextNode(' '));
        });
      } else {
        const text = (lang === 'az' ? chapter.az : chapter.en)[hit.row][3];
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
    if (panel) { panel.node.remove(); panel = null; for (const p of all) p.tops = null; }
    lookupSheet?.remove();
    lookupSheet = null;
    for (const node of marked) node.classList.remove('bible-word-marked', 'bible-linked');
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
      const verse = en.rows[e]?.node;
      if (verse) for (const i of word[6]) others.push(verse.querySelector('.bible-en-word[data-i="' + i + '"]'));
      others.push(gr.rows[e]?.node.querySelector('.bible-gk[data-i="' + j + '"]'));
    }
    others.push(...azWordsFor(targets)); // in the picked window too: "təyin" lights up "əvvəlcədən ... etdi"
    mark(others.filter(node => node && !node.classList.contains('bible-word-marked')), 'bible-linked');
  }
  // For a word picked in any window: which Greek words it stands for, once the Greek has loaded.
  function linkAcross(pane, words, box) {
    loadGreek().then(() => {
      if (!box.isConnected || !place) return;
      let targets = [];
      if (pane === gr) targets = words.map(chip => [gr.rows[Number(chip.closest('.bible-verse').dataset.row)].index, Number(chip.dataset.i)]);
      else if (pane === en) {
        const verse = words[0].closest('.bible-verse'), e = Number(verse.dataset.row);
        const picked = new Set(words.filter(w => w.closest('.bible-verse') === verse).map(w => Number(w.dataset.i)));
        (greek.books[place.book.id][place.chapter - 1][e] || []).forEach((w, j) => { if (w[6].some(i => picked.has(i))) targets.push([e, j]); });
      } else {
        const verse = words[0].closest('.bible-verse'), row = az.rows[Number(verse.dataset.row)];
        targets = row ? linksOfAz(row, new Set(words.filter(w => w.closest('.bible-verse') === verse).map(w => Number(w.dataset.i)))) : [];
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
  const azRowFor = verse => az.rows.find(r => r.from <= verse && verse <= r.to);
  function wordingButton(row) {
    return button('Bu ayəni öz sözlərinlə yaz', 'study-button bible-mine-open', () => editVerse(row));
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

  function lookup(span) {
    const text = span.textContent, row = az.rows.find(r => r.node === span.closest('.bible-verse'));
    const box = openCard(text, az, span, {copyText: text});
    mark([span]);
    const found = candidates(text);
    if (!found) {
      box.append(el('p', 'study-note', 'Bu söz Sözlərdə tapılmadı.'), azGreek([span]));
      if (row) box.append(wordingButton(row));
      return;
    }
    wordCard(found, text, box, row, [span]);
  }
  function wordCard(found, text, box, row, words) {
    const word = found.node, body = el('div', 'bible-lookup-body');
    if (word.w !== text && word.w !== text.toLocaleLowerCase('az')) body.append(el('p', 'bible-lookup-lemma', word.w));
    const meaning = el('div', 'bible-lookup-meaning');
    body.append(meaning);
    meaningOf(found, meaning);
    if (words) body.append(azGreek(words));
    studyTools(word, body);
    const actions = el('div', 'bible-lookup-actions');
    actions.append(universeButton(word));
    if (row) actions.append(wordingButton(row));
    body.append(actions);
    box.append(body);
  }

  function phraseLookup(words) {
    const row = az.rows.find(r => r.node === words[0].closest('.bible-verse'));
    const text = wordsText(words);
    const box = openCard(text, az, words.at(-1), {copyText: text});
    mark(words);
    // The whole selection as one expression of the dictionary: a full card, with rating.
    const whole = phraseEntry(words.map(w => w.textContent).join(' '));
    if (whole) { wordCard(whole, text, box, row, words); return; }
    // Otherwise, any expressions inside it first, then each word.
    const list = el('ul', 'bible-phrase');
    const parts = words.slice(0, 16).map(w => w.textContent);
    for (let i = 0; i < parts.length - 1; i++) for (let end = Math.min(i + 5, parts.length); end > i + 1; end--) {
      const inner = phraseEntry(parts.slice(i, end).join(' '));
      if (!inner) continue;
      const item = el('li', 'bible-phrase-expression');
      const inside = words.slice(i, end);
      const open = button(parts.slice(i, end).join(' '), 'bible-phrase-word', () => choose(az, inside));
      const meaning = el('span', 'bible-phrase-meaning');
      meaningOf(inner, meaning, {short: true});
      item.append(open, meaning);
      list.append(item);
      i = end - 1;
      break;
    }
    for (const span of words.slice(0, 16)) {
      const item = el('li'), open = button(span.textContent, 'bible-phrase-word', () => choose(az, [span]));
      const meaning = el('span', 'bible-phrase-meaning'), found = candidates(span.textContent);
      if (found) meaningOf(found, meaning, {short: true});
      else meaning.append(el('span', 'study-note', '—'));
      item.append(open, meaning);
      list.append(item);
    }
    box.append(list, el('p', 'study-note', 'Bir sözə toxun: tam izahı, Kainat düyməsi və reytinq açılsın.'), azGreek(words));
    if (row) box.append(wordingButton(row));
  }

  // ---- Greek ----
  // On an Azerbaijani card: the Greek word behind the picked words, how to say it in
  // Azerbaijani letters, and what it means in Azerbaijani (the links are approximate).
  function azGreek(words) {
    const box = el('div', 'bible-az-greek');
    box.append(el('p', 'study-note', 'Yunan sözü axtarılır…'));
    loadGreek().then(() => {
      if (!box.isConnected && !box.parentNode) return;
      box.replaceChildren();
      const verse = words[0].closest('.bible-verse'), row = az.rows[Number(verse?.dataset.row)];
      const targets = row ? linksOfAz(row, new Set(words.filter(w => w.closest('.bible-verse') === verse).map(w => Number(w.dataset.i)))) : [];
      if (!targets.length) { box.append(el('p', 'study-note', 'Bu sözün yunan qarşılığı tapılmadı (bağlantılar təxminidir).')); return; }
      box.append(el('p', 'bible-deck-ask', 'Yunanca (təxmini):'));
      for (const [e, j] of targets.slice(0, 3)) {
        const word = greek.books[place.book.id][place.chapter - 1][e]?.[j];
        if (!word) continue;
        const lemma = greek.lemmas[word[3]], head = el('p', 'bible-gk-head', bare(word[0]));
        head.lang = 'grc';
        box.append(head);
        gkLine(box, 'Oxunuşu:', azReading(bare(word[0])), 'bible-gk-az', 'az');
        gkLine(box, 'Azərbaycanca mənası:', azRenderings(word[3]) || words.map(w => w.textContent).join(' '), 'bible-gk-azmeaning', 'az');
        if (lemma) gkLine(box, 'Lüğət forması:', lemma[0] + ' (' + azReading(lemma[0]) + ') — ' + lemma[2], 'bible-gk-lemma', 'en');
      }
    }, () => { box.replaceChildren(el('p', 'study-note', 'Yunan sözləri yüklənmədi.')); });
    return box;
  }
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
  const bare = word => word.replace(/[.,;:·’'"᾽]+$/u, '');
  // How Galatians to Colossians put this Greek word in Azerbaijani, most often first.
  const azRenderings = key => (links?.renderings?.[key] || []).map(([text]) => text).slice(0, 3).join(' · ');
  function greekDetails(word, body, linkedText) {
    const [, translit, literal, key, code, meaning] = word;
    const lemma = greek.lemmas[key];
    const line = (label, value, cls, lang) => gkLine(body, label, value, cls, lang);
    if (translit) line('Oxunuşu:', translit, 'bible-gk-translit', 'el-Latn');
    line('Azərbaycan hərfləri ilə:', azReading(bare(word[0])), 'bible-gk-az', 'az');
    if (azRenderings(key)) line('Azərbaycanca:', azRenderings(key) + ' (təxmini)', 'bible-gk-azmeaning', 'az');
    line('Hərfi:', literal.replace(/[.,;:]+$/, ''), 'bible-lookup-en', 'en');
    if (lemma) line('Lüğət forması:', lemma[0] + ' (' + lemma[1] + ') — ' + lemma[2], '', 'en');
    if (meaning) line('Bu yerdə:', meaning, '', 'en');
    line('Qrammatika:', code.split(' + ').map(c => greek.grammar[c] || c).join(' + '), '', 'en');
    if (linkedText !== undefined) line('BSB-də:', linkedText ? linkedText + ' (təxmini)' : 'uyğun söz tapılmadı (təxmini)', '', 'en');
    if (lemma?.[3]) { const d = el('p', 'bible-gk-def', lemma[3]); d.lang = 'en'; body.append(d); }
    if (key) body.append(el('p', 'study-note bible-gk-strong', 'Strong ' + key));
  }
  function greekLookup(chip) {
    const {row, word} = greekWord(chip);
    const surface = bare(word[0]);
    const box = openCard(surface, gr, chip, {lang: 'grc', copyText: surface});
    mark([chip]);
    const english = en.rows[row.index]?.node, linked = english ? word[6].map(i => english.querySelector('.bible-en-word[data-i="' + i + '"]')).filter(Boolean) : [];
    mark(linked, 'bible-linked');
    const body = el('div', 'bible-lookup-body');
    greekDetails(word, body, linked.map(n => n.textContent).join(' '));
    const azRow = azRowFor(row.from);
    if (azRow) body.append(wordingButton(azRow));
    box.append(body);
  }
  function greekPhrase(chips) {
    const text = wordsText(chips);
    const box = openCard(text, gr, chips.at(-1), {lang: 'grc', copyText: text});
    mark(chips);
    const list = el('ul', 'bible-phrase');
    for (const chip of chips.slice(0, 16)) {
      const {word} = greekWord(chip), lemma = greek.lemmas[word[3]];
      const item = el('li'), open = button(word[0], 'bible-phrase-word', () => choose(gr, [chip]));
      open.lang = 'grc';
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
    const wait = el('p', 'study-note', 'Yunan sözləri yüklənir…');
    body.append(wait);
    loadGreek().then(() => {
      if (!body.isConnected) return;
      wait.remove();
      const verse = words[0].closest('.bible-verse'), row = en.rows[Number(verse.dataset.row)];
      const picked = new Set(words.filter(w => w.closest('.bible-verse') === verse).map(w => Number(w.dataset.i)));
      const behind = (greek.books[place.book.id][place.chapter - 1][row.index] || []).filter(w => w[6].some(i => picked.has(i)));
      if (!behind.length) {
        body.append(el('p', 'study-note', 'Bu sözün arxasındakı yunan sözü tapılmadı. Bağlantılar təxminidir.'));
        return;
      }
      body.append(el('p', 'bible-deck-ask', 'Yunanca (təxmini):'));
      if (behind.length === 1) {
        const word = behind[0], name = el('p', 'bible-gk-head', word[0]);
        name.lang = 'grc';
        body.append(name);
        greekDetails(word, body);
        return;
      }
      const list = el('ul', 'bible-phrase');
      for (const word of behind.slice(0, 12)) {
        const lemma = greek.lemmas[word[3]];
        const item = el('li'), name = el('span', 'bible-phrase-word', word[0]);
        name.lang = 'grc';
        const meaning = el('span', 'bible-phrase-meaning', word[2] + (lemma ? ' · ' + lemma[0] + ' (' + lemma[1] + ')' : ''));
        meaning.lang = 'en';
        item.append(name, meaning);
        list.append(item);
      }
      body.append(list);
    }, () => { wait.textContent = 'Yunan sözləri yüklənmədi.'; });
  }

  // ---- the owner's own wording, kept beside the published text ----
  const refOf = row => place.book.id + '-' + place.chapter + '-' + row.from;
  function paintMine(row) {
    row.node.querySelector('.bible-mine')?.remove();
    const note = readNotes(storage)[refOf(row)];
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
    const ref = refOf(row), current = readNotes(storage)[ref];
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
  function repaintNotes() { if (place) { for (const row of az.rows) paintMine(row); az.tops = null; } }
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

root.SozStudyBible = {mount, azReading, readRoute, readView, readWindows, readNotes, saveNote, checkedNote, diffWords, searchVerses, notesKey, viewKey, windowsKey};
})(typeof window !== 'undefined' ? window : globalThis);
