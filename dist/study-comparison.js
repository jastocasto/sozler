(function (root) {
'use strict';

const sampleWords = ['səfər', 'vaxt', 'zaman', 'dəfə'];
const storageKey = 'soz-toxumasi:compared-words';
const fields = [
  ['en', 'İngiliscə'],
  ['az', 'Azərbaycanca'],
  ['example', 'Nümunə'],
  ['pos', 'Nitq hissəsi'],
  ['level', 'Səviyyə'],
  ['frequency', 'İşlənmə']
];
const number = new Intl.NumberFormat('az');

function mount({host, model, openWord}) {
  const doc = host.ownerDocument, info = root.WordInfo;
  let stored;
  try { stored = JSON.parse(root.localStorage.getItem(storageKey)); } catch {}
  const initial = Array.isArray(stored) ? stored : sampleWords;
  const words = new Set(initial.filter(word => typeof word === 'string' && model.byWord.has(word)));
  let matches = [], lastScroll = 0;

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
  const toolbar = el('div', 'comparison-tools');
  const swipeHint = el('p', 'comparison-scroll-hint', 'Yana sürüşdürün');
  swipeHint.hidden = true;
  const add = button('', 'study-button comparison-add', () => picker.hidden ? openPicker() : closePicker(true));
  const plus = el('span', '', '+');
  plus.setAttribute('aria-hidden', 'true');
  add.append(plus, doc.createTextNode('Söz əlavə et'));
  add.setAttribute('aria-controls', 'comparisonPicker');
  add.setAttribute('aria-expanded', 'false');
  toolbar.append(swipeHint, add);

  const picker = el('form', 'comparison-picker');
  picker.id = 'comparisonPicker';
  picker.hidden = true;
  const query = el('input', 'study-input');
  query.type = 'search';
  query.autocomplete = 'off';
  query.placeholder = 'Söz və ya ifadə axtar…';
  query.setAttribute('aria-label', 'Müqayisə üçün söz axtar');
  query.setAttribute('aria-controls', 'comparisonMatches');
  const cancel = button('×', 'study-button comparison-cancel', () => closePicker(true));
  cancel.setAttribute('aria-label', 'Axtarışı bağla');
  const searchLine = el('div', 'comparison-search');
  searchLine.append(query, cancel);
  const results = el('ul', 'comparison-results');
  results.id = 'comparisonMatches';
  const feedback = el('div', 'comparison-search-status');
  feedback.setAttribute('role', 'status');
  picker.append(searchLine, feedback, results);

  const scroll = el('div', 'comparison-scroll'), table = el('table', 'comparison-table');
  scroll.setAttribute('role', 'region');
  scroll.setAttribute('aria-label', 'Sözlərin müqayisə cədvəli');
  scroll.tabIndex = 0;
  table.setAttribute('aria-label', 'Sözlərin müqayisəsi');
  scroll.append(table);
  const empty = el('p', 'study-note', 'Müqayisə üçün söz əlavə edin.');
  const status = el('div', 'sr-only');
  status.setAttribute('role', 'status');
  host.append(toolbar, picker, scroll, empty, status);
  if (root.ResizeObserver) new root.ResizeObserver(updateScrollHint).observe(scroll);

  function updateScrollHint() {
    swipeHint.hidden = scroll.hidden || scroll.scrollWidth <= scroll.clientWidth;
  }

  function save() {
    try { root.localStorage.setItem(storageKey, JSON.stringify([...words]));root.dispatchEvent?.(new Event('soz-private-field')); } catch {}
  }
  function openPicker() {
    picker.hidden = false;
    add.setAttribute('aria-expanded', 'true');
    query.focus();
  }
  function closePicker(focus = false) {
    picker.hidden = true;
    add.setAttribute('aria-expanded', 'false');
    query.value = '';
    results.replaceChildren();
    feedback.textContent = '';
    matches = [];
    if (focus) add.focus();
  }
  function choose(node) {
    if (words.has(node.w)) return;
    words.add(node.w);
    save();
    closePicker();
    const heading = render(node.w);
    scroll.scrollLeft = scroll.scrollWidth;
    heading?.focus({preventScroll:true});
    status.textContent = node.w + ' müqayisəyə əlavə edildi.';
  }
  function remove(word) {
    words.delete(word);
    save();
    render();
    if (!picker.hidden) search();
    add.focus({preventScroll:true});
    status.textContent = word + ' müqayisədən çıxarıldı.';
  }
  function search() {
    const value = query.value.trim().normalize('NFC');
    const exact = value ? model.byWord.get(value) || model.byWord.get(value.toLocaleLowerCase('az')) || model.resolveWord(value) : null;
    feedback.textContent = '';
    if (exact && words.has(exact.w)) {
      matches = [];
      feedback.textContent = 'Bu söz artıq müqayisədədir.';
    } else {
      const found = value ? model.search(value, 7, node => !words.has(node.w)) : [];
      matches = exact ? [exact, ...found.filter(node => node.w !== exact.w)].slice(0, 7) : found;
      if (value && !matches.length) feedback.textContent = 'Uyğun söz tapılmadı.';
    }
    results.replaceChildren(...matches.map(node => {
      const item = el('li');
      const option = button(node.w, 'comparison-result', () => choose(node));
      if (node.en) {
        const gloss = el('small', '', node.en);
        gloss.lang = 'en';
        option.append(gloss);
      }
      item.append(option);
      return item;
    }));
  }
  query.addEventListener('input', search);
  picker.addEventListener('submit', event => {
    event.preventDefault();
    if (matches[0]) choose(matches[0]);
  });
  picker.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); closePicker(true); }
  });

  function definitions(cell, primary, alternatives, lang) {
    const texts = [...new Set([primary, ...alternatives]
      .map(text => root.WordWeb.meaningText(text)).filter(Boolean))];
    const expanded = cell.querySelector('details')?.open;
    const first = el('p', 'comparison-main-meaning', texts[0] || '—');
    first.lang = lang;
    cell.replaceChildren(first);
    if (texts.length < 2) return;
    const more = el('details', 'comparison-senses'), list = el('ul');
    more.open = Boolean(expanded);
    list.lang = lang;
    for (const sense of texts.slice(1)) list.append(el('li', '', sense));
    more.append(el('summary', '', 'Digər mənalar'), list);
    cell.append(more);
  }
  function paint(node, cells) {
    const description = info.describeWord(node, model.byWord);
    const [az, en] = node.nameOnly && node.personalName
      ? root.SozPersonalNames.usage(node.personalName)
      : [description.definition, description.definitionEnglish];
    const senses = root.SozStudyAnswer.sensePairs(node);
    definitions(cells.en, en, senses.map(sense => sense.en), 'en');
    definitions(cells.az, az, senses.map(sense => sense.az), 'az');
    cells.example.textContent = description.example?.[0] || '—';
    if (description.example?.[1]) {
      const translation = el('small', 'comparison-example-en', description.example[1]);
      translation.lang = 'en';
      cells.example.append(translation);
    }
    cells.pos.textContent = info.partOfSpeech(node) || '—';
    if (description.register) cells.pos.append(el('small', 'comparison-register', description.register));
    const {rank, level, band, sample} = model.learnerLevel(node);
    cells.level.textContent = level || '—';
    if (level) cells.level.title = 'Təxmini öyrənmə səviyyəsi';
    cells.frequency.textContent = rank ? '#' + number.format(rank) : sample && band ? band + '/5 · Nümunə' : '—';
  }
  function populate(node, cells, heading) {
    function failed() {
      if (table.contains(heading) && !model.primaryReady(node)) {
        cells.az.append(button('İzahı yenidən yüklə', 'study-text-button', () => populate(node, cells, heading)));
      }
    }
    let request;
    try {
      request = root.navigator?.onLine === false ? model.ensureText() : model.ensureCardSenses(node);
    } catch {
      paint(node, cells);
      failed();
      return;
    }
    paint(node, cells);
    if (request === true) return;
    cells.en.setAttribute('aria-busy', 'true');
    cells.az.setAttribute('aria-busy', 'true');
    Promise.resolve(request).catch(() => model.primaryReady(node) || model.ensureText())
      .then(() => { if (table.contains(heading)) paint(node, cells); }, failed)
      .finally(() => {
        cells.en.removeAttribute('aria-busy');
        cells.az.removeAttribute('aria-busy');
      });
  }
  function render(focusWord) {
    scroll.hidden = !words.size;
    empty.hidden = Boolean(words.size);
    const thead = el('thead'), head = el('tr'), body = el('tbody');
    const corner = el('td', 'comparison-corner');
    head.append(corner);
    thead.append(head);
    const rows = new Map(fields.map(([field, title]) => {
      const row = el('tr', 'comparison-row-' + field), label = el('th', 'comparison-field', title);
      label.setAttribute('scope', 'row');
      row.append(label);
      body.append(row);
      return [field, row];
    }));
    table.replaceChildren(thead, body);
    let focus;
    for (const word of words) {
      const node = model.byWord.get(word);
      const header = el('th', 'comparison-column');
      header.dataset.word = word;
      header.setAttribute('scope', 'col');
      const link = el('a', 'comparison-word', word);
      link.href = '#w=' + encodeURIComponent(word);
      link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        openWord(word);
      });
      const drop = button('×', 'comparison-remove', () => remove(word));
      drop.setAttribute('aria-label', word + ' sözünü müqayisədən çıxar');
      header.append(link, drop);
      head.append(header);
      const cells = {};
      for (const [field, row] of rows) {
        const cell = el('td', 'comparison-value');
        cell.dataset.word = word;
        row.append(cell);
        cells[field] = cell;
      }
      populate(node, cells, header);
      if (word === focusWord) focus = link;
    }
    updateScrollHint();
    return focus;
  }
  return {
    open() { render(); scroll.scrollLeft = lastScroll; },
    close() { lastScroll = scroll.scrollLeft; closePicker(); }
  };
}

root.SozStudyComparison = {mount};
})(typeof window !== 'undefined' ? window : globalThis);
