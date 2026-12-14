/* Müqəddəs Kitab: the Azerbaijani text above the Berean Standard Bible, verse by verse.
   The two panes scroll together. The Azerbaijani words are shown exactly as published
   (CC BY-NC-ND 4.0); each word is wrapped in a span only so a tap can look it up. */
(function (root) {
'use strict';

const dataUrl = 'bible-text.json?v=5d064c5076fd282f';
const placeKey = 'soz-toxumasi:bible:v1';
const wordPattern = /[\p{L}\p{M}]+(?:[-'’][\p{L}\p{M}]+)*/gu;
let loading = null;

function load() {
  if (!loading) loading = fetch(dataUrl).then(response => {
    if (!response.ok) throw Error('HTTP ' + response.status);
    return response.json();
  }).catch(error => { loading = null; throw error; });
  return loading;
}

function readRoute(key, books) {
  const match = /^([a-z]+)-(\d{1,3})$/.exec(key || '');
  if (!match) return null;
  const book = books.find(b => b.id === match[1]), chapter = Number(match[2]);
  return book && chapter >= 1 && chapter <= book.chapters.length ? {book, chapter} : null;
}

function mount({host, model, analyze, study, openWord, navigate}) {
  const doc = host.ownerDocument, levels = root.SozStudyLibrary?.levels || ['Heç', 'Az', 'Babat', 'Rahat', 'Tam'];
  let data = null, place = null, driver = null, syncing = false, lookupBox = null, marked = null, pendingVerse = 0, frame = 0;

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

  function makePane(lang) {
    const pane = el('section', 'bible-pane bible-pane-' + lang);
    pane.lang = lang;
    const bar = el('div', 'bible-pane-bar'), label = el('span', 'bible-version'), ref = el('span', 'bible-ref');
    ref.setAttribute('aria-live', 'off');
    bar.append(label, ref);
    const body = el('div', 'bible-body');
    body.tabIndex = 0;
    body.setAttribute('role', 'region');
    pane.append(bar, body);
    const result = {pane, label, ref, body, lang, rows: []};
    for (const type of ['pointerdown', 'touchstart', 'wheel', 'keydown', 'focusin'])
      body.addEventListener(type, () => { driver = result; }, {passive: true});
    body.addEventListener('scroll', () => onScroll(result), {passive: true});
    return result;
  }
  const az = makePane('az'), en = makePane('en');
  az.pane.setAttribute('aria-label', 'Azərbaycan dilində');
  en.pane.setAttribute('aria-label', 'English');
  az.body.setAttribute('aria-label', 'Azərbaycanca mətn');
  en.body.setAttribute('aria-label', 'English text');
  const status = el('p', 'study-note bible-status');
  status.setAttribute('role', 'status');
  const panes = el('div', 'bible-panes');
  panes.append(az.pane, en.pane);
  host.replaceChildren(tools, status, panes);

  // A finger rarely lands squarely on a word, so a tap in the gap beside one still opens it.
  function nearestWord(verse, x, y) {
    let best = null, gap = 22;
    for (const word of verse.querySelectorAll('.bible-word')) for (const r of word.getClientRects()) {
      const dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom);
      const d = Math.hypot(dx, dy * 2);
      if (d < gap) { gap = d; best = word; }
    }
    return best;
  }
  az.body.addEventListener('click', event => {
    let word = event.target.closest?.('.bible-word');
    if (!word) {
      const verse = event.target.closest?.('.bible-verse');
      if (verse && event.target.closest('.bible-num') === null) word = nearestWord(verse, event.clientX, event.clientY);
    }
    if (word && az.body.contains(word)) lookup(word);
  });

  function fill(pane, rows, book, chapter, source) {
    const fragment = doc.createDocumentFragment();
    pane.rows = [];
    for (const [label, from, to, text] of rows) {
      const p = el('p', 'bible-verse');
      p.dataset.from = from;
      p.dataset.to = to;
      const number = el('span', 'bible-num', label);
      p.append(number, doc.createTextNode(' '));
      if (pane.lang === 'az') {
        let last = 0;
        for (const match of text.matchAll(wordPattern)) {
          if (match.index > last) p.append(doc.createTextNode(text.slice(last, match.index)));
          const word = el('span', 'bible-word', match[0]);
          p.append(word);
          last = match.index + match[0].length;
        }
        if (last < text.length) p.append(doc.createTextNode(text.slice(last)));
      } else p.append(doc.createTextNode(text));
      pane.rows.push({node: p, from, to});
      fragment.append(p);
    }
    const end = el('footer', 'bible-credit');
    const credit = el('p', '', source.credit);
    end.append(credit);
    const links = el('p', 'bible-credit-links');
    const sourceLink = el('a', '', pane.lang === 'az' ? 'Mənbə ↗' : 'Source ↗');
    sourceLink.href = source.source;
    sourceLink.target = '_blank';
    sourceLink.rel = 'noopener noreferrer';
    links.append(sourceLink);
    if (source.license) {
      const license = el('a', '', 'CC BY-NC-ND 4.0 ↗');
      license.href = source.license;
      license.target = '_blank';
      license.rel = 'noopener noreferrer';
      links.append(doc.createTextNode(' · '), license);
    }
    end.append(links);
    if (chapter < book.chapters.length || data.books.indexOf(book) < data.books.length - 1) {
      const onward = button(pane.lang === 'az' ? 'Növbəti fəsil →' : 'Next chapter →', 'study-button bible-onward', () => step(1));
      end.prepend(onward);
    }
    fragment.append(end);
    pane.body.replaceChildren(fragment);
    pane.body.scrollTop = 0;
  }

  function render(book, chapter, verse = 0) {
    closeLookup();
    place = {book, chapter};
    const content = book.chapters[chapter - 1];
    az.label.textContent = data.sources.az.label;
    en.label.textContent = data.sources.en.label;
    az.label.title = data.sources.az.title;
    en.label.title = data.sources.en.title;
    fill(az, content.az, book, chapter, data.sources.az);
    fill(en, content.en, book, chapter, data.sources.en);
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

  function scrollToVerse(verse) {
    for (const pane of [az, en]) {
      const row = pane.rows.find(r => r.from <= verse && verse <= r.to);
      if (row) pane.body.scrollTop = row.node.offsetTop - pane.body.firstElementChild.offsetTop;
    }
  }

  // The verse at the top edge of a pane, and how far down it the edge sits (0 to 1).
  function topRow(pane) {
    const top = pane.body.scrollTop + pane.body.firstElementChild.offsetTop;
    for (const row of pane.rows) {
      const bottom = row.node.offsetTop + row.node.offsetHeight;
      if (bottom > top) return {row, fraction: Math.max(0, Math.min(1, (top - row.node.offsetTop) / Math.max(1, row.node.offsetHeight)))};
    }
    const row = pane.rows[pane.rows.length - 1];
    return row ? {row, fraction: 1} : null;
  }

  function follow(from, to) {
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
    const other = pane === az ? en : az;
    syncing = true;
    follow(pane, other);
    syncing = false;
    if (!frame) frame = root.requestAnimationFrame(() => { frame = 0; updateRefs(); remember(); });
    if (lookupBox && pane === az) closeLookup();
  }

  function updateRefs() {
    if (!place) return;
    for (const pane of [az, en]) {
      const spot = topRow(pane);
      const short = pane === az ? place.book.azShort : place.book.enShort;
      pane.ref.textContent = short + ' ' + place.chapter + (spot ? ':' + spot.row.from : '');
    }
  }

  function remember() {
    if (!place) return;
    const spot = topRow(az);
    try { root.localStorage.setItem(placeKey, JSON.stringify({book: place.book.id, chapter: place.chapter, verse: spot ? spot.row.from : 1})); } catch {}
  }
  function saved() {
    try { const value = JSON.parse(root.localStorage.getItem(placeKey)); if (value && typeof value.book === 'string') return value; } catch {}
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
    lookupBox = null;
    marked?.classList.remove('bible-word-marked');
    marked = null;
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

  function lookup(span) {
    closeLookup();
    marked = span;
    span.classList.add('bible-word-marked');
    const text = span.textContent;
    const box = el('aside', 'bible-lookup g2-surface');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', text);
    box.lang = 'az';
    const head = el('header', 'bible-lookup-head');
    head.append(el('h2', '', text), button('×', 'bible-lookup-close', () => { closeLookup(); span.focus?.({preventScroll: true}); }));
    head.lastChild.setAttribute('aria-label', 'Bağla');
    box.append(head);
    box.addEventListener('keydown', event => { if (event.key === 'Escape') closeLookup(); });
    const found = candidates(text);
    if (!found) {
      box.append(el('p', 'study-note', 'Bu söz Sözlərdə tapılmadı.'));
    } else {
      const word = found.node, body = el('div', 'bible-lookup-body');
      if (word.w !== text && word.w !== text.toLocaleLowerCase('az')) body.append(el('p', 'bible-lookup-lemma', word.w));
      const meaning = el('div', 'bible-lookup-meaning');
      body.append(meaning);
      const paint = () => {
        meaning.replaceChildren();
        const english = (!found.loose && found.english) || word.en;
        if (english) { const p = el('p', 'bible-lookup-en', english); p.lang = 'en'; meaning.append(p); }
        if (word.az) meaning.append(el('p', 'bible-lookup-az', word.az));
        if (!english && !word.az) meaning.append(el('p', 'study-note', 'İzah hələ yoxdur.'));
      };
      if (!model.primaryReady || model.primaryReady(word)) paint();
      else { meaning.textContent = '…'; Promise.resolve(model.ensurePrimary(word)).then(() => { if (box.isConnected) paint(); }, () => { if (box.isConnected) meaning.textContent = 'İzah yüklənmədi.'; }); }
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
      const open = button(word.w + ' · Kainatda aç ↗', 'study-button bible-open-word', () => openWord(word.w));
      body.append(ratings, note, open);
      box.append(body);
    }
    host.append(box);
    lookupBox = box;
    box.querySelector('.bible-lookup-close').focus({preventScroll: true});
  }

  function open(key) {
    driver = null;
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
    load().then(value => { data = value; if (!host.hidden) show(); }, () => {
      status.replaceChildren(doc.createTextNode('Mətn yüklənmədi. '), button('Yenidən cəhd et', 'study-button', () => open(key)));
    });
  }

  function close() { closeLookup(); }

  return {open, close, inspect: () => place && {book: place.book.id, chapter: place.chapter}};
}

root.SozStudyBible = {mount, readRoute};
})(typeof window !== 'undefined' ? window : globalThis);
