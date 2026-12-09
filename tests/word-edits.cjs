'use strict';
// Word cards show every meaning up front, and the owner can correct any card.
const assert = require('node:assert/strict');
const { boot } = require('./galaxy-harness.cjs');
const save = require('../dist/personal-save.js');
const edits = require('../dist/word-edits.js');
const { create } = require('../dist/study-model.js');
require('../dist/study-reader.js');
const { randomBytes, createHash } = require('node:crypto');

(async () => {
  const h = boot({ hash: '#w=' + encodeURIComponent('yaxalamaq'), reduced: true });
  const { $, model, window } = h;
  const document = window.document;
  window.SozApp.selectWord('yaxalamaq');
  if (!model.textLoaded()) await model.ensureText();
  window.SozApp.selectWord('yaxalamaq');
  // The everyday "rinse" meaning is part of the main definition, not hidden further down.
  assert.match($('meaningEnglish').textContent, /catch/);
  assert.match($('meaningEnglish').textContent, /rinse/);
  assert.match($('meaningDefinition').textContent, /çalxalamaq/);
  const senses = $('otherSenses');
  assert(!senses.hidden && senses.hasAttribute('open'), 'other meanings are shown open');
  assert(senses.closest('.meaning-main'), 'other meanings sit beside the main definition');
  assert.equal($('senseList').children.length, 2);
  assert.match($('senseList').textContent, /rinse/);

  // Edit the card.
  const button = $('editWordButton');
  assert(button, 'each word card has an edit button');
  button.click();
  await new Promise(resolve => setImmediate(resolve));
  const dialog = $('wordEditDialog');
  assert(dialog.hasAttribute('open'));
  const az = dialog.querySelector('[name=az]'), en = dialog.querySelector('[name=en]');
  assert.match(en.value, /rinse/, 'the editor starts from the current text');
  az.value = 'Yaxasından tutmaq; paltarı suda çalxalamaq.';
  en.value = 'to catch by the collar; to rinse';
  dialog.querySelector('[data-add]').click();
  const rows = dialog.querySelectorAll('.word-edit-sense');
  const last = rows[rows.length - 1];
  last.querySelector('[data-part=az]').value = 'Ağzı su ilə yaxalamaq.';
  last.querySelector('[data-part=en]').value = 'to rinse one’s mouth';
  dialog.querySelector('form').dispatchEvent(new window.Event('submit', { cancelable: true }));
  assert(!dialog.hasAttribute('open'));
  assert.equal($('meaningEnglish').textContent, 'to catch by the collar; to rinse');
  assert.match($('senseList').textContent, /rinse one’s mouth/);
  assert.match($('meaningSource').textContent, /My edit/);
  const stored = JSON.parse(window.localStorage.getItem(edits.storageKey));
  assert.equal(stored.yaxalamaq.en, 'to catch by the collar; to rinse');
  assert(model.search('catch by the collar', 20).some(n => n.w === 'yaxalamaq'), 'search finds the edited text');

  // The edit survives the dictionary text arriving again.
  const node = model.byWord.get('yaxalamaq');
  await model.ensureText();
  assert.equal(node.en, 'to catch by the collar; to rinse');

  // Restore the dictionary text.
  button.click();
  await new Promise(resolve => setImmediate(resolve));
  assert(!dialog.querySelector('[data-restore]').hidden);
  dialog.querySelector('[data-restore]').click();
  assert.match($('meaningEnglish').textContent, /rinse \(clothes/);
  assert.equal(JSON.parse(window.localStorage.getItem(edits.storageKey)).yaxalamaq.deleted, true);
  assert(!$('meaningSource').textContent.includes('My edit'));

  // Empty edits are refused; long or malformed records are ignored.
  assert.equal(edits.checkedEdit({ az: ' ', en: '', senses: [], at: 1 }), null);
  assert.equal(edits.checkedEdit({ az: 'x'.repeat(601), en: '', senses: [], at: 1 }), null);
  assert.deepEqual(edits.checkedEdit({ az: ' a  b ', en: '', senses: [{ az: '', en: '' }], at: 1 }), { az: 'a b', en: '', senses: [], at: 1 });
  assert.equal(h.errors?.length ?? 0, 0, JSON.stringify(h.errors));

  // Edits sync between two devices through the encrypted private save.
  class Storage {
    data = new Map();
    get length() { return this.data.size; }
    key(i) { return [...this.data.keys()][i] ?? null; }
    getItem(k) { return this.data.get(k) ?? null; }
    setItem(k, v) { this.data.set(k, String(v)); }
    removeItem(k) { this.data.delete(k); }
  }
  const { ownerEndpoint } = await import('../api/personal-save.mjs');
  const keys = await save.keysFor(randomBytes(24).toString('base64url'));
  const ownerHash = createHash('sha256').update(keys.token).digest('hex');
  let row = null;
  const endpoint = ownerEndpoint({ ownerHash, store: {
    async read() { return row; },
    async write(bytes, previous) { if (previous !== (row?.revision || null)) return null; const revision = createHash('sha256').update(bytes).digest('hex'); row = { revision, bytes }; return revision; }
  } });
  const request = opts => endpoint(new Request('https://example.test/api/personal-save', opts));
  let time = 1000;
  function phone() {
    const storage = new Storage(), study = create({ storage });
    const reconcile = save.library({ storage, study: () => study, reader: global.SozStudyReader, now: () => ++time });
    return { storage, sync: () => save.synchronize({ keys, request, reconcile }) };
  }
  const a = phone(), b = phone();
  a.storage.setItem(edits.storageKey, JSON.stringify({ yaxalamaq: { az: 'Tutmaq; yaxalamaq', en: 'to catch; to rinse', senses: [], at: 5 } }));
  await a.sync();
  assert(!row.bytes.includes(Buffer.from('to rinse')), 'the saved copy is encrypted');
  await b.sync();
  assert.equal(JSON.parse(b.storage.getItem(edits.storageKey)).yaxalamaq.en, 'to catch; to rinse');
  b.storage.setItem(edits.storageKey, JSON.stringify({ yaxalamaq: { deleted: true, at: 9 } }));
  await b.sync(); await a.sync();
  assert.equal(JSON.parse(a.storage.getItem(edits.storageKey)).yaxalamaq.deleted, true, 'a restore on one device reaches the others');
  // A copy saved before word edits existed still opens.
  const older = phone();
  const legacy = await save.unseal(keys.key, row.bytes);
  delete legacy.fields.edits;
  const sealed = Buffer.from(await save.seal(keys.key, JSON.stringify(legacy)));
  row = { revision: createHash('sha256').update(sealed).digest('hex'), bytes: sealed };
  await older.sync();
  console.log('PASS full meanings on the card, edit and restore any word, edits survive text loads, search, and private sync across devices.');
})().catch(error => { console.error(error); process.exitCode = 1; });
