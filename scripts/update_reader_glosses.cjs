/* Build local, page-aligned English references for the reading shelf. */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createCipheriv, createDecipheriv, createHash, randomBytes} = require('node:crypto');

const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const sandbox = {window: {}};
for (const file of ['reader-book.js', 'reader-references.js']) {
  vm.runInNewContext(read('dist/' + file), sandbox);
}
const {SozReaderBookPages: pages, SozReaderReferences: sealed} = sandbox.window;

function loadRows(name, columns) {
  const byPage = new Map();
  for (const line of read('scripts/content/reader-phrases/' + name).split(/\r?\n/)) {
    if (line.startsWith('#') || !line.trim()) continue;
    const [folio, ...row] = line.split('|');
    if (row.length !== columns || !pages.some(page => page.page === folio)) {
      throw Error('Invalid row in ' + name + ': ' + line);
    }
    if (!byPage.has(folio)) byPage.set(folio, []);
    byPage.get(folio).push(row);
  }
  return byPage;
}

const sentences = loadRows('chapter-11-english.tsv', 2);
const glosses = loadRows('book-glosses.tsv', 4);
const practice = loadRows('chapter-11-practice.tsv', 4);
const fold = text => text.normalize('NFC').toLocaleLowerCase('az');
const wordAt = (text, index) => /[\p{L}\p{M}]/u.test(text[index] ?? '');

function ranges(text, query) {
  const source = fold(text), target = fold(query), found = [];
  for (let start = source.indexOf(target); start >= 0; start = source.indexOf(target, start + 1)) {
    const end = start + target.length;
    if (!wordAt(source, start - 1) && !wordAt(source, end)) found.push([start, end]);
  }
  if (!found.length) throw Error('Missing selection: ' + query);
  return found;
}

function align(text, rows) {
  let offset = 0;
  const starts = rows.map(([opening]) => {
    const start = text.indexOf(opening, offset);
    if (start < 0) throw Error('Missing sentence opening: ' + opening);
    offset = start + opening.length;
    return start;
  });
  if (starts[0] !== 0) throw Error('Missing opening sentence.');
  return rows.map(([, english], i) => {
    const start = starts[i], end = starts[i+1] ?? text.length;
    return [start, start + text.slice(start, end).trimEnd().length, english];
  });
}

function exercise(text, data, [query, english, concept, aliases]) {
  let row;
  if (query.startsWith('@')) {
    row = data.sentences.find(([a,b]) => text.slice(a,b).startsWith(query.slice(1)));
  } else {
    const [a,b] = ranges(text, query)[0];
    row = data.phrases.find(([p,q]) => a === p && b === q);
    if (!row && english) {
      row = [a, b, english];
      data.phrases.push(row);
    }
  }
  if (!row) throw Error('Missing gloss or sentence for exercise: ' + query);
  return [...row.slice(0,3), [[concept, aliases.split(',')]], ''];
}

function unseal(key, encoded) {
  if (!encoded) return null;
  const bytes = Buffer.from(encoded, 'base64url');
  const cipher = createDecipheriv('aes-256-gcm', key, bytes.subarray(0,12));
  cipher.setAuthTag(bytes.subarray(-16));
  return Buffer.concat([cipher.update(bytes.subarray(12,-16)), cipher.final()]).toString();
}

function seal(key, text) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  return Buffer.concat([iv, cipher.update(text), cipher.final(), cipher.getAuthTag()]).toString('base64url');
}

const output = {};
for (const {page, text} of pages) {
  const hash = createHash('sha512').update('sozler:reader:reference:v1\0' + text).digest();
  const index = hash.subarray(0,16).toString('hex'), key = hash.subarray(32);
  const before = unseal(key, sealed[index]);
  const source = sentences.get(page);
  if (!source && !before) throw Error('Missing English reference for folio ' + page);
  const data = source ? {sentences: align(text,source), phrases: [], practice: []} : JSON.parse(before);
  for (const [query, english, headword, note] of glosses.get(page) ?? []) {
    for (const [a,b] of ranges(text, query)) {
      const existing = data.phrases.findIndex(([p,q]) => p === a && q === b);
      const row = [a,b,english,note,headword];
      if (existing < 0) data.phrases.push(row);
      else data.phrases[existing] = row;
    }
  }
  if (practice.has(page)) data.practice = practice.get(page).map(row => exercise(text, data, row));
  const after = JSON.stringify(data);
  output[index] = before === after ? sealed[index] : seal(key, after);
}
const content = 'window.SozReaderReferences=' + JSON.stringify(output) + ';\n';
if (read('dist/reader-references.js') !== content) {
  fs.writeFileSync(path.join(root, 'dist/reader-references.js'), content);
}
console.log('Aligned English references for ' + pages.length + ' pages.');
