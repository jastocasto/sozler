/* Müqəddəs Kitab: the Azerbaijani text, the Berean Standard Bible and the Greek New Testament,
   verse by verse. Visible panes scroll together and each can be shown or hidden.
   The Azerbaijani words are shown exactly as published (CC BY-NC-ND 4.0): each word is wrapped
   in a span only so a tap or a selection can look it up. The owner's own wording of a verse is
   kept apart, as a note beside the original, and never replaces the published text. */
(function (root) {
'use strict';

const dataUrl = 'bible-text.json?v=5d064c5076fd282f';
const greekUrl = 'bible-greek.json?v=27f699957f577ddb';
const placeKey = 'soz-toxumasi:bible:v1';
const viewKey = 'soz-toxumasi:bible-view:v1';
const notesKey = 'soz-toxumasi:bible-notes:v1';
const wordPattern = /[\p{L}\p{M}]+(?:[-'’][\p{L}\p{M}]+)*/gu;
const englishPattern = /[A-Za-z]+(?:['’][A-Za-z]+)*/g; // the same split the Greek build uses for links
const notePattern = /^[a-z]{3}-\d{1,3}-\d{1,3}$/;
const versions = [['az', 'AZE', 'Azərbaycanca'], ['en', 'BSB', 'English'], ['gr', 'GRK', 'Yunanca']];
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

function readView(storage = root.localStorage) {
  const view = {az: true, en: true, gr: false};
  try {
    const saved = JSON.parse(storage.getItem(viewKey));
    if (saved && typeof saved === 'object') for (const [id] of versions) if (typeof saved[id] === 'boolean') view[id] = saved[id];
  } catch {}
  if (!versions.some(([id]) => view[id])) view.az = true;
  return view;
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

function mount({host, model, analyze, study, openWord, navigate, storage = root.localStorage}) {
  const doc = host.ownerDocument, levels = root.SozStudyLibrary?.levels || ['Heç', 'Az', 'Babat', 'Rahat', 'Tam'];
  let data = null, greek = null, place = null, driver = null, syncing = false, lookupBox = null, lookupSource = null;
  let marked = [], pendingVerse = 0, frame = 0, selectionTimer = 0, lastSelection = '', view = readView(storage);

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
  function outLink(text, href) {
    const link = el('a', '', text);
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }

  const tools = el('div', 'bible-tools');
  const previous = button('‹', 'bible-step', () => step(-1));
  previous.setAttribute('aria-label', 'Əvvəlki fəsil');
  const next = button('›', 'bible-step', () => step(1));
  next.setAttribute('aria-label', 'Növbəti fəsil');
  const bookSelect = el('select', 'bible-select bible-book');
  bookSelect.setAttribute('aria-label', 'Kitab');
  const chapterSelect = el('select', 'bible-select bible-chapter');
  chapterSelect.setAttribute('aria-label', 'Fəsil');
  tools.append(previous, bookSelect, chapterSelect, next);
  bookSelect.addEventListener('change', () => go(bookSelect.value + '-1'));
  chapterSelect.addEventListener('change', () => go(bookSelect.value + '-' + chapterSelect.value));

  const viewBar = el('div', 'bible-view');
  viewBar.setAttribute('role', 'group');
  viewBar.setAttribute('aria-label', 'Göstərilən mətnlər');
  viewBar.append(el('span', 'bible-view-label', 'Göstər:'));
  const chips = {};
  for (const [id, label, name] of versions) {
    const chip = button(label, 'bible-chip', () => toggle(id));
    chip.dataset.version = id;
    chip.title = name;
    chips[id] = chip;
    viewBar.append(chip);
  }

  function makePane(lang, name) {
    const pane = el('section', 'bible-pane bible-pane-' + lang);
    pane.lang = lang === 'gr' ? 'grc' : lang;
    pane.setAttribute('aria-label', name);
    const bar = el('div', 'bible-pane-bar'), label = el('span', 'bible-version'), ref = el('span', 'bible-ref');
    ref.setAttribute('aria-live', 'off');
    bar.append(label, ref);
    const body = el('div', 'bible-body');
    body.tabIndex = 0;
    body.setAttribute('role', 'region');
    body.setAttribute('aria-label', name);
    pane.append(bar, body);
    const result = {pane, label, ref, body, lang, rows: []};
    for (const type of ['pointerdown', 'touchstart', 'wheel', 'keydown', 'focusin'])
      body.addEventListener(type, () => { driver = result; }, {passive: true});
    body.addEventListener('scroll', () => onScroll(result), {passive: true});
    return result;
  }
  const az = makePane('az', 'Azərbaycanca mətn'), en = makePane('en', 'English text'), gr = makePane('gr', 'Yunan mətni');
  const panes = {az, en, gr}, all = [az, en, gr];
  const shown = () => all.filter(p => !p.pane.hidden);
  const status = el('p', 'study-note bible-status');
  status.setAttribute('role', 'status');
  const paneBox = el('div', 'bible-panes');
  paneBox.append(az.pane, en.pane, gr.pane);
  host.replaceChildren(tools, viewBar, status, paneBox);

  // A finger rarely lands squarely on a word, so a tap in the gap beside one still opens it.
  function nearest(verse, x, y, selector) {
    let best = null, gap = 22;
    for (const word of verse.querySelectorAll(selector)) for (const r of word.getClientRects()) {
      const dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom);
      const d = Math.hypot(dx, dy * 2);
      if (d < gap) { gap = d; best = word; }
    }
    return best;
  }
  function tapped(event, selector) {
    const hit = event.target.closest?.(selector);
    if (hit) return hit;
    const verse = event.target.closest?.('.bible-verse');
    return verse && !event.target.closest('.bible-num, .bible-mine') ? nearest(verse, event.clientX, event.clientY, selector) : null;
  }
  const selecting = () => { const s = doc.getSelection?.(); return Boolean(s && !s.isCollapsed && String(s).trim()); };
  az.body.addEventListener('click', event => {
    if (selecting()) return;
    const row = az.rows.find(r => r.node === event.target.closest?.('.bible-verse'));
    if (row && event.target.closest('.bible-num, .bible-mine')) { editVerse(row); return; }
    const word = tapped(event, '.bible-word');
    if (word && az.body.contains(word)) lookup(word);
  });
  en.body.addEventListener('click', event => {
    if (selecting() || !greek || gr.pane.hidden) return;
    const word = tapped(event, '.bible-en-word');
    if (word) fromEnglish(word);
  });
  gr.body.addEventListener('click', event => {
    if (selecting()) return;
    const word = tapped(event, '.bible-gk');
    if (word) greekLookup(word);
  });

  // Kindle-style: select or long-press Azerbaijani words to see what they mean.
  doc.addEventListener('selectionchange', () => {
    root.clearTimeout(selectionTimer);
    selectionTimer = root.setTimeout(onSelection, 450);
  });
  function onSelection() {
    if (host.hidden || az.pane.hidden) return;
    const selection = doc.getSelection?.();
    if (!selection || selection.isCollapsed || !selection.rangeCount) { lastSelection = ''; return; }
    const range = selection.getRangeAt(0), text = String(selection).trim();
    if (!text || text === lastSelection || !az.body.contains(range.commonAncestorContainer)) return;
    const words = [...az.body.querySelectorAll('.bible-word')].filter(w => range.intersectsNode(w));
    if (!words.length) return;
    lastSelection = text;
    if (words.length === 1) lookup(words[0], {focus: false});
    else phraseLookup(words.slice(0, 12));
  }

  function credit(pane, source, book, chapter) {
    const end = el('footer', 'bible-credit');
    end.append(el('p', '', source.credit));
    const links = el('p', 'bible-credit-links');
    links.append(outLink(pane.lang === 'az' ? 'Mənbə ↗' : 'Source ↗', source.source));
    if (source.license) links.append(doc.createTextNode(' · '), outLink((source.licenseName || 'CC BY-NC-ND 4.0') + ' ↗', source.license));
    end.append(links);
    if (chapter < book.chapters.length || data.books.indexOf(book) < data.books.length - 1)
      end.prepend(button(pane.lang === 'en' ? 'Next chapter →' : 'Növbəti fəsil →', 'study-button bible-onward', () => step(1)));
    return end;
  }

  function wrapWords(parent, text, pattern, cls) {
    let last = 0, index = 0;
    for (const match of text.matchAll(pattern)) {
      if (match.index > last) parent.append(doc.createTextNode(text.slice(last, match.index)));
      const word = el('span', cls, match[0]);
      if (cls === 'bible-en-word') word.dataset.i = String(index++);
      parent.append(word);
      last = match.index + match[0].length;
    }
    if (last < text.length) parent.append(doc.createTextNode(text.slice(last)));
  }

  function fill(pane, rows, book, chapter) {
    const fragment = doc.createDocumentFragment();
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
    const source = pane === gr ? greek.source : data.sources[pane.lang];
    fragment.append(credit(pane, source, book, chapter));
    pane.label.textContent = source.label;
    pane.label.title = source.title;
    pane.body.replaceChildren(fragment);
    pane.body.scrollTop = 0;
  }

  function fillGreek() {
    if (!place) return;
    if (greek) { fill(gr, place.book.chapters[place.chapter - 1].en, place.book, place.chapter); return; }
    gr.label.textContent = 'GRK';
    gr.rows = [];
    const note = el('p', 'study-note', 'Yunan mətni yüklənir…');
    gr.body.replaceChildren(note);
    fetchJSON(greekUrl).then(value => {
      greek = value;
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

  function render(book, chapter, verse = 0) {
    closeLookup();
    place = {book, chapter};
    const content = book.chapters[chapter - 1];
    fill(az, content.az, book, chapter);
    fill(en, content.en, book, chapter);
    if (greek || view.gr) fillGreek();
    bookSelect.replaceChildren(...data.books.map(b => {
      const option = el('option', '', b.az);
      option.value = b.id;
      option.selected = b === book;
      return option;
    }));
    chapterSelect.replaceChildren(...book.chapters.map((_, i) => {
      const option = el('option', '', String(i + 1));
      option.value = String(i + 1);
      option.selected = i + 1 === chapter;
      return option;
    }));
    const index = data.books.indexOf(book);
    previous.disabled = index === 0 && chapter === 1;
    next.disabled = index === data.books.length - 1 && chapter === book.chapters.length;
    if (verse > 1) scrollToVerse(verse);
    updateRefs();
    remember();
  }

  function applyView() {
    for (const [id] of versions) {
      panes[id].pane.hidden = !view[id];
      chips[id].setAttribute('aria-pressed', String(view[id]));
    }
    host.dataset.panes = String(shown().length);
    if (view.gr && place && !greek) fillGreek();
  }
  function toggle(id) {
    if (view[id] && shown().length === 1) { chips[id].classList.add('bible-chip-last'); root.setTimeout(() => chips[id].classList.remove('bible-chip-last'), 600); return; }
    const lead = shown().find(p => p.lang !== id && p.rows.length) || az;
    view = {...view, [id]: !view[id]};
    try { storage.setItem(viewKey, JSON.stringify(view)); } catch {}
    closeLookup();
    applyView();
    driver = null;
    for (const pane of shown()) if (pane !== lead && pane.rows.length) follow(lead, pane);
    updateRefs();
  }

  function scrollToVerse(verse) {
    for (const pane of all) {
      const row = pane.rows.find(r => r.from <= verse && verse <= r.to);
      if (row) pane.body.scrollTop = row.node.offsetTop - pane.body.firstElementChild.offsetTop;
    }
  }

  // The verse at the top edge of a pane, and how far down it the edge sits (0 to 1).
  function topRow(pane) {
    if (!pane.rows.length) return null;
    const top = pane.body.scrollTop + pane.body.firstElementChild.offsetTop;
    for (const row of pane.rows) {
      const bottom = row.node.offsetTop + row.node.offsetHeight;
      if (bottom > top) return {row, fraction: Math.max(0, Math.min(1, (top - row.node.offsetTop) / Math.max(1, row.node.offsetHeight)))};
    }
    return {row: pane.rows[pane.rows.length - 1], fraction: 1};
  }

  function follow(from, to) {
    if (!from.rows.length || !to.rows.length) return;
    const max = b => b.scrollHeight - b.clientHeight;
    if (max(from.body) - from.body.scrollTop < 2) { to.body.scrollTop = max(to.body); return; }
    const spot = topRow(from);
    if (!spot) return;
    const {row, fraction} = spot;
    const first = to.rows.find(r => r.to >= row.from), last = [...to.rows].reverse().find(r => r.from <= row.to) || first;
    if (!first) return;
    const start = first.node.offsetTop, end = last.node.offsetTop + last.node.offsetHeight;
    to.body.scrollTop = start - to.body.firstElementChild.offsetTop + fraction * (end - start);
  }

  function onScroll(pane) {
    if (syncing) return;
    if (!driver) driver = pane;
    if (driver !== pane) return;
    syncing = true;
    for (const other of shown()) if (other !== pane) follow(pane, other);
    syncing = false;
    if (!frame) frame = root.requestAnimationFrame(() => { frame = 0; updateRefs(); remember(); });
    if (lookupBox && lookupSource === pane) closeLookup();
  }

  function updateRefs() {
    if (!place) return;
    for (const pane of all) {
      const spot = topRow(pane);
      const short = pane === az ? place.book.azShort : place.book.enShort;
      pane.ref.textContent = short + ' ' + place.chapter + (spot ? ':' + spot.row.from : '');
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
  function step(delta) {
    if (!place) return;
    let index = data.books.indexOf(place.book), chapter = place.chapter + delta;
    if (chapter < 1) { index--; if (index < 0) return; chapter = data.books[index].chapters.length; }
    else if (chapter > place.book.chapters.length) { index++; if (index >= data.books.length) return; chapter = 1; }
    go(data.books[index].id + '-' + chapter);
  }

  function closeLookup() {
    lookupBox?.remove();
    lookupBox = lookupSource = null;
    for (const node of marked) node.classList.remove('bible-word-marked', 'bible-linked');
    marked = [];
  }
  function mark(nodes, cls = 'bible-word-marked') {
    for (const node of nodes) { node.classList.add(cls); marked.push(node); }
  }
  function openBox(title, source, {lang = 'az', focus = true} = {}) {
    closeLookup();
    lookupSource = source;
    const box = el('aside', 'bible-lookup g2-surface');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', title);
    box.lang = lang;
    const head = el('header', 'bible-lookup-head');
    const close = button('×', 'bible-lookup-close', closeLookup);
    close.setAttribute('aria-label', 'Bağla');
    head.append(el('h2', '', title), close);
    box.append(head);
    box.addEventListener('keydown', event => { if (event.key === 'Escape') closeLookup(); });
    host.append(box);
    lookupBox = box;
    if (focus) root.setTimeout(() => { if (lookupBox === box) close.focus({preventScroll: true}); });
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

  function lookup(span, {focus = true} = {}) {
    const text = span.textContent, row = az.rows.find(r => r.node === span.closest('.bible-verse'));
    const box = openBox(text, az, {focus});
    mark([span]);
    const found = candidates(text);
    if (!found) {
      box.append(el('p', 'study-note', 'Bu söz Sözlərdə tapılmadı.'));
      if (row) box.append(wordingButton(row));
      return;
    }
    const word = found.node, body = el('div', 'bible-lookup-body');
    if (word.w !== text && word.w !== text.toLocaleLowerCase('az')) body.append(el('p', 'bible-lookup-lemma', word.w));
    const meaning = el('div', 'bible-lookup-meaning');
    body.append(meaning);
    meaningOf(found, meaning);
    const ratings = el('div', 'vocab-ratings bible-ratings');
    ratings.setAttribute('role', 'group');
    ratings.setAttribute('aria-label', 'Bu sözü nə qədər bilirsən?');
    const current = study?.word?.(word.w)?.rating;
    const note = el('p', 'study-note bible-lookup-note');
    note.setAttribute('role', 'status');
    levels.forEach((label, level) => {
      const rate = button(label, 'vocab-rate', () => {
        study.rateWord(word.w, level);
        for (const b of ratings.children) b.setAttribute('aria-pressed', String(b === rate));
        note.textContent = word.w + ' · ' + label;
      });
      rate.dataset.rating = String(level);
      rate.setAttribute('aria-pressed', String(current === level));
      ratings.append(rate);
    });
    const actions = el('div', 'bible-lookup-actions');
    actions.append(button(word.w + ' · Kainatda aç ↗', 'study-button bible-open-word', () => openWord(word.w)));
    if (row) actions.append(wordingButton(row));
    body.append(ratings, note, actions);
    box.append(body);
  }

  function phraseLookup(words) {
    const row = az.rows.find(r => r.node === words[0].closest('.bible-verse'));
    const box = openBox(words.map(w => w.textContent).join(' '), az, {focus: false});
    mark(words);
    const list = el('ul', 'bible-phrase');
    for (const span of words) {
      const item = el('li'), open = button(span.textContent, 'bible-phrase-word', () => lookup(span));
      const meaning = el('span', 'bible-phrase-meaning'), found = candidates(span.textContent);
      if (found) meaningOf(found, meaning, {short: true});
      else meaning.append(el('span', 'study-note', '—'));
      item.append(open, meaning);
      list.append(item);
    }
    box.append(list, el('p', 'study-note', 'Bir sözə toxun, tam izahı açılsın.'));
    if (row) box.append(wordingButton(row));
  }

  function greekWord(chip) {
    const verse = chip.closest('.bible-verse'), row = gr.rows[Number(verse.dataset.row)];
    return {row, verse, word: greek.books[place.book.id][place.chapter - 1][row.index][Number(chip.dataset.i)]};
  }
  function greekLookup(chip, {focus = true} = {}) {
    const {row, word} = greekWord(chip);
    const [surface, translit, literal, key, code, meaning, links] = word;
    const lemma = greek.lemmas[key];
    const box = openBox(surface.replace(/[.,;:·’'"]+$/u, ''), gr, {lang: 'grc', focus});
    mark([chip]);
    const english = en.rows[row.index]?.node, linked = english ? links.map(i => english.querySelector('.bible-en-word[data-i="' + i + '"]')).filter(Boolean) : [];
    mark(linked, 'bible-linked');
    const body = el('div', 'bible-lookup-body');
    body.lang = 'az';
    const line = (label, value, cls, lang) => {
      const p = el('p', 'bible-gk-line' + (cls ? ' ' + cls : ''));
      p.append(el('span', 'bible-gk-label', label + ' '));
      const v = el('span', '', value);
      if (lang) v.lang = lang;
      p.append(v);
      body.append(p);
    };
    if (translit) line('Oxunuşu:', translit, 'bible-gk-translit', 'el-Latn');
    line('Hərfi:', literal.replace(/[.,;:]+$/, ''), 'bible-lookup-en', 'en');
    if (lemma) line('Lüğət forması:', lemma[0] + ' (' + lemma[1] + ') — ' + lemma[2], '', 'en');
    if (meaning) line('Bu yerdə:', meaning, '', 'en');
    line('Qrammatika:', code.split(' + ').map(c => greek.grammar[c] || c).join(' + '), '', 'en');
    line('BSB-də:', linked.length ? linked.map(n => n.textContent).join(' ') + ' (təxmini)' : 'uyğun söz tapılmadı (təxmini)', '', 'en');
    if (lemma?.[3]) { const d = el('p', 'bible-gk-def', lemma[3]); d.lang = 'en'; body.append(d); }
    if (key) body.append(el('p', 'study-note bible-gk-strong', 'Strong ' + key));
    const azRow = azRowFor(row.from);
    if (azRow) body.append(wordingButton(azRow));
    box.append(body);
    linked[0]?.scrollIntoView?.({block: 'nearest'});
  }
  function fromEnglish(span) {
    const verse = span.closest('.bible-verse'), row = en.rows[Number(verse.dataset.row)], i = Number(span.dataset.i);
    const words = greek.books[place.book.id][place.chapter - 1][row.index] || [];
    const hit = words.findIndex(word => word[6].includes(i));
    const chip = hit < 0 ? null : gr.rows[row.index]?.node.querySelector('.bible-gk[data-i="' + hit + '"]');
    if (chip) { greekLookup(chip); chip.scrollIntoView?.({block: 'nearest'}); return; }
    const box = openBox(span.textContent, en, {lang: 'en'});
    mark([span]);
    const p = el('p', 'study-note', 'Bu sözün arxasındakı yunan sözü tapılmadı. Bağlantılar təxminidir; yunan sözünə toxunaraq yoxla.');
    p.lang = 'az';
    box.append(p);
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
    const box = openBox(place.book.azShort + ' ' + place.chapter + ':' + row.label + ' · Sənin variantın', null, {focus: false});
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
      root.dispatchEvent?.(new root.Event('soz-private-field'));
      closeLookup();
    };
    actions.append(button('Saxla', 'study-button bible-save', () => { try { saveNote(storage, ref, field.value, row.text); } catch {} done(); }));
    if (current?.text) actions.append(button('Sil', 'study-button bible-remove', () => { try { saveNote(storage, ref, '', row.text); } catch {} done(); }));
    actions.append(button('Ləğv et', 'study-button bible-cancel', closeLookup));
    box.append(original, field, actions);
    root.setTimeout(() => { if (box.isConnected) field.focus({preventScroll: true}); });
  }
  function repaintNotes() { if (place) for (const row of az.rows) paintMine(row); }
  root.addEventListener?.('storage', event => { if (event.key === notesKey) repaintNotes(); });
  root.addEventListener?.('soz-library-restored', repaintNotes);

  function open(key) {
    driver = null;
    applyView();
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
      if (!place || place.book !== wanted.book || place.chapter !== wanted.chapter) {
        render(wanted.book, wanted.chapter, pendingVerse);
      } else updateRefs();
      pendingVerse = 0;
    };
    if (data) { show(); return; }
    status.hidden = false;
    status.textContent = 'Mətn yüklənir…';
    fetchJSON(dataUrl).then(value => { data = value; if (!host.hidden) show(); }, () => {
      status.replaceChildren(doc.createTextNode('Mətn yüklənmədi. '), button('Yenidən cəhd et', 'study-button', () => open(key)));
    });
  }

  function close() { closeLookup(); }

  return {open, close, inspect: () => place && {book: place.book.id, chapter: place.chapter, view: {...view}}};
}

root.SozStudyBible = {mount, readRoute, readView, readNotes, saveNote, checkedNote, diffWords, notesKey, viewKey};
})(typeof window !== 'undefined' ? window : globalThis);
